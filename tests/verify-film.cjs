const {War}=require('../dist/v41/war'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const tape=vm.runInNewContext(fs.readFileSync('dist/v41/example.js','utf8')+';sampleTape');
function run(n){
 let [f,l,seed,m,b,mode,fog]=tape.opt,g=new War(f,l,()=>{},seed,m,b,mode,!!fog),i=0,rows=[];
 while(g.over<0&&g.frame<tape.frames)for(let j=0;j<n&&g.over<0&&g.frame<tape.frames;j++){
 while(tape.log[i]?.[0]===g.frame)assert(!g.execute(0,tape.log[i++][1]));
 g.tick(2);if(!(g.frame%200)||g.over!==-1)rows.push([g.frame,crypto.createHash('sha256').update(JSON.stringify([g.people,g.sides,g.events,g.fx,g.fields,g.mines,g.seed,g.fords])).digest('hex')])
 }
 assert.equal(g.over,tape.winner);assert.equal(g.frame,tape.frames);return rows
}
let a=run(1);assert.deepEqual(a,run(4));console.log(JSON.stringify(a));
