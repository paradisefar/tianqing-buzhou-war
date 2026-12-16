'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const {War,Crossing}=vm.runInNewContext(['war','crossing'].map(n=>fs.readFileSync('dist/v4/'+n+'.js','utf8')).join('\n')+';({War,Crossing})');
function play(){
 const g=new War(0,1,()=>{},4009,0,1,1,true);
 Crossing.seed(g);
 for(let s of [0,1])assert.equal(g.army(s).length,100);
 const now=performance.now();
 for(let i=0;i<2200&&g.over<0;i++){g.tick(0);Crossing.step(g)}
 console.log(g.frame,g.over,g.crossing,Crossing.objective(g),performance.now()-now);
 assert(g.over!==-1);
 return crypto.createHash('sha256').update(JSON.stringify([g.people,g.sides,g.crossing])).digest('hex')
}
assert.equal(play(),play());
