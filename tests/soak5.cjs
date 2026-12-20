// One hour of fixed-step battle simulation. Not a wall-clock browser soak.
'use strict';
const {War}=require('../dist/v51/war.js'),{populate}=require('./storm.cjs');
const assert=require('node:assert/strict'),g=new War(0,1,()=>{},3232,1,1,1,false);
populate(g,1000);
const start=performance.now(),samples=[];
for(const a of g.people){a.max*=100000;a.hp=a.max}
for(let i=1;i<=18000;i++){
 g.tick(0);assert.equal(g.over,-1);
 if(!(i%600)){
  global.gc?.();
  assert(g.people.every(u=>Number.isFinite(u.x+u.y+u.hp)));
  const {heapUsed,external,rss}=process.memoryUsage();
  samples.push({step:i,minutes:i/300,units:g.people.length,fields:g.fields.length,paths:g.paths.size,events:g.events.length,heapUsed,external,rss});
  console.log(JSON.stringify(samples.at(-1)))
 }
}
console.log(JSON.stringify({elapsedMS:performance.now()-start,steps:g.frame,simSeconds:g.frame*.2,postGC:!!global.gc}));
