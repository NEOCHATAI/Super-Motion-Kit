"""Draw a placeholder picture (our own flat house art) wherever a real photo or screenshot belongs.

as a module:  from placeholder import house; house(path, width, height, label, seed, transparent=False)
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SKY = [(160, 196, 214), (231, 190, 150), (120, 150, 186), (196, 214, 188), (214, 178, 190)]
WALL = [(232, 188, 92), (198, 102, 84), (96, 142, 160), (236, 230, 214), (150, 128, 170)]


def font(size):
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p = os.path.join(root, "styles", "paper-collage", "hf", "assets", "fonts", "ArchivoBlack-Regular.ttf")
    return ImageFont.truetype(p, size) if os.path.exists(p) else ImageFont.load_default()


def house(path, w, h, label="PLACEHOLDER", seed=0, transparent=False):
    rng = np.random.default_rng(seed)
    sky, wall = SKY[seed % len(SKY)], WALL[(seed * 3 + 1) % len(WALL)]
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0) if transparent else sky + (255,))
    d = ImageDraw.Draw(im)
    ink = (43, 35, 32, 255)
    if not transparent:
        d.ellipse([w * 0.72, h * 0.08, w * 0.9, h * 0.08 + w * 0.18], fill=(250, 226, 150, 255))
        d.rectangle([0, h * 0.78, w, h], fill=(122, 148, 96, 255))
    x0, x1 = w * (0.14 + 0.05 * rng.random()), w * (0.86 - 0.05 * rng.random())
    y0, y1 = h * 0.42, h * 0.84
    lw = max(3, w // 130)
    d.rectangle([x0, y0, x1, y1], fill=wall + (255,), outline=ink, width=lw)
    d.polygon([(x0 - w * 0.05, y0), ((x0 + x1) / 2, h * 0.16), (x1 + w * 0.05, y0)], fill=(112, 70, 62, 255), outline=ink)
    cw = (x1 - x0)
    for fx in (0.12, 0.68):
        d.rectangle([x0 + cw * fx, y0 + h * 0.07, x0 + cw * (fx + 0.2), y0 + h * 0.19], fill=(250, 236, 190, 255), outline=ink, width=lw)
    d.rectangle([x0 + cw * 0.42, y1 - h * 0.2, x0 + cw * 0.58, y1], fill=(62, 96, 104, 255), outline=ink, width=lw)
    if label:
        f = font(max(14, w // 20))
        tw = d.textlength(label, font=f)
        d.rectangle([(w - tw) / 2 - 12, h * 0.87, (w + tw) / 2 + 12, h * 0.87 + f.size * 1.5], fill=(255, 253, 246, 255))
        d.text(((w - tw) / 2, h * 0.87 + f.size * 0.2), label, font=f, fill=ink)
    ext = os.path.splitext(path)[1].lower()
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    (im.convert("RGB") if ext in (".jpg", ".jpeg") else im).save(path, quality=90)
