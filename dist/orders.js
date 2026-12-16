"use strict";
let casting=-1,signature='';
const skillTypes=()=>[...new Set(chosen.filter(mobile).map(e=>e.k))].sort((a,b)=>rank[a]-rank[b]);
function skillUser(point){
 let list=chosen.filter(e=>e.k===casting&&e.hp>0&&!e.cool&&!e.stun);
 return point?closest(list,point):list[0]
}
function activate(i){
 const k=skillTypes()[i];if(k==null)return;
 if(ability==='skill'&&k===casting){setMode('');return}
 casting=k;
 if(!skillUser()){setMode('');notify('该兵种正在冷却或眩晕');return}
 if(arts[faction][k][2]){setMode('skill');syncSkills()}else useSkill()
}
function useSkill(b){
 const e=skillUser(b);
 if(!e){notify('没有就绪的部众');setMode('');return}
 let msg=game.skill(e,b);
 if(msg){notify(msg);return}
 setMode('');notify(names[faction][e.k]+' · '+arts[faction][e.k][0]);chime([2,5,7]);refresh()
}
function syncSkills(){
 let p=game.sides[0],types=skillTypes(),sig=faction+'-'+types.join();
 if(ability==='skill'&&!skillUser())setMode('');
 if(signature!==sig){
  signature=sig;
  $('skills').innerHTML=types.map((k,i)=>{
   let [name,cd,range,r,desc]=arts[faction][k];
   return '<button title="'+names[faction][k]+' · '+desc+'　冷却 '+cd+' 秒'+(range?'　射程 '+range:'')+'" data-activate="'+i+'">'+pic(faction,k)+'<span>'+name+'<small></small></span><kbd>'+'ASXYUI'[i]+'</kbd></button>'
  }).join('')
 }
 types.forEach((k,i)=>{
  let a=chosen.filter(e=>e.k===k),ready=a.filter(e=>!e.cool&&!e.stun).length,button=$('skills').children[i];
  button.classList.toggle('armed',ability==='skill'&&casting===k);
  button.classList.toggle('cool',!ready);
  button.querySelector('small').textContent=ready?ready+' 可用':Math.ceil(Math.min(...a.map(e=>Math.max(e.cool,e.stun))))+' 秒'
 });
 let r=p.research;
 $('study').querySelector('span').textContent=r?tree[r.i][0]+' '+Math.ceil(r.left)+'s':'天工谱';
 $('study').classList.toggle('working',!!r);
 $('formation').textContent=['方阵','横阵','纵队'][p.formation];
 $('angle').hidden=!window.battle3D;
}
$('skills').onclick=e=>{let b=e.target.closest('button');if(b)activate(+b.dataset.activate)};
function formation(){
 let p=game.sides[0];p.formation=(p.formation+1)%3;syncSkills();
 notify(['方阵 · 前排护卫后排','横阵 · 散开规避范围伤害','纵队 · 收窄队形通过渡口'][p.formation])
}
function cameraTilt(){
 if(!window.battle3D)return;
 view.tilt=view.tilt===.71?.48:view.tilt===.48?.91:.71;viewport();
 $('angle').textContent=view.tilt===.71?'俯角':view.tilt===.48?'低视角':'鸟瞰'
}
$('formation').onclick=formation;$('angle').onclick=cameraTilt;
function studyPanel(){
 let p=game.sides[0],r=p.research;
 const node=i=>{
  let msg=game.requirement(0,i),done=p.tech.has(i),active=r?.i===i;
  return '<button data-tech="'+i+'" '+(msg?'disabled':'')+' class="'+(done?'learned':active?'working':'')+'"><strong>'+tree[i][0]+'</strong><span>'+tree[i][1]+'</span><small>'+(active?'研习中 · '+Math.ceil(r.left)+' 秒':done?'已习得':costs[i%4]+' 玉 · '+times[i%4]+' 秒'+(msg?'　'+msg:''))+'</small></button>'
 };
 showDialog('tech','天 工 谱','<p class="lore">灵玉 '+Math.floor(p.jade)+'　·　研习与招募可同时进行　·　中层二选一，全局仅可选一个终章</p><div class="branches">'+['地脉 · 扩张','兵锋 · 突袭','天象 · 控场'].map((n,j)=>{
  let i=j*4;return '<section><h3>'+svg(['jade','banner','mana'][j])+n+'</h3>'+node(i)+'<div>'+node(i+1)+node(i+2)+'</div>'+node(i+3)+'</section>'
 }).join('')+'</div><button class="quiet" id="resume">'+(r?'取消「'+tree[r.i][0]+'」并返还灵玉':'返回战场')+'</button>');
 $('panel').querySelectorAll('[data-tech]').forEach(b=>b.onclick=()=>{
  let i=+b.dataset.tech;
  if(!game.study(0,i)){hidePanel();refresh();notify('研习「'+tree[i][0]+'」 · '+times[i%4]+' 秒');chime()}
 });
 $('resume').onclick=()=>{if(r){p.jade+=costs[r.i%4];p.research=null;refresh()}hidePanel()}
}
$('study').onclick=studyPanel;
let nextHitTime=0,noiseBuffer;
function battleAudio(){
 if(!sound||!audioCtx)return;
 const time=audioCtx.currentTime;
 for(let z of game.fx){
  if(z.played||![1,4,5].includes(z.type)||z.type===1&&z.life>z.d*.32)continue;
  z.played=true;
  if(time<nextHitTime||Math.abs(z.x-view.x)>view.w/view.sx/2||Math.abs(z.y-view.y)>view.h/view.sy/2||z.s===1&&!game.visible(0,z))continue;
  nextHitTime=time+.065;
  let heavy=z.type!==1,rate=audioCtx.sampleRate;
  if(!noiseBuffer){
   noiseBuffer=audioCtx.createBuffer(1,Math.floor(rate*.7),rate);
   let data=noiseBuffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  let src=audioCtx.createBufferSource(),eq=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
  src.buffer=noiseBuffer;eq.type='bandpass';eq.frequency.value=heavy?310:z.melee?2400:1200;
  eq.frequency.exponentialRampToValueAtTime(110,time+(heavy?.42:.16));
  gain.gain.value=heavy?.18:.09;gain.gain.exponentialRampToValueAtTime(.0001,time+(heavy?.62:.21));
  let stereo=audioCtx.createStereoPanner();stereo.pan.value=clamp((z.x-view.x)*view.sx/view.w*1.65,-1,1);
  src.connect(eq).connect(gain).connect(stereo).connect(audioCtx.destination);
  src.start();tone(heavy?68:z.melee?143:252,heavy?.58:.17,heavy?.075:.029,'triangle');
  if(z.melee)tone(843,.12,.013)
 }
}
