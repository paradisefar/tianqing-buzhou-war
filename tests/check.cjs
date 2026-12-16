'use strict';
const assert=require('node:assert/strict');
const {War,cell,dist,teams}=require('../dist/v3/war.js');
const {Duel,server}=require('../start.cjs');
const wait=(g,n,cpu=0)=>{for(let i=0;i<n*20;i++)g.tick(cpu)};
const pt=(x,y)=>({x,y});
const test=(label,fn)=>{fn();console.log('OK',label)};
const {recruits,kinds,names,traits,builds,W,H,ground,isArmy}=require('../dist/v3/war.js');
const nearby=(g,x,y,s=0)=>pt(g.sides[s].hq.x+x,g.sides[s].hq.y+y);
test('All 18 building variants use double health during construction, after completion and under damage',()=>{
 const old=new Map([[4,2280],[5,500],[9,620],[10,530],[11,600],[12,610]]);
 for(let f=0;f<3;f++){
  const g=new War(f);
  for(let [k,num] of old){
   const b=k===4?g.sides[0].hq:g.add(0,k,500,400,true);
   assert.equal(b.max,2*num);
   if(b.work){
    assert.equal(b.hp,.27*b.max);
    while(b.work>0)g.produce(b)
   }
   assert(Math.abs(b.hp-b.max)<.001);
   g.damage(b,num,1);assert(Math.abs(b.hp-num)<.001);assert.equal(g.over,-1)
  }
  assert.equal(g.blocks[0].max,420);assert.equal(kinds[f][0][0],65)
 }
});
const setChoice=(d,i,key,value)=>d.act(d.seats[i],{kind:'pick',key,value});
const readyUp=(d,i,on=true,revision=d.revision)=>d.act(d.seats[i],{kind:'ready',on,revision});
function startReady(d){
 const now=Date.now();
 assert(!d.game);assert(d.canStart());
 for(const p of d.seats){d.touch(p,now);readyUp(d,p.side)}
 d.tick(now);assert(d.next>now);d.seats.forEach(p=>d.touch(p,now+2000));d.tick(now+3999);assert(!d.game);
 d.tick(now+4000);assert(d.game);assert.equal(d.game.frame,0)
}
test('LAN room validates authority, readiness revisions, cancellation, occupancy and reconnect',()=>{
 const d=new Duel(),a=d.join(d.code);
 let now=Date.now();
 setChoice(d,0,'faction',2);setChoice(d,0,'map',2);readyUp(d,0);
 assert(!d.seats[0].ready);assert(!d.game);assert.equal(d.sync(a).room.seats[0].faction,2);
 const b=d.join(d.code),before={...d.options};
 for(let [k,v] of [['map',1],['rate',2],['fog',1],['mode',1],['left',0],['right',2]])setChoice(d,1,k,v);
 for(let [k,v] of [['map',3],['faction',-1],['faction',1.1],['rate',4],['fog',-1],['mode','1']])setChoice(d,0,k,v);
 assert.deepEqual(d.options,before);d.tick(now);assert(!d.game&&!d.next);
 readyUp(d,0);d.tick(now);assert(!d.next);
 const rev=d.revision;
 setChoice(d,1,'faction',2);readyUp(d,1,true,rev);
 assert(d.seats.every(p=>!p.ready));assert.equal(d.options.left,2);assert.equal(d.options.right,2);
 readyUp(d,0);readyUp(d,1);d.tick(now);assert(d.next);
 assert.equal(d.snapshot(d.seats[1],now).room.seconds,4);
 readyUp(d,0,false);assert(!d.next);d.tick(now+4000);assert(!d.game);
 readyUp(d,0);d.tick(now);assert(d.next);
 setChoice(d,0,'fog',1);assert(!d.next&&d.seats.every(p=>!p.ready));
 readyUp(d,1);readyUp(d,0);d.tick(now);
 d.seats[1].at=now-4900;d.tick(now+100);assert(!d.next);assert(!d.sync(a).room.seats[1].online);
 assert.equal(d.join(d.code,b.token).side,1);assert.equal(d.seats.length,2);
 assert(d.seats.every(p=>!p.ready));
 const out=d.sync({...a,actions:[{kind:'leaveRoom',seq:1,round:0}]});
 assert(out.leftRoom);assert.equal(d.sync(b).side,0);assert.equal(d.sync(b).room.seats[0].faction,2);
 assert(d.sync(a).error);d.seats[0].at=Date.now()-50000;d.tick();assert.equal(d.seats.length,0);
});
test('LAN room starts all 27 faction/map pairings × both vision modes × both win conditions',()=>{
 let n=0;
 for(let f=0;f<3;f++)for(let e=0;e<3;e++)for(let m=0;m<3;m++)for(let fog=0;fog<2;fog++)for(let win=0;win<2;win++){
  const d=new Duel(),a=d.join(d.code),b=d.join(d.code);
  const rate=[.25,.5,.75,1,1.5,2][n++%6];
  setChoice(d,0,'faction',f);setChoice(d,1,'faction',e);setChoice(d,0,'map',m);
  setChoice(d,0,'fog',fog);setChoice(d,0,'mode',win);setChoice(d,0,'rate',rate);
  startReady(d);
  for(const seat of [a,b]){
   let st=d.sync(seat);assert.equal(st.round,1);assert(!st.room);
   assert.deepEqual([st.map,st.mode,st.fog,st.rate,st.sides[0].f,st.sides[1].f],[m,win,fog,rate,f,e]);
   assert.equal(st.people.some(v=>v.s!==seat.side),!!fog);
   assert.equal(st.sides[1-seat.side].jade,undefined)
  }
  const locked={...d.options};setChoice(d,0,'map',(m+1)%3);setChoice(d,1,'faction',(e+1)%3);
  assert.deepEqual(d.options,locked);
  d.seats[1].at=Date.now()-50000;d.tick();assert.equal(d.game.frame,0);assert.equal(d.seats.length,2)
 }
});
test('Shared clock, six LAN rates, pauses, authority, invalid values and rematch default',()=>{
 const {GAME_RATES,DEFAULT_RATE}=require('../dist/v3/war');
 assert.deepEqual(GAME_RATES,[.25,.5,.75,1,1.5,2]);assert.equal(DEFAULT_RATE,.5);
 let d=new Duel(),a=d.join(d.code),b=d.join(d.code),now=Date.now();
 startReady(d);
 const run=n=>{for(let i=0;i<n;i++)d.tick(now)};
 run(40);assert.equal(d.game.time,1);assert.equal(d.snapshot(d.seats[1],now).rate,.5);
 const speed=(value,side=0)=>d.act(d.seats[side],{kind:'speed',value});
 speed(2,1);speed(0);speed(3);speed(-1);speed('1');assert.equal(d.rate,.5);
 for(let v of GAME_RATES){
  let before=d.game.frame;
  speed(v);run(80);assert.equal(d.game.frame-before,v*80);
  for(let p of d.seats)assert.equal(d.snapshot(p,now).rate,v)
 }
 let frame=d.game.frame;d.seats[0].paused=true;run(80);assert.equal(frame,d.game.frame);
 d.game.over=1;d.seats.forEach(p=>d.act(p,{kind:"again"}));startReady(d);assert.equal(d.rate,.5);assert.equal(d.game.frame,0)
});
test('27 faction and arena combinations, area, rotations, harvesting, vision and spells',()=>{
 assert.equal(W*H,10*1440*810);
 for(let f=0;f<3;f++)for(let b=0;b<3;b++)for(let m=0;m<3;m++){
  let g=new War(f,0,()=>{},321,m,b);
  assert(!g.sees(0,g.sides[1].hq));assert(!g.sees(1,g.sides[0].hq));g.sides[0].faith=100;
  assert(g.execute(0,{kind:'cast',pos:g.sides[1].hq}));assert.equal(g.sides[0].faith,100);
  assert.equal(g.army(0).length,f===1?6:4);assert.equal(g.army(1).length,b===1?6:4);
  assert.equal(g.camps.length,10);assert.equal(g.mines.length,20);
  for(let i=0;i<5;i++)assert.equal(dist(g.camps[i+5],pt(W-g.camps[i].x,H-g.camps[i].y)),0);
  assert(g.people.every(e=>e.sight>90&&e.armor<10));
  wait(g,7);assert(g.sides.every(p=>p.harvest>0&&p.gems>0));
 }
});
test('Navmesh change after breaking stone, detection and weather',()=>{
 let g=new War(0,1,()=>{},4,1,2),rock=g.blocks[0],b=g.trees[0];
 assert.equal(g.walkable[0][cell(rock)],0);assert.equal(g.towards({k:7,x:300,y:400},rock),rock);
 let u=g.add(0,8,rock.x-140,rock.y);
 assert(!g.execute(0,{kind:'order',ids:[u.id],pos:rock,mode:'march',enemy:-1}));
 wait(g,14);assert.equal(rock.hp,0);assert.equal(g.walkable[0][cell(rock)],1);
 g.people=[];u=g.add(1,2,b.x,b.y);let z=g.add(0,1,b.x-100,b.y);g.vision();assert(u.wood&&!g.sees(0,u));
 g.add(0,6,b.x-100,b.y);g.vision();assert(g.sees(0,u));let radius=g.sight(z);wait(g,47);assert(g.flood&&g.sight(z)<radius);wait(g,16);assert(!g.flood);
});
test('Production requirements, every unit and building, research limits, cancellation, supply, expansion',()=>{
 assert.equal(new Set(traits.flat().filter(Boolean)).size,27);
 for(let f=0;f<3;f++){
 let g=new War(f),p=g.sides[0];p.jade=9999;p.amber=9999;const cmd=o=>g.execute(0,o);
 assert(cmd({kind:'tech',id:1}));assert(cmd({kind:'train',k:7}));assert(g.need(0,12));
 for(let [k,x,y] of [[9,160,-145],[10,120,169],[5,244,42]])assert.equal(cmd({kind:'build',k,pos:nearby(g,x,y)}),'');
 if(f===1){assert.equal(g.own(0,0).length,3);for(let j=0;j<3;j++)assert(!cmd({kind:'train',k:0}))}
 wait(g,11);assert.equal(g.supply(0).cap,36);
 assert.equal(cmd({kind:'build',k:12,pos:nearby(g,-182,-61)}),'');
 let b=g.camps[1];g.add(0,2,b.x,b.y+96);g.vision();
 assert.equal(cmd({kind:'build',k:11,pos:b}),'');
 wait(g,13);assert(g.has(0,11));assert.equal(g.supply(0).cap,44);assert(g.own(0,0).some(a=>a.mine===2));
 if(f===0){assert(p.links>=4);assert(cmd({kind:'invoke'}));wait(g,5);let prior=p.stock;assert.equal(cmd({kind:'invoke'}),'');assert.equal(p.stock,prior-45);assert.equal(p.concd,8)}
 let n=p.jade;assert(!cmd({kind:'train',k:0,producer:p.hq.id}));assert(!cmd({kind:'cancel',id:p.hq.id,i:0}));assert.equal(n,p.jade);
 assert(!cmd({kind:'train',k:1,producer:p.hq.id}));assert(!cmd({kind:'train',k:7,producer:g.own(0,9)[0].id}));assert(!cmd({kind:'tech',id:4}));
 assert.equal(g.own(0).filter(e=>e.q.length).length,3);
 wait(g,17);assert.equal(g.own(0,1).length,f===1?6:3);assert(g.has(0,7));assert(!cmd({kind:'train',k:8}));
 assert(!cmd({kind:'tech',id:5}));assert(cmd({kind:'tech',id:6}));wait(g,20);assert(cmd({kind:'tech',id:6}));
 for(let n=1;n<=3;n++){assert(!cmd({kind:'tech',id:0}));wait(g,22);assert.equal(p.tech[0],n)}
 assert(cmd({kind:'tech',id:0}));assert(g.has(0,8));
 assert.equal(recruits.filter(k=>isArmy({k})).length,15);
 for(let k of recruits){
  g.people=g.people.filter(e=>e.structure||!e.k);p.stock=p.stockMax;
  let n=g.own(0,k).length;assert.equal(cmd({kind:'train',k}),'',names[f][k]);
  wait(g,20);assert.equal(g.own(0,k).length,n+(k===1&&f===1?2:1),names[f][k]);assert(kinds[f][k][12]>=140)
 }
 }
});
test('Egg concurrency, solar mode, remote spawn, supply refund, disconnected buildings',()=>{
 let g=new War(1),p=g.sides[0],h=p.hq;
 for(let i=0;i<4;i++)assert.equal(g.execute(0,{kind:'train',k:1}),'');
 assert.equal(p.stock,0);assert.equal(g.execute(0,{kind:'invoke'}),'');assert.equal(p.stock,3);
 assert(!g.execute(0,{kind:'cancel',id:h.id,i:3}));assert.equal(p.stock,4);
 wait(g,5);assert.equal(g.own(0,1).length,10);
 g=new War(2);p=g.sides[0];h=p.hq;
 let gate=g.add(0,12,1300,930);g.network();assert.equal(p.stockMax,125);
 assert(!g.execute(0,{kind:'rally',id:h.id,pos:pt(1400,930)}));assert(!g.execute(0,{kind:'invoke'}));
 assert(!g.execute(0,{kind:'train',k:1}));wait(g,2.5);
 assert(g.own(0,1).some(e=>dist(e,gate)<180));assert(p.on);
 g=new War(0);h=g.sides[0].hq;let a=g.add(0,5,h.x+380,h.y),b=g.add(0,9,h.x+752,h.y);
 g.network();assert(b.powered);g.damage(a,9999,1);assert(!b.powered)
});
test('Manual focus, queued actions and loss of vision',()=>{
 let g=new War(2,1,()=>{},4,2,1),a=g.army(0).find(e=>e.k===2);
 let e=g.add(1,1,a.x+112,a.y),other=g.add(1,1,a.x+55,a.y);
 g.vision();assert(!g.execute(0,{kind:'order',ids:[a.id],mode:'march',enemy:e.id,pos:pt(e.x,e.y)}));
 g.stepUnit(a);assert.equal(e.hp,e.max);assert.equal(g.shots[0].id,e.id);for(let i=0;i<5;i++){g.frame++;require('../dist/v3/war').stepD(g)}assert(e.hp<e.max);assert.equal(other.hp,other.max);
 e.x=3500;e.y=1875;g.vision();g.stepUnit(a);assert.equal(a.lock,0);assert(a.goal.x<2000)
});
test('Army orders, waypoints, skill cooldown, stop, patrol, enemy ownership',()=>{
 const g=new War(),a=g.army(0),order=(mode,x,append=false)=>g.execute(0,{kind:'order',mode,ids:a.map(e=>e.id),pos:pt(x,408),append,form:1});
 assert(!order('march',445));assert(!order('move',360,true));assert(a.every(e=>e.orders.length===1));
 assert(!order('hold',10));assert(a.every(e=>!e.orders.length&&e.mode==='hold'&&!e.goal));assert(!order('patrol',445));assert(a.every(e=>e.patrol));
 let o={kind:'skill',ids:[a[0].id]};assert(g.execute(1,o));assert(!g.execute(0,o));assert(g.execute(0,o));assert(!order('stop',100));assert(a.every(e=>!e.patrol));
});
test('Victory by three sites, victory setting can restrict win to base, mining depletes',()=>{
 for(let mode of [0,1]){
 let g=new War(0,1,()=>{},9,0,1,mode);
 g.fords.forEach(b=>g.add(0,1,b.x,b.y));g.mines[0].left=10;wait(g,47);
 assert.equal(g.mines[0].left,0);assert.equal(g.over,mode?-1:0);
 if(mode){g.damage(g.sides[1].hq,9999,0);assert.equal(g.over,0);assert(!g.seal)}
 }
});
test('Solo command replay matches state and frame on all maps',()=>{
 for(let m=0;m<3;m++){
 const sim=()=>new War(m,1,()=>{},5147,m,(m+1)%3),g=sim(),log=[];
 const send=o=>{if(!g.execute(0,o))log.push([g.frame,o])};
 while(g.over===-1&&g.frame<8400){
  if(!g.frame)send({kind:'build',k:9,pos:nearby(g,160,-145)});
  if(g.frame%189===0)send({kind:'train',k:1});
  if(g.frame%460===0)send({kind:'order',mode:'march',ids:g.army(0).map(a=>a.id),pos:pt(g.fords[1].x,g.fords[1].y)});
  g.tick(2)
 }
 let h=sim(),arr=JSON.parse(JSON.stringify(log));
 while(h.frame<g.frame&&h.over<0){while(arr.length&&arr[0][0]===h.frame)h.execute(0,arr.shift()[1]);h.tick(2)}
 assert.deepEqual([h.frame,h.stats,h.over,h.events,h.people],[g.frame,g.stats,g.over,g.events,g.people]);
 }
});
async function network(){
 const d=new Duel(1,2,1),app=server(d);
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+app.address().port;
 const req=async(route,obj)=>{let r=await fetch(url+'/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});return r.json()};
 const join=()=>req('join',{room:d.code}),sync=(p,actions=[])=>req('sync',{token:p.token,actions});
 try{
  for(const route of ['/','/war.js','/sculpture.js','/snow.webp','/duel.js','/art/30.webp'])assert((await fetch(url+route)).ok);
  assert((await req('join',{room:''})).error);
  let a=await join(),b=await join();assert.equal(a.side,0);assert.equal(b.side,1);assert((await join()).error);
  d.tick();assert.equal(d.game,null);
  const submit=async(p,kind,o={})=>sync(p,[{round:d.round,seq:++p.seq,kind,...o}]);
  const prepare=async(p)=>submit(p,'ready',{on:true,revision:(await sync(p)).room.revision});
  const countdown=()=>{const start=Date.now();d.tick(start);assert(d.next);d.seats.forEach(p=>d.touch(p,start+2000));d.tick(start+4000);assert(d.game)};
  await prepare(a);assert(!(await sync(b)).people);await prepare(b);countdown();d.tick();assert.equal(d.game.map,1);
  for(let p of [a,b]){let snap=await sync(p);assert(snap.people.every(e=>e.s===p.side));assert.equal(snap.sides[1-p.side].jade,undefined);assert.equal(snap.sides[p.side].jade,d.game.sides[p.side].jade)}
  const cmd=(seq,kind,params={})=>({seq:seq+1,kind,round:1,...params});
  let act=[cmd(1,'train',{k:1})];await sync(a,act);await sync(a,act);assert.equal(d.game.sides[0].hq.q.length,1);
  await sync(b,[cmd(1,'build',{k:9,pos:nearby(d.game,-160,145,1)})]);assert(d.game.own(1,9).length);
  await sync(a,[cmd(2,'pause',{on:true})]);assert((await sync(b)).waiting);
  await sync(a,[cmd(3,'pause',{on:false})]);assert(!(await sync(b)).waiting);
  assert.equal((await req('join',{room:d.code,token:b.token})).side,1);
  let speedCmd=(seq,value)=>cmd(seq,'speed',{value});
  assert.equal((await sync(a,[speedCmd(4,.25)])).rate,.25);
  assert.equal((await sync(b,[speedCmd(2,2)])).rate,.25);
  assert.equal((await sync(b)).rate,.25);
  await sync(b,[cmd(3,'surrender')]);assert.equal((await sync(a)).over,0);
  const back=await sync(a,[cmd(5,'again',{swap:true})]);assert(back.room&&!back.people);
  assert.equal((await sync(b)).over,0);assert(!back.room.seats[1].here);
  await sync(b,[cmd(4,'again',{swap:true})]);d.tick();assert(!d.game);
  a.seq=(await sync(a)).seq;b.seq=(await sync(b)).seq;
  assert.deepEqual((await sync(a)).room.seats.map(p=>p.faction),[1,2]);
  await prepare(a);await prepare(b);d.tick();assert(d.next);
  let changed=await submit(a,'pick',{key:'map',value:2});
  assert.equal(changed.room.seconds,0);assert(changed.room.seats.every(p=>!p.ready));
  await submit(a,'pick',{key:'fog',value:1});await submit(a,'pick',{key:'mode',value:1});
  await submit(a,'pick',{key:'rate',value:.75});await submit(b,'pick',{key:'faction',value:1});
  await prepare(a);await prepare(b);countdown();
  const state=await sync(b);
  assert.deepEqual([state.round,state.map,state.mode,state.rate,state.fog,...state.sides.map(p=>p.f)],[2,2,1,.75,1,1,1]);
  assert(state.people.some(o=>o.s===0));
  console.log('OK LAN HTTP 2 clients, setup, filtered state, orders, sequence, reconnect, pause, end, new selections and same-faction rematch')
 }finally{app.close()}
}
network().catch(err=>{console.error(err);process.exitCode=1})
