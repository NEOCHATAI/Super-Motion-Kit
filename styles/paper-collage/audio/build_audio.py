"""Film A (Japan zero) audio: voice untouched + ONE continuous music bed at a constant gain (no ducking, no cuts)
+ CC0 SFX (Kenney packs, licence files present) and synthesized sweeteners, placed from ../hf/hits.json.
usage: python build_audio.py <bed.wav>   -> mix.wav (48 kHz stereo float); then tools/finish.py"""
import json, os, re, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000
P = kitconfig.SFX_DIR.replace("\\", "/")
I = P + "/kenney-interface-sounds/Audio/"; R = P + "/kenney-rpg-audio/Audio/"; M = P + "/kenney-impact-sounds/Audio/"
MUSIC_UNDER_VOICE = 19.0  # dB (integrated LUFS) the bed sits under the voice
rng = np.random.default_rng(7)

def lufs(x):
    tmp = os.path.join(HERE, "_meas.wav"); sf.write(tmp, x, SR, subtype="FLOAT")
    s = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(tmp); s = s[s.rfind("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+)", s).group(1))

def load(p):
    x, sr = sf.read(p, dtype="float32", always_2d=True); x = x.mean(1)
    if sr != SR: x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x).astype(np.float32)
    return x / (np.abs(x).max() + 1e-9)

def pitch(x, f):  # resample-based pitch/speed change
    return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)

def env(n, a, d):  # attack/exp-decay envelope
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d); return e.astype(np.float32)

def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x).astype(np.float32)
def lp(x, f): return sosfilt(butter(2, f, "lowpass", fs=SR, output="sos"), x).astype(np.float32)
def norm(x): return x / (np.abs(x).max() + 1e-9)

def sub(dur=0.9, f0=62):  # sine sub-drop for the bangs
    t = np.arange(int(dur * SR)) / SR; f = f0 * (1 + 0.6 * np.exp(-t * 18))
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.004, dur / 4))

def air(dur=0.32, lo=500, hi=4000):  # whoosh: band noise with a rise-fall
    n = int(dur * SR); x = bp(rng.standard_normal(n).astype(np.float32), lo, hi)
    w = np.sin(np.linspace(0, np.pi, n)) ** 2; return norm(x * w)

def rumble(dur=1.0):
    n = int(dur * SR); x = lp(np.cumsum(rng.standard_normal(n)).astype(np.float32), 120)
    x -= np.linspace(x[0], x[-1], n); w = np.minimum(1, np.arange(n) / (0.08 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.35 * SR))
    jit = 1 + 0.5 * np.sin(2 * np.pi * 7 * np.arange(n) / SR); return norm(x * w * jit)

def swell(dur=0.6):  # reverse-noise riser into "The twist?"
    n = int(dur * SR); t = np.linspace(0, 1, n); x = rng.standard_normal(n).astype(np.float32)
    x = lp(x, 6000) * t ** 2.5; s = np.sin(2 * np.pi * np.cumsum(220 + 440 * t) / SR) * t ** 3 * 0.5
    return norm(x + s)

def tear(dur=0.35):
    n = int(dur * SR); x = rng.standard_normal(n).astype(np.float32)
    crack = (rng.random(n) < 0.02).astype(np.float32) * rng.standard_normal(n)
    return norm(bp(x * 0.4 + crack * 3, 900, 7000) * np.sin(np.linspace(0, np.pi, n)) ** 0.5)

def lay(*parts):  # (signal, gain, offset_s) summed safely
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: i = int(o * SR); out[i:i + len(x)] += x * g
    return norm(out)

def pick(base, k, n): return f"{base}{k % n + 1}.ogg"
def k3(base, k, n): return f"{base}{k % n:03d}.ogg"

def ticks(dur, k):
    tick = load(I + "tick_002.ogg"); out = np.zeros(int((dur + 0.3) * SR), np.float32)
    n = max(4, int(dur / 0.07)); base = 0.9 + 0.08 * k
    for i in range(n):
        s = pitch(tick, base + 0.6 * i / n) * (0.55 + 0.45 * i / n); o = int(i / n * dur * SR)
        out[o:o + len(s)] += s[:len(out) - o]
    return norm(out)

def sfx(h, k):
    ty, w = h["type"], h["what"]
    if ty == "pop": return load(I + f"drop_00{k % 4 + 1}.ogg"), -17
    if ty == "snap": return load(I + f"click_00{k % 5 + 1}.ogg"), -18
    if ty == "slide": return lay((load(pick(R + "bookPlace", k, 3)), 0.7, 0), (air(0.22, 800, 5000), 0.4, 0)), -17
    if ty == "whoosh": a = load(pick(R + "bookFlip", k, 3)); b = air(0.3); n = max(len(a), len(b)); return norm(np.pad(a, (0, n - len(a))) * 0.6 + np.pad(b, (0, n - len(b)))), -18
    if ty == "flutter": return load(R + "bookOpen.ogg"), -16
    if ty == "pen": return load(I + f"scratch_00{k % 5 + 1}.ogg"), -21
    if ty == "slap": return load(k3(M + "impactSoft_medium_", k, 5)), -16
    if ty == "stamp": return load(k3(M + "impactPunch_medium_", k, 5)), -13
    if ty == "swing": return load(R + "creak1.ogg"), -19
    if ty == "hmm": return load(I + ("question_001.ogg" if k % 2 == 0 else "question_003.ogg")), -12
    if ty == "rumble": return rumble(float(w.split(":")[1]) if ":" in w else 1.0), -10
    if ty == "tape": c = load(R + "cloth3.ogg"); t = tear(0.3); n = max(len(c), len(t)); return norm(np.pad(c, (0, n - len(c))) + np.pad(t, (0, n - len(t))) * 0.7), -15
    if ty == "excavator": return lay((load(M + "impactMining_002.ogg"), 1, 0), (load(M + "impactMetal_medium_001.ogg"), 1, 0.12)), -14
    if ty == "register": return load(R + "handleCoins.ogg"), -15
    if ty == "tear": return tear(0.4), -17
    if ty == "tiles":
        c = load(I + "select_002.ogg"); out = np.zeros(int(0.8 * SR), np.float32)
        for i in range(7): o = int(i * 0.075 * SR); s = pitch(c, 0.9 + 0.05 * i); out[o:o + len(s)] += s[:len(out) - o]
        return norm(out), -19
    if ty == "peel": return load(R + "cloth2.ogg"), -16
    if ty == "chime": return load(I + "confirmation_002.ogg"), -15
    if ty == "thud": return lay((load(M + "impactSoft_heavy_000.ogg"), 1, 0), (sub(0.5, 55), 0.6, 0)), -9
    if ty == "ticks": d, kk = w.split(":")[-2:]; return ticks(float(d), int(kk)), -19
    if ty == "swell": return swell(float(w.split(":")[-1])), -11
    if ty in ("sting", "impact", "stampbang"):
        hitf = {"sting": M + "impactPlate_heavy_000.ogg", "impact": M + "impactWood_heavy_000.ogg", "stampbang": M + "impactPunch_heavy_000.ogg"}[ty]
        a = load(hitf); s = sub(1.0, 58 if ty != "impact" else 70); n = max(len(a), len(s))
        x = np.pad(a, (0, n - len(a))) + np.pad(s, (0, n - len(s))) * 0.8
        if ty == "sting": b = load(I + "bong_001.ogg"); x = np.pad(x, (0, max(0, len(b) - n))); x[:len(b)] += b * 0.35
        return norm(x), -5
    raise SystemExit("no sound for " + ty)

def main():
    bed_path = sys.argv[1]
    H = json.load(open(os.path.join(ROOT, "hf", "hits.json"))); DUR = H["dur"]; N = int(DUR * SR)
    v = load(os.path.join(ROOT, "voice", "voice.wav")) * 10 ** (-3 / 20)   # peak -3 dBFS, otherwise untouched
    voice = np.zeros(N, np.float32); voice[:len(v)] = v[:N]
    # the narrator is never turned down or ridden by scene
    b, sr = sf.read(bed_path, dtype="float32", always_2d=True)
    if sr != SR: raise SystemExit("bed must be 48 kHz")
    if b.shape[1] == 1: b = np.repeat(b, 2, 1)
    if len(b) < N: raise SystemExit("bed shorter than film")
    bed = b[:N].copy(); bed = np.ascontiguousarray(bed)
    lv = lufs(np.stack([voice, voice], 1)); lb = lufs(bed); g = 10 ** ((lv - MUSIC_UNDER_VOICE - lb) / 20)
    bed *= g; fi = int(0.25 * SR); fo = int(1.8 * SR)
    bed[:fi] *= np.linspace(0, 1, fi)[:, None]; bed[-fo:] *= (np.cos(np.linspace(0, np.pi, fo)) * 0.5 + 0.5)[:, None]
    print(f"voice {lv:.1f} LUFS  bed raw {lb:.1f} -> gain {20*np.log10(g):+.1f} dB (constant), bed sits {MUSIC_UNDER_VOICE} dB under")
    fx = np.zeros((N + SR * 2, 2), np.float32); counts = {}
    for h in H["hits"]:
        k = counts.get(h["type"], 0); counts[h["type"]] = k + 1
        x, db = sfx(h, k); x = x * 10 ** (db / 20); o = int(h["t"] * SR)
        pan = 0.0 if h["type"] in ("sting", "impact", "stampbang", "thud", "rumble", "swell", "hmm") else (0.25 if k % 2 else -0.25)
        L, Rr = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        fx[o:o + len(x), 0] += x * L * 1.414; fx[o:o + len(x), 1] += x * Rr * 1.414
    fx = fx[:N]
    mix = np.stack([voice, voice], 1) + bed + fx
    sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")
    sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), fx, SR, subtype="FLOAT")
    print("mix peak", 20 * np.log10(np.abs(mix).max()), "dBFS;", len(H["hits"]), "cues")

if __name__ == "__main__": main()
