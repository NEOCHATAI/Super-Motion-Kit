"""Synthesise the film's own effects (original, free to use).
Recorded Kenney (CC0) effects are picked up by mix.py from KIT_SFX_DIR.
Writes everything to sfx/n/<name>.wav at 48 kHz, each peaking at -3 dBFS, so cue gains are comparable."""
import glob, os
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs("sfx/n", exist_ok=True)
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def save(name, x):
    x = np.asarray(x, dtype=np.float64)
    n = min(len(x) // 2, int(0.004 * SR))
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (-3 / 20)
    sf.write(f"sfx/n/{name}.wav", x, SR, subtype="PCM_16")


def env(t, a, d):
    return np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-np.maximum(t - a, 0) / d)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "bandpass", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "lowpass", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "highpass", fs=SR, output="sos"), x)


def noise(n):
    return rng.standard_normal(n)


def sweep_noise(d, f0, f1, width=0.9, shape=2.0, peak=0.55):
    """whoosh: band-passed noise whose centre slides from f0 to f1"""
    n = int(d * SR)
    x, out, block = noise(n), np.zeros(n), 480
    for i in range(0, n, block):
        k = i / n
        fc = f0 * (f1 / f0) ** k
        lo, hi = max(40, fc * (1 - width / 2)), min(20000, fc * (1 + width))
        seg = bp(x[max(0, i - block): i + block], lo, hi)
        out[i: i + block] = seg[-len(out[i: i + block]):]
    u = np.linspace(0, 1, n)
    e = np.where(u < peak, (u / peak) ** shape, ((1 - u) / (1 - peak)) ** shape)
    return lp(out, 12000) * e


def tone(f, d, a=0.003, decay=0.2, partials=((1, 1),)):
    t = t_(d)
    return sum(g * np.sin(2 * np.pi * f * m * t) * env(t, a, decay / (0.6 + 0.4 * m)) for m, g in partials)


def glide(f0, f1, d, a=0.01, decay=1.0, harm=0.25):
    t = t_(d)
    f = f0 * (f1 / f0) ** (t / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + harm * np.sin(2 * ph)) * env(t, a, decay) * np.minimum((d - t) / 0.03, 1)


def mix(*parts):
    n = max(int(at * SR) + len(x) for at, x in parts)
    out = np.zeros(n)
    for at, x in parts:
        i = int(at * SR)
        out[i: i + len(x)] += x
    return out


# ---- whooshes and speed lines
save("whoosh_a", sweep_noise(0.36, 500, 3800))
save("whoosh_b", sweep_noise(0.44, 3000, 420))
save("whoosh_soft", sweep_noise(0.6, 350, 1500, width=0.7))
save("speed", mix((0, sweep_noise(0.30, 1200, 7000, peak=0.7)), (0.05, 0.6 * sweep_noise(0.25, 2500, 9000))))
save("wind", lp(sweep_noise(2.7, 320, 700, width=0.6, shape=1.0, peak=0.5), 1800))
save("riser", sweep_noise(1.7, 180, 5200, width=0.7, shape=2.6, peak=0.97) + 0.35 * glide(160, 920, 1.7, a=1.5) * np.linspace(0, 1, int(1.7 * SR)) ** 2)

# ---- glass, sparkle, bells (pitched in F major to sit with the bed)
F = {"F5": 698.46, "G5": 783.99, "A5": 880.0, "C6": 1046.5, "D6": 1174.66, "F6": 1396.91, "A6": 1760.0, "C7": 2093.0}
bell = ((1, 1), (2.76, 0.35), (5.4, 0.12))
save("shimmer", mix(*[(i * 0.055, 0.8 * tone(F[n], 0.9, decay=0.32, partials=((1, 1), (2.01, 0.3)))) for i, n in enumerate(["F6", "A6", "C7", "A6"])]))
save("sparkle", mix(*[(i * 0.035, tone(F[n], 0.5, decay=0.16, partials=bell)) for i, n in enumerate(["C6", "F6", "A6", "C7"])]))
save("shing", mix((0, tone(2637, 0.8, decay=0.3, partials=((1, 1), (1.5, 0.5), (2.02, 0.4)))), (0, 0.25 * hp(noise(int(0.12 * SR)), 6000) * env(t_(0.12), 0.002, 0.03))))
save("ting", tone(F["A6"], 0.7, decay=0.22, partials=bell))
save("ping", tone(F["F6"], 0.35, decay=0.09, partials=bell))
for i, n in enumerate(["F5", "G5", "A5", "C6", "D6"]):
    save(f"chime{i}", mix((0, tone(F[n], 1.0, decay=0.35, partials=bell)), (0.03, 0.4 * tone(F[n] * 2, 0.6, decay=0.18))))
save("lonely", mix((0, tone(F["A5"], 1.2, decay=0.45, partials=bell)), (0.28, 0.7 * tone(F["F5"], 1.2, decay=0.5, partials=bell))))
save("tada", mix(*[(i * 0.045, tone(F[n], 1.4, decay=0.5, partials=bell)) for i, n in enumerate(["F5", "A5", "C6", "F6"])]))

# ---- pops, bricks
for i, f in enumerate([320, 380, 450, 520, 610, 700]):
    save(f"pop{i}", mix((0, glide(f, f * 2.3, 0.09, a=0.002, decay=0.05)), (0, 0.5 * bp(noise(int(0.03 * SR)), 900, 5000) * env(t_(0.03), 0.001, 0.008))))
save("boing", glide(210, 560, 0.28, a=0.005, decay=0.14, harm=0.45) * (1 + 0.35 * np.sin(2 * np.pi * 24 * t_(0.28))))

# ---- big hits (only three in the film)
sub = glide(120, 38, 0.7, a=0.002, decay=0.24, harm=0.15)
save("boom", mix((0, sub), (0, 0.5 * lp(noise(int(0.35 * SR)), 900) * env(t_(0.35), 0.002, 0.07))))
save("crash", mix((0, hp(noise(int(1.5 * SR)), 3500) * env(t_(1.5), 0.003, 0.36))))
save("roar", lp(noise(int(1.5 * SR)), 1100) * env(t_(1.5), 0.08, 0.55) * (1 + 0.3 * np.sin(2 * np.pi * 17 * t_(1.5))))

# ---- the girl's question: a hummed "hm?" that rises
t = t_(0.46)
f0 = 205 * (1 + 0.55 * np.clip((t - 0.12) / 0.3, 0, 1) ** 1.5)
ph = 2 * np.pi * np.cumsum(f0) / SR
voice = sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 14))
hum = lp(voice, 620, 3) + 0.22 * bp(voice, 1050, 1400)
save("hmm", hum * np.minimum(t / 0.05, 1) * np.minimum((0.46 - t) / 0.12, 1))

# ---- bike bell, brake, slide whistle
ring = lambda: mix(*[(i * 0.024, tone(2350, 0.18, decay=0.07, partials=((1, 1), (1.52, 0.7), (2.3, 0.4)))) for i in range(6)])
save("bikebell", mix((0, ring()), (0.24, ring())))
save("brake", bp(noise(int(0.28 * SR)), 2300, 2900, 3) * env(t_(0.28), 0.04, 0.09) + 0.3 * glide(2600, 2100, 0.28, decay=0.1))
save("slide_down", glide(1250, 380, 0.34, a=0.02, decay=0.5, harm=0.08) * (1 + 0.05 * np.sin(2 * np.pi * 9 * t_(0.34))))

# ---- pigeon: wing claps, feather, coo-less on purpose
flaps = []
for i in range(7):
    d = 0.075
    flaps.append((i * 0.092, (1 - i * 0.09) * (bp(noise(int(d * SR)), 250, 2400) * env(t_(d), 0.012, 0.017) + 0.5 * hp(noise(int(d * SR)), 3000) * env(t_(d), 0.002, 0.008))))
save("flaps", mix(*flaps))
save("feather", bp(noise(int(0.25 * SR)), 3000, 8000) * env(t_(0.25), 0.08, 0.05))

# ---- cat, duck, water, camera, whisper
t = t_(1.6)
save("purr", lp(noise(len(t)), 480) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * t))) * np.minimum(t / 0.2, 1) * np.minimum((1.6 - t) / 0.3, 1) * (0.75 + 0.25 * np.sin(2 * np.pi * 1.4 * t)))
save("mrrp", glide(430, 760, 0.22, a=0.03, decay=0.3, harm=0.5) * (1 + 0.5 * np.sin(2 * np.pi * 38 * t_(0.22))))
save("squeak", mix((0, glide(900, 1850, 0.11, a=0.008, decay=0.2, harm=0.6)), (0.12, glide(1750, 1050, 0.16, a=0.008, decay=0.2, harm=0.6))))
save("drip", glide(620, 1500, 0.07, a=0.002, decay=0.04, harm=0.05))
save("splash", mix((0, bp(noise(int(0.55 * SR)), 600, 6000) * env(t_(0.55), 0.01, 0.12)), *[(rng.uniform(0.02, 0.45), 0.35 * glide(f, f * 2.1, 0.05, decay=0.03)) for f in rng.uniform(300, 900, 14)]))
click = lambda: bp(noise(int(0.025 * SR)), 1500, 8000) * env(t_(0.025), 0.0005, 0.005)
save("shutter", mix((0, click()), (0.07, 0.7 * click()), (0.08, 0.25 * sweep_noise(0.1, 4000, 1500))))
save("psst", mix((0, hp(noise(int(0.5 * SR)), 3800) * env(t_(0.5), 0.05, 0.12) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t_(0.5)))), ))
save("scuff", bp(noise(int(0.13 * SR)), 500, 3500) * env(t_(0.13), 0.02, 0.03))
save("rustle", mix(*[(rng.uniform(0, 2.3), rng.uniform(0.3, 1) * bp(noise(int(0.05 * SR)), 1800, 7000) * env(t_(0.05), 0.004, 0.012)) for _ in range(46)]))

print(len(glob.glob("sfx/n/*.wav")), "effects ready")
