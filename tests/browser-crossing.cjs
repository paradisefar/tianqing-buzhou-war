'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
fs.mkdirSync('evidence',{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(100000);
 const errors=[];p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-450));errors.push(m.text().slice(0,90))}});
 await p.goto(process.argv[2]||'http://127.0.0.1:18540/v51/');
 await p.mouse.move(800,600);await p.screenshot({path:'evidence/home4.jpg',quality:90});
 await p.click('#trial');await p.mouse.move(260,255);
 await p.waitForFunction(()=>playing&&game.crossing&&world?.stats?.levels?.length===5);
 console.log('entry',await p.evaluate(()=>[game.frame,game.army(0).length,game.army(1).length,world.stats]));
 await p.keyboard.press('4');await p.waitForFunction(()=>chosen.length&&chosen.every(a=>a.k===18));
 const results=await p.evaluate(async()=>{await Patina.ready();dialog='hold';render();return [Patina.status,world.stats,game.frame]});
 console.log(results);assert.equal(results[0].loaded,9);
 await p.screenshot({path:'evidence/crossing.jpg',quality:92});
 console.log('fight',await p.evaluate(()=>{for(let n=0;n<78;n++)advance();Motion.step(.12);refresh();render();return [game.frame,game.people.length,game.fx.length]}));
 await p.screenshot({path:'evidence/contact.jpg',quality:92});
 assert.deepEqual(errors,[]);console.log('PASS crossing');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
