'use strict';
// These three test formations run only on the local practice board.
function lesson(i){
 if(localGame||replaying)return;
 faction=[0,0,2][i];opponent=[1,1,0][i];mapID=i;fogID=i?1:0;startGame();
 const g=game,h=g.sides[me].hq;
 g.lab=true;g.sides[me].faith=100;g.seed=32032;
 if(i===0){
  view.z=2.1;center(h.x+54,h.y-60);pick(g.own(0,0));
  notify('观察背篓与交货数字 · 选工人点矿脉可改派')
 }else{
  const b=g.fords[i],send=(s,k,x,y)=>g.add(s,k,b.x+x,b.y+y);
  if(i===1){
   const a=send(0,6,-97,0);send(0,1,-74,34);send(0,2,-121,41);
   for(let j=0;j<4;j++)send(1,1,126+j*31,27-j*22);
   send(1,3,162,75);g.frame=1190;g.time=59.5;pick([a]);notify('白泽 · 按 D 朝右扫视，暴雪将至')
  }else{
   let e=send(0,1,-39,-18);send(0,18,-100,33);send(0,7,-109,-53);send(0,2,-120,0);
   for(let j=0;j<5;j++)send(1,1,67+30*j,28-j*15);
   send(1,7,105,62);send(1,2,178,42);pick([e]);notify('日卫 · D 向前再按 D 折返，F 选择十日落点')
  }
  view.z=2;center(b.x,b.y)
 }
 g.vision();refresh();render()
}
let audioStamp=new Map();
function battlefieldSound(){
 if(!sound||!audioCtx||!game||dialog)return;
 let now=audioCtx.currentTime;
 function cue(k,b,hz,d,vol,kind){
  if((audioStamp.get(k)||0)>now||dist(b,view)*view.sx>view.w*.65)return;
  audioStamp.set(k,now+Math.min(d,.21));
  const gain=audioCtx.createGain(),osc=audioCtx.createOscillator(),pan=audioCtx.createStereoPanner();
  pan.pan.value=clamp(project(b).x/view.w*2-1,-1,1);
  osc.type=kind;osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*.54,now+d);
  gain.gain.setValueAtTime(vol/(1+dist(b,view)/350),now);gain.gain.exponentialRampToValueAtTime(.0001,now+d);
  osc.connect(gain);gain.connect(pan);pan.connect(audioCtx.destination);osc.start();osc.stop(now+d)
 }
 for(let e of game.people)if(wide||game.sees(me,e)){
  if(e.wind)cue('d',e,[728,166,940][e.f],.38,.035,'sine');
  else if(e.swing>.1)cue('a',e,e.range>80?510:130,.14,.016,'triangle');
  if(!e.k&&e.wait>.8)cue('mine',e,1280,.2,.012,'sine')
 }
 if(game.flood)cue('weather',view,[85,310,151][game.map],1.6,.012,'sine')
}
