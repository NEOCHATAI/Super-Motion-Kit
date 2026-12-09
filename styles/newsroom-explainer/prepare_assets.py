"""Build hf/assets/img for the newsroom explainer: textures, photos, white-bordered prints and stickers.

usage:  python prepare_assets.py                  download the photos (see CREDITS.md) and process them
        python prepare_assets.py --placeholders   no downloads: our own drawn house art instead
Put your own logo at hf/assets/img/brand-logo.png (about 340 px wide on screen).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
_k = HERE
while not os.path.isfile(os.path.join(_k, "tools", "kitconfig.py")) and os.path.dirname(_k) != _k:
    _k = os.path.dirname(_k)
sys.path.insert(0, os.path.join(_k, "tools"))
from assetlib import photos, run  # noqa: E402
from placeholder import font, house  # noqa: E402

IMG = os.path.join(HERE, "hf", "assets", "img")
OUT = IMG + os.sep
placeholders = "--placeholders" in sys.argv
os.makedirs(IMG, exist_ok=True)
run("make_textures.py", IMG)
found = photos(HERE, placeholders)

SIZES = {"door_pgh": (821, 1100), "door_qc": (909, 1100), "ext_beauport": (1100, 690), "ext_blue": (1100, 825),
         "ext_brick": (1100, 858), "ext_charles": (1100, 733), "ext_white": (1100, 676), "fire1": (1100, 682),
         "fire2": (1100, 733), "ftl_kit": (1100, 825), "int_phone": (1100, 733), "kit_berlin": (1100, 825),
         "kit_blue": (1100, 733)}
SRC = {}
for i, (name, size) in enumerate(SIZES.items()):
    dst = os.path.join(IMG, f"ph_{name}.jpg")
    if found.get(name):
        im = Image.open(found[name]).convert("RGB")
        im.thumbnail((1100, 1100))
        im.save(dst, quality=88)
    else:
        house(dst, *size, "YOUR PHOTO", i)
    SRC[name] = dst


def finish(rgba, name, border=16, shadow=(10,14), sblur=10, salpha=0.35, maxw=1100):
    rgb=rgba.convert('RGB'); a=np.asarray(rgba)[...,3]
    m=(a>140)
    lab,n=ndimage.label(m)
    if n>1:
        sz=ndimage.sum(m,lab,range(1,n+1)); keep=np.argmax(sz)+1; m=lab==keep
    m=ndimage.binary_fill_holes(ndimage.binary_closing(m,iterations=3))
    mask=Image.fromarray((m*255).astype(np.uint8))
    pad=border+40; W,H=rgb.size
    big=Image.new('L',(W+2*pad,H+2*pad),0); big.paste(mask,(pad,pad))
    rim=big.filter(ImageFilter.MaxFilter(2*border+1)).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v:255 if v>110 else int(v*2.2))
    sh=rim.filter(ImageFilter.GaussianBlur(sblur)).point(lambda v:int(v*salpha))
    out=Image.new('RGBA',big.size,(0,0,0,0)); shl=Image.new('RGBA',big.size,(30,20,10,255)); shl.putalpha(sh)
    out.paste(shl,shadow,shl)
    white=Image.new('RGBA',big.size,(252,250,244,255)); white.putalpha(rim); out.alpha_composite(white)
    ph=Image.new('RGBA',big.size,(0,0,0,0)); ph.paste(rgb.convert('RGBA'),(pad,pad)); ph.putalpha(big.filter(ImageFilter.GaussianBlur(0.6)))
    out.alpha_composite(ph); out=out.crop(out.getbbox())
    if out.width>maxw: out=out.resize((maxw,int(out.height*maxw/out.width)),Image.LANCZOS)
    out.save(OUT+name+'.png'); print(name, out.size)
def printf(src, box, name, maxw=1000, border=18):
    im = Image.open(SRC[src]).convert("RGB")
    if box:
        im = im.crop([int(v * im.width) if i % 2 == 0 else int(v * im.height) for i, v in enumerate(box)])
    im = ImageEnhance.Color(im).enhance(0.95)
    if im.width > maxw:
        im = im.resize((maxw, int(im.height * maxw / im.width)), Image.LANCZOS)
    a = Image.new("RGBA", im.size, (0, 0, 0, 255))
    a.paste(im)
    finish(a, name, border=border, maxw=maxw + 80)


for i, (f, n) in enumerate([("ext_charles", "st_charles"), ("ext_white", "st_white")]):
    if found.get(f):
        from rembg import new_session, remove
        im = Image.open(found[f]).convert("RGB")
        im.thumbnail((1600, 1600))
        finish(remove(im, session=new_session("isnet-general-use")), n)
    else:
        tmp = os.path.join(IMG, n + ".png")
        house(tmp, 1100, 830, "", i, transparent=True)
        finish(Image.open(tmp), n)
printf('door_qc',(0.0,0.0,1.0,0.78),'pr_door_qc',900)
printf('door_pgh',(0.15,0.15,0.85,0.85),'pr_door_pgh',800)
printf('ext_white',None,'pr_white',900)
printf('ext_charles',None,'pr_charles',900)
printf('ext_beauport',None,'pr_beauport',900)
printf('ext_brick',None,'pr_brick',900)
printf('ext_blue',None,'pr_blue',900)
printf('fire2',None,'pr_fire',1000)
printf('fire2',(0.28,0.0,0.78,0.62),'pr_fire_close',900)
printf('fire1',None,'pr_fire1',900)
printf('kit_blue',None,'pr_kit_blue',900)
printf('kit_berlin',None,'pr_kit_berlin',900)
printf('ftl_kit',None,'pr_ftl_kit',900)
printf('int_phone',None,'pr_int_phone',900)

logo = os.path.join(IMG, "brand-logo.png")
if not os.path.exists(logo):
    im = Image.new("RGBA", (680, 220), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([6, 6, 674, 214], 30, outline=(28, 26, 23), width=10)
    f = font(84)
    d.text(((680 - d.textlength("YOUR LOGO", font=f)) / 2, 62), "YOUR LOGO", font=f, fill=(28, 26, 23))
    im.save(logo)
print("images ->", IMG)
