"""Synthesise simple effects of our own (no licence strings): usable as-is, or as placeholders.

usage:  python make_sfx.py <out folder>
Writes whoosh, riser, swell, wobble, rattle, hit, sub, tick, pop, chime as 48 kHz WAV, each peaking at -3 dBFS.
"""
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(7)
out = sys.argv[1] if len(sys.argv) > 1 else "sfx"
os.makedirs(out, exist_ok=True)


def t_(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def band(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x)


def save(name, x):
    x = np.asarray(x, np.float64).copy()
    k = min(len(x) // 2, int(0.004 * SR))
    x[:k] *= np.linspace(0, 1, k)
    x[-k:] *= np.linspace(1, 0, k)
    sf.write(os.path.join(out, name + ".wav"), x / (np.abs(x).max() + 1e-9) * 10 ** (-3 / 20), SR, subtype="PCM_16")


def tone(f):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


t = t_(0.35)
save("whoosh", band(noise(0.35), 500, 4000) * np.sin(np.pi * t / 0.35) ** 2)
t = t_(0.9)
r = t / 0.9
save("riser", band(noise(0.9), 300, 5000) * r ** 2.5 + 0.4 * tone(180 + 420 * r ** 2) * r ** 3)
t = t_(0.8)
save("swell", band(noise(0.8), 150, 1800) * np.sin(np.pi * t / 0.8) ** 1.5)
t = t_(0.6)
save("wobble", tone(260 + 60 * np.sin(2 * np.pi * 9 * t)) * np.exp(-t * 4))
t = t_(0.5)
save("rattle", band(noise(0.5), 900, 6000) * (np.sin(2 * np.pi * 18 * t) > 0.3) * np.exp(-t * 3))
t = t_(0.5)
save("hit", tone(60 + 90 * np.exp(-t * 30)) * np.exp(-t * 9) + 0.4 * band(noise(0.5), 200, 5000) * np.exp(-t * 35))
t = t_(1.0)
save("sub", tone(55 * (1 + 0.6 * np.exp(-t * 18))) * np.exp(-t * 4))
t = t_(0.05)
save("tick", band(noise(0.05), 2000, 8000) * np.exp(-t * 120))
t = t_(0.12)
save("pop", tone(380 + 500 * np.exp(-t * 40)) * np.exp(-t * 35))
t = t_(0.9)
save("chime", sum(g * np.sin(2 * np.pi * 1046.5 * m * t) * np.exp(-t / d) for m, g, d in ((1, 1, 0.35), (2, 0.35, 0.2), (3.01, 0.18, 0.12))))
print("10 effects ->", out)
