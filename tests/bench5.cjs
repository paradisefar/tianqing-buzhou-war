'use strict';
const {War}=require(require('path').resolve(process.argv[2]||'dist/v51','war.js')), {populate}=require('../dist/v51/benchmark.js'),crypto=require('crypto');
function battle(n,steps,loops=1){
 const timings=[],digests=[];
 for(let r=0;r<loops;r++){
  const g=new War(0,1,()=>{},3232,1,1,0,false);populate(g,n);
  for(let e of g.people)if(!e.structure&&e.k){e.hp*=12;e.max*=12}
  let h=crypto.createHash('sha256');
  for(let i=0;i<steps;i++){
   const t=performance.now();g.tick(0);const dt=performance.now()-t;
   if(i>=20)timings.push(dt);
   if(i%20===19)h.update(JSON.stringify(g.people.map(e=>[e.id,e.x,e.y,e.hp,e.focus,e.seen,e.cd])));
  }
  digests.push(h.digest('hex'));
  if(r&&digests[r]!==digests[0])throw Error('nondeterministic');
 }
 timings.sort((a,b)=>a-b);const q=f=>+timings[Math.ceil(f*timings.length)-1].toFixed(3);
 console.log(JSON.stringify({n,steps,loops,samples:timings.length,median:q(.5),p95:q(.95),p99:q(.99),hash:digests[0]}));
}
for(let n of (process.env.ARMIES||'100,400,1000').split(','))battle(+n,+(process.env.STEPS||180),+(process.env.REPS||1));
