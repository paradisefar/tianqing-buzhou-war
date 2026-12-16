const {populate}=require('../dist/v41/benchmark.js');
module.exports={populate};
if(require.main===module){
 const {War}=require(require('path').resolve(process.env.TQ_DIST||'dist/v41','war.js'));
 if(!process.env.NO_WASM && globalThis.TQKernel?.ready)globalThis.TQKernel.ready();
 for(let n of [100,200,400,500,800,1000]){
  const g=new War(0,1,()=>{},3232,1,1,0,false);
  populate(g,n);
  const samples=[],stats=[];
  for(let i=0;i<180;i++){
   const t=performance.now();g.tick(0);const dt=performance.now()-t;
   if(i>=20)samples.push(dt);
   if(i%20===19)stats.push([g.people.length,g.sides[0].kills,g.sides[1].kills]);
  }
  samples.sort((a,b)=>a-b);
  console.log(JSON.stringify({n,ticks:180,msMedian:+samples[80].toFixed(2),p95:+samples[151].toFixed(2),max:+samples.at(-1).toFixed(2),stats}))
 }
}
