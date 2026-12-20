'use strict';
// With no URL this starts a disposable R6-style server and tests publishing.
// Supplying a URL selects draft-only checks. Never sign in to a remote site.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {TQBalance:B}=require('../dist/v51/war.js');
const keys=['move','attack','cooldown','windup','mouse','edge'].map(k=>'rate.'+k);
const initial=[2,2,.5,.5,1,1.25],target=[1.5,1.6,.75,.75,1.5,2];
const remote=process.argv[2],base=remote||'http://127.0.0.1:18559/v51/';
let dir,server,b;
async function run(){
 if(!remote){
  dir=fs.mkdtempSync(require('node:os').tmpdir()+'/tq-rates-');
  const values={'e.cap':200};
  for(const k in B.fields)if(B.rateKey(k))values[k]=B.base[k]*(B.rateKey(k)==='rate.move'?2:.5);
  fs.writeFileSync(dir+'/v6.json',JSON.stringify({id:6,values,at:1,kind:'publish',note:'uniform'}));
  server=spawn(process.execPath,['server/local.cjs'],{env:{...process.env,PORT:18559,TQ_DATA:dir,TQ_DEDICATED:'1',TQ_DATABASE:'',TQ_PUBLISH:'0'}});
  server.stderr.pipe(process.stderr);
  await new Promise((ok,fail)=>{
   server.stdout.on('data',data=>{if(String(data).includes('tq51 ready'))ok()});
   server.once('exit',()=>fail(Error('local server quit')))
  })
 }
 b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const ctx=await b.newContext({viewport:{width:1280,height:800}}),errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)}));
 const p=await ctx.newPage(),tap=s=>p.click(s),ready=()=>p.evaluate(()=>UI51.ready);
 const input=k=>p.locator('#globalForm [data-key="'+k+'"]');
 const data=()=>p.locator('#globalForm [data-key]').evaluateAll(a=>a.map(el=>+el.value));
 const check=()=>p.evaluate(()=>[UI51.live.id,document.querySelector('#publish').disabled,document.querySelectorAll('#rateUnit option').length]);
 p.setDefaultTimeout(65000);
 await p.goto(base+'studio/#rates');await ready();
 const revision=await p.evaluate(()=>UI51.live.id);
 assert(revision>0);
 assert.deepEqual(await check(),[revision,true,24]);
 assert.deepEqual(await data(),initial);
 if(process.env.TQ_RATES_SCREEN){
  await p.setViewportSize({width:1370,height:860});await p.waitForTimeout(260);
  await p.screenshot({path:process.env.TQ_RATES_SCREEN,quality:93,fullPage:true});
  await p.setViewportSize({width:1280,height:800})
 }
 await p.setViewportSize({width:390,height:844});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.setViewportSize({width:1280,height:800});
 await tap('#neutralRates');assert.deepEqual(await data(),Array(6).fill(1));
 await tap('#gUndo');assert.deepEqual(await data(),initial);
 const slide=p.locator('[data-slider="rate.move"]');
 await slide.press('ArrowRight');assert.equal(await input(keys[0]).inputValue(),'2.05');
 await tap('#gReset');assert.deepEqual(await data(),initial);
 await p.selectOption('#rateUnit','218');await p.selectOption('#rateUnit','1');
 for(const [i,key] of keys.entries()){await input(key).fill(String(target[i]));await input(key).blur()}
 assert.deepEqual(await data(),target);
 assert.deepEqual(await p.locator('[data-slider]').evaluateAll(a=>a.map(el=>+el.value)),target);
 assert.deepEqual(await p.locator('.rateTable tbody td:last-child').allTextContents(),['108','2.5 秒','12 秒','0.5 秒','150 像素','2×']);
 await tap('#gDiff');assert.equal(await p.locator('#box .row').count(),6);await tap('#close');
 await p.reload();await ready();assert.deepEqual(await data(),target);
 await tap('[data-page="edit"]');
 assert.equal(await p.inputValue('[data-key="u.1.speed"]'),'72');
 assert.match(await p.innerText('#form'),/实战 108/);
 await tap('[data-tab="s"]');assert.match(await p.innerText('#form'),/实战 12 秒/);
 await tap('[data-page="global"]');
 console.log('PASS direct entry, clean rates, mobile width, 24 choices, reset, slider, undo, six diffs, stats and draft persistence');
 const [g]=await Promise.all([ctx.waitForEvent('page'),tap('#gTry')]);
 g.setDefaultTimeout(70000);
 await g.waitForFunction(()=>typeof game!=='undefined'&&game?.frame>0);
 assert.deepEqual(await g.evaluate(()=>{
  render=()=>{};viewport();
  const u=game.own(0,1)[0];return [u.speed,u.period*PACE,arts[1].cd*PACE,arts[1].wind/5,game.splitSkills,Rules51.preview]
 }),[108,2.5,12,.5,true,true]);
 const edge=await g.evaluate(()=>{
  const r=canvas.getBoundingClientRect();
  resetEdge();orbit=0;view.z=1.4;center(2160,1350);
  canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',clientX:r.left+1,clientY:r.top+r.height/2}));
  const ref=clamp(Math.min(innerWidth,innerHeight*1.7)*.94,640,1370)*Math.abs(edgeMotion.dx)/60;
  scrollEdges(performance.now(),1/60);resetEdge();return +((2160-view.x)*view.sx/ref).toFixed(4)
 });
 assert.equal(edge,2);
 await g.evaluate(async()=>{await document.documentElement.requestFullscreen();center(2160,1350)});
 await g.waitForSelector('#pointerFence');await g.mouse.click(640,340);await g.waitForFunction(()=>lockedCursor());
 const pos=()=>g.evaluate(()=>{const r=$('fieldPointer').getBoundingClientRect();return [r.x,r.y]});
 const start=await pos();await g.mouse.move(736,360,{steps:4});const end=await pos();
 assert(Math.abs(end[0]-start[0]-144)<=2&&Math.abs(end[1]-start[1]-30)<=2,JSON.stringify([start,end]));
 await g.close();
 console.log('PASS real draft units, 1.5x locked mouse delta, first-frame 2x edge pan');
 if(!remote){
  await tap('#publish');await p.fill('#owner',fs.readFileSync(dir+'/studio.key','utf8').trim());await tap('#proceed');
  await p.fill('#note','rates');await tap('#proceed');await p.waitForFunction(()=>UI51.live.id===7);
  const read=async()=>await (await ctx.request.get(new URL('/api/51/current',base).href)).json();
  assert.deepEqual((await read()).values,{'e.cap':200,...Object.fromEntries(keys.map((k,i)=>[k,target[i]]))});
  await tap('[data-page="history"]');await tap('#historyRows .jade');await tap('#proceed');
  await p.waitForFunction(()=>UI51.live.id===8);await tap('[data-page="global"]');
  assert.deepEqual(await data(),initial);assert.equal(Object.keys((await read()).values).length,97);
  console.log('PASS local publish of six rates and rollback to legacy per-unit rules')
 }
 assert.deepEqual(errors,[])
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await b?.close();server?.kill();
 if(dir)fs.rmSync(dir,{recursive:true,force:true})
});
