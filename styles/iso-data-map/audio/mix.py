"""iso-data-map mix: voice exactly as delivered + ONE continuous ACE-Step bed (flattened, static gain 19 dB under the voice, grid-aligned to the
film's hits) + real recorded CC0 / free-licence foley on every cue, then master to -16 LUFS with a 4x-oversampled limiter (TP <= -1.4 dBTP).
Needs: voice/voice.wav + voice/timeline.json (tools/narrate.py), audio/cues.json (node film/render.mjs cues), audio/music/bed.wav and
audio/music/bed.beatmap.json (ace-music skill, then the beat-map skill on the bed), sound packs (sound/SOURCES.md).
The sound cues are the film's own list: change a time in film/film.js, re-run "render.mjs cues", re-run this.
usage: python audio/mix.py   -> audio/stem_*.wav, mix.wav, master.wav, levels.txt, sfx_cues.txt"""
import os, re, json, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, resample_poly, oaconvolve

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000
TL = json.load(open(os.path.join(ROOT, "voice", "timeline.json"))); DUR = TL["duration"]; N = int(round((DUR + 0.1) * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
I, R, M = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"   # Kenney, CC0
MK = P + "/mixkit/"                                                                                                     # Mixkit free licence (credit in caption)
rng = np.random.default_rng(19)
cues = json.load(open(os.path.join(HERE, "cues.json")))
HIT0 = next(c["t"] for c in cues if c["type"] == "hit")      # the first small hit (the stamped pill): a bar line of the bed lands here
WIN0 = next(c["t"] for c in cues if c["type"] == "bang3")    # the closing bang

def ff(args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
def measure(path):
    s = ff(["-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA"), g("Peak")
def load(path, trim=True):
    tmp = os.path.join(HERE, "_dec.wav"); ff(["-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", tmp])
    x, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    if trim:
        nz = np.where(np.abs(x) > 0.02 * (np.abs(x).max() + 1e-9))[0]; x = x[nz[0]:] if len(nz) else x
    return x / (np.abs(x).max() + 1e-9)
def norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def fadeout(x, ms=60):
    y = x.copy(); n = min(len(y), int(ms / 1000 * SR)); y[-n:] *= np.linspace(1, 0, n); return y
def fadein(x, ms=12):
    y = x.copy(); n = min(len(y), int(ms / 1000 * SR)); y[:n] *= np.linspace(0, 1, n); return y
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)
def seg(x, sec, tail=True):                       # a recorded whoosh trimmed to `sec`, peaking at its end (or start)
    n = int(sec * SR); y = x[-n:] if (tail and len(x) >= n) else x[:n]; return fadein(fadeout(y.copy(), 120), 20)

# ---------- samples (every one is a recorded file from the packs) ----------
thudS, plank, plate = load(M + "impactSoft_heavy_000.ogg"), load(M + "impactPlank_medium_000.ogg"), load(M + "impactPlate_heavy_000.ogg")
woodl, woodm, woodh = load(M + "impactWood_light_000.ogg"), load(M + "impactWood_medium_001.ogg"), load(M + "impactWood_heavy_000.ogg")
bellH, bellH3, glassM = load(M + "impactBell_heavy_001.ogg"), load(M + "impactBell_heavy_003.ogg"), load(M + "impactGlass_medium_000.ogg")
metalH = load(M + "impactMetal_heavy_001.ogg")
punch = load(M + "impactPunch_medium_000.ogg")
ticks = [load(I + f) for f in ("tick_001.ogg", "tick_002.ogg", "tick_004.ogg")]
drops = [load(I + f"drop_00{i}.ogg") for i in (1, 2, 3, 4)]
selects = [load(I + f"select_00{i}.ogg") for i in (1, 2, 3)]
opens = [load(I + f"open_00{i}.ogg") for i in (1, 2, 3)]
conf = load(I + "confirmation_002.ogg"); maxi = load(I + "maximize_003.ogg"); glassI = [load(I + f"glass_00{i}.ogg") for i in (1, 2, 3, 4, 5, 6)]
steps = [load(M + f"footstep_concrete_00{i}.ogg") for i in range(5)]
flip = [load(R + f) for f in ("bookFlip1.ogg", "bookFlip2.ogg", "bookFlip3.ogg")]; cloth = [load(R + f"cloth{i}.ogg") for i in (1, 2, 3)]
w_air, w_fast, w_long, w_cine = load(MK + "whoosh/1492-air-woosh.wav"), load(MK + "swoosh/1467-fast-air-sweep-transition.wav"), load(MK + "swoosh/863-long-sweeping-air-swoosh.wav"), load(MK + "swoosh/1461-cinematic-wind-swoosh.wav")
w_pass = load(MK + "swoosh/2050-swoosh-wind-passing.wav")

bangA = lay((plank, 0.9, 0), (woodh, 0.8, 0), (plate, 0.5, 0.0))                       # bang 1: the pill stamps (wood + plank)
bangB = lay((plate, 1.0, 0), (metalH, 0.55, 0.0), (bellH[: int(1.8 * SR)], 0.55, 0.01), (thudS, 0.6, 0))   # bang 2: the 59 cap
bangC = lay((thudS, 1.0, 0), (bellH3[: int(2.2 * SR)], 0.6, 0.0), (woodh, 0.5, 0.0))   # bang 3: the windows light

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name, quiet=False):
    s = int(round(t * SR))
    if s >= N or s < 0: return
    x = x[: N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20))
    if not quiet: log.append((round(t, 2), name, db))
pick = lambda L: L[rng.integers(len(L))]

# ---------- cues from the film itself ----------
for c in cues:
    t, ty = c["t"], c["type"]
    if ty == "tick":
        f = 0.9 + 0.55 * c["n"] / 59.0                                           # pitch climbs with the stack: a riser made of ticks
        put(t, pitch(pick(ticks), f), -26 + min(7, c["n"] / 8), "slab tick", quiet=True)
    elif ty == "bang": put(t, bangB, -11.5, "BANG 2: the 59 cap lands")
    elif ty == "cap": put(t, lay((woodm, 1.0, 0), (bellH[: int(0.9 * SR)], 0.3, 0.0)), -20, f"{c['v']} cap lands")
    elif ty == "hit": put(t, bangA, -12.5, "BANG 1: pill stamps on 'post the street'")
    elif ty == "bang3": put(t, bangC, -11.5, "BANG 3: windows light")
    elif ty == "light": put(t, pitch(glassI[int((t * 10) % 6)], 1.1 + 0.05 * (round((t - WIN0) / 0.1) % 6)), -24, "window chime")
    elif ty == "pin": put(t, pick(drops), -20, "pin drops")
    elif ty == "chip": put(t, lay((pick(opens), 1.0, 0), (pick(flip), 0.4, 0.0)), -21, "chip rises")
    elif ty == "card": put(t, lay((maxi, 0.8, 0), (conf, 0.8, 0.05)), -20, "brand card rises")
    elif ty == "pill": put(t, lay((pick(selects), 1.0, 0), (woodl, 0.7, 0.0)), -19, "close pill lands")
    elif ty == "step": put(t, pitch(pick(steps), rng.uniform(0.95, 1.2)), -27, "footstep", quiet=True)
    elif ty == "flap": put(t, pick(flip), -20, "slide card flaps up")
    elif ty == "swipe": put(t, lay((pick(cloth), 1.0, 0), (seg(w_pass, 0.5, False), 0.5, 0.0)), -21, "carousel swipe")
    elif ty == "thud": put(t, pitch(thudS, 0.8), -22, "ground thud")
    elif ty == "whoosh":
        L = c["len"]; src = w_long if L > 1.8 else (w_air if L > 1.15 else w_fast)
        put(t - 0.05, seg(src, L, False), -23.5, f"camera whoosh {L}s")
log.append((0, "slab ticks x%d (pitch climbs = riser; frozen 0.30 s before the 59 cap)" % sum(1 for c in cues if c["type"] == "tick"), -24))
log.append((0, "footsteps x%d on the walk" % sum(1 for c in cues if c["type"] == "step"), -27))

# ---------- bed: flattened to a near-constant level, grid-aligned so a bar line falls on the first hit (pill stamp) ----------
bm = json.load(open(os.path.join(HERE, "music", "bed.beatmap.json")))
beat = 60 / bm["tempo"]; fd = bm["first_downbeat"]
OFF = (fd + 2 * 4 * beat) - HIT0                       # film t=HIT0 sits on a bar line (a downbeat), two bars into the bed
b, sr = sf.read(os.path.join(HERE, "music", "bed.wav"), dtype="float32", always_2d=True)
if sr != SR: b = resample_poly(b, SR, sr, axis=0).astype(np.float32)
b = b[:, :2] if b.shape[1] >= 2 else np.repeat(b, 2, 1)
o = int(round(OFF * SR)); bed = b[o:o + N]
if len(bed) < N: bed = np.pad(bed, ((0, N - len(bed)), (0, 0)))
env = np.sqrt(oaconvolve(np.mean(bed ** 2, 1), np.ones(int(0.4 * SR)) / int(0.4 * SR), mode="same") + 1e-9)       # slow RMS
sos = butter(2, 0.35, "low", fs=SR, output="sos"); sm = np.exp(sosfiltfilt(sos, np.log(env)))
gain = np.clip(np.median(sm) / sm, 0.6, 1.6); bed = bed * gain[:, None]                                       # flatten dips so there is no level change
tail = int(0.9 * SR); bed[-tail:] *= np.linspace(1, 0, tail)[:, None]                                          # soft end after the last frame's voice
# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
if sr != SR: v = resample_poly(v, SR, sr, axis=0).astype(np.float32)
voice = np.zeros((N, 2), np.float32); voice[:len(v)] = v[:, [0, 0]] if v.shape[1] == 1 else v[:, :2]   # level untouched
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT"); lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav"))
sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT"); lb, lra_b, _ = measure(os.path.join(HERE, "_bed_raw.wav")); os.remove(os.path.join(HERE, "_bed_raw.wav"))
bed_gain = (lv - 19.0) - lb; bed = (bed * 10 ** (bed_gain / 20)).astype(np.float32)
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice + bed[:N] + sfx[:N]
sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")

# ---------- master ----------
mix_p, out = os.path.join(HERE, "mix.wav"), os.path.join(HERE, "master.wav")
I0, _, _ = measure(mix_p); g = -16.0 - I0
for it in range(6):
    ff(["-i", mix_p, "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit=0.78:attack=2:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", out])
    Im, LRA, TP = measure(out); print(f"pass {it}: gain {g:+.2f} dB -> I {Im} LUFS, TP {TP} dBTP")
    if abs(Im + 16) <= 0.1 and TP <= -1.5: break
    g += -16.0 - Im
txt = (f"voice stem {lv} LUFS (as delivered, never ridden)\nbed offset {OFF:.3f} s into the bed (bar line on {HIT0:.3f} s); flattened; static gain {bed_gain:+.2f} dB -> {lv - 19.0:.1f} LUFS (19 dB under the voice)\n"
       f"master gain {g:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)} named lines\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
