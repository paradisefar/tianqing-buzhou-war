'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const gpu=process.env.GPU==='1',name=process.argv[2]||'v51',label=name+(gpu?'-gpu':'');
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader',...(gpu?['--enable-unsafe-webgpu','--use-vulkan=swiftshader','--enable-features=Vulkan']:[])]});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,380))});
 if(gpu)await p.addInitScript(()=>window.TQ_TEST_WEBGPU=true);
 await p.goto((process.env.ORIGIN||'http://127.0.0.1:18550/')+name+'/'+(gpu?'?gpu=1':''));
 if(name==='v41')await p.addScriptTag({path:'dist/v51/pass.js'});
 await p.evaluate(async()=>{
  mapID=1;faction=0;opponent=1;startGame();dialog='bench';pick([]);
  await Patina.ready();$('hint').hidden=true; pointer=drag=null
 });
 if(gpu)await p.waitForFunction(()=>globalThis.TQE5?.gpuReady,null,{timeout:40000});
 for(const [n,zoom] of (gpu?[[1000,.64]]:[[72,2.9],[1000,.64]])){
 const out=await p.evaluate(async({n,zoom})=>{
  game=new War(0,1,()=>{},3232,1,1,1,true);Pass5.seed(game,n);Motion.step(0);
  view.z=zoom;center(2160,1350);
  for(let i=0;i<5;i++)game.tick(0);
  const raf=()=>new Promise(ok=>requestAnimationFrame(ok));
  const ms=[],frames=[],calls=[],triangles=[];
  for(let i=0;i<15;i++){
   const now=await raf(),t=performance.now();
   render();const cost=performance.now()-t;
   if(i>=4){ms.push(cost);frames.push(now);calls.push(world.renderer.info.render.calls);triangles.push(world.renderer.info.render.triangles)}
  }
  const ds=frames.slice(1).map((v,i)=>v-frames[i]);
  return {n,zoom,sx:view.sx,ms,frames:ds,draws:calls,triangles,stats:world.stats,pbr:Patina.status,mode:globalThis.TQE5?.mode||'v4.1',fps:1000*ds.length/ds.reduce((a,b)=>a+b,0),median:ms.slice().sort((a,b)=>a-b)[5]}
 },{n,zoom});
 console.log(JSON.stringify(out));if(gpu)assert.equal(out.mode,'WebGPU + GL');assert(out.pbr.loaded===9&&out.stats.levels.some(x=>x));
 fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/'+label+'-'+n+'.json',JSON.stringify(out));
 await p.locator('#land').screenshot({path:'evidence/'+label+'-'+n+'.png',timeout:65000});
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
