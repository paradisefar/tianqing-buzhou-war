'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const {War,Crossing}=vm.runInNewContext(['war','crossing'].map(n=>fs.readFileSync('dist/v51/'+n+'.js','utf8')).join('\n')+';({War,Crossing})');
function play(act=0){
 const g=new War(0,1,()=>{},4009,0,1,1,true);
 Crossing.seed(g);
 for(let s of [0,1])assert.equal(g.army(s).length,100);
 for(let i=0;i<2200&&g.over<0;i++){
  if(act&&i===18)assert.equal(g.execute(0,{kind:'order',ids:g.army(0).filter(u=>u.k===1).map(e=>e.id),mode:'hold',pos:{x:2140,y:1350}}),'');
  if(act>1&&i===55)assert.equal(g.execute(0,{kind:'skill',ids:g.army(0).filter(u=>u.k===3).map(e=>e.id),pos:{x:2070,y:1350}}),'');
  g.tick(0);Crossing.step(g)
 }
 console.log(act,g.frame,g.over,g.crossing,Crossing.objective(g),g.sides[0].moves41);
 assert.equal(g.over,act===2?0:1);if(act)assert(g.sides[0].moves41.guard>0);
 return crypto.createHash('sha256').update(JSON.stringify([g.people,g.sides,g.crossing])).digest('hex')
}
assert.equal(play(),play());play(1);play(2);
