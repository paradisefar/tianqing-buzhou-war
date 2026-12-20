'use strict';
const assert=require('node:assert/strict');
const {War,PACE,kinds,arts,recruits,TQBalance:B}=require('../dist/v51/war.js');
const combat=recruits.slice(1),ids=[0,100,200].flatMap(offset=>combat.map(k=>k+offset));
const uniform={'rate.move':2,'rate.attack':2,'rate.cooldown':.5,'rate.windup':.5};
const edit={'e.cap':200,'g.control':80,'home.benchOpen':0},previous={...edit};
const combatKeys=new Set();
for(const id of ids)for(const suffix of ['u.#.speed','u.#.period','s.#.cd','s.#.wind']){
 const key=suffix.replace('#',id);
 previous[key]=B.base[key]*(key.endsWith('speed')?2:.5);combatKeys.add(key)
}
assert.equal(combatKeys.size,96);
const values=B.asDraft(previous),revision={id:7,values};
assert.deepEqual(values,{...edit,...uniform});
assert.deepEqual(B.asDraft(values),values);
const mixed=B.asDraft({...previous,'u.1.speed':145});
assert.equal(mixed['rate.move'],undefined);
assert.equal(mixed['u.1.speed'],145);
assert.equal(mixed['u.2.speed'],previous['u.2.speed']);
assert.equal(mixed['rate.cooldown'],.5);
assert.equal(B.asDraft({'u.1.period':3})['rate.attack'],undefined);
const stats=()=>Object.fromEntries(Object.keys(B.fields).filter(k=>!k.startsWith('rate.')).map(k=>[k,B.get(k)]));
const initial=stats();
B.apply({id:6,values:previous});
const actual=stats();
assert.deepEqual(actual,{...initial,...previous});
B.apply(revision);assert.deepEqual(stats(),actual);
assert.equal(B.get('rate.edge'),1.25);assert.equal(B.get('rate.mouse'),1);
assert(B.splitSkills);
for(let i=0;i<4;i++){
 B.apply(JSON.parse(JSON.stringify(B.current)));
 assert.deepEqual(B.current,revision);
 assert.deepEqual(stats(),actual)
}
console.log('PASS lossless conversion of 96 uniform stat edits, mixed and partial edits, raw snapshots, replay, all '+Object.keys(actual).length+' original values');
const changed={id:8,values:{...edit,'rate.move':1.5,'rate.attack':1.6,'rate.cooldown':.75,'rate.windup':.75,'rate.mouse':1.7,'rate.edge':2,'u.1.speed':79,'s.1.cd':11,'s.1.wind':.7,'u.1.period':3.4}};
B.apply(changed);
const raw=k=>changed.values[k]??B.base[k];
const rounded=(x,p)=>Math.round(x*p+1e-8)/p;
for(let f=0;f<3;f++){
 const g=new War(f,1,()=>{},730,0,(f+1)%3,0,true);
 for(const k of combat){
  const id=100*f+k,u='u.'+id+'.',s='s.'+id+'.',e=g.add(0,k,920,1350);
  assert.equal(e.speed,raw(u+'speed')*1.5);
  assert.equal(e.period*PACE,rounded(raw(u+'period')/1.6,100));
  assert.equal(arts[id].cd*PACE,rounded(raw(s+'cd')*.75,10));
  assert.equal(arts[id].wind/5,rounded(raw(s+'wind')*.75,10));
  assert.equal(g.splitSkills,true)
 }
}
for(const key in B.fields)if(!combatKeys.has(key))assert.equal(B.get(key),raw(key),key);
assert.equal(B.current.values['u.1.speed'],79);
assert.equal(B.get('u.1.speed'),118.5);
assert.equal(B.get('s.1.wind'),.5);
assert.equal(B.get('s.1.cd'),8.3);
console.log('PASS 24 combat units at custom rates, per-unit edits, exclusions, 0.1 s skill scheduling');
const limits={id:9,values:{'u.1.speed':400,'u.1.period':.2,'s.1.cd':.2,'s.1.wind':.1,'rate.move':4,'rate.attack':4,'rate.cooldown':.25,'rate.windup':.25}};
B.apply(limits);
assert.deepEqual(['u.1.speed','u.1.period','s.1.cd','s.1.wind'].map(k=>B.get(k)),[450,.2,.2,.1]);
for(const key of Object.keys(B.fields).filter(k=>k.startsWith('rate.'))){
 for(const v of [-1,0,.24,1.01,4.05,NaN,Infinity,'2'])assert.throws(()=>B.apply({id:10,values:{[key]:v}}));
 assert.deepEqual(B.current,limits)
}
for(const r of [changed,revision,{id:6,values:previous},changed,{id:0,values:{}}])B.apply(r);
assert.deepEqual(stats(),initial);
assert.equal(B.splitSkills,false);
assert.equal(kinds[0][1][1],B.base['u.1.speed']);
assert.equal(arts[1].wind/5,B.base['s.1.wind']);
assert.equal(B.get('rate.edge'),1.25);
console.log('PASS safety bounds, bad inputs, switching rooms, rollback to initial rules');
