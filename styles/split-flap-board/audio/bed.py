# One continuous bed from your ACE-Step generation (audio/music/bed.wav; prompt in STYLE.md): the first DUR seconds, a slow 2-bar
# RMS level ride (max +/-3 dB, no fast movement), 8 ms fade-in, 0.4 s fade-out on the last frame. No cuts, no splices.
# usage: python audio/bed.py [--bpm 96] [--offset 0.07] [--fade 0.4]   (bpm: the tempo you asked ACE-Step for, check it with the beat-map skill;
# offset: seconds from the start of the file to the first beat; fade: tail length in seconds). Writes audio/bed_cut.wav and audio/beats.json.
import json, argparse, numpy as np, soundfile as sf, os
ap = argparse.ArgumentParser(); ap.add_argument("--bpm", type=float, default=96.0); ap.add_argument("--offset", type=float, default=0.07); ap.add_argument("--fade", type=float, default=0.4); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__))
x, sr = sf.read(HERE + "/music/bed.wav", always_2d=True, dtype="float32")
CUES = HERE + "/cues.json" if os.path.exists(HERE + "/cues.json") else HERE + "/../hf/cues.json"   # written by hf/build.mjs
DUR = json.load(open(CUES))["DUR"]
n = int(round(DUR * sr)); out = x[:n].copy()
bar = 4 * 60 / a.bpm
mono = out.mean(1); win = int(2 * bar * sr); hop = sr // 10
centres = np.arange(0, n, hop)
lv = np.array([20 * np.log10(np.sqrt(np.mean(mono[max(0, c - win // 2):min(n, c + win // 2)] ** 2)) + 1e-9) for c in centres])
g = np.clip(np.median(lv) - lv, -3.0, 3.0)
out *= (10 ** (np.interp(np.arange(n), centres, g) / 20))[:, None].astype(np.float32)
fade = int(a.fade * sr); out[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)[:, None]
out[:int(0.008 * sr)] *= np.linspace(0, 1, int(0.008 * sr), dtype=np.float32)[:, None]
sf.write(HERE + "/bed_cut.wav", out, sr, subtype="FLOAT")
sec = [20 * np.log10(np.sqrt(np.mean(out.mean(1)[i * sr:(i + 1) * sr] ** 2)) + 1e-9) for i in range(int(DUR))]
print("bed per-second dB:", " ".join(f"{v:.0f}" for v in sec)); print("ride range dB", round(float(g.min()), 1), round(float(g.max()), 1))
beats = [round(a.offset + k * bar / 4, 3) for k in range(int(DUR / (bar / 4)))]
json.dump(beats, open(HERE + "/beats.json", "w"))
