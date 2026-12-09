"""Mix a narrated (or music-only) film: voice untouched + ONE music bed at a constant level + effects on cues.

usage:  python mix.py --bed audio/music/bed.wav --out audio/mix.wav [--voice voice/voice.wav]
                      [--cues audio/cues.txt] [--seconds 54] [--under 19] [--sfx-db 0]
cues.txt:  one per line,  <time s>  <file name>  <gain dB>      (# starts a comment)
File names are looked up next to cues.txt, in ./sfx beside it, then anywhere under KIT_SFX_DIR.
No ducking, no cuts, no level rides on the voice. Master and mux afterwards with finish.py.
"""
import argparse
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitconfig  # noqa: E402

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument("--voice")
ap.add_argument("--bed", required=True)
ap.add_argument("--cues")
ap.add_argument("--out", required=True)
ap.add_argument("--seconds", type=float)
ap.add_argument("--under", type=float, default=19.0, help="how far the bed sits under the voice, LU")
ap.add_argument("--bed-lufs", type=float, default=-18.0, help="bed level when there is no voice")
ap.add_argument("--sfx-db", type=float, default=0.0)
a = ap.parse_args()


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def lufs(x):
    with tempfile.TemporaryDirectory() as tmp:
        p = os.path.join(tmp, "m.wav")
        sf.write(p, x, SR, subtype="FLOAT")
        s = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    return float(re.search(r"I:\s+(-?[\d.]+)", s[s.rfind("Summary:"):]).group(1))


def find(name):
    base = os.path.dirname(os.path.abspath(a.cues))
    for d in (base, os.path.join(base, "sfx")):
        if os.path.exists(os.path.join(d, name)):
            return os.path.join(d, name)
    for d, _, files in os.walk(kitconfig.SFX_DIR):
        if name in files:
            return os.path.join(d, name)
    raise SystemExit(f"sound effect not found: {name} (see sound/SOURCES.md)")


voice = load(a.voice) if a.voice else None
if a.seconds is None and voice is None:
    raise SystemExit("--seconds is required when there is no --voice")
dur = a.seconds or len(voice) / SR + 1.0
n = int(dur * SR)
mix = np.zeros((n, 2), np.float32)

bed = load(a.bed)
if len(bed) < n:
    raise SystemExit(f"bed is {len(bed) / SR:.1f} s, film is {dur:.1f} s: generate a longer bed")
bed = bed[:n]
if voice is not None:
    v = np.zeros((n, 2), np.float32)
    v[: min(n, len(voice))] = voice[:n]
    mix += v
    target = lufs(v) - a.under
else:
    target = a.bed_lufs
bed *= 10 ** ((target - lufs(bed)) / 20)
fi, fo = int(0.25 * SR), int(1.2 * SR)
bed[:fi] *= np.linspace(0, 1, fi)[:, None]
bed[-fo:] *= np.linspace(1, 0, fo)[:, None]
mix += bed

count = 0
if a.cues:
    for line in open(a.cues, encoding="utf-8"):
        parts = line.split("#")[0].split()
        if not parts:
            continue
        t, name, gain = float(parts[0]), parts[1], float(parts[2])
        x = load(find(name))
        i = int(t * SR)
        k = min(len(x), n - i)
        if k > 0:
            mix[i : i + k] += x[:k] * 10 ** ((gain + a.sfx_db) / 20)
            count += 1

os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
sf.write(a.out, mix, SR, subtype="FLOAT")
print(f"-> {a.out}: {dur:.2f} s, {count} effects, peak {20 * np.log10(np.abs(mix).max() + 1e-9):.1f} dBFS")
