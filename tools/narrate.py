"""Local narrator (free, runs on your GPU) using VoiceStudio: phrase by phrase, several takes each, 1.1x,
the best take picked automatically, stitched with directed pauses, then every phrase levelled to one volume.

usage:  python narrate.py <folder> --voice <your voice id> [--engine voxcpm2] [--ref reference.wav]
<folder>/lines.json : [{"id":"p01","text":"One phrase,","gap":0.3,"takes":3}, ...]   (gap = pause after, seconds)
Writes <folder>/voice.wav, timeline.json, picks.txt. Force a take with <folder>/picks.json {"p01": "p01_2"}.

Settings (environment or kit.config.json): VOICESTUDIO_CLI (path to voicestudio.exe), VOICESTUDIO_VOICE_ID,
VOICESTUDIO_REF (a clip of your locked voice; without it takes are compared with each other), VOICESTUDIO_URL,
VOICESTUDIO_ENGINE (voxcpm2 by default; narrator/shortlist.py --pick writes the engine your chosen voice was scored on).

Rules: use only a voice you own (design one, then lock it as a clone of your own design). Never clone a real
person or a stock voice. Avoid two or three word phrases: a cloned voice wanders on very short lines.
Licence: check the engine's MODEL licence before business use. The OmniVoice model is CC BY-NC.
"""
import glob
import json
import os
import subprocess
import sys
import urllib.request

import numpy as np
import soundfile as sf
from scipy.fft import dct

KIT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KIT)
from level_voice import level, report  # noqa: E402
import kitconfig  # noqa: E402

def arg(flag, default):
    return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else default


VOICE_ID = arg("--voice", kitconfig.get("VOICESTUDIO_VOICE_ID"))
CLI = kitconfig.get("VOICESTUDIO_CLI", "voicestudio")
URL = kitconfig.get("VOICESTUDIO_URL", "http://127.0.0.1:3900")
REF = arg("--ref", kitconfig.get("VOICESTUDIO_REF"))
SR = 48000
ENV = dict(os.environ)
for _k in ("OMNIVOICE_DATA_DIR", "OMNIVOICE_CACHE_DIR"):  # only if you keep VoiceStudio's data somewhere special
    if kitconfig.get(_k):
        ENV[_k] = kitconfig.get(_k)


def up():
    try:
        urllib.request.urlopen(URL + "/health", timeout=5)
        return True
    except OSError:
        return False


def feats(path):
    """Median pitch, pitch movement and average timbre of a clip."""
    sr, n, hop = 24000, 1024, 240
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n)
    rms = np.sqrt((fr ** 2).mean(1))
    voiced = rms > np.percentile(rms, 60) * 0.5
    spec = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    pts = 700 * (10 ** (np.linspace(mel(60), mel(8000), 42) / 2595) - 1)
    bins = np.floor((n + 1) * pts / sr).astype(int)
    bank = np.zeros((40, n // 2 + 1))
    for i in range(40):
        a, b, c = bins[i:i + 3]
        bank[i, a:b] = (np.arange(a, b) - a) / max(1, b - a)
        bank[i, b:c] = (c - np.arange(b, c)) / max(1, c - b)
    tim = dct(np.log(spec @ bank.T + 1e-10), axis=1, norm="ortho")[voiced, 1:21].mean(0)
    f0 = []
    for f in fr[voiced]:
        ac = np.correlate(f, f, "full")[n - 1:]
        lo, hi = sr // 300, sr // 70
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.45 * ac[0]:
            f0.append(sr / k)
    f0 = np.array(f0 or [0.0])
    return float(np.median(f0)), float(np.subtract(*np.percentile(f0, [75, 25]))), tim


def generate(folder, lines, engine):
    started = False
    if not up():
        subprocess.run([CLI, "--timeout", "240", "voices", "list"], env=ENV, capture_output=True)
        started = True
        if not up():
            raise SystemExit("VoiceStudio did not start")
    try:
        os.makedirs(os.path.join(folder, "takes"), exist_ok=True)
        for l in lines:
            for k in range(1, l.get("takes", 3) + 1):
                out = os.path.join(folder, "takes", f"{l['id']}_{k}.wav")
                if os.path.exists(out) and os.path.getsize(out):
                    continue
                r = subprocess.run([CLI, "--url", URL, "--timeout", "1800", "speak", "--voice", VOICE_ID,
                                    "--engine", engine, "--language", "en", "--seed", str(k * 7919 + 11),
                                    "-o", out, "--overwrite", l["text"]], env=ENV, capture_output=True, text=True)
                if r.returncode or not os.path.exists(out):
                    raise SystemExit(f"{l['id']}_{k} failed: {(r.stderr or r.stdout)[-400:]}")
                print("take", l["id"], k, flush=True)
    finally:
        if started:
            subprocess.run([CLI, "stop"], env=ENV, capture_output=True)  # free the GPU and let the desktop app open


def assemble(folder, lines):
    os.makedirs(os.path.join(folder, "proc"), exist_ok=True)
    trim = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,"
            "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,atempo=1.1,aresample=48000")
    rows = {}
    ref_t = feats(REF)[2] if REF else None
    for l in lines:
        for src in sorted(glob.glob(os.path.join(folder, "takes", f"{l['id']}_*.wav"))):
            dst = os.path.join(folder, "proc", os.path.basename(src))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", trim, "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)
            y, _ = sf.read(dst)
            f0, iqr, tim = feats(dst)
            e = np.sqrt(np.convolve(y ** 2, np.ones(2400) / 2400, "same"))
            e = 20 * np.log10(e[e > 1e-4] + 1e-9)
            rows.setdefault(l["id"], []).append(dict(
                file=dst, name=os.path.basename(dst)[:-4], dur=len(y) / SR, f0=f0, iqr=iqr,
                tim=tim,
                dyn=float(np.percentile(e, 90) - np.percentile(e, 40)) if len(e) else 0.0))
    every = [r for v in rows.values() for r in v]
    target = ref_t if ref_t is not None else np.median([r["tim"] for r in every], axis=0)
    for r in every:
        r["dref"] = 1 - float(r["tim"] @ target / (np.linalg.norm(r["tim"]) * np.linalg.norm(target)))
    d = np.array([r["dref"] for r in every])
    f = np.array([r["f0"] for r in every])
    limit = np.median(d) + 2.5 * 1.4826 * np.median(np.abs(d - np.median(d))) + 1e-3
    fmed, fmad = np.median(f), 1.4826 * np.median(np.abs(f - np.median(f))) + 1e-6
    pj = os.path.join(folder, "picks.json")
    forced = json.load(open(pj)) if os.path.exists(pj) else {}
    picks, log = {}, [f"drift limit {limit:.3f}, median pitch {fmed:.0f} Hz"]
    for l in lines:
        rs = rows[l["id"]]
        dm = np.median([r["dur"] for r in rs])
        ok = [r for r in rs if r["dref"] <= limit and abs(r["f0"] - fmed) < 3.5 * fmad and 0.6 * dm < r["dur"] < 1.5 * dm]
        if ok:   # all sound like the voice: take the liveliest
            best = max(ok, key=lambda r: r["iqr"] / 20 + r["dyn"] / 6)
        else:    # none do: take the one closest to the voice
            best = min(rs, key=lambda r: r["dref"] * 3 + abs(r["f0"] - fmed) / 40 + max(0, r["iqr"] - 45) / 40
                       + (5 if not 0.7 * dm < r["dur"] < 1.4 * dm else 0))
        if l["id"] in forced:
            best = next(r for r in rs if r["name"] == forced[l["id"]])
        picks[l["id"]] = best
        log.append(f"{l['id']}: {best['name']} pitch {best['f0']:.0f} drift {best['dref']:.3f}{'' if ok else '  CHECK BY EAR'}")
    open(os.path.join(folder, "picks.txt"), "w").write("\n".join(log))
    print("\n".join(log))

    t, parts, marks = 0.12, [np.zeros(int(0.12 * SR), np.float32)], []
    for l in lines:
        y, _ = sf.read(picks[l["id"]]["file"], dtype="float32")
        n = int(0.006 * SR)
        y[:n] *= np.linspace(0, 1, n)
        y[-n:] *= np.linspace(1, 0, n)
        dur = len(y) / SR
        marks.append({"id": l["id"], "text": l["text"], "start": round(t, 3), "end": round(t + dur, 3)})
        gap = l.get("gap", 0.25) or 1.3
        parts += [y, np.zeros(int(gap * SR), np.float32)]
        t += dur + gap
    x = np.concatenate(parts).astype(np.float32)
    report(x, SR, "before levelling")
    y = level(x, SR)
    report(y, SR, "after levelling ")
    sf.write(os.path.join(folder, "voice.wav"), y, SR, subtype="FLOAT")
    json.dump({"duration": round(len(y) / SR, 3), "lines": marks}, open(os.path.join(folder, "timeline.json"), "w"), indent=1)


if __name__ == "__main__":
    if len(sys.argv) < 2 or not VOICE_ID:
        raise SystemExit("usage: python narrate.py <folder> --voice <your voice id> (or set VOICESTUDIO_VOICE_ID)")
    folder = sys.argv[1]
    engine = arg("--engine", kitconfig.get("VOICESTUDIO_ENGINE", "voxcpm2"))
    lines = json.load(open(os.path.join(folder, "lines.json"), encoding="utf-8"))
    generate(folder, lines, engine)
    assemble(folder, lines)
