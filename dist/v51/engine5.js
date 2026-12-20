'use strict';
const TQE5=(()=>{
 let worker=null,busy=false,queue=[],buffer,byId,owner,flowHits=0,ms=0,renderAt=0,ema=16,pressure=0,mode='WebGL2',ready=false;
 let lastGap=0,peak=0,p95=0,index=0,total=0;
 const costs=new Float32Array(120);
 function sample(value){
  costs[index++%120]=ms=value;total=Math.min(120,total+1);peak=Math.max(peak,ms);
  if(total<10||index%10===0)p95=costs.slice(0,total).sort()[Math.ceil(.95*total)-1]
 }
 function stop(){
  worker?.terminate();worker=null;busy=false;queue=[];buffer=byId=owner=null;ms=flowHits=peak=p95=index=total=0;
  ema=16;pressure=0;renderAt=0
 }
 function recover(){
  const target=game.frame,tape=recording;
  worker?.terminate();worker=null;busy=false;
  const [f,l,seed,map,b,m,clear]=tape.opt;
  const a=new War(f,l,()=>{},seed,map,b,m,!!clear);
  Pass5.seed(a,1000,true);
  let i=0;
  while(a.frame<target&&a.over===-1){
   while(tape.log[i]?.[0]===a.frame)a.execute(0,tape.log[i++][1]);
   a.skillMidpoint();
   while(tape.log[i]?.[0]===a.frame+.5)a.execute(0,tape.log[i++][1]);
   a.tick(0);Crossing.step(a)
  }
  const live=new Map(a.people.map(e=>[e.id,e])),remap=list=>list.map(e=>live.get(e.id)).filter(Boolean);
  game=a;for(let k in groups)groups[k]=remap(groups[k]);chosen=remap(chosen);subPool=remap(subPool);
  for(const o of queue)issue(o);queue=[];notify('已转到本地模拟')
 }
 function start(opt){
  if(!window.Worker||location.protocol==='file:'||new URLSearchParams(location.search).has('serial'))return;
  try{worker=new Worker('pass-worker.js?v=511')}catch{return}
  owner=game;byId=new Map(game.people.map(u=>[u.id,u]));
  worker.onerror=()=>{if(owner===game)recover();else stop()};
  worker.onmessage=({data:d})=>{
   if(game!==owner||!worker)return;
   const {snap,n,extra,frame}=d,cols=Pass5.cols,values=new Float64Array(d.buf),list=[];
   for(const a of game.people)a.hp=0;
   for(let i=0;i<n;i++){
    const u=byId.get(values[i]);if(!u){recover();return}
    for(let j=1;j<cols.length;j++)u[cols[j]]=values[j*n+i];
    u.goal=u.wall=u.wind=null;u.lastD=undefined;u.mode='march';u.orders.length=0;list.push(u)
   }
   for(const [i,mode,goal,wall,wind,lastD,orders] of extra)Object.assign(list[i],{mode,goal,wall,wind,lastD,orders});
   Object.assign(game,snap);game.people=list;
   for(const p of game.sides)p.hq=byId.get(p.hq.id);
   for(const o of d.orders)recording.log.push([frame,o]);
   for(const a of d.events)notify(...a);
   flowHits=d.flows;sample(d.ms);buffer=d.buf;busy=false;
   if(game.over>=0){worker.terminate();worker=null;refresh();render();ending()}
  };
  worker.postMessage({opt,balance:TQBalance.current})
 }
 function step(){
  if(!worker||game!==owner)return false;
  if(!busy&&(lag>=DT||game.splitSkills&&lag>=DT/2&&game.halfAt!==game.frame)){
   const steps=Math.min(4,Math.floor(lag/DT));lag-=steps*DT;
   worker.postMessage({steps,half:game.splitSkills&&lag>=DT/2,orders:queue,buffer},buffer?[buffer]:[]);
   queue=[];buffer=null;busy=true
  }
  return true
 }
 function budget(now){
  if(renderAt){
   lastGap=now-renderAt;
   if(lastGap>0&&lastGap<2500)ema=ema*.92+lastGap*.08;
   if(ema>20)pressure=Math.min(90,pressure+2);
   else if(ema<17.7)pressure=Math.max(0,pressure-1)
  }
  renderAt=now
 }
 return {start,stop,step,sample,budget,enqueue(o){if(!worker||game!==owner)return false;queue.push(o);return true},
  get load(){return pressure>50?2:pressure>20?1:0},
  get mode(){return mode},set mode(v){mode=v},get gpuReady(){return ready},set gpuReady(v){ready=v},
  get worker(){return !!worker},get flows(){return flowHits},
  stats(){return {renderer:mode,kernel:globalThis.TQKernel?.solve?'SIMD':'JS',simulation:worker?'Worker':'主线程',ms,p95,peak,flowHits,pressure,frameMS:lastGap}}
 }
})();
globalThis.TQE5=TQE5;
