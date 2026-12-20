'use strict';
const {War}=require('../dist/v51/war');
let start=+(process.argv[2]||0),end=+(process.argv[3]||6),n=+(process.argv[4]||9);
console.log("pair,map,seed,left,right,planL,planR,openingL,openingR,winner,side,time,result,contact,basesL,basesR,techL,techR,trainedL,trainedR,classesL,classesR");
for(let i=start;i<end;i++)for(let m=0;m<3;m++)for(let j=0;j<n;j++)for(let swap=0;swap<=1;swap++){
 const fs=[[0,1],[0,2],[1,2],[0,0],[1,1],[2,2]][i],seed=+(process.env.SEED||863159)+j*51241,plans=[j%3,(1+j+Math.floor(j/3))%3];
 if(swap){fs.reverse();plans.reverse()}
 let g=new War(fs[0],1,()=>{},seed,m,fs[1],+process.env.BASE_ONLY||0),seen=[new Set(),new Set()],bases=[0,0],contact=0;
 g.sides.forEach((p,i)=>{p.plan=plans[i];p.opening=p.f*5+(j+(i^swap)*2)%5});
 while(g.time<540&&g.over<0){
  g.tick(3);
  if(g.frame%20===0){
   for(let e of g.people)if(e.k&&!e.structure)seen[e.s].add(e.k);
   for(let s=0;s<2;s++)bases[s]=Math.max(bases[s],g.own(s,11).filter(e=>!e.work).length);
   if(!contact&&g.people.some(e=>e.hit>0||e.hp<e.max*.98&&!e.work))contact=g.time
  }
 }
 console.log([i,m,seed,...fs,...plans,...g.sides.map(p=>p.opening+1),fs[g.over]??-1,g.over,g.time.toFixed(1),g.over<0?'limit':g.seal?'sites':'base',contact,...bases,...g.sides.map(p=>p.tech.reduce((a,b)=>a+b)),...g.sides.map(p=>p.trained),...seen.map(x=>x.size)].join(','))
}
