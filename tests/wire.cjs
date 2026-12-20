'use strict';
const assert=require('node:assert/strict');
const Stream=require('../dist/v51/wire.js'),Duel=require('../dist/v51/authority.js');
const {populate}=require('./storm.cjs');
const normalize=row=>JSON.parse(JSON.stringify(row,(k,v)=>v??undefined));
for(const n of [100,200,400,800]){
 const duel=new Duel(1,0,1,0);
 duel.join(duel.code);duel.join(duel.code);duel.begin(Date.now());
 const g=duel.game;populate(g,n);
 const a=new Stream(),b=new Stream();
 let plain=0,real=0;
 for(let i=0;i<48;i++){
  if(i===12||i===24)g.clear=!g.clear;
  g.tick(0);const state=duel.snapshot(duel.seats[0]);
  const buf=a.encode(state);real+=buf.byteLength;plain+=Buffer.byteLength(JSON.stringify(state));
  const got=b.decode(buf);
  if(i%6===0||i>=39&&i<=41)assert.deepEqual(normalize(got),normalize(state));
  assert.equal(got.sides[1].jade,undefined);
  assert.equal(got.people.length,state.people.length);
  assert.equal(got.people.at(-1).id,state.people.at(-1).id)
 }
 console.log('OK snapshots',n,'plain',Math.round(plain/48),'wire',Math.round(real/48),'saved%',Math.round((1-real/plain)*100))
}
