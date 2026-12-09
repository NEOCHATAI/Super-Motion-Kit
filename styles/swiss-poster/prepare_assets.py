"""Build the duotone photos in hf/assets/duo for the Swiss poster film.

usage:  python prepare_assets.py                  download the photos (see CREDITS.md) and duotone them
        python prepare_assets.py --placeholders   no downloads: our own drawn house art instead
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_k = HERE
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
from PIL import Image, ImageOps  # noqa: E402

from assetlib import fit, photos  # noqa: E402
from placeholder import house  # noqa: E402

PAPER = (242, 239, 232)
INK = {"blue": (30, 80, 224), "black": (17, 17, 17), "red": (225, 37, 27)}
DUO = {  # file -> (photo key, ink, width, height)
    "valley-blue": ("albinen-valley", "blue", 1024, 768), "village-blue": ("albinen-village-above", "blue", 1024, 678),
    "village-black": ("albinen-village-above", "black", 1024, 678), "chalet-black": ("albinen-lane-chalet", "black", 2048, 1536),
    "chalet-red": ("albinen-lane-chalet", "red", 2048, 1536),
}
OUT = os.path.join(HERE, "hf", "assets", "duo")
placeholders = "--placeholders" in sys.argv
os.makedirs(OUT, exist_ok=True)
found = photos(HERE, placeholders)
for i, (name, (key, ink, w, h)) in enumerate(DUO.items()):
    dst = os.path.join(OUT, name + ".png")
    if found.get(key):
        im = fit(found[key], (w, h))
    else:
        house(dst, w, h, "YOUR PHOTO", i)
        im = Image.open(dst).convert("RGB")
    ImageOps.colorize(ImageOps.autocontrast(im.convert("L"), 1), black=INK[ink], white=PAPER).save(dst)
    print(name)
