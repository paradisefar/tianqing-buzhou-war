'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs');
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
// Load the two immutable rule sets in the simulation worker only. Room lookup
// always uses the negotiated protocol, even on reconnect with the same code.
const protocols=process.env.TQ_DEDICATED==='1'?['tq51']:['tq33','tq41','tq51'];
function rules(version){
 const dir=version==='tq41'?'./compat41/':fs.existsSync(__dirname+'/war.js')?(version==='tq33'?'./classic/':'./'):(version==='tq33'?'../dist/v3/':'../dist/v51/');
 return {balance:require(dir+'war.js').TQBalance,Duel:require(dir+'authority.js'),Stream:require(dir+'wire.js')}
}
const {WebSocketServer}=require(fs.existsSync(__dirname+'/vendor/ws')?'./vendor/ws':'ws');
const origin=process.env.TQ_ORIGIN||'https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com';
const timeout=60000,limit=12;
function clean(a){
 if(!a||typeof a!=='object'||!Number.isSafeInteger(a.seq)||typeof a.kind!=='string')throw Error();
 const cmd={};
 for(const k of ['seq','round','id','i','k','revision','target','producer','enemy','mine','form','value'])
  if(Number.isFinite(a[k])&&Math.abs(a[k])<1e9)cmd[k]=a[k];
 for(const k of ['kind','mode','id','key'])if(typeof a[k]==='string'&&/^[a-z0-9]{1,16}$/i.test(a[k]))cmd[k]=a[k];
 for(const k of ['on','swap','extra','append'])if(typeof a[k]==='boolean')cmd[k]=a[k];
 if(Array.isArray(a.ids))cmd.ids=a.ids.filter(Number.isSafeInteger).slice(0,512);
 if(a.pos&&Number.isFinite(a.pos.x)&&Number.isFinite(a.pos.y)&&a.pos.x>=0&&a.pos.x<=4320&&a.pos.y>=0&&a.pos.y<=2700)cmd.pos={x:a.pos.x,y:a.pos.y};
 return cmd
}
function referee(){
 const engines=new Map(protocols.map(v=>[v,rules(v)]));
 const clients=new Map(),rooms=new Map();
 const send=(id,msg)=>parentPort.postMessage({id,msg});
 function update(c){
  if(!c.room||c.busy)return;
  const r=c.room,state=r.match.snapshot(c.seat);
  const bytes=c.wire.encode(state);
  c.busy=true;parentPort.postMessage({id:c.id,bytes},[bytes.buffer])
 }
 function remove(c){
  clients.delete(c.id);
  if(c.room)c.room.sockets.delete(c.id)
 }
 function endRoom(r){
  rooms.delete(r.key);
  for(const c of r.sockets.values()){send(c.id,{error:'房间已关闭'});remove(c)}
 }
 let last;
 function pin(r){
  // All simulation methods are synchronous in this worker. Switch rules
  // before *every* room entry, including reconnects and timer ticks.
  if(r?.balance&&last!==r.rules){r.balance.apply(r.rules);last=r.rules}
 }
 parentPort.on('message',({id,msg,ack,closed,revision})=>{
  let c=clients.get(id);
  try{
   if(closed){if(c)remove(c);return}
   if(ack){if(c)c.busy=false;return}
   pin(c?.room);
   if(!c){
    if(msg.op!=='join'||!engines.has(msg.api)||!/^C[A-F0-9]{9}$/.test(msg.code))throw Error('请刷新游戏并核对房间码');
    const code=msg.code,key=msg.api+':'+code;
    const {Duel,Stream,balance}=engines.get(msg.api);
    let r=rooms.get(key);
    if(msg.create===true){
     if(r||rooms.size>=limit)throw Error('房间已满，请稍后再试');
     const binding={balance,rules:revision};
     pin(binding);const match=new Duel();match.code=code;
     r={...binding,code,key,match,sockets:new Map(),at:Date.now(),born:Date.now(),last:0};rooms.set(key,r)
    }
    if(!r)throw Error('房间不存在，请检查房间码');
    pin(r);const seat=r.match.join(code,msg.token);
    if(seat.error)throw Error(seat.error);
    const owner=r.match.seats.find(x=>x.token===seat.token);
    for(const o of r.sockets.values())if(o.seat===owner){send(o.id,{error:'该席位已重连'});remove(o)}
    c={id,room:r,seat:owner,wire:new Stream()};
    clients.set(id,c);r.sockets.set(id,c);r.at=Date.now();
    send(id,{seat});r.dirty=true;return
   }
   const r=c.room,m=r.match;
   if(!m.seats.includes(c.seat))throw Error('席位已释放');
   m.touch(c.seat,Date.now());r.at=Date.now();
   if(msg.op==='ping'){send(id,{pong:msg.time});return}
   if(msg.op==='close'&&c.seat.side===0&&m.inRoom(c.seat)){endRoom(r);return}
   if(msg.op!=='cmd'||!Array.isArray(msg.actions)||msg.actions.length>32)throw Error('指令不合法');
   const result=m.sync({token:c.seat.token,actions:msg.actions.map(clean)});
   if(result.leftRoom){send(id,{leftRoom:true});remove(c)}
   else if(result.error)throw Error('对局状态已改变');
   else if(!c.busy){
    const bytes=c.wire.encode(result);c.busy=true;parentPort.postMessage({id,bytes},[bytes.buffer])
   }else if(result.notes?.length)c.seat.notes.unshift(...result.notes);
   r.dirty=true
  }catch(err){send(id,{error:/^[一-龥]/.test(err.message)?err.message:'无效的房间请求'});if(c)remove(c)}
 });
 setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values()){
   try{
    if(now-r.at>90000||now-r.born>10800000){endRoom(r);continue}
    pin(r);const m=r.match,prev=m.game?.frame,skills=m.game?.skillUpdate;
    for(const p of m.seats)if(now-p.at>timeout&&m.game?.over===-1)m.act(p,{kind:'surrender'});
    m.tick(now);
    const changed=m.game?.frame!==prev||m.game?.skillUpdate!==skills;
    if(changed||r.dirty||now-r.last>=350){
     r.last=now;r.dirty=false;
     for(const c of r.sockets.values())if(m.seats.includes(c.seat))update(c);
    }
   }catch{endRoom(r)}
  }
 },50)
}
if(!isMainThread)referee();
else{
 const api=require('./control.cjs').api();
 const simulation=new Worker(__filename);
 const clients=new Map();
 const server=http.createServer((req,res)=>{
  if(process.env.TQ_SERVE==='1'&&req.headers.host!==new URL(origin).host){res.writeHead(403);res.end();return}
  if(req.url.startsWith('/api/51/'))return api.handle(req,res,origin);
  if(process.env.TQ_SERVE==='1'&&req.url!=='/health')return require('./static.cjs')(req,res);
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
  res.end(JSON.stringify({ok:true,version:'5.1',protocol:'tq51',revision:api.revision.id,protocols}))
 });
 const wss=new WebSocketServer({noServer:true,maxPayload:32768,perMessageDeflate:{threshold:1024,serverNoContextTakeover:true,clientNoContextTakeover:true}});
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/duel'||clients.size>=64||req.headers.origin!==origin&&!(process.env.TQ_LOCAL==='1'&&/^http:\/\/127\.0\.0\.1:\d+$/.test(req.headers.origin||'')))return socket.destroy();
  wss.handleUpgrade(req,socket,head,s=>wss.emit('connection',s))
 });
 wss.on('connection',ws=>{
  const id=crypto.randomUUID();clients.set(id,ws);ws.last=Date.now();ws.start=ws.last;ws.burst=0;
  ws.on('message',(data,binary)=>{
   try{
    if(Date.now()-ws.start>=1000){ws.start=Date.now();ws.burst=0}
    if(binary||++ws.burst>60)throw Error();
    ws.last=Date.now();const msg=JSON.parse(data.toString());simulation.postMessage({id,msg,revision:msg?.op==='join'?api.revision:null})
   }catch{ws.close(1008)}
  });
  ws.on('error',()=>ws.terminate());
  ws.on('close',()=>{clients.delete(id);simulation.postMessage({id,closed:true})});
 });
 simulation.on('message',({id,msg,bytes})=>{
  const ws=clients.get(id);if(!ws||ws.readyState!==1)return;
  if(ws.bufferedAmount>2000000)return ws.terminate();
  if(bytes)ws.send(bytes,()=>simulation.postMessage({id,ack:true}));
  else {ws.send(JSON.stringify(msg));if(msg.error||msg.leftRoom)ws.close()}
 });
 setInterval(()=>{for(const ws of clients.values())if(Date.now()-ws.last>24000)ws.terminate()},5000).unref();
 api.ready.then(()=>server.listen(Number(process.env.PORT||8080),process.env.TQ_LOCAL==='1'?'127.0.0.1':'0.0.0.0',()=>console.log('tq51 ready',server.address().port))).catch(e=>{console.error('Unable to initialize configuration store',e.code||'storage');process.exit(1)})
}
