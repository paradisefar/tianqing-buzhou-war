'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {War}=require('../dist/v41/war.js'),{populate}=require('./storm.cjs');
const wasm=globalThis.TQKernel;
assert(wasm?.ready());
const digest=g=>crypto.createHash('sha256').update(JSON.stringify([g.frame,g.people,g.sides,g.shots,g.mines,g.fx,g.seed])).digest('hex');
for(let m=0;m<3;m++){
 const a=new War(m,1,()=>{},167,m,(m+1)%3,0,false),b=new War(m,1,()=>{},167,m,(m+1)%3,0,false);
 for(let g of [a,b])populate(g,m===1?400:160);
 for(let i=0;i<120;i++){
  globalThis.TQKernel=wasm;a.tick(0);globalThis.TQKernel=undefined;b.tick(0);
  if(i%10===9)assert.equal(digest(a),digest(b),'different state at '+m+' / '+i)
 }
 console.log('OK JS/WASM identical',m,120)
}
globalThis.TQKernel=wasm;
