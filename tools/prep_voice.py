"""Raw narration take -> the film's voice track: speed 1.1x (pitch kept), then level every phrase.

usage:  python prep_voice.py raw.mp3 voice/voice.wav [--speed 1.1]
"""
import argparse
import os
import subprocess
import sys
import tempfile

import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from level_voice import level, report  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("raw")
ap.add_argument("out")
ap.add_argument("--speed", type=float, default=1.1)
a = ap.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    fast = os.path.join(tmp, "fast.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.raw, "-af", f"atempo={a.speed},aresample=48000",
                    "-ac", "1", "-c:a", "pcm_f32le", fast], check=True)
    x, sr = sf.read(fast, dtype="float32")
report(x, sr, "before")
y = level(x, sr)
report(y, sr, "after ")
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
sf.write(a.out, y, sr, subtype="FLOAT")
print(f"-> {a.out}  {len(y) / sr:.2f} s")
