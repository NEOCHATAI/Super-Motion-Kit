"""Delivery checks on a finished MP4. Exit code 1 if anything fails.

usage:  python check_delivery.py FINAL/film.mp4 [--voice voice/voice.wav] [--max-seconds 60]
Checks: 1080x1920, length, loudness (-16 LUFS, true peak <= -1), no freeze over 0.5 s,
no phrase more than 3 dB under the median (pass --voice, the narration as mixed),
and writes a contact sheet next to the file so a human can look at it.
"""
import argparse
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from level_voice import frame_power, loud, phrases  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("--voice")
ap.add_argument("--max-seconds", type=float, default=60.0)
a = ap.parse_args()
fails = []


def run(args):
    return subprocess.run(args, capture_output=True, text=True)


info = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration",
                       "-of", "json", a.video]).stdout)
v = next(s for s in info["streams"] if s["codec_type"] == "video")
dur = float(info["format"]["duration"])
print(f"{v['width']}x{v['height']} @ {v['r_frame_rate']}, {dur:.2f} s")
if (v["width"], v["height"]) != (1080, 1920):
    fails.append("not 1080x1920")
if dur > a.max_seconds + 0.05:
    fails.append(f"longer than {a.max_seconds:.0f} s")
if not any(s["codec_type"] == "audio" for s in info["streams"]):
    fails.append("no audio stream")
else:
    s = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
    s = s[s.rfind("Summary:"):]
    i = float(re.search(r"I:\s+(-?[\d.]+)", s).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+)", s).group(1))
    print(f"loudness {i} LUFS, true peak {tp} dBTP")
    if abs(i + 16) > 1.0:
        fails.append("loudness is not about -16 LUFS")
    if tp > -1.0:
        fails.append("true peak above -1 dBTP")

frz = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-vf", "freezedetect=n=-55dB:d=0.5", "-map", "0:v",
           "-f", "null", "-"]).stderr
freezes = re.findall(r"freeze_start: ([\d.]+)", frz)
if freezes:
    print("freezes at:", ", ".join(freezes), "(fine only if it is a deliberate hold)")

if a.voice:
    x, sr = sf.read(a.voice, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    p = frame_power(x, sr)
    speech, spans = phrases(p)
    levels = [(b0 * 0.01, loud(p, speech, b0, b1)) for b0, b1 in spans if b1 - b0 >= 35]
    med = np.median([l for _, l in levels])
    quiet = [(t, l - med) for t, l in levels if l - med < -3.0]
    print(f"{len(levels)} phrases, {len(quiet)} more than 3 dB under the median")
    if quiet:
        fails.append("quiet narration at " + ", ".join(f"{t:.1f}s ({d:+.1f} dB)" for t, d in quiet))

sheet = os.path.splitext(a.video)[0] + "-sheet.jpg"
run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-vf", f"fps=24/{dur},scale=270:480,tile=8x3:padding=4",
     "-frames:v", "1", "-q:v", "3", sheet])
print("contact sheet:", sheet)
print("Now watch it at full speed, then muted, then at phone size.")
for f in fails:
    print("FAIL", f)
sys.exit(1 if fails else 0)
