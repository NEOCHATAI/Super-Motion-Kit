"""Clean cut-outs (no paper edge): real alpha, colour kept, 1px feather, so they can sit at any depth.
Needs rembg (pip install rembg onnxruntime); its model downloads on first use. Put your photos in assets/raw/<name>.png first."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage
from rembg import remove, new_session
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, "assets", "raw"), os.path.join(ROOT, "assets", "clean")
os.makedirs(OUT, exist_ok=True)
S = {}
def sess(n):
    if n not in S: S[n] = new_session(n, providers=["CPUExecutionProvider"])
    return S[n]
def job(out, raw, box=None, model="isnet-general-use", h=1300, keep=1, sat=1.0, warm=0.0):
    im = Image.open(os.path.join(RAW, raw + ".png")).convert("RGB")
    w0, h0 = im.size
    if box: im = im.crop((int(box[0]*w0), int(box[1]*h0), int(box[2]*w0), int(box[3]*h0)))
    f = h / im.height
    im = im.resize((int(im.width*f), h), Image.LANCZOS)
    cut = remove(im, session=sess(model), post_process_mask=True)
    a = np.asarray(cut)[..., 3].astype(np.float32) / 255
    lab, n = ndimage.label(a > 0.5)
    if n > keep:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, n+1))
        big = np.argsort(sizes)[::-1][:keep] + 1
        a = a * ndimage.binary_dilation(np.isin(lab, big), iterations=5)
    a = ndimage.gaussian_filter(a, 0.9)
    rgb = ImageEnhance.Color(im).enhance(sat)
    arr = np.asarray(rgb).astype(np.float32)
    if warm: arr = arr * (1 - warm) + np.array([255, 214, 160], np.float32) * warm * arr.mean(2, keepdims=True) / 200
    res = Image.fromarray(np.dstack([np.clip(arr, 0, 255), np.clip(a*255, 0, 255)]).astype(np.uint8), "RGBA")
    res = res.crop(res.getbbox())
    res.save(os.path.join(OUT, out + ".png")); print(out, res.size)
if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="cut one subject out of assets/raw/<raw>.png into assets/clean/<out>.png")
    ap.add_argument("out"); ap.add_argument("raw")
    ap.add_argument("--box", nargs=4, type=float, metavar=("X0", "Y0", "X1", "Y1"), help="crop first, as fractions of the picture")
    ap.add_argument("--height", type=int, default=1300); ap.add_argument("--keep", type=int, default=1, help="biggest blobs to keep")
    ap.add_argument("--model", default="isnet-general-use", help="rembg model: isnet-general-use, u2net, u2net_human_seg")
    ap.add_argument("--sat", type=float, default=1.0)
    a = ap.parse_args()
    job(a.out, a.raw, box=a.box, model=a.model, h=a.height, keep=a.keep, sat=a.sat)
names = sorted(f for f in os.listdir(OUT) if f.endswith(".png"))
c = 360; sheet = Image.new("RGB", (c*len(names), c), (86, 92, 100))
for i, f in enumerate(names):
    im = Image.open(os.path.join(OUT, f)); im.thumbnail((c-8, c-8)); sheet.paste(im, (i*c+4, 4), im)
sheet.save(os.path.join(ROOT, "assets", "clean_sheet.jpg"), quality=88)
