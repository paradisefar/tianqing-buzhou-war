'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(55000);
 try{
  await p.goto(process.argv[2]||'http://127.0.0.1:18556/v51/');
  // Isolate DOM input and view transforms from GPU throughput.
  await p.evaluate(async()=>{await Rules51.ready;render=()=>{};viewport()});
  await p.click('#begin');await p.click('#start');await p.waitForFunction(()=>playing&&game.frame>0);
  const cursor=()=>p.evaluate(()=>getComputedStyle(canvas).cursor);
  assert.equal(await cursor(),'default');
  await p.evaluate(()=>{pick(game.army(me));setMode('march')});assert.equal(await cursor(),'crosshair');
  await p.evaluate(()=>setMode(''));assert.equal(await cursor(),'default');
  const sample=await p.evaluate(()=>{
   const r=canvas.getBoundingClientRect(),out=[];
   const x=r.left+r.width/2,y=r.top+r.height/2;
   orbit=0;view.z=1.4;
   for(const [a,b] of [[r.left+1,y],[r.right-1,y],[x,r.top+1],[x,r.bottom-1],[r.left+1,r.top+1],[r.right-1,r.bottom-1]]){
    resetEdge();center(2160,1350);
    canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:a,clientY:b}));
    const {dx,dy}=edgeMotion;
    const old=clamp(Math.min(innerWidth,innerHeight*1.7)*.94,640,1370)*Math.hypot(dx,dy)/60;
    scrollEdges(performance.now(),1/60);
    const ratio=Math.hypot((view.x-2160)*view.sx,(view.y-1350)*view.sy)/old;
    out.push(+ratio.toFixed(5));
    resetEdge()
   }
   return out
  });
  assert.deepEqual(sample,Array(6).fill(1.25));console.log('PASS first-frame ratios against old full-speed curve',sample);
  await p.evaluate(async()=>{await document.documentElement.requestFullscreen();center(2160,1350)});
  await p.waitForSelector('#pointerFence');await p.mouse.click(640,340);
  await p.waitForFunction(()=>lockedCursor());
  const coords=()=>p.evaluate(()=>{const a=$('fieldPointer').getBoundingClientRect();return [a.x+2,a.y+2]});
  const start=await coords();
  await p.mouse.move(735,360,{steps:4});
  const end=await coords();
  assert(Math.abs(end[0]-start[0]-95)<=2&&Math.abs(end[1]-start[1]-20)<=2,'lost/duplicated movement '+JSON.stringify([start,end]));
  await p.evaluate(()=>pick(game.army(me)));await p.keyboard.press('a');
  await p.waitForFunction(()=>$('fieldPointer').classList.contains('aiming'));
  await p.mouse.click(735,360);
  assert.equal(await p.evaluate(()=>recording.log.at(-1)[1].mode),'march');
  await p.mouse.click(735,360,{button:'right'});
  assert.equal(await p.evaluate(()=>recording.log.at(-1)[1].mode),'move');
  await p.mouse.down();await p.mouse.move(845,440,{steps:4});await p.mouse.up();
  assert(await p.evaluate(()=>drag===null&&!chosen.length));
  const btn=await p.locator('#all').boundingBox();
  const ax=btn.x+btn.width/2,ay=btn.y+btn.height/2;
  await p.mouse.click(ax,ay);
  assert(await p.evaluate(()=>chosen.length===game.army(me).length&&chosen.length>0));
  await p.keyboard.press('F8');await p.waitForFunction(()=>!lockedCursor());
  assert.equal(await cursor(),'default');
  assert.deepEqual(errors,[]);
  console.log('PASS lock relative motion',start,end,'target, right move, drag release, HUD selection, F8 unlock')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
