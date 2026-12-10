"""Everything hf/ needs that is not stored in this repository.

usage:  python prepare_assets.py                  download the photos listed in want.json (CC0 / public domain / CC BY)
        python prepare_assets.py --placeholders   no downloads: our own drawn house art in the photo slots

Writes   hf/assets/photos/<name>.jpg   the photos (1600 px wide at most), or drawn placeholders
         hf/assets/img/grain.png       film grain (copied from skills/launch-film)
         hf/assets/img/brand-badge.png a generic placeholder badge; replace it with your own logo (light on dark, about 930 x 446)
         hf/assets/lib/gsap.min.js     copied from <kit>/node_modules (run `npm install` at the kit root first)
"""
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_k = HERE
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
from PIL import Image, ImageDraw  # noqa: E402

from assetlib import photos  # noqa: E402
from placeholder import font, house  # noqa: E402

HF = os.path.join(HERE, "hf")
PH, IMG, LIB = (os.path.join(HF, "assets", d) for d in ("photos", "img", "lib"))
for d in (PH, IMG, LIB):
    os.makedirs(d, exist_ok=True)
placeholders = "--placeholders" in sys.argv

# photos: fetch_photos.py writes assets/photos/<name>.jpg (+ CREDITS.md); we resize them into hf/assets/photos
found = photos(HERE, placeholders)
for i, name in enumerate(json.load(open(os.path.join(HERE, "want.json"), encoding="utf-8"))):
    dst = os.path.join(PH, name + ".jpg")
    if found.get(name):
        im = Image.open(found[name]).convert("RGB")
        im.thumbnail((1600, 1600), Image.LANCZOS)
        im.save(dst, quality=88)
    else:
        house(dst, 1200, 900, "YOUR PHOTO", i)
    print("photo", name, "(placeholder)" if not found.get(name) else "")

# grain
shutil.copyfile(os.path.join(_k, "skills", "launch-film", "assets", "grain.png"), os.path.join(IMG, "grain.png"))

# placeholder brand badge: dark rounded card, a lime house mark, YOUR BRAND. Replace with your logo.
W, H = 930, 446
im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.rounded_rectangle([4, 4, W - 4, H - 4], 56, fill=(14, 17, 24, 255), outline=(200, 255, 46, 255), width=8)
lime = (200, 255, 46, 255)
d.polygon([(110, 250), (205, 160), (300, 250)], fill=lime)
d.rectangle([132, 250, 278, 330], fill=lime)
d.rectangle([188, 282, 224, 330], fill=(14, 17, 24, 255))
f = font(86)
d.text((360, 150), "YOUR", font=f, fill=(244, 245, 247, 255))
d.text((360, 250), "BRAND", font=f, fill=lime)
im.save(os.path.join(IMG, "brand-badge.png"))

# gsap (GreenSock standard licence: not redistributed here)
src = os.path.join(_k, "node_modules", "gsap", "dist", "gsap.min.js")
if os.path.exists(src):
    shutil.copyfile(src, os.path.join(LIB, "gsap.min.js"))
    print("gsap copied")
else:
    print("gsap.min.js missing: run `npm install` in the kit root, then run this script again")
print("assets ready ->", os.path.join("hf", "assets"))
