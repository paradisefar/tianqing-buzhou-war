"use strict";
const W=1440,H=810, TAU=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bank = y=>716+17*Math.sin(y/75)-14*Math.sin(y/42)-9;
const teams=['娲皇氏','共工氏'], gods=['补天','决水'], levels=['初阵','交锋','鏖战'], paint=['#68ffe2','#ff7256'];
const names=[['采玉人','玄甲卫','灵巫','麒麟','娲皇宫','镇水台'],['拾玉人','鳞爪','赤巫','赤虬','共工殿','望潮台']];
const blurbs=[['往返矿脉，运回灵玉','重甲近战，适合守渡','远程单攻，跟随前排','周围友军持续回血','训练部众，守卫本营','远射、收玉，添 8 人口'],['往返矿脉，运回灵玉','轻快近战，擅长奔袭','远程单攻，伤害更高','吐息溅射，压制密集阵形','训练部众，守卫本营','远射、收玉，添 8 人口']];
const spellInfo=['划出一片息壤，友军每秒恢复 13 点生命，免受洪水减速，持续 12 秒。','掀起洪流，敌军立即损失 40 点生命并减速，友军移速与攻速提升，持续 10 秒。'];
const kinds=[
  [[65,96,0,0,1,45,4,1,12,39],[166,74,17,22,1.05,55,4,1,15,50],[85,79,20,145,1.28,80,6,1,14,50],[315,81,35,42,1.15,155,10,3,21,75],[1750,0,26,176,1,0,0,0,56,157],[475,0,18,161,1.14,140,8,0,30,78]],
  [[65,96,0,0,1,45,4,1,12,39],[115,106,14,21,.81,50,3.5,1,15,47],[79,85,23,137,1.28,80,6,1,14,51],[255,86,30,96,1.32,155,10,3,22,82],[1750,0,26,176,1,0,0,0,56,170],[445,0,18,161,1.14,140,8,0,30,81]]
];
function icon(f,k){return k<4?4*f+k:8+2*f+k-4}
function closest(list,e,allow=()=>true){let best,score=1e6;for(const a of list){if(!allow(a))continue;const d=dist(a,e);if(d<score){best=a;score=d}}return best}
class War{
 constructor(f=0,level=1,notify=()=>{},seed=171){
  this.level=level;this.time=0;this.over=-1;this.id=0;this.notify=notify;this.seed=seed;
  this.people=[];this.mines=[];this.rites=[];this.fx=[];this.sides=[];this.flood=false;this.until=60;
  this.fords=[178,414,643].map((y,i)=>({x:bank(y),y,idx:i,title:['北渡','中渡','南渡'][i],value:0,owner:-1}));
  for(let s=0;s<2;s++){
   let x=a=>s?W-a:a;
   let p={s,f:s?1-f:f,jade:215,faith:45,q:[],kills:0,harvest:0,raised:0,hold:0,rally:null,skillUsed:0};
   this.sides.push(p);
   this.mines.push({x:x(177),y:244,s,n:3},{x:x(452),y:635,s,n:0});
   p.hq=this.add(s,4,x(212),431);
   for(let i=0;i<3;i++)this.add(s,0,x(165+i*26),295+i*26);
   this.add(s,1,x(347),395);this.add(s,1,x(346),452);this.add(s,2,x(300),423)
  }
  this.nextAI=1;this.nextMarch=[46,30,20][level];this.waves=0;this.aiPlan=0;this.alert=0;this.warned=false;
 }
 rnd(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 add(s,k,x,y,building=false){
  const p=this.sides[s],f=p.f;
  const [max,speed,atk,range,period,cost,sec,pop,r,w]=kinds[f][k];
  let e={s,f,k,x,y,max,speed,atk,range,period,pop,r,w,id:++this.id,hp:building?max*.3:max,work:building?sec:0,cd:0,hit:0,walking:false,face:s?-1:1,goal:null,lock:null,focus:null,wait:0,carrying:false,mine:null};
  this.people.push(e);
  if(k===0)e.mine=this.pickMine(e);
  if(k>0&&k<4)p.raised++;
  return e
 }
 own(s,k){return this.people.filter(e=>e.s===s&&e.hp>0&&(k==null||e.k===k))}
 army(s){return this.people.filter(e=>e.s===s&&e.hp>0&&e.k>0&&e.k<4)}
 supply(s){
  const p=this.sides[s],a=this.own(s);
  let t=a.filter(e=>e.k===5&&!e.work).length,n=a.reduce((v,e)=>v+e.pop,0),q=p.q.reduce((v,e)=>v+kinds[p.f][e.k][7],0);
  return {n,q,t,cap:Math.min(44,12+t*8)}
 }
 train(s,k){
  const p=this.sides[s],u=this.supply(s),d=kinds[p.f][k];
  if(k===3&&!u.t)return '先建成一座'+names[p.f][5];
  if(p.q.length>=7)return '队列已满，可点头像取消招募';
  if(u.n+u.q+d[7]>u.cap)return u.cap>=44?'已达人口上限':'人口不足，建造'+names[p.f][5]+'可增加 8 人口';
  if(d[5]>p.jade)return '灵玉不足，还差 '+Math.ceil(d[5]-p.jade);
  p.q.push({k,left:d[6],sec:d[6]});p.jade-=d[5];return ''
 }
 cancel(s,i){let p=this.sides[s],a=p.q.splice(i,1)[0];if(a)p.jade+=kinds[p.f][a.k][5]}
 pickMine(e){
  const a=this.own(e.s,0),dep=this.own(e.s).filter(u=>u.k>=4&&!u.work);
  let best,score=1e6;
  for(const m of this.mines){
   const val=dist(m,closest(dep,m)||e)+dist(e,m)*.25+Math.max(0,a.filter(w=>w.mine===m&&w!==e).length-3)*500;
   if(val<score){best=m;score=val}
  }return best
 }
 canBuild(s,b){
  if(this.sides[s].jade<140)return '建造需要 140 灵玉';
  if(b.x<75||b.x>W-75||b.y<110||b.y>H-70||Math.abs(b.x-bank(b.y))<105)return '请选两岸的平地';
  if(this.mines.some(m=>dist(m,b)<67)||this.people.some(e=>e.k>=4&&dist(e,b)<e.r+64))return '离矿脉或建筑太近';
  if(!this.people.some(e=>e.s===s&&e.hp>0&&!e.work&&dist(e,b)<(e.k===4?420:205)))return '请建在本营或己方部众附近';
  if(this.own(s,5).length>=4)return '最多同时拥有 4 座灵台';return ''
 }
 build(s,b){
  const msg=this.canBuild(s,b);if(msg)return msg;
  this.sides[s].jade-=140;this.add(s,5,b.x,b.y,true);this.ring(b,paint[this.sides[s].f],66);return ''
 }
 cast(s,b){
  const p=this.sides[s];if(p.faith<60)return '需要 60 神力，占领渡口可加快积攒';
  p.faith-=60;p.skillUsed++;let z={x:b.x,y:b.y,s,f:p.f,left:p.f?10:12,r:140};this.rites.push(z);
  if(p.f)for(const e of this.people)if(e.s!==s&&e.k<4&&dist(e,z)<=z.r)this.damage(e,40,s);
  this.ring(z,paint[p.f],140);this.notify((s?'敌方':'我方')+'施展了「'+gods[p.f]+'」','god');return ''
 }
 ring(b,c,r=35){this.fx.push({type:0,x:b.x,y:b.y,c,r,life:.55,d:.55})}
 command(group,b,target=null,mode='march'){
  const a=group.filter(e=>e.hp>0&&e.k<4);
  const cols=Math.ceil(Math.sqrt(a.length)), rows=Math.ceil(a.length/cols);
  const sign=a[0]?.s?-1:1;
  a.sort((u,v)=>u.k-v.k||u.y-v.y);
  a.forEach((u,i)=>{
   u.focus=null;u.lock=null;u.goal=null;u.force=false;u.wait=0;u.hold=false;
   if(u.k===0){u.mine=this.mines.includes(target)?target:null;if(u.mine)return}
   if(mode==='hold'){u.hold=true;return}
   if(target&&target.hp>0&&target.s!==u.s&&u.k){u.lock=target;return}
   let x=b.x+sign*(Math.floor((rows-1)*.5)*33-Math.floor(i/cols)*33),y=b.y+(i%cols-(cols-1)*.5)*35;
   if(this.fords.includes(target)&&a.length<10)x=b.x+((rows-1)/2-Math.floor(i/cols))*sign*30;
   u.goal={x:clamp(x,40,W-40),y:clamp(y,52,H-32)};u.force=mode==='move';
  })
 }
 route(e,b){
  if(e.f===1&&this.flood)return b;
  const a=e.x-bank(e.y),z=b.x-bank(b.y),side=Math.sign(a)||1;
  if(dist(e,b)<42)return b;
  let start=this.fords.find(c=>Math.abs(c.y-e.y)<48),end=this.fords.find(c=>Math.abs(c.y-b.y)<48);
  if(start&&end===start)return b;
  if(Math.abs(a)<48){
   if(start){
    let exit=Math.abs(z)<58?side:Math.sign(z);
    return {x:start.x+exit*87,y:start.y}
   }
   return {x:bank(e.y)+side*74,y:e.y}
  }
  if(side===Math.sign(z)&&Math.abs(z)>=54)return b;
  let gate=end&&Math.abs(z)<60?end:null;
  if(!gate){
    let best=1e6;
    for(const c of this.fords){let v=dist(c,e)+dist(c,b);if(v<best){best=v;gate=c}}
  }
  if(Math.abs(e.y-gate.y)>32)return {x:gate.x+side*87,y:gate.y};
  return gate===end&&Math.abs(z)<60?b:{x:gate.x-side*85,y:gate.y}
 }
 walk(e,b,dt,mult,reach=4){
  let free=e.f===1&&this.flood;
  if(!free&&Math.abs(b.x-bank(b.y))<55&&!this.fords.some(a=>Math.abs(a.y-b.y)<47)){
   let s=Math.sign(b.x-bank(b.y))||1;
   b={x:bank(b.y)+s*74,y:b.y}
  }
  if(dist(e,b)<=reach)return true;
  const t=this.route(e,b);let dx=t.x-e.x,dy=t.y-e.y,d=Math.hypot(dx,dy)||1,v=Math.min(d,dt*e.speed*mult);
  dx/=d;dy/=d;
  for(const a of this.people){
   if(a.k<4||a===b||dist(a,b)<a.r+12)continue;
   let ax=a.x-e.x,ay=a.y-e.y,front=ax*dx+ay*dy,across=ay*dx-ax*dy,limit=a.r+e.r*.86;
   if(front>0&&front<limit+12&&Math.abs(across)<limit&&front<d){
     let sign=across>0?-1:1,force=(limit-Math.abs(across))/limit+.7;
     let x=dx-dy*force*sign,y=dy+dx*force*sign,l=Math.hypot(x,y);dx=x/l;dy=y/l;
   }
  }
  e.x+=dx*v;e.y+=dy*v;e.walking=true;if(Math.abs(dx)>.1)e.face=Math.sign(dx);
  if(!free&&Math.abs(e.x-bank(e.y))<45&&!this.fords.some(a=>Math.abs(a.y-e.y)<=50))e.x=bank(e.y)+Math.sign(e.x-bank(e.y)||1)*45;
  return false
 }
 gather(e,dt,mult){
  if(!e.mine)return;
  const p=this.sides[e.s],target=e.carrying?(closest(this.people,e,u=>u.s===e.s&&u.k>=4&&!u.work&&u.hp>0)||p.hq):e.mine;
  if(!this.walk(e,target,dt,mult,e.carrying?target.r+7:29))return;
  e.wait+=dt;
  if(e.carrying&&e.wait>.16){p.jade+=9;p.harvest+=9;e.wait=0;e.carrying=false;
    if(!e.s)this.fx.push({x:e.x,y:e.y-34,type:2,c:'#ffed9d',text:'+9',life:.76,d:.76})}
  else if(!e.carrying&&e.wait>1.55+Math.max(0,e.mine.n-4)*1.05){e.carrying=true;e.wait=0}
 }
 damage(a,n,s){
  if(a.hp<=0)return;a.hp=Math.max(0,a.hp-n);a.hit=.15;
  if(a.k===4&&a.s===0&&this.alert<this.time){this.alert=this.time+8;this.notify('本营遇袭，速援！','danger')}
  if(!a.hp){this.ring(a,'#fff0bd',a.r*1.9);if(a.k<4)this.sides[s].kills++;if(a.k===4)this.over=s}
 }
 fight(e,a){
  let color=paint[e.f];e.face=a.x>e.x?1:-1;e.cd=e.period;e.swing=.22;
  this.fx.push({type:1,x:e.x,y:e.y-e.w*.36,tx:a.x,ty:a.y-a.w*.32,c:color,d:e.range>55?.23:.12,life:e.range>55?.23:.12,melee:e.range<=55});
  this.damage(a,e.atk,e.s);
  if(e.f&&e.k===3)for(const v of this.people)if(v!==a&&v.s!==e.s&&v.k<4&&dist(v,a)<54)this.damage(v,11,e.s)
 }
 stepUnit(e,dt){
  if(e.hp<=0)return;
  e.hit=Math.max(0,e.hit-dt);e.swing=Math.max(0,(e.swing||0)-dt);e.walking=false;
  if(e.work){e.work=Math.max(0,e.work-dt);e.hp=Math.min(e.max,e.hp+e.max*.7*dt/8);
   if(!e.work&&!e.s)this.notify(names[e.f][5]+'建成，人口上限 +8，灵兽已解锁','done');return}
  let v=1,haste=1,sealed=false;
  if(e.k<4){
   for(const z of this.rites)if(dist(e,z)<z.r){
    if(z.f){if(e.s===z.s){v=1.35;haste=1.38}else v*=.6}
    else if(z.s===e.s){e.hp=Math.min(e.max,e.hp+dt*13);sealed=true}
   }
   const river=Math.abs(e.x-bank(e.y))<130;
   if(this.flood&&river&&Math.abs(e.y-414)>53&&!sealed)v*=e.f?1.55:.43;
   if(e.f===0&&e.k===3)for(const other of this.people)if(other.s===e.s&&other.k<3&&other.hp>0&&dist(other,e)<118)other.hp=Math.min(other.max,other.hp+dt*4);
   if(e.k===0&&e.mine){this.gather(e,dt,v);return}
  }
  e.cd=Math.max(0,e.cd-dt*haste);if(e.lock?.hp<=0)e.lock=null;
  let a=e.lock;
  if(!a&&e.atk&&!e.force){
    let min=1e6;
    for(const t of this.people){
      if(t.s===e.s||t.hp<=0)continue;
      const d=dist(t,e)-t.r;
      if(d>e.range+(e.k>=4||e.hold?0:e.k===2?30:103))continue;
      let sc=d+(t.k===0?25:t.k>=4?38:0)-(t===e.focus?20:0)+(d<=e.range?0:34);
      if(sc<min){a=t;min=sc}
    }
  }
  e.focus=a;
  if(a){
   if(dist(a,e)<=e.range+a.r+1){if(!e.cd)this.fight(e,a)}
   else if(e.k<4&&!e.hold)this.walk(e,a,dt,v);
  } else if(e.goal&&this.walk(e,e.goal,dt,v,9)){e.goal=null;e.force=false}
 }
 ai(){
  const p=this.sides[1],u=this.supply(1),ar=this.army(1),foe=this.army(0);
  const siege=foe.filter(e=>dist(e,p.hq)<285),target=closest(siege,p.hq);
  const open=this.time>[62,41,26][this.level],want=ar.length+this.own(1,0).length;
  if(open&&!this.own(1,5).length&&p.jade>=140)this.build(1,{x:1050,y:540});
  else if(u.n+u.q>=u.cap-2&&p.jade>=140&&u.t<4)this.build(1,[{x:1050,y:540},{x:1042,y:345},{x:1204,y:587},{x:888,y:423}][u.t]);
  if(p.q.length<1+(this.level>0)&&this.time>=(this.nextRecruit||0)){
   let k=1,nw=this.own(1,0).length+p.q.filter(q=>!q.k).length;
   if(nw<(open&&u.t?[5,6,7][this.level]:4))k=0;
   else if(u.t&&p.jade>=155&&this.own(1,3).length<2&&ar.length>3)k=3;
   else if((ar.filter(e=>e.k===2).length<Math.floor(ar.length*.43)||this.rnd()<.15)&&p.jade>=80)k=2;
   if(!(open&&!u.t&&want>7&&!this.own(1,5).length)&&!this.train(1,k))this.nextRecruit=this.time+[10,5.3,4][this.level]
  }
  if(target&&ar.length&&this.time>(this.back||0)){
    this.command(ar.filter(e=>e.x>750||ar.length<7),target);this.back=this.time+4
  } else if(!target&&this.time>=this.nextMarch&&ar.length){
   const pts=this.fords.filter(g=>g.owner!==1),human=this.sides[0];
   let pt=pts.slice().sort((a,b)=>a.owner===0&&b.owner!==0?-1:1)[0];
   if(!this.waves)pt=this.fords[1];
   if(this.waves%3===1&&pts.length)pt=pts[pts.length-1];
   if(this.waves%3===2||ar.length>=[10,9,8][this.level]||!pt)pt=human.hq;
   if(human.hold>0){pt=this.level===0?closest(this.fords,p.hq):[...this.fords].sort((a,b)=>foe.filter(u=>dist(u,a)<185).length-foe.filter(u=>dist(u,b)<185).length)[0]}
   const squad=ar.filter(e=>!e.focus||dist(e,e.focus)>170||human.hold>0);
   this.command(squad,pt,pt===human.hq?null:pt);
   this.waves++;this.nextMarch=this.time+[26,19,15][this.level]
  }
  if(p.faith>=60&&ar.length&&foe.length&&this.time>(this.lastCast||0)){
   let pos=ar.find(a=>foe.filter(z=>dist(a,z)<134).length>=2);
   if(pos){this.cast(1,pos);this.lastCast=this.time+[52,34,22][this.level]}
  }
 }
 tick(dt,cpu=true){
  if(this.over!==-1)return;
  this.time+=dt;const phase=this.time%76,was=this.flood;
  this.flood=phase>=60;this.until=(this.flood?76:60)-phase;
  if(!this.flood&&this.until<=10&&!this.warned){this.notify('十秒后涨水，南北两渡将被淹没','warn');this.warned=true}
  if(this.flood!==was){this.warned=false;this.notify(this.flood?'天河倒灌！共工可涉水，娲皇宜走中渡':'水已退，南北渡口恢复通行','water')}
  if(cpu&&this.time>=this.nextAI){this.ai();this.nextAI=this.time+1.05}
  for(const p of this.sides){
   p.jade+=dt*1.15;
   let n=this.fords.filter(c=>c.owner===p.s).length;
   p.faith=Math.min(100,p.faith+dt*(.83+n*.9));p.hold=n===3?p.hold+dt:0;
   if(p.hold>=40){this.over=p.s;this.seal=true;return}
   if(p.q.length){
    let a=p.q[0];a.left-=dt;
    if(a.left<=0){let e=this.add(p.s,a.k,p.hq.x+(p.s?-1:1)*(58+this.rnd()*26),p.hq.y+this.rnd()*78-39);p.q.shift();
     if(a.k){if(p.rally)this.command([e],p.rally);else e.goal={x:p.hq.x+(p.s?-1:1)*(108+this.rnd()*40),y:p.hq.y-64+128*this.rnd()}}
    }
   }
  }
  for(const m of this.mines)m.n=this.people.filter(e=>e.mine===m).length;
  for(const e of this.people)this.stepUnit(e,dt);
  this.people=this.people.filter(e=>e.hp>0);
  let all=this.people;
  for(let i=0;i<all.length;i++){
   let e=all[i];
   for(let j=i+1;j<all.length;j++){
    let a=all[j];if(a.k>=4&&e.k>=4)continue;
    let dx=a.x-e.x,dy=a.y-e.y,rr=(a.r+e.r)*.95;if(Math.abs(dx)>rr||Math.abs(dy)>rr)continue;
    let d=Math.hypot(dx,dy);if(d>=rr)continue;
    if(d===0){d=1;dx=1}
    let f=(rr-d)*Math.min(.4,dt*6)/d;
    if(e.k<4){e.x-=dx*f;e.y-=dy*f}
    if(a.k<4){a.x+=dx*f;a.y+=dy*f}
   }
   if(e.k<4){e.x=clamp(e.x,32,W-32);e.y=clamp(e.y,48,H-24)}
  }
  for(const c of this.fords){
   let n=[0,0];for(const e of all)if(e.k>0&&e.k<4&&dist(e,c)<85)n[e.s]++;
   c.contest=n[0]>0&&n[1]>0;
   if(c.contest)continue;
   let s=n[0]?0:n[1]?1:-1;
   if(s<0){let def=c.owner===0?1:c.owner===1?-1:0;c.value+=clamp(def-c.value,-dt*.14,dt*.14);continue}
   c.value=clamp(c.value+(s===0?1:-1)*dt*.25,-1,1);
   let old=c.owner;
   if(Math.abs(c.value)>=1)c.owner=c.value>0?0:1;
   else if((c.owner===0&&c.value<=0)||(c.owner===1&&c.value>=0))c.owner=-1;
   if(old!==c.owner){this.ring(c,c.owner<0?'#fff1c4':paint[this.sides[c.owner].f],83);this.notify(c.title+(c.owner===0?'已由我方占领':c.owner===1?'已被敌军占领':'已失守'),c.owner===0?'done':'warn')}
  }
  this.fx=this.fx.filter(e=>(e.life-=dt)>0);this.rites=this.rites.filter(e=>(e.left-=dt)>0)
 }
}
if(typeof module!=='undefined')module.exports={War,dist,bank,kinds};
