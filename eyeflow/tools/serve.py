"""Static file server for the EyeFlow demo.

Why this exists instead of `python -m http.server`:

1. The stock server is SINGLE-THREADED. It finishes one request before it
   begins the next. That is fine for a handful of small files and wrong
   here: the vendored MediaPipe runtime is ~19 MB of wasm plus a 3.76 MB
   model, and while one of those is in flight every other request on the
   page is queued behind it. Under the test suite this surfaced as
   navigation timeouts. In a live demo it would surface as a camera gate
   that simply hangs, which is the worst possible moment for it.

2. The demo is edited right up to the last minute, and a stale stylesheet
   or module served from cache is indistinguishable from a bug. Documents,
   styles and scripts are therefore sent with no-store, while the large,
   never-changing vendor payloads are allowed to cache for the session --
   re-downloading 23 MB on every reload would be its own kind of slow.

Usage:  python tools/serve.py [port]        (default 5501)
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import sys

DEFAULT_PORT = 5501
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Big, immutable, and expensive to re-fetch: let the browser keep them.
CACHEABLE = (".wasm", ".task", ".data", ".binarypb", ".woff2", ".woff")


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.split("?", 1)[0]
        if path.lower().endswith(CACHEABLE):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        """Stay quiet about successful requests; the console is for problems."""

    def log_error(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


def main():
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            sys.exit("usage: python tools/serve.py [port]")

    handler = partial(Handler, directory=ROOT)
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        print("EyeFlow is being served from %s" % ROOT)
        print("  Overview       http://127.0.0.1:%d/index.html" % port)
        print("  Recipe reader  http://127.0.0.1:%d/recipe.html" % port)
        print("  Test lab       http://127.0.0.1:%d/lab.html" % port)
        print("  Measurement    http://127.0.0.1:%d/fitts.html" % port)
        print("\nLeave this window open while you demo. Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
