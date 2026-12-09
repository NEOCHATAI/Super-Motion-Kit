"""Copy a finished film into FINAL VIDEOS/TOFU|MOFU|BOFU with a readable name.

usage:  python deliver.py FINAL/film.mp4 TOFU "What if houses told the truth" [--caption FINAL/caption.txt]
The destination root is KIT_FINAL_DIR (default: <kit>/FINAL VIDEOS).
"""
import argparse
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitconfig  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("stage", choices=["TOFU", "MOFU", "BOFU"])
ap.add_argument("name")
ap.add_argument("--caption")
a = ap.parse_args()

dest = os.path.join(kitconfig.path("KIT_FINAL_DIR", "FINAL VIDEOS"), a.stage)
os.makedirs(dest, exist_ok=True)
shutil.copy2(a.video, os.path.join(dest, a.name + ".mp4"))
share = os.path.splitext(a.video)[0] + "-share.mp4"
if os.path.exists(share):
    shutil.copy2(share, os.path.join(dest, a.name + " (small).mp4"))
if a.caption:
    shutil.copy2(a.caption, os.path.join(dest, a.name + " - caption.txt"))
print("delivered to", dest)
