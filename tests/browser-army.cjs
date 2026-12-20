'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1366,height:820}}),errors=[];
  fs.mkdirSync('evidence',{recursive:true});p.setDefaultTimeout(35000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.goto(process.argv[2]||'http://127.0.0.1:18550/v51/');
  await p.evaluate(()=>{faction=0;opponent=1;startGame();game.lab=true;game.clear=false;view.z=1.15;render();rate=0});
  await p.keyboard.press('F4');await p.click('[data-row41="2"]');
  console.log('read',await p.innerText('#read41'));
  assert.match(await p.innerText('#read41'),/尚未/);
  await p.screenshot({path:'evidence/counsel41.jpg',quality:90});
  await p.click('#take41');assert(await p.evaluate(()=>chosen.every(u=>u.k===2)&&chosen.length===1));
  await p.keyboard.press('z');await p.waitForFunction(()=>skillKinds().length>=3);
  await p.locator('.castSlot').first().click({button:'right'});
  assert.equal(await p.evaluate(()=>skillKinds().length),1);
  await p.keyboard.press('Backquote');assert(await p.evaluate(()=>skillKinds().length>=3));
  console.log('PASS subgroups');
  await p.click('#units41');await p.click('[data-row41="1"]');
  await p.click('#buy41');assert(await p.evaluate(()=>game.own(me,4)[0].q.some(a=>a.k===1)));
  await p.evaluate(()=>{render=()=>{};game.clear=true;const a=game.sides[1].hq;for(let i=0;i<3;i++)game.add(1,7,a.x,a.y);game.vision();game.frame++;refresh()});
  await p.keyboard.press('F4');assert.match(await p.innerText('#read41'),/灵巫/);
  for(const [width,height] of [[1280,720],[960,540],[600,380]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(200);
   for(const k of [1,13,18]){
    await p.click('[data-row41="'+k+'"]');
    assert(await p.isVisible('#match41'));assert.equal(await p.locator('.line41 button').count(),8);
    assert(await p.evaluate(()=>{let a=$('tree4');return a.scrollWidth<=a.clientWidth+3}),'overflow '+width)
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS roster, visibility, counter, live training, three viewports')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
