'use strict';
// Paired mirror starts. Keep the same seeds and maps when swapping armies.
const {War,recruits}=require(process.env.TQ_RULES||'../dist/v41/war.js'),assert=require('node:assert/strict');
for(const [f,g,map,base] of (process.env.EXTENDED?[[0,1,2,53],[1,2,3,64],[2,0,4,67],[0,1,7,104],[1,2,5,72],[2,0,6,81]]:[[0,1,0,73],[1,2,1,77],[2,0,2,72],[0,1,5,80],[1,2,6,99],[2,0,7,102]])){
 const seed=base+Number(process.env.SEED_OFFSET||0);
 if(process.env.SKIP_MIRRORS&&f===2)continue;
 for(const swap of [0,1]){
  const w=new War(swap?g:f,1,()=>{},seed,map,swap?f:g,0,false);
  const used=[new Set(),new Set()],types=[new Set(),new Set()];let peak=0;
  for(let i=0;i<(+process.env.MAX_TICKS||9500)&&w.over===-1;i++){
   w.tick(3);
   if(i%5!==0)continue;
   peak=Math.max(peak,w.people.length);
   for(const u of w.people)if(!u.structure){
    assert(recruits.includes(u.k));assert(Number.isFinite(u.x+u.y+u.hp));types[u.s].add(u.k);
    if(u.commits)used[u.s].add(u.k)
   }
  }
  console.log(JSON.stringify({map,seed,sides:w.sides.map(p=>p.f),winner:w.sides[w.over]?.f??null,ticks:w.frame,peak,rosters:types.map(x=>[...x]),casts:used.map(x=>[...x]),kills:w.sides.map(p=>p.kills)}))
 }
}
