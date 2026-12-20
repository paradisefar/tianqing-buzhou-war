"""Build the playable archive and editable art packs after Blender and Meshopt checks."""
from pathlib import Path
import hashlib, sys, zipfile
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('build/v5.1')
out.mkdir(parents=True,exist_ok=True)
guide="""天倾 · 山海拓疆 v5.1 先行版
解压整个压缩包，保留目录结构。需要 Python 3.8 或更高版本。
Windows 在解压目录运行 py -3 play.py，也可以双击 启动游戏.cmd。
macOS 或 Linux 运行 python3 play.py。若浏览器未自动打开，复制终端显示的本机网址。
关闭终端或按 Ctrl+C 可以停止本机服务。页面仅监听本机，单机对局无需外网。
在线云端房间请用 https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v51/
千军争渡每方 500 人。1 前卫，2 灵巫，3 北翼，4 南翼。开战约 16 秒时按 F 再点天门附近补天。F3 查看性能。
中渡之战每方 100 人。按 1 到 4 选队，右键行军，A 后左键进攻，D 战技。连续守渡 45 秒或歼灭敌军。
完整模式可经营、升级和训练。首页「性能测试」提供 100 至 1000 人的固定场景和 JSON 导出。
说明和许可见 v5/CREDITS.txt。版本说明见 https://github.com/paradisefar/tianqing-buzhou-war/blob/v5.1/docs/v5.1.md
"""
checks=[]
for name,root,prefix,expected in [('play','dist/v51','v51/',0),('models','models','models/',45),('studio','build','',1),('meshopt','build/optimized','optimized/',45)]:
    root=Path(root)
    target=out/('Tianqing-v5.1-'+name+'.zip')
    files=sorted(p for p in root.rglob('*') if p.is_file()) if name!='studio' else [root/'atelier.blend',root/'bronze.blend',root/'kunlun.blend',root/'kunlun.glb']
    assert sum(p.suffix=='.glb' for p in files)==expected
    with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for p in files:
            z.write(p,prefix+str(p.relative_to(root).as_posix()))
        if name=='play':
            z.write('tools/play4.py','play.py')
            z.writestr('启动游戏.cmd','@echo off\r\ncd /d "%~dp0"\r\npy -3 play.py\r\nif errorlevel 1 pause\r\n')
            z.writestr('游玩说明.txt',guide)
        else:
            z.write('dist/v51/CREDITS.txt','CREDITS.txt')
            z.writestr('说明.txt',{'models':'45 个含内嵌材质、骨架和动作的标准 GLB，可用 Blender 导入。','meshopt':'45 个使用 EXT_meshopt_compression 的 GLB。导入器需支持 Meshopt。Blender 编辑优先使用标准 models 包。','studio':'Blender 4.3.2。atelier.blend 内含四组可编辑模型，bronze.blend 内含高模纹饰和烘焙面。kunlun.blend 和 kunlun.glb 为昆仑观星仪。'}[name])
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        for p in files:
            assert z.read(prefix+str(p.relative_to(root).as_posix()))==p.read_bytes()
    checks.append(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name)
    print(target.name,target.stat().st_size,flush=True)
(out/'SHA256SUMS.txt').write_text('\n'.join(checks)+'\n')
