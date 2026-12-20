'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const hardware=process.env.HARDWARE==="1",full=process.env.FHD==="1";
 const n=+(process.env.ARMY||400);
 require('node:fs').mkdirSync('evidence',{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:!hardware,args:hardware?[]:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage({viewport:full?{width:1920,height:1080}:{width:1280,height:720}});
  const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const url=process.argv[2]||'http://127.0.0.1:18550/v51/';
  await p.goto(url+(full?'?stress='+n+'&full=1':''));
  if(!full){
  await p.click('#benchOpen');await p.click('[data-army="'+n+'"]');
  }
  await p.waitForSelector('#benchBar',{timeout:55000});
  await p.waitForFunction(()=>!!window.TQ_RESULT,null,{timeout:85000});
  const result=await p.evaluate(()=>window.TQ_RESULT);
  assert(result.frames>=3&&result.units===n&&result.fps>0);
  if(full)assert.equal(result.resolution,'1920 × 1080');
  console.log('Live in-game benchmark',result);
  const waiting=p.waitForEvent('download');
  await p.click('#savePerf');const asset=await waiting;
  const data=require('node:fs').readFileSync(await asset.path(),'utf8');
  assert.deepEqual(JSON.parse(data),result);
  require('node:fs').writeFileSync('evidence/browser-'+n+'.json',data);
  await p.screenshot({path:'evidence/test-report.jpg',animations:'disabled'});
  await p.click('#benchBack');await p.waitForSelector('#begin');
  assert.deepEqual(errors,[]);
  if(process.env.CHECK_60==='1')assert.equal(result.stable60,true,'60 FPS gate: at least 100 frames, mean and P99 within 16.67ms')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
