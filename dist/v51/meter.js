'use strict';
// The HUD samples display frames, not simulation ticks. GPU timing is asynchronous.
const Meter=(()=>{
 const panel=$('telemetry'),toggle=$('meterButton');
 let active=false,last=0,begin=0,stamp=0,scale=1,steady=0,mode=0;
 let timing=null,extension=null,query=null,pending=[],gpu=null,netMS=0,bytes=0;
 let samples=[],thread=[],intervals=[],drew=0,until=0;
 function reset(){
  samples=[];thread=[];intervals=[];last=stamp=until=drew=steady=0;scale=1;gpu=null
 }
 function report(now){
  const dt=samples.slice().sort((a,b)=>a-b);
  const avg=a=>a.reduce((v,x)=>v+x,0)/a.length;
  const fps=1000/avg(dt),slow=1000/avg(dt.slice(-Math.ceil(dt.length*.01)));
  const stats=world?.renderer?.info.render;
  const netText=localGame?'往返 '+Math.round(netMS)+' ms   ↓ '+(bytes/1024).toFixed(1)+' KB':'本地模拟';
  panel.textContent=Math.round(fps)+' FPS    1% low '+(dt.length<100?'采样中':slow.toFixed(0))+
   '\n主线程 '+avg(thread).toFixed(1)+' ms   GPU '+(gpu===null?'—':gpu.toFixed(1)+' ms')+
   '\n绘制 '+(stats?.calls||0)+'   面数 '+Math.round((stats?.triangles||0)/1000)+'k   '+(world?.stats?.levels?.reduce((s,n)=>s+n,0)||0)+' 个模型'+
   '\n'+netText+'   比例 '+Math.round((low?.73:scale)*100)+'%  '+(MistGPU.available?'WebGPU · '+MistGPU.sparks+' 粒子':'2D 雾');
  const q=TQE5.stats();
  panel.textContent+='\n'+q.renderer+'  '+q.kernel+'  '+q.simulation+'  '+(world?.stats?.shared||0)+' 共享姿态'+
   '\n逻辑 P95 '+q.p95.toFixed(2)+' ms   峰值 '+q.peak.toFixed(2)+' ms'+
   '\n方向场复用 '+q.flowHits+'   动画上传 '+Math.round((world?.stats?.uploadBytes||0)/1024)+' KB';
  stamp=now
 }
 function frame(now){
  begin=performance.now();TQE5.budget(now);
  const d=now-last;last=now;
  if(!until){until=now+1800;return}
  if(d<=0||document.hidden||d>2500)return;
  if(active){
   samples.push(d);if(samples.length>300)samples.shift();
   if(now-stamp>400&&thread.length)report(now)
  }
  if(mode||low||dialog==='bench'||now<until)return;
  intervals.push(d);
  if(intervals.length<40)return;
  intervals.sort((a,b)=>a-b);
  const median=intervals[20],tail=intervals[32];
  if(median>18.3||tail>24){scale=Math.max(.76,scale-.08);steady=0}
  else if(median<17.2&&tail<18.8&&++steady>=4){scale=Math.min(1,scale+.04);steady=0}
  scale=Math.round(scale*100)/100;intervals=[];until=now+300
 }
 function end(){
  if(!active)return;
  thread.push(performance.now()-begin);if(thread.length>300)thread.shift()
 }
 function startGPU(gl){
  if(!active||!gl.createQuery)return;
  if(timing!==gl){timing=gl;extension=gl.getExtension('EXT_disjoint_timer_query_webgl2');pending=[];query=null}
  if(!extension)return;
  if(gl.getParameter(extension.GPU_DISJOINT_EXT)){
   pending.forEach(q=>gl.deleteQuery(q));pending=[];gpu=null;return
  }
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=pending.shift();gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
  }
  if(pending.length<4&&++drew%5===0){
   query=gl.createQuery();gl.beginQuery(extension.TIME_ELAPSED_EXT,query)
  }
 }
 function finishGPU(){if(query){timing.endQuery(extension.TIME_ELAPSED_EXT);pending.push(query);query=null}}
 function show(){
  active=!active;panel.hidden=!active;toggle.setAttribute('aria-pressed',String(active));
  samples=[];thread=[];panel.textContent='正在采样…'
 }
 toggle.onclick=show;
 window.addEventListener('keydown',e=>{
  if((e.code==='F3'||e.code==='F8'&&!document.fullscreenElement&&!lockedCursor())&&playing&&!e.repeat){e.preventDefault();show()}
 });
 function quality(){
  mode=(mode+1)%3;low=mode===1;reset();$('quality4').textContent=['自动','低','高'][mode];render()
 }
 return {frame,end,reset,quality,startGPU,finishGPU,get scale(){return scale},network(ms,b){netMS=ms;bytes=b}};
})();
