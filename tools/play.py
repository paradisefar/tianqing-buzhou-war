"""Serve one portable Tianqing HTML on this computer using Python 3."""
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
filename = 'Tianqing-v3.1.html'
source = here / filename
if not source.exists():
    source = here.parent / 'build' / filename


class Game(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ('/', '/' + filename):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(self.server.game)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(self.server.game)


def main():
    if not source.is_file():
        sys.exit('请将启动脚本和 HTML 放在同一目录。开发环境请先运行 python3 tools/portable.py')
    with ThreadingHTTPServer(('127.0.0.1', 0), Game) as server:
        server.game = source.read_bytes()
        url = 'http://127.0.0.1:%d/' % server.server_port
        print(url, flush=True)
        print('请在本机浏览器打开上方网址。向好友发送游戏内的房间码。按 Ctrl+C 关闭。')
        if '--no-open' not in sys.argv:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
