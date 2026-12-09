# Mix: voice (untouched, 1.1x take) + continuous bed + CC0 / self-made effects -> audio/mix.wav; then tools/finish.py.
import subprocess, json, os, sys, numpy as np, soundfile as sf
_k = os.path.dirname(os.path.abspath(__file__))
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k: _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
import kitconfig
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000; D = 55.6; BED_START = float(os.environ.get('BED_START', '4.0')); N = int(D * SR)
PK = kitconfig.SFX_DIR.replace("\\", "/")
KI = PK + "/kenney-interface-sounds/Audio/"; KM = PK + "/kenney-impact-sounds/Audio/"; KJ = PK + "/kenney-music-jingles/Audio/"
KD = PK + "/kenney-digital-audio/Audio/"; KU = PK + "/kenney-ui-audio/Audio/"
rng = np.random.default_rng(3)

def load(p):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2).copy()
def db(x): return 10 ** (x / 20)
def peak_norm(x, pk_db): m = np.abs(x).max() or 1; return x / m * db(pk_db)
def pitch(x, semi):  # resample-pitch (changes length; fine for short SFX)
    r = 2 ** (semi / 12); idx = np.arange(0, len(x) - 1, r)
    return np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)

sfx = np.zeros((N, 2), np.float32)
def put(x, t, g_db=0.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: sfx[i:j] += x[:j - i] * db(g_db)

# self-made sounds (ours, CC0-equivalent)
def noise_sweep(dur, f0, f1, shape="swell", pan=0.0):
    n = int(dur * SR); w = rng.standard_normal(n).astype(np.float32)
    # one-pole-ish moving bandpass via FFT per chunk is overkill: use cumulative filter with varying cutoff
    out = np.zeros(n, np.float32); lp = 0.0; lp2 = 0.0
    fc = np.geomspace(f0, f1, n)
    a = 1 - np.exp(-2 * np.pi * fc / SR)
    for k in range(n):
        lp += a[k] * (w[k] - lp); lp2 += a[k] * 0.5 * (lp - lp2)
        out[k] = lp - lp2 * 0.7
    tt = np.linspace(0, 1, n)
    env = {"swell": np.sin(np.pi * tt) ** 1.5, "in": tt ** 2 * (1 - np.exp(-(1 - tt) * 40)), "out": np.exp(-tt * 5) * (1 - np.exp(-tt * 80))}[shape]
    out *= env
    st = np.stack([out * (1 - pan) , out * (1 + pan)], 1)
    return peak_norm(st, 0)
def boom(dur=1.2, f0=90, f1=38):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = np.geomspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-tt * 3.2) * (1 - np.exp(-tt * 300))
    return peak_norm(np.stack([x, x], 1).astype(np.float32), 0)

S = {k: peak_norm(load(v), 0) for k, v in {
    "pop1": KI + "drop_001.ogg", "pop2": KI + "drop_002.ogg", "pop3": KI + "drop_003.ogg", "pluck": KI + "pluck_001.ogg",
    "hmm": KI + "question_001.ogg", "hmm2": KI + "question_002.ogg", "tick": KI + "tick_001.ogg", "tick2": KI + "tick_002.ogg",
    "click": KU + "click3.ogg", "snap": KU + "switch3.ogg", "thud": KM + "impactGeneric_light_002.ogg",
    "plank": KM + "impactPlank_medium_001.ogg", "stamp": KM + "impactGeneric_light_000.ogg", "boing": KD + "phaseJump1.ogg",
    "sting": KJ + "Hit jingles/jingles_HIT03.ogg", "metal": KM + "impactMetal_light_001.ogg", "glass": KI + "glass_002.ogg",
    "open": KI + "maximize_004.ogg"}.items()}

W = lambda d, a, b, sh="swell", p=0: noise_sweep(d, a, b, sh, p)
cues = []
def C(t, name, g): cues.append((t, name, g))

# --- hook ---
C(2.04, "pluck", -10); C(2.06, "pop2", -14)
C(4.16, "pop1", -9)
# --- math ---
C(5.14, "hmm", -11)
put(W(1.05, 300, 6000, "in"), 5.4, -13); C(6.42, "thud", -12)
C(6.2, "pop3", -13)
for k in range(24):  # pebbles landing (soft pitter-patter)
    t = 6.35 + (k / 24) ** 0.8 * 1.65 + rng.uniform(-.02, .02); put(pitch(S["click"], rng.uniform(-2, 7)), t, -24)
for k in range(13): put(pitch(S["tick"], k * 0.6), 7.1 + k * 0.074, -19)   # counter
C(8.06, "pop2", -11)
C(9.0, "tick2", -16)
put(W(1.2, 5000, 400, "swell"), 10.3, -14)  # pull back
for k in range(8): put(pitch(S["snap"], k * 1.2), 10.35 + k * 0.14, -17)  # copy waves
C(10.4, "thud", -12)
C(11.6, "pop1", -9); C(11.62, "thud", -15)
# --- neighbour / empty ---
put(W(0.8, 400, 5000, "in"), 12.45, -15); C(13.2, "pop3", -15)
put(W(1.1, 4000, 300, "swell"), 13.75, -14)
C(15.16, "plank", -9); put(W(1.4, 2500, 600, "out"), 15.16, -17)
put(W(0.95, 300, 2500, "swell", .3), 15.6, -15); C(16.62, "pop2", -12)
put(W(1.15, 250, 3000, "swell", -.3), 17.3, -14); C(18.62, "pop1", -12)
for t in (18.47, 18.92, 19.38): put(pitch(S["boing"], -3), t, -17)
# --- Paris -> California ---
put(W(1.0, 300, 4500, "swell"), 19.4, -14)
C(20.32, "pop3", -12); C(21.1, "pop2", -15)
for k in range(11): put(pitch(S["tick"], k * 0.7), 21.14 + k * 0.072, -20)
put(W(1.1, 200, 1800, "swell"), 23.3, -15)
for k in range(9): put(pitch(S["tick2"], k * 1.4), 23.3 + 1.05 * (1 - (1 - k / 9) ** 1.6), -17)  # tick ladder
C(24.4, "pop1", -8); C(24.42, "thud", -14)
# --- Manila -> Washington ---
C(25.94, "pop3", -12); C(28.78, "pop2", -15)
for k in range(10): put(pitch(S["tick"], 3 + k * 0.7), 28.82 + k * 0.07, -20)
put(W(0.9, 200, 1800, "swell"), 30.2, -15)
for k in range(9): put(pitch(S["tick2"], 4 + k * 1.4), 30.2 + 0.88 * (1 - (1 - k / 9) ** 1.6), -17)
C(31.1, "pop1", -8); C(31.12, "thud", -14)
# --- Kowloon tower ---
put(W(0.6, 400, 5000, "in"), 31.9, -14)
put(W(3.2, 150, 3500, "in"), 32.3, -17)   # rising roll up the tower
C(33.76, "pop3", -12)
C(35.52, "metal", -8); put(boom(1.0, 110, 45), 35.52, -12)   # bang 1
put(W(0.45, 5000, 300, "swell"), 37.42, -13)  # whip down
put(W(0.9, 200, 2000, "swell"), 38.0, -15)
for k in range(10): put(pitch(S["tick2"], 6 + k * 1.3), 38.0 + 0.88 * (1 - (1 - k / 10) ** 1.6), -17)
C(38.9, "pop1", -9)
put(W(1.2, 3000, 200, "swell"), 39.2, -15)   # pull out
C(40.5, "sting", -6); put(boom(1.4, 80, 32), 40.5, -9)          # bang 2: DELAWARE shock
# --- land grid ---
for k in range(12): put(pitch(S["click"], k * 0.8), 41.15 + k * 0.045, -20)
C(41.3, "pop3", -14)
C(41.6, "open", -18)
C(43.1, "pop1", -10)
# farm tile flips: replicate the renderer's seeded R(21) to put a stamp on each flip
def Rgen(seed):
    s = seed & 0xffffffff
    while True:
        s = (s * 1664525 + 1013904223) & 0xffffffff; yield s / 4294967296
g = Rgen(21); kt = [next(g) for _ in range(100)]
thr = sorted(kt[1:])[36]
flips = sorted(46.3 + kt[k] / thr * 1.4 for k in range(1, 100) if kt[k] <= thr)
for i, t in enumerate(flips):
    if i % 2 == 0: put(pitch(S["stamp"], rng.uniform(-3, 3)), t + 0.05, -19)
C(46.32, "pop2", -12); C(47.3, "plank", -12)
# --- ending ---
put(W(0.9, 2500, 300, "swell"), 48.45, -15)
for k in range(16): put(pitch(S["click"], rng.uniform(0, 8)), 48.65 + k * 0.09, -25)
put(W(1.6, 120, 900, "swell"), 50.0, -19)   # night swell
C(50.76, "thud", -13); C(52.04, "thud", -14)
C(53.22, "hmm2", -15)
for t, n, gdb in cues: put(S[n], t, gdb)

# voice: untouched take, placed at 0
voice = load(os.path.join(ROOT, "voice/voice.wav"))
vo = np.zeros((N, 2), np.float32); vo[:min(N, len(voice))] = voice[:N]

# music: bed_1 from 4.0 s, one fixed gain + a static lift on its softer intro so the level is even; short fades only at the very ends
bed = load(os.path.join(ROOT, "audio/music/bed.wav"))[int(BED_START * SR):][:N]
mu = np.zeros((N, 2), np.float32); mu[:len(bed)] = bed
lift = np.interp(np.arange(N) / SR, [0, 5.5, 8.0, D], [db(3.0), db(3.0), 1, 1]).astype(np.float32)
mu *= lift[:, None]
fade = np.clip(np.minimum(np.arange(N) / (0.25 * SR), (N - np.arange(N)) / (1.2 * SR)), 0, 1).astype(np.float32)
mu *= fade[:, None]
def lufs(x, path):
    sf.write(path, x, SR, subtype="FLOAT")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(r.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
tmp = os.path.join(ROOT, "audio/_tmp.wav")
v_l = lufs(vo, tmp); m_l = lufs(mu, tmp)
mu *= db((v_l - 19.0) - m_l)          # music ~19 dB under the voice, constant
os.makedirs(os.path.join(ROOT, "audio/stems"), exist_ok=True)
for nm, x in (("voice", vo), ("music", mu), ("sfx", sfx)): sf.write(os.path.join(ROOT, f"audio/stems/{nm}.wav"), x, SR, subtype="FLOAT")
mix = vo + mu + sfx
# a little more air for the effects in the tower and shock section (the voice is never touched)
t = np.arange(N) / SR
sx = db(np.interp(t, [0, 31.5, 32.3, 41.0, 41.4, D], [-1, -1, 2, 2, -2.5, -2.5])).astype(np.float32)[:, None]
sf.write(os.path.join(ROOT, "audio/mix.wav"), vo + mu + sfx * sx, SR, subtype="FLOAT")
os.remove(tmp)
print("voice LUFS", v_l, "music LUFS before", m_l, "cues", len(cues), "farm stamps", len(flips))
