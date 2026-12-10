"""Cartoon 3D world mix: the voice exactly as delivered + one continuous ACE-Step bed at a static gain 19 dB under it
+ recorded foley (Kenney CC0, Owlish CC0, Mixkit), then master to -16 LUFS with a 4x-oversampled limiter
(true peak <= -1 dBTP).
usage: python mix.py [bed.wav]   -> mix.wav, master.wav, stems, levels.txt, sfx_cues.txt  (all next to this file)
Inputs: voice/voice.wav (from tools/prep_voice.py) and audio/music/bed.wav (ace-music), or the bed given as argument.
The cue times below are the CUE table of src/videos/openhouse/Film.tsx (word times of the example script).
Change both together: sound and picture must share one clock. Sound packs: see sound/SOURCES.md (folders used below).
"""
import os, re, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SR = 48000; DUR = 53.6; N = int(round(DUR * SR))
P = kitconfig.SFX_DIR.replace("\\", "/")
OW, MK, KI = P + "/oga-owlish-sound-effects/", P + "/mixkit/", P + "/kenney-impact-sounds/Audio/"
rng = np.random.default_rng(15)

def ff(args): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *args], capture_output=True, text=True)
def measure(path):
    s = ff(["-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; s = s[s.rfind("Summary:"):]
    g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", s).group(1))
    return g("I"), g("LRA"), g("Peak")

def load(path, start=0.0, dur=None, trim=True):
    tmp = os.path.join(HERE, "_dec.wav")
    a = ["-ss", str(start)] if start else []
    if dur: a += ["-t", str(dur)]
    ff([*a, "-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_f32le", tmp])
    x, _ = sf.read(tmp, dtype="float32"); os.remove(tmp)
    if trim:
        nz = np.where(np.abs(x) > 0.02 * (np.abs(x).max() + 1e-9))[0]
        x = x[nz[0]:] if len(nz) else x
    return x / (np.abs(x).max() + 1e-9)

def norm(x): return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
def lp(x, f): return sosfilt(butter(2, f, "lowpass", fs=SR, output="sos"), x).astype(np.float32)
def hp(x, f): return sosfilt(butter(2, f, "highpass", fs=SR, output="sos"), x).astype(np.float32)
def pitch(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), x).astype(np.float32)
def fade(x, a=0.004, b=0.01):
    y = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: y[:na] *= np.linspace(0, 1, na, dtype=np.float32)
    if nb: y[-nb:] *= np.linspace(1, 0, nb, dtype=np.float32)
    return y
def cut(x, d, rel=0.03): return fade(x[:int(d * SR)], 0.003, rel)
def lay(*parts):
    n = max(int(o * SR) + len(x) for x, g, o in parts); out = np.zeros(n, np.float32)
    for x, g, o in parts: s = int(o * SR); out[s:s + len(x)] += x * g
    return norm(out)
def swell(x, d_in, d_out=0.05):
    n = len(x); e = np.ones(n, np.float32); a = int(d_in * SR)
    e[:a] = np.linspace(0, 1, a) ** 2.2
    b = int(d_out * SR); e[-b:] *= np.linspace(1, 0, b); return (x * e).astype(np.float32)

# ---------- samples (all real recordings: Kenney CC0, OpenGameArt Owlstorm CC0, Mixkit free licence) ----------
clam = [load(OW + f"Impacts/clamour{i}.wav") for i in range(1, 12)]
clap = load(OW + "Human/solo-clap.wav"); laugh = load(OW + "Human/laugh1.wav"); whistle = load(OW + "Human/wolf-whistle.wav")
gasp = load(OW + "Human/gasp1.wav", dur=1.6); sip = load(OW + "Human/drink-sip-and-swallow.wav"); breath = load(OW + "Human/breath-male.wav", 2.0, 1.4)
crickets = load(OW + "Ambience/night-crickets-ambience-on-rural-property.wav", 10, 8, trim=False); clock = load(OW + "Ambience/loopable-ticking-clock.wav", trim=False)
djembe = [load(OW + f"Impacts/djembe{i}.wav") for i in (1, 2, 3)]
epic = load(MK + "impact/2600-epic-movie-impact.wav"); heart = load(MK + "impact/1687-deep-heartbeat-impact.wav", dur=1.6)
logo = load(MK + "impact/833-movie-logo-intro-impact.wav"); zoom = load(MK + "impact/2150-quick-zoom-impact.wav")
riser = load(MK + "riser/790-cinematic-trailer-riser.wav", trim=False); drama = load(MK + "riser/645-cinematic-drama-riser.wav", 0, 4.0, trim=False)
horn = load(MK + "transition/1168-warfare-horn.wav", 0.2, 1.0)
whoosh, air, sparkle = load(MK + "whoosh/1486-fast-whoosh-transition.wav", 0, 1.6, trim=False), load(MK + "whoosh/1489-air-woosh.wav"), load(MK + "whoosh/1485-magic-sparkle-whoosh.wav")
popc, popl, bubble = load(MK + "pop/2365-silly-pop-cluster.wav"), load(MK + "pop/2358-long-pop.wav"), load(MK + "bubble/3018-cartoon-bubble-pop.wav")
bells, chimes, ding = load(MK + "magic/2343-bell-of-promise.wav", dur=3.0), load(MK + "notification/914-happy-bells-notification.wav"), load(MK + "notification/900-bell-notification.wav")
bell_k = load(KI + "impactBell_heavy_001.ogg")
steps = [load(KI + f"footstep_concrete_00{i}.ogg") for i in range(5)]
grass = [load(KI + f"footstep_grass_00{i}.ogg") for i in range(3)]
glass = load(KI + "impactGlass_light_000.ogg")
wood = load(KI + "impactWood_heavy_000.ogg"); plank = load(KI + "impactPlank_medium_000.ogg"); soft = load(KI + "impactSoft_heavy_000.ogg")
coins = load(P + "/kenney-rpg-audio/Audio/handleCoins2.ogg"); cloth = load(P + "/kenney-rpg-audio/Audio/cloth2.ogg")
tick = load(P + "/kenney-interface-sounds/Audio/tick_001.ogg"); tick2 = load(P + "/kenney-interface-sounds/Audio/tick_002.ogg"); pluck = load(P + "/kenney-interface-sounds/Audio/pluck_002.ogg")

fx = np.zeros(N, np.float32); log = []
def put(t, x, db, name, rev=False):
    s = int(round(t * SR))
    if s >= N or s + len(x) < 0: return
    if rev: x = x[::-1].copy()
    x = x[:N - s]; fx[s:s + len(x)] += x * (10 ** (db / 20)); log.append((round(t, 2), name, db))

def crowd(t0, t1, db, rate=14, kind="cheer", gate_end=0.04):
    """a crowd from real recordings: clamour bursts + claps + laughs at random times and pitches, summed, band-limited"""
    n = int((t1 - t0) * SR); buf = np.zeros(n + SR, np.float32)
    for _ in range(int(rate * (t1 - t0))):
        o = int(rng.random() * n); r = rng.random()
        if r < 0.62: x = clam[rng.integers(len(clam))]; g = 0.5 + 0.5 * rng.random(); x = pitch(x, 0.85 + 0.3 * rng.random())
        elif r < 0.86: x = clap[int(rng.random() * 0.8 * len(clap)):][:int(0.5 * SR)]; g = 0.35 + 0.4 * rng.random(); x = pitch(x, 0.9 + 0.2 * rng.random())
        elif kind == "cheer": x = pitch(laugh, 0.75 + 0.5 * rng.random()); g = 0.3 + 0.3 * rng.random()
        else: x = pitch(clam[rng.integers(len(clam))], 0.7); g = 0.4
        buf[o:o + len(x)] += x[:len(buf) - o] * g
    buf = lp(hp(buf[:n], 140), 7000)
    e = np.ones(n, np.float32); a = int(0.35 * SR); e[:a] = np.linspace(0, 1, a); b = int(gate_end * SR); e[-b:] = np.linspace(1, 0, b)
    put(t0, norm(buf * e), db, f"crowd {t0:.1f}-{t1:.1f}")

def steps_at(times, pool, db, name):
    for i, t in enumerate(times): put(t, pitch(pool[i % len(pool)], 0.9 + 0.12 * rng.random()), db, name)

# ================= cues =================
# hook: crowd murmur + a stream of tiny pops, one per heart
crowd(0.0, 5.7, -27, 7)
for k in range(14): put(0.5 + k * 0.38 + 0.1 * rng.random(), pitch(bubble, 0.9 + 0.5 * rng.random()), -27, "heart pop")
put(5.74, lay((popc, 1, 0), (sparkle, 0.7, 0.0)), -14, "million: pop cluster + sparkle")
# rewind: reversed whoosh + the crowd running backwards
put(6.60, cut(whoosh, 1.1), -15, "rewind whoosh", rev=True)
put(6.64, cut(popc, 1.0), -22, "rewind pops", rev=True)
put(7.2, lay((tick, 1, 0), (wood, 0.5, 0)), -16, "rewind lands")
# one like, one man, one coffee
put(7.84, bubble, -14, "the one like")
steps_at([8.42, 8.66, 8.88, 9.06], steps, -17, "man steps")
put(9.18, cloth, -26, "settles")
put(9.74, cut(sip, 1.2), -15, "sip")
put(10.52, cut(clock, 1.6), -23, "he's early: clock")
put(10.9, cut(breath, 0.5), -28, "sigh")
# a hundred
put(11.56, popc, -14, "a hundred")
for k in range(10): put(11.62 + k * 0.075, pitch(tick2, 0.9 + 0.05 * k), -26, "counter")
crowd(11.9, 17.0, -25, 9)
put(12.72, lay((popl, 1, 0), (sparkle, 0.5, 0)), -14, "party pop")
for k in range(4): put(12.74 + 0.11 * k, pitch(popl, 0.9 + 0.1 * k), -22, "confetti")
put(14.7, bells, -22, "wedding bells")
put(15.72, lay((pluck, 1, 0), (soft, 0.4, 0)), -16, "no gift: doink")
put(15.9, cut(crickets, 1.2), -24, "no gift: crickets")
# ten thousand
put(17.02, cut(air, 1.0), -17, "ten thousand whoosh")
for k in range(12): put(17.1 + k * 0.07, pitch(tick, 0.9 + 0.04 * k), -26, "counter")
for i, t in enumerate((18.26, 18.52, 18.78, 19.04)): put(t, pitch(djembe[i % 3], 0.9 + 0.05 * i), -13, "concert drums")
put(18.3, lay((zoom, 1, 0), (popc, 0.5, 0.0)), -15, "stage rises")
crowd(18.3, 23.7, -20, 17)
put(18.7, whistle, -22, "whistle")
for k, t in enumerate((20.3, 21.3)): put(t, pitch(whistle, 1.0 + 0.15 * k), -26, "whistle")
put(22.2, lay((coins, 1, 0), (cloth, 0.4, 0.1)), -17, "t-shirt cart: coins")
# a hundred thousand: roar grows
put(23.76, cut(air, 0.9), -17, "hundred thousand whoosh")
for k in range(12): put(23.86 + k * 0.07, pitch(tick, 0.95 + 0.04 * k), -26, "counter")
crowd(23.8, 28.25, -17, 26, gate_end=0.03)
put(25.14, cut(heart, 1.2), -22, "stadium: low swell")
put(27.0, swell(cut(riser, 1.25, 0.001), 1.2, 0.02), -17, "RISER to the hold")
put(27.98, lay((plank, 1, 0), (soft, 0.8, 0.02), (cloth, 0.4, 0.0)), -12, "mailbox stomp")
# HOLD 28.25-28.94: only the bed
put(28.94, lay((epic, 1, 0), (heart, 0.5, 0.03), (zoom, 0.4, 0)), -8.5, "BANG 1: a million")
crowd(29.0, 34.9, -19, 22)
put(29.1, swell(cut(popc, 0.5), 0.01), -18, "million sparkle")
# nine stadiums, pull up
put(29.95, cut(air, 2.2, 0.2), -18, "pull up")
put(30.7, cut(drama, 1.5, 0.3), -26, "stadium lift")
# jam: cars appear, honks
put(32.3, cut(whoosh, 1.0), -17, "jam whoosh")
for t, p in ((32.9, 1.7), (33.3, 2.0), (33.8, 1.8), (34.15, 2.2)): put(t, fade(pitch(horn, p)[:int(0.35 * SR)], 0.01, 0.08), -25, "car horn")
# luckily
put(34.92, lay((chimes, 1, 0), (popc, 0.5, 0)), -15, "luckily")
put(35.2, popl, -17, "confetti"); put(35.9, popl, -17, "confetti")
# unluckily: the room goes quiet
put(37.08, cut(gasp, 1.1), -15, "crowd gasp")
put(37.4, cut(crickets, 2.8, 0.3), -26, "awkward crickets")
put(38.26, lay((logo, 1, 0), (soft, 0.7, 0.0), (zoom, 0.5, 0)), -9.5, "BANG 2: one")
put(39.26, lay((sparkle, 1, 0), (ding, 0.7, 0.02)), -19, "key sparkle")
# lesson
put(41.9, popl, -16, "thumb")
put(43.28, lay((air, 0.8, 0), (bells, 0.7, 0.05)), -18, "afternoon: sun")
put(45.22, lay((ding, 1, 0), (chimes, 0.4, 0)), -16, "reason: bulb")
# the buyer
put(47.36, cut(clock, 3.2, 0.2), -23, "tick tock")
put(48.4, cut(air, 0.8), -22, "push in")
put(49.45, cut(air, 1.4, 0.15), -20, "way back: crane")
put(50.72, glass, -17, "cold: ice clink")
put(51.7, cut(breath, 1.0, 0.3), -22, "waiting: sigh")
put(52.2, cut(bell_k, 1.7, 0.4), -15, "BANG 3 (soft): still waiting")

# ---------- stems ----------
v, sr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float32", always_2d=True)
if sr != SR: v = resample_poly(v, SR, sr, axis=0).astype(np.float32)
voice = np.zeros((N, 2), np.float32); voice[:len(v)] = (v[:, [0, 0]] if v.shape[1] == 1 else v[:, :2])[:N]
bed_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "music", "bed.wav")
bed, sr = sf.read(bed_path, dtype="float32", always_2d=True)
if sr != SR: bed = resample_poly(bed, SR, sr, axis=0).astype(np.float32)
bed = np.pad(bed, ((0, max(0, N - len(bed))), (0, 0)))[:N]
sf.write(os.path.join(HERE, "stem_voice.wav"), voice, SR, subtype="FLOAT")
sf.write(os.path.join(HERE, "_bed_raw.wav"), bed, SR, subtype="FLOAT")
lv, _, _ = measure(os.path.join(HERE, "stem_voice.wav")); lb, _, _ = measure(os.path.join(HERE, "_bed_raw.wav"))
bed_gain = (lv - 19.0) - lb; bed = bed * 10 ** (bed_gain / 20); os.remove(os.path.join(HERE, "_bed_raw.wav"))
sfx = np.stack([fx, fx], 1)
sf.write(os.path.join(HERE, "stem_bed.wav"), bed, SR, subtype="FLOAT"); sf.write(os.path.join(HERE, "stem_fx.wav"), sfx, SR, subtype="FLOAT")
mix = voice + bed + sfx
sf.write(os.path.join(HERE, "mix.wav"), mix, SR, subtype="FLOAT")

# ---------- master ----------
mix_p, out = os.path.join(HERE, "mix.wav"), os.path.join(HERE, "master.wav")
I0, _, _ = measure(mix_p); gain = -16.0 - I0
for it in range(6):
    ff(["-i", mix_p, "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.80:attack=2:release=60:level=false,aresample=48000", "-c:a", "pcm_s24le", out])
    Im, LRA, TP = measure(out); print(f"pass {it}: gain {gain:+.2f} dB -> I {Im} LUFS, TP {TP} dBTP")
    if abs(Im + 16) <= 0.1 and TP <= -1.0: break
    gain += -16.0 - Im
txt = (f"voice stem {lv} LUFS (as delivered, never ridden)\nbed static gain {bed_gain:+.2f} dB -> {lv - 19.0:.1f} LUFS (19 dB under the voice)\n"
       f"master gain {gain:+.2f} dB\nmaster I {Im} LUFS, LRA {LRA} LU, TP {TP} dBTP\nduration {sf.info(out).duration:.2f} s\nsfx events {len(log)}\n")
open(os.path.join(HERE, "levels.txt"), "w").write(txt); print(txt)
open(os.path.join(HERE, "sfx_cues.txt"), "w").write("\n".join(f"{t:6.2f}  {db:6.1f} dB  {n}" for t, n, db in sorted(log)) + "\n")
