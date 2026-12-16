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
  await p.goto(process.argv[2]||'http://127.0.0.1:18541/v41/');
  await p.click('#trial');
  const result=await p.evaluate(()=>{
   dialog='hold';
   while(game.over<0&&game.frame<2600)advance();
   if(game.over<0)throw Error('crossing did not finish');
   ending();
   return {frame:game.frame,win:game.over,summary:document.querySelector('.report41').innerText};
  });
  console.log(result);assert.match(result.summary,/格挡/);
  assert.equal(await p.locator('#toast').isVisible(),false);
  await shot('report41');
  await p.click('#replay');
  const replay=await p.evaluate(()=>{
   dialog='hold';while(game.over<0&&game.frame<2600)advance();
   return {frame:game.frame,win:game.over}
  });
  assert.equal(replay.frame,result.frame);assert.equal(replay.win,result.win);assert.deepEqual(errors,[]);
  console.log('PASS crossing debrief, replay')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
