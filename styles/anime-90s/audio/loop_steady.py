"""bed -> bed_steady: use when a generated bed has a thin intro and two dips later on, so only its steady stretch is used:
11 bars from the first full-band downbeat, repeated, each join on a beat with a one-beat equal-power crossfade."""
import numpy as np
import librosa
import soundfile as sf
BEATS_IN_LOOP, NEED = 44, 56.0
y, sr = sf.read("music/bed.wav", always_2d=True)
mono = y.mean(axis=1).astype(np.float32)
_, beats = librosa.beat.beat_track(y=mono, sr=sr, bpm=102, units="time", tightness=200)
a, b = int(beats[0] * sr), int(beats[BEATS_IN_LOOP] * sr)
x = int((beats[BEATS_IN_LOOP + 1] - beats[BEATS_IN_LOOP]) * sr)
loop = b - a
n = int(np.ceil((NEED * sr) / loop))
out = np.zeros((loop * n + x, 2))
k = np.linspace(0, np.pi / 2, x)[:, None]
for i in range(n):
    seg = y[a: b + x].copy()
    if i:
        seg[:x] *= np.sin(k)
    if i < n - 1:
        seg[-x:] *= np.cos(k)
    out[i * loop: i * loop + len(seg)] += seg
out = out[: int(NEED * sr) + sr]
sf.write("music/bed_steady.wav", out, sr, subtype="PCM_24")
print(f"loop {a / sr:.2f}-{b / sr:.2f}s ({loop / sr:.2f}s x {n}, crossfade {x / sr:.2f}s) -> {len(out) / sr:.1f}s; joins at " + ", ".join(f"{i * loop / sr:.1f}s" for i in range(1, n) if i * loop / sr < 54))
