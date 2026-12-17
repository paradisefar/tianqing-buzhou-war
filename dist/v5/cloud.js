'use strict';
// Only the published origin uses the production room pool. Self-hosters can
// configure their own server before this file loads. No endpoint from a URL.
const productionSite='https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com';
const cloudEndpoint=globalThis.TQ_SERVER??(location.origin===productionSite?'wss://tianqing-duel-366843-12-1562608434.sh.run.tcloudbase.com/duel':'');
class CloudDuel{
 constructor(code,host){
  Object.assign(this,{code,host,push:true,latency:0,last:0,tick:50,jitter:0,failures:0});
 }
 open(){
  if(this.closed)return;
  const ws=this.ws=new WebSocket(cloudEndpoint);
  ws.binaryType='arraybuffer';this.codec=new TQStream();this.at=performance.now();
  this.decoder?.terminate();this.decoder=null;this.last=0;
  if(!this.serial&&globalThis.Worker)try{
   const worker=this.decoder=new Worker('stream-worker.js?v=500');
   worker.onmessage=({data})=>{
    if(this.closed||this.ws!==ws||this.decoder!==worker)return;
    if(data.invalid){ws.close();return}
    try{this.accept(data.state,data.at,data.size)}catch(e){console.warn(e.message);ws.close()}
   };
   worker.onerror=()=>{
    if(this.closed||this.ws!==ws)return;
    this.serial=true;worker.terminate();this.decoder=null;
    // Start a fresh keyframe before using the main-thread decoder.
    if(this.joined)ws.close()
   }
  }catch{this.serial=true}
  this.joinTimeout=setTimeout(()=>{if(ws===this.ws&&!this.joined)ws.close()},12000);
  ws.onopen=()=>this.post({op:'join',api:'tq41',code:this.code,create:this.host&&!this.token,token:this.token});
  ws.onmessage=({data})=>{
   if(this.closed||ws!==this.ws)return;
   this.at=performance.now();
   try{
    if(typeof data==='string'){
     const packet=JSON.parse(data);
     if(packet.error||packet.leftRoom){this.exit(packet.error);return}
     if(packet.seat){
      clearTimeout(this.joinTimeout);
      const {side,token,seq}=packet.seat;
      this.joined=true;this.token=token;net.active=true;net.token=token;
      net.side=side;net.seq=Math.max(this.retrying?net.seq:0,seq);
      net.pending=net.pending.filter(a=>a.seq>seq);
      localGame=true;net.fail=0;this.failures=0;this.retrying=true;
      storedSeat(token);
      history.replaceState(null,'',location.pathname+location.search+'#duel='+this.code);
      if(net.pending.length)this.flush();
      this.ping();return
     }
     if(packet.pong)this.latency=Math.max(0,Math.round(performance.now()-packet.pong));
     return
    }
    if(this.decoder)this.decoder.postMessage({buffer:data,at:this.at},[data]);
    else this.accept(this.codec.decode(new Uint8Array(data)),this.at,data.byteLength)
   }catch(e){console.warn('云端同步中断',e.message);ws.close()}
  };
  ws.onclose=()=>{
   if(this.closed||ws!==this.ws)return;
   this.decoder?.terminate();this.decoder=null;clearTimeout(this.joinTimeout);clearInterval(this.keep);
   this.joined=false;
   if(!this.token||++this.failures>12){this.exit('云端房间连接失败。可选择好友直连或重新加入。');return}
   net.fail=this.failures;
   connectionNote('正在重连云端对局…');
   this.retry=setTimeout(()=>this.open(),Math.min(3000,450*this.failures))
  };
 }
 accept(state,at,size){
  if(this.last&&state.round===this.round&&state.frame>this.frame){
   const delta=state.frame-this.frame;
   this.tick=DT*PACE*1000/(state.rate||1);
   this.jitter=.84*this.jitter+.16*Math.min(100,Math.abs(at-this.last-delta*this.tick))
  }else if(this.round!==state.round)this.jitter=0;
  if(this.frame!==state.frame||this.round!==state.round)this.last=at;
  this.round=state.round;this.frame=state.frame;
  Meter.network(this.latency,size);
  net.pending=net.pending.filter(a=>a.seq>state.seq);
  this.host=state.side===0;
  applySnapshot(state)
 }
 ping(){
  clearInterval(this.keep);
  const beat=()=>{
   if(performance.now()-this.at>7500)this.ws.close();
   else this.post({op:'ping',time:performance.now()})
  };
  this.keep=setInterval(beat,1300);beat()
 }
 flush(){
  if(!this.joined||this.scheduled)return;
  this.scheduled=true;
  queueMicrotask(()=>{
   this.scheduled=false;
   if(this.joined&&net.transport===this&&net.pending.length)this.post({op:'cmd',actions:net.pending})
  })
 }
 post(data){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(data))}
 exit(message){
  const code=this.code;
  leaveHome();
  if(message)openInternet(this.host?'':code,message)
 }
 close(){
  this.decoder?.terminate();this.decoder=null;this.closed=true;clearTimeout(this.retry);clearTimeout(this.joinTimeout);clearInterval(this.keep);
  this.ws?.close()
 }
}
function joinCloud(host,code){
 if(!cloudEndpoint){openInternet(code,'此页面未配置云端服务，请使用在线版。');return}
 if(host)code='C'+Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').slice(1).toUpperCase();
 ++net.epoch;net.pending=[];net.seq=0;
 const cloud=net.transport=new CloudDuel(code,host);
 cloud.token=host?null:storedSeat();
 connectionNote(host?'正在创建云端房间…':'正在加入云端房间…');
 try{cloud.open()}catch{cloud.exit('无法连接云端服务')}
}
