'use strict';
const assert=require('node:assert/strict');
const {War,cell,maps,mirror,matchSeconds,DT}=require('../dist/v51/war.js');
const Duel=require('../dist/v51/authority.js');
let routes=0;
for(let id=0;id<maps.length;id++){
 const g=new War(0,1,()=>{},3223,id,1);
 assert.equal(g.fords.length,3);assert.equal(g.camps.length,10);
 for(const v of g.ridges){
  assert(!g.land[0][cell(v)]);
  if(id>2)assert(g.ridges.some(c=>c.x===mirror(v).x&&c.y===mirror(v).y&&c.r===v.r))
 }
 for(const side of [0,1]){
  const a=g.army(side).find(e=>e.k===1);
  for(const b of [...g.fords,...g.camps,...g.mines]){
   const f=g.snap(a,0,b),t=g.snap(b,0,a);
   const path=g.router.find(f,t,g.walkable[0]);
   assert(path?.length&&path.at(-1)===t,maps[id]+' route '+side+' to '+JSON.stringify(b));
   for(const step of path)assert(g.walkable[0][step]);
   routes++
  }
  assert(g.heights.some(v=>g.walkable[0][cell(v)]));
 }
 const d=new Duel();d.join(d.code);d.join(d.code);d.options.map=id;
 const now=Date.now();d.begin(now);
 assert.equal(d.game.map,id);
 for(let i=0;i<1200;i++){
  const t=now+50*i;
  d.seats.forEach(s=>d.touch(s,t));d.tick(t);
  if(i%4===3)assert.equal(matchSeconds(d.game.time),matchSeconds(DT*((i+1)/4)))
 }
 assert.equal(d.game.frame,300);assert.equal(matchSeconds(d.game.time),60);
 const u=g.army(0).find(a=>a.k===1),other=g.army(1).find(a=>a.k===1);
 other.x=u.x+20;other.y=u.y;g.vision();
 g.execute(0,{kind:'order',ids:[u.id],pos:other,mode:'march',enemy:other.id});assert.equal(u.lock,other.id);
 const x=u.x;
 assert(!g.execute(0,{kind:'order',ids:[u.id],pos:{x:x+170,y:u.y},mode:'move'}));
 for(let i=0;i<8;i++){g.tick(0);assert(!u.focus&&!u.lock)}
 assert(u.x>x);
 g.frame=1199;g.tick(0);assert(g.flood);assert.equal(matchSeconds(g.until),64);
 g.frame=1519;g.tick(0);assert(!g.flood);assert.equal(matchSeconds(g.until),240);
 console.log(maps[id],'OK navigation, force-move and weather')
}
console.log(routes,'paths, clocks and map checks passed');
