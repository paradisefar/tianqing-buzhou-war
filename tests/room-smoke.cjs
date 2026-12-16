'use strict';
// Real clock and two independent HTTP clients. Run with node tests/room-smoke.cjs.
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const child=spawn(process.execPath,['lobby.cjs'],{cwd:require('node:path').resolve(__dirname,'..'),stdio:['ignore','pipe','inherit']});
async function main(){
 const {url,room}=await new Promise((resolve,reject)=>{
  let s='';
  const timer=setTimeout(()=>reject(Error('launcher timeout')),4500);
  child.stdout.setEncoding('utf8').on('data',part=>{
   s+=part;let m=s.match(/(http:\/\/127\.0\.0\.1:\d+\/)#([0-9a-f]{10})/);
   if(m){clearTimeout(timer);resolve({url:m[1],room:m[2]})}
  });
  child.once('error',reject)
 });
 for(const file of ['','?replay=1','index.html?ver=3','duel.js','duel.css','app.js?v3','three.js','world.js']){
  const res=await fetch(url+file);assert(res.ok);assert((await res.text()).length>1000)
 }
 for(const path of ['start.cjs?x=1','tests/check.cjs','v0.2/war.js']){
  assert.equal((await fetch(url+path)).status,404);
 }
 const post=async(route,data)=>{
  const r=await fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:url.slice(0,-1)},body:JSON.stringify(data),signal:AbortSignal.timeout(3000)});
  assert.equal(r.status,200);const out=await r.json();assert(!out.error,out.error);return out
 };
 async function client(){
  const seat=await post('join',{room});
  let seq=seat.seq,round=0;
  const ask=async(...cmds)=>{
   const data=await post('sync',{token:seat.token,actions:cmds.map(c=>({...c,seq:++seq,round}))});
   assert.equal(data.seq,seq);round=data.round;return data
  };
  return {ask,seat}
 }
 const pick=(key,value)=>({kind:'pick',key,value});
 const ready=revision=>({kind:'ready',on:true,revision});
 const a=await client();
 assert.equal((await a.ask(pick('faction',2))).room.seats[0].faction,2);
 const b=await client();
 await b.ask(pick('faction',0));
 let st=await a.ask(pick('map',1),pick('mode',1),pick('fog',1),pick('rate',.75));
 assert.deepEqual(st.room,(await b.ask()).room);
 await a.ask(ready(st.room.revision));
 await b.ask(ready(st.room.revision));
 await sleep(220);
 assert((await a.ask()).room.seconds>0);
 const reset=await b.ask(pick('faction',2));
 assert.equal(reset.room.seconds,0);assert(!reset.room.seats.some(p=>p.ready));
 const reconnect=await post('join',{room,token:b.seat.token});
 assert.equal(reconnect.side,1);assert.equal(reconnect.token,b.seat.token);
 await b.ask(ready(reset.room.revision));
 const t=Date.now();await a.ask(ready(reset.room.revision));
 let left,right;const seen=new Set();
 while(Date.now()-t<7800){
  [left,right]=await Promise.all([a.ask(),b.ask()]);
  if(left.people&&right.people)break;
  if(left.room?.seconds)seen.add(left.room.seconds);
  await sleep(145)
 }
 assert(Date.now()-t>=3900);assert(seen.size>=3);
 for(let st of [left,right]){
  assert.deepEqual([st.round,st.rate,st.fog,st.map,st.mode,...st.sides.map(z=>z.f)],[1,.75,1,1,1,2,2]);
  assert(st.people.some(e=>e.s!==st.side))
 }
 assert((await a.ask({kind:'surrender'})).over===1);
 assert((await b.ask({kind:'again'})).room);
 const next=await a.ask({kind:'again'},pick('faction',1));
 assert.deepEqual(next.room.seats.map(p=>p.faction),[1,2]);
 assert(!next.room.seats.some(p=>p.ready));assert.deepEqual(next.room,(await b.ask()).room);
 console.log('OK launcher, HTTP assets, actual two-client countdown, change and re-ready, reconnect, mirrored match, surrender, lobby re-entry')
}
main().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>child.kill());
