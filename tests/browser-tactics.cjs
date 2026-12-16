// Optional UI integration test. Run a static server in dist/ as for browser-site.cjs.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2] || 'http://127.0.0.1:18540/v41/');
assert(['127.0.0.1','localhost'].includes(base.hostname));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME, args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.goto(base.href);await p.waitForSelector('#begin');
  const results=await p.evaluate(()=>{
   // The UI is exercised with real War instances and manual deterministic ticks.
   // Suppressing the 3D drawing loop keeps this suite independent of the GPU.
   render=()=>{};
   const all=new Set(),icons=new Set();
   let rows=0, plans=0;
   const check=(ok,t)=>{if(!ok)throw Error(t)};
   const select=q=>document.querySelector(q);
   const key=(key,shiftKey=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{key,shiftKey}));
   for(let f=0;f<3;f++){
    faction=f;opponent=(f+1)%3;startGame();game.lab=true;
    const side=game.sides[me],h=side.hq;
    const units=recruits.map(k=>game.add(me,k,h.x+80,h.y+110));
    game.vision();pick(units);
    const size=chosen.length;
    check(skillRail.children.length===9,'mixed skill count '+f);
    for(const u of units){
      const d=arts[codeOf(u)],slot=select('[data-cast="'+u.k+'"]');
      check(slot.querySelector('b').textContent===d.name,'skill label '+d.name);
      skillTip(u.k,slot);
      check($('skillInfo').textContent.includes(d.combo),'combo tip '+d.name);
      const path=slot.querySelector('svg path');
      check(path.getTotalLength()>10,'invalid icon '+d.name);
      icons.add(path.getAttribute('d'));all.add(d.name);
      if(d.target!=='自'){
        slot.click();
        check(ability==='skill'&&skillActor().k===u.k,'activate '+d.name);
        check(chosen.length===size,'selection changed');
        slot.click();check(!ability,'cancel '+d.name)
      }
    }
    $('path4').click();
    check(select('.roots4').children.length===3,'opening options');
    select('[data-path="'+f+'"]').click();
    check(side.path===f,'opening not applied');
    side.steps=paths[f].total;refresh();
    select('[data-path="3"]').click();check(side.perk===0,'perk not applied');
    plans+=document.querySelectorAll('[data-plan]').length;
    if(f===0){
     select('[data-plan="0"]').click();$('planGo').click();
     check(planCursor===1,'accepted scout command');
     $('planGo').click();check(ability==='build'&&buildK===5,'building placement step');
     check(planCursor===1,'preview cannot advance the plan');setMode('');
     $('planQuit').click()
    }
    buildDock(2);$('cmd7').click();
    rows+=document.querySelectorAll('[data-study]').length;
    let lab=game.add(me,10,h.x+240,h.y-140);
    lab.work=0;side.jade=2000;side.amber=1000;refresh();
    select('[data-study]').click();
    check(lab.q[0]?.branch,'branch not queued');$('close4').click();
    const mixed=game.army(me).slice(0,4);
    const sc=units.find(x=>x.k===6),mage=units.find(x=>x.k===2);
    pick([sc,mage]);key('Q',true);
    check(skillActor()?.k===2,'Shift+Q should switch caster');
    key('D');check(skillActor()?.k===6,'D should target primary');
    if(f===0){
     inputPoint(xy(sc.x+100,sc.y));
     check(sc.wind,'windup absent');
     for(let i=0;i<6;i++)game.tick(0);refresh();
     check($('d4').dataset.state==='follow','follow-up state');
     key('D');inputPoint(xy(sc.x,sc.y+100));refresh();
     check($('d4').dataset.state==='busy','cooldown state')
    }
    pick(mixed);home();
   }
   faction=0;opponent=1;startGame();game.lab=true;rate=0;
   return {abilities:all.size,icons:icons.size,branches:rows,openings:plans}
  });
  assert.deepEqual(results,{abilities:27,icons:27,branches:27,openings:15});
  for(const [width,height] of [[1280,720],[390,844],[812,375]]){
   await p.setViewportSize({width,height});
   await p.click('#path4');await p.waitForSelector('[data-path="0"]');
   const inside=await p.evaluate(()=>{
    const box=$('tree4').getBoundingClientRect();
    return box.left>=0&&box.right<=innerWidth&&$('tree4').scrollWidth<=$('tree4').clientWidth+1
   });
   assert(inside,'panel overflow at '+width);
   await p.click('#close4');
   const visible=await p.evaluate(()=>{
    const a=$('path4').getBoundingClientRect(),b=$('rapid').getBoundingClientRect(),c=skillRail.getBoundingClientRect(),d=$('mini').getBoundingClientRect();
    return c.right<=d.left&&(a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)
   });
   assert(visible,'HUD overlap at '+width)
  }
  assert.deepEqual(errors,[]);
  console.log('OK tactical UI',results,'mixed orders, follow-up, cooldown, research queue, plan progress and three viewports')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
