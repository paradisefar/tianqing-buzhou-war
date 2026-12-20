'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {War,TQBalance:B,study,match41}=require('../dist/v51/war.js');
const {api}=require('../server/control.cjs');
const seed={id:0,values:{}};
const changes={'u.1.hp':321,'u.1.attack':39,'u.1.period':2,'u.101.pop':4,'s.1.cd':6,'s.1.effect':12,'t.0.require':2,'t.0.jade':72,'b.W1.time':12,'b.W1.jade':44,'e.jade':999,'e.workers':7,'m.1.6':3};
async function main(){
 assert.deepEqual(B.validate(B.base),{});
 for(const data of [{a:1},{'u.1.hp':0},{'s.1.cd':Infinity},{'e.base':200},{'u.101.pop':3},{'t.0.require':2,'t.2.require':0},JSON.parse('{"__proto__":1}')])assert.throws(()=>B.validate(data));
 for(const invalid of [{'home.title':'<script>'},{'home.notice':'x'.repeat(57)},{'home.trial':0,'home.pass5':0,'home.online':0,'home.begin':0,'home.dojo':0},{'g.map':999},{'h.5.time':-1}])assert.throws(()=>B.validate(invalid));
 for(const [key,field] of Object.entries(B.fields)){
  if(field.length)continue;
  for(const n of [field.min-field.step,field.max+field.step])assert.throws(()=>B.validate({[key]:n}),undefined,key)
 }
 const rules={'e.cap':34,'e.base':24,'e.tower':8,'e.mine':4,'g.army':7,'g.supply':40,'g.train':200,'g.study':50,'h.4.rate':150};
 for(let f=0;f<3;f++)for(const k of [4,5,9,10,11,12])rules['h.'+(100*f+k)+'.hp']=5000+100*f+k;
 B.apply({id:1,values:rules});
 for(let f=0;f<3;f++){
  const w=new War(f),base=w.own(0,4)[0];
  assert.equal(base.max,5004+100*f);
  for(const k of [5,9,10,11,12]){
   const u=w.add(0,k,875,250,true);
   assert.equal(u.max,5000+f*100+k);assert.equal(u.hp,u.max*.4);u.work=0
  }
  assert.equal(w.supply(0).cap,34);
  if(f===0){
   assert.equal(w.own(0,1).length,7);
   base.q=[{left:10,k:1}];w.produce(base);const train=10-base.q[0].left;
   base.q=[{left:10,id:1}];w.produce(base);assert(Math.abs(train/(10-base.q[0].left)-4)<.001)
  }
 }
 B.apply({id:1,values:changes});
 let g=new War();const guard=g.own(0,1)[0],foe=g.own(1,6)[0];
 assert.equal(guard.max,321);assert.equal(guard.period,.5);assert.equal(guard.atk,39);assert.equal(g.own(1,1)[0].pop,2);
 assert.equal(g.sides[0].jade,999);assert.equal(g.own(0,0).length,7);assert.equal(match41(guard,foe),3);
 assert.equal(B.arts[1].cd,1.5);assert.equal(g.cost(0,0).j,72);assert.equal(study(g,0,'W1',true).sec,3);
 assert.equal(study(g,0,'W1',true).j,44);assert(g.checkTech(0,0).includes('精采'));
 B.apply(seed);assert.equal(new War().own(0,1)[0].max,169);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tq51-'));process.env.TQ_DATA=dir;
 const key=crypto.randomBytes(32).toString('base64url'),hash=crypto.createHash('sha256').update(key).digest('hex');
 const a=api({hash});await a.ready;
 const exec=(route,body,token='')=>a.execute(route,body?'POST':'GET',body,token,'local');
 await assert.rejects(exec('login',{key:'bad'}),{status:401});
 await assert.rejects(exec('publish',{base:0,values:changes}),{status:401});
 const {token}=await exec('login',{key});
 await assert.rejects(exec('publish',{base:0,values:{'e.jade':-1}},token),{status:400});
 const results=await Promise.allSettled([exec('publish',{base:0,values:changes},token),exec('publish',{base:0,values:{}},token)]);
 assert.equal(results[0].status,'fulfilled');assert.equal(results[1].reason.status,409);
 assert.deepEqual(await exec('current'),{id:1,values:changes});
 const b=api({hash});await b.ready;assert.equal(b.revision.id,1);
 await assert.rejects(exec('publish',{base:0,values:{}},token),{status:409});
 await assert.rejects(exec('rollback',{base:1,id:7},token),{status:400});
 assert.deepEqual(await exec('rollback',{base:1,id:0},token),{id:2,values:{}});
 assert.equal((await exec('history',null,token)).items.length,3);
 assert.deepEqual((await exec('version',{id:1},token)).values,changes);
 await exec('logout',{},token);await assert.rejects(exec('history',null,token),{status:401});
 for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));fs.rmdirSync(dir);
 console.log('PASS',Object.keys(B.fields).length,'fields, numeric bounds, dependencies, gameplay, login, concurrency, persistence and rollback')
}
main().catch(e=>{console.error(e);process.exitCode=1});
