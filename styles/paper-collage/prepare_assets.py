"""Build hf/assets/img for the paper-collage film: textures, photos and sticker cut-outs.

usage:  python prepare_assets.py                  download the photos (see CREDITS.md) and process them
        python prepare_assets.py --placeholders   no downloads: our own drawn house art instead
Cut-outs are automatic here; for the quality of the original film, hand-tune each one with tools/cutout.py
(--rect / --points) and look at it before using it.
"""
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
_k = HERE
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
from assetlib import fit, photos, run  # noqa: E402
from placeholder import house  # noqa: E402

# image name -> (photo key, width, height)
FLAT = {
    "akiya_hikari": ("akiya_hikari", 1400, 1050), "akiya_hikari_side": ("akiya_hikari_side", 1050, 1400),
    "akiya_tabuse_ph": ("akiya_tabuse", 1400, 1050), "akiya_yanai": ("akiya_yanai", 1400, 1050),
    "bg_demo2": ("demo2", 1400, 1054), "bg_demo3": ("demo3", 1400, 1054), "bg_demo_shirokane": ("demo_shirokane", 1400, 1054),
    "bg_tokyo_street": ("tokyo_street", 1024, 768), "house_demo": ("house_demo", 1400, 1054), "london": ("london", 1023, 674),
    "lot": ("lot", 1400, 1054), "minami": ("minami", 1400, 933), "old_ebisu": ("old_ebisu", 1400, 1054),
    "rebuild": ("rebuild", 1400, 1054), "suburbs": ("suburbs", 1024, 768), "typical": ("typical", 1024, 791),
}
CUT = {
    "akiya_tabuse": ("akiya_tabuse", 1300, 569), "excavator_ebisu": ("excavator", 415, 573),
    "jp_ghibli_house": ("ghibli", 1300, 920), "jp_typical_house": ("typical", 1027, 513),
    "jp_wooden_house": ("minami", 1300, 923), "uk_oxford_terrace": ("oxford", 1056, 533),
    "us_victorian_house": ("victorian", 1190, 709),
}

IMG = os.path.join(HERE, "hf", "assets", "img")
placeholders = "--placeholders" in sys.argv
os.makedirs(IMG, exist_ok=True)
run("make_textures.py", IMG)
found = photos(HERE, placeholders)

for i, (name, (key, w, h)) in enumerate(FLAT.items()):
    dst = os.path.join(IMG, name + ".webp")
    if found.get(key):
        fit(found[key], (w, h)).save(dst, quality=88)
    else:
        house(dst, w, h, "YOUR PHOTO", i)
for i, (name, (key, w, h)) in enumerate(CUT.items()):
    dst = os.path.join(IMG, name + ".webp")
    if found.get(key):
        base = os.path.join(HERE, "assets", "cutouts", name)
        os.makedirs(os.path.dirname(base), exist_ok=True)
        run("cutout.py", found[key], base)
        from PIL import Image
        Image.open(base + "_sticker.png").save(dst, quality=92)
        print("LOOK at", base + "_sticker.png")
    else:
        house(dst, w, h, "", i, transparent=True)
print("images ->", IMG)
