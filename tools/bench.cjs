require('node:fs').mkdirSync('evidence',{recursive:true});
const {War}=require('../dist/v41/war'),{performance}=require('perf_hooks'),fs=require('fs');
let out='count,seed,frame,ms\n';
for(let n of [60,120,220]){
 let g=new War(0,1,()=>{},32032,0,1,0,true);g.people=g.people.filter(e=>e.structure);
 for(let i=0;i<n;i++){let s=i%2,e=g.add(s,[1,2,7,13,16][i%5],(s?2230:2090)+(s?1:-1)*Math.floor(i/20)*33,1170+i%20*18);e.hp=e.max=1e6}
 if(n===220){for(let i=0;i<50;i++)g.add(i%2,5,1540+(i%25)*50,1050+Math.floor(i/25)*610);g.initNav()}
 let times=[];
 for(let j=0;j<1000;j++){
  const start=performance.now();g.tick(0);let ms=performance.now()-start;
  if(j>=200){times.push(ms);out+=[n,32032,g.frame,ms.toFixed(4)].join(',')+'\n'}
 }
 times.sort((a,b)=>a-b);
 console.log(n,'p50/p95/max ms',times[399],times[759],times[799])
}
fs.writeFileSync('evidence/step.csv',out)
