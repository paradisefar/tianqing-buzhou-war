'use strict';
// Run from the repository root with node tests/tactics.cjs.
const assert = require('node:assert/strict');
const {War, arts, paths, pathInfo, study, recruits, names, codeOf, opener, openingPaths, openings} = require('../dist/v41/war');
const {Duel} = require('../start.cjs');
let checks=0;
function test(name,fn){fn();checks++;console.log('OK',name)}
function game(f=0,map=0){return new War(f,1,()=>{},730,map,(f+1)%3,0,true)}
function at(e){return {x:e.x,y:e.y}}
function ticks(g,n,cpu=0){while(n-->0)g.tick(cpu)}
function path(g,id,s=0){return g.execute(s,{kind:'path',id})}
function cast(g,e,a=e){
 return g.execute(e.s,{kind:'skill',ids:[e.id],pos:at(a),target:a.id})
}
function act(g,e,a){
 assert.equal(cast(g,e,a),'');
 ticks(g,arts[codeOf(e)].wind);
 assert.equal(e.commits,1);
}
function trained(g,k,x=920,y=1350,side=0){
 const e=g.add(side,k,x,y);
 Object.assign(e,{mode:'hold',cd:40,mine:-1});return e
}
function advance(g,id){
 assert.equal(path(g,1),'');
 const point=g.fords[0];trained(g,6,point.x,point.y);ticks(g,81);
 assert.equal(point.owner,0);assert(pathInfo(g,0).ready);
 assert.equal(path(g,id),'')
}

test('27 distinct recruit actions, tactical prompts and second stages',()=>{
 const distinct=new Set();
 for(let f=0;f<3;f++)for(const k of recruits){
  const d=arts[f*100+k];assert(d?.combo&&d.text&&d.name&&d.cd>0,names[f][k]);distinct.add(d.name)
 }
 assert.equal(distinct.size,27);assert(Object.values(arts).filter(d=>d.again).length>=17)
});
test('all 17 active second stages can be committed once under their required conditions',()=>{
 let count=0;
 for(const [key,d] of Object.entries(arts)){
  if(!d.again||!recruits.includes(+key%100))continue;
  const k=+key,g=game(Math.floor(k/100)),own=d.target.startsWith('友');
  const e=trained(g,k%100),a=trained(g,d.target==='敌空'?7:1,983,1350,own?0:1);
  if(k===15)g.sides[0].tree.push('W2','W2A');
  if(k===101)g.sides[0].tree.push('G1','G1A');
  if(k===218)g.sides[0].tree.push('J2','J2B');
  if(k===13)a.rent=4;
  if(k===16)a.hp-=60;
  g.vision();
  act(g,e,a);
  if(k===118){assert(cast(g,e));g.damage(a,999,0)}
  const target=k===18?trained(g,1,1070,1350,1):a;
  const cd=e.cool;
  assert(e.follow>g.frame,d.name);
  assert.equal(cast(g,e,target),'',d.name);
  assert.equal(e.cool,cd,d.name);
  assert.equal(e.follow,0,d.name);
  assert(cast(g,e,target),d.name);
  assert.equal(e.commits,1,d.name);
  ticks(g,4);
  assert(Number.isFinite(e.hp+e.x+e.y),d.name);
  count++;
 }
 assert.equal(count,17)
});
test('illegal, repeated and premature choices cannot consume resources',()=>{
 const g=game(),before=JSON.stringify(g.sides[0]);
 for(const value of ['1',-1,3,4,5,1.5,NaN,null,{},[]])assert(path(g,value));
 assert.equal(JSON.stringify(g.sides[0]),before);
 assert.equal(path(g,0),'');assert(path(g,0));assert(path(g,1));assert(path(g,3));
 assert.deepEqual(pathInfo(g,0),{progress:0,total:8,ready:false});assert.equal(g.sides[1].path,-1)
});
for(let f=0;f<3;f++){
 test('distinct resource, military and study investments '+f,()=>{
  for(let i=0;i<3;i++){
   const g=game(f),p=g.sides[0],w=g.plan(0,0),k=[11,9,10][i],cost=g.plan(0,k);
   assert.equal(path(g,i),'');assert.equal(g.plan(0,k).j,cost.j-(i===2?0:34));
   assert.equal(g.plan(0,k).a,cost.a-(i===2?16:0));assert.equal(g.plan(0,0).sec,w.sec*(i?1:.75));
   assert.equal(g.execute(0,{kind:'build',k,pos:{x:p.hq.x+150,y:p.hq.y+124}}),'');
   assert.equal(p.jade,335-g.plan(0,k).j);assert.equal(p.amber,38-g.plan(0,k).a)
  }
 });
 test('outpost delivery objective, tower drop-off, pulse and escort protection '+f,()=>{
  for(let id of [3,4]){
   const g=game(f),p=g.sides[0];
   assert.equal(path(g,0),'');
   const depot=trained(g,11,900,1350),escort=trained(g,1,920,1400),tower=trained(g,5,1210,1350);
   const worker=g.own(0,0)[0];
   function drop(b){
    Object.assign(worker,{x:b.x+40,y:b.y,wait:.16,mine:0,ore:0,carrying:14});g.gather(worker,1)
   }
   drop(p.hq);assert.equal(p.steps,0);
   for(let n=0;n<8;n++)drop(depot);
   assert(pathInfo(g,0).ready);assert.equal(path(g,id),'');assert(path(g,id===3?4:3));assert(!pathInfo(g,0).ready);
   drop(tower);
   if(id===3){
    assert.equal(worker.carrying,0);assert.equal(worker.sprint,g.frame+80)
   }else{
    assert.equal(worker.carrying,14);const prev=p.faith;
    for(let i=0;i<4;i++)drop(depot);
    assert.equal(p.faith,prev+7);assert.equal(escort.ward,20)
   }
  }
 });
 test('study completions, cancellation, second specialization and exclusivity '+f,()=>{
  const g=game(f),p=g.sides[0],base='WGJ'[f];
  p.jade=p.amber=5000;
  const lab=trained(g,10);trained(g,12,1250);g.network();
  assert.equal(path(g,2),'');assert.equal(study(g,0,base+'1',true).sec,10);
  assert.equal(study(g,0,base+'1'),'');assert.equal(g.execute(0,{kind:'cancel',id:lab.id,i:0}),'');
  assert.equal(p.steps,0);assert.equal(study(g,0,base+'1'),'');
  assert.equal(g.execute(0,{kind:'tech',id:1}),'');ticks(g,700);
  assert.equal(p.steps,2);assert(study(g,0,base+'2'));assert.equal(path(g,3),'');
  assert.equal(study(g,0,base+'2'),'');ticks(g,480);
  for(const id of ['1A','2B']){assert.equal(study(g,0,base+id),'');ticks(g,580)}
  assert.equal(p.tree.length,4);for(const id of ['1B','2A','3'])assert(study(g,0,base+id))
 });
}
test('only nearby troops receive divine cooldown refund and shield',()=>{
 const g=game(1),p=g.sides[0],a=trained(g,1),b=trained(g,6,1290);
 assert.equal(path(g,2),'');p.steps=2;assert.equal(path(g,4),'');
 a.cool=b.cool=10;p.faith=99;assert.equal(g.execute(0,{kind:'cast',pos:at(a)}),'');
 assert.equal(a.cool,6);assert.equal(a.ward,18);assert.equal(b.cool,10);assert(!b.ward)
});
test('second sweep turns and synergizes with ground bind, relay consumed once',()=>{
 const g=game();advance(g,3);
 const a=trained(g,6,920,1350),b=trained(g,2,950,1310),target=trained(g,1,1110,1350,1);
 act(g,a,{x:750,y:1350});assert(a.follow>g.frame);
 assert.equal(cast(g,a,target),'');assert(!a.follow);assert(cast(g,a,target));
 act(g,b,target);
 assert(target.rent>2&&target.slow>1);assert(a.sprint&&b.sprint);
 assert(b.cool<=arts[2].cd-2+.01&&a.cool<arts[6].cd-2);
 assert(g.fields.some(z=>z.tag==='疾风'));assert.equal(g.sides[0].relay,0)
});
test('high-ground skill reveals and sunders nearby targets',()=>{
 const g=game();advance(g,4);
 const h=g.heights[0],a=trained(g,6,h.x,h.y),v=trained(g,1,h.x+40,h.y,1);
 g.vision();assert(a.high);act(g,a,v);
 assert(g.fields.some(z=>z.tag==='望烽'&&z.scan===2));assert(v.rent>0)
});
test('phantom changes course and draws one uncommitted ranged attack',()=>{
 const g=game(1),a=trained(g,6);
 act(g,a,{x:1100,y:a.y});const z=g.fields.find(z=>z.ghost);assert(z);
 const redirect={x:920,y:1480};assert.equal(cast(g,a,redirect),'');assert.deepEqual(z.ghost,redirect);
 const v=trained(g,2,990,1440,1);g.vision();v.cd=0;
 ticks(g,1);assert(v.cd>0);assert(!g.fields.includes(z));assert(!g.shots.some(u=>u.id===a.id))
});
test('mirror can move, reach a distant visible unit and fires only once',()=>{
 const g=game(2),a=trained(g,2),v=trained(g,1,1190,1350,1);
 act(g,a,{x:935,y:1260});assert(cast(g,a,{x:1111,y:1350}));
 assert.equal(cast(g,a,{x:1060,y:1350}),'');assert(g.viaPrism(a,v));
 a.cd=0;ticks(g,1);assert(!a.prism);assert(g.shots.some(u=>u.id===v.id));ticks(g,6);
 assert(v.hp<v.max);assert(!g.viaPrism(a,v))
});
test('two-turn dash builds momentum without extra casts',()=>{
 const g=game(2),e=trained(g,13),x=e.x,y=e.y;
 act(g,e,{x:x+100,y});assert(Math.abs(e.x-x-95)<1);
 const cd=e.cool;assert.equal(cast(g,e,{x:e.x,y:y+60}),'');
 assert(Math.abs(e.y-y-60)<1);assert(e.run>=154);assert(cast(g,e,e));assert.equal(e.cool,cd)
});
test('directional drum can lock and admit late arrivals once',()=>{
 const g=game(2),a=trained(g,3),u=trained(g,2,720,1350);
 act(g,a);assert.equal(cast(g,a),'');a.dir=Math.PI;u.x=a.x+95;
 ticks(g,2);assert(u.echo>g.frame);u.echo=0;ticks(g,2);assert.equal(u.echo,0)
});
test('authority hides opposing routes, rejects duplicates and replays both choices',()=>{
 const d=new Duel(0,2,1),a=d.join(d.code),b=d.join(d.code);d.begin(Date.now());
 const cmd=(player,id)=>d.sync({token:player.token,actions:[{kind:'path',round:1,id,seq:1}]});
 cmd(a,2);cmd(a,1);cmd(b,1);
 assert.equal(d.tape.log.length,2);assert.equal(d.game.sides[0].path,2);
 for(const seat of d.seats){
  const st=d.snapshot(seat);
  assert.equal(st.sides[seat.side].path,seat.side?1:2);
  assert(!Object.hasOwn(st.sides[1-seat.side],'path'))
 }
 const g=new War(2,1,()=>{},23,0,1);
 for(const [,o,s] of JSON.parse(JSON.stringify(d.tape.log)))assert.equal(g.execute(s,o),'');
 ticks(g,150);ticks(d.game,150);assert.deepEqual(d.game.sides,g.sides)
});
test('AI uses routes under deterministic replay',()=>{
 const simulate=()=>{
  const g=game(1);assert.equal(path(g,1),'');ticks(g,520,2);assert(g.sides[1].path>=0);
  return JSON.stringify([g.people,g.sides,g.fields,g.shots,g.fords])
 };
 assert.equal(simulate(),simulate())
});
if(process.argv.includes('--matrix')){
 const completed=[];
 for(let i=0;i<openings.length;i++)for(let m=0;m<3;m++)for(const side of [0,1]){
  const f=Math.floor(i/5),other=(f+1)%3;
  const g=new War(side?other:f,1,()=>{},32032,m,side?f:other);
  assert.equal(path(g,openingPaths[i],side),'');
  let done=false;
  for(;g.frame<=3600;g.tick(0)){
   if(!done&&g.frame%5===0)done=opener(g,side,i);
   if(done&&!g.own(side).some(e=>e.work||e.q.length))break
  }
  assert(done&&g.frame<=3600,[openings[i][0],m,side,g.sides[side].cursor]);
  completed.push(g.frame)
 }
 assert.equal(completed.length,90);
 console.log('OK 90 path-specific openers | max',Math.max(...completed)/20,'seconds')
}
console.log('PASS',checks,'tactical checks');
