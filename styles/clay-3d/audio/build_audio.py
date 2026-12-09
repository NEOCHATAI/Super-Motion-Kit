"""TOFU D audio: the narration exactly as delivered (unity gain, no automation) + ONE continuous music bed
19 LU under it, playing to the last frame + CC0 Kenney foley and synthesized cartoon sounds on the picture's pose times.
usage: python build_audio.py music/bed_N.wav   -> mix.wav, stem_bed.wav, stem_fx.wav
"""
import os, re, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import minimum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000; DUR = 54.6; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
I = P + "/kenney-interface-sounds/Audio/"; R = P + "/kenney-rpg-audio/Audio/"; M = P + "/kenney-impact-sounds/Audio/"
MUSIC_UNDER = 19.0
rng = np.random.default_rng(11)

def lufs(x):
    tmp = os.path.join(HERE, "_meas.wav"); sf.write(tmp, x, SR, subtype="FLOAT")
    s = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(tmp); return float(re.search(r"I:\s+(-?[\d.]+)", s[s.rfind("Summary:"):]).group(1))

# ---------- sources ----------
def load(p):
    x, sr = sf.read(p, dtype="float32", always_2d=True); x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr).astype(np.float32)
    return x / (np.abs(x).max() + 1e-9)
def norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x).astype(np.float32)
def lp(x, f): return sosfilt(butter(2, f, "lowpass", fs=SR, output="sos"), x).astype(np.float32)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: i = int(o * SR); out[i:i + len(x)] += x * g
    return norm(out)
def sine(freq, d, decay, attack=0.004):
    t = T(d); f = freq(t) if callable(freq) else np.full(len(t), freq)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / attack) * np.exp(-t / decay)).astype(np.float32)

def pop(step):  # cartoon bloop, two semitones higher on every size jump
    base = 230 * 2 ** (step * 2 / 12)
    body = sine(lambda t: base * (1 + 1.4 * (1 - np.exp(-t * 28))), 0.3, 0.07)
    return lay((body, 1.0, 0), (load(I + f"drop_00{step % 4 + 1}.ogg"), 0.35, 0))
def whoosh(d=0.45, rev=False):
    n = int(d * SR); a = bp(noise(d), 300, 1400); b = bp(noise(d), 1200, 5200); k = np.linspace(0, 1, n)
    x = (a * (1 - k) + b * k) * np.sin(np.pi * k) ** 2
    return norm(x[::-1] if rev else x)
def squish(): return lay((load(R + "cloth2.ogg"), 0.8, 0), (sine(lambda t: 190 - 120 * t, 0.22, 0.07), 0.6, 0))
def splash():
    x = bp(noise(0.55), 700, 6500) * np.exp(-T(0.55) / 0.14).astype(np.float32)
    drops = [(sine(900 + 900 * rng.random(), 0.1, 0.03), 0.25, 0.08 + rng.random() * 0.3) for _ in range(7)]
    return lay((norm(x), 0.8, 0), *drops)
def plink(f=1250): return lay((sine(lambda t: f * (1 + 0.35 * (1 - np.exp(-t * 40))), 0.3, 0.07), 1, 0), (sine(f * 2.01, 0.2, 0.04), 0.3, 0))
def big_hit(k):  # soft heavy clay slam with a sub drop; most of its energy sits under the voice band
    sub = sine(lambda t: 56 * (1 + 0.8 * np.exp(-t * 20)), 0.9, 0.22)
    return lay((load(M + f"impactSoft_heavy_00{k}.ogg"), 0.9, 0), (sub, 1.0, 0), (load(M + f"impactWood_heavy_00{k}.ogg"), 0.35, 0.004))
def thud(): return lay((load(M + "impactSoft_medium_001.ogg"), 1, 0), (sine(70, 0.35, 0.08), 0.7, 0))
def riser(d=0.55):
    t = T(d); k = t / d
    return norm(lp(noise(d), 5000) * k ** 2.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(240 + 520 * k) / SR) * k ** 2)
def hmm():  # closed-mouth questioning "hmm?": harmonics through nasal resonances, pitch dipping then rising
    d = 0.46; t = T(d); k = t / d
    f0 = np.interp(k, [0, 0.35, 1.0], [150, 132, 205]) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(f0) / SR
    src = sum(np.sin(h * ph) / h ** 1.25 for h in range(1, 22)).astype(np.float32)
    x = bp(src, 180, 380) * 1.0 + bp(src, 850, 1150) * 0.22 + bp(src, 2000, 2600) * 0.07
    return norm(x * np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.11))
def cheer(d=0.9):
    t = T(d); x = bp(noise(d), 450, 2600)
    flutter = 1 + 0.45 * np.sin(2 * np.pi * 9 * t + 2 * np.sin(2 * np.pi * 3.1 * t))
    return norm(x * flutter * np.sin(np.pi * t / d) ** 1.4)
def sad(): return norm(sine(lambda t: 430 - 330 * t + 9 * np.sin(2 * np.pi * 11 * t), 0.62, 0.35, 0.02))
def horn():
    beep = norm(np.tanh(3 * (sine(415, 0.13, 0.5, 0.008) + sine(523, 0.13, 0.5, 0.008))))
    return lay((beep, 1, 0), (beep, 1, 0.17))
def putter(d=1.15):
    t = T(d); gate = (np.maximum(0, np.sin(2 * np.pi * np.cumsum(13 + 6 * t) / SR)) ** 6).astype(np.float32)
    x = (lp(noise(d), 700) * 2 + np.sin(2 * np.pi * 85 * t)).astype(np.float32) * gate
    return norm(x * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.3))
def clatter():
    hits = [(load(M + f"impactPlate_light_00{i % 5}.ogg"), 0.55 + 0.45 * rng.random(), i * 0.085 + rng.random() * 0.03) for i in range(8)]
    return lay(*hits)
def flips(n=5):
    return lay(*[(pitch(load(R + f"bookFlip{i % 3 + 1}.ogg"), 1.7 + 0.12 * i), 0.8, i / 12) for i in range(n)])
def click(k): return load(I + f"click_00{k % 5 + 1}.ogg")
def creak(f=1.25): return pitch(load(R + "creak1.ogg"), f)
def chime(): return load(I + "confirmation_002.ogg")
def tink(): return load(M + "impactMetal_light_001.ogg")

# ---------- the cue sheet (seconds, sound, peak dB, pan) ----------
C = []
def at(t, x, db, pan=0.0): C.append((t, x, db, pan))
# rising pop on every size jump, in story order
for step, t in enumerate([16 / 12, 59 / 12, 150 / 12, 193 / 12, 228 / 12, 257 / 12, 290 / 12, 27.0, 446 / 12]):
    at(t, pop(step), -13)
at(1.25, creak(1.5), -19)
# whooshes on the pull-backs and cuts
for t, d in [(2.8, 0.45), (5.62, 0.4), (14.36, 0.45), (16.95, 0.45), (19.78, 0.45), (22.45, 0.45), (24.78, 0.45), (28.7, 0.42), (31.4, 0.36), (35.08, 0.55), (47.2, 0.4), (50.36, 0.42)]:
    at(t, whoosh(d), -17, 0.2 if int(t) % 2 else -0.2)
at(10.9, whoosh(0.35), -21); at(13.0, whoosh(0.4), -21)
# hook and flash-forward
at(4.55, whoosh(0.36, rev=True), -18); at(59 / 12, thud(), -11); at(4.97, splash(), -18, 0.3)
# day one
at(71 / 12, squish(), -17); at(6.98, plink(900), -22)
at(9.0, squish(), -14, 0.2); at(9.25, load(M + "impactWood_light_001.ogg"), -16, 0.2)
at(10.0, whoosh(0.25, rev=True), -19, 0.35); at(10.25, load(M + "impactWood_medium_002.ogg"), -13, 0.35); at(10.34, plink(), -15, 0.35)
# ten weeks
at(11.08, flips(), -15); at(12.5, creak(1.1), -17, 0.35); at(12.9, squish(), -18, 0.4); at(13.46, chime(), -17, 0.3); at(13.84, load(R + "doorOpen_1.ogg"), -19, 0.3)
# year one
at(16.12, cheer(), -19); at(197 / 12, load(I + "question_003.ogg"), -17, -0.3)
# year two and three
at(17.75, thud(), -15, -0.35); at(19.08, thud(), -17, 0.35)
at(20.5, plink(700), -22); at(21.25, whoosh(0.2, rev=True), -17); at(257 / 12 + 0.06, thud(), -11); at(21.55, load(R + "cloth3.ogg"), -18)
# BIG HIT 1: Delaware
at(290 / 12, big_hit(0), -7.5); at(24.22, splash(), -17, 0.3)
# BIG HIT 2: the whole U.S.
at(26.45, riser(0.55), -17); at(27.0, big_hit(1), -7.5)
# luckily
at(29.14, chime(), -14); at(30.25, whoosh(0.25), -20, -0.3); at(30.5, tink(), -14, -0.4); at(30.62, plink(1500), -20)
# unluckily
at(31.72, sad(), -16); at(33.2, creak(0.8), -22); at(33.92, thud(), -15, 0.3); at(34.04, horn(), -18, 0.3); at(34.25, putter(), -15, 0.15)
# year eight: skin sweeps, roof lands, windows pop
at(36.6, whoosh(0.4, rev=True), -18); at(36.85, load(M + "impactWood_medium_001.ogg"), -14)
for i, t in enumerate([36.83, 36.95, 37.04, 37.33, 37.5, 37.66, 37.8]): at(t, plink(700 + 90 * i), -22, (-1) ** i * 0.35)
# BIG HIT 3: the whole planet
at(446 / 12, big_hit(2), -7.5)
for i in range(6): at(38.52 + i * 0.12, plink(800 + 110 * i), -20, (-1) ** i * 0.45)
at(40.5, clatter(), -17, 0.2)
# the weird part
at(41.62, whoosh(0.6, rev=True), -16); at(42.5, squish(), -22); at(42.52, hmm(), -12.5)
at(44.0, load(I + "tick_002.ogg"), -15); at(44.5, load(I + "tick_001.ogg"), -17); at(46.6, sine(lambda t: 210 - 90 * t, 0.3, 0.1), -17)
# stack it daily: a rising marimba pop per column, quick taps for the slices
for i in range(7):
    t = max(47.42, 47.5 + (i - 2) * 0.34)
    at(t, plink(420 * 2 ** (i * 2 / 12)), -16, -0.45 + i * 0.15)
    for k in range(min(i + 1, 6)): at(t + 0.03 + k * 0.045, click(k), -27, -0.45 + i * 0.15)
at(598 / 12, pop(10), -12, 0.25); at(49.92, chime(), -17, 0.25)
# callback
at(52.33, plink(900), -21); at(634 / 12, pop(5), -13); at(52.9, plink(1300), -14, 0.3); at(53.02, splash(), -22, 0.3); at(53.45, plink(1750), -19, 0.3)
# small snaps as headlines land
for k, t in enumerate([3.08, 4.9, 5.92, 8.25, 14.67, 17.25, 20.08, 22.75, 25.08, 35.42, 38.68, 41.83, 45.76, 48.75]):
    at(t, click(k), -25)

def bed_envelope(x, win=1.2, hop=0.1):
    h = int(hop * SR); w = int(win * SR); m = x.mean(1)
    idx = np.arange(0, len(m), h)
    return idx, np.array([10 * np.log10(np.mean(m[max(0, i - w // 2):i + w // 2] ** 2) + 1e-12) for i in idx])

def main():
    bed_path = sys.argv[1]
    v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
    assert sr == SR
    v = v.mean(1)
    voice = np.zeros(N, np.float32); voice[:len(v)] = v[:N]          # unity gain, never touched
    b, sr = sf.read(bed_path, dtype="float32", always_2d=True)
    if sr != SR: b = resample_poly(b, SR, sr, axis=0).astype(np.float32)
    if b.shape[1] == 1: b = np.repeat(b, 2, 1)
    # start where the groove is already up to level, so the film never opens on a thin intro
    idx, env = bed_envelope(b); med = np.median(env)
    start = next((i for i, e in zip(idx, env) if e > med - 3.5), 0)
    start = min(start, len(b) - N)
    assert start >= 0, "bed shorter than the film"
    bed = b[start:start + N].copy()
    # one steady level: ease out dips and swells (slow, 0.7 ratio), no ducking
    idx, env = bed_envelope(bed); target = np.median(env)
    g = np.clip((target - env) * 0.7, -5, 7)
    k = 9; g = np.convolve(np.pad(g, (k // 2, k // 2), mode="edge"), np.ones(k) / k, mode="valid")
    bed *= (10 ** (np.interp(np.arange(N), idx, g) / 20))[:, None].astype(np.float32)
    lv = lufs(np.stack([voice, voice], 1)); lb = lufs(bed)
    bed *= 10 ** ((lv - MUSIC_UNDER - lb) / 20)
    fi, fo = int(0.06 * SR), int(0.4 * SR)
    bed[:fi] *= np.linspace(0, 1, fi)[:, None]
    bed[-fo:] *= (np.cos(np.linspace(0, np.pi, fo)) * 0.5 + 0.5)[:, None]
    fx = np.zeros((N + SR * 2, 2), np.float32)
    for t, x, db, pan in C:
        x = x * 10 ** (db / 20); o = int(t * SR); n = min(len(x), len(fx) - o)
        fx[o:o + n, 0] += x[:n] * np.sqrt(1 - pan); fx[o:o + n, 1] += x[:n] * np.sqrt(1 + pan)
    fx = fx[:N]
    fx[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))[:, None]
    # Only the effects give way at peaks, so the final limiter never has to pull the narrator down.
    ceiling = 10 ** (-3.0 / 20)
    under = np.abs(voice[:, None] + bed)
    room = np.clip(ceiling - under, 0.12, None)
    need = np.minimum(1.0, (room / (np.abs(fx) + 1e-9))).min(1)
    look = int(0.004 * SR)
    need = minimum_filter1d(need, size=look * 2 + 1)                      # look-ahead
    g = need.copy(); rel = np.exp(-1 / (0.07 * SR))
    for i in range(1, len(g)):                                           # smooth release
        g[i] = min(need[i], 1 - (1 - g[i - 1]) * rel)
    fx *= g[:, None].astype(np.float32)
    mix = np.stack([voice, voice], 1) + bed + fx
    sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")
    sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT")
    sf.write(os.path.join(HERE, "stem_fx.wav"), fx, SR, subtype="FLOAT")
    _, env = bed_envelope(bed[:-fo])
    print(f"voice {lv:.1f} LUFS | bed {os.path.basename(bed_path)} from {start / SR:.2f} s, {MUSIC_UNDER:.0f} LU under (raw {lb:.1f})")
    print(f"bed level spread over the film: min {env.min() - np.median(env):+.1f} dB, max {env.max() - np.median(env):+.1f} dB around median")
    print(f"mix peak {20 * np.log10(np.abs(mix).max()):.2f} dBFS, {len(C)} sound cues")

if __name__ == "__main__":
    main()
