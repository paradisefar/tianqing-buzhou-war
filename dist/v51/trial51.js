'use strict';
// Both manual sandbox and automated trials use the gameplay War implementation.
const Trial51=(()=>{
 const roster=recruits.filter(k=>k!==0);
 const legal=id=>Number.isInteger(id)&&id>=0&&id<300&&roster.includes(id%100);
 function check(o){
  if(!o||!['cost','equal','ai'].includes(o.mode)||!legal(o.left)||!legal(o.right)||!Number.isInteger(o.size)||o.size<1||o.size>(o.mode==='cost'?5000:100)||!Number.isInteger(o.map)||!maps[o.map])throw Error('试炼配置无效');
  return {...o,spells:!!o.spells}
 }
 function count(id,o){
  const cost=kinds[Math.floor(id/100)][id%100][5];
  const n=o.mode==='cost'?Math.floor(o.size/cost)*(id===101?2:1):o.size;
  if(n<1||n>240)throw Error('预算需能训练 1 至 240 名部众，请修改预算或造价');
  return n
 }
 function seed(g,o,index=0){
  check(o);
  if(o.mode==='ai')return;
  g.people=g.people.filter(a=>a.structure);
  const left=index%2,used=new Set();
  g.crossing={arena:true,side:-1,held:0,winner:'',options:o};
  for(let s=0;s<2;s++){
   const id=s===left?o.left:o.right,n=count(id,o),dir=s?-1:1;
   const rows=Math.ceil(Math.sqrt(n*1.5));
   for(let j=0;j<n;j++){
    const y=1350+((j%rows)-(rows-1)*.5)*32;
    const x=2160-dir*(110+((index>>1)%7)*13+Math.floor(j/rows)*34);
    let a=g.snap({x,y});
    if(used.has(a)){
     let best=Infinity;
     for(let i=0;i<centers.length;i++){
      if(!g.walkable[0][i]||used.has(i))continue;
      let d=(centers[i].x-x)**2+(centers[i].y-y)**2;
      if(d<best){best=d;a=i}
     }
    }
    used.add(a);
    const u=g.add(s,id%100,centers[a].x,centers[a].y);u.goal={x:2160+dir*50,y:1350};u.mode='march'
   }
  }
  g.spatial();g.vision()
 }
 function cast(g,s){
  if(g.frame%8)return;
  const army=g.army(s),enemies=g.army(1-s);
  for(const a of army){
   if(a.cool>0||a.wind||a.carrier||a.stun>0)continue;
   const d=arts[codeOf(a)],friend=d.target.startsWith('友');
   let u=nearest(friend?army:enemies,a,b=>b!==a&&!b.carrier&&(!d.target.endsWith('空')||!ground(b))&&(!d.target.endsWith('地')||ground(b)));
   if(!u||dist(u,a)>Math.max(160,d.range)+10)continue;
   const pos=polar(a,angle(a,u),Math.min(d.range,dist(u,a)));
   g.execute(s,{kind:'skill',ids:[a.id],target:u.id,pos})
  }
 }
 function step(g,manual=false){
  const l=g.army(0).length,r=g.army(1).length;
  if(!l||!r){g.over=l?0:1;g.crossing.winner='消灭对手';return}
  if(g.crossing.options.spells){if(!manual)cast(g,0);cast(g,1)}
 }
 function run(o,index,sample){
  check(o);const swap=index%2,seedValue=5100+(index>>1);
  const ai=o.mode==='ai',g=new War(Math.floor((swap?o.right:o.left)/100),1,()=>{},seedValue,o.map,Math.floor((swap?o.left:o.right)/100),1,!ai);
  seed(g,o,index);
  const count=[g.army(swap).length,g.army(1-swap).length];
  const limit=ai?6000:650;
  while(g.frame<limit&&g.over===-1){
   g.tick(ai?3:0);if(!ai)step(g);
   if(sample&&g.frame%(ai?150:20)===1)sample(g.people.filter(isArmy).map(a=>[Math.round(a.x),Math.round(a.y),+(a.s!==swap)]))
  }
  const data=s=>({remaining:g.army(s).length,health:Math.round(g.army(s).reduce((n,u)=>n+u.hp,0)),casts:g.sides[s].moves41.casts,harvest:g.sides[s].harvest,gems:g.sides[s].gems,kills:g.sides[s].kills});
  return {seed:seedValue,swap,seconds:g.frame/5,count,result:g.over<0?'timeout':!ai&&!g.army(0).length&&!g.army(1).length?'draw':g.over===swap?'win':'loss',left:data(swap),right:data(1-swap)}
 }
 return {check,seed,step,run,count}
})();
