'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820}}),errors=[];
  fs.mkdirSync('evidence',{recursive:true});p.setDefaultTimeout(65000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-220))});
  const shot=name=>p.screenshot({path:'evidence/'+name+'.jpg',quality:90,animations:'disabled'});
  await p.goto(process.argv[2]||'http://127.0.0.1:18550/v51/');
  await shot('home41');await p.click('#dojo');await shot('dojo41');console.log('menu');
  await p.click('[data-drill="0"]');await p.keyboard.press('h');
  await p.waitForFunction(()=>game.drill?.done);
  console.log('hold',await p.evaluate(()=>[game.drill.parries,game.frame]));
  assert(await p.evaluate(()=>game.drill.win));await shot('score41');
  // Pre-position the real cursor. Capturing a screenshot on a software GPU
  // can take longer than the shot's travel time, so keep it out of this window.
  await p.click('#next41');
  const hit=await p.evaluate(()=>{const q=project({x:1005,y:750}),r=canvas.getBoundingClientRect();return {x:r.x+q.x,y:r.y+q.y}});
  await p.mouse.move(hit.x,hit.y);
  await p.evaluate(()=>document.addEventListener('pointerdown',ev=>{
   if(ev.button===2&&game.drill)window.dodgeAt=[game.frame,game.drill.launched-16]
  },{capture:true,once:true}));
  await p.waitForFunction(()=>game.drill?.launched);
  await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});
  await p.waitForFunction(()=>game.drill.done);
  console.log('order frame and mark frame',await p.evaluate(()=>window.dodgeAt));
  console.log('dodge',await p.evaluate(()=>[game.drill.win,game.drill.actor.hp,game.frame]));
  assert(await p.evaluate(()=>game.drill.win));
  await p.click('#next41');
  const cast=async(x,y)=>{
   await p.keyboard.press('d');
   const q=await p.evaluate(({x,y})=>{const q=project({x,y}),r=canvas.getBoundingClientRect();return {x:r.x+q.x,y:r.y+q.y}},{x,y});
   await p.mouse.click(q.x,q.y)
  };
  await cast(1280,750);
  await p.waitForFunction(()=>game.drill.actor.commits);
  await p.keyboard.press('2');await shot('tide41');await cast(1242,750);
  await p.waitForFunction(()=>game.drill.done);console.log('pull',await p.evaluate(()=>[game.drill.pulled,game.frame]));
  assert(await p.evaluate(()=>game.drill.win));await p.click('#exit41');
  await p.click('#trial');await p.waitForFunction(()=>game?.crossing&&!game.drill&&game.frame>0);await p.keyboard.press('z');await p.waitForFunction(()=>skillKinds().length>=3);
  await p.locator('.castSlot').first().click({button:'right'});
  assert.equal(await p.evaluate(()=>skillKinds().length),1);
  await p.keyboard.press('Backquote');assert(await p.evaluate(()=>skillKinds().length>=3));
  await p.click('#units41');await p.click('[data-row41="2"]');await shot('army41');
  assert.equal(await p.locator('[data-row41]').count(),8);
  await p.click('#take41');assert(await p.evaluate(()=>chosen.length>0&&chosen.every(u=>u.k===2)));
  assert.deepEqual(errors,[]);console.log('PASS school and subgroup commands')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
