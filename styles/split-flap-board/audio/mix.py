"""split-flap-board mix: voice exactly as delivered + one continuous bed at a static gain 19 dB under it + real recorded CC0 / free-licence foley
(split-flap clatter = mechanical keyboard clacks, one per tile flip), then master to -16 LUFS with a 4x-oversampled limiter (true peak <= -1 dBTP).
Needs: voice/voice.wav (your levelled narration at 48 kHz), audio/bed_cut.wav (run bed.py), audio/cues.json (build.mjs), audio/flips.json (node qa/events.mjs),
sound packs (sound/SOURCES.md). The sound cues below follow the cue data in hf/build.mjs: change one, change the other.
usage: python audio/mix.py [bed.wav]   -> audio/mix.wav, master.wav, stems, levels.txt, sfx_cues.txt"""
import os, re, sys, json, subprocess
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000
cues = json.load(open(os.path.join(HERE, "cues.json"))); T, NN, DUR = cues["T"], cues["N"], cues["DUR"]; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
KEYS = P + "/oga-unicae-keyboard/Single Keys/"           # Cherry KC 1000 keypresses, CC0 (OpenGameArt, unicae)
I, R, M = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"   # Kenney, CC0
MK = P + "/mixkit/"                                       # Mixkit sound effects free licence (used inside the video, not redistributed)
rng = np.random.default_rng(16)
flips = json.load(open(os.path.join(HERE, "flips.json")))["flips"]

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
def cut(x, ms, fade=4):
    n = int(ms / 1000 * SR); y = x[:n].copy(); f = int(fade / 1000 * SR); y[-f:] *= np.linspace(1, 0, min(f, len(y))); return y
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)

# ---------- samples ----------
keys = [load(KEYS + f"keypress-{i:03d}.wav") for i in range(1, 33)]
clack = [cut(k, 70) for k in keys]                      # the 'down' of every key: a dry plastic clack, 70 ms
clack_up = [cut(k[int(0.12 * SR):] if len(k) > int(0.2 * SR) else k, 50) for k in keys]
thudS, thudW = load(M + "impactSoft_heavy_000.ogg"), load(M + "impactWood_heavy_000.ogg")
plank, plate, woodl = load(M + "impactPlank_medium_000.ogg"), load(M + "impactPlate_heavy_000.ogg"), load(M + "impactWood_light_000.ogg")
bell = load(M + "impactBell_heavy_000.ogg")
metal, latch = load(R + "metalClick.ogg"), load(R + "metalLatch.ogg")
page1, page2, cloth = load(R + "bookFlip1.ogg"), load(R + "bookFlip2.ogg"), load(R + "cloth1.ogg")
click3, tick, question, conf = load(I + "click_003.ogg"), load(I + "tick_001.ogg"), load(I + "question_001.ogg"), load(I + "confirmation_002.ogg")
dropS, glass = load(I + "drop_002.ogg"), load(I + "glass_002.ogg")
announce = load(MK + "notification/2976-clear-announce-tones.wav")[: int(2.2 * SR)]
doorbell = load(MK + "notification/2866-doorbell-tone.wav")
jet, swoosh, swoosh2 = load(MK + "swoosh/2901-landing-jet-flying-whoosh.wav"), load(MK + "swoosh/1484-quick-swoosh-accent.wav"), load(MK + "swoosh/2050-swoosh-wind-passing.wav")
riserA, riserB = load(MK + "riser/790-cinematic-trailer-riser.wav"), load(MK + "riser/645-cinematic-drama-riser.wav")
heart, hit = load(MK + "impact/1687-deep-heartbeat-impact.wav", False), load(MK + "impact/498-wood-hard-hit.wav")

def fadeout(x, ms=60):
    y = x.copy(); n = int(ms / 1000 * SR); y[-n:] *= np.linspace(1, 0, n); return y
def riser(src, dur, tail_gain=1.0):
    """The last `dur` seconds of a recorded riser (so it peaks at the cue), faded in."""
    n = int(dur * SR); y = src[-n:].copy() if len(src) >= n else np.pad(src, (n - len(src), 0))
    y *= np.linspace(0, 1, n) ** 1.6; return norm(y)

bang1 = lay((thudS, 1.0, 0), (plate, 0.55, 0), (heart[: int(1.6 * SR)], 0.6, 0.0))
bang2 = lay((plank, 0.9, 0), (thudW, 0.8, 0), (hit[: int(1.2 * SR)], 0.45, 0.0))
land = lay((thudS, 1.0, 0), (woodl, 0.5, 0.01))
stamp = lay((plank, 0.9, 0), (cloth, 0.3, 0.0))

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name, quiet=False):
    s = int(round(t * SR))
    if s >= N or s < 0: return
    x = x[: N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20))
    if not quiet: log.append((round(t, 2), name, db))

# ---------- split-flap clatter: one real clack per tile flip, thinned in dense cascades ----------
ft = np.array([f[0] for f in flips]); order = rng.permutation(len(ft))
bins = np.floor(ft / 0.04).astype(int); count = np.bincount(bins)
for idx, (t, _, grp) in enumerate(flips):
    c = count[bins[idx]]
    db = -28.5 - 7 * np.log10(max(1, c) / 2.5) + rng.uniform(-2.5, 2.5)
    k = rng.integers(len(clack)); smp = pitch(clack[k], rng.uniform(0.92, 1.22)) if rng.random() < 0.8 else pitch(clack_up[k], rng.uniform(1.0, 1.3))
    put(t + rng.uniform(-0.004, 0.004), smp, db, "flap", quiet=True)
log.append((0, f"flap clacks x{len(flips)} (Cherry keys, CC0)", -31.5))

# ---------- hits (each on a visual landing) ----------
for t in T["hops"]: put(t + 0.42, pitch(land, 1.3), -22, "house hop lands")
put(T["swalls"], pitch(woodl, 1.1), -24, "SAME WALLS inked"); put(T["scouch"], pitch(woodl, 0.95), -24, "SAME COUCH inked")
put(T["diff"], stamp, -15.5, "DIFFERENT PRICE stamp")
# unit: tape and square
for k in range(9): put(T["unitSq"] - 0.1 + k * (0.11 - 0.006 * k), pitch(latch, 1.0 + 0.04 * k), -25, "plan draw ratchet")
put(T["unitSq"] + 0.5, pitch(tick, 1.25), -22, "dimension"); put(T["unitSq"] + 0.62, pitch(tick, 1.4), -22, "dimension")
# flights and landings
for k, n in enumerate(NN):
    put(n["land"] - 0.6, swoosh2 * 0.9, -22, f"house flies in {k+1}"); put(n["land"], land, -14.5, f"house lands night {k+1}")
    put(n["nightW"], click3, -20, f"pip {k+1}")
    if k < len(NN) - 1: put(NN[k + 1]["in"] - 0.42, swoosh, -25, f"house flies out {k+1}")
put(NN[0]["in"] - 0.42, swoosh, -25, "house flies out (hook)")
put(NN[0]["remarkT"] + 0.05, announce, -22, "BOARDING announcement chime")
put(NN[1]["remarkT"] + 0.15, pitch(conf, 1.1), -21, "7X cheaper"); put(NN[3]["remarkT"] + 0.15, pitch(conf, 0.95), -21, "8X cheaper")
put(NN[4]["remarkT"] + 0.2, pitch(click3, 0.8), -22, "2.4X")
# the first bang: a riser into MONACO's price locking
put(T["bang1"] - 1.65, riser(riserB, 1.65), -23, "riser (Monaco)")
put(T["bang1"], bang1, -10.5, "BANG 1: $6.2M locks")
put(NN[5]["remarkT"] + 0.02, pitch(thudW, 0.8), -18, "78X")
# the turn
for i in range(6): put(T["turnRowT"] + i * 0.2 - 0.05, pitch(dropS, 0.9 + 0.05 * i), -23, f"row {i+1}")
put(T["turnQ1"], pitch(tick, 1.0), -22, "WHAT WERE YOU"); put(T["turnQ2"] + 0.15, pitch(question, 0.95), -19, "question tick (paying for?)")
# the twist
put(T["twistA"] - 0.1, page1, -17, "pass slides in (abroad)"); put(T["twistA"] - 0.1, swoosh2, -26, "pass whoosh")
put(T["twistB"] - 0.1, page2, -17, "pass slides in (living in Portugal)"); put(T["twistB"] - 0.1, swoosh2, -26, "pass whoosh")
put(T["twistA"] + 0.35, pitch(glass, 1.2), -26, "eye"); put(T["twistB"] + 0.35, pitch(glass, 1.0), -26, "eye")
put(T["bang2"] - 1.05, riser(riserA, 1.05), -24, "riser (+26.5%)")
put(T["bang2"], bang2, -12, "BANG 2: +26.5% stamp")
# lesson and end
put(T["luckT"] + 0.05, pitch(doorbell, 1.0), -20, "Luckily chime")
put(T["unluckT"] + 0.05, pitch(woodl, 0.75), -15, "Unluckily knock")
for k, te in enumerate(T["eyeT"]): put(te + 0.02, pitch(glass, 0.9 + 0.12 * k), -25, f"eye {k+1} opens")
for s in T["sky"][7:]: put(s["t"], pitch(tick, 0.9), -25, "sky swap")
put(T["endPass"] - 0.1, page1, -18, "pass slides up"); put(T["endPass"] - 0.1, swoosh2, -27, "pass whoosh")
put(T["endRow2"] + 0.44, pitch(bell, 1.5)[: int(1.2 * SR)] * 0.5, -22, "today? ding")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
if sr != SR: v = resample_poly(v, SR, sr, axis=0).astype(np.float32)
voice = np.zeros((N, 2), np.float32); voice[:len(v)] = v[:, [0, 0]] if v.shape[1] == 1 else v[:, :2]   # level untouched
bedf = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "bed_cut.wav")
if os.path.exists(bedf):
    bed, sr = sf.read(bedf, dtype="float32", always_2d=True)
    if sr != SR: bed = resample_poly(bed, SR, sr, axis=0).astype(np.float32)
    bed = bed[:N] if bed.shape[1] == 2 else np.repeat(bed[:N], 2, 1)
else:
    print("NO BED: building SFX-only test mix"); bed = np.zeros((N, 2), np.float32)
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav"))
if np.abs(bed).max() > 0:
    sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT"); lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav")); os.remove(os.path.join(HERE, "_bed_raw.wav"))
    bed_gain = (lv - 19.0) - lb; bed = bed * 10 ** (bed_gain / 20)
else: bed_gain = 0.0
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice + bed[:N] + sfx[:N]
sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")

# ---------- master ----------
mix_p, out = os.path.join(HERE, "mix.wav"), os.path.join(HERE, "master.wav")
I0, _, _ = measure(mix_p); gain = -16.0 - I0
for it in range(5):
    ff(["-i", mix_p, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", out])
    Im, LRA, TP = measure(out); print(f"pass {it}: gain {gain:+.2f} dB -> I {Im} LUFS, TP {TP} dBTP")
    if abs(Im + 16) <= 0.1 and TP <= -1.0: break
    gain += -16.0 - Im
txt = (f"voice stem {lv} LUFS (as delivered, never ridden)\nbed static gain {bed_gain:+.2f} dB -> {lv - 19.0:.1f} LUFS (19 dB under the voice)\n"
       f"master gain {gain:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)} named + {len(flips)} flap clacks\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
