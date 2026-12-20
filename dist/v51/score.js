'use strict';
// Original score for eight regions. Scale degrees are pentatonic, -1 is a
// breath. Voices are synthesized into a small shared PCM bank on first use.
const Soundscape=(()=>{
 const motifs=[
  [0,2,4,-1,5,4,2,1,0,-1,3,2,1,-1,2,-1], // 不周川
  [4,-1,2,1,0,-1,-1,1,3,4,5,-1,4,-1,2,-1],
  [2,4,5,7,6,4,-1,5,7,-1,6,5,4,2,1,-1],
  [0,-1,4,3,2,-1,0,-1,5,3,-1,1,3,2,0,-1],
  [0,0,2,-1,3,2,0,0,4,-1,5,4,2,-1,0,2],
  [5,7,-1,6,4,3,4,-1,2,3,5,7,6,-1,5,-1],
  [3,-1,4,5,2,3,-1,0,1,3,4,-1,3,1,0,-1],
  [0,3,4,2,5,-1,7,6,5,3,2,-1,4,3,0,-1],
  [5,-1,4,2,3,2,1,-1,0,2,-1,4,5,-1,4,-1]
 ];
 const roots=[146.83,130.81,164.81,123.47,110,174.61,138.59,130.81,146.83];
 const tempi=[78,65,87,63,97,73,77,92,68];
 const moods=['water','wind','leaf','water','ember','leaf','wind','storm','wind'];
 let ctx,music,sfx,space,compressor,scheduled=0,index=0,scene=-1,heat=0,owner,tick=-1;
 let seed=1337,voices=0;
 const gates=new Map(),bank=new Map(),actors=new WeakMap();
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*2-1;
 const tau=2*Math.PI;
 function init(ac){
  if(ctx===ac)return;
  ctx=ac;bank.clear();gates.clear();index=scheduled=0;scene=-1;
  compressor=ac.createDynamicsCompressor();compressor.threshold.value=-15;compressor.ratio.value=5;compressor.connect(ac.destination);
  const bus=level=>{const n=ac.createGain();n.gain.value=level;n.connect(compressor);return n};
  music=bus(.65);sfx=bus(.78);
  // Early stereo reflections under the dry voices, with damped tails.
  space=ac.createConvolver();
  const impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*1.62),ac.sampleRate);
  for(let side=0;side<2;side++){
   let a=impulse.getChannelData(side),v=0;
   for(let i=0;i<a.length;i++){v=v*.69+.31*random();a[i]=i<ac.sampleRate*.027?0:v*(1-i/a.length)**3}
  }
  space.buffer=impulse;space.connect(bus(.27));
 }
 function sample(name){
  if(bank.has(name))return bank.get(name);
  const hz=24000,seconds=({qin:3.4,reed:3.7,bow:5.4,bell:4.8,drum:1,clack:.38,bronze:1.2,step:.33,rush:.58,rock:.65})[name]||5;
  const buf=ctx.createBuffer(1,hz*seconds,hz),pcm=buf.getChannelData(0);
  let low=0,dark=0,previous=0,ph=0,peak=.01;
  for(let i=0;i<pcm.length;i++){
   const t=i/hz,w=t*tau,n=random(),h=n-previous;
   previous=n;low+=.16*(n-low);dark+=.035*(low-dark);
   const bend=1+.0039*Math.sin(5.42*w)*Math.min(1,t*2)+.0018*Math.sin(w*.97)-.027*Math.exp(-t*19);
   ph+=tau*220* bend/hz;
   let a=0;
   switch(name){
    case 'qin':{
     // Plucked silk strings, with higher modes decaying first.
     for(let j=1;j<=10;j++)
      a+=Math.sin(w*220*j*(1+.000071*j*j)+.4)*Math.sin(j*.71)*Math.exp(-t*(1.65+.075*j*j))/j;
     a+=Math.sin(w*220.84)*.13*Math.exp(-t*2.7)+.17*h*Math.exp(-t*88);break
    }
    case 'reed':
     a=(Math.sin(ph)+.27*Math.sin(2*ph)+.11*Math.sin(3*ph)+n*.048)*Math.min(1,t*8)*Math.exp(-t*.72);break;
    case 'bow':
     for(let j=1;j<9;j++)a+=Math.sin(j*ph+.57*j)*(.77+.23*Math.sin(.57*w+j))/j;
     a=(a+.42*Math.sin(ph*1.007)+.17*low)*Math.min(1,t*2.35)*Math.exp(-t*.48);break;
    case 'bell':case 'bronze':{
     const metal=name==='bronze';
     for(const j of [1,2.015,2.69,4.13,5.33,6.83])
      a+=Math.sin(w*(metal?666:220)*j)*Math.exp(-t*(metal?5.4:1.15)*(.74+.31*j))/Math.sqrt(j);
     if(metal)a+=h*.74*Math.exp(-t*36);break
    }
    case 'drum':
     a=(Math.sin(53*w-9*Math.exp(-21*t))+.4*Math.sin(91*w-7*Math.exp(-39*t)))*Math.exp(-t*5.3)+low*1.5*Math.exp(-26*t);break;
    case 'step':a=(2*dark+low*.39+n*.045)*Math.exp(-t*23);break;
    case 'rock':a=(3*dark+n*.07)*Math.exp(-8*t)*(1+.37*Math.sin(w*18));break;
    case 'rush':a=(low-dark)*Math.sin(Math.PI*t/seconds)**2;break;
    case 'clack':a=(Math.sin(w*524)+.35*Math.sin(w*1325)+.26*h)*Math.exp(-t*25);break;
    case 'water':a=dark+.15*low+.045*Math.sin(w*680+5*Math.sin(w*4))*Math.max(0,Math.sin(w*2.53))**9;break;
    case 'leaf':a=low*.2+(n-low)*.04*(1+Math.sin(w*.84));break;
    case 'ember':a=dark+(n>.999?.4:0);break;
    case 'storm':a=dark+Math.sin(w*38+low*.25)*.16*Math.sin(.22*w)**6;break;
    default:a=dark+.16*low
   }
   pcm[i]=a*Math.min(1,i/50,(pcm.length-i)/2200);
   peak=Math.max(peak,Math.abs(pcm[i]))
  }
  for(let i=0;i<pcm.length;i++)pcm[i]/=peak;
  bank.set(name,buf);return buf
 }
 function play(name,at,ratio,vol,length,pan=0,bus=music){
  if(!ctx||voices>=60)return;
  const source=ctx.createBufferSource(),level=ctx.createGain(),lr=ctx.createStereoPanner();
  source.buffer=sample(name);source.playbackRate.value=ratio;
  lr.pan.value=Math.max(-1,Math.min(1,pan));
  const end=Math.min(length,source.buffer.duration/ratio),g=level.gain;
  g.setValueAtTime(0,at);g.linearRampToValueAtTime(vol,at+(end>3?.24:.005));
  g.setValueAtTime(vol,at+end*.7);g.linearRampToValueAtTime(0,at+end);
  source.connect(level);level.connect(lr);lr.connect(bus);
  if(['qin','bow','reed','bell','bronze'].includes(name))lr.connect(space);
  ++voices;source.onended=()=>{--voices};source.start(at);source.stop(at+end+.015)
 }
 function arrange(m,idx,at,battle,storm){
  const phrase=(idx>>4)%4,n=idx%16,line=motifs[m];
  const scale=[1,3,7].includes(m)?[0,3,5,7,10]:[0,2,4,7,9];
  const pitch=d=>roots[m]*2**(Math.floor(d/5)+scale[(d%5+5)%5]/12)/220;
  const key=[0,-2,-1,0][phrase],beat=30/(tempi[m]+(battle?22:0));
  if(n%8===0){
   play('bow',at,pitch(key)*.5,battle?.105:.076,beat*10,-.27);
   play('bow',at+.08,pitch(key+3)*.501,.05,beat*9,.27);
   if(!n)play('bell',at,pitch(key+5),.065,3.7,.28)
  }
  if(n%4===0)play('qin',at,pitch(key+(n%8?3:0))*.5,.125,2.75,-.34);
  const note=line[phrase===2?15-n:n];
  if(note>=0){
   const d=note+key+(phrase===1&&n>8?2:0);
   play('qin',at+.01,pitch(d),.105+random()*.017,2.2,.15+random()*.15);
   if(!battle&&phrase!==2&&n%4===0)play('reed',at+.04,pitch(d)*2,.046,beat*3.8,.32);
   if(phrase===3&&n%4===2)play('bell',at+.018,pitch(d+3),.036,2.25,-.29)
  }
  if(battle||m===4||m===7){
   if(n%4===0||battle&&[3,7,10,14,15].includes(n))play('drum',at,n%4===0?1:1.49,n%4===0?.27:.115,.8,random()*.16);
   if(battle&&n%4===2)play('clack',at,.68,.067,.31,.37)
  }
  if(idx%6===0)play(storm?'storm':moods[m],at,.88+random()*.13,storm?.11:.064,beat*8,random()*.6);
  return beat
 }
 function musicTick(){
  // app.js supplies the live AudioContext only after a user gesture.
  // During a slow navigation its globals may not exist yet.
  if(!ctx||!sound||ctx.state!=='running')return;
  const m=playing&&game?game.map:8,now=ctx.currentTime;
  if(m!==scene){index=0;scene=m;scheduled=now+.04;heat=0}
  if(scheduled<now)scheduled=now+.016;
  while(scheduled<now+.24)scheduled+=arrange(m,index++,scheduled,heat>now,!!(playing&&game?.flood))
 }
 function cue(name,pan=0,vol=.16,speed=1,gate=.15){
  if(!ctx||!sound)return;
  const at=ctx.currentTime;
  if(at<(gates.get(name)||0))return;
  gates.set(name,at+gate);
  play(name,at,speed*(1+.047*random()),vol,1.2,pan,sfx)
 }
 function order(o){
  if(o.kind==='order'){
   if(o.mode==='move')cue('step',0,.29,.83);
   else if(o.mode==='march')cue('bronze',0,.11,.83);
   else cue('clack',0,.12,.82)
  }else if(o.kind==='train'||o.kind==='build'){cue('rock',0,.28,.75);cue('clack',0,.12,.93)}
  else if(o.kind==='skill'||o.kind==='cast')cue('rush',0,.19,1.32)
 }
 function field(){
  if(!sound||!ctx||dialog||!game||owner===game&&tick===game.frame)return;
  owner=game;tick=game.frame;
  let foot=null;
  for(const u of game.people){
   if(u.carrier||(!wide&&!game.sees(me,u))||!onView(u.x,u.y,40))continue;
   const x=project(u).x/view.w*2-1,prev=actors.get(u)||{};
   if(u.walking&&!foot&&ground(u))foot=u;
   if(u.swing>0&&!(prev.swing>0)){
    heat=ctx.currentTime+6;
    if(u.range>80)cue('rush',x,.145,u.f===2?1.7:1.18);
    else {cue('bronze',x,.123,u.k===1?1.18:.58);cue('rock',x,.15,.9)}
   }
   if(u.hit>0&&!(prev.hit>0))cue('rock',x,.14,.62);
   if(u.wind&&!prev.wind)cue('bell',x,.075,[1.55,.83,1.94][u.f]);
   if(!u.k&&u.carrying&&!prev.carrying)cue('clack',x,.081,1.56,.43);
   if(u.structure&&prev.work&&!u.work)cue('bell',x,.18,1.72);
   prev.work=u.work;prev.carrying=u.carrying;prev.hit=u.hit;prev.swing=u.swing;prev.wind=!!u.wind;actors.set(u,prev)
  }
  if(foot)cue('step',project(foot).x/view.w*2-1,.09,foot.k===3?.71:1.31,.31)
 }
 setInterval(musicTick,95);
 return {musicTick,field,order,cue,init,arrange,get voices(){return voices},get theme(){return scene}}
})();
