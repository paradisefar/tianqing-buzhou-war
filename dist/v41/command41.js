'use strict';
const Script41=(()=>{
 const orders=[
  ['守线','玄甲卫护住灵巫，白泽先扫出埋伏。','麒麟把治疗区留在桥口，陆吾接破甲进场。','负岳压住入口，应龙串联后排。保留灵巫防空。'],
  ['诱敌','鳞爪分汊，九尾骗走射击，赤巫拉回追兵。','赤虬铺潮，鸣蛇封退路，蛊雕穿林进后排。','相柳封路，飞廉收割残兵。用鳞爪挡住突袭。'],
  ['错位','日卫先踏进吸引火力，曦使折光，文豹探边。','狻猊朝向射手鼓阳，驳从侧翼二段切入。','天象逼走密阵，重明鸟抢制空。留日卫保护天象。']
 ];
 const tips={
  0:'主动战技能改变采集节奏。遇袭时先撤回本营。',
  1:'H 驻守 0.8 秒后架盾，挡住正面突袭并反伤。侧后方没有保护。',
  2:'齐射后 1.4 秒内右键点地，可加速 70% 撤步 1.8 秒。',
  6:'施术后加速 2.4 秒。沿侧翼找射手，别撞上正面的盾弧。',
  13:'切入射手和攻城部队，背击地面部众额外造成 35% 伤害。',
  3:'让主力留在支援范围内。对手攻城部队展开时及时分散。',
  7:'越过地形袭击攻城部队，避开敌方射手的射程。',
  8:'远射锁定地面，3.2 秒后落石。先限制敌方移动，近身时撤离。',
  18:'绕过射手拦截飞翼。对手不出飞翼时，优先保护前排。'
 };
 const stages=[fronts41,mid41,late41];
 const listNames=(f,ids)=>ids.map(k=>names[f][k]).join('、');
 function detail(k,f){
  if(!recruits.includes(k))return '';
  return (k?'擅长应对 '+listNames(f,prey41[k])+'　防备 '+names[f][reply41[k]]+'\n':'')+tips[k]
 }
 function visible(){
  return game.people.filter(e=>e.s!==me&&e.hp>0&&!e.carrier&&isArmy(e)&&game.sees(me,e))
 }
 function advice(){
  const own=game.army(me),foe=visible(),r=counter41(foe,own),f=game.sides[1-me].f;
  if(!foe.length)return '尚未发现敌军。先派'+names[faction][6]+'侦察，再决定增援。';
  const threat=foe.find(a=>reply41[a.k]===r);
  if(!r||!threat)return '视野内有 '+foe.length+' 名敌军。已有对应兵种，注意保护后排。';
  let need=game.need(me,r);
  return '发现'+names[f][threat.k]+' × '+foe.filter(a=>a.k===threat.k).length+'　建议补'+names[faction][r]+(need?'　·　'+need:'')
 }
 function armyPanel(){
  const f=faction,enemy=game.sides[1-me].f,o=orders[f],army=game.army(me);
  return '<div class="brief41"><p id="read41">'+advice()+'</p>'+
   stages.map((ids,i)=>'<section><h4>'+['前期 · 争线','中期 · 变阵','后期 · 决胜'][i]+'</h4><p>'+o[i+1]+'</p><div class="line41">'+
    ids.map(k=>'<button data-row41="'+k+'">'+pic(f,k)+'<span><strong>'+names[f][k]+'</strong> <em data-num41="'+k+'">× '+army.filter(u=>u.k===k).length+'</em><small>'+ranks41[k]+'　·　'+arts[f*100+k].name+'</small></span></button>').join('')+'</div></section>').join('')+
   '<div id="match41"></div><small>点击兵种查看操作和克制。当前对手为'+teams[enemy]+'，军情仅统计可见部队。</small></div>'
 }
 function bind(box){
  if(!$('match41'))return;
  const show=k=>{
   const f=faction,other=game.sides[1-me].f,have=game.own(me,k).filter(a=>!a.carrier);
   box.querySelectorAll('[data-row41]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.row41===k)));
   $('match41').innerHTML='<b>'+names[f][k]+'</b>　<span>克制 '+listNames(other,prey41[k])+'</span>　<i>防备 '+names[other][reply41[k]]+'</i>'+
    '<p>'+tips[k]+'</p><p>'+arts[f*100+k].name+'　'+arts[f*100+k].combo+'</p>'+
    '<button id="take41">选中同类</button>'+(game.crossing||game.drill||replaying?'':'<button id="buy41">'+(game.need(me,k)||'征召 · '+game.plan(me,k).j+' 玉 '+game.plan(me,k).a+' 珀')+'</button>');
   $('take41').onclick=()=>{const group=game.own(me,k).filter(a=>!a.carrier);if(!group.length){$('read41').textContent='还没有可用的'+names[f][k];return}box.hidden=true;pick(group)};
   if($('buy41'))$('buy41').onclick=()=>{box.hidden=true;issue({kind:'train',k})}
  };
  box.querySelectorAll('[data-row41]').forEach(b=>b.onclick=()=>show(+b.dataset.row41));
  show(chosen.find(e=>isArmy(e))?.k||1)
 }
 function menu(){
  showDialog('school','演武场','<div class="school41"><p>小队实战　·　每局约半分钟　·　随时重练</p>'+
   School41.cards.map(([n,title,key,hint],i)=>'<button data-drill="'+i+'">'+pic(i===2?1:0,[1,2,3][i])+'<span><b>第'+['一','二','三'][i]+'式　'+n+'</b><em>'+title+'</em><small>'+hint+'</small></span><kbd>'+key+'</kbd></button>').join('')+'</div>');
  document.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>launch(+b.dataset.drill))
 }
 function launch(i){
  faction=i===2?1:0;opponent=i===2?0:1;mapID=0;modeID=1;fogID=1;difficulty=0;
  startGame();const a=School41.seed(game,i);
  view.z=Math.min(2.04,view.w/435);center(1200,750);
  groups={1:[a.actor]};if(a.partner)groups[2]=[a.partner];
  pick(groups[1]);buildDock(3);$('hint').hidden=true;refresh();render()
 }
 function finish(){
  const a=game.drill,card=School41.cards[a.index];
  const outcome=[()=>a.parries+' 次正面格挡',()=>Math.round(a.actor.max-a.actor.hp)+' 点受伤',()=>Math.round(a.pulled)+' 距离的牵引'][a.index]();
  showDialog('over',card[0]+(a.win?' · 过关':' · 再练一次'),'<div class="result41"><h3>'+outcome+'</h3><p>'+card[4]+'</p><button id="again41">重练本式</button><button id="next41" class="red">'+(a.index<2?'下一式':'返回演武场')+'</button><button id="exit41">主菜单</button></div>');
  $('again41').onclick=()=>launch(a.index);
  $('next41').onclick=()=>{if(a.index<2)launch(a.index+1);else{home();menu()}};
  $('exit41').onclick=home
 }
 let seenAt=-1;
 function hud(){
  const a=game.drill,box=$('drillBar'),detail=$('tactic41');
  $('play').classList.toggle('practice41',!!a);
  box.hidden=!a;
  if(a){
   const c=School41.cards[a.index];
   $('objective').textContent=c[1]+'　·　'+Math.max(0,Math.ceil((a.limit-game.frame)/5))+' 秒';
   $('drillNote').textContent=a.index===0?(a.actor.wall?(a.actor.wall.at>game.frame?'正在列阵，保持不动':'已架盾　格挡 '+a.parries+' / 2'):c[3]):a.index===1?(a.launched?'落石将至！右键点红圈外的空地。':c[3]):a.actor.commits?'按 2 切赤巫，D 点敌军左侧的潮痕。':c[3]
  }
  const first=chosen.find(e=>isArmy(e)),enemy=hovered&&hovered.s!==me&&isArmy(hovered)&&hovered.hp>0&&game.sees(me,hovered)?hovered:null;
  detail.hidden=!!a||!!ability||!first||replaying;
  if(!detail.hidden){
   const t=enemy?(names[enemy.f][enemy.k]+'　·　宜用 '+names[faction][reply41[enemy.k]]):
    first.wall?(first.wall.at>game.frame?'列阵中　·　保持驻守':'驻守　·　正面反击'):first.stride>game.frame?'撤步窗口　·　右键点地':first.glide>game.frame?'疾行中　·　拉开距离':
    chosen.length>1&&chosen.some(e=>e.k!==first.k)?'混编　·　Tab 切队　` 归队　右键战技选同类':
    ranks41[first.k]+'　克 '+listNames(game.sides[1-me].f,prey41[first.k])+'　防 '+names[game.sides[1-me].f][reply41[first.k]];
   if(detail.textContent!==t)detail.textContent=t
  }
  if(!$('tree4').hidden&&$('read41')&&seenAt!==game.frame){
   seenAt=game.frame;$('read41').textContent=advice();
   const army=game.army(me);
   document.querySelectorAll('[data-num41]').forEach(b=>b.textContent='× '+army.filter(u=>u.k===+b.dataset.num41).length)
  }
 }
 $('dojo').onclick=menu;
 $('units41').onclick=()=>inspect4('army');
 $('repeat41').onclick=()=>launch(game.drill.index);
 $('quit41').onclick=home;
 function after(p){
  const m=p.moves41;if(!m)return '';
  const how=['白泽辨迹后，用灵巫牵星命中圈内地面部众。','用赤虬画潮，赤巫倒灌把潮上的敌人拉向落点。','金乌划昼后，让曦使经棱镜命中光路上的目标。'][p.f];
  const tip=m.hit>m.evade?'红圈出现时，右键下令离开标记。若已齐射，趁脚下青线撤步。':
   !m.combo?how:!m.guard?'让前卫朝敌方驻守，架盾需要 0.8 秒。':!m.flank?'让突袭部队绕到背后，避开正面盾弧。':how;
  const items=[['战技',m.casts],['连携',m.combo],['格挡',m.guard],['撤步',m.retreat],['背击',m.flank],['避石',m.evade+' / '+(m.hit+m.evade)]];
  return '<section class="report41"><div>'+items.map(([n,v])=>'<span>'+n+' <strong>'+v+'</strong></span>').join('')+'</div><p>下局试试　'+tip+'</p></section>'
 }
 return {detail,armyPanel,bind,launch,hud,finish,menu,after}
})();
