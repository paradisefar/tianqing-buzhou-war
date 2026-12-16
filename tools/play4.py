"""Launch Tianqing locally. Standard-library Python 3.8+, loopback only."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import webbrowser
root=Path(__file__).resolve().parent
if root.name=='tools':
    root=root.parent/'dist'
root=root/'v41'
if not (root/'index.html').is_file():
    raise SystemExit('Missing v41/index.html. Extract the entire ZIP first.')
class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'application/javascript','.wasm':'application/wasm','.ktx2':'image/ktx2','.webp':'image/webp'}
    def log_message(self,format,*args):
        pass
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root))) as http:
        url='http://127.0.0.1:'+str(http.server_port)+'/'
        print(url,'   Ctrl+C to quit',flush=True)
        webbrowser.open(url)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
