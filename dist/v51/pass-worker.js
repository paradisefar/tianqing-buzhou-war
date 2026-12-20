// Single writer for the large offline battle. The main thread only requests
// fixed steps, so pause, speed, replay and backgrounding retain their semantics.
'use strict';
importScripts('kernel.js','war.js?v=511','pass.js','crossing.js');
let g,events=[];
self.onmessage=({data:d})=>{
 if(d.opt){
  if(d.balance)TQBalance.apply(d.balance);
  const [f,l,seed,map,b,mode,fog]=d.opt;
  g=new War(f,l,(msg,k,s)=>{if(s<=0)events.push([msg,k])},seed,map,b,mode,!!fog);
  Pass5.seed(g,1000,true);
  return
 }
 const start=performance.now(),orders=[],frame=g.orderFrame;
 for(const o of d.orders){
  const error=g.execute(0,o);
  if(!error)orders.push(o);else events.push([error,'warn'])
 }
 for(let i=0;i<d.steps&&g.over<0;i++){g.tick(0);Crossing.step(g)}
 if(d.half)g.skillMidpoint();
 const snap={halfAt:g.halfAt};
 for(const k of ['frame','time','until','flood','over','seal','sides','fords','events','stats','crossing','fx','fields','rites','blocks','mines'])snap[k]=g[k];
 // Column data sent in one transferable buffer. Only active commands need metadata.
 const n=g.people.length,cols=Pass5.cols,bytes=cols.length*n*8;
 const buf=d.buffer?.byteLength>=bytes?d.buffer:new ArrayBuffer(bytes);
 const values=new Float64Array(buf),extra=[];
 for(let i=0;i<n;i++){
  const a=g.people[i];
  for(let k=0;k<cols.length;k++)values[k*n+i]=a[cols[k]]??0;
  if(a.wind||a.wall||a.goal||a.lastD!=null||a.mode!=='march')extra.push([i,a.mode,a.goal,a.wall,a.wind,a.lastD,a.orders])
 }
 // No hidden armies, production or economy in this scenario.
 for(let p of snap.sides)p.beacons=[];
 postMessage({n,snap,buf,extra,orders,frame,events,ms:performance.now()-start,flows:g.flow5?.hits||0},[buf]);
 events=[]
};
