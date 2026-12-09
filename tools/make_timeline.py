"""words.json + the script's paragraphs -> timeline.json for the HyperFrames collage builders.

usage:  python make_timeline.py voice/words.json script.txt hf/timeline.json [--tail 1.0]
        python make_timeline.py voice/words.json voice/timeline.json hf/timeline.json     (after narrate.py)
script.txt: the spoken script, one paragraph per scene line. [tags] are ignored.
Lines become l01, l02, ... and every word is tagged with its line, which is what W(line, word) looks up.
Check the printed lines: speech-to-text may split or merge words differently from your script.
"""
import argparse
import json
import re

ap = argparse.ArgumentParser()
ap.add_argument("words")
ap.add_argument("script")
ap.add_argument("out")
ap.add_argument("--tail", type=float, default=1.0, help="seconds the film holds after the last word")
a = ap.parse_args()

words = json.load(open(a.words, encoding="utf-8"))
if a.script.endswith(".json"):  # narrate.py already knows where each phrase is: just tag every word with its line
    t = json.load(open(a.script, encoding="utf-8"))
    for w in words:
        mid = (w["s"] + w["e"]) / 2
        w["line"] = min(t["lines"], key=lambda l: max(l["start"] - mid, mid - l["end"], 0))["id"]
    voice = words[-1]["e"]
    json.dump({"voice": voice, "dur": round(voice + a.tail, 2), "lines": t["lines"], "words": words},
              open(a.out, "w", encoding="utf-8"), indent=1)
    print(f"-> {a.out}: {len(t['lines'])} lines, {len(words)} words")
    raise SystemExit(0)
paras = [re.sub(r"\[[^\]]*\]", "", p).strip() for p in open(a.script, encoding="utf-8").read().split("\n")]
paras = [p for p in paras if p]
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
counts = [max(1, len([t for t in p.split() if norm(t)])) for p in paras]
total = sum(counts)

lines, out_words, i, done = [], [], 0, 0
for k, (p, n) in enumerate(zip(paras, counts)):
    done += n
    j = len(words) if k == len(paras) - 1 else max(i + 1, round(done / total * len(words)))
    # prefer to cut at the longest pause near the expected boundary
    if k < len(paras) - 1:
        window = range(max(i + 1, j - 3), min(len(words), j + 4))
        j = max(window, key=lambda x: words[x]["s"] - words[x - 1]["e"], default=j)
    chunk = words[i:j]
    i = j
    if not chunk:
        continue
    lid = f"l{k + 1:02d}"
    lines.append({"id": lid, "start": chunk[0]["s"], "end": chunk[-1]["e"], "text": p})
    out_words += [dict(w, line=lid) for w in chunk]
    print(lid, f"{chunk[0]['s']:6.2f}-{chunk[-1]['e']:6.2f}", " ".join(w["w"] for w in chunk))

voice = words[-1]["e"]
json.dump({"voice": voice, "dur": round(voice + a.tail, 2), "lines": lines, "words": out_words},
          open(a.out, "w", encoding="utf-8"), indent=1)
