"use strict";
const svg=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>',pic=(f,k)=>'<img src="art/'+icon(f,k)+(k>5?'.svg':'.webp')+'" alt="">';
const money=['Q','W','E','R','B','F','D','G'];
let faction=0,difficulty=0,rate=1,groups={},returnDialog='',hoverTimer=0,toastEnd=0,lastPicked=0,lastAt=0,lastFrame=0,lag=0,uiTime=0,lastSel='',lastQueue='',keyMove=new Set(),sound=false,audioCtx,melody=0,begun=0;
const el=document.querySelector.bind(document);
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>('0'+n).slice(-2)).join(':');
let pitch=[196,246.94,293.66,329.63,392,493.88,587.33,659.25,784];
function tone(n,d=.45,vol=.04,type='sine',wait=0){
 if(!sound||!audioCtx)return;
 let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),tm=audioCtx.currentTime+wait;
 osc.type=type;osc.frequency.value=n;gain.gain.setValueAtTime(.0001,tm);gain.gain.exponentialRampToValueAtTime(vol,tm+.018);gain.gain.exponentialRampToValueAtTime(.0001,tm+d);
 osc.connect(gain);gain.connect(audioCtx.destination);osc.start(tm);osc.stop(tm+d+.03)
}
function chime(a=[0,3,5]){a.forEach((x,i)=>{tone(pitch[x],1.45,.047,'sine',i*.095);tone(pitch[x]*2.001,.46,.01,'triangle',i*.095)})}
function music(){
 if(!sound)return;
 let tune=[0,2,4,5,3,2,0,1,4,3,1,2,3,1,0,2];
 let p=tune[melody%tune.length];if(melody%4===0)tone(pitch[p]*.5,4,.032);
 if(melody%3!==2)tone(pitch[p],2.4,.016);
 melody++
}
setInterval(music,1600);
function toggleAudio(){
 if(!audioCtx){let Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){notify('当前设备不支持音频');return}audioCtx=new Audio()}
 sound=!sound;if(sound){audioCtx.resume();chime();music()}else audioCtx.suspend();audioBtns()
}
function audioBtns(){document.querySelectorAll('.audio').forEach(a=>{a.innerHTML=svg(sound?'audio':'silent');a.title=sound?'关闭声音':'打开声音';a.onclick=toggleAudio;a.setAttribute('aria-pressed',sound)})}
audioBtns();
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error()}catch{showDialog('fullHelp','全屏显示','<p class="lore">当前浏览器未开放全屏。可以将游戏添加到手机主屏幕，或在电脑上按 F11 进入全屏。</p><button class="ghost" id="got">知道了</button>',true);$('got').onclick=closeDialog}
};
const emb=$('embers'),ctx=emb.getContext('2d');
let flecks=Array.from({length:84},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function ambience(t){
 let w=innerWidth,h=innerHeight;if(emb.width!==w||emb.height!==h){emb.width=w;emb.height=h}
 ctx.clearRect(0,0,w,h);
 for(let [x,y,a,b] of flecks){
   let xx=(x*w+Math.sin(t/4300+x*34)*27+t*.005*b)%w,yy=(y*h+h-((t*.015*(.35+a))%h))%h;
   ctx.fillStyle='rgba(255,202,101,'+(.18+.5*b)*(.55+.45*Math.sin(a*46+t*.002))+')';
   ctx.beginPath();ctx.ellipse(xx,yy,.55+a*1.1,.68+b*1.8,.6,0,Math.PI*2);ctx.fill()
 }
}
function notify(msg,kind=''){
 $('toast').innerText=msg;$('toast').className='show';toastEnd=performance.now()+2450;
 if(kind==='god')chime([5,3,4,0]);if(kind==='done')chime([4,6]);if(['warn','danger','water'].includes(kind))tone(116,.94,.065,'triangle')
}
function showDialog(name,title,html,small=false){
 dialog=name;drag=pointer=null;keyMove.clear();$('veil').hidden=false;$('tip').hidden=true;
 let p=$('panel');p.className=small?'small':'';
 p.innerHTML=(name==='over'?'':'<button id="closePanel" class="x" aria-label="关闭">'+svg('close')+'</button>')+'<h2 id="panelTitle">'+title+'</h2>'+html;
 p.scrollTop=0;if($('closePanel'))$('closePanel').onclick=closeDialog
}
function hidePanel(){dialog='';$('veil').hidden=true;$('panel').innerHTML='';lastFrame=performance.now()}
function closeDialog(){
 if(dialog==='over')return;
 if(['book','guide','restart','exit'].includes(dialog)&&playing){pause();return}
 hidePanel()
}
$('veil').addEventListener('click',e=>{if(e.target===$('veil'))closeDialog()});
function home(){
 playing=false;chosen=[];game=null;drag=null;pointer=null;hovered=null;
 $('scene').hidden=$('home').hidden=false;$('play').hidden=true;hidePanel();chime([3,0])
}
function setup(){
 showDialog('start','择一方而战','<p class="lore">不周山折，天河倒灌。补上天裂，水族将失去故乡。<br>若留住天河，人间的最后一座城就要沉没。</p><div class="pair">'+[0,1].map(f=>'<button data-side="'+f+'" class="side '+(f?'fire':'')+'"><i class="pick"></i>'+pic(f,3)+'<div><strong>'+teams[f]+'</strong><small>'+(f?'逐水而居，借洪峰奔袭。涨水时可从任意河段渡河，绕过敌军。':'炼石补天，结阵守渡。麒麟能持续治愈友军，补天阵可抵消洪水减速。')+'</small></div></button>').join('')+'</div><div class="difficulty"><span>对手难度　</span>'+levels.map((n,i)=>'<button class="tab" data-level="'+i+'">'+n+'</button>').join('')+'</div><p id="intel"></p><button id="start" class="red">进入战场</button>');
 let highlight=()=>{$('intel').textContent=difficulty?'战争迷雾开启 · 用骑兵探路，灵台提供前线视野':'全图可见 · 适合熟悉兵种与技能';
  document.querySelectorAll('[data-side]').forEach((b,i)=>{b.classList.toggle('chosen',i===faction);b.setAttribute('aria-pressed',faction===i);b.onclick=()=>{faction=i;highlight();tone(pitch[i+2])}});
  document.querySelectorAll('[data-level]').forEach((b,i)=>{b.classList.toggle('on',i===difficulty);b.setAttribute('aria-pressed',difficulty===i);b.onclick=()=>{difficulty=i;highlight();tone(pitch[i])}})
 };highlight();$('start').onclick=startGame;chime([2,3])
}
$('begin').onclick=setup;
function book(f=faction){
 showDialog('book','阵营图鉴','<div class="tabs">'+teams.map((n,i)=>'<button class="tab '+(i===f?'on':'')+'">'+n+'</button>').join('')+'</div><div class="feature"><b>神通 · '+gods[f]+'　</b>'+spellInfo[f]+'</div><div class="sheet">'+names[f].map((n,k)=>{
  let [hp,v,d,r,cd,cost,sec,pop]=kinds[f][k];
  return '<div class="entry">'+pic(f,k)+'<div><strong>'+n+'</strong><p>'+blurbs[f][k]+(arts[f][k]?'<br>'+arts[f][k][0]+' · '+arts[f][k][4]:'')+'</p><small>生命 '+hp+(d?'　攻击 '+d:'')+(cost?'　灵玉 '+cost:'')+'</small></div></div>'
 }).join('')+'</div><div class="data">'+(f?'共工氏借洪水提速，能绕开渡口。赤虬吐息会波及目标附近的部众。':'麒麟每秒为周围的采玉人、玄甲卫和灵巫恢复 4 点生命。涨水时，中渡仍可正常通行。')+'</div><button id="bookBack" class="quiet">返回'+(playing?'暂停菜单':'主界面')+'</button>');
 document.querySelectorAll('.tab').forEach((b,i)=>b.onclick=()=>book(i));$('bookBack').onclick=closeDialog
}
function guide(){
 let rules=[
 ['如何获胜','攻破敌方本营，或同时占领北、中、南三渡并保持 40 秒。派战斗部众进入渡口圆圈，单方驻留 4 秒可占中立渡口。双方都在圈内时进度暂停。'],
 ['侦察','交锋和鏖战开启战争迷雾。灵台照亮前线，骑兵拥有最远的机动视野。两军本营和三渡归属始终可见。标记会暴露目标。'],
 ['开局路线','天工谱独立于招募队列。琢玉配采玉人、南矿灵台可扩张经济。疾行配骑兵能跳河袭矿。通灵配阵师可控渡积蓄神力。另可直接起灵台速出灵兽。每系中层二选一，全局只能研习一个终章。'],
 ['单位技能','选兵后，左下显示所选兵种的技能及就绪人数。点技能或按对应字母，再点射程内的目标。无目标技能直接施放。每次由一名就绪单位施放。敌方红圈为即将生效的技能，按 M 强移躲避。'],
 ['阵形与镜头','V 切换方阵、横阵、纵队，下次移动生效。Shift 加点地面或右键可连续下令。滚轮缩放，右键拖动平移，C 切换俯角，点小地图跳转。'],
 ['扩矿开局','研习琢玉，同时补一名采玉人。第 7 秒起，在南矿旁放降价灵台。把第 5、6 名采玉人派往南矿，随后选百工加快补兵或息壤守矿。'],
 ['突袭开局','研习疾行，同时补步兵。第 7 秒开始训练骑兵，沿北岸绕行，用跃击越河。先压采玉人，敌军回防后脱离，正面部队趁机占渡。'],
 ['控场开局','先通灵再招募阵师，用步兵卡住中渡。娲皇先天锁再星落，共工先焚川再归墟。研习轮转缩短下一轮技能冷却。'],
 ['开局怎么打','开局已选中三名战士，点中渡让他们抢占。再从下方招募采玉人、近战和巫者。敌人来袭时，选中部队点敌人可集中攻击。'],
 ['采集与扩张','采玉人自动往返矿脉，每趟带回 9 灵玉。每座矿脉适合 4 人。选中采玉人再点另一座矿可改派。花 140 灵玉在己方部众附近建灵台，8 秒建成，能收玉、防守、增加 8 人口，并解锁灵兽。'],
 ['洪水与神通','开局 60 秒后涨水，持续 16 秒，此后循环。娲皇氏过南北渡减速，共工氏可沿整条河涉水突袭。每座渡口每秒额外提供 0.9 神力。消耗 60 神力，选定区域施展神通。'],
 ['鼠标与触屏','点己方选择，点地面边走边打，点敌方集火。拖框选兵，双击选同类。右键直接下令。手机拖动平移，长按后拖动框选。缩放后点小地图移视角。选本营后点地面设集结点，点队列头像可退回灵玉。']
 ];
 showDialog('guide','战场指南',rules.map(([t,p])=>'<div class="rule"><strong>'+t+'</strong><p>'+p+'</p></div>').join('')+'<div class="legend"><b>Q W E R D G</b> 招募　<b>T</b> 天工谱　<b>B</b> 灵台　<b>F</b> 神通　<b>Z</b> 全军　<b>H</b> 驻守　<b>M</b> 强制移动　<b>空格</b> 本营　<b>P</b> 暂停　<b>Ctrl + 1–5</b> 编队　<b>1–5</b> 选队　<b>Shift + 单击</b> 增减选择</div><div class="data">故事取材于《淮南子·天文训》《览冥训》。水族的故乡、两族交战与渡口规则为游戏原创。</div><button class="quiet" id="guideBack">返回'+(playing?'暂停菜单':'主界面')+'</button>');$('guideBack').onclick=closeDialog
}
$('atlas').onclick=()=>book();el('.instructions').onclick=guide;
function pause(){
 if(!playing||game.over!==-1)return;
 showDialog('pause','对战暂停','<p class="lore">'+teams[faction]+'　·　'+levels[difficulty]+'　·　'+clock(game.time)+'</p><button class="red" id="cont">继续对战</button><button class="ghost" id="how">战场指南</button><button class="ghost" id="ref">阵营图鉴</button><button class="ghost" id="again">重新开局</button><button class="quiet" id="leave">返回主界面</button>',true);
 if(window.battle3D){
  let quality=document.createElement('button');quality.className='ghost';quality.textContent='画质 · '+window.qualityMode;
  quality.onclick=()=>{window.switchQuality();quality.textContent='画质 · '+window.qualityMode};
  $('again').before(quality)
 }
 $('cont').onclick=hidePanel;$('how').onclick=guide;$('ref').onclick=()=>book();$('again').onclick=()=>confirmLeave(true);$('leave').onclick=()=>confirmLeave(false)
}
function confirmLeave(restart){
 showDialog(restart?'restart':'exit',restart?'重新开局':'退出本局','<p class="lore">本局进度将会丢失。</p><button class="red" id="yes">'+(restart?'重新开局':'退出本局')+'</button><button id="no" class="quiet">取消</button>',true);$('yes').onclick=restart?startGame:home;$('no').onclick=pause
}
$('pauseGame').onclick=pause;
function ending(){
 let p=game.sides[0],win=!game.over;
 showDialog('over',win?'胜　利':'落　败','<p class="lore">'+(game.seal?teams[game.sides[game.over].f]+'占据三渡四十秒，定下了天河的去向。':(win?'敌军本营已破。':'我方本营陷落。'))+'<br>'+(game.sides[game.over].f?'天河长流，水族保住了故乡。':'天裂弥合，河谷里又升起了炊烟。')+'</p><div class="stats">'+[clock(game.time),p.kills,p.harvest,p.active+p.skillUsed].map((n,i)=>'<span><b>'+n+'</b>'+['对战时长','消灭部众','采回灵玉','施放技能'][i]+'</span>').join('')+'</div><button id="rematch" class="red">再战一局</button><button class="ghost" id="change">更换阵营</button><button class="quiet" id="quit">返回主界面</button>',true);
 $('rematch').onclick=startGame;$('change').onclick=()=>{home();setup()};$('quit').onclick=home;chime(win?[0,2,4,6,8]:[4,3,1,0])
}
function startGame(){
 hidePanel();$('home').hidden=$('scene').hidden=true;$('play').hidden=false;
 game=new War(faction,difficulty,notify,Math.floor(Math.random()*100000));playing=true;lag=0;lastQueue=lastSel='*';groups={};rate=1;keyMove.clear();lastPicked=0;lastAt=0;hovered=null;
 $('speed').innerText='1×';$('crest').src=art[icon(faction,4)].src;$('tribe').innerText=teams[faction];$('play').style.setProperty('--team',paint[faction]);
 view.tilt=.71;$('angle').textContent='俯角';view.z=1.28;center(innerWidth>innerHeight?450:270,407);drag=pointer=null;
 buildDock();setMode('');pick(game.army(0));$('hint').hidden=false;
 $('hint').innerText='点中渡进军　·　天工谱可解锁新兵种';
 begun=performance.now();toastEnd=0;refresh();render();chime([0,2,3,4])
}
function buildDock(){
 let list=names[faction].slice(0,4).concat(names[faction][5],gods[faction],...names[faction].slice(6));
 $('recruit').innerHTML=list.map((n,i)=>{
  let k=i===4?5:i;
  return '<button id="cmd'+i+'" class="train '+(i===5?'ex':'')+'">'+(i===5?svg(faction?'tide':'sun'):pic(faction,k))+'<span>'+n+'<small>'+svg(i===5?'mana':'jade')+(i===5?60:kinds[faction][k][5])+'</small></span><kbd>'+money[i]+'</kbd></button>'
 }).join('');
 list.forEach((n,i)=>{
  let b=$('cmd'+i),k=i===4?5:i;
  b.onclick=()=>action(i);b.onpointerenter=e=>{
   if(e.pointerType!=='mouse'||dialog)return;
   let d=kinds[faction][k];let description=i===5?spellInfo[faction]+'\n消耗 60 神力，点击地图施展。':blurbs[faction][k]+'\n生命 '+d[0]+(d[2]?'　攻击 '+d[2]+'　射程 '+d[3]:'')+'\n'+d[6]+' 秒 · '+(troops.includes(i)?'占 '+d[7]+' 人口':'在己方部众附近建造')+(i===3?' · 需要灵台':i===6?' · 需疾行':i===7?' · 需通灵':'')+(arts[faction][k]?'\n'+arts[faction][k][0]+' · '+arts[faction][k][4]:'');
   $('tip').innerText=n+'  ['+money[i]+']\n'+description;$('tip').hidden=false;
   $('tip').style.left=clamp(b.getBoundingClientRect().x,5,innerWidth-$('tip').offsetWidth-8)+'px'
  };b.onpointerleave=()=>$('tip').hidden=true
 })
}
function action(i){
 $('tip').hidden=true;
 if(troops.includes(i)){
  let error=game.train(0,i);if(error)notify(error);else{tone(pitch[i+1],.4);refresh()}
 }else if(i===4){
  if(game.sides[0].jade<game.price(0)){notify('建造需要 '+game.price(0)+' 灵玉');return}
  setMode(ability==='build'?'':'build')
 }else{
  if(game.sides[0].faith<60){notify('需要 60 神力，占领渡口可加快积攒');return}
  setMode(ability==='cast'?'':'cast')
 }
}
function setMode(mode){
 ability=mode;$('hint').hidden=true;$('targetMsg').hidden=!mode;
 $('targetMsg').innerText=({skill:skillUser()?'选择「'+arts[faction][skillUser().k][0]+'」落点':'选择落点',build:'点己方附近的空地建造灵台',cast:'点战场施展「'+gods[faction]+'」',move:'点目标位置，沿途忽略敌军'})[mode]+'　× 取消';
 $('cmd4').classList.toggle('armed',mode==='build');$('cmd5').classList.toggle('armed',mode==='cast')
}
$('targetMsg').onclick=()=>setMode('');
function pick(a,add=false){
 if(add){for(let e of a){if(chosen.includes(e))chosen=chosen.filter(z=>z!==e);else chosen.push(e)}}else chosen=a.slice();
 chosen=chosen.filter(e=>e.hp>0);lastSel='!';setMode('');tone(pitch[2],.18,.026);refresh()
}
function all(){pick(game.army(0));if(!chosen.length)notify('暂无战斗部众，请先招募');else notify('全军已选中 · '+chosen.length+' 名')}
function homeBase(){pick([game.sides[0].hq]);center(275,410)}
function hold(){
 if(!chosen.some(e=>mobile(e))){notify('请先选择部众');return}
 game.command(chosen,null,null,'hold');setMode('');notify('已驻守原地，仅攻击射程内的敌人')
}
$('all').onclick=all;$('hold').onclick=hold;$('base').onclick=homeBase;
$('selection').onclick=()=>{if(!chosen.length)homeBase();else center(chosen.reduce((a,b)=>a+b.x,0)/chosen.length,chosen.reduce((a,b)=>a+b.y,0)/chosen.length)};
$('speed').onclick=()=>{rate=rate===1?1.5:rate===1.5?2:rate===2?.5:1;$('speed').innerText=rate+'×'};
function refresh(){
 let p=game.sides[0],u=game.supply(0);
 $('resource').innerText=Math.floor(p.jade);$('faith').innerText=Math.floor(p.faith);$('pop').innerText=(u.n+u.q)+'/'+u.cap;$('pop').style.color=u.n+u.q>=u.cap?'#ffac85':'';
 $('timer').innerText=clock(game.time);$('stage').innerText=(game.flood?'退水 ':'涨水 ')+Math.ceil(game.until)+' 秒';$('water').style.color=game.flood?'#54e8ff':game.until<=10?'#ffae89':'';
 $('baseHealth').style.width=100*p.hq.hp/p.hq.max+'%';
 if(!$('fordUI').childElementCount)$('fordUI').innerHTML='<i></i><i></i><i></i>';
 game.fords.forEach((a,i)=>{$('fordUI').children[i].style.background=a.owner<0?'transparent':paint[game.sides[a.owner].f]});
 let who=game.sides.find(e=>e.hold>0);
 $('objective').innerHTML=who?(who.s?'敌方':'我方')+'控制三渡，再守 '+Math.ceil(40-who.hold)+' 秒获胜':'<span>攻破敌营</span><i>或</i><span>全占三渡 40 秒</span>';
 $('objective').style.color=who?paint[who.f]:'';
 let q=p.q.map(e=>e.k).join('');if(q!==lastQueue){
  lastQueue=q;$('trainQ').innerHTML=p.q.map((e,i)=>'<button data-index="'+i+'" title="点击取消 · '+names[p.f][e.k]+'" aria-label="取消'+names[p.f][e.k]+'">'+pic(p.f,e.k)+(i?'':'<i></i>')+'</button>').join('')
 }
 if(q.length)el('#trainQ i').style.width=100*(1-p.q[0].left/p.q[0].sec)+'%';
 for(let i=0;i<8;i++)$('cmd'+i).classList.toggle('locked',i===5?p.faith<60:i===4?p.jade<game.price(0):p.jade<kinds[faction][i][5]||i===3&&!u.t||i===6&&!p.tech.has(4)||i===7&&!p.tech.has(8)||u.n+u.q+kinds[faction][i][7]>u.cap);
 $('cmd4').querySelector('small').lastChild.textContent=game.price(0);
 chosen=chosen.filter(e=>e.hp>0);
 syncSkills();const a=chosen[0],sk=a?.id+'-'+chosen.length;
 let hp=chosen.reduce((x,y)=>x+y.hp,0),max=chosen.reduce((x,y)=>x+y.max,0);
 if(lastSel!==sk){lastSel=sk;$('portrait').innerHTML=pic(faction,a?a.k:4);$('selectedName').innerText=!a?'未选中':chosen.length===1?names[a.f][a.k]:'部队 × '+chosen.length}
 $('detail').innerText=!a?'点击部众或框选':chosen.length===1?(a.k===4?'点地设集结点':a.k===0?(a.mine?'正在采玉':'点矿脉采玉'):Math.ceil(a.hp)+' / '+a.max):'总生命 '+Math.ceil(hp);
 $('hp').style.width=(max?hp/max*100:0)+'%';
 $('fallback').hidden=!!window.battle3D;
 $('toast').classList.toggle('show',performance.now()<toastEnd);
 if(performance.now()-begun>10000)$('hint').hidden=true
}
$('trainQ').onclick=e=>{let t=e.target.closest('button');if(t){game.cancel(0,+t.dataset.index);refresh();tone(240)}};
function hit(b){
 let unit,score=1e6;
 for(const e of game.people){
  if(e.concealed)continue;
  let w=e.w,h=w*.82;if(window.battle3D){let height=stature(e)*lift(),dy=e.y-b.y,delta=Math.hypot(e.x-b.x,clamp(dy,0,height)-dy)+Math.abs(dy-height*.4)*.22;if(delta<Math.max(e.r*1.32,14/view.sx)&&delta+(mobile(e)?0:15)<score){score=delta+(mobile(e)?0:15);unit=e}continue}
  const delta=Math.hypot((e.x-b.x),.84*(e.y-h*.32-b.y));
  if((delta<Math.max(w*.52,15/view.sx)||dist(e,b)<e.r*1.3)&&delta<score){score=delta;unit=e}
 }
 return unit
}
function inputPoint(b,right=false,add=false){
 $('hint').hidden=true;
 if(right&&ability){setMode('');return}
 if(ability==='skill'){useSkill(b);return}
 if(ability==='build'||ability==='cast'){
  let msg=ability==='build'?game.build(0,b):game.cast(0,b);
  if(msg){notify(msg);return}
  setMode('');tone(330);refresh();return
 }
 let e=hit(b),now=performance.now(),mineral=game.mines.find(m=>dist(m,{x:b.x,y:b.y+13})<53),bridge=game.fords.find(m=>dist(m,b)<64);
 if(!right&&e&&e.s===0&&!ability){
  if(lastPicked===e.id&&now-lastAt<360&&mobile(e))pick(game.own(0,e.k));else pick([e],add);
  lastAt=now;lastPicked=e.id;return
 }
 let foe=e&&e.s===1&&ability!=='move'?e:null;
 if(!chosen.length){
  if(foe){notify(names[foe.f][foe.k]+' · 生命 '+Math.ceil(foe.hp)+' / '+foe.max);return}
  notify('先选择部众，或点击「全军」');return
 }
 if(chosen.length===1&&!mobile(chosen[0])){
  if(chosen[0].k===4){game.sides[0].rally=b;game.ring(b,paint[faction]);notify('已设置新兵集结点')}
  else notify('灵台自动守卫附近区域');return
 }
 let tar=foe||(ability==='move'?null:mineral||bridge);
 let dest=tar||b;
 if(add)game.enqueue(chosen,dest,tar,ability||'march');
 else game.command(chosen,dest,tar,ability||'march');
 if(mineral&&chosen.some(a=>!a.k))notify('已改派采玉人');
 game.ring(dest,foe?'#ff6944':'#fff5b6',foe?64:38);selectionFlash=performance.now()+1550;
 setMode('');tone(foe?157:293,.25,.04,'triangle')
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(dialog||drag)return;
 canvas.setPointerCapture(e.pointerId);
 let p=worldPos(e.clientX,e.clientY);pointer=p;
 drag={id:e.pointerId,p,x:e.clientX,y:e.clientY,cx:view.x,cy:view.y,t:performance.now(),pan:false,box:false,add:e.shiftKey,mouse:e.pointerType==='mouse',button:e.button}
});
canvas.addEventListener('pointermove',e=>{
 if(dialog||drag&&e.pointerId!==drag.id)return;
 let p=worldPos(e.clientX,e.clientY);pointer=p;
 if(!drag){hovered=hit(p);canvas.style.cursor=hovered?'pointer':'crosshair';return}
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.pan&&!drag.box&&Math.hypot(dx,dy)>(drag.mouse?5:10)){
  if((drag.mouse&&drag.button===0||!drag.mouse&&performance.now()-drag.t>305||mini.hidden)&&drag.button!==1)drag.box=true;
  else drag.pan=true
 }
 if(drag.pan)center(drag.cx-dx/view.sx,drag.cy-dy/view.sy)
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId||dialog)return;
 let a=drag,p=worldPos(e.clientX,e.clientY);
 if(a.box){
   let arr=game.own(0).filter(u=>mobile(u)&&u.x>=Math.min(p.x,a.p.x)-5&&u.x<=Math.max(p.x,a.p.x)+5&&u.y>=Math.min(p.y,a.p.y)-8&&u.y-(window.battle3D?stature(u)*lift()*.7:u.r)<=Math.max(p.y,a.p.y)+10);
   if(arr.some(u=>u.k>0))arr=arr.filter(u=>u.k>0);
   pick(arr,a.add)
 }else if(!a.pan)inputPoint(p,a.button===2,a.add);
 drag=null;pointer=a.mouse?p:null;
});
canvas.onpointercancel=()=>drag=pointer=null;
canvas.onpointerleave=()=>{if(!drag){pointer=hovered=null}};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!drag)zoomBy(e.deltaY>0?.84:1.19,worldPos(e.clientX,e.clientY))},{passive:false});
$('zplus').onclick=()=>zoomBy(1.25);$('zminus').onclick=()=>zoomBy(.8);$('zreset').onclick=()=>{view.z=1;center(W/2,H/2)};
function miniMove(e){
 let r=mini.getBoundingClientRect();center((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height)
}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);miniMove(e)};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))miniMove(e)};
mini.oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
 let k=e.key.toUpperCase();
 if(k==='ESCAPE'){if(dialog)closeDialog();else if(playing){if(ability)setMode('');else pause()}return}
 if(!playing)return;
 if(k==='T'&&dialog==='tech'&&!e.repeat){hidePanel();return}
 if(k==='P'&&!e.repeat&&(!dialog||dialog==='pause')){if(dialog)hidePanel();else pause();return}
 if(dialog)return;
 if(k.startsWith('ARROW')){e.preventDefault();keyMove.add(k);return}
 if(e.repeat)return;
 if(k>='1'&&k<='5'&&k.length===1){
  e.preventDefault();if(e.ctrlKey||e.metaKey){groups[k]=chosen.slice();notify('编队 '+k+' · '+chosen.length+' 名')}else if(groups[k])pick(groups[k].filter(x=>x.hp>0),e.shiftKey);return
 }
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='T')studyPanel();else if(k==='V')formation();else if(k==='C')cameraTilt();else if(['A','S','X','Y','U','I'].includes(k))activate('ASXYUI'.indexOf(k));else if(money.includes(k))action(money.indexOf(k));else if(k==='Z')all();else if(k==='H')hold();else if(k==='M')setMode('move');else if(k===' '){e.preventDefault();homeBase()}else if(k==='+'||k==='=')zoomBy(1.2);else if(k==='-')zoomBy(1/1.2);
});
window.addEventListener('keyup',e=>keyMove.delete(e.key.toUpperCase()));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!dialog)pause()});
window.addEventListener('resize',()=>{if(playing){pointer=drag=null;viewport();render()}});
new ResizeObserver(()=>{if(playing)viewport()}).observe(canvas);
function animate(now){
 let dt=Math.min(.35,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 if(!dialog&&playing){
  if(keyMove.size)center(view.x+dt*680*(keyMove.has('ARROWRIGHT')-keyMove.has('ARROWLEFT')),view.y+dt*680*(keyMove.has('ARROWDOWN')-keyMove.has('ARROWUP')));
  lag+=dt*rate;
  while(lag>=1/30&&game.over<0){lag-=1/30;game.tick(1/30)}
  if(now>uiTime){refresh();uiTime=now+105}
  render();if(game.over>=0)ending()
 }else if(!playing&&!dialog&&now>frameTime){ambience(now);frameTime=now+32}
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate);
