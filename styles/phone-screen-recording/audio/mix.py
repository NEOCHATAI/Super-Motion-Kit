"""Phone screen recording mix: the voice exactly as delivered + ONE continuous ACE-Step bed at a static gain 19 dB under it
+ real recorded foley (CC0 / free-licence) on every moving thing, two bangs (reveal after the silent hold, SENDS after a
riser), then master to -16 LUFS with a 4x-oversampled limiter (true peak <= -1.5 dBTP).
usage: python mix.py   -> bed_ext.wav, mix.wav, master.wav, stems, levels.txt, sfx_cues.txt  (all next to this file)
Needs: voice/voice.wav (tools/prep_voice.py or tools/narrate.py), audio/music/bed.wav + bed.beatmap.json (ace-music, then the
beat-map skill), audio/cues.json (written by `node hf/build.mjs`: the cue table the picture uses, so sound and picture share
one clock), and the sound packs listed in sound/SOURCES.md (folder names in the block of paths below).
The bed here is steady for its first 16 bars only, so it is extended with a bar-aligned loop: listen to that join.
"""
import os, re, sys, json, subprocess
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000; DUR = 50.04; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
KEYS = P + "/oga-unicae-keyboard/Single Keys/"
I, R, M = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"
MK = P + "/mixkit/"
rng = np.random.default_rng(18)
cues = json.load(open(os.path.join(HERE, "cues.json"))); T, W = cues["T"], cues["W"]
TYPE1, TYPE2, TYPE3 = cues["TYPE1"], cues["TYPE2"], cues["TYPE3"]

def ff(args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
def measure(path):
    s = ff(["-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA"), g("Peak")
def load(path, trim=True):
    tmp = os.path.join(HERE, "_dec.wav"); ff(["-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", tmp])
    x, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    if trim:
        nz = np.where(np.abs(x) > 0.02 * (np.abs(x).max() + 1e-9))[0]; x = x[nz[0]:] if len(nz) else x
    return x / (np.abs(x).max() + 1e-9)
def norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def cut(x, ms, fade=4):
    n = int(ms / 1000 * SR); y = x[:n].copy(); f = int(fade / 1000 * SR); y[-f:] *= np.linspace(1, 0, min(f, len(y))); return y
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)
def fadeout(x, ms=60):
    y = x.copy(); n = min(len(y), int(ms / 1000 * SR)); y[-n:] *= np.linspace(1, 0, n); return y
def riser(src, dur):
    n = int(dur * SR); y = src[-n:].copy() if len(src) >= n else np.pad(src, (n - len(src), 0))
    y *= np.linspace(0, 1, n) ** 1.6; return norm(y)

# ---------- the bed: bars 0-16 of the ACE-Step track are steady; extend them with a seamless bar-aligned loop (bars 2..) ----------
bm = json.load(open(os.path.join(HERE, "music", "bed.beatmap.json")))
bar, d0 = bm["bar"], bm["first_downbeat"]
raw, sr = sf.read(os.path.join(HERE, "music", "bed.wav"), dtype="float32", always_2d=True)
if sr != SR: raw = resample_poly(raw, SR, sr, axis=0).astype(np.float32)
b = lambda n: int(round((d0 + n * bar) * SR))
A = raw[b(0): b(16)]                       # 16 steady bars (35.56 s)
xf = int(0.7 * SR)                          # equal-power crossfade across the join
head = raw[b(2) - xf: b(2) + int(bar * 8 * SR)]   # pre-roll + 8 bars from bar 2
# A's last xf samples overlap head's first xf samples
t = np.linspace(0, 1, xf)[:, None]; fo, fi = np.cos(t * np.pi / 2), np.sin(t * np.pi / 2)
bed = np.concatenate([A[:-xf], A[-xf:] * fo + head[:xf] * fi, head[xf:]], 0)
bed = bed[:N + SR]
sf.write(os.path.join(HERE, "bed_ext.wav"), bed, SR, subtype="FLOAT")
print("bed length", len(bed) / SR)

# ---------- samples ----------
keys = [load(KEYS + f"keypress-{i:03d}.wav") for i in range(1, 33)]
clack = [cut(k, 70) for k in keys]
thudS, thudW = load(M + "impactSoft_heavy_000.ogg"), load(M + "impactWood_heavy_000.ogg")
plank, plate, woodl = load(M + "impactPlank_medium_000.ogg"), load(M + "impactPlate_heavy_000.ogg"), load(M + "impactWood_light_000.ogg")
click3, tick, conf, drop2, glass = load(I + "click_003.ogg"), load(I + "tick_001.ogg"), load(I + "confirmation_002.ogg"), load(I + "drop_002.ogg"), load(I + "glass_002.ogg")
sel2, pluck, open1, close1, maxi = load(I + "select_002.ogg"), load(I + "pluck_001.ogg"), load(I + "open_001.ogg"), load(I + "close_001.ogg"), load(I + "maximize_004.ogg")
cloth, page1, page2 = load(R + "cloth1.ogg"), load(R + "bookFlip1.ogg"), load(R + "bookFlip2.ogg")
msgpop, drypop, bubpop = load(MK + "pop/2364-message-pop-alert.wav"), load(MK + "pop/2925-dry-pop-up-notification-alert.wav"), load(MK + "pop/2356-bubble-pop-up-alert-notification.wav")
lightpop = load(MK + "pop/2357-explainer-video-pops-whoosh-light-pop.wav")
doorbell, announce = load(MK + "notification/2866-doorbell-tone.wav"), load(MK + "notification/2976-clear-announce-tones.wav")[: int(1.6 * SR)]
marimba = load(MK + "notification/896-magic-marimba.wav")[: int(1.2 * SR)]
swQ, swA, swB, swC = load(MK + "swoosh/1484-quick-swoosh-accent.wav"), load(MK + "swoosh/2050-swoosh-wind-passing.wav"), load(MK + "swoosh/1467-fast-air-sweep-transition.wav"), load(MK + "swoosh/863-long-sweeping-air-swoosh.wav")
sw169, sw1487 = load(MK + "swoosh/169-cinematic-transition-wind-swoosh.wav"), load(MK + "swoosh/1487-fast-transitions-swoosh.wav")
riserA, riserB = load(MK + "riser/790-cinematic-trailer-riser.wav"), load(MK + "riser/645-cinematic-drama-riser.wav")
heart, hit = load(MK + "impact/1687-deep-heartbeat-impact.wav", False), load(MK + "impact/498-wood-hard-hit.wav")

bang1 = lay((thudS, 1.0, 0), (plate, 0.55, 0), (heart[: int(1.6 * SR)], 0.6, 0.0), (glass, 0.5, 0.0))
bang2 = lay((plank, 0.9, 0), (thudW, 0.8, 0), (hit[: int(1.2 * SR)], 0.45, 0.0))
land = lay((thudS, 1.0, 0), (woodl, 0.5, 0.01))

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name, quiet=False):
    s = int(round(t * SR))
    if s >= N or s < 0: return
    x = x[: N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20))
    if not quiet: log.append((round(t, 2), name, db))

# ---------- foley, every one on a visual event ----------
put(W[6]["s"], pitch(lightpop, 1.0), -27, "question glow pulse")
# tap A, the morph to a post
put(T["tapA"] - 0.02, pitch(click3, 1.0), -19, "finger taps A"); put(T["tapA"], swB * 0.8, -26, "card morph whoosh")
put(3.45, pitch(woodl, 1.25), -28, "post settles")
put(3.9, pitch(bubpop, 1.0), -28, "Dana is typing pill")
put(W[14]["s"] - 0.1, pitch(page1, 1.3), -30, "highlighter sweep")
# flick to B (swipe physics)
put(T["flick"] - 0.02, pitch(click3, 0.9), -22, "finger presses")
put(T["flick"] + 0.04, swA, -19, "swipe: feed flies")
put(T["flickRel"] + 0.15, pitch(land, 0.8), -27, "rubber band settles")
for i, w in enumerate("okay you have to see this fireplace".split()[:3]): put(6.35 + i * 0.1 + 0.15, pitch(tick, 1.2 + 0.08 * i), -31, "caption word", quiet=True)
# back to the quiz
put(T["morphBack"] - 0.05, sw169, -24, "zoom back to the quiz"); put(T["morphBack"] + 0.45, pitch(land, 1.2), -27, "answer cards land")
put(W[38]["s"], pitch(bubpop, 0.9), -25, "digit 3 pops in")
# the silent countdown: three ticks, a rolling wheel, a riser
for k, tt in enumerate([T["cdStart"], T["roll2"], T["roll1"]]):
    put(tt, pitch(tick, 0.85), -17, f"clock tick {3 - k}"); put(tt, pitch(drop2, 0.7), -27, f"wheel roll {3 - k}")
    if k: put(tt + 0.04, pitch(cloth, 1.4)[: int(0.3 * SR)], -29, "wheel blur rattle")
for tt in [T["cdStart"] + 0.5, T["cdStart"] + 1.5, T["cdStart"] + 2.5]: put(tt, pitch(tick, 0.6), -29, "arc tick (half second)", quiet=True)
put(T["bang1"] - 1.95, riser(riserB, 1.95), -29, "riser through the hold")
put(T["bang1"] - 0.06, pitch(click3, 0.8), -18, "finger taps B")
put(T["bang1"], bang1, -10.5, "BANG 1: B locks, the reveal")
for i, tt in enumerate(T["pill"]): put(tt, pitch(msgpop, 1.0 + 0.1 * i), -26, f"step pill {i + 1} pops")
# step 1: the editor
put(T["pill1Tap"] - 0.02, pitch(click3, 1.0), -19, "finger taps step 1"); put(T["edIn"], swB, -23, "editor slides up")
put(T["press"], pitch(click3, 0.8), -22, "long press"); put(T["lift"], pitch(maxi, 1.0), -25, "thumbnail lifts")
put(T["dragA"], cloth, -27, "drag: cloth slide"); put(T["dragA"] + 0.5, pitch(cloth, 0.8), -29, "drag: cloth slide 2")
for i, tt in enumerate([0.55, 0.95]): put(T["dragA"] + tt, pitch(tick, 1.0 + 0.2 * i), -26, "thumbnails part (slot clicks)")
put(T["drop"], land, -18, "thumbnail drops in slot 1"); put(T["coverSwap"], swQ, -25, "cover swaps"); put(T["coverSwap"] + 0.2, pitch(msgpop, 1.15), -27, "COVER chip pops")
# step 2: the caption
put(T["capIn"], swB, -24, "screen pushes in"); put(T["selA"], pitch(click3, 0.7), -22, "long press the caption"); put(T["selB"], pitch(tick, 0.9), -24, "selection released")
for i in range(6): put(T["del"] + i * 0.02, clack[i + 3], -22 - i, "delete (key clacks)", quiet=(i > 0))
put(T["del"] + 0.05, drop2, -27, "text collapses")
for e in TYPE1 + TYPE2 + TYPE3:
    k = rng.integers(len(clack)); put(e["t"], pitch(clack[k], rng.uniform(0.93, 1.18)), -24.5 + rng.uniform(-2, 1.5), "key", quiet=True)
put(TYPE2[0]["t"] - 0.45, pitch(clack[7], 0.9), -23, "return key")
log.append((T["type1"], f"typing clacks x{len(TYPE1) + len(TYPE2) + len(TYPE3)} (Cherry keys, CC0)", -24.5))
# step 3: tag a friend
put(T["step3"], pitch(msgpop, 0.9), -29, "STEP 3 chip", quiet=True)
put(T["tagTap"] - 0.02, pitch(click3, 1.1), -19, "taps Dana in the suggestions"); put(T["tagTap"] + 0.03, pitch(conf, 1.05), -23, "mention tagged"); put(T["tagTap"] + 0.1, pitch(bubpop, 1.05), -25, "avatar + tag pill pop")
put(T["tagTap"] + 0.15, swQ * 0.6, -30, "avatar flies to the caption")
# send
put(T["shareTap"] - 0.02, pitch(click3, 1.0), -19, "taps Share"); put(T["dmIn"], swA, -22, "DM slides in")
put(32.0, pitch(msgpop, 0.95), -23, "Dana: send it over!"); put(32.12, pitch(maxi, 1.1), -27, "the post lands in the thread"); put(32.42, pitch(drypop, 1.0), -22, "message sent")
put(32.45, swQ, -28, "send whoosh"); put(32.7, pitch(tick, 1.3), -29, "sent tick")
# the proof: riser into SENDS
put(T["sheet"] - 0.05, swC, -24, "source sheet rises")
put(T["nameBig"], pitch(msgpop, 0.8), -27, "Adam Mosseri appears")
put(T["rowsT"] - 0.0, pitch(bubpop, 1.1), -30, "rows pop in", quiet=True)
put(T["slam"] - 1.7, riser(riserA, 1.7), -25, "riser (SENDS)")
put(T["slam"] - 0.22, swQ, -26, "name shrinks to the byline")
put(T["slam"], bang2, -12, "BANG 2: SENDS slams")
put(T["srcT"], pitch(page2, 1.2), -29, "source row"); put(T["quoteT"], pitch(page1, 1.0), -28, "quote bar draws")
put(T["sheetOut"] - 0.05, sw1487, -23, "sheet drops away")
# the brand notification: a soft pop only, no bang
put(T["notif"], pitch(announce, 1.0)[: int(1.2 * SR)], -24, "notification chime (soft)"); put(T["notif"] - 0.02, swQ, -25, "notification drops in")
put(T["film"], pitch(conf, 0.95), -24, "You film nothing."); put(T["url"], pitch(drypop, 1.1), -27, "URL pill")
put(T["notifOut"], swA, -24, "notification flicked away")
# end
put(W[154]["s"] - 0.1, pitch(land, 0.9), -24, "one detail: punch-in")
put(T["tapPlane"] - 0.02, pitch(click3, 1.2), -19, "taps the paper plane"); put(T["planeFly"], sw1487, -19, "paper plane flies off")
for i in range(3): put(T["lockup"] - 0.3 + i * 0.16, pitch(msgpop, 1.0 + 0.12 * i), -27, f"lockup word {i + 1}")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True); assert sr == SR, sr
voice = np.zeros((N, 2), np.float32); L = min(N, len(v)); voice[:L] = v[:L, [0, 0]] if v.shape[1] == 1 else v[:L, :2]   # level untouched
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav"))
bedm = bed[:N] if bed.shape[1] == 2 else np.repeat(bed[:N], 2, 1)
sf.write(os.path.join(HERE, "_bed_raw.wav"), bedm, SR, subtype="FLOAT"); lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav")); os.remove(os.path.join(HERE, "_bed_raw.wav"))
bed_gain = (lv - 19.0) - lb; bedm = bedm * 10 ** (bed_gain / 20)
f = int(0.8 * SR); bedm[-f:] *= np.linspace(1, 0, f)[:, None]     # 0.8 s on the very last frame only
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bedm, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice + bedm + sfx
sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")

# ---------- master ----------
mix_p, out = os.path.join(HERE, "mix.wav"), os.path.join(HERE, "master.wav")
I0, _, _ = measure(mix_p); gain = -16.0 - I0
for it in range(6):
    ff(["-i", mix_p, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.78:attack=2:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", out])
    Im, LRA, TP = measure(out); print(f"pass {it}: gain {gain:+.2f} dB -> I {Im} LUFS, TP {TP} dBTP")
    if abs(Im + 16) <= 0.1 and TP <= -1.4: break
    gain += -16.0 - Im
txt = (f"voice stem {lv} LUFS (as delivered, never ridden)\nbed static gain {bed_gain:+.2f} dB -> {lv - 19.0:.1f} LUFS (19 dB under the voice)\n"
       f"master gain {gain:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)} named + typing\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
