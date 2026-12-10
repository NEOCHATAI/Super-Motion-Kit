"""Append one short, neutral trend note to docs/trend-notes/YYYY-MM.md.

Standard library only. Run from anywhere:
  python skills/trend-hunt/scripts/log_note.py --platform instagram --handle some_page \
      --format "paradox ladder" --hook "impossible rule plus a tiny start" --length 52 \
      --style "3D clay characters" --why "each step has a real comparison"

Guards (the notes are the user's own research log, not a library of other people's work):
  * every text field is limited to 200 characters (the "why" field to 280)
  * no URLs to media files, no download or CDN links, no e-mail addresses, no access tokens
  * nothing is downloaded and nothing is read from the network
"""
import argparse
import datetime as dt
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
NOTES = ROOT / "docs" / "trend-notes"

LIMITS = {"format": 200, "hook": 200, "style": 200, "sound": 200, "tags": 200, "use": 200, "why": 280, "counts": 120}
BAD = [
    (re.compile(r"\.(mp4|mov|webm|m4a|mp3|wav|jpg|jpeg|png|gif)(\?|\b)", re.I), "a media file name or link"),
    (re.compile(r"https?://\S*(cdn|fbcdn|tiktokcdn|cdninstagram|googlevideo)\S*", re.I), "a CDN or download link"),
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"), "an e-mail address"),
    (re.compile(r"(token|sessionid|password|passwd|cookie)\s*[=:]", re.I), "a credential-looking string"),
    (re.compile(r"(oobCode|X-Amz-Signature|Signature=|access_token)", re.I), "a signed URL fragment"),
]
HANDLE = re.compile(r"^@?[A-Za-z0-9._]{1,40}$")


def fail(msg):
    print("refused: " + msg, file=sys.stderr)
    sys.exit(2)


def clean(name, value, limit):
    value = (value or "").replace("\r", " ").replace("\n", " ").replace("|", "/").strip()
    if len(value) > limit:
        fail(f"--{name} is {len(value)} characters; the limit is {limit}. Say it shorter, in your own words.")
    for pattern, what in BAD:
        if pattern.search(value):
            fail(f"--{name} contains {what}. Notes hold short descriptions only.")
    return value


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--platform", required=True, choices=["instagram", "tiktok", "other"])
    ap.add_argument("--handle", required=True, help="public handle of the page, no URL")
    ap.add_argument("--format", required=True, help="e.g. paradox ladder, info shock, myth-bust")
    ap.add_argument("--hook", required=True, help="the SHAPE of the first sentence, in your own words")
    ap.add_argument("--length", type=int, help="seconds, if shown")
    ap.add_argument("--style", default="", help="visual style in a few words")
    ap.add_argument("--sound", default="", help="narration, music type, silent")
    ap.add_argument("--tags", default="", help="caption and hashtag habit, in general")
    ap.add_argument("--why", required=True, help="why it might work (a guess, labelled by the file)")
    ap.add_argument("--use", default="", help="which of our styles/funnel stages could use the idea")
    ap.add_argument("--counts", default="", help="numbers shown on screen, e.g. 'views shown 120K'; stored as unverified")
    ap.add_argument("--seen", default=dt.date.today().isoformat(), help="date seen, YYYY-MM-DD")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    if not HANDLE.match(a.handle):
        fail("--handle must be a plain public handle (letters, digits, dot, underscore), not a link or a name.")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", a.seen):
        fail("--seen must be YYYY-MM-DD.")
    if a.length is not None and not (1 <= a.length <= 600):
        fail("--length is in seconds (1 to 600).")

    fields = {k: clean(k, getattr(a, k), LIMITS[k]) for k in ("format", "hook", "style", "sound", "tags", "why", "use", "counts")}
    handle = a.handle if a.handle.startswith("@") else "@" + a.handle
    ym = a.seen[:7]
    path = NOTES / f"{ym}.md"

    lines = [
        f"### {a.seen} · {a.platform} · {handle}",
        f"- **Format:** {fields['format']}",
        f"- **Hook pattern:** {fields['hook']}",
        f"- **Length:** {str(a.length) + ' s' if a.length else 'not shown'}",
    ]
    if fields["style"]:
        lines.append(f"- **Style:** {fields['style']}")
    if fields["sound"]:
        lines.append(f"- **Sound:** {fields['sound']}")
    if fields["tags"]:
        lines.append(f"- **Caption / hashtag habit:** {fields['tags']}")
    lines.append(f"- **Why it might work (a guess):** {fields['why']}")
    if fields["use"]:
        lines.append(f"- **Could become:** {fields['use']}")
    if fields["counts"]:
        lines.append(f"- **Shown on screen on {a.seen}, unverified:** {fields['counts']}")
    entry = "\n".join(lines) + "\n\n"

    if a.dry_run:
        print(entry)
        return
    NOTES.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        path.write_text(f"# Trend notes {ym}\n\nThe user's own research log. Short, neutral, in our own words. No downloads, no scripts, no copied captions.\n\n", encoding="utf-8")
    with path.open("a", encoding="utf-8") as fh:
        fh.write(entry)
    print(f"added to {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
