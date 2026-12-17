'use strict';
// Self-contained, deterministic 100 vs 100 skirmish. No changes to the shared network protocol.
const Crossing=(()=>{
 function seed(g){
  g.people=g.people.filter(e=>e.structure);
  g.crossing={held:0,side:-1,winner:''};
  const taken=new Set();
  for(let s=0;s<2;s++){
   const p=g.sides[s];p.trained=0;p.faith=100;p.jade=p.amber=0;
   for(let j=0;j<100;j++){
    const rank=Math.floor(j/10),w=j%10;
    const type=(s?[1,1,1,6,2,2,2,3,8,18]:[1,1,1,1,6,2,2,3,8,18])[rank];
    let x=2160+(s?1:-1)*(65+rank*34+Math.abs(w-4.5)*9),y=1350+(w-4.5)*35;
    let cell=g.snap({x,y},0);
    if(taken.has(cell)){
     let best=Infinity;
     for(let i=0;i<centers.length;i++){
      if(!g.walkable[0][i]||taken.has(i))continue;
      const e=centers[i],d=(e.x-x)**2+(e.y-y)**2;if(d<best){cell=i;best=d}
     }
    }
    taken.add(cell);
    const a=g.add(s,type,centers[cell].x,centers[cell].y);
    a.mode='march';a.goal={x:2160+(s?-1:1)*(65+rank*4),y:1350+(w-4.5)*13};
   }
  }
  g.spatial();g.vision();
 }
 function step(g){
  if(!g.crossing||g.over>=0)return;
  const t=g.crossing,owner=g.fords[1].owner;
  if(t.side!==owner){t.side=owner;t.held=0}
  if(owner!==-1&&++t.held>=225){g.over=owner;t.winner=t.pass?'守住了天门':'守住了中渡';return}
  if(g.frame%5===0){
   const army=g.army(1);
   if(!army.length||!g.army(0).length){g.over=army.length?1:0;t.winner='击退了对岸守军';return}
   if(g.frame%25===0){
    for(const a of army){
     if(!a.focus&&!a.goal&&!a.wind&&!a.lock&&Math.abs(a.x-2160)>48){
      a.mode='march';a.goal={x:2160,y:1350+(a.id%7-3)*10}
     }
    }
    // Aim the tide first. The player can leave the mark before the pull.
    const targets=g.army(0).filter(u=>ground(u)&&g.sees(1,u));
    for(const k of [3,2]){
     let best,foe,near=k===3?200:158;
     for(const caster of army){
      if(caster.k!==k||caster.cool||caster.wind||caster.lock)continue;
      for(const u of targets){
       const d=Math.hypot(u.x-caster.x,u.y-caster.y);
       if(d<near){near=d;best=caster;foe=u}
      }
     }
     if(best)g.execute(1,{kind:'skill',ids:[best.id],pos:{x:foe.x,y:foe.y}})
    }
    const scout=army.find(a=>a.k===6&&!a.cool&&!a.wind);
    if(scout)g.execute(1,{kind:'skill',ids:[scout.id],pos:{x:2080,y:1350}})
   }
  }
 }
 function objective(g){
  const t=g.crossing,title=t.pass?'昆仑 · 天门':'中渡';
  return (t.side===-1?'夺取'+title+'　坚守 45 秒':(t.side===0?'我方':'敌方')+'守渡　剩 '+Math.ceil((225-t.held)/5)+' 秒')+'　·　'+g.army(0).length+' 对 '+g.army(1).length
 }
 return {seed,step,objective}
})();
if(typeof module==='object')module.exports=Crossing;
