'use strict';
const {War,arts,branches,codeOf,ground,dist}=require('../dist/v41/war'),assert=require('node:assert/strict'),crypto=require('node:crypto');
let fail=0,pass=0;
function test(key,f){try{f();pass++;console.log('OK',key)}catch(e){fail++;console.log('FAIL',key,e.stack)}}
function fixture(k){
 let f=Math.floor(k/100),g=new War(f,1,()=>{},404,0,(f+1)%3,0,true),d=arts[k],p=g.sides[0],b=k===113?g.trees[0]:{x:870,y:1350};
 let e=g.add(0,k%100,b.x,b.y),a=g.add(d.target.startsWith('友')?0:1,d.target==='敌空'?7:d.target==='友建'?5:1,b.x+51,b.y);
 a.hp-=24;a.cool=10;a.dot=5;a.dotS=0;a.dotD=3.9;
 if(a.s===0)a.dot=0;
 if(k===0){a.hp-=100;g.initNav()}
 if(k===120){g.fields.push({s:0,x:b.x,y:b.y,r:90,tag:'潮痕',end:300});g.add(0,2,b.x,b.y-31)}
 for(let u of g.people){u.mode='hold';u.cd=50;if(!u.k)u.mine=-1}
 g.vision();
 let o={kind:'skill',ids:[e.id],target:a.id,pos:{x:a.x,y:a.y}};
 let tick=n=>{while(n-->0)g.tick(0)},start=()=>assert.equal(g.execute(0,o),'');
 return {g,e,a,o,tick,start,p}
}
const summary=g=>crypto.createHash('sha256').update(JSON.stringify([g.frame,g.over,g.seed,g.people,g.sides,g.fields,g.shots,g.fords,g.mines,g.events])).digest('hex');
for(let key of Object.keys(arts)){
 let k=+key,d=arts[k],name=key+'-'+d.name,run=f=>()=>f(fixture(k));
 test(name+'-commit',run(({g,e,a,o,tick,start,p})=>{
 let n=g.supply(0).n,j=p.jade;start();tick(d.wind-1);assert(!e.commits);tick(1);assert.equal(e.commits,1);assert.equal(e.lastD,d.wind);assert.equal(g.supply(0).n,n);assert(Math.abs(p.jade-j-.78*.05*d.wind+(k===0?12:0))<.001);
 assert(g.events.some(z=>z[1].endsWith('· '+d.name)));assert(e.cool>0);assert(Number.isFinite(e.x+e.y+e.hp));
 if(k===1)assert(e.x>910&&a.x<890);if(k===7)assert.equal(a.carrier,e.id);if(k===16)assert.equal(a.hp,a.max);if(k===201)assert(e.anchor&&e.x>970);if(k===207)assert(g.fields.some(z=>z.scan));if(k===216)assert(a.cool<6)
 }));
 test(name+'-authority',run(({g,o,e})=>{assert(g.execute(1,o));assert(!e.wind);assert(g.execute(0,{...o,pos:{x:NaN,y:0}}))}));
 test(name+'-cancel',run(({g,o,e,start,tick})=>{start();tick(1);assert(!g.execute(0,{...o,kind:'order',mode:'stop'}));assert(!e.wind);assert(e.cool>0);tick(d.wind);assert(!e.commits)}));
 test(name+'-cooldown',run(({g,e,o,start,tick})=>{start();tick(d.wind+Math.round(d.cd/.05)-1);assert(e.cool>0);assert(g.execute(0,o));assert.equal(e.commits,1);tick(2);assert.equal(e.cool,0)}));
 test(name+'-death',run(({g,e,start,tick})=>{start();g.damage(e,10000,1);tick(d.wind+1);assert(!g.people.includes(e));assert(!e.commits)}));
 test(name+'-replay',()=>{let hashes=[];for(let i=0;i<2;i++){let {g,o,tick}=fixture(k);assert(!g.execute(0,JSON.parse(JSON.stringify(o))));tick(200);hashes.push(summary(g))}assert.equal(hashes[0],hashes[1])})
}
for(let id in branches){
 const make=()=>{let f='WGJ'.indexOf(id[0]),g=new War(f),p=g.sides[0];p.jade=p.amber=9999;let buy=()=>g.execute(0,{kind:'legacy',id});return {g,p,buy}};
 test(id+'-prereq',()=>{let {g,buy}=make();if(id.length===3)g.add(0,10,655,1650);assert(buy())});
 test(id+'-reserve',()=>{let {g,p,buy}=make(),a=g.add(0,10,655,1650);g.add(0,12,425,1650);if(id.length===3)p.tree.push(id.slice(0,2));assert(!buy());assert(buy());assert(!g.execute(0,{kind:'cancel',id:a.id,i:0}));assert.equal(p.jade,9999);assert.equal(p.amber,9999);assert(!buy())});
 test(id+'-complete',()=>{let {g,p,buy}=make();g.add(0,10,655,1650);g.add(0,12,425,1650);if(id.length===3)p.tree.push(id.slice(0,2));assert(!buy());for(let i=0;i<550;i++)g.tick(0);assert(p.tree.includes(id));assert(buy())})
}
console.log({pass,fail});process.exitCode=fail?1:0;
