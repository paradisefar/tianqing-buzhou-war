"""Produce a self-contained Windows x64 release. Pass the official Node distribution and SHA256SUMS."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import sys

root=Path(__file__).resolve().parents[1]
node,sums=map(Path,sys.argv[1:])
name='node-v24.24.0-win-x64'
if node.name!=name+'.zip' or sha256(node.read_bytes()).hexdigest()+'  '+node.name not in sums.read_text().splitlines():
    raise ValueError('Expected official Node v24.24.0 win-x64 ZIP and matching checksum list')
out=root/'build/Tianqing-v5.1-win-x64.zip'
out.parent.mkdir(exist_ok=True)
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=7) as z, ZipFile(node) as n:
    for file in ['node.exe','LICENSE']:
        z.writestr('runtime/'+file,n.read(name+'/'+file))
    for d in ['dist/v51','server/compat41','server/node_modules/ws']:
        for f in sorted((root/d).rglob('*')):
            if f.is_file() and f.name!='rules.json':
                z.write(f,f.relative_to(root))
    for file in ['main.cjs','local.cjs','static.cjs','control.cjs','package.json','package-lock.json']:
        z.write(root/'server'/file,'server/'+file)
    for file in ['war.js','wire.js','authority.js','kernel.js']:
        z.write(root/'dist/v3'/file,'dist/v3/'+file)
    z.writestr('Start.cmd','\r\n'.join([
        '@echo off','cd /d "%~dp0"','set "PORT=18551"','set "TQ_PUBLISH="','set "TQ_DATABASE="','set "TQ_DATA="',
        'start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:18551/v51/studio/"',
        'runtime\\node.exe server\\local.cjs','pause','']))
    z.writestr('使用说明.txt',("""天倾 v5.1 Beta 1 · 造化工坊

解压到自己可写的目录后，Windows x64 双击 Start.cmd，保持命令窗口开启。
本机游戏    http://127.0.0.1:18551/v51/
本机工坊    http://127.0.0.1:18551/v51/studio/

首次启动会在 build/local51/studio.key 生成本机管理密钥，使用记事本打开。切勿对外分享。
本机发布与回滚只影响这台电脑。在本机导出 JSON 草稿后，可在云端工坊里导入。
云端发布需要单独的项目管理密钥。对外联网对战请打开云端游戏。
云端游戏    https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/
云端工坊    https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/studio/

数值设计可编辑兵种、战技、克制、科技树与经济。全局控制可编辑人口、建筑、对局与首页。
试炼对比已发布版与草稿，运行耗时随场次和规模增长。
关闭窗口即停止本机服务。升级前请备份 build/local51 和导出的草稿，不要把密钥上传到公开位置。
macOS 或 Linux 可在本目录使用 Node.js 22 或 24 运行 node server/local.cjs。

项目源代码    https://github.com/paradisefar/tianqing-buzhou-war/tree/v5.1
第三方授权见 runtime/LICENSE、server/node_modules/ws/LICENSE 以及 dist/v51 下的 LICENSE 和 CREDITS 文件。
""").encode('utf-8-sig'))
print(out.name,out.stat().st_size,sha256(out.read_bytes()).hexdigest())
