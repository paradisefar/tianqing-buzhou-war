from pathlib import Path
import base64,json,hashlib,re
from html.parser import HTMLParser
root=Path('dist/v3')
read=lambda p: (root/p).read_text(encoding='utf-8')
assets={p.relative_to(root).as_posix():'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(root.rglob('*.webp'))}
assert len(assets)==52
html=read('index.html').replace('?v=331','').replace('?v=330','').replace('<link rel="stylesheet" href="duel.css">','').replace('<script src="duel.js"></script>','').replace('<title>天倾 · 山海拓疆 v3.3</title>','<title>天倾 · 山海拓疆 v3.3 | 离线单人版</title>').replace('<a id="classic" href="../v0.2/">旧版 v0.2</a>', '')
html=html.replace('<script src="wire.js"></script>','').replace('<script src="cloud.js"></script>','')
html=html.replace('<button id="online" class="red">联网对战</button>', '')
for name in ('hud.css','tactics.css'):
    html=html.replace('<link rel="stylesheet" href="'+name+'">','<style>'+read(name)+'</style>')
html=html.replace('<link rel="preload" href="flood.webp" as="image">','').replace('<link rel="icon" href="art/7.webp">','<link rel="icon" href="data:,">')
html=html.replace('src="title.webp"','src="'+assets.pop('title.webp')+'"')
css=read('art.css').replace('url(flood.webp)','var(--flood-art)')
css=':root{--flood-art:url("'+assets.pop('flood.webp')+'")}\n'+css
html=html.replace('<link rel="stylesheet" href="art.css">','<style>'+css+'</style>')
html=html.replace('<meta charset="UTF-8">','''<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">''')
html=html.replace('<body>', '''<body>
<noscript><div style="position:fixed;inset:0;display:grid;place-items:center;background:#0c191b;color:#fff0cf;z-index:1000;padding:10vw;font-size:18px;line-height:1.8">当前预览器未启用游戏脚本。请下载这个 HTML 文件，用浏览器打开后游玩。</div></noscript>''')
for name in ('three.js','kernel.js','war.js','sculpture.js','drawing.js','legion.js','terrain.js','splendor.js','backdrop.js','mist-gpu.js','meter.js','world.js','example.js','score.js','tutorial.js','app.js','cursor.js','benchmark.js'):
    data=read(name)
    if name=='drawing.js':
        data=data.replace('img.src=url;', 'img.src=embeddedArt[url];')
        data='"use strict";\nconst embeddedArt='+json.dumps(assets,separators=(',',':'))+';\n'+data
    if name=='app.js':
        data=data.replace('''pic=(f,k)=>'<img src="art/'+icon(f,k)+'.webp" alt="">';''','''pic=(f,k)=>'<img src="'+art[icon(f,k)].src+'" alt="">';''')
        assert '.webp' not in data
    assert '</script' not in data
    html=html.replace('<script src="'+name+'"></script>','<script>\n'+data+'\n</script>')
class Audit(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for key,url in attrs:
            if key in ('src','href','poster'):
                assert url.startswith(('data:','#')),(tag,key,url[:80])
Audit().feed(html)
assert all(url.strip('"').startswith('data:') for url in re.findall(r'url\(([^)]*)\)',css))
out=Path('build/Tianqing-v3.html')
out.parent.mkdir(exist_ok=True)
html=html.replace('<head>', '<head>\n<!-- Three.js\n'+read('THREE-LICENSE.txt')+'-->')
out.write_text(html,encoding='utf-8')

print('Embedded WebP files:',html.count('data:image/webp;base64,'),'total bytes',out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
