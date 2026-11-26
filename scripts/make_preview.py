"""Build preview.html for trying the page on this computer.

The published page (index.html) is only the page content: claude.ai wraps it
in a small document of its own. This script adds the same wrapper, plus the
stand-in for the hosting and the made-up figures from the dev folder. It also
writes standalone.html: the wrapped page with no stand-in, which keeps its
records and pictures in the browser's own storage.
"""

import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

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
LOCAL_ONLY = (
    '<script src="dev/sample-data.js"></script>\n'
    '<script src="dev/mock-claude.js"></script>\n'
)


def main():
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    if FIRST_SCRIPT not in page:
        sys.exit("index.html no longer loads tools/registry.js first; update this script.")
    plain = page
    page = page.replace(FIRST_SCRIPT, LOCAL_ONLY + FIRST_SCRIPT, 1)
    target = ROOT / "preview.html"
    target.write_text(WRAPPER_START + page + WRAPPER_END, encoding="utf-8")
    print(f"wrote {target.name} ({target.stat().st_size} bytes)")

    # The same page with nothing standing in for Claude: it keeps its records
    # and pictures in the browser's own storage, as it does anywhere outside
    # Claude.
    alone = ROOT / "standalone.html"
    alone.write_text(WRAPPER_START + plain + WRAPPER_END, encoding="utf-8")
    print(f"wrote {alone.name} ({alone.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
