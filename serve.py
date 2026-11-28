"""Local server for the Storycraft visualiser.

Serves the page on http://localhost:8765 (browsers allow mic/webcam on localhost) and
accepts feedback from the page at POST /log, appending it to logs/session-<time>.jsonl.
Only numbers, events and typed notes are logged: never audio or video.
"""
import datetime
import http.server
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
LOGDIR = os.path.join(ROOT, "logs")
os.makedirs(LOGDIR, exist_ok=True)
LOGFILE = os.path.join(LOGDIR, datetime.datetime.now().strftime("session-%Y%m%d-%H%M%S.jsonl"))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_POST(self):
        if self.path != "/log":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", 0))
        if length > 2_000_000:
            self.send_error(413)
            return
        try:
            items = json.loads(self.rfile.read(length))
        except ValueError:
            self.send_error(400)
            return
        if not isinstance(items, list):
            items = [items]
        with open(LOGFILE, "a", encoding="utf-8") as f:
            for item in items:
                f.write(json.dumps(item, ensure_ascii=False) + "\n")
        self.send_response(204)
        self.end_headers()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 8765))
    print(f"Storycraft visualiser: http://localhost:{port}")
    print(f"Feedback log:          {LOGFILE}")
    print("Close this window to stop.")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
