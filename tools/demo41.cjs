// Build a deterministic replay by issuing a fixed set of orders on the new rule set.
const {War}=require('../dist/v41/war.js'),fs=require('node:fs');
const opt=[2,1,42,1,1,0,0],log=[];
const g=new War(2,1,()=>{},42,1,1,0,false);
const plan=[0,1,2,6,0,2,13,3,2,1,7,13,3,8,18,2,1,6,1,2,8,2,18];
const send=o=>{if(!g.execute(0,o)){log.push([g.frame,o]);return true}return false};
let index=0;
for(;g.frame<12000&&g.over<0;g.tick(2)){
 if(g.frame%25)continue;
 const base=g.sides[0].hq;
 const make=(k,x,y)=>send({kind:'build',k,pos:{x:base.x+x,y:base.y+y}});
 if(g.frame===0)send({kind:'path',id:1});
 for(const [k,x,y] of [[9,160,-145],[5,200,42],[10,120,169],[12,-182,-61]]){
  if(!g.own(0,k).length&&make(k,x,y))break;
 }
 if(g.has(0,10)&&!g.sides[0].tech[4])send({kind:'tech',id:4});
 const next=plan[index%plan.length];
 if(send({kind:'train',k:next}))index++;
 else if(g.need(0,next)||g.frame%125===0)send({kind:'train',k:2});
 if(g.frame%300===0){
  const army=g.army(0),goal=g.fords[(g.frame/300+1)%3];
  if(army.length)send({kind:'order',ids:army.map(e=>e.id),mode:'march',form:1,pos:{x:goal.x,y:goal.y}})
 }
 for(const u of g.army(0))if(u.focus&&!u.cool&&!u.wind&&send({kind:'skill',ids:[u.id]}))break;
}
if(g.over<0)throw Error('demo unresolved');
console.log({winner:g.over,frames:g.frame,orders:log.length});
fs.writeFileSync('dist/v41/example.js',"'use strict';\nconst sampleTape="+JSON.stringify({opt,log,frames:g.frame,winner:g.over,version:41})+';\n');
