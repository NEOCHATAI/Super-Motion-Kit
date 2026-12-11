"""Measurements used to compare a narrator voice with the target fingerprint.

Plain numpy/scipy/soundfile, no extra install. Everything here is MEASURED from the audio; nothing is a
listening judgement. Used by measure_fingerprint.py (to write target-fingerprint.json) and shortlist.py.

Functions
  load(path, sr)            mono float32 at sr
  pitch_track(x, sr)        f0 per 10 ms frame (Hz, 0 = unvoiced)
  pitch_stats(f0)           median Hz, p10/p90 range in semitones, drift over the clip
  spectrum_stats(x, sr)     centroid, tilt (dB per octave), high-band ratio of the long-term spectrum
  loudness_stats(x, sr)     integrated loudness (LUFS-like, K-weighted) and short-window spread
  rate_stats(words)         words per second with pauses capped, from word timestamps
"""
import math
import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, resample_poly, sosfilt, medfilt

HOP = 0.010


def load(path, sr):
    x, rate = sf.read(path, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    if rate != sr:
        g = math.gcd(int(rate), int(sr))
        x = resample_poly(x, sr // g, rate // g).astype(np.float32)
    return x


def trim_silence(x, sr, db=-45):
    """Cut leading and trailing silence (below `db` dBFS in 20 ms frames)."""
    n = int(0.02 * sr)
    m = len(x) // n
    if m == 0:
        return x
    r = 20 * np.log10(np.sqrt((x[: m * n].reshape(m, n) ** 2).mean(1)) + 1e-9)
    idx = np.flatnonzero(r > db)
    if not len(idx):
        return x
    return x[idx[0] * n:(idx[-1] + 1) * n]


# ---------------------------------------------------------------- pitch
def pitch_track(x, sr=16000, fmin=70.0, fmax=330.0):
    """Autocorrelation pitch tracker. Returns f0 in Hz per 10 ms hop, 0 where unvoiced."""
    n = int(0.040 * sr)
    hop = int(HOP * sr)
    if len(x) < n + hop:
        return np.zeros(1)
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop].astype(np.float64)
    fr = (fr - fr.mean(1, keepdims=True)) * np.hanning(n)
    rms = np.sqrt((fr ** 2).mean(1))
    gate = rms > max(np.percentile(rms, 90) * 0.12, 1e-4)
    nfft = 1 << (2 * n - 1).bit_length()
    spec = np.fft.rfft(fr, nfft, axis=1)
    ac = np.fft.irfft(np.abs(spec) ** 2, axis=1)[:, :n]
    ac /= ac[:, :1] + 1e-12
    lo, hi = int(sr / fmax), int(sr / fmin)
    f0 = np.zeros(len(fr))
    for i in np.flatnonzero(gate):
        seg = ac[i, lo:hi]
        peak = seg.max()
        if peak < 0.5:
            continue
        # first strong peak, not the global one: avoids picking a sub-octave
        cand = np.flatnonzero((seg[1:-1] >= seg[:-2]) & (seg[1:-1] >= seg[2:]) & (seg[1:-1] > 0.85 * peak)) + 1
        k = int(cand[0]) if len(cand) else int(np.argmax(seg))
        if 0 < k < len(seg) - 1:   # parabolic refinement
            a, b, c = seg[k - 1], seg[k], seg[k + 1]
            d = (a - c) / (2 * (a - 2 * b + c) + 1e-12)
            k = k + float(np.clip(d, -1, 1))
        f0[i] = sr / (lo + k)
    # kill octave jumps and lone frames
    sm = medfilt(f0, 5)
    ok = f0 > 0
    if ok.sum() > 10:
        ref = np.median(f0[ok])
        ok &= (np.abs(12 * np.log2(np.maximum(f0, 1) / ref)) < 14)
    f0 = np.where(ok & (np.abs(f0 - sm) < 0.2 * np.maximum(sm, 1)), f0, 0.0)
    return f0


def pitch_stats(f0, window_s=3.0):
    v = f0[f0 > 0]
    if len(v) < 20:
        return dict(median_hz=0.0, p10_hz=0.0, p90_hz=0.0, range_st=0.0, drift_st=99.0, voiced_frac=0.0)
    med = float(np.median(v))
    p10, p90 = np.percentile(v, [10, 90])
    # drift: spread of the windowed median pitch over the clip, in semitones (slow wandering, not intonation)
    w = int(window_s / HOP)
    meds = []
    for a in range(0, max(1, len(f0) - w // 2), w // 2):
        seg = f0[a:a + w]
        seg = seg[seg > 0]
        if len(seg) > 30:
            meds.append(np.median(seg))
    drift = float(np.std(12 * np.log2(np.array(meds) / med))) if len(meds) > 1 else 0.0
    return dict(median_hz=round(med, 1), p10_hz=round(float(p10), 1), p90_hz=round(float(p90), 1),
                range_st=round(float(12 * np.log2(p90 / p10)), 2), drift_st=round(drift, 3),
                voiced_frac=round(float((f0 > 0).mean()), 3))


# ---------------------------------------------------------------- spectrum
def spectrum_stats(x, sr=24000):
    """Long-term average spectrum of the louder frames: centroid, tilt and high/low ratio."""
    n = 2048
    hop = 512
    if len(x) < n * 4:
        return dict(centroid_hz=0.0, tilt_db_oct=0.0, hi_lo_db=0.0)
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n)
    e = (fr ** 2).mean(1)
    fr = fr[e > np.percentile(e, 55)]
    p = (np.abs(np.fft.rfft(fr, axis=1)) ** 2).mean(0)
    f = np.fft.rfftfreq(n, 1 / sr)
    band = (f >= 100) & (f <= 8000)
    centroid = float((f[band] * p[band]).sum() / p[band].sum())
    # tilt: slope of the dB spectrum against log2(f), 150 Hz to 6 kHz, 1/3-octave bins to ignore harmonics
    edges = 150 * 2 ** (np.arange(0, 5.4, 1 / 3))
    edges = edges[edges < 6000]
    xs, ys = [], []
    for a, b in zip(edges[:-1], edges[1:]):
        m = (f >= a) & (f < b)
        if m.any():
            xs.append(math.log2(math.sqrt(a * b)))
            ys.append(10 * math.log10(p[m].mean() + 1e-12))
    tilt = float(np.polyfit(xs, ys, 1)[0])
    lo = p[(f >= 100) & (f < 1000)].sum()
    hi = p[(f >= 3000) & (f < 8000)].sum()
    return dict(centroid_hz=round(centroid, 1), tilt_db_oct=round(tilt, 2),
                hi_lo_db=round(float(10 * math.log10(hi / lo + 1e-12)), 2))


def timbre_vector(x, sr=24000):
    """Mean of 20 cepstral coefficients over the louder frames: a rough 'what kind of voice box' fingerprint
    (same recipe narrate.py uses to pick the take closest to the locked voice)."""
    from scipy.fft import dct
    n, hop = 1024, 240
    if len(x) < n * 4:
        return np.zeros(20)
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
    return dct(np.log(spec @ bank.T + 1e-10), axis=1, norm="ortho")[voiced, 1:21].mean(0)


def timbre_distance(a, b):
    """1 - cosine similarity of two timbre vectors. About 0.03 for two takes of one voice, 0.25+ for another."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    return float(1 - a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12))


# ---------------------------------------------------------------- loudness
def _kweight(x, sr):
    """ITU-R BS.1770 K-weighting (shelf + high-pass), designed for the actual sample rate."""
    # stage 1: high shelf, +4 dB at 1681 Hz
    f0, g, q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    k = math.tan(math.pi * f0 / sr)
    vh = 10 ** (g / 20)
    vb = vh ** 0.4996667741545416
    a0 = 1 + k / q + k * k
    b = [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0]
    a = [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]
    y = lfilter(b, a, x)
    # stage 2: high-pass at 38 Hz
    f0, q = 38.13547087602444, 0.5003270373238773
    k = math.tan(math.pi * f0 / sr)
    a0 = 1 + k / q + k * k
    y = lfilter([1, -2, 1], [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0], y)
    return y


def loudness_stats(x, sr=48000):
    """Integrated loudness over the speech (gated) and the spread of 1 s speech windows (stability)."""
    y = _kweight(x.astype(np.float64), sr)
    hop = int(0.1 * sr)
    m = len(y) // hop
    p = (y[: m * hop].reshape(m, hop) ** 2).mean(1)
    p400 = np.convolve(p, np.ones(4) / 4, "valid")           # 400 ms blocks, 100 ms hop
    lk = -0.691 + 10 * np.log10(p400 + 1e-12)
    gated = lk[lk > max(-70.0, np.percentile(lk, 95) - 20)]  # speech only, ignore pauses
    if len(gated) < 5:
        return dict(lufs=-70.0, spread_db=0.0, p5_p95_db=0.0)
    integ = -0.691 + 10 * math.log10(np.mean(10 ** ((gated + 0.691) / 10)))
    # stability: 1 s windows that hold mostly speech; spread = p95 - p5 of their loudness
    w = 10
    win = []
    sp = lk > max(-70.0, np.percentile(lk, 95) - 20)
    for a in range(0, len(p) - w):
        if sp[a:a + w].mean() > 0.6:
            win.append(-0.691 + 10 * math.log10(p[a:a + w].mean() + 1e-12))
    win = np.array(win) if win else gated
    return dict(lufs=round(integ, 2), spread_db=round(float(np.std(win)), 2),
                p5_p95_db=round(float(np.percentile(win, 95) - np.percentile(win, 5)), 2))


# ---------------------------------------------------------------- rate
def rate_stats(words, pause_cap=0.35):
    """Words per second from [{'s','e'}...]. Gaps between words are capped at pause_cap seconds so a
    directed pause does not slow the figure; leading/trailing silence is ignored."""
    if len(words) < 3:
        return dict(words_per_s=0.0, n_words=len(words), active_s=0.0)
    active = 0.0
    for i, w in enumerate(words):
        active += max(0.0, w["e"] - w["s"])
        if i:
            active += min(pause_cap, max(0.0, w["s"] - words[i - 1]["e"]))
    return dict(words_per_s=round(len(words) / active, 3), n_words=len(words), active_s=round(active, 2))


def norm_words(text):
    import re
    t = text.lower().replace("-", " ").replace("’", "'")
    return re.sub(r"[^a-z0-9' ]", "", t).split()


def word_error_rate(ref_text, hyp_text):
    """Word-level edit distance / reference length (0 = every word right)."""
    r, h = norm_words(ref_text), norm_words(hyp_text)
    if not r:
        return 0.0
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev = cur
    return d[len(h)] / len(r)


# ---------------------------------------------------------------- ASR
_MODEL = {}


def transcribe(path, model_name="small.en", download_root=None, language="en"):
    """Words with timestamps from faster-whisper (CPU). Returns [{'w','s','e'}]."""
    from faster_whisper import WhisperModel
    key = (model_name, download_root)
    if key not in _MODEL:
        _MODEL[key] = WhisperModel(model_name, device="cpu", compute_type="int8", download_root=download_root)
    # pass decoded samples, not the path: the newest `av` package breaks faster-whisper's own file opening
    audio = np.asarray(load(path, 16000), dtype=np.float32)
    segs, _ = _MODEL[key].transcribe(audio, word_timestamps=True, language=language, beam_size=5)
    return [dict(w=w.word.strip(), s=float(w.start), e=float(w.end)) for s in segs for w in s.words]


def analyse(path, words=None, whisper_dir=None, whisper_model="small.en"):
    """All measured numbers for one WAV."""
    x16 = trim_silence(load(path, 16000), 16000)
    x24 = trim_silence(load(path, 24000), 24000)
    x48 = trim_silence(load(path, 48000), 48000)
    if words is None:
        words = transcribe(path, whisper_model, whisper_dir)
    return dict(duration_s=round(len(x48) / 48000, 2), pitch=pitch_stats(pitch_track(x16, 16000)),
                spectrum=spectrum_stats(x24, 24000), loudness=loudness_stats(x48, 48000),
                timbre=[round(float(v), 4) for v in timbre_vector(x24, 24000)],
                rate=rate_stats(words), text=" ".join(w["w"] for w in words)), words
