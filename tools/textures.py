"""Fetch the three CC0 surfaces with checksums. Requires Basis Universal 1.16.3."""
import hashlib, json, os, subprocess, urllib.request
from pathlib import Path
cache=Path('build/polyhaven')
cache.mkdir(parents=True, exist_ok=True)
for asset,prefix in [('aerial_grass_rock','moor'),('mossy_rock','stone'),('brown_mud_dry','silt')]:
    req=urllib.request.Request('https://api.polyhaven.com/files/'+asset,headers={'User-Agent':'Tianqing/4.0 (github.com/paradisefar/tianqing-buzhou-war)'})
    with urllib.request.urlopen(req, timeout=45) as response:
        metadata=json.load(response)
    for key,suffix,args in [('Diffuse','color','-q 210'),('nor_gl','normal','-uastc -uastc_level 1 -linear -mip_linear'),('arm','arm','-q 190 -linear -mip_linear')]:
        item=metadata[key]['1k']['jpg']
        fn=cache/(prefix+'-'+suffix+'.jpg')
        if not fn.exists():
            subprocess.run(['curl','-fsSL','--retry','2','--max-time','45',item['url'],'-o',str(fn)],check=True)
        if hashlib.md5(fn.read_bytes()).hexdigest()!=item['md5']:
            raise RuntimeError('Invalid texture: '+str(fn))
        subprocess.run([os.environ.get('BASISU','basisu'),'-file',str(fn),'-mipmap','-max_threads','3','-ktx2',*args.split(),'-output_file','dist/v51/pbr/'+fn.stem+'.ktx2'],check=True)
