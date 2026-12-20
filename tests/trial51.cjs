'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,TextDecoder,TextEncoder,performance,atob,btoa});
for(const file of ['kernel.js','war.js','trial51.js'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/v51/'+file,'utf8'),ctx,{filename:file});
const B=ctx.TQBalance,T=vm.runInContext('Trial51',ctx);
const variants=[{}, {'u.1.attack':35,'e.cap':180,'h.4.hp':6010,'g.capture':25,'s.1.cd':8,'t.0.jade':50}];
const results=[];
for(const mode of ['equal','cost','ai']){
 const o={mode,size:mode==='cost'?500:8,left:1,right:106,map:0,spells:true};
 for(let index=0;index<(mode==='ai'?2:10);index++){
  for(let id=0;id<2;id++){
   B.apply({id,values:variants[id]});const row=T.run(o,index);
   assert(row.seconds>0&&row.swap===index%2&&row.seed===5100+(index>>1));
   results.push({mode,id,...row})
  }
 }
}
B.apply({id:0,values:{}});
const repeated=T.run({mode:'equal',size:8,left:1,right:106,map:0,spells:true},0);
assert.deepEqual({...results[0]},{mode:'equal',id:0,...repeated});
console.log(JSON.stringify({versions:variants,results},null,1))
