"""Newsroom explainer audio: phrase-by-phrase voice (voice/voice.wav) + ONE continuous bed at a constant gain
(~19 dB under the voice, no ducking, no cuts) + recorded effects (Kenney CC0, OpenGameArt CC0, Mixkit free licence)
on every picture event in ../hf/hits.json. See sound/SOURCES.md for the packs.
usage: python build_audio.py <bed.wav>  -> mix.wav, stem_bed.wav, stem_fx.wav, cues.txt; then tools/finish.py"""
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
OW = P + "/oga-owlish-sound-effects/Paper/"; KB = P + "/oga-unicae-keyboard/Single Keys/"; MX = P + "/mixkit/"
MUSIC_UNDER_VOICE = 19.0
rng = np.random.default_rng(9)

def lufs(x):
    tmp = os.path.join(HERE, "_meas.wav"); sf.write(tmp, x, SR, subtype="FLOAT")
    s = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(tmp); s = s[s.rfind("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+)", s).group(1))
_c = {}
def load(p, maxd=None, start=0.0):
    k = (p, maxd, start)
    if k not in _c:
        x, sr = sf.read(p, dtype="float32", always_2d=True); x = x.mean(1)
        if sr != SR: x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x).astype(np.float32)
        x = x[int(start * SR):]
        if maxd: x = x[:int(maxd * SR)]
        n = min(len(x), int(0.012 * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n)
        _c[k] = x / (np.abs(x).max() + 1e-9)
    return _c[k]
def hp(x, f): return sosfilt(butter(2, f, "highpass", fs=SR, output="sos"), x).astype(np.float32)
def lp(x, f): return sosfilt(butter(2, f, "lowpass", fs=SR, output="sos"), x).astype(np.float32)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: i = int(o * SR); out[i:i + len(x)] += x * g
    return norm(out)
def k3(base, k, n): return f"{base}{k % n:03d}.ogg"

def sfx(h, k):
    ty, w = h["type"], h["what"]
    if ty == "whip": return lay((load(MX + "swoosh/1484-quick-swoosh-accent.wav"), 1, 0), (load(R + f"bookFlip{k % 3 + 1}.ogg"), 0.5, 0.02)), -17
    if ty == "whoosh":
        f = ["swoosh/1467-fast-air-sweep-transition.wav", "swoosh/868-flying-fast-swoosh.wav", "swoosh/869-flying-fast-swoosh.wav", "swoosh/1463-transition-flying-swoosh.wav"][k % 4]
        f = f if os.path.exists(MX + f) else "swoosh/1467-fast-air-sweep-transition.wav"
        return load(MX + f, maxd=1.2), -15
    if ty == "label":
        x = lay((load(k3(M + "impactSoft_medium_", k, 5)), 1, 0), (load(R + f"bookPlace{k % 3 + 1}.ogg"), 0.5, 0))
        if "WHY" in w: x = lay((x, 1, 0), (load(I + "question_001.ogg"), 0.8, 0.12))   # the "why" beat gets a thinking cue
        return x, -15
    if ty == "hmm": return load(I + ("question_003.ogg" if k % 2 else "question_001.ogg")), -14
    if ty in ("slide", "slide-in", "paper"): return lay((load(OW + ["pageturn1.wav", "pageturn2.wav", "paper-sketchbook-page-flips-1.wav"][k % 3], maxd=0.45, start=0.03), 1, 0), (load(R + f"bookPlace{k % 3 + 1}.ogg"), 0.55, 0.12)), -17
    if ty == "slam": return lay((load(k3(M + "impactSoft_medium_", k + 2, 5)), 1, 0), (load(R + f"bookFlip{k % 3 + 1}.ogg"), 0.35, 0)), -16
    if ty == "pen": return load(OW + ("pencil-scratch-1.wav" if k % 2 == 0 else "pencil-scratch-2.wav"), maxd=0.42, start=0.1 + 0.12 * (k % 3)), -19
    if ty == "marker": return hp(load(OW + "pencil-scratch-2.wav", maxd=0.26, start=0.3 + 0.1 * (k % 3)), 1500), -23
    if ty == "tick": return lay((load(I + "scroll_00%d.ogg" % (k % 5 + 1)), 1, 0), (load(I + f"click_00{k % 5 + 1}.ogg"), 0.4, 0)), -16
    if ty == "type": return load(KB + "keypress-%03d.wav" % (k % 8 + 1)), -16
    if ty == "counter":
        d = float(w.split(":")[-1]); out = np.zeros(int((d + 0.4) * SR), np.float32); sw = load(I + "scroll_002.ogg")
        for i in range(19):
            s = pitch(sw, 0.95 + 0.012 * i) * (0.6 + 0.4 * i / 19); o = int(d * i / 19 * SR); out[o:o + len(s)] += s[:len(out) - o]
        return norm(out), -17
    if ty == "stamp": return lay((load(M + "impactPunch_medium_001.ogg"), 1, 0), (load(R + "bookClose.ogg"), 0.6, 0.004), (lp(load(M + "impactSoft_heavy_001.ogg"), 900), 0.8, 0)), -10
    if ty == "pop": return load(MX + "pop/2357-explainer-video-pops-whoosh-light-pop.wav", maxd=0.6), -18
    if ty == "send": return lay((load(MX + "swoosh/1484-quick-swoosh-accent.wav"), 0.7, 0), (load(MX + "notification/2574-message-pop-alert.wav", maxd=0.8), 1, 0.05)), -14
    if ty == "camera move": return lp(load(MX + "swoosh/863-long-sweeping-air-swoosh.wav", maxd=1.0), 3000), -24
    if ty == "photo cut-out": return lay((load(R + f"bookPlace{k % 3 + 1}.ogg"), 1, 0), (hp(load(I + "click_003.ogg"), 900), 0.4, 0)), -15
    raise SystemExit("no sound for " + ty)

def main():
    bed_path = sys.argv[1]
    H = json.load(open(os.path.join(ROOT, "hf", "hits.json"))); DUR = H["dur"]; N = int(DUR * SR)
    v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True); v = v.mean(1); assert sr == SR
    v = v / np.abs(v).max() * 10 ** (-3 / 20)
    voice = np.zeros(N, np.float32); voice[:len(v)] = v[:N]
    # the narrator is never turned down or ridden by scene
    b, sr = sf.read(bed_path, dtype="float32", always_2d=True)
    if sr != SR: raise SystemExit("bed must be 48 kHz")
    if b.shape[1] == 1: b = np.repeat(b, 2, 1)
    if len(b) < N: raise SystemExit("bed shorter than film")
    bed = np.ascontiguousarray(b[:N].copy())
    lv = lufs(np.stack([voice, voice], 1)); lb = lufs(bed); gb = 10 ** ((lv - MUSIC_UNDER_VOICE - lb) / 20)
    bed *= gb; fi = int(0.05 * SR); fo = int(1.6 * SR)
    bed[:fi] *= np.linspace(0, 1, fi)[:, None]; bed[-fo:] *= (np.cos(np.linspace(0, np.pi, fo)) * 0.5 + 0.5)[:, None]
    print(f"voice {lv:.1f} LUFS  bed raw {lb:.1f} -> gain {20*np.log10(gb):+.1f} dB (constant), bed {MUSIC_UNDER_VOICE} dB under the voice")
    fx = np.zeros((N + SR * 3, 2), np.float32); counts = {}; log = []
    for h in H["hits"]:
        k = counts.get(h["type"], 0); counts[h["type"]] = k + 1
        x, db = sfx(h, k); x = x * 10 ** (db / 20); o = max(0, int(h["t"] * SR))
        pan = 0.0 if h["type"] in ("stamp", "whoosh", "send", "hmm", "label") else (0.22 if k % 2 else -0.22)
        L, Rr = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        fx[o:o + len(x), 0] += x * L * 1.414; fx[o:o + len(x), 1] += x * Rr * 1.414
        log.append(f"{h['t']:7.3f}  {h['type']:<14} {h['what']}")
    fx = fx[:N]
    mix = np.stack([voice, voice], 1) + bed + fx
    sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")
    sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), fx, SR, subtype="FLOAT")
    open(os.path.join(HERE, "cues.txt"), "w", encoding="utf-8").write("\n".join(log))
    print("mix peak", round(20 * np.log10(np.abs(mix).max()), 2), "dBFS;", len(H["hits"]), "cues", counts)

if __name__ == "__main__": main()
