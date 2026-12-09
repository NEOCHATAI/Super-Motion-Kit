"""Swiss poster mix: voice exactly as delivered + one continuous bed at a static gain 19 dB under it + CC0 / own
effects, then master to -16 LUFS (true peak <= -1 dBTP). Run bed.py first.
usage: python mix.py   -> mix.wav, master.wav, stems, levels.txt"""
import os, re, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000; DUR = 57.6; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
I, R, M = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"
rng = np.random.default_rng(13)

def ff(args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
def measure(path):
    s = ff(["-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA"), g("Peak")

def load(path):
    tmp = os.path.join(HERE, "_dec.wav"); ff(["-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", tmp])
    x, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    nz = np.where(np.abs(x) > 0.01 * (np.abs(x).max() + 1e-9))[0]
    x = x[nz[0]:] if len(nz) else x                      # trim lead-in so the transient lands on the cue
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
def chime(f=1046.5, dur=0.9):
    t = np.arange(int(dur * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / d) for m, a, d in ((1, 1, .35), (2.0, .35, .2), (3.01, .18, .12)))
    return norm(x * np.minimum(1, t / 0.004))
def hmm(dur=0.62):
    """A closed-mouth 'hmm?' made from harmonics: pitch dips then rises like a question."""
    n = int(dur * SR); t = np.linspace(0, 1, n)
    f0 = np.interp(t, [0, 0.25, 0.55, 1], [150, 138, 150, 232]) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t * dur))
    ph = 2 * np.pi * np.cumsum(f0) / SR
    src = sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 24))
    x = lp(src.astype(np.float32), 380) * 1.0 + bp(src.astype(np.float32), 850, 1150) * 0.28 + bp(src.astype(np.float32), 2000, 2500) * 0.07
    e = np.interp(t, [0, 0.05, 0.16, 0.30, 0.42, 0.82, 1], [0, 0.55, 0.75, 0.25, 0.9, 0.8, 0])   # "h-mm?"
    breath = bp(rng.standard_normal(n).astype(np.float32), 600, 3000) * np.exp(-t * 28) * 0.5
    return norm(x * e + breath)
def roll(dur=1.9):
    n = int(dur * SR); t = np.arange(n) / SR
    body = lp(rng.standard_normal(n).astype(np.float32), 900) * (0.55 + 0.45 * np.sin(2 * np.pi * 13 * t))
    w = np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.3)
    return norm(body * w)
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts:
        s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)

# ---------- samples ----------
tick, tick2 = load(I + "tick_001.ogg"), load(I + "tick_002.ogg")
switch, switch2 = load(I + "switch_002.ogg"), load(I + "switch_001.ogg")
click, click2 = load(I + "click_001.ogg"), load(I + "click_003.ogg")
drop, pluck, confirm = load(I + "drop_002.ogg"), load(I + "pluck_002.ogg"), load(I + "confirmation_001.ogg")
question, scroll = load(I + "question_001.ogg"), load(I + "scroll_002.ogg")
coins, coins2 = load(R + "handleCoins.ogg"), load(R + "handleCoins2.ogg")
paper, metal, latch, door = load(R + "bookPlace2.ogg"), load(R + "metalClick.ogg"), load(R + "metalLatch.ogg"), load(R + "doorClose_2.ogg")
wood, plate, soft = load(M + "impactWood_heavy_000.ogg"), load(M + "impactPlate_heavy_000.ogg"), load(M + "impactSoft_heavy_000.ogg")
woodl, tin, plank = load(M + "impactWood_light_000.ogg"), load(M + "impactTin_medium_000.ogg"), load(M + "impactPlank_medium_000.ogg")

snapw = lay((switch, 1.0, 0.02), (air(0.26), 0.45, 0.0))                # grid wipe: air + mechanical latch
counter = lay((metal, 1.0, 0), (tick, 0.8, 0.0), (latch, 0.5, 0.05))     # the catch counter
thud = lay((wood, 0.8, 0), (sub(0.35, 80), 0.7, 0))
stamp = lay((plank, 0.9, 0), (sub(0.4, 70), 0.8, 0.0), (paper, 0.5, 0.01))
big1 = lay((sub(0.9, 56), 1.0, 0), (wood, 0.55, 0), (coins, 0.6, 0.06))
big2 = lay((sub(1.1, 48), 1.0, 0), (plate, 0.4, 0), (wood, 0.55, 0))
big3 = lay((sub(0.9, 54), 1.0, 0), (soft, 0.7, 0), (tin, 0.35, 0.0))

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name):
    s = int(round(t * SR))
    if s >= N: return
    x = x[:N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20)); log.append((round(t, 2), name, db))

# grid wipes (cue = the moment the next poster starts to wipe in)
for t in (6.30, 8.88, 11.08, 15.00, 21.82, 27.14, 33.96, 36.02, 39.36, 43.64, 49.58, 53.46): put(t, snapw, -17, "wipe")
# counter tick on each catch
for t in (11.24, 15.18, 22.06, 27.40): put(t, counter, -12, "catch counter")
# hook
put(1.62, lay((click, 1, 0), (soft, 0.5, 0)), -15, "pay")
for k, t in enumerate((3.44, 3.62, 3.82, 4.04)): put(t, pitch(drop, 1 + 0.07 * k), -19, "family")
for k in range(8): put(4.46 + k * 0.085, pitch(tick2, 1.0 + 0.02 * k), -19, "flap")
put(5.14, big1, -10.5, "BIG 1 money")
# four catches
for k, t in enumerate((6.82, 6.96, 7.10, 7.24)): put(t, pitch(woodl, 0.95 + 0.08 * k), -15, "square")
put(8.54, air(0.34, 900, 6000), -21, "dock")
# running out of people
put(9.06, pitch(tin, 0.72), -22, "cowbell")
for k in range(8): put(9.72 + k * 0.145, pitch(tick, 1.12 - 0.045 * k), -21, "population tick")
# catch 1
put(11.22, thud, -14, "numeral")
for k in range(12): put(11.36 + k * 0.115, pitch(tick2, 0.9 + 0.035 * k), -25, "ruler")
put(12.18, switch2, -18, "Age")
put(14.10, lay((pluck, 1, 0), (woodl, 0.7, 0)), -13, "45")
# catch 2
put(15.16, thud, -14, "numeral")
put(16.14, switch2, -19, "buy"); put(16.72, switch2, -20, "build")
put(17.68, air(1.1, 250, 1800), -22, "house rises")
for k in range(14): put(17.90 + k * 0.095, pitch(click2, 0.9 + 0.025 * k), -23, "count up")
put(19.40, confirm, -20, "CHF")
put(20.08, coins2, -15, "their money")
put(20.42, thud, -13, "x2"); put(20.80, pitch(thud, 1.12), -13, "x3")
# catch 3
put(22.04, thud, -14, "numeral")
for k in range(10): put(22.99 + k * 0.075, pitch(tick, 0.92 + 0.03 * k), -20, "year flip")
for k in range(3): put(24.04 + k * 0.13, pitch(woodl, 0.8 + 0.1 * k), -18, "years pass")
put(24.10, door, -17, "leaving")
put(24.80, stamp, -9.5, "stamp")
for k in range(3): put(25.14 + k * 0.14, pitch(coins, 1.15 + 0.08 * k), -19, "pay back")
put(26.06, switch, -15, "kids")
# catch 4
put(27.40, pitch(thud, 0.85), -12, "numeral drop")
put(27.70, riser(0.88), -18, "riser")
put(28.58, big2, -9, "BIG 2 the big one")
put(29.14, switch2, -18, "not swiss"); put(30.34, click, -18, "permit")
put(31.56, click2, -20, "label")
for k in range(10): put(32.06 + k * 0.145, pitch(latch, 1.1 + 0.04 * k), -24, "ratchet")
put(32.38, woodl, -17, "five"); put(32.80, woodl, -17, "ten")
# luckily
for k in range(14): put(34.20 + ((k * 5) % 14) * 0.085, air(0.4, 1200 + 150 * k, 7000), -28, "rays")
put(35.38, chime(1174.7), -19, "heard")
# unluckily
for k, t in enumerate((36.12, 36.34, 36.56, 36.76, 36.96)): put(t, pitch(drop, 1 + 0.12 * k), -17, "viral")
put(37.14, paper, -15, "fine print lands")
put(37.94, lay((soft, 1, 0), (sub(0.3, 90), 0.6, 0)), -14, "not")
put(38.70, question, -24, "viral ripple")
# data
for k in range(30): put(39.60 + 1.35 * (1 - (1 - k / 30) ** (1 / 3)), pitch(tick2, 1.25), -26, "counter")
put(40.66, switch2, -20, "requests")
put(42.06, pitch(question, 0.9), -20, "approved?")
put(42.84, air(0.28, 600, 5000), -19, "21 fly")
put(42.98, big3, -10, "BIG 3 twenty-one")
# thirty-three
put(43.92, switch, -18, "twist")
put(45.00, thud, -16, "33")
for k in range(33): put(44.82 + k * 0.034, pitch(tick, 0.9 + 0.016 * k), -25, "neighbor")
for k in range(24): put(46.62 + k * 0.047, pitch(click2, 1.3), -29, "village fill")
put(48.92, lay((chime(784.0), 1, 0), (woodl, 0.6, 0)), -16, "huge")
# lesson
put(49.74, air(0.95, 500, 3200), -24, "lens glide")
put(50.90, chime(1318.5, 1.2), -17, "noticed")
put(51.63, switch2, -20, "swap"); put(52.58, click, -21, "never")
# callback
put(54.20, roll(1.95), -27, "suitcase")
put(54.28, switch2, -19, "packing"); put(55.26, switch2, -19, "how old")
put(56.10, pluck, -22, "45?")
put(56.24, hmm(), -14, "hmm")
put(56.90, tick, -20, "asterisk")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True); assert sr == SR
voice = np.zeros((N, 2), np.float32); voice[:len(v)] = v[:, [0, 0]] if v.shape[1] == 1 else v[:, :2]   # level untouched
bed, sr = sf.read(os.path.join(HERE, "bed_cut.wav"), dtype="float32", always_2d=True)
if sr != SR: bed = resample_poly(bed, SR, sr, axis=0).astype(np.float32)
bed = bed[:N]
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav"))
lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav"))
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
