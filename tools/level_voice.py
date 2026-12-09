"""Even out a narration track so no phrase drops quiet (fixes "the narrator randomly goes quiet").

Every spoken phrase is brought to the same loudness, soft tails inside a phrase are lifted, pauses are left alone,
and peaks never exceed the original file's peak. Length is unchanged, so word timings still match.

usage:  python level_voice.py in.wav out.wav        (numpy, scipy, soundfile)
        python level_voice.py --check in.wav        (report only)
"""
import sys
import numpy as np
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt

HOP_S = 0.01


def frame_power(x, sr):
    """10 ms frame power after a rough loudness weighting (low cut + presence lift)."""
    w = sosfilt(butter(2, 100, "highpass", fs=sr, output="sos"), x)
    w = w + 0.58 * sosfilt(butter(1, 1500, "highpass", fs=sr, output="sos"), w)
    hop = int(HOP_S * sr)
    n = len(x) // hop
    return np.mean(w[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12


def phrases(p):
    """Speech mask and (start, end) frame spans; gaps under 250 ms are part of the same phrase."""
    db = 10 * np.log10(p)
    speech = db > max(-52.0, np.percentile(db, 95) - 30)
    spans = []
    for i in np.flatnonzero(speech):
        if spans and i - spans[-1][1] <= 25:
            spans[-1][1] = i + 1
        else:
            spans.append([i, i + 1])
    return speech, [(a, b) for a, b in spans if b - a >= 6]


def loud(p, speech, a, b):
    m = speech[a:b]
    return 10 * np.log10(p[a:b][m].mean()) if m.any() else -90.0


def report(x, sr, label):
    p = frame_power(x, sr)
    speech, spans = phrases(p)
    L = np.array([loud(p, speech, a, b) for a, b in spans if b - a >= 35])
    med = np.median(L)
    # one-second windows that hold speech, so a soft tail inside a long phrase still shows up
    W = []
    for a in range(0, len(p) - 100, 50):
        if speech[a : a + 100].sum() >= 45:
            W.append(loud(p, speech, a, a + 100))
    W = np.array(W)
    print(
        f"{label}: {len(L)} phrases, quietest {L.min() - med:+.1f} dB, loudest {L.max() - med:+.1f} dB | "
        f"1 s windows {W.min() - np.median(W):+.1f} to {W.max() - np.median(W):+.1f} dB"
    )


def level(x, sr):
    p = frame_power(x, sr)
    speech, spans = phrases(p)
    n = len(p)
    L = np.array([loud(p, speech, a, b) for a, b in spans])
    dur = np.array([b - a for a, b in spans])
    order = np.argsort(L)
    target = L[order][np.searchsorted(np.cumsum(dur[order]), 0.6 * dur.sum())]

    # 1) one gain per phrase
    g = np.zeros(n)
    keep = np.zeros(n, bool)
    for (a, b), l in zip(spans, L):
        g[a:b] = np.clip(target - l, -9, 12)
        keep[a:b] = speech[a:b]

    # 2) ride the soft tails inside a phrase (400 ms speech-only loudness)
    k = 40
    num = uniform_filter1d(p * keep, k, mode="constant")
    den = uniform_filter1d(keep.astype(float), k, mode="constant")
    local = 10 * np.log10(np.where(den > 0.05, num / np.maximum(den, 1e-9), 1e-12) + 1e-12)
    g += np.where(keep, np.clip((target - (local + g)) * 0.75, -6, 6), 0)

    # pauses carry the neighbouring speech gain, so nothing jumps at a phrase start
    idx = np.flatnonzero(keep)
    g = np.interp(np.arange(n), idx, g[idx])
    g = uniform_filter1d(g, 8, mode="nearest")

    hop = int(HOP_S * sr)
    gs = np.interp(np.arange(len(x)), np.arange(n) * hop + hop / 2, g)
    y = x * 10 ** (gs / 20)

    # 3) look-ahead peak limit at the original peak
    ceil = np.abs(x).max()
    need = np.minimum(1.0, ceil / np.maximum(np.abs(y), 1e-9))
    lim = uniform_filter1d(minimum_filter1d(need, int(0.02 * sr)), int(0.01 * sr))
    return (y * lim).astype(np.float32)


if __name__ == "__main__":
    check = sys.argv[1] == "--check"
    src = sys.argv[2] if check else sys.argv[1]
    x, sr = sf.read(src, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    report(x, sr, "before")
    if not check:
        y = level(x, sr)
        report(y, sr, "after ")
        sf.write(sys.argv[2], y, sr, subtype="FLOAT")
