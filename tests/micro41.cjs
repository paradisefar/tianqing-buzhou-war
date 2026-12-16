'use strict';
const {field}=require('./composition.cjs'),{War,arts,names,recruits,openings,counter41,dist,match41}=require('../dist/v41/war.js');
const School=require('../dist/v41/school.js'), assert=require('node:assert/strict');
const issue=(w,o)=>assert.equal(w.execute(0,o),'');
const order=(w,u,mode,x=u.x,y=u.y)=>issue(w,{kind:'order',ids:[u.id],mode,pos:{x,y}});
const cast=(w,u,x,y,target)=>issue(w,{kind:'skill',ids:[u.id],pos:{x,y},target});
const sim=(g,n)=>{while(n--&&g.over===-1){g.tick(0);if(g.drill)School.step(g)}};
assert.equal(recruits.length,9);
for(let f=0;f<3;f++){
 const g=field(f,(f+1)%3);g.sides[0].jade=g.sides[0].amber=10000;
 for(const k of [14,15,16,17,19,20,21]){assert(g.execute(0,{kind:'train',k}));assert(g.queue(0,g.plan(0,k)))}
 for(let seq of openings.slice(5*f,5*f+5))for(let token of seq[1].split(' '))if(token.startsWith('u'))assert(recruits.includes(+token.slice(1)));
 for(let k of recruits)assert(arts[100*f+k].cd*4<=36);
}
console.log('PASS rosters, 15 valid plans, removed units rejected through both queue paths');
function drill(n,mode){
 const w=field(n===2?1:0,n===2?0:1),d=School.seed(w,n),u=d.actor;
 if(n===0&&mode)order(w,u,'hold');
 if(n===1&&mode){
  while(!d.launched&&!d.done)sim(w,1);
  sim(w,mode===1?3:14);order(w,u,'move',1005,750)
 }
 if(n===2){
  if(mode)cast(w,u,1280,750);
  sim(w,10);cast(w,d.partner,1242,750)
 }
 sim(w,190);
 return {win:d.win,hp:u.hp,parries:d.parries,pull:d.pulled}
}
for(let n=0;n<3;n++){
 const idle=drill(n,0),manual=drill(n,1);console.log(School.cards[n][0],{idle,manual});
 assert(!idle.win);assert(manual.win)
}
assert(!drill(1,2).win);
{
 const w=field(),d=School.seed(w,1);
 order(w,d.actor,'move',d.actor.x-15,d.actor.y);
 sim(w,180);
 assert(d.launched&&!d.win,'Small sidestep before the mark should still get hit');
 console.log('PASS early sidestep still targeted', d.actor.hp)
}
function flank(back){
 const w=field(),u=w.add(0,1,1200,750),v=w.add(1,13,1200+(back?-1:1)*30,750);
 v.atk=0;order(w,u,'hold');sim(w,5);v.atk=22;u.hp=u.max;v.hp=v.max;w.fight(v,u);
 return [+(u.max-u.hp).toFixed(2),v.max-v.hp]
}
let front=flank(false),rear=flank(true);console.log({front,rear});assert(rear[0]>front[0]*2&&rear[1]===0&&front[1]===9);
function kite(delay){
 const w=field(),u=w.add(0,2,1200,750),v=w.add(1,1,1310,750);
 u.mode=v.mode='hold';w.vision();w.fight(u,v);sim(w,delay);const before=u.x;order(w,u,'move',1040,750);sim(w,8);return +(before-u.x).toFixed(1)
}
const pace=[kite(1),kite(8)];console.log('timed and late movement',pace);assert(pace[0]>pace[1]*1.5);
const w=field(),probe=w.add(1,7,2500,750);w.clear=false;w.vision();
assert(!w.sees(0,probe));assert.equal(counter41([probe].filter(e=>w.sees(0,e)),[]),0);assert.equal(counter41([probe],[]),2);
assert.equal(counter41([probe],[{k:2}]),0);
console.log('PASS 3 drills, late movement, flank, retreat and fog-safe recommendations');
// Keep attacks on cooldown while placing the abilities, then resolve one strike.
function sequence(f,primer){
 const w=field(f,1), unit=(s,k,x,y=750)=>Object.assign(w.add(s,k,x,y),{cd:40,mode:'hold'});
 const lead=unit(0,f===0?6:7,1070), mage=unit(0,2,1110,768), mark=unit(1,1,1265);
 w.spatial();w.vision();
 if(primer)cast(w,lead,1280,750);
 sim(w,6);
 if(f===0)cast(w,mage,mark.x,mark.y,mark.id);
 else cast(w,mage,1195,750);
 sim(w,10);
 const hp=mark.hp;
 if(f===2){assert(w.viaPrism(mage,mark));w.fight(mage,mark);sim(w,5)}
 return {combos:w.sides[0].moves41.combo,broken:mark.rent>0,damage:+(hp-mark.hp).toFixed(2)}
}
for(let f of [0,2]){
 const lone=sequence(f,false),linked=sequence(f,true);
 console.log('sequence',f,lone,linked);assert.equal(lone.combos,0);assert.equal(linked.combos,1);
 if(f===0)assert(linked.broken&&!lone.broken);else assert(linked.damage>lone.damage+10)
}
