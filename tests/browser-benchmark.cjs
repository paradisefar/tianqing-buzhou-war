'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  await p.goto(process.argv[2]||'http://127.0.0.1:18532/v3/');
  await p.click('#benchOpen');await p.click('[data-army="400"]');
  await p.waitForSelector('#benchBar',{timeout:55000});
  await p.waitForFunction(()=>!!window.TQ_RESULT,null,{timeout:85000});
  const result=await p.evaluate(()=>window.TQ_RESULT);
  assert(result.frames>=3&&result.units===400&&result.fps>0);
  console.log('Live in-game benchmark',result);
  await p.screenshot({path:'evidence/test-report.jpg',animations:'disabled'});
  await p.click('#benchBack');await p.waitForSelector('#begin');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
