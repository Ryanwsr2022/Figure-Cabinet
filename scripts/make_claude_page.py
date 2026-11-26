"""Make the forms of the page that are not kept as files of their own.

index.html is the page as anyone can open it. Two other forms are made from it:

  dev/claude/index.html   the page as Claude publishes it. claude.ai wraps a
                          page in a small document of its own, so this holds
                          only what goes inside one, and it takes its fonts
                          from Google Fonts, which claude.ai allows.
  preview.html            that page, wrapped the way claude.ai wraps it, with
                          a stand-in for Claude's storage and made-up figures,
                          for trying that way of running on this computer.

A third, preview-real.html, is made only when dev/real-data.js is there: the
same preview with a copy of a real collection, which is never committed.

    python3 scripts/make_claude_page.py
"""

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

LOCAL_FONTS = '<link rel="stylesheet" href="vendor/fonts/fonts.css">'
GOOGLE_FONTS = (
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    "family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700"
    "&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600"
    '&display=swap">'
)

# The document claude.ai puts round a published page.
WRAPPER_START = (
    '<!doctype html><html><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    "<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);"
    "padding-bottom:env(safe-area-inset-bottom,0px)}"
    "body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}"
    "[hidden]{display:none!important}</style></head><body>\n"
)
WRAPPER_END = "\n</body></html>\n"

FIRST_SCRIPT = '<script src="tools/registry.js"></script>'
STAND_IN = '<script src="dev/{data}"></script>\n<script src="dev/mock-claude.js"></script>\n'


def inside(page):
    """What goes inside a document: the title, the styles, the content."""
    head = re.search(r"<head>(.*?)</head>", page, flags=re.S)
    body = re.search(r"<body>(.*?)</body>", page, flags=re.S)
    if not head or not body:
        sys.exit("index.html has no head or no body; update this script.")
    kept = head.group(1)
    start = kept.find("<title>")
    if start < 0 or LOCAL_FONTS not in kept:
        sys.exit("index.html no longer has the title or the font line this script looks for.")
    return kept[start:].strip("\n").replace(LOCAL_FONTS, GOOGLE_FONTS) + "\n" + body.group(1).strip("\n") + "\n"


def main():
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    part = inside(page)
    if FIRST_SCRIPT not in part:
        sys.exit("index.html no longer loads tools/registry.js first; update this script.")

    target = ROOT / "dev" / "claude" / "index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(part, encoding="utf-8")
    print(f"wrote {target.relative_to(ROOT)} ({target.stat().st_size} bytes)")

    previews = [("preview.html", "sample-data.js")]
    if (ROOT / "dev" / "real-data.js").exists():
        previews.append(("preview-real.html", "real-data.js"))
    for name, data in previews:
        tried = part.replace(FIRST_SCRIPT, STAND_IN.format(data=data) + FIRST_SCRIPT, 1)
        (ROOT / name).write_text(WRAPPER_START + tried + WRAPPER_END, encoding="utf-8")
        print(f"wrote {name}")


if __name__ == "__main__":
    main()
