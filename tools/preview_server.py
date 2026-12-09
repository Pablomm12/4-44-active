"""Local design preview. Only serves the preview and catalog assets."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import json
import urllib.request
import urllib.error

ROOT = Path(__file__).resolve().parents[1] / 'web'
STORE = 'https://tienda3.tiendascrezcapay.com'
STORE_GET = {'cart', 'catalog', 'config'}
STORE_POST = {'cart/add-item', 'cart/update-item', 'cart/remove-item', 'cart/update-customer', 'cart/select-shipping-rate', 'checkout'}

class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        self.serve_preview(send_body=True)

    def serve_preview(self, send_body):
        path = unquote(urlsplit(self.path).path)
        if path.startswith('/store-api/'):
            self.proxy_store(path[len('/store-api/'):], send_body=send_body)
            return
        public_files = ('/', '/index.html', '/productos.json', '/marca/logo-4-44-active-instagram.jpg', '/videos/hero/ai_generated_hero.mp4', '/videos/hero/poster.jpg')
        allowed = path in public_files or path.startswith(('/css/', '/js/', '/imagenes/'))
        resolved = (ROOT / path.lstrip('/')).resolve()
        if not allowed or not resolved.is_relative_to(ROOT) or (resolved.is_dir() and path != '/'):
            self.send_error(404)
            return
        if path.endswith('.mp4') and resolved.is_file():
            size = resolved.stat().st_size
            start, end = 0, size - 1
            requested = self.headers.get('Range')
            if requested:
                match = re.fullmatch(r'bytes=(\d*)-(\d*)', requested)
                if not match or not any(match.groups()):
                    self.send_error(416)
                    return
                first, last = match.groups()
                if first:
                    start = int(first)
                    end = min(int(last), end) if last else end
                else:
                    start = max(0, size - int(last))
                if start >= size or start > end:
                    self.send_response(416)
                    self.send_header('Content-Range', f'bytes */{size}')
                    self.end_headers()
                    return
            self.send_response(206 if requested else 200)
            self.send_header('Content-Type', 'video/mp4')
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Length', str(end - start + 1))
            if requested:
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            self.end_headers()
            if send_body:
                try:
                    with resolved.open('rb') as video:
                        video.seek(start)
                        remaining = end - start + 1
                        while remaining > 0:
                            chunk = video.read(min(65536, remaining))
                            if not chunk:
                                break
                            self.wfile.write(chunk)
                            remaining -= len(chunk)
                except (BrokenPipeError, ConnectionResetError):
                    pass
            return
        if send_body:
            super().do_GET()
        else:
            super().do_HEAD()

    def do_HEAD(self):
        self.serve_preview(send_body=False)

    def do_POST(self):
        path = urlsplit(self.path).path
        if not path.startswith('/store-api/'):
            self.send_error(404)
            return
        self.proxy_store(path[len('/store-api/'):], post=True)

    def proxy_store(self, endpoint, post=False, send_body=True):
        if endpoint not in (STORE_POST if post else STORE_GET):
            self.send_error(404)
            return
        if post and self.headers.get('Origin') not in (None, 'http://localhost:4444', 'http://127.0.0.1:4444'):
            self.send_error(403)
            return
        body = None
        if post:
            try:
                length = int(self.headers.get('Content-Length', 0))
                if not 0 < length <= 65536:
                    raise ValueError('Invalid body')
                body = self.rfile.read(length)
                if not isinstance(json.loads(body), dict):
                    raise ValueError('JSON object required')
            except (ValueError, json.JSONDecodeError):
                self.send_error(400)
                return
        target = STORE + ('/wp-admin/admin-ajax.php?action=active444_' + endpoint if endpoint in ('catalog', 'config') else '/wp-json/wc/store/v1/' + endpoint)
        headers = {'Accept': 'application/json', 'User-Agent': '4.44ActivePreview/1.0', 'Cache-Control': 'no-cache'}
        if body:
            headers['Content-Type'] = 'application/json'
        if self.headers.get('Cart-Token'):
            headers['Cart-Token'] = self.headers['Cart-Token']
        try:
            try:
                response = urllib.request.urlopen(urllib.request.Request(target, data=body, headers=headers), timeout=95 if endpoint=='checkout' else 25)
            except urllib.error.HTTPError as error:
                response = error
            with response:
                payload = response.read()
                self.send_response(response.status)
                self.send_header('Content-Type', response.headers.get('Content-Type', 'application/json'))
                self.send_header('Cache-Control', 'no-store')
                self.send_header('Content-Length', str(len(payload)))
                for header in ('Cart-Token', 'Nonce'):
                    if response.headers.get(header):
                        self.send_header(header, response.headers[header])
                self.end_headers()
                if send_body:
                    self.wfile.write(payload)
        except (urllib.error.URLError, TimeoutError):
            payload = b'{"code":"store_unavailable","message":"No pudimos confirmar la respuesta de la tienda."}'
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            if send_body:
                self.wfile.write(payload)

if __name__ == '__main__':
    print('4.44 Active preview: http://localhost:4444', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 4444), PreviewHandler).serve_forever()
