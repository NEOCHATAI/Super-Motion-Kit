"""Final mix: the narrator as delivered (never re-levelled or automated), one steady music bed 19 dB under him
from frame 0 to the last frame, CC0 effects on the picture, then a single master gain and a peak limiter.

usage: python mix.py [music/bed.wav] [--start 0.0]
"""
import os, re, subprocess, sys
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SR = 48000
DUR = 53.8
BED_UNDER_DB = 19.0
TARGET_LUFS = -16.0
os.chdir(os.path.dirname(os.path.abspath(__file__)))
N = int(DUR * SR)
VOICE = "../voice/voice.wav"


def read(path):
    x, sr = sf.read(path, always_2d=True)
    if sr != SR:
        x = resample_poly(x, SR, sr, axis=0)
    return x


def stereo(x):
    return x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, axis=1)


def ff_stats(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    tail = r.stderr[r.stderr.rfind("Summary:"):]
    get = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", tail).group(1))
    return get("I"), get("Peak"), get("LRA")


def add(bus, x, at, gain_db=0.0, pan=0.0):
    i = int(round(at * SR))
    if i >= N:
        return
    x = stereo(x) * 10 ** (gain_db / 20)
    x = x * np.array([min(1.0, 1 - pan), min(1.0, 1 + pan)])
    n = min(len(x), N - i)
    bus[i:i + n] += x[:n]


# ---------------- voice: exactly as delivered ----------------
voice = np.zeros((N, 2))
add(voice, read(VOICE), 0.0)
# measured as it sits in the stereo mix (a mono file reads 3 LU lower than the same signal on two speakers)
sf.write("stem_voice.wav", voice, SR, subtype="PCM_16")
voice_lufs = ff_stats("stem_voice.wav")[0]

# ---------------- music: one bed, one level ----------------
args = [a for a in sys.argv[1:] if not a.startswith("--")]
bed_path = args[0] if args else "music/bed.wav"
start = float(sys.argv[sys.argv.index("--start") + 1]) if "--start" in sys.argv else 0.0
if "--start" in sys.argv:
    args = [a for a in args if a != sys.argv[sys.argv.index("--start") + 1]]
bed = stereo(read(bed_path))[int(start * SR):][:N]
assert len(bed) >= N, f"music too short: {len(bed) / SR:.1f}s after start offset"
bed = sosfilt(butter(2, 45, "highpass", fs=SR, output="sos"), bed, axis=0)
# a fixed (not ducking) dip where the narrator's consonants live
mid = sosfilt(butter(1, [900, 3800], "bandpass", fs=SR, output="sos"), bed, axis=0)
bed = bed - 0.35 * mid
# hold the bed steady: gentle slow gain riding on 2 s windows, so quiet intros or lifts in the generation even out
hop = int(0.25 * SR)
win = int(2.0 * SR)
pw = np.array([np.mean(bed[max(0, c - win // 2):c + win // 2] ** 2) for c in range(0, N + hop, hop)])
ref = np.median(pw)
g = np.clip(np.sqrt(ref / (pw + 1e-12)), 10 ** (-6 / 20), 10 ** (6 / 20))
g = 1 + (g - 1) * 0.75
bed = bed * np.interp(np.arange(N), np.arange(len(g)) * hop, g)[:, None]
sf.write("_bed_tmp.wav", bed, SR, subtype="FLOAT")
bed_lufs = ff_stats("_bed_tmp.wav")[0]
bed *= 10 ** ((voice_lufs - BED_UNDER_DB - bed_lufs) / 20)
fi, fo = int(0.04 * SR), int(0.4 * SR)
bed[:fi] *= np.linspace(0, 1, fi)[:, None]
bed[-fo:] *= np.linspace(1, 0, fo)[:, None]

# ---------------- effects, on the picture ----------------
C = []  # (time, name, gain dB, pan)
c = lambda t, name, g, pan=0.0: C.append((t, name, g, pan))
# 1 the rule
c(0.00, "shimmer", -17); c(0.34, "pop2", -23, -0.4); c(1.08, "tick_001", -19); c(3.28, "pop3", -14); c(3.31, "sparkle", -19)
# 2 down the invisible stairs
c(4.30, "whoosh_soft", -16)
for k in range(8):
    c(4.46 + 0.33 * k, "footstep_wood_001" if k % 2 else "footstep_wood_003", -19, -0.5 + k * 0.1); c(4.46 + 0.33 * k, "ping", -27, -0.5 + k * 0.1)
c(5.62, "ting", -18, 0.2)
# 3 BIG HIT 1
c(6.72, "whoosh_a", -15); c(6.92, "impactWood_heavy_000", -5); c(6.92, "impactGlass_light_001", -10); c(6.92, "boom", -9); c(7.07, "boing", -21); c(7.55, "slide_down", -23)
# 4 signs
c(8.02, "whoosh_a", -17); c(8.76, "impactWood_medium_000", -9, -0.3); c(8.98, "impactWood_medium_002", -10, -0.3)
c(9.38, "whoosh_b", -12); c(9.66, "impactPlank_medium_000", -7); c(9.66, "impactWood_heavy_002", -9); c(9.68, "impactSoft_heavy_000", -11)
# 5 people love the sign
c(10.60, "whoosh_soft", -18); c(11.10, "pop1", -19, -0.4); c(11.32, "pop2", -20, -0.2); c(11.54, "pop3", -20, 0.4); c(11.76, "shutter", -9, 0.1)
# 6 price drops
c(12.42, "whoosh_a", -19); c(12.72, "impactSoft_heavy_000", -8, 0.2); c(12.72, "impactPlank_medium_002", -13, 0.2); c(12.82, "slide_down", -20)
c(13.80, "impactSoft_heavy_000", -7, 0.2); c(13.80, "impactWood_medium_000", -11, 0.2); c(13.92, "slide_down", -19)
# 7 still invisible
c(15.18, "whoosh_b", -17); c(15.35, "wind", -17); c(15.50, "rustle", -21, -0.2); c(17.18, "lonely", -18)
# 8 up the roof, eyes
c(18.06, "whoosh_a", -16)
for i, t in enumerate([18.20, 18.48, 18.76, 19.04]):
    c(t, "scuff", -14, -0.3 + i * 0.2); c(t, "ping", -26)
c(19.02, "riser", -15); c(19.42, "speed", -13); c(19.48, "shing", -16, 0.5)
# 9 BIG HIT 2
c(20.71, "boom", -5); c(20.72, "impactPunch_heavy_000", -8); c(20.72, "crash", -15); c(20.74, "roar", -18)
c(21.40, "impactPunch_medium_001", -10); c(21.40, "boom", -12)
# 10 the pigeon (otherwise quiet)
c(22.92, "flaps", -9, 0.25); c(23.38, "feather", -20, 0.2)
# 11 the girl
c(23.76, "whoosh_soft", -15, -0.5); c(24.08, "bikebell", -15, -0.4); c(24.76, "brake", -22, -0.3); c(25.30, "tick_002", -21); c(26.27, "hmm", -11, -0.2)
# 12 something true
c(26.68, "whoosh_soft", -21); c(28.06, "chime2", -23); c(28.56, "sparkle", -17)
# 13 the sink cat
c(29.36, "whoosh_soft", -21); c(29.45, "purr", -17); c(29.90, "ping", -19, -0.2); c(30.44, "ting", -21, 0.2)
# 14 tells a friend, POP
c(31.22, "whoosh_a", -18); c(31.38, "psst", -19, -0.4); c(31.80, "psst", -21, 0.3)
c(32.28, "whoosh_b", -12); c(32.44, "pop0", -6); c(32.44, "impactWood_light_000", -9); c(32.46, "sparkle", -18); c(33.00, "impactPlank_medium_002", -18)
# 15 the barber
c(33.58, "whoosh_soft", -18); c(34.18, "knifeSlice", -18, 0.4); c(34.46, "knifeSlice", -17, 0.4); c(34.52, "boing", -15, 0.2)
# 16 everyone
c(34.98, "whoosh_a", -15, -0.4); c(35.13, "whoosh_a", -15); c(35.29, "whoosh_b", -14, 0.4)
for i, t in enumerate([35.46, 35.64, 35.82, 36.00, 36.18, 36.36]):
    c(t, f"pop{i}", -15, -0.5 if i % 2 else 0.5)
# 17 the line
c(36.68, "whoosh_soft", -17)
for i, t in enumerate([37.20, 37.72, 38.24, 38.76, 39.28]):
    c(t, "shutter", -17, [-0.4, 0.2, 0.5, -0.2, 0.3][i])
c(39.62, "mrrp", -14, 0.2)
# 18 brick by brick
c(40.34, "whoosh_a", -16)
for i in range(12):
    t = 40.46 + i * 0.118
    c(t, "impactWood_light_000" if i % 2 else "impactWood_light_002", -15, -0.6 + (i % 5) * 0.3); c(t + 0.02, f"pop{min(5, i // 2)}", -19)
c(41.88, "impactPlank_medium_000", -9); c(41.90, "impactWood_heavy_000", -12); c(42.04, "tada", -14); c(42.06, "sparkle", -17)
# 19 except the bathroom
c(42.58, "whoosh_soft", -19); c(43.04, "shimmer", -14); c(43.55, "drip", -16, 0.3); c(44.02, "tick_001", -17, -0.4); c(44.22, "tick_002", -17, 0.2); c(44.42, "tick_001", -18, 0.4)
# 20 BIG HIT 3
c(45.40, "whoosh_a", -10); c(45.56, "boom", -7); c(45.56, "impactSoft_heavy_000", -9); c(45.58, "splash", -15); c(45.70, "squeak", -11, 0.2); c(46.46, "splash", -16); c(46.72, "drip", -18)
# 21 passed on
c(46.92, "whoosh_soft", -19)
for i in range(5):
    c(46.98 + i * 0.46, f"chime{i}", -17, -0.6 + i * 0.3)
c(47.82, "tick_002", -21)
# 22 still invisible
c(50.18, "whoosh_soft", -21); c(50.42, "drip", -19, 0.1); c(50.80, "shimmer", -18); c(51.46, "drip", -21, 0.1); c(52.04, "sparkle", -18); c(52.72, "mrrp", -19)

def effect(name):
    """a synthesised effect from sfx/n, else the recorded one from KIT_SFX_DIR, peak at -3 dBFS"""
    p = f"sfx/n/{name}.wav"
    if os.path.exists(p):
        return read(p)
    for d, _, files in os.walk(kitconfig.SFX_DIR):
        if name + ".ogg" in files:
            x = read(os.path.join(d, name + ".ogg"))
            return x / (np.abs(x).max() + 1e-9) * 10 ** (-3 / 20)
    raise SystemExit(f"effect {name} not found: run make_sfx.py and see sound/SOURCES.md")


sfx = np.zeros((N, 2))
cache = {}
for t, name, gain, pan in C:
    if name not in cache:
        cache[name] = effect(name)
    add(sfx, cache[name], t, gain, pan)

# the shout echo: only the tail syllable of "countertops", thinned out and thrown after the real one
v = read(VOICE)[:, :1]
slice_ = v[int(21.74 * SR):int(22.14 * SR)].copy()
slice_ = sosfilt(butter(2, [500, 3200], "bandpass", fs=SR, output="sos"), slice_, axis=0)
slice_[:480] *= np.linspace(0, 1, 480)[:, None]
slice_[-2400:] *= np.linspace(1, 0, 2400)[:, None]
for k, (at, gain, pan) in enumerate([(22.16, -15, -0.5), (22.40, -21, 0.5), (22.64, -27, -0.3)]):
    add(sfx, slice_, at, gain, pan)

# ---------------- master ----------------
pre = voice + bed + sfx
sf.write("_pre.wav", pre, SR, subtype="FLOAT")
sf.write("stem_music.wav", bed, SR, subtype="PCM_16")
sf.write("stem_sfx.wav", sfx, SR, subtype="PCM_16")
gain = TARGET_LUFS - ff_stats("_pre.wav")[0]
for attempt in range(4):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "_pre.wav", "-af",
                    f"volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.84:level=false:attack=4:release=80,aresample={SR}",
                    "-c:a", "pcm_s16le", "mix.wav"], check=True)
    I, tp, lra = ff_stats("mix.wav")
    if abs(I - TARGET_LUFS) < 0.2:
        break
    gain += TARGET_LUFS - I
os.remove("_bed_tmp.wav")
os.remove("_pre.wav")
print(f"voice {voice_lufs:.1f} LUFS | bed set {BED_UNDER_DB} dB under | {len(C)} cues | master gain {gain:+.2f} dB")
print(f"mix.wav: {I:.1f} LUFS integrated, true peak {tp:.1f} dBTP, LRA {lra:.1f}")
