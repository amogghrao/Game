"""Loopback-only server for the offline match."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILES = {"/": "index.html", "/style.css": "style.css", "/match.mjs": "match.mjs",
         "/game.mjs": "game.mjs", "/ground.mjs": "ground.mjs",
         "/physics.mjs": "physics.mjs", "/players.mjs": "players.mjs",
         "/three.js": "node_modules/three/build/three.module.min.js",
         "/three.core.min.js": "node_modules/three/build/three.core.min.js"}
TYPES = {".html": "text/html", ".css": "text/css", ".mjs": "text/javascript", ".js": "text/javascript"}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("Host") not in ("localhost:8007", "127.0.0.1:8007"):
            return self.send_error(403)
        name = FILES.get(self.path.split("?")[0])
        if not name:
            return self.send_error(404)
        path = (ROOT / name).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file():
            return self.send_error(404)
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TYPES[path.suffix])
        self.send_header("Content-Security-Policy", "default-src 'self'; connect-src 'none'; frame-ancestors 'none'")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8007), Handler).serve_forever()
