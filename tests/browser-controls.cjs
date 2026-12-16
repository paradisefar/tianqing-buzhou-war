'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const p=await b.newPage({viewport:{width:1280,height:780}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 try{
  p.setDefaultTimeout(20000);
  // Make sure the score timer can run before the UI bundle arrives.
  await p.route('**/app.js*',async route=>{
   await new Promise(done=>setTimeout(done,550));await route.continue()
  });
  await p.goto(process.argv[2]||'http://127.0.0.1:18540/v41/');
  // This suite drives real DOM events. Separate render tests cover the GPU.
  await p.evaluate(()=>{render=()=>{};viewport()});
  await p.click('#begin');await p.click('[data-pick="1"][data-v="7"]');
  assert.equal(await p.locator('.terrain canvas').count(),8);
  await p.screenshot({path:'evidence/eight-maps.jpg',animations:'disabled'});
  await p.click('#start');await p.waitForFunction(()=>playing&&game.frame>=5);
  const stats=await p.evaluate(()=>({map:game.map,rate,time:clock(game.time),s:sound,t:Soundscape.theme,v:Soundscape.voices}));
  console.log(stats);assert.equal(stats.rate,1);assert.equal(stats.map,7);assert(stats.s&&stats.v>0&&stats.t===7);
  const set=()=>p.evaluate(()=>{
   const u=game.own(0,1)[0];pick([u]);
   const r=canvas.getBoundingClientRect();
   for(let x=r.width*.77;x>r.width*.48;x-=10){
    let y=r.height*.6;
    if(!hit(worldPos(x+r.left,y+r.top)))return {x:x+r.left,y:y+r.top}
   }
  });
  const target=await set();await p.mouse.click(target.x,target.y);
  assert(await p.evaluate(()=>chosen.length===0&&recording.log.length===0));
  await set();await p.mouse.click(target.x,target.y,{button:'right'});
  assert.equal(await p.evaluate(()=>recording.log.at(-1)[1].mode),'move');
  await p.keyboard.press('a');await p.mouse.click(target.x,target.y);
  assert.equal(await p.evaluate(()=>recording.log.at(-1)[1].mode),'march');
  await p.evaluate(()=>pick([game.sides[0].hq]));await p.mouse.click(target.x,target.y);
  assert(await p.evaluate(()=>!chosen.length&&recording.log.length===2));
  await p.evaluate(()=>{const enemy=game.own(1,1)[0];game.clear=true;pick([game.own(0,1)[0]]);
   inputPoint(coords(enemy));if(chosen.length||recording.log.length!==2)throw Error('left on enemy');
   pick([game.own(0,1)[0]]);inputPoint(coords(enemy),true);if(recording.log.at(-1)[1].enemy!==enemy.id)throw Error('right on enemy')
  });
  await p.click('#play .audio');assert(await p.evaluate(()=>!sound));await p.click('#play .audio');
  console.log('PASS left clear, right move, A-click, no accidental rally, enemy, music and mute');
  // Exercise Pointer Lock in Chromium instead of assuming the fullscreen flag.
  await p.evaluate(async()=>{await document.documentElement.requestFullscreen();view.z=1.42;center(2160,1350)});
  await p.waitForSelector('#pointerFence');await p.mouse.click(640,390);
  await p.waitForFunction(()=>lockedCursor());console.log('POINTER LOCK');
  await p.mouse.move(640,1,{steps:12});await p.waitForTimeout(350);
  const lock=await p.evaluate(()=>[view.y,document.querySelector('#fieldPointer').getBoundingClientRect().top,canvas.getBoundingClientRect().top]);
  console.log('up',lock);assert(lock[0]<1350&&lock[1]>=lock[2]-2);
  await p.mouse.move(640,280,{steps:4});await p.mouse.click(640,280);
  assert(await p.evaluate(()=>!chosen.length));
  await p.keyboard.press('F8');await p.waitForFunction(()=>!lockedCursor());await p.click('#speed');
  assert(await p.isVisible('#speedMenu'));assert.deepEqual(errors,[]);
  console.log('PASS fullscreen lock, upper edge scroll, click and release')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
