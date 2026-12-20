'use strict';
const {War,Flow5,centers}=require('../dist/v51/war.js'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const api=vm.runInNewContext(['war','pass','crossing'].map(n=>fs.readFileSync('dist/v51/'+n+'.js','utf8')).join('\n')+';({War,Pass5,Crossing})',{TQKernel:globalThis.TQKernel});
for(let map=0;map<8;map++){
 const g=new War(0,1,()=>{},3232,map,1,1,true),q=new Flow5(g),dest=g.snap(g.fords[1]);
 for(let i=0;i<400;i++){
  const start=g.snap(centers[(i*337+1745)%16000]);
  const route=q.route(g,start,dest,0)||g.router.find(start,dest,g.walkable[0]);
  let prev=start;
  for(let x of route){
   assert(g.walkable[0][x]);
   const d=Math.abs(x-prev);assert([0,1,159,160,161].includes(d));
   if(d===159||d===161){let k=Math.sign(x-prev)*160;assert(g.walkable[0][prev+k]&&g.walkable[0][x-k])}
   prev=x
  }
  if(prev!==dest)assert.notEqual(g.router.find(start,dest,g.walkable[0]).at(-1),dest)
 }
 assert(q.hits===399&&q.builds===1);console.log('PASS map',map,q.hits)
}
let g=new api.War(0,1,()=>{},3232,1,1,1,true);
api.Pass5.seed(g,1000,true);assert.equal(g.army(1).length,500);assert.equal(new Set(g.army(0).concat(g.army(1)).map(u=>u.x*3000+u.y)).size,1000);
let t=performance.now();for(let i=0;i<2200&&g.over<0;i++){g.tick(0);api.Crossing.step(g)}
console.log('pass5 outcome',g.frame,g.over,g.army(0).length,g.army(1).length,g.flow5?.hits,g.flow5?.builds,performance.now()-t);
assert.notEqual(g.over,-1);assert(g.flow5.hits>0)
assert.equal(g.over,1);
g=new api.War(0,1,()=>{},3232,1,1,1,true);api.Pass5.seed(g,1000,true);
for(let i=0;i<2000&&g.over<0;i++){
 if(i===80)assert.equal(g.execute(0,{kind:'cast',pos:{x:2140,y:1350}}),'');
 g.tick(0);api.Crossing.step(g)
}
console.log('cast at 16s',g.over,g.frame,g.army(0).length,g.army(1).length,g.crossing.winner);
assert.equal(g.over,0);
