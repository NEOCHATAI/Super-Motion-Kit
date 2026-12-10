"""Find the narrator voices closest to a target fingerprint and write a ranked shortlist to listen to.

For every candidate in candidates.json this
  1. designs a voice from a short text description in VoiceStudio (never a recording of a real person),
  2. speaks a reference passage with it a few times, keeps the take nearest the fingerprint and LOCKS it as a clone
     of that design (a designed voice alone is re-imagined on every call, a clone keeps one voice),
  3. speaks the same ~25 s test paragraph with 3 seeds,
  4. scores the takes against the fingerprint and writes the ranked samples plus SHORTLIST.md.

usage:  python shortlist.py                       run everything (about 5 min per candidate on a mid GPU)
        python shortlist.py --only us-mid-moderate-vox,ca-mid-moderate-vox
        python shortlist.py --dry-run             check VoiceStudio, models and licences, print the plan
        python shortlist.py --report-only         rebuild SHORTLIST.md from scores already measured
        python shortlist.py --pick <id> [--write-config]   keep one voice, delete the others, print the kit.config lines

Never accepts a licence: if a model needs its terms accepted, the candidate is skipped and you are told where to click.
Settings (environment or kit.config.json): VOICESTUDIO_CLI, VOICESTUDIO_URL, OMNIVOICE_DATA_DIR, OMNIVOICE_CACHE_DIR,
KIT_WHISPER_DIR (folder of the faster-whisper model), KIT_GPU_LOCK (a folder to mkdir as a lock while the GPU is busy).
Needs: numpy, scipy, soundfile, faster-whisper, ffmpeg on PATH.
"""
import argparse
import datetime
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "tools"))
import kitconfig  # noqa: E402
import voice_metrics as vm  # noqa: E402
from level_voice import level  # noqa: E402

PREFIX = "sl-"          # every voice this script makes starts with this, so cleanup never touches yours
SR = 48000
ENGINE_ORDER = ["voxcpm2", "cosyvoice", "omnivoice"]
WEIGHTS = dict(pitch=25, timbre=15, rate=10, brightness=10, range=5, drift=10, loudness=5, asr=20)

ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
ap.add_argument("--candidates", default=os.path.join(HERE, "candidates.json"))
ap.add_argument("--fingerprint", default=os.path.join(HERE, "target-fingerprint.json"))
ap.add_argument("--out", default=os.path.join(ROOT, "projects", "narrator-shortlist"), help="samples + SHORTLIST.md")
ap.add_argument("--work", default=None, help="scratch (takes, state); default <out>/work")
ap.add_argument("--only", default="", help="comma list of candidate ids")
ap.add_argument("--seeds", type=int, default=3)
ap.add_argument("--design-takes", type=int, default=3, help="reference takes per design; the nearest the fingerprint wins")
ap.add_argument("--speed", type=float, default=1.1, help="playback speed, the narrator is sped up like narrate.py")
ap.add_argument("--cli", default=kitconfig.get("VOICESTUDIO_CLI", "voicestudio"))
ap.add_argument("--url", default=kitconfig.get("VOICESTUDIO_URL", "http://127.0.0.1:3900"))
ap.add_argument("--lock", default=kitconfig.get("KIT_GPU_LOCK"), help="folder used as a GPU lock (mkdir; removed after)")
ap.add_argument("--whisper-dir", default=kitconfig.get("KIT_WHISPER_DIR") or os.path.join(kitconfig.CACHE_DIR, "whisper"))
ap.add_argument("--whisper-model", default="small.en")
ap.add_argument("--keep-voices", action="store_true", help="keep all sl-* voices in VoiceStudio (default: keep, see --pick)")
ap.add_argument("--dry-run", action="store_true")
ap.add_argument("--report-only", action="store_true")
ap.add_argument("--pick", default="")
ap.add_argument("--write-config", action="store_true")
A = ap.parse_args()

OUT = os.path.abspath(A.out)
WORK = os.path.abspath(A.work or os.path.join(OUT, "work"))
ENV = dict(os.environ)
for _k in ("OMNIVOICE_DATA_DIR", "OMNIVOICE_CACHE_DIR"):
    if kitconfig.get(_k):
        ENV[_k] = kitconfig.get(_k)


def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ VoiceStudio
def vs(*args, timeout=3000, check=True):
    r = subprocess.run([A.cli, "--url", A.url, "--timeout", "2400", *args], env=ENV, capture_output=True, text=True,
                       timeout=timeout)
    if check and r.returncode:
        raise RuntimeError(f"voicestudio {' '.join(args[:3])} failed: {(r.stderr or r.stdout)[-500:]}")
    return r


def up():
    try:
        urllib.request.urlopen(A.url + "/health", timeout=5)
        return True
    except OSError:
        return False


def vs_json(*args, **kw):
    r = vs("--json", *args, **kw)
    return json.loads(r.stdout)


def unload_models():
    """Free GPU memory between engines (an 8 GB card cannot hold three TTS models at once)."""
    try:
        for m in (vs_json("models", "loaded", check=False) or {}).get("models", []):
            if m.get("unloadable") and not str(m.get("id", "")).startswith("capture"):
                vs("models", "unload", m["id"], check=False)
    except Exception:
        pass


def preflight(engines):
    """Which engines can run. Reads the licence state, never changes it."""
    ok, why = {}, {}
    models = vs_json("models", "list", "--installed")["models"]
    for eng in engines:
        found = [m for m in models if eng in m.get("engines", []) and m.get("role") == "TTS"]
        if not found:
            ok[eng], why[eng] = False, "model not installed (Settings > Models in VoiceStudio)"
            continue
        m = found[0]
        acc = m.get("license_acceptance") or {}
        if not m.get("installed") or m.get("incomplete"):
            ok[eng], why[eng] = False, f"{m['repo_id']} is not fully installed"
        elif acc.get("state") == "not_accepted" or acc.get("accepted") is False:
            ok[eng], why[eng] = False, (f"{m['repo_id']} ({acc.get('license')}) needs YOU to accept its licence in "
                                        "VoiceStudio: Settings > Models, open the model, read the terms, accept")
        else:
            ok[eng], why[eng] = True, f"{m['repo_id']}: {acc.get('license')} ({acc.get('state')})"
    return ok, why


class GpuLock:
    def __init__(self, path):
        self.path, self.mine = path, False

    def __enter__(self):
        if not self.path:
            return self
        while True:
            try:
                os.mkdir(self.path)
                self.mine = True
                return self
            except FileExistsError:
                log(f"GPU lock {self.path} is held, waiting 30 s ...")
                time.sleep(30)

    def __exit__(self, *a):
        if self.mine:
            os.rmdir(self.path)


# ------------------------------------------------------------------ scoring
FP = json.load(open(A.fingerprint, encoding="utf-8"))
TG = FP["target"]
TIMBRE = np.array(FP["timbre_cepstrum_mean"])


def band(v, lo, hi, width):
    """100 inside [lo, hi], falling linearly to 0 `width` beyond it."""
    d = max(lo - v, v - hi, 0.0)
    return 100.0 * max(0.0, 1.0 - d / width)


def st_off(f, lo, hi):
    """Semitones outside the target pitch band (0 inside)."""
    if f <= 0:
        return 99.0
    return max(0.0, 12 * np.log2(lo / f), 12 * np.log2(f / hi))


def score_take(m, wer):
    p = m["pitch"]
    sp = m["spectrum"]
    s = {}
    s["pitch"] = max(0.0, 100 * (1 - st_off(p["median_hz"], TG["median_pitch_hz"]["min"], TG["median_pitch_hz"]["max"]) / 4))
    s["timbre"] = 100 * max(0.0, 1 - max(0.0, vm.timbre_distance(m["timbre"], TIMBRE) - 0.03) / 0.27)
    s["rate"] = band(m["rate"]["words_per_s"], TG["rate_words_per_s"]["min"], TG["rate_words_per_s"]["max"], 1.2)
    s["brightness"] = np.mean([
        band(sp["centroid_hz"], TG["spectral_centroid_hz"]["min"], TG["spectral_centroid_hz"]["max"], 500),
        band(sp["tilt_db_oct"], TG["spectral_tilt_db_per_octave"]["min"], TG["spectral_tilt_db_per_octave"]["max"], 2.0),
        band(sp["hi_lo_db"], TG["high_vs_low_band_db"]["min"], TG["high_vs_low_band_db"]["max"], 5.0)])
    s["range"] = band(p["range_st"], TG["pitch_range_p10_p90_st"]["min"], TG["pitch_range_p10_p90_st"]["max"], 5.0)
    s["drift"] = band(p["drift_st"], 0, TG["pitch_drift_st"]["max"], 3.0)
    # raw takes are not levelled yet, so allow 1 dB more spread than our levelled narration shows
    s["loudness"] = band(m["loudness"]["spread_db"], 0, TG["loudness_spread_db"]["max"] + 1.0, 4.0)
    s["asr"] = 100 * max(0.0, 1 - wer / 0.15)
    return {k: round(float(v), 1) for k, v in s.items()}


def total(s):
    return round(sum(s[k] * w for k, w in WEIGHTS.items()) / sum(WEIGHTS.values()), 1)


def sounds_like(m, desc):
    f = m["pitch"]["median_hz"]
    st = 12 * np.log2(f / TG["median_pitch_hz"]["value"]) if f else 0
    c = m["spectrum"]["centroid_hz"] - TG["spectral_centroid_hz"]["value"]
    r = m["rate"]["words_per_s"] / TG["rate_words_per_s"]["value"]
    bright = "brighter" if c > 150 else "darker" if c < -150 else "similar brightness"
    pace = "faster" if r > 1.12 else "slower" if r < 0.88 else "similar pace"
    return (f"median {f:.0f} Hz ({st:+.1f} st vs ours), {bright}, {pace} ({m['rate']['words_per_s']:.1f} words/s). "
            f"Designed as: {desc}")


# ------------------------------------------------------------------ pipeline
def ffmpeg_post(src, dst, speed):
    trim = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,"
            f"atempo={speed},aresample={SR}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", trim, "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)


def quick_fit(path, ref_text):
    """Cheap closeness of a design take to the fingerprint (pitch, timbre, brightness, words right)."""
    x16 = vm.trim_silence(vm.load(path, 16000), 16000)
    x24 = vm.trim_silence(vm.load(path, 24000), 24000)
    p = vm.pitch_stats(vm.pitch_track(x16))
    sp = vm.spectrum_stats(x24)
    tim = vm.timbre_vector(x24)
    words = vm.transcribe(path, A.whisper_model, A.whisper_dir)
    wer = vm.word_error_rate(ref_text, " ".join(w["w"] for w in words))
    m = dict(pitch=p, spectrum=sp, timbre=tim, rate=vm.rate_stats(words),
             loudness=dict(spread_db=0.0))
    s = score_take(m, wer)
    fit = 0.5 * s["pitch"] + 0.3 * s["timbre"] + 0.2 * s["brightness"] - 300 * wer
    return fit, p["median_hz"], wer


def load_state():
    p = os.path.join(WORK, "state.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else dict(designs={}, results={}, voices=[])


def save_state(st):
    os.makedirs(WORK, exist_ok=True)
    with open(os.path.join(WORK, "state.json"), "w", encoding="utf-8") as fh:
        json.dump(st, fh, indent=1)


def make_design(key, c, ref_text, st):
    """Design a voice, take several reference takes, lock the best as a clone. Returns the clone id."""
    if key in st["designs"] and st["designs"][key].get("clone_id"):
        return st["designs"][key]
    d = st["designs"].setdefault(key, {})
    folder = os.path.join(WORK, "design-" + key.replace("|", "_").replace(" ", "").replace(",", "-"))
    os.makedirs(folder, exist_ok=True)
    name = PREFIX + c["id"]
    if not d.get("design_id"):
        v = vs_json("voices", "design", "--name", name + "-design", "--language", "en",
                    "--engine", c["design_engine"], "--description", c["description"])
        d["design_id"] = v["id"]
        st["voices"].append(v["id"])
        save_state(st)
    best = None
    for k in range(1, A.design_takes + 1):
        out = os.path.join(folder, f"ref_{k}.wav")
        if not (os.path.exists(out) and os.path.getsize(out)):
            vs("speak", "--voice", d["design_id"], "--engine", c["design_engine"], "--language", "en",
               "--seed", str(k * 101 + 3), "-o", out, "--overwrite", ref_text)
        fit, f0, wer = quick_fit(out, ref_text)
        log(f"    design take {k}: median {f0:.0f} Hz, words wrong {wer:.0%}, fit {fit:.0f}")
        if best is None or fit > best[0]:
            best = (fit, out, f0)
    d["reference"], d["reference_hz"] = best[1], best[2]
    clone = vs_json("voices", "clone", "--name", name, "--language", "en", "--engine", c["speak_engine"],
                    "--audio", best[1], "--ref-text", ref_text)
    d["clone_id"] = clone["id"]
    st["voices"].append(clone["id"])
    vs("voices", "lock", clone["id"], check=False)
    save_state(st)
    return d


def run_candidate(c, cfg, st):
    key = f"{c['design_engine']}|{c['description']}"
    d = st["designs"][key]
    folder = os.path.join(WORK, c["id"])
    os.makedirs(folder, exist_ok=True)
    rows = []
    for k in range(1, A.seeds + 1):
        raw = os.path.join(folder, f"take_{k}.wav")
        proc = os.path.join(folder, f"proc_{k}.wav")
        if not (os.path.exists(raw) and os.path.getsize(raw)):
            vs("speak", "--voice", d["clone_id"], "--engine", c["speak_engine"], "--language", "en",
               "--seed", str(k * 7919 + 11), "-o", raw, "--overwrite", cfg["test_paragraph"])
        ffmpeg_post(raw, proc, A.speed)
        m, words = vm.analyse(proc, whisper_dir=A.whisper_dir, whisper_model=A.whisper_model)
        wer = vm.word_error_rate(cfg["test_paragraph"], m["text"])
        s = score_take(m, wer)
        rows.append(dict(seed=k, file=proc, metrics=m, wer=round(wer, 3), scores=s, total=total(s)))
        log(f"    seed {k}: {m['pitch']['median_hz']:.0f} Hz, {m['rate']['words_per_s']:.2f} w/s, "
            f"words wrong {wer:.0%}, score {total(s)}")
    # candidate scores: mean over seeds; drift also counts how much the voice moves between seeds
    mean = {k: float(np.mean([r["scores"][k] for r in rows])) for k in WEIGHTS}
    meds = [r["metrics"]["pitch"]["median_hz"] for r in rows if r["metrics"]["pitch"]["median_hz"] > 0]
    tims = [np.array(r["metrics"]["timbre"]) for r in rows]
    spread_st = float(np.std(12 * np.log2(np.array(meds) / np.median(meds)))) if len(meds) > 1 else 0.0
    tim_spread = float(np.mean([vm.timbre_distance(t, np.mean(tims, 0)) for t in tims]))
    consistency = 0.5 * band(spread_st, 0, 0.5, 2.5) + 0.5 * band(tim_spread, 0, 0.02, 0.1)
    mean["drift"] = 0.5 * mean["drift"] + 0.5 * consistency
    mean = {k: round(v, 1) for k, v in mean.items()}
    best = max(rows, key=lambda r: r["total"])
    return dict(id=c["id"], description=c["description"], design_engine=c["design_engine"],
                speak_engine=c["speak_engine"], licence=c["licence"], intent=c.get("intent", ""),
                clone_id=d["clone_id"], scores=mean, total=total(mean), best_seed=best["seed"],
                best_file=best["file"], seed_pitch_spread_st=round(spread_st, 2),
                worst_wer=max(r["wer"] for r in rows), metrics=best["metrics"],
                seeds=[dict(seed=r["seed"], total=r["total"], wer=r["wer"], median_hz=r["metrics"]["pitch"]["median_hz"])
                       for r in rows])


# ------------------------------------------------------------------ report
def write_report(results, cfg, skipped, versions):
    os.makedirs(OUT, exist_ok=True)
    ranked = sorted(results, key=lambda r: -r["total"])
    for old in os.listdir(OUT):
        if old[:2].isdigit() and old.endswith((".wav", ".mp3")):
            os.remove(os.path.join(OUT, old))
    for i, r in enumerate(ranked, 1):
        base = os.path.join(OUT, f"{i:02d}-{r['id']}")
        x, _ = sf.read(r["best_file"], dtype="float32")
        sf.write(base + ".wav", level(x, SR), SR, subtype="PCM_16")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", base + ".wav", "-codec:a", "libmp3lame", "-q:a", "2",
                        base + ".mp3"], check=True)
        r["rank"], r["sample"] = i, os.path.basename(base)
    json.dump(dict(date=datetime.date.today().isoformat(), results=ranked), open(os.path.join(OUT, "scores.json"), "w"), indent=1)
    t = TG
    L = [f"# Narrator shortlist ({datetime.date.today().isoformat()})", "",
         f"Target: **{FP['name']}**, median pitch {t['median_pitch_hz']['value']:.0f} Hz "
         f"(range {t['median_pitch_hz']['min']:.0f} to {t['median_pitch_hz']['max']:.0f} across our clips), "
         f"{t['rate_words_per_s']['value']:.1f} words/s at {FP['playback_speed']}x, "
         f"centroid {t['spectral_centroid_hz']['value']:.0f} Hz, tilt {t['spectral_tilt_db_per_octave']['value']:.1f} dB/octave.",
         "", "Every voice below was designed from a text description and locked as a clone of that design. "
         f"Each was asked for the same test paragraph with {A.seeds} seeds, sped up {A.speed}x like the kit's narrator.", "",
         "## Honest status", "",
         "- **Measured** (numbers computed from the audio): pitch, pitch range, pitch drift, pace, brightness, loudness spread, "
         "timbre distance and how many words a speech recogniser got wrong.",
         "- **Not verified**: how any of these SOUND. Nobody has listened. The 'sounds like' column is generated from the "
         "numbers and the design description, so treat it as a hint, then play the files and pick by ear.",
         "- Scores say 'close to our narrator on these numbers', not 'good'. A high score can still be a robotic read.", "",
         "## Ranking", "",
         "| Rank | Id | Engine (design > speak) | Licence | Score | Pitch | Timbre | Pace | Bright | Range | Drift | Loud | ASR | Sounds like (from the numbers) |",
         "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in ranked:
        s = r["scores"]
        L.append(f"| {r['rank']} | `{r['id']}` | {r['design_engine']} > {r['speak_engine']} | {r['licence']} | **{r['total']}** | "
                 f"{s['pitch']:.0f} | {s['timbre']:.0f} | {s['rate']:.0f} | {s['brightness']:.0f} | {s['range']:.0f} | "
                 f"{s['drift']:.0f} | {s['loudness']:.0f} | {s['asr']:.0f} | {sounds_like(r['metrics'], r['description'])} |")
    L += ["", "Columns are 0 to 100 (100 = inside the range our own narrator shows). Weights: " +
          ", ".join(f"{k} {v}" for k, v in WEIGHTS.items()) + ". Drift also counts how much the voice moves between seeds.",
          "", "## Raw numbers of the best seed", "",
          "| Id | Median Hz | Range st | Drift st | Words/s | Centroid Hz | Tilt dB/oct | Loudness spread dB | Words wrong (worst seed) | Seed Hz spread st |",
          "|---|---|---|---|---|---|---|---|---|---|"]
    for r in ranked:
        m = r["metrics"]
        L.append(f"| `{r['id']}` | {m['pitch']['median_hz']:.0f} | {m['pitch']['range_st']:.1f} | {m['pitch']['drift_st']:.2f} | "
                 f"{m['rate']['words_per_s']:.2f} | {m['spectrum']['centroid_hz']:.0f} | {m['spectrum']['tilt_db_oct']:.1f} | "
                 f"{m['loudness']['spread_db']:.1f} | {r['worst_wer']:.0%} | {r['seed_pitch_spread_st']:.2f} |")
    L.append(f"| *target* | {t['median_pitch_hz']['value']:.0f} | {t['pitch_range_p10_p90_st']['value']:.1f} | "
             f"{t['pitch_drift_st']['value']:.2f} | {t['rate_words_per_s']['value']:.2f} | {t['spectral_centroid_hz']['value']:.0f} | "
             f"{t['spectral_tilt_db_per_octave']['value']:.1f} | {t['loudness_spread_db']['value']:.1f} | 0% | 0 |")
    L += ["", "## Samples", "",
          "One file per candidate, the best seed, levelled to one volume. The number is the rank.", ""]
    L += [f"- `{r['sample']}.mp3` / `.wav`: `{r['id']}` (seed {r['best_seed']}, VoiceStudio voice id `{r['clone_id']}`)" for r in ranked]
    L += ["", "## Licence codes", ""]
    L += [f"- **{k}**: {v}" for k, v in cfg["licence_codes"].items()]
    if skipped:
        L += ["", "## Skipped", ""] + [f"- `{k}`: {v}" for k, v in skipped.items()]
    L += ["", "## Tried before, not chosen", "",
          "The maker listened to these and rejected them. They are not in the ranking and should not be proposed again.", ""]
    L += [f"- `{t_['id']}` ({t_['description']}): {t_['note']}" for t_ in cfg.get("tried_not_chosen", [])]
    L += ["", "## Pick one", "",
          "Play the MP3s, tell Claude the rank or id you like, then run "
          "`python narrator/shortlist.py --pick <id> --write-config`. That keeps that voice, deletes the other `sl-` voices it made "
          "and prints the `kit.config.json` lines.", "", f"Engines used: {versions}", ""]
    open(os.path.join(OUT, "SHORTLIST.md"), "w", encoding="utf-8").write("\n".join(L))
    return ranked


# ------------------------------------------------------------------ pick
def pick(cid):
    st = load_state()
    res = json.load(open(os.path.join(OUT, "scores.json")))["results"]
    r = next((x for x in res if x["id"] == cid or x["sample"].startswith(cid)), None)
    if not r:
        raise SystemExit(f"no candidate '{cid}' in {OUT}/scores.json")
    if not up():
        vs("voices", "list", check=False)
    for vid in st["voices"]:
        if vid != r["clone_id"]:
            vs("voices", "delete", vid, "--yes", check=False)
    # the design the winner was cloned from stays only as its reference clip
    dest = os.path.join(ROOT, "projects", "narrator")
    os.makedirs(dest, exist_ok=True)
    key = f"{r['design_engine']}|{r['description']}"
    ref = st["designs"][key]["reference"]
    ref_dst = os.path.join(dest, "reference.wav")
    shutil.copyfile(ref, ref_dst)
    cfgv = {"VOICESTUDIO_VOICE_ID": r["clone_id"], "VOICESTUDIO_REF": ref_dst, "VOICESTUDIO_ENGINE": r["speak_engine"]}
    log("Add to kit.config.json:\n" + json.dumps(cfgv, indent=1))
    if A.write_config:
        p = os.path.join(ROOT, "kit.config.json")
        cur = json.load(open(p, encoding="utf-8-sig")) if os.path.exists(p) else {}
        cur.update(cfgv)
        json.dump(cur, open(p, "w", encoding="utf-8"), indent=2)
        log("written to", p)
    if r["licence"] != "A":
        log(f"NOTE licence {r['licence']}: organic posts only, no ads or client work.")


# ------------------------------------------------------------------ main
def main():
    cfg = json.load(open(A.candidates, encoding="utf-8"))
    cands = cfg["candidates"]
    if A.only:
        want = set(A.only.split(","))
        cands = [c for c in cands if c["id"] in want]
    if A.pick:
        return pick(A.pick)
    st = load_state()
    versions = ""
    if A.report_only:
        res = [r for r in st["results"].values() if r["id"] in {c["id"] for c in cfg["candidates"]}]
        write_report(res, cfg, st.get("skipped", {}), st.get("versions", ""))
        return
    for tool in ("ffmpeg",):
        if not shutil.which(tool):
            raise SystemExit("ffmpeg is not on PATH")
    started = False
    if not up():
        vs("voices", "list", check=False)
        started = True
        if not up():
            raise SystemExit("VoiceStudio did not start. Check VOICESTUDIO_CLI and that it is installed.")
    try:
        versions = vs("version", check=False).stdout.strip()
        engines = sorted({c[k] for c in cands for k in ("design_engine", "speak_engine")}, key=ENGINE_ORDER.index)
        ok, why = preflight(engines)
        for e in engines:
            log(f"engine {e}: {'ok' if ok[e] else 'UNAVAILABLE'} - {why[e]}")
        skipped = {c["id"]: why[e] for c in cands for e in (c["design_engine"], c["speak_engine"]) if not ok[e]}
        cands = [c for c in cands if c["id"] not in skipped]
        log(f"{len(cands)} candidates to run" + (f", {len(skipped)} skipped" if skipped else ""))
        if A.dry_run:
            for c in cands:
                log(f"  {c['id']}: design {c['design_engine']} '{c['description']}' > speak {c['speak_engine']} [{c['licence']}]")
            return
        st["skipped"], st["versions"] = skipped, versions
        # The GPU lock (if any) is taken for one design or one candidate at a time, so other jobs can slip in between.
        # phase 1: designs, grouped by engine so each model loads once
        for eng in ENGINE_ORDER:
            todo = [c for c in cands if c["design_engine"] == eng]
            if not todo:
                continue
            with GpuLock(A.lock):
                unload_models()
            for c in todo:
                key = f"{eng}|{c['description']}"
                log(f"[design] {key}")
                try:
                    with GpuLock(A.lock):
                        make_design(key, c, cfg["design_reference_text"], st)
                except Exception as e:  # keep going, report at the end
                    log("   FAILED:", e)
                    skipped[c["id"]] = f"design failed: {str(e)[:200]}"
        cands = [c for c in cands if c["id"] not in skipped]
        # phase 2: test paragraphs, grouped by speaking engine
        for eng in ENGINE_ORDER:
            todo = [c for c in cands if c["speak_engine"] == eng]
            if not todo:
                continue
            with GpuLock(A.lock):
                unload_models()
            for c in todo:
                if c["id"] in st["results"] and st["results"][c["id"]].get("done") and not A.only:
                    continue
                log(f"[speak {eng}] {c['id']}")
                try:
                    with GpuLock(A.lock):
                        r = run_candidate(c, cfg, st)
                    r["done"] = True
                    st["results"][c["id"]] = r
                    save_state(st)
                except Exception as e:
                    log("   FAILED:", e)
                    skipped[c["id"]] = f"speak failed: {str(e)[:200]}"
        with GpuLock(A.lock):
            unload_models()
        save_state(st)
        res = [st["results"][c["id"]] for c in cfg["candidates"] if c["id"] in st["results"] and c["id"] not in skipped]
        ranked = write_report(res, cfg, skipped, versions)
        log("\nRank  score  id")
        for r in ranked:
            log(f"{r['rank']:>3}  {r['total']:>6}  {r['id']}  ({r['design_engine']} > {r['speak_engine']}, {r['licence']})")
        log("\nwrote", os.path.join(OUT, "SHORTLIST.md"))
    finally:
        if started:
            subprocess.run([A.cli, "stop"], env=ENV, capture_output=True)  # free the GPU


if __name__ == "__main__":
    main()
