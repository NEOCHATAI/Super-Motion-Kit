"""Kinetic type + phone UI mix: voice exactly as delivered + one continuous bed at a static gain 19 dB under it
+ real recorded CC0 / free-licence foley on every moving thing, then master to -16 LUFS with a 4x-oversampled limiter
(true peak <= -1.4 dBTP).
usage: python mix.py   -> bed_cut.wav, mix.wav, master.wav, stems, levels.txt, sfx_cues.txt  (all next to this file)
Needs: voice/voice.wav (tools/prep_voice.py), audio/music/bed_1.wav + bed_1.beatmap.json (ace-music, then the beat-map
skill), audio/cues.json (written by `node hf/build.mjs`: the cue table T the picture uses, so sound and picture share
one clock), and the sound packs listed in sound/SOURCES.md (folder names are in the sample block below).
"""
import os, re, sys, json, subprocess
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000
cues = json.load(open(os.path.join(HERE, "cues.json"))); T = cues["T"]; DUR = cues["DUR"]; N = int(round(DUR * SR)); B = T["B"]
P = kitconfig.SFX_DIR.replace("\\", "/")
KI, KR, KM = P + "/kenney-interface-sounds/Audio/", P + "/kenney-rpg-audio/Audio/", P + "/kenney-impact-sounds/Audio/"   # Kenney, CC0
OW = P + "/oga-owlish-clickety-clips/"                       # OGA Owlish clicks, CC0
MK = P + "/mixkit/"                                           # Mixkit sound effects free licence (used inside the video, not redistributed)
rng = np.random.default_rng(17)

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
def cut(x, ms, fade=6):
    n = int(ms / 1000 * SR); y = x[:n].copy(); f = int(fade / 1000 * SR); y[-f:] *= np.linspace(1, 0, min(f, len(y))); return y
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)
def peak_at(x, tpeak):
    """Index the sample's loudest point at tpeak: returns the offset (seconds) to start so it peaks on the cue."""
    return -float(np.argmax(np.abs(x))) / SR

# ---------- samples ----------
thudS, thudW, plank, plate, woodl, bell = (load(KM + f) for f in ["impactSoft_heavy_000.ogg", "impactWood_heavy_000.ogg", "impactPlank_medium_000.ogg", "impactPlate_heavy_000.ogg", "impactWood_light_000.ogg", "impactBell_heavy_000.ogg"])
metal, latch, cloth, page1, page2 = (load(KR + f) for f in ["metalClick.ogg", "metalLatch.ogg", "cloth1.ogg", "bookFlip1.ogg", "bookFlip2.ogg"])
click3, tick, question, conf2, conf3, dropS, glass, glitch1, glitch2 = (load(KI + f) for f in ["click_003.ogg", "tick_001.ogg", "question_001.ogg", "confirmation_002.ogg", "confirmation_003.ogg", "drop_002.ogg", "glass_002.ogg", "glitch_001.ogg", "glitch_002.ogg"])
maxi = [load(KI + f"maximize_00{i}.ogg") for i in (2, 4, 6)]
sel = [load(KI + f"select_00{i}.ogg") for i in (1, 3, 5)]
toggle, scroll = load(KI + "toggle_002.ogg"), load(KI + "scroll_003.ogg")
owl = [load(OW + f"click{i}.wav") for i in (3, 5, 8, 11, 14, 17)]
sw = [load(MK + "swoosh/" + f) for f in ["1467-fast-air-sweep-transition.wav", "1478-speeding-swoosh.wav", "869-flying-fast-swoosh.wav", "2050-swoosh-wind-passing.wav", "1463-transition-flying-swoosh.wav", "168-fast-sweep-transition.wav", "1487-fast-transitions-swoosh.wav", "3161-futuristic-sweep-pass-by.wav"]]
swQ = load(MK + "swoosh/1484-quick-swoosh-accent.wav")
riserA, riserB, riserC = (load(MK + "riser/" + f) for f in ["790-cinematic-trailer-riser.wav", "645-cinematic-drama-riser.wav", "794-cinematic-synth-riser.wav"])
heart, hitw, zoomi, logoimp = (load(MK + "impact/" + f, False) for f in ["1687-deep-heartbeat-impact.wav", "498-wood-hard-hit.wav", "2150-quick-zoom-impact.wav", "833-movie-logo-intro-impact.wav"])
magic = load(MK + "notification/911-magic-notification-ring.wav")
happy = load(MK + "notification/2863-correct-answer-reward.wav")

def around_peak(x, pre=0.42, post=0.38):
    k = int(np.argmax(np.abs(x))); a = max(0, k - int(pre * SR)); y = x[a: k + int(post * SR)].copy()
    f1, f2 = int(0.03 * SR), int(0.12 * SR); y[:f1] *= np.linspace(0, 1, min(f1, len(y))); y[-f2:] *= np.linspace(1, 0, min(f2, len(y))); return norm(y)
sw = [around_peak(x) for x in sw]; swQ = around_peak(swQ, 0.2, 0.25)
def riser(src, dur):
    n = int(dur * SR); y = src[-n:].copy() if len(src) >= n else np.pad(src, (n - len(src), 0))
    y *= np.linspace(0, 1, n) ** 1.6; return norm(y)
stampS = lay((plank, 0.8, 0), (cloth, 0.3, 0.0))
stampH = lay((plank, 0.9, 0), (thudW, 0.7, 0), (cloth, 0.3, 0))
land = lay((thudS, 1.0, 0), (woodl, 0.5, 0.01))
bang1 = lay((thudS, 1.0, 0), (plate, 0.55, 0), (heart[: int(1.6 * SR)], 0.6, 0.0))
bang2 = lay((plank, 0.9, 0), (thudW, 0.8, 0), (hitw[: int(1.2 * SR)], 0.45, 0.0))
bang3 = lay((thudS, 1.0, 0), (plank, 0.6, 0), (heart[: int(1.3 * SR)], 0.35, 0.0))

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name, align=False):
    if align: t = t + peak_at(x, t)           # land the sample's loudest point on the cue
    s = int(round(t * SR))
    if s < 0: x = x[-s:]; s = 0
    if s >= N: return
    x = x[: N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20)); log.append((round(t, 2), name, db))

# ---------- scene 1: the hook ----------
put(0.04, pitch(land, 0.9), -22, "frame 0 lands (soft)")
put(T["crops"] - 0.28, swQ, -25, "streak whoosh", True)
put(T["crops"], stampH, -15, "CROPS slam + cut line")
put(T["reels1"] - 0.05, sw[3] * 0.9, -26, "tile grid whips up", True); put(T["reels1"] + 0.04, land, -21, "grid lands")
put(T["cut"] - 0.78, riser(riserB, 0.72), -24, "riser into the cut")
put(T["cut"], bang1, -10.5, "BANG 1: CUT bands slam")
put(T["hook1"] + 0.02, pitch(tick, 1.1), -26, "hook jitter"); put(T["off"], pitch(glitch1, 1.0), -27, "text ghosts")
for i, t0 in enumerate([T["three"], T["steps"], T["steps"] + 0.24]): put(t0, pitch(click3, 1.0 + 0.15 * i), -21, f"pip {i+1}")
put(T["three"] - 0.02, maxi[0], -26, "pill pop"); put(T["today"], pitch(conf2, 0.9), -25, "today ping")
# ---------- scene 2: the source ----------
put(B[0], sw[0], -17, "WHIP 1", True)
put(T["inst"], maxi[1], -19, "card pops in"); put(T["inst"] + 0.03, pitch(thudS, 1.2), -24, "card thud")
put(T["adam"], pitch(tick, 0.9), -25, "handle pulse")
for i in range(6): put(T["announced"] + i * ((T["grid3"] - T["announced"]) / 5.5), owl[i % 6], -30, f"quote key {i+1}")
put(T["taller"], sw[3], -25, "grid stretches taller", True); put(T["taller"] + 0.5, pitch(land, 0.85), -22, "tall grid settles")
put(T["grid3"], stampS, -18, "NOW: TALL GRID tag"); put(T["jan"], pitch(tick, 1.15), -23, "date chip"); put(T["y25"] + 0.1, pitch(tick, 0.8), -27, "source line")
for i in range(5): put(B[0] + 0.12 + i * 0.07, pitch(sel[i % 3], 1.0 + 0.05 * i), -31, f"tile pop {i+1}")
# ---------- scene 3: 3:4 vs 9:16 ----------
put(B[1], sw[1], -17, "WHIP 2", True)
for i in range(6): put(T["each"] + i * 0.05, pitch(sel[i % 3], 0.9 + 0.06 * i), -30, f"tile pop {i+1}")
put(T["each"], stampS, -19, "EACH TILE slam"); put(T["x34"], stampH, -16, "3:4 slam"); put(T["your4"], stampS, -19, "YOUR REEL slam")
put(T["x916"] - 0.15, swQ, -26, "ghost frame whoosh", True); put(T["x916"], stampH, -16, "9:16 slam"); put(T["x916"] + 0.12, pitch(land, 0.9), -23, "ghost lands")
# ---------- scene 4: the cut ----------
put(B[2], sw[2], -17, "WHIP 3", True)
put(T["so"] - 0.05, sw[4], -21, "reel flies in", True); put(T["so"] + 0.42, land, -16, "reel lands")
for i in range(7): put(T["quarter"] + i * 0.12, pitch(tick, 0.9 + 0.07 * i), -28, f"25% roll {i+1}")
for i in range(6): put(T["so"] + 0.46 + i * 0.07, pitch(latch, 1.0 + 0.05 * i), -27, f"1920 line draw {i+1}")
for i in range(6): put(T["so"] + 0.76 + i * 0.07, pitch(latch, 1.1 + 0.05 * i), -27, f"1440 line draw {i+1}")
put(T["top5"], stampH, -17, "top band slams"); put(T["bottom5"], stampH, -17, "bottom band slams")
put(T["trimmed"] - 0.62, riser(riserA, 0.6), -25, "riser into 25%")
put(T["trimmed"], bang2, -11, "BANG 2: 25% locks")
put(T["anything"], pitch(glitch1, 0.8), -29, "edge flicker"); put(T["vanish"], glitch2, -21, "the hook vanishes"); put(T["vanish"] - 0.02, sw[5] * 0.7, -26, "suck-in", True)
# ---------- scene 5: step one ----------
put(B[3], sw[6] * 0.8, -24, "headline swap", True)
put(T["step1"], stampH, -17, "01 slam"); put(T["hook7"], stampS, -21, "HOOK IN slam"); put(T["hook7"] - 0.05, sw[3] * 0.7, -27, "hook slides in", True)
put(T["middle"], stampS, -19, "THE MIDDLE slam"); put(T["middle"] + 0.05, pitch(land, 1.1), -23, "hook lands in the middle")
put(T["frame7"], conf2, -21, "check lands")
for i in range(8): put(T["keep"] + 0.05 + i * 0.1, pitch(tick, 0.9 + 0.06 * i), -29, f"240 roll {i+1}")
for i in range(5): put(T["top8"] + i * 0.06, pitch(latch, 1.0 + 0.05 * i), -27, f"top dimension {i+1}")
for i in range(5): put(T["bottom8"] + i * 0.06, pitch(latch, 1.1 + 0.05 * i), -27, f"bottom dimension {i+1}")
for i in range(12): put(T["bottom8"] - 0.1 + i * 0.065, owl[i % 6], -31, f"type key {i+1}")
# ---------- scene 6: step two ----------
put(B[4], sw[7], -17, "WHIP 4", True)
put(T["step2"], stampH, -17, "02 slam"); put(T["step2"] + 0.0, sw[3] * 0.9, -23, "panel rises", True); put(T["step2"] + 0.4, pitch(land, 0.9), -22, "panel lands")
put(T["cover9"] - 0.2, swQ, -24, "card L swipes in", True); put(T["cover9"] + 0.25, land, -20, "card L lands")
put(T["one9"], stampS, -20, "ONE slam"); put(T["one9"] - 0.2, swQ, -24, "card R swipes in", True); put(T["one9"] + 0.25, land, -20, "card R lands")
put(T["single"], stampS, -20, "DETAIL COVER slam")
put(T["tap"] + 0.05, pitch(cloth, 1.2) * 0.6, -31, "finger enters")
put(T["coverW"], click3, -17, "TAP Edit cover"); put(T["coverW"] + 0.03, pitch(toggle, 1.0), -24, "button press"); put(T["coverW"] + 0.1, pitch(glass, 1.2), -29, "ripple")
FW = 1012 / 7; hs, he = T["edit"] + 0.55, T["stone"] + 0.03
for k in range(1, 4): put(hs + (he - hs) * (0.15 + 0.28 * k), pitch(sel[k % 3], 0.95 + 0.08 * k), -23, f"scrub frame {k+1}")
put(hs, pitch(scroll, 1.0), -28, "scrub slide")
put(T["stone"], pitch(maxi[2], 1.1), -23, "fireplace frame selected"); put(T["fireplace"], stampS, -17, "ONE DETAIL stamp"); put(T["fireplace"] + 0.03, conf2, -20, "check ping")
put(T["room"], pitch(stampH, 0.85), -17, "WIDE ROOM X stamp"); put(T["room"] + 0.22, click3, -19, "TAP Done"); put(T["room"] + 0.26, conf3, -21, "Done lights")
# ---------- scene 7: step three ----------
put(B[5], sw[0] * 0.95, -17, "WHIP 5", True)
put(T["step3"], stampH, -17, "03 slam"); put(T["step3"] - 0.1, sw[4], -22, "phone rises", True); put(T["step3"] + 0.4, pitch(land, 0.9), -22, "phone lands")
for i in range(9): put(T["step3"] + 0.25 + i * 0.045, pitch(sel[i % 3], 0.9 + 0.04 * i), -32, f"tile pop {i+1}")
put(T["check"], stampS, -20, "CHECK slam"); put(T["tile11"], stampS, -20, "THE TILE slam")
put(T["post"] - 0.25, pitch(cloth, 1.3) * 0.6, -31, "finger moves"); put(T["post"], click3, -17, "TAP hero tile"); put(T["post"] + 0.02, pitch(thudS, 1.4), -26, "tile press")
put(T["profile12"], pitch(glass, 0.9), -27, "avatar pulse"); put(T["profile12"] + 0.2, pitch(scroll, 0.9), -29, "profile scrolls")
put(T["stranger"] - 0.05, sw[2] * 0.8, -24, "lens grows", True); put(T["stranger"] + 0.18, maxi[1], -20, "lens pops")
put(T["read"], stampS, -19, "question pill slams"); put(T["read"] + 0.02, pitch(question, 1.0), -22, "question tick")
put(T["hook12"], conf3, -19, "check chimes")
# ---------- scene 8: the brand ----------
put(B[6], sw[1], -17, "WHIP 6", True)
put(T["at"], lay((plate, 0.7, 0), (thudS, 0.8, 0), (logoimp[: int(1.4 * SR)], 0.35, 0)), -15, "brand badge lands")
for i in range(3): put(T["at"] + 0.18 + i * 0.16, pitch(click3, 1.0 + 0.18 * i), -23, f"PLAN CHECK POST {i+1}")
for i in range(3): put(B[6] - 0.05 + i * 0.12 + 0.28, pitch(land, 1.0 + 0.1 * i), -24, f"photo tile lands {i+1}");
put(B[6] - 0.1, sw[3] * 0.8, -26, "tiles rise", True)
put(T["reels13"], stampS, -18, "REELS. slam"); put(T["carousels"], stampS, -18, "CAROUSELS. slam"); put(T["photos"] - 0.2, stampS, -20, "FROM YOUR LISTING PHOTOS slam")
for i in range(14): put(T["build"] + i * ((T["photos"] + 0.35 - T["build"]) / 14), owl[i % 6], -32, f"sub key {i+1}")
put(T["film"] - 0.04, sw[6] * 0.8, -25, "words blast away", True)
put(T["film"], stampH, -14, "YOU FILM slam"); put(T["nothing"], lay((stampH, 1.0, 0), (magic[: int(0.9 * SR)], 0.3, 0.0)), -14, "NOTHING. slam")
# ---------- scene 9: the line ----------
put(B[7], sw[7], -17, "WHIP 7", True)
put(T["treat"], stampH, -18, "TREAT YOUR slam"); put(T["first"], stampH, -18, "FIRST FRAME slam"); put(T["like"], stampH, -18, "LIKE A THUMBNAIL slam")
put(T["thumbnail"], pitch(magic[: int(1.0 * SR)], 1.0), -26, "thumbnail glow")
put(T["make"] - 0.05, sw[4] * 0.6, -29, "finger glides", True)
put(T["tap14"] - 0.7, riser(riserB, 0.66), -26, "riser into the tap")
put(T["tap14"], bang3, -12.5, "BANG 3: the tap settles")
put(T["tap14"] + 0.07, conf2, -21, "readable check")

# ---------- bed: one continuous stem, spliced on bar lines so it never stops ----------
bm = json.load(open(os.path.join(HERE, "music", "bed_1.beatmap.json"))); bar = bm["bar"]; fd = bm["first_downbeat"]
bed, sr = sf.read(os.path.join(HERE, "music", "bed_1.wav"), dtype="float32", always_2d=True)
if sr != SR: bed = resample_poly(bed, SR, sr, axis=0).astype(np.float32)
bed = np.repeat(bed.mean(1, keepdims=True), 2, 1) if bed.shape[1] == 1 else bed
def at(k): return int(round((fd + k * bar) * SR))
# bars 0..21 as is, then repeat bars 17..21 (same section) so the groove runs to the end of the film with no decay
splice_bar, back_bar = 21, 17; xf = int(0.04 * SR)
seg1 = bed[: at(splice_bar)]; seg2 = bed[at(back_bar): at(back_bar) + 6 * int(bar * SR)]
w = np.linspace(0, 1, xf)[:, None]
joined = np.concatenate([seg1[:-xf], seg1[-xf:] * (1 - w) + seg2[:xf] * w, seg2[xf:]])
bed = joined[:N] if len(joined) >= N else np.pad(joined, ((0, N - len(joined)), (0, 0)))
fo = int(0.75 * SR); bed[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5          # the only fade: the last 0.75 s
sf.write(os.path.join(HERE, "bed_cut.wav"), bed, SR, subtype="FLOAT")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
if sr != SR: v = resample_poly(v, SR, sr, axis=0).astype(np.float32)
voice = np.zeros((N, 2), np.float32); n = min(N, len(v)); voice[:n] = v[:n, [0, 0]] if v.shape[1] == 1 else v[:n, :2]   # level untouched
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav"))
sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT"); lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav")); os.remove(os.path.join(HERE, "_bed_raw.wav"))
bed_gain = (lv - 19.0) - lb; bed = bed * 10 ** (bed_gain / 20)
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice + bed[:N] + sfx[:N]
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
       f"master gain {gain:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)}\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
