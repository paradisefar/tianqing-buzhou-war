'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const WS=require('../server/node_modules/ws');
const legacy=process.env.LEGACY==='1',Stream=require(legacy?'../dist/v3/wire.js':'../dist/v51/wire.js');
const crypto=require('node:crypto');
let child,endpoint=process.env.TQ_WSS;
const origin='https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com';
const code='C'+crypto.randomBytes(5).toString('hex').toUpperCase().slice(1);
const all=new Set();
async function open(create,token){
 const ws=new WS(endpoint,{origin,...(process.env.TQ_PROXY_MODULE?{agent:new (require(process.env.TQ_PROXY_MODULE).HttpsProxyAgent)(process.env.HTTPS_PROXY)}:{})});all.add(ws);
 const codec=new Stream(),o={ws,n:0,seq:0,send(msg){ws.send(JSON.stringify(msg))},command(kind,data={}){
  this.send({op:'cmd',actions:[{seq:++this.seq,kind,round:this.st.round,...data}]})
 }};
 ws.on('open',()=>o.send({op:'join',api:legacy?'tq33':'tq51',code,token,create}));
 ws.on('message',(buf,bin)=>{
  if(bin){o.st=codec.decode(buf);o.n++;return}
  const m=JSON.parse(buf.toString());
  if(m.error)o.error=m.error;
  if(m.seat){o.seat=m.seat;o.seq=m.seat.seq}
 });
 ws.on('error',e=>o.error=e.message);
 const t=setInterval(()=>{if(ws.readyState===1)o.send({op:'ping',time:Date.now()})},900);
 ws.on('close',()=>clearInterval(t));
 await until(()=>o.st||o.error);
 return o
}
async function until(cond){
 for(let i=0;i<400;i++){if(cond())return;await new Promise(r=>setTimeout(r,50))}
 throw Error('timeout '+String(cond))
}
(async()=>{
 if(!endpoint){
  if(!require('node:fs').existsSync('build/cloudrun/main.cjs'))throw Error('Run node tools/stage-server.cjs first');
  child=spawn(process.execPath,['build/cloudrun/main.cjs'],{env:{...process.env,PORT:'0'}});
  child.stderr.pipe(process.stderr);
  endpoint='ws://127.0.0.1:'+await new Promise((resolve,reject)=>{
   child.once('error',reject);child.once('exit',code=>reject(Error('Server stopped with code '+code)));
   child.stdout.once('data',b=>resolve(b.toString().trim().split(' ').at(-1)))
  })+'/duel'
 }
 const a=await open(true);assert(!a.error,a.error);let b=await open(false);assert(!b.error,b.error);
 const c=await open(false);assert(c.error?.includes('两席'),c.error);
 console.log('OK room capacity');
 await until(()=>a.st.room.seats.length===2);
 a.command('pick',{key:'rate',value:1});await until(()=>a.st.room.rate===1&&b.st.room.rate===1);
 for(const p of [a,b])p.command('ready',{on:true,revision:p.st.room.revision});
 await until(()=>a.st.frame>1&&b.st.frame>1);
 for(const p of [a,b]){
  assert.equal(p.st.sides[1-p.seat.side].jade,undefined);
  const u=p.st.people.find(a=>a.s===p.seat.side&&a.k===1);
  p.command('order',{ids:[u.id],pos:{x:2160,y:1350},mode:'move'})
 }
 await until(()=>[a,b].every(p=>p.st.acknowledged.some(c=>c.kind==='order')));
 console.log('OK synchronized play, fog and orders');
 const token=b.seat.token;b.ws.terminate();b=await open(false,token);assert.equal(b.seat.side,1);
 await until(()=>b.st.frame>=45);
 b.command('surrender');await until(()=>a.st.over===0&&b.st.over===0);
 assert(a.st.tape.frames>=45);
 console.log('OK rejoin, delta/keyframe, surrender and replay',a.st.frame,a.n);
 for(const p of [a,b])p.command('again');
 await until(()=>a.st.room&&b.st.room);
 b.command('leaveRoom');await until(()=>a.st.room.seats.length===1);
 a.send({op:'close'});await until(()=>a.ws.readyState===3);console.log('OK rematch and teardown')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const ws of all)ws.terminate();child?.kill()});
