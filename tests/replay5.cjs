'use strict';
// Run the actual browser worker script, including transfer ownership, to victory.
// Replay the same tick-stamped command in the JS fallback without the worker.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{Worker}=require('node:worker_threads');
const {once}=require('node:events'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../dist/v51'),opt=[0,1,3232,1,1,1,1];
const {War,Pass5,Crossing}=vm.runInNewContext(['war','pass','crossing'].map(n=>fs.readFileSync(dir+'/'+n+'.js','utf8')).join('\n')+';({War,Pass5,Crossing})');
async function run(){
 const worker=new Worker(`
  const {parentPort,workerData}=require('node:worker_threads'),vm=require('node:vm');
  globalThis.self=globalThis;
  globalThis.postMessage=(message,transfer)=>parentPort.postMessage(message,transfer);
  globalThis.importScripts=(...files)=>files.forEach(file=>vm.runInThisContext(require('node:fs').readFileSync(workerData+'/'+file,'utf8'),{filename:file}));
  importScripts('pass-worker.js');
  if(!globalThis.TQKernel?.solve)throw Error('WASM SIMD unavailable');
  parentPort.on('message',data=>self.onmessage({data}));
 `,{eval:true,workerData:dir});
 try{
  const g=new War(0,1,()=>{},3232,1,1,1,true);
  Pass5.seed(g,1000,true);worker.postMessage({opt});
  let buffer,points=0,commands=0;
  while(g.over===-1&&g.frame<1000){
   const orders=g.frame===80?[{kind:'cast',pos:{x:2140,y:1350}}]:[];
   const ready=once(worker,'message');
   worker.postMessage({orders,steps:4,buffer},buffer?[buffer]:[]);
   if(buffer)assert.equal(buffer.byteLength,0);
   const [d]=await ready;
   assert.equal(d.frame,g.frame);assert.deepEqual(d.orders,orders);
   for(const o of d.orders){assert.equal(g.execute(0,o),'');commands++}
   while(g.frame<d.snap.frame&&g.over<0){g.tick(0);Crossing.step(g)}
   assert.equal(g.frame,d.snap.frame);assert.equal(g.over,d.snap.over);
   assert.equal(g.people.length,d.n);assert.equal(g.crossing.held,d.snap.crossing.held);
   buffer=d.buf;
   const view=new Float64Array(buffer);
   for(let i=0;i<d.n;i++){
    const e=g.people[i];
    for(const key of ['id','x','y','hp','focus','ward','cool']){
     const value=view[Pass5.cols.indexOf(key)*d.n+i];
     if(value!==+(e[key]??0))assert.fail('frame '+g.frame+' id '+e.id+' '+key+' '+value+' vs '+e[key])
    }
   }
   points++;
  }
  assert.equal(g.over,0);assert.equal(commands,1);
  console.log('PASS Worker/WASM and serial JS replay',g.frame,points,commands,g.army(0).length,g.army(1).length,g.crossing.winner)
 }finally{await worker.terminate()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
