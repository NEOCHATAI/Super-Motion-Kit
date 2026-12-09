"""Find and download free photos with their credits. Only CC0, public domain and CC BY are accepted.

usage:
  python fetch_photos.py search "stone fireplace" ["more queries"]     list usable Wikimedia Commons files
  python fetch_photos.py get want.json <out folder>                   download and write credits.json + CREDITS.md
want.json: {"name": "File:Exact Commons title.jpg", "other": "openverse:search words::part-of-landing-url",
            "third": {"url": "...", "page": "...", "license": "CC BY 2.0", "artist": "..."}}
CC BY photos MUST be credited in the video caption. Keep credits.json with the film.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

UA = {"User-Agent": "super-motion-kit/1.0 (generic client)"}
API = "https://commons.wikimedia.org/w/api.php"


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()


def usable(lic):
    lic = (lic or "").strip()
    return bool(re.match(r"(CC0|Public domain|PD|CC BY \d)", lic, re.I)) and not re.search(r"\b(NC|ND|SA)\b", lic)


def commons(params):
    return json.loads(fetch(API + "?" + urllib.parse.urlencode(dict(action="query", format="json", **params))))


clean = lambda s: re.sub("<[^>]+>", "", s or "").strip()


def search(queries):
    for q in queries:
        d = commons(dict(generator="search", gsrnamespace=6, gsrlimit=50, gsrsearch=q, prop="imageinfo",
                         iiprop="url|size|extmetadata", iiextmetadatafilter="LicenseShortName|Artist"))
        print("==", q)
        for p in d.get("query", {}).get("pages", {}).values():
            ii = p["imageinfo"][0]
            m = ii.get("extmetadata", {})
            lic = m.get("LicenseShortName", {}).get("value")
            if usable(lic) and ii["width"] >= 1000:
                print(ii["width"], ii["height"], lic, "|", clean(m.get("Artist", {}).get("value"))[:40], "|", p["title"])
        time.sleep(2)


def get_one(spec):
    if isinstance(spec, dict):  # a direct link with its credit written out: url, page, license, artist, title
        return spec["url"], {k: spec.get(k) for k in ("title", "page", "license", "artist")}
    if spec.startswith("openverse:"):
        q, part = spec[len("openverse:"):].split("::")
        d = json.loads(fetch("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(dict(q=q, license="cc0,pdm,by", page_size=20))))
        hit = next((r for r in d.get("results", []) if part in r["foreign_landing_url"]), None)
        if not hit:
            return None
        lic = {"cc0": "CC0", "pdm": "Public domain", "by": "CC BY " + (hit.get("license_version") or "")}[hit["license"]]
        return hit["url"], dict(title=hit.get("title"), page=hit["foreign_landing_url"], license=lic, artist=hit.get("creator"))
    d = commons(dict(titles=spec, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=2000))
    page = list(d["query"]["pages"].values())[0]
    if "imageinfo" not in page:
        return None
    ii = page["imageinfo"][0]
    m = ii["extmetadata"]
    g = lambda k: clean(m.get(k, {}).get("value"))
    return ii.get("thumburl") or ii["url"], dict(title=spec, page=ii["descriptionurl"], license=g("LicenseShortName"), artist=g("Artist"))


def get(want_file, out):
    want = json.load(open(want_file, encoding="utf-8"))
    os.makedirs(out, exist_ok=True)
    cred_file = os.path.join(out, "credits.json")
    cred = json.load(open(cred_file, encoding="utf-8")) if os.path.exists(cred_file) else {}
    for name, spec in want.items():
        dst = os.path.join(out, name + ".jpg")
        if name in cred and os.path.exists(dst):
            continue
        found = get_one(spec)
        if not found:
            print("MISSING", name, spec)
            continue
        url, meta = found
        if not usable(meta["license"]):
            print("SKIP (licence)", meta["license"], spec)
            continue
        time.sleep(3)  # be polite to the host
        try:
            data = fetch(url)
        except OSError as e:
            print("FAILED", name, e)
            continue
        open(dst, "wb").write(data)
        cred[name] = meta
        json.dump(cred, open(cred_file, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        print("ok", name, meta["license"], "|", meta["artist"])
    with open(os.path.join(out, "CREDITS.md"), "w", encoding="utf-8") as fh:
        fh.write("| File | Licence | Author | Source |\n|---|---|---|---|\n")
        for name, m in cred.items():
            fh.write(f"| {name}.jpg | {m['license']} | {m['artist']} | {m['page']} |\n")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "search":
        search(sys.argv[2:])
    elif len(sys.argv) == 4 and sys.argv[1] == "get":
        get(sys.argv[2], sys.argv[3])
    else:
        print(__doc__)
