'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const local='http://127.0.0.1:18551/v51/',base=process.argv[2]||local;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const ctx=await b.newContext({viewport:{width:1440,height:920}}),errors=[];
 ctx.on('page',p=>{p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('console',e=>{if(e.type()==='error')console.log('CONSOLE',e.text().slice(0,148))})});
 const p=await ctx.newPage();p.setDefaultTimeout(90000);
 const edit=async(key,v)=>{const a=p.locator('[data-key="'+key+'"]');await a.fill(''+v);await a.blur()};
 const tap=s=>p.locator(s).first().click();
 fs.mkdirSync('evidence',{recursive:true});
 try{
  await p.goto(base+'studio/');await p.waitForFunction(()=>globalThis.TQBalance&&document.querySelector('#status').textContent.includes(' R')&&!!studio);
  const revision=await p.evaluate(()=>UI51.live.id);
  await edit('u.1.hp',333);await edit('u.1.attack',99);
  assert.match(await p.innerText('#metrics'),/333/);
  await tap('[data-pose="1"]');await tap('[data-pose="0"]');
  await tap('[data-tab="s"]');await edit('s.1.cd',8);
  await tap('[data-tab="t"]');await edit('t.0.jade',25);
  await p.selectOption('#node','W1');await edit('b.W1.time',16);
  await tap('[data-tab="m"]');await edit('m.1.6',3);
  await tap('[data-tab="e"]');await edit('e.jade',888);
  await p.reload();await p.waitForFunction(()=>document.querySelector('[data-key="u.1.hp"]')?.value==='333'&&document.querySelector('#status').textContent.includes(' R'));
  console.log('PASS draft persistence, 3D, seven edited values in all five tabs');
  await p.screenshot({path:'evidence/studio51.jpg',quality:92});
  await tap('[data-page="global"]');await edit('e.cap',180);
  await tap('[data-panel="h"]');await edit('h.4.hp',6789);
  for(let c=0;c<3;c++){
   await p.selectOption('#gClan',String(c));
   for(const k of [4,5,9,10,11,12]){
    await p.selectOption('#gHouse',String(k));
    assert(await p.locator('[data-key="h.'+(100*c+k)+'.hp"]').isVisible())
   }
  }
  await tap('[data-panel="g"]');await edit('g.magic',45);
  await tap('[data-panel="home"]');await edit('home.title','云起昆仑');await edit('home.notice','造化工坊测试');
  await p.selectOption('[data-key="home.trial"]','0');
  const frame=p.frameLocator('#gFrame');
  await frame.locator('#trial').waitFor({state:'hidden'});
  await frame.getByText('云起昆仑').waitFor({state:'visible'});
  await p.screenshot({path:'evidence/studio-home51.jpg',quality:90});
  await tap('#gDiff');assert.match(await p.innerText('#box'),/云起昆仑/);await tap('#close');
  const [home]=await Promise.all([ctx.waitForEvent('page'),tap('#gTry')]);
  await home.getByText('造化工坊测试').waitFor({state:'visible'});assert(await home.isHidden('#trial'));await home.close();
  console.log('PASS population, 18 building choices, spell cost, live home preview and visibility');
  await tap('[data-page="lab"]');await p.selectOption('#rounds','2');await tap('#run');
  await p.waitForFunction(()=>document.querySelector('#report').textContent.includes('个百分点'));
  console.log('PASS paired simulations',await p.innerText('#report'));
  await p.screenshot({path:'evidence/lab51.jpg',quality:90});
  const [arena]=await Promise.all([ctx.waitForEvent('page'),tap('#sandbox')]);await arena.waitForFunction(()=>typeof game!=='undefined'&&game?.crossing?.arena&&game.frame>0,null,{timeout:95000});
  assert.deepEqual(await arena.evaluate(()=>[game.army(0)[0].max,game.army(0)[0].atk,game.army(0).length]),[333,99,8]);await arena.close();console.log('PASS manual sandbox');
  await tap('[data-page="edit"]');
  const [play]=await Promise.all([ctx.waitForEvent('page'),tap('#play')]);await play.waitForFunction(()=>typeof game!=='undefined'&&game?.frame>0,null,{timeout:95000});
  const sample=await play.evaluate(()=>[game.own(0,1)[0].max,game.sides[0].jade,arts[1].cd,game.cost(0,0).j,study(game,0,'W1',true).sec]);
  assert(sample[0]===333&&sample[1]>=888&&sample[2]===2&&sample[3]===25&&sample[4]===4);
  await play.close();console.log('PASS game preview',sample);
  if(base===local){
   await tap('#publish');await p.fill('#owner',fs.readFileSync((process.env.TQ_DATA||'build/local51')+'/studio.key','utf8').trim());await tap('#proceed');await p.fill('#note','e2e');await tap('#proceed');
   await p.waitForFunction(v=>UI51.live.id===v+1,revision);
   const g=await ctx.newPage();await g.goto(base);await g.click('#begin');await g.click('#start');
   await g.waitForFunction(()=>game?.frame>0,null,{timeout:95000});
   assert.deepEqual(await g.evaluate(()=>[game.own(0,1)[0].max,game.own(0,4)[0].max,val51('e.cap'),val51('g.magic')]),[333,6789,180,45]);
   await tap('[data-page="history"]');await tap('#historyRows .jade');await tap('#proceed');
   await p.waitForFunction(v=>UI51.live.id===v+2,revision);
   assert.equal(await g.evaluate(()=>[game.own(0,1)[0].max,TQBalance.current.id].join(',')),'333,'+(revision+1));
   await g.close();console.log('PASS publish, login, rollback and running-game rule lock')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
