"""retro-web-desktop mix: voice exactly as delivered + one continuous bed at a static gain 19 dB under it + CC0 recorded foley
(Kenney, OpenGameArt keyboard, Mixkit), then master to -16 LUFS with a 4x-oversampled limiter (true peak <= -1 dBTP).
Needs: voice/voice.wav (your levelled narration, see tools/level_voice.py), audio/bed_cut.wav (run bed.py first), sound packs
(sound/SOURCES.md). The sound cues below are tied to the cue table Q in hf/build.mjs: change one, change the other.
usage: python audio/mix.py [bed.wav]  -> audio/mix.wav, master.wav, stems, levels.txt, sfx_cues.txt"""
import os, re, sys, json, subprocess
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CUES = json.load(open(os.path.join(ROOT, "hf", "cues.json"))); Q = CUES["Q"]
SR = 48000; DUR = CUES["DUR"]; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
I, R, M = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"
U, KB, MX = P + "/kenney-ui-audio/Audio/", P + "/oga-unicae-keyboard/Single Keys/", P + "/mixkit/"
rng = np.random.default_rng(14)

def ff(args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
def measure(path):
    s = ff(["-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA"), g("Peak")
def load(path):
    tmp = os.path.join(HERE, "_dec.wav"); ff(["-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", tmp])
    x, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    nz = np.where(np.abs(x) > 0.01 * (np.abs(x).max() + 1e-9))[0]
    x = x[nz[0]:] if len(nz) else x
    return x / (np.abs(x).max() + 1e-9)
def norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x).astype(np.float32)
def lp(x, f): return sosfilt(butter(2, f, "lowpass", fs=SR, output="sos"), x).astype(np.float32)
def env(n, a, d): t = np.arange(n) / SR; return (np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)).astype(np.float32)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def air(dur=0.3, lo=700, hi=5000):
    n = int(dur * SR); return norm(bp(rng.standard_normal(n).astype(np.float32), lo, hi) * np.sin(np.linspace(0, np.pi, n)) ** 2)
def sub(dur=0.8, f0=58):
    t = np.arange(int(dur * SR)) / SR; f = f0 * (1 + 0.7 * np.exp(-t * 20))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.004, dur / 4.5))
def riser(dur=0.9):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    x = lp(rng.standard_normal(n).astype(np.float32), 5000) * t ** 2.6
    s = np.sin(2 * np.pi * np.cumsum(180 + 420 * t ** 2) / SR) * t ** 3 * 0.45
    return norm((x + s) * np.minimum(1, (n - np.arange(n)) / (0.02 * SR)))
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts:
        s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)

# ---------- recorded samples ----------
tick, tick2 = load(I + "tick_001.ogg"), load(I + "tick_002.ogg")
confirm, question = load(I + "confirmation_001.ogg"), load(I + "question_001.ogg")
drop, pluck = load(I + "drop_002.ogg"), load(I + "pluck_002.ogg")
mclick, mrel = load(U + "mouseclick1.ogg"), load(U + "mouserelease1.ogg")
roll1, roll3 = load(U + "rollover1.ogg"), load(U + "rollover3.ogg")
sw1, sw2 = load(U + "switch2.ogg"), load(U + "switch7.ogg")
keys = [load(KB + f"keypress-{k:03d}.wav") for k in (1, 3, 5, 8, 11, 14, 17, 20)]
coins, coins2 = load(R + "handleCoins.ogg"), load(R + "handleCoins2.ogg")
paper, metal, latch = load(R + "bookPlace2.ogg"), load(R + "metalClick.ogg"), load(R + "metalLatch.ogg")
wood, plate, soft = load(M + "impactWood_heavy_000.ogg"), load(M + "impactPlate_heavy_000.ogg"), load(M + "impactSoft_heavy_000.ogg")
woodl, tin, plank = load(M + "impactWood_light_000.ogg"), load(M + "impactTin_medium_000.ogg"), load(M + "impactPlank_medium_000.ogg")
bubble = load(MX + "bubble/3000-water-bubble.wav")

stamp = lay((plank, 0.9, 0), (sub(0.4, 70), 0.8, 0.0), (paper, 0.5, 0.01))
thud = lay((wood, 0.8, 0), (sub(0.35, 80), 0.7, 0))
popfx = lay((drop, 0.8, 0), (mclick, 0.6, 0.0))
pagefx = lay((sw1, 0.9, 0.0), (air(0.26, 900, 6000), 0.45, 0.0))
big1 = lay((sub(0.9, 56), 1.0, 0), (wood, 0.55, 0), (coins, 0.6, 0.06))
big2 = lay((sub(1.1, 48), 1.0, 0), (plate, 0.4, 0), (wood, 0.55, 0))
big3 = lay((sub(0.9, 54), 1.0, 0), (soft, 0.7, 0), (tin, 0.35, 0.0))

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name):
    s = int(round(t * SR))
    if s >= N or s < 0: return
    x = x[:N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20)); log.append((round(t, 2), name, db))
def typing(s, a, b, db=-25, name="key"):
    n = len(s)
    for k, ch in enumerate(s):
        t = a + (k + 1) / n * (b - a)
        if ch == " ": put(t, pitch(keys[3], 0.85), db - 3, name + " space")
        else: put(t, pitch(keys[(k * 5) % len(keys)], 0.97 + 0.03 * (k % 3)), db, name)

# ---- hook: the clock runs out on "eBay" ----
put(0.14, pitch(woodl, 0.9), -21, "2002 tag")
for k in range(7): put(Q["won"] + k * (Q["ebay"] - Q["won"]) / 7, pitch(tick, 1.0 + 0.03 * k), -18, "clock tick")
put(Q["ebay"], lay((confirm, 1, 0), (soft, 0.5, 0)), -15, "auction closed")
put(Q["town"], air(0.7, 400, 4000), -27, "burst spin")
# ---- the page reloads (dial-up) ----
for k in range(8): put(Q["load1"] + k * 0.0675, pitch(tick2, 0.7 + 0.05 * k), -24, "load step")
put(Q["load1"], air(0.55, 1200, 3200), -27, "dial hiss")
typing("Bridgeville,", Q["bridge"], Q["bridge"] + 0.46); typing("California.", Q["cal"], Q["cal"] + 0.54)
typing("Humboldt County", 5.7, 6.0, -29)
for k in range(14): put(Q["bidding"] + k * 0.1, pitch(tick, 0.9 + 0.05 * k), -26, "lcd roll")
# ---- bid ladder ----
put(Q["almost"], pagefx, -17, "page")
for k in range(22): put(Q["n250"] + k * 0.037, pitch(tick2, 1.0 + 0.012 * k), -27, "bid count")
for k in range(24): put(Q["almost"] + 0.15 + k * 0.083, pitch(tick, 0.85 + 0.02 * k), -29, "bars")
put(9.76, riser(0.62), -20, "riser")                                    # builds, stops, then a real hold
for k in range(10): put(Q["mill"] + 0.1 + k * (0.9 / 10) ** 1 * (1 - k * 0.04), pitch(tick, 1.1 + 0.05 * k), -22, "climb")
put(Q["million"], big1, -10.5, "BIG 1 million")
for k in range(5): put(Q["million"] + 0.1 + k * 0.15, pitch(tick2, 1.3), -24, "flash")
put(Q["sellers"], sw2, -20, "row slide")
put(Q["n775"], lay((mclick, 1, 0), (pluck, 0.7, 0)), -16, "775")
put(Q["thats"], air(0.5, 300, 2500), -24, "bracket")
put(Q["dbl"], stamp, -11, "x2.3 stamp")
# ---- what a town comes with ----
put(Q["so"], pagefx, -17, "page")
typing("What does a whole town come with?", Q["so"] + 0.12, Q["with"] + 0.32, -26)
put(Q["with"] + 0.1, question, -23, "hmm")
for k, key in enumerate(("post", "zip", "cem", "river")): put(Q[key], pitch(lay((mclick, 1, 0), (pluck, 0.8, 0.0)), 1 + 0.06 * k), -15, f"check {key}")
put(Q["waterIn"], lay((popfx, 1, 0), (bubble, 0.6, 0.02)), -19, "water pop")
put(Q["waterOut"], mrel, -17, "close click")
put(Q["lightsIn"], popfx, -19, "lights pop")
put(Q["lightsOut"] - 0.8, riser(0.8), -21, "riser")                     # builds under "the street lights", then a hold
put(Q["lightsOut"], mrel, -19, "close click")
put(Q["even"], big2, -9, "BIG 2 even the street lights")
put(Q["evenOut"], mrel, -17, "close click")
for k in range(24): put(Q["fig0"] + 0.06 + k * ((Q["fig1"] - Q["fig0"] - 0.06) / 24), pitch(tick2, 0.9 + 0.016 * k), -25, "tenant")
put(Q["landlord"], popfx, -19, "landlord pop")
typing("whoever won", Q["whoever"], Q["ok"] - 0.04, -26)
put(Q["ok"], mrel, -18, "ok click")
# ---- luckily / unluckily ----
put(Q["lucky"], lay((confirm, 1, 0), (coins2, 0.5, 0.05)), -15, "winner chime")
for k in range(16): put(Q["world"] + k * 0.075, pitch(tick, 1.5 + 0.02 * k), -27, "ping")
put(Q["unl"], lay((sw1, 1, 0), (soft, 0.4, 0)), -19, "wait box")
for k in range(5): put(Q["unl"] + 0.2 + k * 0.28, pitch(tick2, 0.7), -29, "wait tick")
put(Q["paid"] - 0.9, riser(0.86), -21, "riser")
put(Q["paid"], big3, -10, "BIG 3 never paid")
put(Q["retry1"], mclick, -17, "retry click"); put(Q["retry1"] + 0.06, pitch(soft, 1.4), -22, "error again")
put(Q["retry2"], mclick, -17, "retry click"); put(Q["retry2"] + 0.06, pitch(soft, 1.5), -23, "error again")
# ---- the gap ----
put(Q["in2004"], pagefx, -17, "page")
for k in range(16): put(Q["in2004"] + 0.1 + k * 0.058, pitch(tick, 0.9 + 0.02 * k), -28, "bar 1")
for k in range(14): put(Q["real"] - 0.2 + k * 0.065, pitch(tick, 0.8 + 0.02 * k), -28, "bar 2")
put(Q["real"], stamp, -13, "SOLD stamp")
for k in range(20): put(Q["v700"] + k * 0.047, pitch(tick2, 1.0 + 0.012 * k), -27, "700 roll")
put(Q["v700"] + 0.95, coins, -19, "register")
put(Q["notEven"], thud, -14, "not even half")
put(Q["half"], air(0.6, 300, 2500), -24, "pie spin"); put(Q["half"] + 0.05, sw2, -21, "cents")
# ---- fame is not funding ----
put(Q["yet"], pagefx, -17, "page")
typing("bridgeville california town", Q["yet"] + 0.12, Q["yet"] + 1.15, -26)
put(Q["yet"] + 1.3, mclick, -20, "results"); put(Q["first"] - 0.05, air(0.4, 800, 4000), -25, "marker")
for k in range(14): put(Q["att"] + k * 0.062, pitch(tick, 0.8 + 0.05 * k), -25, "fame")
put(Q["att"] + 0.9, lay((confirm, 1, 0), (coins2, 0.0, 0)), -20, "fame full")
put(Q["notFunded"], lay((pitch(drop, 0.7), 1, 0), (soft, 0.4, 0)), -19, "paid $0")
# ---- lesson + callback ----
put(Q["bids"] - 0.14, popfx, -19, "notepad")
typing("Bids aren't buyers.", Q["bids"], Q["buyers"] + 0.34, -25)
put(Q["so2"] - 0.12, mclick, -19, "notepad close")
put(Q["so2"], popfx, -19, "bid pop")
put(Q["street"] + 0.3, lay((mclick, 1, 0), (pluck, 0.8, 0)), -15, "check lights")
put(Q["end"] - 0.2, lay((confirm, 1, 0), (woodl, 0.5, 0.0)), -22, "resolve")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
if sr != SR: v = resample_poly(v, SR, sr, axis=0).astype(np.float32)
voice = np.zeros((N, 2), np.float32); voice[:len(v)] = v[:N, [0, 0]] if v.shape[1] == 1 else v[:N, :2]   # level untouched
bed_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "bed_cut.wav")
bed, sr = sf.read(bed_path, dtype="float32", always_2d=True)
if sr != SR: bed = resample_poly(bed, SR, sr, axis=0).astype(np.float32)
if bed.shape[1] == 1: bed = bed[:, [0, 0]]
bed = bed[:N]
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav")); lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav"))
bed_gain = (lv - 19.0) - lb
bed = bed * 10 ** (bed_gain / 20)
os.remove(os.path.join(HERE, "_bed_raw.wav"))
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT")
sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice[:len(bed)] + bed + sfx[:len(bed)]
sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")

# ---------- master ----------
mix_p, out = os.path.join(HERE, "mix.wav"), os.path.join(HERE, "master.wav")
I0, _, _ = measure(mix_p); gain = -16.0 - I0
for it in range(5):
    ff(["-i", mix_p, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", out])
    Im, LRA, TP = measure(out); print(f"pass {it}: gain {gain:+.2f} dB -> I {Im} LUFS, TP {TP} dBTP")
    if abs(Im + 16) <= 0.1 and TP <= -1.0: break
    gain += -16.0 - Im
txt = (f"voice stem {lv} LUFS (as delivered)\nbed static gain {bed_gain:+.2f} dB -> {lv - 19.0:.1f} LUFS (19 dB under the voice)\n"
       f"master gain {gain:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)}\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
