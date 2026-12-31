"""Loopback-only demo. Only selected fictional pages and bundled assets are served."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import mimetypes, pathlib, urllib.parse
base=pathlib.Path(__file__).resolve().parents[1]
class Demo(BaseHTTPRequestHandler):
    def do_GET(self):
        path=urllib.parse.urlsplit(self.path).path
        if path=='/': path='/tests/inbox.html'
        if path=='/playground/': path='/playground/index.html'
        f=(base/path.lstrip('/')).resolve()
        if not (f.is_relative_to(base/'core') or f.is_relative_to(base/'playground') or f in (base/'tests/inbox.html',base/'tests/admin.html',base/'benchmarks/comparison.csv')) or not f.is_file():
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', {'.mjs':'text/javascript','.wasm':'application/wasm'}.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream'))
        self.send_header('Content-Length',str(f.stat().st_size))
        self.end_headers()
        self.wfile.write(f.read_bytes())
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',8791),Demo) as server:
    print('Chrome rehearsal  http://127.0.0.1:8791/\nModel playground  http://127.0.0.1:8791/playground/\nPress Control-C to close.')
    try:server.serve_forever()
    except KeyboardInterrupt:pass
