"""Paper, cardboard, grunge and film-grain textures for the collage styles, drawn in code (no stock files).

usage:  python make_textures.py <hf/assets/img>
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(11)
W, H = 1160, 2000


def blotch(scale, w=W, h=H):
    x = gaussian_filter(rng.standard_normal((h // 4, w // 4)), scale / 4)
    x = np.array(Image.fromarray(((x - x.min()) / (np.ptp(x) + 1e-9) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), float)
    return x / 255 - 0.5


def paper(base, mottle, fibre, name):
    a = np.array(base, float)[None, None, :] + (blotch(160) * mottle + blotch(24) * mottle * 0.5)[..., None]
    a += (gaussian_filter(rng.standard_normal((H, W)), (0.6, 2.2)) * fibre)[..., None]
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(os.path.join(out, name), quality=90)


paper((236, 227, 206), 22, 14, "paper.jpg")
paper((173, 138, 101), 30, 22, "cardboard.jpg")
specks = gaussian_filter((rng.random((H, W)) > 0.9985).astype(float), 1.2) * 900
alpha = np.clip(specks + np.maximum(blotch(90), 0) * 70, 0, 160)
g = np.zeros((H, W, 4), np.uint8)
g[..., :3] = (60, 42, 22)
g[..., 3] = alpha.astype(np.uint8)
Image.fromarray(g, "RGBA").save(os.path.join(out, "grunge.png"))
for i in range(6):
    n = np.clip(128 + gaussian_filter(rng.standard_normal((960, 540)), 0.5) * 70, 0, 255).astype(np.uint8)
    Image.fromarray(n, "L").save(os.path.join(out, f"grain{i}.png"))
print("textures ->", out)
