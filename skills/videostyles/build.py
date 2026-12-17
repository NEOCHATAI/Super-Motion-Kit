"""Builds videostyles.html: one self-contained page (no network needed to look at it) that shows every main
style in the kit. Thumbnails are embedded, so the file can be sent on its own.

usage:  python build.py            (run from anywhere; needs Pillow)

Reads: styles/*/preview.jpg, docs/gallery/*.webp, skills/explainer-studio/catalog.json
Writes: skills/videostyles/videostyles.html
"""
import base64
import io
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.abspath(os.path.join(HERE, "..", ".."))
REPO = "https://github.com/NEOCHATAI/Super-Motion-Kit"
RAW = "https://raw.githubusercontent.com/NEOCHATAI/Super-Motion-Kit/main"


def thumb(img, width=420):
    img = img.convert("RGB")
    h = round(img.height * width / img.width)
    img = img.resize((width, h), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=70, optimize=True, progressive=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode(), width, h


def from_jpg(path):
    return thumb(Image.open(path))


def from_webp(path):
    im = Image.open(path)
    n = getattr(im, "n_frames", 1)
    im.seek(min(n - 1, max(0, n // 3)))
    return thumb(im.copy())


# id, name, one line, funnel stages it suits, tags, new?
KIT_STYLES = [
    ("phone-lcd", "Old-phone LCD", "Stories told as text messages on a two-colour phone screen. Your house, plant or car texts the viewer.", ["top"], ["retro", "type", "story"], True),
    ("cartoon-3d-world", "3D cartoon world", "Crowds that scale up, paradoxes at stadium size.", ["top"], ["3d", "story", "playful"], False),
    ("clay-3d", "Clay stop-motion 3D", "Runaway growth: a thing that grows 1 percent a day.", ["top"], ["3d", "story", "playful"], False),
    ("brick-stop-motion", "Brick stop-motion 3D", "Paradoxes and explainers you can build, brick by brick.", ["top", "mid"], ["3d", "story", "playful"], False),
    ("iso-data-map", "Isometric data map", "One sourced number as the hero of the frame.", ["top", "mid"], ["3d", "data"], False),
    ("split-flap-board", "Split-flap board", "What-ifs shown as airport departures.", ["top"], ["retro", "type"], False),
    ("retro-web-desktop", "Retro web desktop", "Early-2000s information shock on an old desktop.", ["top"], ["retro", "data"], False),
    ("anime-90s", "90s anime", "A story with one lead character.", ["top"], ["2d", "story"], False),
    ("hand-drawn-2d", "Hand-drawn 2D", "What-if comedy with characters.", ["top"], ["2d", "story", "playful"], False),
    ("flat-2d-globe", "Flat 2D globe", "Scale and geography: eight billion people in one city.", ["top"], ["2d", "data"], False),
    ("paper-collage", "Paper collage", "True stories with photo evidence, cut and pasted.", ["top"], ["2d", "photo", "story"], False),
    ("retro-story-rig", "Retro story rig", "Staged history and how-it-began stories in vertical 2.5D.", ["top"], ["2d", "story", "retro"], False),
    ("swiss-poster", "Swiss poster", "An offer and its catches, in clean poster type.", ["top", "mid"], ["type", "2d"], False),
    ("phone-screen-recording", "Phone screen recording", "Feed, DMs, keyboard, quiz: how-tos that look like a real screen.", ["mid"], ["type", "ui"], False),
    ("kinetic-type-phone", "Kinetic type + phone UI", "Launch-film pacing for how-tos: slammed type, springs, hits on the beat.", ["mid", "bottom"], ["type", "ui"], False),
    ("newsroom-explainer", "Newsroom explainer", "Mistakes and the fix, with a news-desk feel.", ["mid"], ["photo", "data"], False),
    ("product-film", "Product film", "Show the product. Clean, on-brand, a clear next step.", ["bottom"], ["ui", "type"], False),
]

# gallery loops that have no styles/ folder yet: Claude builds them from the playbook
EXTRA_LOOKS = [
    ("pixel-art", "Pixel art", "What if your house levelled up daily"),
    ("travel-poster", "Travel-poster print", "The seller outlived the buyer"),
    ("tilt-shift", "Tilt-shift 3D miniature", "A house that doubles every second"),
    ("pop-art", "Pop-art halftone", "A house costs $1 per square inch"),
    ("toy-blocks", "Toy-block 3D world", "A room for every complaint"),
    ("isometric-build", "Isometric build", "A house, one brick a day"),
    ("topographic", "Topographic map", "A whole city is being moved"),
    ("voxel", "Voxel street", "Sell, then buy next door"),
    ("blueprint", "Blueprint line draw", "The narrowest house in the world"),
    ("watercolor", "Watercolor and ink", "What if your house remembered"),
    ("felt-theatre", "Felt puppet theatre", "What if rent was paid in compliments"),
]

LIBS = [
    ("claude-drawing-skill", "83", "painting styles drawn in code, offline: ink wash, oil, watercolour, anime, comic, linocut, stained glass, VHS and more."),
    ("huashu-art-motion", "44", "35 art styles and 9 explainer grammars: whiteboard, 3D math, storytime, kinetic type, keynote, finance chart."),
    ("bang-motion", "10", "motion-designer styles: grainy gradient, poster colour-block, product tour, flat vector, flat pop with photos, continuous action, visual journalism, white catalogue, vintage sketch, cartoon collage."),
]

kit = []
for sid, name, line, funnel, tags, new in KIT_STYLES:
    img, w, h = from_jpg(os.path.join(KIT, "styles", sid, "preview.jpg"))
    kit.append(dict(id=sid, name=name, line=line, funnel=funnel, tags=tags, new=new, img=img, w=w, h=h,
                    doc=f"{REPO}/blob/main/styles/{sid}/STYLE.md", anim=f"{RAW}/styles/{sid}/preview.webp"))

extra = []
for gid, name, story in EXTRA_LOOKS:
    img, w, h = from_webp(os.path.join(KIT, "docs", "gallery", gid + ".webp"))
    extra.append(dict(id=gid, name=name, story=story, img=img, w=w, h=h, anim=f"{RAW}/docs/gallery/{gid}.webp"))

with open(os.path.join(KIT, "skills", "explainer-studio", "catalog.json"), encoding="utf-8") as f:
    engine = [dict(id=r["id"], t=r["title"], c=r["category"], b=r["best"], p=r["palette"][:4]) for r in json.load(f)]

data = dict(kit=kit, extra=extra, libs=[dict(name=n, count=c, text=t) for n, c, t in LIBS], engine=engine, repo=REPO)

with open(os.path.join(HERE, "template.html"), encoding="utf-8") as f:
    page = f.read()
out = page.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
dest = os.path.join(HERE, "videostyles.html")
with open(dest, "w", encoding="utf-8") as f:
    f.write(out)
print(f"{len(kit)} kit styles, {len(extra)} more looks, {len(engine)} engine templates -> {dest} ({os.path.getsize(dest) // 1024} KB)")
