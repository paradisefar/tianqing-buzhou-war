// Integration against a freshly provisioned database or an isolated local server.
// Refuse to replace an existing live configuration.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const WS=require('../server/node_modules/ws');
const base=process.env.TQ_TARGET||'http://127.0.0.1:18551';
const origin=base.startsWith('https://')?'https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com':base;
const sockets=[];
const code=()=>'C'+crypto.randomBytes(5).toString('hex').toUpperCase().slice(1);
function seat(id,create){
 return new Promise((resolve,reject)=>{
  const ws=new WS(base.replace(/^http/,'ws')+'/duel',{origin,handshakeTimeout:16000,...(process.env.TQ_PROXY_MODULE?{agent:new (require(process.env.TQ_PROXY_MODULE).HttpsProxyAgent)(process.env.HTTPS_PROXY)}:{})});
  sockets.push(ws);const timer=setTimeout(()=>reject(Error('seat timeout')),20000);
  ws.on('open',()=>ws.send(JSON.stringify({op:'join',create,code:id,api:'tq51',balance:{id:999,values:{'e.cap':12}}})));
  ws.on('error',reject);ws.on('message',(buf,bin)=>{
   if(bin)return;
   const data=JSON.parse(buf);
   if(data.error||data.seat){clearTimeout(timer);if(data.error)reject(Error(data.error));else resolve(data.seat.balance)}
  })
 })
}
let token;
async function request(route,data,expected=200){
 const headers={Origin:origin};
 if(token)headers.Authorization='Bearer '+token;
 if(data)headers['Content-Type']='application/json';
 const r=await fetch(base+'/api/51/'+route,{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(20000),redirect:'error'});
 const v=await r.json();assert.equal(r.status,expected,route+' '+r.status+' '+(v.error||''));
 assert.equal(r.headers.get('access-control-allow-origin'),origin);
 return v
}
async function main(){
 const a=code(),b=code(),c=code();
 const old=await request('current');assert.deepEqual(old.values,{});
 if(base.startsWith('https://'))assert.equal(old.id,0);
 await request('history',null,401);
 const key=fs.readFileSync(process.env.TQ_OWNER_FILE||'build/local51/studio.key','utf8').trim();
 token=(await request('login',{key})).token;
 assert.deepEqual(await seat(a,true),old);
 const values={'h.4.hp':6312,'e.cap':185,'g.magic':45,'u.1.hp':191,'home.title':'试炼测试','home.trial':0,
  'rate.move':1.5,'rate.attack':1.6,'rate.cooldown':.75,'rate.windup':.75,'rate.mouse':1.5,'rate.edge':2};
 const next=await request('publish',{base:old.id,values,note:'上线前规则隔离检查'});
 try{
  assert.deepEqual(next,{id:old.id+1,values});
  assert.deepEqual(await seat(b,true),next);
  assert.deepEqual(await seat(a,false),old);
  assert.deepEqual(await request('version',{id:next.id}),next);
  await request('publish',{base:old.id,values:{}},409)
 }finally{
  const restored=await request('rollback',{base:next.id,id:old.id});
  assert.deepEqual(restored,{id:old.id+2,values:{}});
  assert.deepEqual(await seat(b,false),next);
  assert.deepEqual(await seat(c,true),restored);
  assert.deepEqual(await request('current'),restored);
  const hist=await request('history');assert.equal(hist.items[0].id,restored.id);
  await request('logout',{});await request('history',null,401)
 }
 console.log('PASS login, publish, conflict, PG or local readback, rollback, logout and 3 room snapshots R'+old.id+'–R'+(old.id+2))
}
main().catch(e=>{console.error(e.message,e.stack.split('\n')[1]);process.exitCode=1}).finally(()=>sockets.forEach(ws=>ws.terminate()))
