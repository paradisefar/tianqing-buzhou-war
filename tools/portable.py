"""Pack single-player and invite-by-code into one portable desktop HTML."""
from pathlib import Path
import json
import runpy
import hashlib

single = runpy.run_path(str(Path(__file__).with_name('pack.py')))
read = single['read']
html = single['html']
# A file:// invitation cannot be shared. Copy just the random room code.
duel = read('duel.js')
duel = duel[:duel.index('// Only a static host')] + duel[duel.index("if($('online'))"):]
duel = duel.replace("||location.protocol==='file:'", '')
duel = duel.replace('复制邀请链接','复制房间码').replace('邀请好友一同出战','请好友打开同一版本，输入房间码')
duel = duel.replace('navigator.clipboard.writeText(url.href)', 'navigator.clipboard.writeText(room.code)')
duel = duel.replace('field.value=url.href','field.value=room.code')
duel = duel.replace("history.replaceState(null,'',location.pathname+location.search+'#duel='+code)", "location.hash='duel='+code")
duel = duel.replace("history.replaceState(null,'',location.pathname+location.search)", "location.hash=''")
duel = duel.replace("window.open(location.pathname+'?replay=1'", "window.open(new URL('?replay=1',location.href).href")
worker = read('host-worker.js')
worker = worker.replace("importScripts('kernel.js?v=320','war.js?v=320','authority.js?v=320');",read('kernel.js')+'\n'+read('war.js')+'\n'+read('authority.js'))
assert 'importScripts(' not in worker
online = read('online.js').replace("new Worker('host-worker.js?v=320')", "new Worker(workerSource)")
online = online.replace('const options={debug:0,','const options={debug:0,secure:true,')
worker_code = 'const workerSource=URL.createObjectURL(new Blob(['+json.dumps(worker,ensure_ascii=False)+'],{type:"text/javascript"}));'
def script(source):
    assert '</script' not in source.lower()
    return '<script>\n'+source+'\n</script>'
html = html.replace('离线单人版','便携联机版')
html = html.replace("connect-src 'none';","connect-src wss://*.peerjs.com https://*.peerjs.com; worker-src blob:;")
html = html.replace('</head>', '<style>'+read('duel.css')+'</style>\n<!-- PeerJS\n'+read('PEERJS-LICENSE.txt')+'-->\n</head>')
html = html.replace('<div class="two">','<button id="online" class="red">联网对战</button>\n<div class="two">',1)
html = html.replace('</body>',script(read('wire.js'))+script('const cloudEndpoint=""; function joinCloud(host,code){openInternet(code,"请使用在线版加入云端房间")}')+script(read('peerjs.min.js'))+script(worker_code+'\n'+online)+script(duel)+'</body>')
assert html.count('id="online"') == 1
out=Path('build/Tianqing-v3.2.html')
out.write_text(html, encoding='utf-8')
print('Portable',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
