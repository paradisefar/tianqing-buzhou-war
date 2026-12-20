'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820}}),errors=[];
  fs.mkdirSync('evidence',{recursive:true});p.setDefaultTimeout(95000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(-200))});
  const shot=name=>p.screenshot({path:'evidence/'+name+'.jpg',quality:91,animations:'disabled'});
  await p.goto(process.argv[2]||'http://127.0.0.1:18550/v51/');
  for(const [width,height] of [[600,380],[960,540],[1366,820]]){
   await p.setViewportSize({width,height});await shot('home5-'+width);
   console.log(width,await p.evaluate(()=>['pass5','begin','online','trial','atlas'].map(id=>{const a=$(id).getBoundingClientRect();return [id,Math.round(a.y),Math.round(a.bottom)]})))
  }
  // A Studio rule can hide this entry. Exercise the scenario on the test
  // page only, without enabling it on the deployed homepage.
  await p.evaluate(async()=>{await Rules51.ready;document.getElementById('pass5').hidden=false});
  await p.click('#pass5');await p.waitForFunction(()=>game?.crossing?.pass&&game.frame>=3);
  console.log('start',await p.evaluate(()=>[TQE5.worker,game.frame,game.people.length,TQE5.stats()]));
  assert(await p.evaluate(()=>TQE5.worker));await p.keyboard.press('1');await p.keyboard.press('h');
  await p.waitForFunction(()=>recording.log.some(o=>o[1].mode==='hold'));await p.keyboard.press('F3');
  await p.waitForFunction(()=>$('telemetry').textContent.includes('SIMD'));
  await shot('pass5');console.log(await p.innerText('#telemetry'));
  await p.keyboard.press('p');await p.waitForFunction(()=>dialog==='pause');
  await p.waitForTimeout(1200);const tick=await p.evaluate(()=>game.frame);await p.waitForTimeout(650);
  assert.equal(await p.evaluate(()=>game.frame),tick);
  await p.keyboard.press('p');await p.waitForFunction(t=>game.frame>t,tick);
  const replay=await p.evaluate(()=>{
   dialog='hold';let g=game;TQE5.stop();
   const tape=recording;startGame(tape);dialog='hold';
   while(game.frame<g.frame)advance();
   const hash=v=>JSON.stringify(v.people.map(u=>[u.id,u.hp,u.x,u.y]));
   return {frames:game.frame,same:hash(g)===hash(game),commands:tape.log.length}
  });
  console.log('replay',replay);assert(replay.same&&replay.commands);assert.deepEqual(errors,[]);console.log('PASS pass, worker, guard, pause, replay and F3')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
