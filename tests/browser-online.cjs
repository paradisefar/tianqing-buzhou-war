'use strict';
// Optional integration test. Two isolated storage contexts, a loopback
// PeerServer and real RTCDataChannels. No remote signalling or STUN needed.
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const MAX=90000;
const tencent=process.env.TQ_TEST_TENCENT;
const cloud=process.env.TQ_CLOUD;
const portable=!tencent && process.env.TQ_PORTABLE==='1';
if(tencent)assert(/^https:\/\/[a-z0-9-]+\.webapps\.tcloudbase\.com\/?$/i.test(tencent),'Expected CloudBase web app origin');
// An HTTPS origin must use secure signalling. The published site is opt-in.
const publicSignal=tencent||portable||process.env.TQ_TEST_PUBLIC_SIGNAL==='1';
const turn=process.env.TQ_TEST_LOCAL_TURN==='1';
async function run(){
 const signal=cloud||publicSignal?null:await new Promise(resolve=>require('peer').PeerServer({port:0,host:'127.0.0.1'},resolve));
 const options=signal?{host:'127.0.0.1',port:signal.address().port,path:'/',secure:false,config:{iceServers:[]}}:{};
 if(turn)options.config={iceTransportPolicy:'relay',iceServers:[{urls:'turn:127.0.0.1:35472?transport=tcp',username:'local',credential:'testOnly'}]};
 if(cloud)console.log('Cloud server',cloud);else console.log('Signalling:',publicSignal?'PeerJS public':'local','ICE:',turn?'loopback TCP TURN':publicSignal?'PeerJS defaults':'local');
 const base=path.resolve(__dirname,portable?'../build':'../dist');
 const mime={'.wasm':'application/wasm','.ktx2':'image/ktx2','.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
 const app=tencent?null:createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1/');
  const file=path.resolve(base,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res)
 });
 if(app)await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 const origin=tencent?new URL(tencent).origin:'http://127.0.0.1:'+app.address().port;
 console.log('Origin:',origin);
 const gameURL=origin+(portable?'/Tianqing-v3.3.html':'/v51/');
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[],pages=[];
 try {
  async function open(url){
   const page=await b.newPage({viewport:{width:1030,height:680}});
   await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin});
   await page.addInitScript(opts=>window.TQ_PEER_OPTIONS=opts,options);
   if(cloud&&!tencent)await page.addInitScript(url=>window.TQ_SERVER=url,cloud);
   page.setDefaultTimeout(MAX);
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   page.on('response',r=>{if(r.status()>=400)console.warn(r.status(),r.url())});
   pages.push(page);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>low=true);
   return page
  }
  const host=await open(gameURL);
  await host.click('#online');
  fs.mkdirSync('evidence',{recursive:true});
  await host.screenshot({path:'evidence/online-join.jpg'});
  await host.click(tencent&&!cloud?'#peerRoom':'#openRoom');
  await host.waitForSelector('#privateCode',{timeout:20000});
  const code=await host.innerText('#privateCode');
  assert.match(code,/^[A-F0-9]{10}$/);
  await host.click('#inviteLink');
  await host.waitForFunction(()=>document.querySelector('#inviteLink').textContent==='已复制');
  const invite=await host.evaluate(()=>navigator.clipboard.readText());
  assert.equal(invite,portable?code:gameURL+'#duel='+code);
  console.log('OK create and copy invitation');
  const guest=await open(portable?gameURL:invite);
  if(portable){await guest.click('#online');await guest.fill('#guestCode',invite)}
  assert.equal(await guest.inputValue('#guestCode'),code);
  await guest.click('#enterRoom');
  await guest.waitForSelector('#readyUp',{timeout:25000});
  if(cloud)assert(await guest.evaluate(()=>net.side===1&&net.transport.push&&net.transport.ws.readyState===1));
  else assert.equal(await guest.evaluate(()=>net.side===1&&net.transport.link.dataChannel instanceof RTCDataChannel&&net.transport.link.dataChannel.readyState==='open'),true);
  const both=fn=>Promise.all([host,guest].map(fn));
  if(turn)assert(await guest.evaluate(async()=>{
   const stats=await net.transport.link.peerConnection.getStats();
   const pair=Array.from(stats.values()).find(row=>row.type==='candidate-pair'&&row.state==='succeeded'&&row.nominated);
   return pair && stats.get(pair.localCandidateId).candidateType==='relay';
  }));
  await host.click('[data-pick="1"][data-v="5"]');
  await guest.click('[data-pick="0"][data-v="2"]');
  await both(p=>p.waitForFunction(()=>net.room.map===5&&net.room.seats[1]?.faction===2));
  assert(await guest.isDisabled('[data-pick="1"][data-v="0"]'));
  console.log(cloud?'OK WebSocket and room settings':'OK RTCDataChannel and room settings');
  await host.screenshot({path:'evidence/online-room.jpg'});
  await both(p=>p.click('#readyUp'));
  await both(p=>p.waitForFunction(()=>playing&&game.frame>=3&&dialog===''));
  // On software WebGL the first map shader compilation can temporarily
  // suspend heartbeats. Confirm both clients are ticking before ordering.
  await both(async p=>{
   const start=await p.evaluate(()=>game.frame);
   await p.waitForFunction(n=>game.frame>n && !net.waiting && !dialog && !net.fail, start);
  });
  await both(async p=>{
   const seat=await p.evaluate(()=>{
    if(game.sides[1-me].jade!==undefined)throw Error('enemy resources should be hidden');
    const unit=game.own(me,1)[0],target=game.own(me,2)[0];
    pick([unit]);doSkill();inputPoint(coords(target));
    return [me,faction,game.frame];
   });
   console.log('Issued skill',seat);
  });
  await both(p=>p.waitForFunction(()=>game.acknowledged?.some(cmd=>cmd.kind==='skill')));
  console.log('OK both skill acknowledgements');
  if(cloud){
   await guest.evaluate(()=>{window.oldWS=net.transport.ws;net.transport.ws.close()});
   await guest.waitForFunction(()=>net.transport.ws!==window.oldWS&&net.transport.joined&&net.fail===0&&net.side===1&&!dialog);
  }else{
   await guest.evaluate(()=>net.transport.link.close());
   await guest.waitForFunction(()=>net.transport.link?.open&&net.fail===0&&net.side===1);
  }
  await guest.waitForFunction(()=>game.frame>20);
  console.log('OK guest reconnect');
  await guest.click('#pauseGame');
  await guest.click('#leave');
  await guest.click('#yes');
  await both(p=>p.waitForFunction(()=>dialog==='over'&&game.over===0));
  const [film]=await Promise.all([host.context().waitForEvent('page'),host.click('#replay')]);
  await film.waitForURL(gameURL+'?replay=1',{waitUntil:'domcontentloaded'});
  await film.waitForFunction(()=>replaying&&lastGame.lan&&game.frame>0);
  await film.close();
  console.log('OK surrender, result and replay');
  await both(p=>p.click('#rematch'));
  await both(p=>p.waitForFunction(()=>dialog==='room'&&net.room.seats.every(s=>s.here&&!s.ready)));
  await guest.click('#depart');
  await guest.waitForFunction(()=>!localGame&&!net.active&&dialog==='');
  await host.waitForFunction(()=>net.room.seats.length===1);
  await host.click('#depart');
  await host.waitForFunction(()=>!localGame&&!net.active&&dialog==='');
  assert.deepEqual(errors,[]);
  console.log('OK rematch lobby, guest leave, host close')
 }catch(e){
  for(const p of pages){
   console.error(await p.evaluate(()=>({state:dialog,frame:game?.frame,wait:net.waiting,fail:net.fail,room:!!net.room,ack:game?.acknowledged?.map(a=>a.kind)})).catch(()=>null))
  }
  for(const p of pages)console.error((await p.locator('#panel').innerText({timeout:1000}).catch(()=>'' )).slice(0,200));
  throw e
 }finally{
  await b.close();app?.close();signal?.close()
 }
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
