# One continuous bed: start on its first downbeat, repeat four bars before its own ending (splice on a downbeat)
# so it plays to the last frame, then a slow level ride so no section sits lower.
# First run the beat-map skill on audio/music/bed.wav (writes bed.beatmap.json). usage: python bed.py
import json, numpy as np, soundfile as sf, os
HERE = os.path.dirname(os.path.abspath(__file__))
x, sr = sf.read(HERE + "/music/bed.wav", always_2d=True, dtype="float32")
bm = json.load(open(HERE + "/music/bed.beatmap.json"))
first, bar = bm["first_downbeat"], bm["bar"]
DUR = 57.6
cut_bed = first + 22 * bar            # a downbeat before the track winds down: change 22 for your bed
back = 4 * bar
cut = cut_bed - first                  # same point in film time
n = int(round(DUR * sr)); xf = int(0.045 * sr)
a0 = int(round(first * sr)); nc = int(round(cut * sr))
out = np.zeros((n, x.shape[1]), np.float32)
head = x[a0:a0 + nc + xf]
b0 = int(round((cut_bed - back) * sr))
tail = x[b0:b0 + (n - nc)]
out[:nc] = head[:nc]
w = np.linspace(0, 1, xf, dtype=np.float32)[:, None]
out[nc:nc + xf] = head[nc:nc + xf] * np.cos(w * np.pi / 2) + tail[:xf] * np.sin(w * np.pi / 2)
out[nc + xf:] = tail[xf:n - nc]
# slow level ride: 4.6 s (two bar) RMS toward the median, at most +/- 3 dB, no fast movement
mono = out.mean(1); win = int(2 * bar * sr); hop = sr // 10
centres = np.arange(0, n, hop)
lv = np.array([20 * np.log10(np.sqrt(np.mean(mono[max(0, c - win // 2):min(n, c + win // 2)] ** 2)) + 1e-9) for c in centres])
g = np.clip(np.median(lv) - lv, -3.0, 3.0)
gain = np.interp(np.arange(n), centres, g)
out = out * (10 ** (gain / 20))[:, None].astype(np.float32)
fade = int(0.4 * sr)
out[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)[:, None]
out[:int(0.008 * sr)] *= np.linspace(0, 1, int(0.008 * sr), dtype=np.float32)[:, None]
sf.write(HERE + "/bed_cut.wav", out, sr, subtype="FLOAT")
beats = [round(k * bar / 4, 3) for k in range(int(DUR / (bar / 4)) + 1)]
json.dump(beats, open(HERE + "/beats.json", "w"))
sec = [20 * np.log10(np.sqrt(np.mean(out.mean(1)[i * sr:(i + 1) * sr] ** 2)) + 1e-9) for i in range(int(DUR))]
print("bed per-second dB:", " ".join(f"{v:.0f}" for v in sec))
print("splice at film", round(cut, 2), "s; ride range dB", round(float(g.min()), 1), round(float(g.max()), 1))
