"""Local stand-in for the page's hosting, for trying the page on this computer.

Serves the figure-cabinet folder, and keeps uploaded pictures the way the
real hosting does: POST /_blob stores a file and answers with its id, and
GET /_blob/<id> serves it back. Uploaded files are also written to dev/out so
they can be looked at. Nothing here is published.
"""

import http.server
import json
import pathlib
import re
import secrets
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "dev" / "out"
BLOBS = {}
EXTENSIONS = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}


def known_blob(blob_id):
    """A picture the published page already holds, when dev/blobs.json says
    which local file it is: {"<id>": "dev/out/name.webp", ...}."""
    listing = ROOT / "dev" / "blobs.json"
    if not listing.exists():
        return None
    name = json.loads(listing.read_text()).get(blob_id)
    target = (ROOT / name) if name else None
    if not target or not target.is_file():
        return None
    kinds = {".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png"}
    return {"type": kinds.get(target.suffix, "application/octet-stream"), "data": target.read_bytes()}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".onnx": "application/octet-stream",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format, *args):
        if "/_blob" in self.path or "/_save" in self.path or (args and str(args[1]) != "200"):
            super().log_message(format, *args)

    def _body(self):
        return self.rfile.read(int(self.headers.get("Content-Length") or 0))

    def _json(self, status, payload):
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        match = re.fullmatch(r"/_blob/([0-9a-f]{32})", self.path.split("?")[0])
        if not match:
            return super().do_GET()
        blob = BLOBS.get(match.group(1)) or known_blob(match.group(1))
        if not blob:
            return self._json(404, {"error": "not found"})
        self.send_response(200)
        self.send_header("Content-Type", blob["type"])
        self.send_header("Content-Length", str(len(blob["data"])))
        self.end_headers()
        self.wfile.write(blob["data"])

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        data = self._body()
        OUT.mkdir(parents=True, exist_ok=True)
        if parsed.path == "/_blob":
            content_type = (self.headers.get("Content-Type") or "").split(";")[0].strip()
            if content_type not in EXTENSIONS or not data:
                return self._json(400, {"code": "unsupported_type"})
            blob_id = secrets.token_hex(16)
            BLOBS[blob_id] = {"type": content_type, "data": data}
            (OUT / f"blob-{blob_id[:8]}.{EXTENSIONS[content_type]}").write_bytes(data)
            return self._json(200, {"id": blob_id, "sizeBytes": len(data), "contentType": content_type})
        if parsed.path == "/_save":
            name = urllib.parse.parse_qs(parsed.query).get("name", [""])[0]
            if not re.fullmatch(r"[A-Za-z0-9_\-]{1,60}\.(png|jpg|webp|json|txt)", name):
                return self._json(400, {"error": "bad name"})
            (OUT / name).write_bytes(data)
            return self._json(200, {"saved": name, "sizeBytes": len(data)})
        return self._json(404, {"error": "not found"})

    def do_DELETE(self):
        match = re.fullmatch(r"/_blob/([0-9a-f]{32})", self.path)
        deleted = bool(match and BLOBS.pop(match.group(1), None))
        return self._json(200, {"deleted": deleted})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"serving {ROOT.name} at http://127.0.0.1:{port}/preview.html", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
