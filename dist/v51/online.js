/* Friend rooms. Only invitations contain the room code. Signalling discovers
   a hashed PeerJS identifier, while orders and state use the RTC channel.
   Optional self-hosting: set window.TQ_PEER_OPTIONS before creating a room.
   See docs/online.md for PeerServer and short-lived TURN credentials. */
'use strict';
(() => {
 const deadline = (executor, ms, message) => new Promise((resolve,reject) => {
  const timer = setTimeout(()=>reject(Error(message)),ms);
  const finish = fn => value => {clearTimeout(timer); fn(value)};
  executor(finish(resolve),finish(reject));
 });
 const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
 const encoder = new TextEncoder(),decoder = new TextDecoder();
 const compressible = typeof CompressionStream==='function' && typeof DecompressionStream==='function';
 async function pack(data, gzip) {
  const plain = JSON.stringify(data);
  if(!gzip || plain.length<1500) return plain;
  const deflated = new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(deflated).arrayBuffer();
 }
 async function unpack(data) {
  if(data instanceof ArrayBuffer) {
   if(data.byteLength>2000000) throw Error('同步数据超限');
   const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
   let text='';
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    text+=decoder.decode(value,{stream:true});
    if(text.length>8000000){await reader.cancel();throw Error('同步数据超限')}
   }
   data=text+decoder.decode();
  }
  if(typeof data!=='string'||data.length>8000000)throw Error('房间数据无效');
  // Network text can later be displayed in game menus and replay summaries.
  return JSON.parse(data,(key,v)=>{
   if(['__proto__','constructor','prototype'].includes(key))throw Error('房间数据无效');
   if(typeof v==='string'&&/[<>"'&]/.test(v))return v.replace(/[<>"'&]/g,'');
   return v;
  });
 }
 class InternetRoom {
  constructor(code,host) {
   this.code=code;
   this.host=host;
   this.seq=0;
   this.jobs=new Map();
   this.closed=false;
   this.connected=false;
   this.latency=0;
   this.peer=null;
   this.link=null;
   this.retry=null;
   this.failure='';
  }
  async start(){
   const digest=await crypto.subtle.digest('SHA-256',encoder.encode('tq-buzhou-room-v51:'+this.code));
   this.target='tq51-'+Array.from(new Uint8Array(digest).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('');
   if(this.closed)throw Error('已退出');
   const source=window.TQ_PEER_OPTIONS;
   const options={debug:0,...(typeof source==='function'?await source():source)};
   if(this.closed)throw Error('已退出');
   const peer=this.peer=new Peer(this.host?this.target:'tq51guest-'+random(),options);
   if(this.host){
    this.worker=new Worker('host-worker.js?v=511');
    this.worker.onmessage=({data:{id,result}})=>this.resolve(id,result);
    this.worker.onerror=()=>{this.failure='房主模拟器加载失败，请刷新游戏页重试。';this.rejectAll()};
   }
   peer.on('connection',link=>{
    if(!this.host||this.closed||link.metadata?.game!=='tq4-1'){link.close();return}
    this.serve(link)
   });
   peer.on('call',call=>call.close());
   peer.on('disconnected',()=>{
    if(this.closed||peer.destroyed)return;
    clearTimeout(this.retry);
    this.retry=setTimeout(()=>{if(!this.closed&&peer.disconnected&&!peer.destroyed)peer.reconnect()},1800)
   });
   peer.on('error',e=>{
    if(this.closed)return;
    if(e.type==='peer-unavailable')this.onDialError?.(Error('没有找到该房间，请核对房间码并确认房主在线。'));
    if(peer.destroyed)this.failure='信令服务连接中断，请重新创建或加入。';
   });
   await deadline((ok,fail)=>{
    peer.once('open',ok);
    peer.once('error',e=>fail(Error(e.type==='unavailable-id'?'房间号冲突，请重新建房。':'暂时无法连接信令服务，请检查网络或稍后重试。')));
   },14000,'连接信令服务超时，请检查网络。');
  }
  resolve(id,value) {
   this.jobs.get(id)?.resolve(value);
  }
  rejectAll(){
   for(const j of this.jobs.values())j.reject(Error('房间已断开'));
   this.jobs.clear()
  }
  async callWorker(endpoint,body,remote) {
   const id=++this.seq;
   try {
    return await deadline((resolve,reject)=>{
     this.jobs.set(id,{resolve,reject});
     this.worker.postMessage({id,remote,endpoint,body,balance:Rules51.live});
    },5000,'模拟器没有响应');
   }finally{this.jobs.delete(id)}
  }
  serve(link){
   let joined=false,busy=false,token='';const stream=new TQStream();
   const idle=setTimeout(()=>{if(!joined)link.close()},12000);
   link.on('close',()=>{clearTimeout(idle);if(this.link===link)this.link=null});
   link.on('error',()=>link.close());
   link.on('data',async raw=>{
    if(this.closed||busy||typeof raw!=='string'||raw.length>32768){link.close();return}
    busy=true;
    try {
     const {id,endpoint,body,gzip}=JSON.parse(raw);
     if(!Number.isSafeInteger(id)||!body)throw Error();
     if(endpoint==='join'){
      if(joined||body.room!==this.code)throw Error();
     }else if(endpoint!=='sync'||!joined||body.token!==token||this.link!==link)throw Error();
     const result=await this.callWorker(endpoint,body,true);
     if(endpoint==='join'&&!result.error){
      if(result.side!==1)throw Error();
      this.link?.close();
      this.link=link;token=result.token;
      joined=this.connected=true;
      clearTimeout(idle);
     }
     if(link.open){
      if(result.people){
       const data=stream.encode(result),packet=new Uint8Array(data.length+4);
       new DataView(packet.buffer).setUint32(0,id,true);packet.set(data,4);
       link.send(packet.buffer)
      }else link.send(await pack({id,result},false))
     }
     if(result.leftRoom||result.error){
      joined=false;
      setTimeout(()=>link.close(),500)
     }
    }catch{link.close()}finally{busy=false}
   })
  }
  async dial(){
   if(this.link?.open)return;
   if(this.peer.disconnected||this.peer.destroyed)throw Error('正在等待信令服务…');
   const link=this.peer.connect(this.target,{reliable:true,serialization:'binary',metadata:{game:'tq4-1'}});
   if(!link)throw Error('无法建立连接，请重试。');
   this.link=link;const stream=new TQStream();
   link.on('data',async raw=>{
    if(this.link!==link)return;
    try{
     if(raw instanceof ArrayBuffer){
      const id=new DataView(raw).getUint32(0,true);
      const result=stream.decode(new Uint8Array(raw,4));
      Meter.network(this.latency,raw.byteLength);this.resolve(id,result);return
     }
     const {id,result}=await unpack(raw);
     this.resolve(id,result);
    }catch{link.close()}
   });
   link.on('close',()=>{
    if(this.link!==link)return;
    this.link=null;
    this.onDialError?.(Error('房主已离开或房间已关闭。'));
    this.rejectAll();
   });
   try{
    await deadline((ok,fail)=>{
     this.onDialError=fail;
     link.once('open',ok);
     link.on('error',()=>fail(Error('连接失败，请核对房间码或更换网络。')));
    },16000,'无法直连房主，请更换网络或使用配置了 TURN 的服务。');
   }catch(err){
    this.link=null;link.close();throw err
   }finally{this.onDialError=null}
  }
  async rpc(endpoint,body){
   const id=++this.seq,start=performance.now();
   try{
    const result=await deadline((resolve,reject)=>{
     this.jobs.set(id,{resolve,reject});
     this.link.send(JSON.stringify({id,endpoint,body,gzip:compressible}))
    },5000,'房主响应超时');
    this.latency=Math.round(performance.now()-start);
    return result;
   }catch(e){this.link?.close();throw e}
   finally{this.jobs.delete(id)}
  }
  async request(endpoint,body){
   if(this.closed||this.failure)throw Error(this.failure||'房间已关闭。');
   if(this.host)return this.callWorker(endpoint,body,false);
   if(!this.link?.open){
    await this.dial();
    if(endpoint==='sync'){
     const seat=await this.rpc('join',{room:this.code,token:body.token});
     if(seat.error)return seat;
     if(seat.token!==body.token)return {error:'原席位已过期，请重新加入房间。'};
    }
   }
   return this.rpc(endpoint,body)
  }
  close() {
   if(this.closed)return;
   this.closed=true;clearTimeout(this.retry);
   this.onDialError?.(Error('已取消'));
   this.rejectAll();
   this.worker?.terminate();this.link?.close();this.peer?.destroy();
  }
 }
 window.InternetRoom=InternetRoom;
})();
