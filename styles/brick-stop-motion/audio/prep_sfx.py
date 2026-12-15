"""Cut one-shots for the brick sound design out of RECORDED sound packs (nothing is synthesised).

usage:  python audio/prep_sfx.py        (needs the packs from sound/SOURCES.md under KIT_SFX_DIR; writes audio/sfx/*.wav)
- brick-click-1..6   the dry plastic snaps: short transients cut from the Owlish "clickety clips" recordings
- brick-rattle-1..8  single hits sliced from the Owlish pill-bottle recording (real plastic on plastic): the pile clatter
- hop-tap            a soft tap from the Owlish impacts
- whoosh-air         an air whoosh recording from Mixkit
- jingle-hit         a short instrument hit from the Kenney jingles (the reveal)
"""
import os
import sys

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "tools"))
import kitconfig  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sfx")
os.makedirs(OUT, exist_ok=True)


def find(name):
    for d, _, files in os.walk(kitconfig.SFX_DIR):
        if name in files:
            return os.path.join(d, name)
    raise SystemExit(f"missing {name}: get the packs listed in sound/SOURCES.md")


def load(name):
    x, sr = sf.read(find(name), always_2d=True)
    return x.mean(1).astype(np.float32), sr


def save(name, x, sr, ms=None, fade_ms=4, db=-3.0, start=0.0):
    i0 = int(start * sr)
    x = x[i0:i0 + int(ms * sr / 1000)] if ms else x[i0:]
    f = int(fade_ms * sr / 1000)
    x = x.copy(); x[-f:] *= np.linspace(1, 0, f)
    x *= 10 ** (db / 20) / (np.abs(x).max() + 1e-9)
    sf.write(os.path.join(OUT, name + ".wav"), x, sr, subtype="PCM_16")


# dry snaps: out of every recorded click keep the ones that are ONE sharp transient (peak in the first 16 ms, most of the
# energy in the first 25 ms) and bright (spectral centroid 1.5 to 7 kHz); spread the picks across that brightness range
picks = []
for d, _, fs in os.walk(kitconfig.SFX_DIR):
    if "clickety" not in d:
        continue
    for f in sorted(fs):
        if not (f.startswith("click") and f.endswith(".wav")):
            continue
        x, sr = load(f)
        if len(x) < int(0.03 * sr):
            continue
        a = np.abs(x); pk = int(np.argmax(a)); seg = x[max(0, pk - int(0.002 * sr)):pk + int(0.06 * sr)]
        S = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); cen = float((S * np.fft.rfftfreq(len(seg), 1 / sr)).sum() / (S.sum() + 1e-9))
        first25 = float((a[:pk + int(0.025 * sr)] ** 2).sum() / ((a ** 2).sum() + 1e-12))
        if pk < 0.016 * sr and 1500 < cen < 7000 and first25 > 0.78:
            picks.append((cen, f))
picks.sort()
step = max(1, len(picks) // 6)
for i, (cen, f) in enumerate(picks[::step][:6], 1):
    x, sr = load(f)
    on = int(np.argmax(np.abs(x) > 0.15 * np.abs(x).max()))
    save(f"brick-click-{i}", x, sr, ms=90, start=max(0, on / sr - 0.003))
print("clicks picked from", len(picks), "candidates")

# the pile: single hits of plastic on plastic, sliced from a long recorded rattle; keep clean ones that rise out of quiet
x, sr = load("pill-bottle.wav")
w = int(0.002 * sr)
e = np.array([np.abs(x[i:i + w]).max() for i in range(0, len(x) - w, w)])
th = max(0.1 * e.max(), np.percentile(e, 85))
cand, last = [], -99
for i in range(8, len(e) - 40):
    if e[i] > th and e[i] >= e[i - 2:i + 3].max() and i - last > 15 and e[i - 8:i].max() < 0.35 * e[i]:
        cand.append((float(e[i]), i * w / sr)); last = i
cand = sorted(sorted(cand, reverse=True)[:8], key=lambda c: c[1])
for i, (_, t) in enumerate(cand, 1):
    save(f"brick-rattle-{i}", x, sr, ms=120, start=max(0, t - 0.006), fade_ms=10)
print("rattle hits:", len(cand))

x, sr = load("tap.wav"); save("hop-tap", x, sr, ms=160, fade_ms=20)
x, sr = load("1492-air-woosh.wav"); save("whoosh-air", x, sr, fade_ms=120)
x, sr = load("jingles_HIT06.ogg"); save("jingle-hit", x, sr, ms=1400, fade_ms=250)
print("wrote", len(os.listdir(OUT)), "one-shots to", OUT)
