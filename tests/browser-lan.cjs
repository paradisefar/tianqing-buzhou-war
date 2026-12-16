require('node:fs').mkdirSync('evidence',{recursive:true});
const {chromium}=require('playwright'),{Duel,server}=require('../start.cjs'),assert=require('assert/strict');
(async()=>{
 let d=new Duel(0,0,2),app=server(d);await new Promise(r=>app.listen(0,'127.0.0.1',r));let timer=setInterval(()=>d.tick(),50);
 let b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}),errors=[],tabs=[];
 for(let s=0;s<=1;s++){
 let p=await b.newPage({viewport:{width:1100,height:700}});tabs.push(p);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 await p.goto('http://127.0.0.1:'+app.address().port+'/#'+d.code);
 await p.evaluate(()=>low=true);await p.click('#begin');await p.waitForSelector('#readyUp')
 }
 await tabs[0].screenshot({path:'evidence/lobby.jpg'});await Promise.all(tabs.map(p=>p.click('#readyUp')));
 await Promise.all(tabs.map(p=>p.waitForFunction(()=>playing&&game.frame>=2&&dialog==='',null,{timeout:90000})));
 for(let p of tabs){
 console.log(await p.evaluate(()=>{let e=game.own(me,1)[0],a=game.own(me,2)[0];pick([e]);doSkill();inputPoint(coords(a));return [me,faction,game.frame,net.pending.length,game.people.length]}))
 }
 await Promise.all(tabs.map(p=>p.waitForFunction(()=>game.own(me,1)[0].cool>0,null,{timeout:30000})));
 for(let i=0;i<2;i++)await tabs[i].screenshot({path:'evidence/client'+i+'.jpg'});
 await tabs[1].evaluate(()=>send('surrender'));await Promise.all(tabs.map(p=>p.waitForFunction(()=>dialog==='over')));
 const [replay] = await Promise.all([
  tabs[0].context().waitForEvent('page'),
  tabs[0].click('#replay')
 ]);
 // The popup event may fire before app.js creates the replay state.
 replay.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 await replay.waitForURL('http://127.0.0.1:'+app.address().port+'/?replay=1',{waitUntil:'domcontentloaded'});
 await replay.waitForFunction(()=>replaying && lastGame.lan && game.frame>0, null, {timeout:60000});
 console.log("OK LAN replay in a new tab", new URL(replay.url()).search);
 assert.equal(d.game.over,0);assert.equal(errors.length,0);console.log('OK both browsers cast, surrender, final frame',d.game.frame);clearInterval(timer);app.close();await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
