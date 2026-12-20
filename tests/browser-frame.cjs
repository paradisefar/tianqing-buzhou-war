'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']});
 try{
  const p=await b.newPage({viewport:{width:1152,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,190))});
  await p.addInitScript(()=>window.TQ_TEST_WEBGPU=true);
  await p.goto(process.argv[2]||'http://127.0.0.1:18540/v51/');
  await p.click('#begin');await p.click('#start');await p.keyboard.press('F3');
  await p.waitForFunction(()=>$('telemetry').textContent.includes('FPS'),null,{timeout:65000});
  console.log(await p.locator('#telemetry').innerText());
  const status=await p.evaluate(()=>{
   const ids=game.own(me).filter(e=>!e.structure).map(a=>a.id);
   const pos={x:game.start.x+300,y:game.start.y};issue({kind:'order',ids,mode:'move',pos});
   return [!!globalThis.TQKernel,!!navigator.gpu,MistGPU.available,world.renderer.info.render.calls]
  });
  console.log('WASM, WebGPU, fog, calls',status);
  await p.waitForFunction(()=>game.paths.size>0);await p.screenshot({path:'evidence/meter.jpg'});
  if(process.env.REQUIRE_WEBGPU){
   await p.waitForFunction(()=>MistGPU.available&&MistGPU.sparks>0,null,{timeout:60000});
   console.log('WebGPU active, particles',await p.evaluate(()=>MistGPU.sparks))
  }
  await p.click('#quality4');assert(await p.evaluate(()=>low));await p.click('#quality4');assert(await p.evaluate(()=>!low&&Meter.scale===1));
  await p.keyboard.press('F3');assert(await p.locator('#telemetry').isHidden());assert.deepEqual(errors,[]);
  console.log('PASS metering, quality, worker paths')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
