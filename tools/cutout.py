"""Cut a subject out of a photo and add a white sticker outline (Vox collage look).
usage: python cutout.py IN.jpg OUT_BASENAME [--model isnet-general-use|birefnet-general|sam]
                        [--rect x0,y0,x1,y1] [--points x,y;x,y] [--neg x,y;x,y] [--border 16]
--rect/--points/--neg are fractions of width/height (0..1) and imply --model sam.
Writes OUT_cut.png (alpha) and OUT_sticker.png (alpha + white border). rembg is MIT; each model has its own licence.
Models download once into the kit cache."""
import os, sys, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitconfig
os.environ.setdefault('U2NET_HOME', os.path.join(kitconfig.CACHE_DIR, 'rembg'))
from rembg import remove, new_session
from PIL import Image, ImageFilter
ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--model', default='isnet-general-use'); ap.add_argument('--rect'); ap.add_argument('--points'); ap.add_argument('--neg')
ap.add_argument('--border', type=int, default=16)
ap.add_argument('--keep', type=float, default=0.15, help='keep blobs at least this fraction of the biggest')
ap.add_argument('--solid', action='store_true', help='fill each column from roofline to base (for buildings)'); a_ = ap.parse_args()
im = Image.open(a_.src).convert('RGB'); im.thumbnail((1800, 1800)); W0, H0 = im.size
kw = {}
if a_.rect or a_.points:
    a_.model = 'sam'; pr = []
    if a_.rect:
        x0, y0, x1, y1 = map(float, a_.rect.split(',')); pr.append({'type': 'rectangle', 'label': 0, 'data': [x0*W0, y0*H0, x1*W0, y1*H0]})
    for spec, lab in ((a_.points, 1), (a_.neg, 0)):
        for p in (spec.split(';') if spec else []):
            x, y = map(float, p.split(',')); pr.append({'type': 'point', 'label': lab, 'data': [x*W0, y*H0]})
    kw['sam_prompt'] = pr
cut = remove(im, session=new_session(a_.model), post_process_mask=True, **kw)
a = cut.getchannel('A').point(lambda v: 255 if v > 128 else 0)
a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
# keep the biggest blob (+ any blob >= 15% of it) and fill holes left by occluding bushes/poles
import numpy as np
from scipy import ndimage
m = np.array(a) > 0
lab, n = ndimage.label(m)
if n > 1:
    sizes = ndimage.sum(m, lab, range(1, n + 1)); keep = np.where(sizes >= a_.keep * sizes.max())[0] + 1
    m = np.isin(lab, keep)
m = ndimage.binary_closing(m, iterations=6); m = ndimage.binary_fill_holes(m)
if a_.solid:  # buildings: fill every column from its roofline down to the base (removes bush/pole bites)
    ys, xs = np.nonzero(m); base = ys.max()
    for x in np.unique(xs):
        col = np.nonzero(m[:, x])[0]; m[col.min():base + 1, x] = True
    m = ndimage.binary_opening(m, iterations=3)
a = Image.fromarray((m * 255).astype('uint8'))
cut = im.convert('RGBA')  # take colour from the original photo, so filled holes keep real pixels
bbox = a.getbbox(); cut = cut.crop(bbox); a = a.crop(bbox)
cut.putalpha(a.filter(ImageFilter.GaussianBlur(0.8))); cut.save(a_.out + '_cut.png')
B = a_.border; pad = B + 6; W, H = cut.size
big = Image.new('L', (W + 2*pad, H + 2*pad), 0); big.paste(a, (pad, pad))
ring = big; left = B
while left > 0:
    s = min(left, 10); ring = ring.filter(ImageFilter.MaxFilter(2*s + 1)); left -= s
ring = ring.filter(ImageFilter.GaussianBlur(2)).point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.GaussianBlur(0.8))
st = Image.new('RGBA', big.size, (255, 255, 255, 0)); st.putalpha(ring)
layer = Image.new('RGBA', big.size, (0, 0, 0, 0)); layer.paste(cut, (pad, pad), cut); st.alpha_composite(layer)
st.save(a_.out + '_sticker.png'); print('OK', a_.model, a_.out, st.size)
