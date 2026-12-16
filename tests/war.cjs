const assert=require('node:assert/strict'),{War,arts,troops}=require('../dist/v0.2/war.js');
const pass=(g,s,cpu=false)=>{for(let i=0;i<s*30;i++)g.tick(1/30,cpu)};
for(let f=0;f<2;f++){
 for(let k of troops){
  const g=new War(f),a=g.add(0,k,454,320),target=g.add(1,1,497,320);
  if(arts[f][k][2])assert.match(g.skill(a,{x:1180,y:710}),/射程/);
  a.hp-=34;
  target.atk=0;
  assert.equal(g.skill(a,target),'');assert(g.skill(a,target));assert(a.cool>0);
  pass(g,1.1);
  if(!k)assert(a.buff>0);
  if(k===1&&!f)assert(a.shield>0);
  if(k===3&&!f)assert(a.hp>a.max-34);
  if(k===6)assert(!a.leap&&a.x>460);
  if(k===2)assert(target.hp<target.max);
  if(k===7)assert(f?target.mark:target.stun);
  pass(g,25);assert.equal(a.cool,0)
 }
 for(let i of [0,4,8]){
  const g=new War(f),p=g.sides[0];p.jade=10000;
  assert(g.train(0,3));assert(g.train(0,6));assert(g.train(0,7));
  assert(g.study(0,i+1));assert.equal(g.study(0,i),'');assert(g.study(0,i));
  assert.equal(g.train(0,0),'');pass(g,7.2);
  assert.equal(g.own(0,0).length,4);
  if(i)assert.equal(g.train(0,i===4?6:7),'');else assert.equal(g.price(0),110);
  assert.equal(g.study(0,i+1),'');pass(g,10.2);
  assert(g.study(0,i+2));assert(g.study(0,i+3));
  assert.equal(g.build(0,{x:357,y:615}),'');pass(g,8.1);
  assert.equal(g.train(0,3),'');assert.equal(g.study(0,i+3),'');pass(g,15.2);
  assert(p.tech.has(i+3));assert(g.study(0,(i+7)%12));
 }
 const g=new War(f);g.army(0).forEach((a,i)=>{a.x=g.fords[i].x;a.y=g.fords[i].y});pass(g,45);assert.equal(g.over,0);assert(g.seal);
 for(let level=0;level<3;level++)for(let plan=0;plan<3;plan++){
  let w=new War(f,level,()=>{},plan);pass(w,280,true);assert.equal(w.over,1);
  assert(w.people.every(a=>Number.isFinite(a.x+a.y+a.hp)));assert(w.sides[1].tech.size>0);
 }
}
console.log('12 unit skills, 6 faction/tech paths, both ford wins and 18 AI matches passed');
{
 const g=new War(0,1),x=g.army(0)[0],y=g.army(1)[0];
 assert(!g.visible(0,y));assert(!g.visible(1,x));assert(g.visible(0,g.sides[1].hq));
 y.mark=3;assert(g.visible(0,y));pass(g,3.5);assert(!g.visible(0,y));
 const a={x:490,y:410},b={x:550,y:303};
 g.command([x],a,null,'move');g.enqueue([x],b,null,'move');
 pass(g,5);assert(Math.hypot(x.x-b.x,x.y-b.y)<12);
 g.command([x],a);g.enqueue([x],b);g.command([x],null,null,'hold');assert.equal(x.orders.length,0);
 g.damage(g.sides[1].hq,2000,0);assert.equal(g.over,0);
}
console.log('Fog, revelation, queued movement, interruption and headquarters victory passed');
