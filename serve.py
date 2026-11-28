"""Local static demo with a fixed, public-only website capture endpoint."""
import argparse
import json
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import CalledProcessError, run
from urllib.parse import urlsplit
from tools.capture_website import URLS, selections

ROOT = Path(__file__).resolve().parent / 'dist'


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path != '/live-website.json':
            return super().do_GET()
        try:
            records = []
            for url in URLS:
                response = run(['curl', '--fail', '--location', '--silent', '--show-error',
                                '--max-time', '8', url], capture_output=True, text=True, check=True)
                records.append({'url': url, 'capturedAt': datetime.now(timezone.utc).isoformat(),
                                'pages': selections(url, response.stdout)})
            payload = json.dumps(records, ensure_ascii=False).encode()
        except (OSError, ValueError, RuntimeError, CalledProcessError):
            self.send_error(503, 'Live public website unavailable')
            return
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--port', type=int, default=4174)
    port = args.parse_args().port
    print(f'Traceway running at http://127.0.0.1:{port}/', flush=True)
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
