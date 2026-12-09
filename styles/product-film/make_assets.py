"""Fill public/ with placeholder pictures and synthesised effects so the film renders out of the box.

usage:  python make_assets.py          (never overwrites a file you put there)
Then replace them with YOUR real screenshots, logo, avatars, photo and music. Names and sizes are in STYLE.md.
"""
import os
import subprocess
import sys

import numpy as np
import soundfile as sf
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
_k = HERE
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
from placeholder import font, house  # noqa: E402

PUB = os.path.join(HERE, "public")
p = lambda *a: os.path.join(PUB, *a)


def page(path, w, h, title, seed):
    """a stand-in web page: heading, text bars and house pictures"""
    if os.path.exists(path):
        return
    im = Image.new("RGB", (w, h), (11, 17, 32))
    d = ImageDraw.Draw(im)
    f = font(w // 22)
    d.text((w * 0.06, h * 0.2), title, font=f, fill=(245, 247, 250))
    for i, bw in enumerate((0.34, 0.3, 0.22)):
        d.rounded_rectangle([w * 0.06, h * (0.34 + i * 0.07), w * (0.06 + bw), h * (0.37 + i * 0.07)], 12, fill=(60, 74, 104))
    tmp = path + ".tmp.png"
    house(tmp, int(w * 0.46), int(h * 0.66), "SAMPLE", seed)
    im.paste(Image.open(tmp), (int(w * 0.48), int(h * 0.18)))
    os.remove(tmp)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path)


page(p("shots", "home-hero.png"), 1411, 882, "YOUR HERO HEADLINE", 0)
page(p("shots", "home-upload.png"), 2640, 1335, "YOUR PRODUCT PAGE", 1)
for i in range(8):
    page(p("shots", f"dir-{i}.png"), 2480, 1395, f"DEMO STATE {i + 1}", i)
for i in range(3):
    if not os.path.exists(p("art", f"spread-{i + 1}.png")):
        house(p("art", f"spread-{i + 1}.png"), 1619, 971, "YOUR ART", i + 2)
COLORS = [(161, 132, 255), (240, 160, 60), (90, 190, 140), (210, 100, 150), (150, 120, 230), (80, 190, 210), (220, 90, 80)]
for i, c in enumerate(COLORS):
    path = p("art", f"role-{i + 1}.png")
    if not os.path.exists(path):
        im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rectangle([14, 8, 50, 40], fill=c)
        d.rectangle([22, 18, 27, 25], fill=(11, 17, 32))
        d.rectangle([37, 18, 42, 25], fill=(11, 17, 32))
        d.rectangle([20, 44, 44, 58], fill=c)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        im.resize((256, 256), Image.NEAREST).save(path)
if not os.path.exists(p("brand", "logo.png")):
    im = Image.new("RGBA", (800, 800), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([60, 270, 740, 530], 60, outline=(161, 132, 255), width=18)
    f = font(92)
    d.text(((800 - d.textlength("YOUR LOGO", font=f)) / 2, 345), "YOUR LOGO", font=f, fill=(245, 247, 250))
    os.makedirs(p("brand"), exist_ok=True)
    im.save(p("brand", "logo.png"))
if not os.path.exists(p("brand", "founder.png")):
    im = Image.new("RGB", (240, 240), (40, 54, 86))
    d = ImageDraw.Draw(im)
    d.ellipse([78, 50, 162, 134], fill=(150, 170, 210))
    d.ellipse([40, 148, 200, 308], fill=(150, 170, 210))
    im.save(p("brand", "founder.png"))

sfx = p("audio", "sfx")
if not os.path.exists(os.path.join(sfx, "hit.wav")):
    subprocess.run([sys.executable, os.path.join(_k, "tools", "make_sfx.py"), sfx], check=True)
bed = p("audio", "music", "bed.wav")
if not os.path.exists(bed):
    os.makedirs(os.path.dirname(bed), exist_ok=True)
    sf.write(bed, np.zeros((48000 * 40, 2), np.float32), 48000, subtype="PCM_16")
    print("wrote a SILENT placeholder bed: generate real music with the ace-music skill (120 BPM)")
print("assets ready in", PUB)
