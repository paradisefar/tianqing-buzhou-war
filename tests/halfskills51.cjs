'use strict';
const assert=require('node:assert/strict');
const {War,arts,recruits,TQBalance:B}=require('../dist/v51/war.js');
const Duel=require('../dist/v51/authority.js');
const values={},ids=[];
for(let f=0;f<3;f++)for(const k of recruits.slice(1)){
 const id=100*f+k;ids.push(id);
 for(const suffix of ['wind','cd']){
  const key='s.'+id+'.'+suffix;
  values[key]=B.base[key]/2
 }
}
const base={id:5,values:{}},half={id:6,values};
assert.equal(Object.keys(half.values).length,48);
B.apply(half);
const advance=g=>g.orderFrame===g.frame?g.skillMidpoint():g.tick(0);
function make(id){
 const d=arts[id],g=new War(Math.floor(id/100),1,()=>{},730,0,(Math.floor(id/100)+1)%3,0,true);
 const e=g.add(0,id%100,920,1350),a=g.add(d.target.startsWith('友')?0:1,d.target==='敌空'?7:1,983,1350);
 for(const u of [e,a])Object.assign(u,{mode:'hold',cd:100,mine:-1});
 g.vision();
 const cmd={kind:'skill',ids:[e.id],pos:{x:a.x,y:a.y},target:a.id};
 return {g,e,a,cmd}
}
for(const id of ids)for(const offset of [0,.5]){
 const {g,e,cmd}=make(id);
 if(offset)advance(g);
 assert.equal(g.execute(0,cmd),'',id);
 const wind=values['s.'+id+'.wind'],cd=values['s.'+id+'.cd'];
 assert.equal(e.wind.end,offset+wind*5);
 for(let j=0;j<wind*10;j++){
  assert(!e.commits,'early '+id);advance(g)
 }
 assert.equal(e.commits,1,'late '+id);
 assert.equal(g.orderFrame,offset+wind*5);
 assert(Math.abs(e.cool*4-cd)<1e-6,'cooldown '+id);
 for(let j=0;j<cd*10;j++){assert(e.cool>0,'ready early '+id);advance(g)}
 assert.equal(e.cool,0,'ready late '+id);
 assert.equal(e.commits,1)
}
console.log('PASS 24 units at both command phases, first cast tick and cooldown expiry');
{
 const {g,e,cmd}=make(2);
 const match=new Duel();match.game=g;match.waiting=()=>'';match.maintain=()=>{};match.rate=1;match.fraction=0;
 g.execute(0,cmd);
 for(let j=0;j<9;j++){match.tick();assert(!e.commits)}
 match.tick();assert.equal(e.commits,1);assert.equal(g.orderFrame,2.5)
}
{
 const {g,e,cmd}=make(2);
 g.execute(0,cmd);g.skillMidpoint();g.tick(0);
 g.execute(0,{kind:'order',ids:[e.id],pos:{x:980,y:1360},mode:'stop'});
 for(let i=0;i<8;i++)advance(g);
 assert(!e.commits)
}
function trace(s,mid){
 B.apply(s);const w=new War();
 for(let i=0;i<40;i++){if(mid)w.skillMidpoint();w.tick(0)}
 return [w.frame,w.time,w.sides.map(p=>[p.jade,p.amber,p.faith]),w.people.map(e=>[e.id,e.x,e.y,e.hp,e.speed,e.period])]
}
assert.deepEqual(trace(base,false),trace(half,true));
B.apply(base);assert(!B.splitSkills);
console.log('PASS 50ms server clock, cancel, unchanged non-skill simulation and rollback');
