"""Shared steps for the prepare_assets.py scripts of the photo-based styles."""
import json
import os
import subprocess
import sys

TOOLS = os.path.dirname(os.path.abspath(__file__))


def run(tool, *args):
    subprocess.run([sys.executable, os.path.join(TOOLS, tool), *map(str, args)], check=True)


def photos(style_dir, placeholders):
    """Download the photos listed in want.json (unless --placeholders) and return {name: path or None}."""
    want = os.path.join(style_dir, "want.json")
    out = os.path.join(style_dir, "assets", "photos")
    if not placeholders:
        run("fetch_photos.py", "get", want, out)
    names = json.load(open(want, encoding="utf-8"))
    found = {n: os.path.join(out, n + ".jpg") for n in names}
    return {n: (p if os.path.exists(p) and not placeholders else None) for n, p in found.items()}


def fit(path, size):
    """Centre-crop a photo to exactly `size`."""
    from PIL import Image, ImageOps
    return ImageOps.fit(Image.open(path).convert("RGB"), size, Image.LANCZOS)
