# How steady is a bed: level per second (dBFS RMS), weak spots, and spectral share in the voice band.
import sys, numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1], always_2d=True); m = x.mean(1)
sec = [20*np.log10(np.sqrt(np.mean(m[i*sr:(i+1)*sr]**2))+1e-9) for i in range(len(m)//sr)]
print("per-second dB:", " ".join(f"{v:.0f}" for v in sec))
med = np.median(sec[:60]); print("median", round(med,1), "min", round(min(sec[:60]),1), "max", round(max(sec[:60]),1))
# 100 ms gaps (cut-outs)
h = sr//10
r = np.array([20*np.log10(np.sqrt(np.mean(m[i:i+h]**2))+1e-9) for i in range(0, 60*sr, h)])
print("100ms windows more than 15 dB under median:", [round(i/10,1) for i in np.where(r < med-15)[0]][:30])
F = np.abs(np.fft.rfft(m[:60*sr]))**2; f = np.fft.rfftfreq(60*sr, 1/sr)
print("energy share 300-3400 Hz:", round(F[(f>300)&(f<3400)].sum()/F.sum(), 3), " centroid Hz:", int((f*F).sum()/F.sum()))
