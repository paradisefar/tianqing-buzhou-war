'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const dist=path.resolve(process.env.TQ_DIST||'dist/v51');
const server=http.createServer((req,res)=>{
 const p=path.resolve(dist,'.'+new URL(req.url,'http://localhost').pathname);
 if(!p.startsWith(dist+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.wasm':'application/wasm'})[path.extname(p)]||'application/octet-stream');
 fs.createReadStream(p).pipe(res);
});
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const sw=process.env.SW==='1', samples=+(process.env.FRAMES||180);
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:!process.env.SHOW,args:sw?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:[]});
try{
const p=await b.newPage({viewport:{width:+(process.env.WIDTH||1920),height:+(process.env.HEIGHT||1080)}});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
p.setDefaultTimeout(120000);await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');
await p.addScriptTag({content:require('./storm.cjs').populate.toString()});
console.log(await p.evaluate(()=>{
 mapID=1;faction=0;opponent=1;low=false;startGame();dialog='freeze';world.renderer.info.autoReset=false;
 const gl=world.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
 return [document.title,e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL),view.w,view.h]
}));
await p.evaluate(async()=>{await Patina.ready()});
for(const n of (process.env.COUNTS||'100,200,400,500,800,1000').split(',').map(Number)){
 const result=await p.evaluate(async({n,samples})=>{
  game=new War(0,1,()=>{},3232,1,1,0,false);populate(game,n);chosen=[];wide=false;
  view.z=Math.min(1.04,19/Math.sqrt(n));center(2160,1350);
  const rows=[],r=world.renderer;let prev=0;
  // Same number of simulation steps on every machine. Never use the simulation clock for FPS.
  for(let i=-5;i<samples;i++){
   await new Promise(requestAnimationFrame);
   const t=performance.now(); Motion.step(1/60);if((i+5)%3===0)game.tick(0);
   const mid=performance.now();r.info.reset();render();
   if(i>=0)rows.push([t-prev,performance.now()-mid,mid-t,r.info.render.calls,r.info.render.triangles,world.stats.levels.reduce((a,b)=>a+b,0)]);
   prev=t;
  }
  const mean=k=>+(rows.reduce((v,x)=>v+x[k],0)/rows.length).toFixed(2);
  const dt=rows.map(x=>x[0]).sort((a,b)=>a-b);
  return {n,samples,visible:mean(5),calls:mean(3),triangles:mean(4),fps:+(1000/mean(0)).toFixed(2),p99ms:+dt[Math.ceil(dt.length*.99)-1].toFixed(2),submitMs:mean(1),tickMs:mean(2),size:[r.domElement.width,r.domElement.height]}
 },{n,samples});
 assert(result.visible>0);
 console.log(JSON.stringify(result));
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+n+'.jpg',quality:91})
}
assert.deepEqual(errors,[])
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
