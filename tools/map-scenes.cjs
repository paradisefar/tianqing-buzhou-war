// Render map selection cards in the game's own WebGL renderer.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1024,height:692}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e);console.error(e)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){console.error(m.text().slice(0,900));errors.push(m.text())}});
  await p.goto(process.argv[2]||'http://127.0.0.1:18540/v51/');
  await p.evaluate(async()=>{mapID=0;startGame();dialog='freeze';world.draw();await Patina.ready();
   if(Patina.status.loaded!==9)throw Error('Missing map textures')});
  const shots=[[2150,1350,1.19],[1840,1150,1.06],[1890,1020,1.08],[2090,1030,1.19],
    [1770,1210,1.02],[1860,1170,1.31],[1550,1010,1.01],[1850,1130,1.13]];
  for(const [id,[x,y,z]] of shots.entries()){
   const data=await p.evaluate(({id,x,y,z})=>{
    mapID=id;startGame();dialog='freeze';wide=true;view.z=z;tilt=.63;orbit=.55;
    center(x,y);world.draw();
    const picture=document.createElement('canvas');picture.width=496;picture.height=248;
    const ctx=picture.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(world.renderer.domElement,0,0,496,248);
    return picture.toDataURL('image/webp',.87).split(',')[1]
   },{id,x,y,z});
   if(errors.length)throw Error('Unable to render region '+id);
   fs.writeFileSync('dist/v51/art/region-'+id+'.webp',Buffer.from(data,'base64'));
   console.log(id,data.length)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
