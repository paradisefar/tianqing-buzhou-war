'use strict';
// Each test uses the live orders, cooldowns and terrain. No scripted hits or modified damage.
const School41=(()=>{
 const coords=u=>({x:u.x,y:u.y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const cards=[
  ['迎锋','驻守反击','H','在游骑贴身之前按 H。等金色盾弧展开，挡住两次正面攻击。','前卫需要 0.8 秒列阵。朝敌方迈一步再按 H，侧后方没有保护。'],
  ['脱险','躲开落石','右键','等红圈出现，再右键点圈外。原地射击和过早撤退都躲不开下一次落点。','看准红圈再走。射手刚射击后的 1.4 秒内下令移动，会加速撤步。'],
  ['合流','画潮与倒灌','1 → 2','赤虬先按 D 向右画潮。按 2 选赤巫，D 点敌人左侧，把对方拉向自己。','敌人要站在蓝色潮痕上。倒灌的落点离敌人约 40，离赤巫不超过 170。']
 ];
 function seed(g,index){
  const state=g.drill={index,parries:0,launched:0,pulled:0,limit:[85,80,170][index]};
  g.lab=g.clear=true;g.people=g.people.filter(u=>u.structure);
  const add=(s,k,x,y=0)=>{
   const u=g.add(s,k,1200+x,750+y);u.mode='hold';return u
  };
  if(index===0){
   const a=add(0,1,-50);state.actor=a;
   for(const dy of [-24,24]){
    const b=add(1,6,130,dy);
    g.order(b,{mode:'march',enemy:a.id,pos:coords(a)})
   }
  }else if(index===1){
   state.actor=add(0,2,-68);
   const cat=add(1,8,88);state.actor.cd=.96;cat.cd=1.08;
  }else{
   state.actor=add(0,3,-91,0);state.partner=add(0,2,-55,-52);
   state.target=add(1,1,83,0);state.target.mode='hold'
  }
  g.spatial();g.vision();return state
 }
 function step(g){
  const a=g.drill;if(!a||a.done)return;
  if(a.index===1){
   const mark=g.fields.find(z=>z.tag==='落石'&&z.s===1);
   if(mark&&!a.launched){a.launched=mark.end;a.impact={x:mark.x,y:mark.y,r:mark.r}}
  }
  const end=a.launched&&a.launched<=g.frame;
  const passed=[a.parries>=2,end&&a.actor.hp===a.actor.max&&dist(a.actor,a.impact)>a.impact.r,a.pulled>=20][a.index];
  if(!passed&&a.actor.hp>0&&g.frame<a.limit&&!(a.index===1&&end))return;
  a.done=true;a.win=!!passed;g.over=passed?0:1
 }
 return {cards,seed,step}
})();
if(typeof module!=='undefined')module.exports=School41;
