"""Download the Natural Earth map files (public domain) used by the globe and clay styles.

usage:  python fetch_geo.py        -> <cache>/natural-earth/*.geojson
"""
import os
import sys
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitconfig  # noqa: E402

BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
FILES = ["ne_50m_land.geojson", "ne_50m_lakes.geojson", "ne_50m_admin_1_states_provinces_lakes.geojson"]
out = os.path.join(kitconfig.CACHE_DIR, "natural-earth")
os.makedirs(out, exist_ok=True)
for f in FILES:
    dst = os.path.join(out, f)
    if os.path.exists(dst):
        print("have", f)
        continue
    req = urllib.request.Request(BASE + f, headers={"User-Agent": "super-motion-kit/1.0"})
    data = urllib.request.urlopen(req, timeout=120).read()
    with open(dst, "wb") as fh:
        fh.write(data)
    print("got", f, len(data) // 1024, "KB")
