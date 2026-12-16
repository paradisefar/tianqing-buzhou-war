"use strict";
const svg=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>',pic=(f,k)=>'<img src="'+Pavilion.thumbnail(f,k)+'" alt="">';
let followBattle=false,eyeFrame=0;
let chain=false,wide=false,scrubbing=false;
let me=0,localGame=false,mapID=0,opponent=1,modeID=0,fogID=0,buildK=5,page=0,formation=0,recording,lastGame=sampleTape,replaying=false,seek=0,prevGroup='',prevTime=0;
const military=['进攻','移动','驻守','停止','巡逻','战技','阵型'],milKeys=['A','M','H','S','J','D','G'],milCode=['march','move','hold','stop','patrol','skill','form'],formations=['方阵','散开','密阵'];
const techName=(f,i)=>branches[i]?.[0]||(i<5?research[i]:doctrines[f][(i-5)*2]),techDetail=(f,i)=>i<5?techDesc[i]:doctrines[f][(i-5)*2+1];
const list=(a,fn)=>a.map(fn).join('');

let faction=0,difficulty=0,rate=DEFAULT_RATE,groups={},returnDialog='',hoverTimer=0,toastEnd=0,lastPicked=0,lastAt=0,lastFrame=0,lag=0,uiTime=0,lastSel='',lastQueue='',keyMove=new Set(),sound=false,audioCtx,melody=0,begun=0;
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
 resetEdge();hideRates();dialog=name;drag=pointer=null;keyMove.clear();$('veil').hidden=false;$('tip').hidden=true;
 let p=$('panel');p.className=small?'small':'';
 p.innerHTML=(name==='over'?'':'<button id="closePanel" class="x" aria-label="关闭">'+svg('close')+'</button>')+'<h2 id="panelTitle">'+title+'</h2>'+html;
 p.scrollTop=0;if($('closePanel'))$('closePanel').onclick=closeDialog
}
function hidePanel(){dialog='';$('veil').hidden=true;$('panel').innerHTML='';lastFrame=performance.now()}
function closeDialog(){
 if(dialog==='over'||dialog==='lobby')return;
 if(['book','guide','restart','exit'].includes(dialog)&&playing){pause();return}
 hidePanel()
}
$('veil').addEventListener('click',e=>{if(e.target===$('veil'))closeDialog()});
function home(){
 playing=false;chosen=[];game=null;drag=null;pointer=null;hovered=null;
 $('scene').hidden=$('home').hidden=false;$('play').hidden=true;hidePanel();chime([3,0])
}
// The offline setup and LAN room share the same cards, rules, and map projections.
const winChoices=['据点或破城','仅破城'],fogChoices=['迷雾','全开'];
function ruleRow(caption,key,values){
 return '<div class="row" role="group" aria-label="'+caption+'"><b>'+caption+'</b>'+list(values,(v,i)=>'<button class="tab" data-pick="'+key+'" data-v="'+i+'">'+v+'</button>')+'</div>'
}
function clanCards(){
 return '<div class="cards clans" role="group" aria-label="我的种族">'+list(teams,(n,i)=>'<button data-pick="0" data-v="'+i+'"><img src="'+art[icon(i,3)].src+'" alt=""><b style="color:'+paint[i]+'">'+n+'</b><small>'+['地脉 · 回春','潮卵 · 化生','蓄日 · 降生'][i]+'</small></button>')+'</div><p class="tipline" id="trait"></p>'
}
function mapCards(){
 return '<div class="cards terrain" role="group" aria-label="战场">'+list(maps,(n,i)=>'<button data-pick="1" data-v="'+i+'"><canvas width="432" height="270" aria-hidden="true"></canvas><b>'+n+'</b></button>')+'</div><p class="tipline" id="terrainText"></p>'
}
function previewFields(){
 document.querySelectorAll('.terrain canvas').forEach((b,i)=>{
  const stage=new War(0,1,()=>{},145,i,1);
  const draw=()=>atlasDraw(b.getContext('2d'),stage,432,270,true);
  draw();if(!ready(fields[i]))fields[i].addEventListener('load',draw,{once:true})
 })
}
function describeChoices(f,m){
 $('trait').textContent=lineages[f]+'　神通 · '+gods[f];$('terrainText').textContent=mapInfo[m]
}
function setup(){
 showDialog('start','山 海 拓 疆','<p class="lore">不周山折，天河倒灌。补天会让水族失去故乡，留住天河又会淹没人间。<br>天上十日并出，帝俊氏要用烈火蒸尽洪水。</p>'+clanCards()+mapCards()+'<div class="opts">'+ruleRow('对手',2,teams)+ruleRow('难度',3,levels)+ruleRow('胜法',4,winChoices)+ruleRow('视野',5,fogChoices)+'</div><button id="start" class="red">进入战场</button>');
 const picks=[faction,mapID,opponent,difficulty,modeID,fogID];
 function update(){
  document.querySelectorAll('[data-pick]').forEach(b=>{
   let {pick,v}=b.dataset;b.setAttribute('aria-pressed',picks[pick]===+v);
   b.onclick=()=>{picks[pick]=+v;if(pick==='0'&&picks[2]===+v)picks[2]=(+v+1)%3;update();tone(pitch[3])}
  });
  [faction,mapID,opponent,difficulty,modeID,fogID]=picks;
  describeChoices(faction,mapID)
 }
 previewFields();
 update();$('start').onclick=()=>startGame();chime([2,3])
}
$('begin').onclick=setup;
let museum={f:0,k:3,spin:true,pose:1,rot:.96,active:false,time:0,prev:0};
function book(f=faction){
 museum.f=f;museum.k=3;museum.active=true;
 showDialog('book','山海图录','<div class="tabs" id="bTeams">'+list(teams,(n,i)=>'<button class="tab '+(f===i?'on':'')+'">'+n+'</button>')+'</div><div class="museum"><div class="dais"><canvas id="model" width="560" height="530" aria-label="可旋转三维模型"></canvas><div class="poses"><button>静立</button><button class="on">行进</button><button>施术</button><button id="spin">旋转</button></div></div><div id="spec"></div></div><div class="indexGrid">'+list([...recruits,4,...builds],k=>'<button data-kind="'+k+'">'+pic(f,k)+'<small>'+names[f][k]+'</small></button>')+'</div><div class="data">'+lineages[f]+'<br>'+gods[f]+'　'+spellInfo[f]+'<br>'+list(research,(_,i)=>techName(f,i)+'　'+techDetail(f,i)+'<br>')+'两条宗法只能选择一条。攻防各可升三级。</div><button class="quiet" id="bookBack">返回</button>');
 document.querySelectorAll('#bTeams .tab').forEach((b,i)=>b.onclick=()=>book(i));
 function show(k){
  museum.k=k;let [hp,v,d,r,cd,cost,sec,pop,,,a,arm,sight]=kinds[f][k];
  if(f===1&&builds.includes(k))cost=Math.ceil(cost*.53);
  if(f===1&&!k){cost=29;sec=2.8}
  let needs=k===12?names[f][10]:k>=18?[9,10,12].map(i=>names[f][i]).join(' · ')+(k===21?' · 破阵':''):k===8?names[f][9]+' · '+names[f][10]+' · 破阵':[7,3,16,17].includes(k)?names[f][9]+' · '+names[f][10]:k>=13?names[f][9]:'';
  let attrs=[['生命',hp],['护甲',arm],['攻击',d||'—'],['间隔',d?cd+'s':'—'],['速度',v],['射程',r],['视野',sight],['人口',pop||'—']];
  $('spec').innerHTML='<strong style="color:'+paint[f]+'">'+names[f][k]+'</strong>　'+jobs[k]+'<p>'+blurbs[f][k]+'</p><div class="nums">'+list(attrs,([key,n])=>'<span>'+key+'<b>'+n+'</b></span>')+'</div><p>'+(cost?cost+' 玉 · '+a+' 珀 · '+sec+' 秒':'开局建筑')+(f===1?(builds.includes(k)?' · 化工人 × 1':k!==4?' · 卵 '+(pop>=4?2:1):''):'')+'</p><small>'+(needs?'前置　'+needs+'<br>':'')+(arts[f*100+k]?'战技　'+arts[f*100+k]?.name+'　｜　'+(ground({k})?'地面':'飞行')+(canAir(k)?' · 对空':''):'')+'</small>';
  let technique=arts[f*100+k];if(technique)$('spec').innerHTML+='<p>'+technique.target+' '+technique.range+' · 冷却 '+technique.cd+' 秒<br>'+technique.text+'</p>';
  document.querySelectorAll('[data-kind]').forEach(b=>{b.classList.toggle('on',+b.dataset.kind===k);b.onclick=()=>{show(+b.dataset.kind);tone(330,.13)}})
 }
 const q=$('model');let dragX;
 q.onpointerdown=e=>{q.setPointerCapture(e.pointerId);dragX=e.clientX;museum.spin=false};
 q.onpointermove=e=>{if(dragX!=null){museum.rot+=(e.clientX-dragX)*.021;dragX=e.clientX}};
 q.onpointercancel=q.onpointerup=()=>dragX=null;
 document.querySelectorAll('.poses button').forEach((b,i)=>b.onclick=()=>{
  if(i===3)museum.spin=!museum.spin;else museum.pose=i;
  document.querySelectorAll('.poses button').forEach((n,j)=>n.classList.toggle('on',museum.pose===j))
 });
 $('bookBack').onclick=closeDialog;show(3)
}
function exhibit(now){
 let u=museum;if(now-u.prev<44)return;
 let delta=Math.min(.12,(now-u.prev)/1000);u.prev=now;u.time+=delta;if(u.spin)u.rot+=delta*.54;
 const canvas=$('model');if(!canvas)return;
 const panel=canvas.getContext('2d');panel.clearRect(0,0,560,530);
 const e={k:u.k,f:u.f,dir:u.rot,walking:u.pose===1,swing:u.pose===2?Math.max(0,.24-(u.time%.93)*.46):0};
 let img=Pavilion.frame(e,u.time,612,0,true);
 panel.save();panel.translate(278,399);panel.scale(1,.3);
 let glow=panel.createRadialGradient(0,0,8,0,0,215);glow.addColorStop(0,'#040808');glow.addColorStop(1,'#050a0900');
 panel.fillStyle=glow;panel.fillRect(-240,-240,480,480);panel.strokeStyle='#e4bf7b99';panel.lineWidth=2;
 for(let r of [173,181,203]){panel.beginPath();panel.arc(0,0,r,0,TAU);panel.stroke()}
 panel.restore();let w=ground(e)?795:725;
 panel.drawImage(img,280-w/2,394-w*.68-(ground(e)?0:50),w,w)
}
function guide(){
 let rules=[
 ...(localGame?[['双人大厅','双方各选种族，可以同族。左岸房主选择战场、胜法、视野和开局速度，右岸玩家可查看。双方准备后倒计时 4 秒，期间可取消。改动设置需双方重新准备。赛后返回大厅可再次选族。']]:[]),
 ['对局速度','新对局默认 0.5×。点右上角倍率，或用 [ 和 ] 逐档调慢、调快。共六档，1× 是旧版原速，回放另有 4×。局域网由左岸房主统一调速。计时、生产与技能按游戏时间计算。'],
 ['移动镜头','鼠标靠近战场四边会自动卷屏，停在角落可斜向移动。移回场内即可停止。也可用方向键、滚轮、小地图或拖动。镜头速度不受对局倍率影响。'],
 ['十倍疆域','战场 4320 × 2700。右下小地图点按移动视角，右键派兵。按 N 或点「图」打开全图，在定位与派兵之间切换。左上数字键下方的据点按钮可以一键进军。按空格或点「营」回到本营。'],
 ['开局','已选全军，点中间的据点按钮出发。C 常备，B 营建，V 研习，X 军令，K 精锐。按 B、W 在本营附近放兵营，B、E 造研究所，B、T 建阵营专属建筑。兵营和研究所可解锁第一批空军，破阵再解锁攻坚和神将。'],
 ['扩矿','每侧主矿、近矿、侧矿、丰矿、前矿共五个矿区。派部众过去，按 B、R 在矿区圆环中建矿坊，最多两名采玉工人会自动转场。分别用 5 人采玉、2 人采珀，超过后会拥挤。防御台加 12 人口，矿坊加 8，上限 110。'],
 ['娲皇氏 · 地脉','从本营经防御台、矿坊和息壤坛接力。通常连接半径 490，息壤坛为 645。每个连通节点每秒增产 0.24 玉。联网建筑生产效率 113%，离网降至 70%。建起息壤坛后按 L 用 45 息壤修复相连建筑并加速 8 秒。'],
 ['共工氏 · 潮卵','每造一栋建筑，最近的一名拾玉人会化为建筑，造价随之降低。记得及时补工。工人与战斗部众共用潮卵，每栋可同时孵化四批，神将耗卵两枚。潮卵池增加上限和恢复。按 L 花 24 珀催生至多三卵。'],
 ['帝俊氏 · 日辉','蓄日每次采珀额外获得 2 珀。日辉达到 20 时可按 L 燃日，生产与研究效率 ×1.87，采集交付降至约八成。再按 L 切回蓄日。战斗单位的集结点距日晷不超过 340 时直接从日晷出兵。'],
 ['视野与夺点','只有地面战斗单位能占点，持续 4 秒可夺中立点。全占 40 秒或摧毁敌营获胜。选仅破城则只认后者。高地增加视野与远程射程，林地可隐蔽，攻击后暴露。点封石可以打通近路。'+mapInfo.join('')],
 ['交战','Z 全军，A 进攻，M 强移，H 驻守，S 停止，J 巡逻，G 换阵，D 战技，F 神通。近身部众克制攻坚，远程与截击克空军。前排与重甲战技减伤，突进与飞行提速，攻坚定身增距，其他战斗部众加速攻击。'],
 ['控制','鼠标框选，右键下令，滚轮缩放，方向键平移。Ctrl 加数字编队，Shift 加数字扩编，双按定位，Shift 追加指令。Tab 切子组，I 闲工，P 暂停。Alt 加数字存镜头，再按 Alt、Shift 加数字调取。'],
 ['手机','建议横屏。点选，双击选同类。拖动平移，长按后拖动框选。数字按钮空位建队，长按改编。「连令」可追加路径。按住生产图标看详情。点队列头像退费。图录里拖动可旋转模型。']
 ];
 showDialog('guide','战场指南',list(rules,([t,p])=>'<div class="rule"><strong>'+t+'</strong><p>'+p+'</p></div>')+'<div class="data">取意于共工触山、女娲补天和十日并出。三族争夺天河的动机与结局为原创改编。</div><button class="quiet" id="guideBack">返回</button>');$('guideBack').onclick=closeDialog
}
$('atlas').onclick=()=>book();el('.instructions').onclick=guide;
function pause(){
 if(!playing||game.over!==-1)return;
 showDialog('pause',replaying?'回放暂停':'对战暂停','<p class="lore">'+maps[game.map]+'　·　'+teams[faction]+'　·　'+clock(game.time)+'</p><button class="red" id="cont">继续</button><button class="ghost" id="how">战场指南</button><button class="ghost" id="ref">山海图录</button><button class="ghost" id="again">重新开局</button><button class="quiet" id="leave">返回主界面</button>',true);
 $('cont').onclick=hidePanel;$('how').onclick=guide;$('ref').onclick=()=>book();$('again').onclick=()=>confirmLeave(true);$('leave').onclick=()=>confirmLeave(false)
}
function confirmLeave(restart){
 showDialog(restart?'restart':'exit',restart?'重新开局':'退出本局','<p class="lore">本局进度将会丢失。</p><button class="red" id="yes">确定</button><button id="no" class="quiet">取消</button>',true);
 $('yes').onclick=()=>restart?startGame():home();$('no').onclick=pause
}
$('pauseGame').onclick=()=>pause();
function ending(){
 let p=game.sides[me],win=game.over===me,winner=game.sides[game.over];
 if(!game.lab&&!localGame&&!replaying){recording.frames=game.frame;lastGame=recording;$('watch').innerText='▷　上局回放';try{localStorage.setItem('tq04dev2',JSON.stringify(lastGame))}catch{}}
 let rows=[['采玉','harvest'],['采珀','gems'],['出战','trained'],['击破','kills'],['损失','lost'],['神通','skillUsed'],['研究',p=>p.tech.reduce((a,b)=>a+b,0)],['有效指令 / 分',p=>Math.round(p.actions*60/Math.max(1,game.time))]];
 const chart=game.stats.length?'<div class="history"><b>在场兵力　每 10 秒</b><svg viewBox="0 0 520 86">'+list(game.sides,(p,i)=>'<polyline fill="none" stroke="'+teamColor(i)+'" stroke-width="2.8" points="'+list(game.stats,(r,j)=>j*515/Math.max(1,game.stats.length-1)+','+(80-r[i][2]*73/Math.max(...game.stats.flat().map(d=>d[2]),5))+' ')+'"/>')+'</svg></div>':'';
 showDialog('over',(replaying?'回放 · ':'')+(win?'胜　利':'落　败'),' <p class="lore">'+clock(game.time)+'　'+teams[winner.f]+(game.surrender?'获胜，对手认负。':game.seal?'守住三处据点。':'攻破了敌营。')+'<br>'+['天裂弥合，河谷里又升起了炊烟。','天河长流。人间的屋顶沉入了水底。','十日归轨。洪水退尽，泥里留下了鱼的轮廓。'][winner.f]+'</p><div class="after"><div><div class="score"><b>战绩</b>'+list([me,1-me],s=>'<b style="color:'+teamColor(s)+'">'+(s===me?'我':'敌')+' · '+teams[game.sides[s].f]+'</b>')+list(rows,([n,k])=>'<span>'+n+'</span>'+list([me,1-me],s=>'<span>'+(typeof k==='string'?game.sides[s][k]:n==='有效指令 / 分'&&!localGame&&s!==me?'—':k(game.sides[s]))+'</span>'))+'</div></div><div>'+chart+'<div class="eventlist">'+list(game.events.slice(-30).reverse(),e=>clock(e[0])+'　'+e[1]+'<br>')+'</div></div></div><button id="rematch" class="red">再战一局</button><div class="tabs"><button class="tab" id="replay">回放本局</button><button class="tab" id="change">更换阵营</button><button class="tab" id="quit">返回主页</button></div>');
 $('rematch').onclick=()=>startGame();$('replay').onclick=()=>startGame(lastGame);$('replay').hidden=localGame||game.lab;
 $('change').onclick=()=>{home();setup()};$('quit').onclick=home;chime(win?[0,2,4,6,8]:[4,3,1,0])
}
let cameras={},subPool=[],subIndex=0;
function startGame(tape=null){
 $('tree4').hidden=true;hidePanel();$('home').hidden=$('scene').hidden=true;$('play').hidden=false;
 replaying=!!tape;seek=0;
 let opt=tape?.opt||[faction,difficulty,Math.floor(Math.random()*1e8),mapID,opponent,modeID,fogID];
 [faction,difficulty,,mapID,opponent,modeID,fogID]=opt;
 recording={opt,log:[],version:4};orbit=0;
 game=new War(localGame&&me===1?opponent:faction,difficulty,(msg,k,s)=>{if(s===me||s===-1)notify(msg,k)},opt[2],mapID,localGame&&me===1?faction:opponent,modeID,!!fogID);
 playing=true;lag=0;lastQueue=lastSel='*';groups={};cameras={};subPool=[];formation=0;resetEdge();hideRates();keyMove.clear();lastPicked=lastAt=0;hovered=null;
 chain=false;wide=replaying;followBattle=replaying;eyeFrame=0;scrubbing=false;$('chain').classList.remove('active');$('eyes').innerText=wide?'双方视野':'我方视野';$('autoEye').innerText='自动跟随';
 $('squads').hidden=replaying;$('film').hidden=!replaying||!tape.frames;
 if(replaying){lastGame=tape;$('scrollTime').max=tape.frames;$('scrollTime').value=0;$('endTime').innerText=clock(tape.frames*DT)}
 displayRate(DEFAULT_RATE);$('crest').src=art[icon(faction,4)].src;$('tribe').innerText=teams[faction];$('play').style.setProperty('--team',paint[faction]);
 $('god').querySelector('span').innerText=gods[faction];$('god').title=spellInfo[faction]+'  消耗 60 神力';
 $('sendMap').classList.remove('active');$('sendMap').innerText='点击定位';$('bigmap').hidden=true;$('mapName').innerText=maps[mapID]+'　·　4320 × 2700';
 $('quick').innerText=['回春','催生','燃日'][faction];
 $('rapid').innerHTML=list(game.fords,b=>'<button>'+b.title+' ↗</button>');
 Array.from($('rapid').children).forEach((b,i)=>b.onclick=()=>{let d=game.fords[i];if(!replaying){setMode('');campaign(d.x,d.y,d)}else stopFollow();center(d.x,d.y)});
 centerHome();drag=pointer=null;chosen=[];
 buildDock(0);pick(game.army(me));$('hint').hidden=false;
 $('hint').innerText=replaying?(tape===sampleTape?'示范局 · 点据点名称观察前线':'上局回放 · 可调速与观察'):'点左上「'+game.fords[1].title+'」进军　·　鼠标贴边移图　·　N 全图';
 begun=performance.now();toastEnd=0;refresh();render();chime([0,2,3,4])
}
try{
 const t=JSON.parse(localStorage.getItem('tq04dev2'));
 if(t&&Array.isArray(t.log)&&t.opt?.length===7&&Number.isInteger(t.frames)&&t.frames>0&&t.opt.every(x=>Number.isInteger(x)&&x>=0)&&[0,1,3,4].every(i=>t.opt[i]<3)){lastGame=t;$('watch').innerText='▷　上局回放'}
}catch{}
$('watch').onclick=()=>startGame(lastGame);
function issue(o){
 if(replaying){notify('回放中，只能观察');return false}
 if(localGame){send(o.kind,o);return true}
 let msg=game.execute(me,o);
 if(msg){notify(msg,'warn');return false}
 recording.log.push([game.frame,o]);tone(330,.16,.018);refresh();return true
}
function advance(){
 if(replaying)while(seek<lastGame.log.length&&lastGame.log[seek][0]===game.frame){let row=lastGame.log[seek++];game.execute(row[2]??me,row[1])}
 if(replaying&&lastGame.lan&&game.frame>=lastGame.frames){game.over=lastGame.winner;game.surrender=lastGame.surrender;return}
 game.tick(game.lab||replaying&&lastGame.lan?0:2)
}
const deck=[[0,1,2,6,13,14,15,16],builds,[],[],[7,3,8,17,18,19,20,21]];
const pageNames=['常备','营建','研习','军令','精锐','族术'],tabKeys=['C','B','V','X','K'];
Array.from($('pages').children).forEach((b,i)=>{if(i===5)return;b.title=pageNames[i]+' · '+tabKeys[i];b.onclick=()=>{setMode('');buildDock(i);refresh()}});
function dataFor(i){
 let p=game.sides[me],f=faction;
 if(page<=1||page===4){
  let k=deck[page][i],d=game.plan(me,k),u=kinds[f][k],err=game.need(me,k);
  return {...d,label:names[f][k],art:pic(f,k),err,desc:blurbs[f][k]+' · '+d.sec+' 秒'+(page===1?'':' · '+d.pop+' 人口 · '+arts[f*100+k]?.name)+(f===1?(page===1?' · 消耗 1 工人':' · 消耗 '+d.eggs+' 卵'):'')+'\n生命 '+u[0]+'　护甲 '+u[11]+(u[2]?'　攻击 '+u[2]+'　射程 '+u[3]:'')}
 }
 if(page===2){
  let lv=p.tech[i],cap=i<2?3:1,err=game.checkTech(me,i),d=game.cost(me,i);
  return {...d,err,label:techName(f,i)+(cap===3?' '+lv:''),art:svg(['banner','h','jade','focus','mount','sun','mana'][i]),desc:techDetail(f,i)+' · '+(lv===cap?'已完成':d.sec+' 秒')+(i>=5?'\n宗法只能选择一条':''),extra:lv===cap?'已完成':err==='正在研究'?'研究中':err.startsWith('两条')?'互斥':''}
 }
 return {j:0,a:0,art:svg(['focus','banner','h','close','tide','sun','mount'][i]),label:military[i],extra:i===6?formations[formation]:['接敌','直达','原地','取消','往返','发动'][i],desc:['沿途接敌，点敌人集火','移动途中不攻击','原地攻击范围内敌军','取消路径，恢复自主接敌','当前位置与目标之间巡逻','战技因兵种而异，详情见战场指南','在方阵、散开、密阵间切换，下一道命令生效'][i]}
}
function buildDock(idx){
 page=idx;$('tip').hidden=true;Array.from($('pages').children).forEach((b,i)=>b.classList.toggle('active',i===idx));
 $('recruit').innerHTML=list(Array.from({length:deck[page]?.length||7}),(_,i)=>{
  let d=dataFor(i);
  return '<button class="train" id="cmd'+i+'">'+d.art+'<span><b>'+d.label+'</b><small></small></span><kbd>'+(page===3?milKeys:cmdKeys)[i]+'</kbd></button>'
 });
 Array.from($('recruit').children).forEach((b,i)=>{
  let timeout,held=false;
  b.onclick=()=>{if(!held)action(i);held=false};
  b.onpointerdown=e=>{held=false;if(e.pointerType!=='mouse')timeout=setTimeout(()=>{held=true;showInfo()},380)};
  b.onpointercancel=b.onpointerup=()=>{clearTimeout(timeout);if(held)setTimeout(()=>$('tip').hidden=true,1600)};
  b.oncontextmenu=e=>e.preventDefault();
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!dialog)showInfo()};
  function showInfo(){
   let d=dataFor(i);$('tip').innerText=d.label+'　['+(page===3?milKeys:cmdKeys)[i]+']\n'+d.desc+(d.err?'\n'+d.err:'');$('tip').hidden=false;
   $('tip').style.left=clamp(b.getBoundingClientRect().x,5,innerWidth-$('tip').offsetWidth-8)+'px'
  };
  b.onpointerleave=()=>{clearTimeout(timeout);if(!held)$('tip').hidden=true}
 })
}
function action(i){
 if(!$('cmd'+i))return;
 $('tip').hidden=true;let producer=chosen[0]?.id;
 if(page===3){milOrder(i);return}
 if(!page||page===4)issue({kind:'train',k:deck[page][i],producer});
 else if(page===1){
  let k=builds[i],d=game.plan(me,k),p=game.sides[me];
  if(p.jade<d.j||p.amber<d.a)return notify('需要 '+d.j+' 灵玉'+(d.a?'、'+d.a+' 琥珀':''));
  let off=ability==='build'&&k===buildK;buildK=k;setMode(off?'':'build')
 }else issue({kind:'tech',id:i,producer})
}
function milOrder(i){
 let code=milCode[i],ids=chosen.map(e=>e.id);
 if(code==='form'){formation=(formation+1)%3;refresh();return notify('下次移动 · '+formations[formation])}
 if(code==='skill')return doSkill()
 if(['stop','hold'].includes(code)){setMode('');if(issue({kind:'order',ids,mode:code,pos:xy(1,1)}))notify('已'+military[i]);return}
 setMode(code)
}
function setMode(mode){
 ability=mode;$('hint').hidden=true;$('targetMsg').hidden=!mode;
 $('targetMsg').innerText=({build:'在己方附近建造'+names[faction][buildK],cast:'选区域施展「'+gods[faction]+'」',move:'点地强制移动',march:'点地进攻或集火',patrol:'点选巡逻终点'})[mode]+'　× 取消';
 $('god').classList.toggle('armed',mode==='cast')
}
$('targetMsg').onclick=()=>setMode('');
function pick(a,add=false,cycling=false){
 if(add){for(let e of a){if(chosen.includes(e))chosen=chosen.filter(z=>z!==e);else chosen.push(e)}}else chosen=a.slice();
 chosen=chosen.filter(e=>e.hp>0);if(!cycling){subPool=chosen.slice();subIndex=0}
 if(chosen.length===1&&chosen[0].structure)buildDock(chosen[0].k===10?2:chosen[0].k===12?4:0);
 lastSel='!';setMode('');tone(pitch[2],.18,.026);refresh()
}
function all(){pick(game.army(me));notify(chosen.length?'已选全军 · '+chosen.length+' 名':'请先招募战斗部众')}
function homeBase(){view.z=1;let h=game.sides[me].hq;pick([h]);center(h.x+(me?-1:1)*100,h.y)}
function magic(){if(game.sides[me].faith<60)return notify('需要 60 神力，占点可加快积累');setMode(ability==='cast'?'':'cast')}
$('all').onclick=all;$('god').onclick=magic;$('base').onclick=homeBase;
$('selection').onclick=()=>{if(!chosen.length)homeBase();else center(chosen.reduce((a,b)=>a+b.x,0)/chosen.length,chosen.reduce((a,b)=>a+b.y,0)/chosen.length)};
// The clock menu changes simulation speed, never camera or pointer speed.
const clockButton=$('speed'),speedMenu=$('speedMenu'),speedChoices=$('speedChoices');
const rateList=()=>replaying?[...GAME_RATES,4]:GAME_RATES;
const controlsClock=()=>!localGame||me===0;
function hideRates(){
 speedMenu.hidden=true;clockButton.setAttribute('aria-expanded','false')
}
function displayRate(value,announce=false){
 if(!rateList().includes(value))return;
 rate=value;
 let unit=rate+'×',help=controlsClock()?'点击选择游戏速度':'由先加入的玩家调整';
 clockButton.textContent=unit;
 clockButton.title=(localGame?'双人同步 · ':'')+help;
 clockButton.setAttribute('aria-label','游戏速度 '+unit+'，'+help);
 for(let b of speedChoices.children)b.setAttribute('aria-pressed',+b.dataset.rate===rate);
 if(announce)notify((localGame?'双人同步 · ':'游戏速度 ')+unit)
}
function chooseRate(value){
 hideRates();
 if(!playing||dialog||!rateList().includes(value))return;
 if(!controlsClock()){notify('本局由先加入的玩家调速');return}
 if(localGame){send('speed',{value});return}
 displayRate(value,true)
}
function rateMenu(){
 if(!playing||dialog)return;
 if(!speedMenu.hidden){hideRates();return}
 resetEdge();
 $('speedNote').textContent=localGame?(controlsClock()?'双方同步生效':'由先加入的玩家调速'):replaying?'仅影响回放速度':'0.5× 默认　·　1× 原速';
 speedChoices.replaceChildren();
 for(const value of rateList()){
  const b=document.createElement('button');
  b.textContent=value+'×';b.dataset.rate=value;
  b.setAttribute('aria-pressed',value===rate);
  b.disabled=!controlsClock();b.onclick=()=>chooseRate(value);
  speedChoices.appendChild(b)
 }
 speedMenu.hidden=false;clockButton.setAttribute('aria-expanded','true')
}
clockButton.onclick=rateMenu;
window.addEventListener('pointerdown',e=>{
 resetEdge();
 if(speedMenu.hidden||speedMenu.contains(e.target)||clockButton.contains(e.target))return;
 hideRates();
 // Do not issue an order on the map when just dismissing the popup.
 if([canvas,mini,$('overview')].includes(e.target))e.stopPropagation()
},true);
// Mouse-only scrolling at the battlefield boundary and outer viewport rim.
// Use wall time and screen pixels, independent of match rate and map zoom.
let edgeMotion=null;
const rim=$('edgeRim');
function resetEdge(){
 if(!edgeMotion)return;
 edgeMotion=null;rim.hidden=true
}
function edgeVector(x,y,left,top,right,bottom,zone){
 let dx=clamp(1-(right-x)/zone,0,1)-clamp(1-(x-left)/zone,0,1);
 let dy=clamp(1-(bottom-y)/zone,0,1)-clamp(1-(y-top)/zone,0,1);
 const length=Math.max(1,Math.hypot(dx,dy));
 return {dx:dx/length,dy:dy/length}
}
function edgeBlocked(){
 return !playing||dialog||drag||scrubbing||document.hidden||!speedMenu.hidden||!$('bigmap').hidden||!$('tree4').hidden
}
function detectEdge(e){
 if(e.pointerType!=='mouse'||e.buttons||edgeBlocked()||e.target.closest('button,input,select,#mini,#overview,#speedMenu,#film,#tip'))return resetEdge();
 let x=e.clientX,y=e.clientY,onField=e.target===canvas;
 const r=onField?canvas.getBoundingClientRect():null;
 let {dx,dy}=r?edgeVector(x,y,r.left,r.top,r.right,r.bottom,Math.min(23,r.height*.06)):edgeVector(x,y,0,0,innerWidth,innerHeight,10);
 if(!dx&&!dy)return resetEdge();
 let since=edgeMotion&&(dx*edgeMotion.dx+dy*edgeMotion.dy>0)?edgeMotion.since:performance.now();
 edgeMotion={x,y,dx,dy,onField,since};
 rim.style.boxShadow=[dx&&('inset '+(-Math.sign(dx)*14)+'px 0 17px -13px #ffe3a8aa'),dy&&('inset 0 '+(-Math.sign(dy)*14)+'px 17px -13px #ffe3a8aa')].filter(Boolean).join(',');
}
function scrollEdges(now,seconds){
 let motion=edgeMotion;
 if(!motion)return;
 if(edgeBlocked()||keyMove.size)return resetEdge();
 let ramp=clamp((now-motion.since-55)/130,0,1);
 if(!ramp)return;
 const travel=clamp(Math.min(innerWidth,innerHeight*1.7)*.94,640,1370)*Math.min(.06,seconds)*ramp;
 let oldX=view.x,oldY=view.y;
 panAt(oldX,oldY,motion.dx*travel/view.sx,motion.dy*travel/view.sy);
 rim.hidden=oldX===view.x&&oldY===view.y;
 if(rim.hidden)return;
 if(replaying&&followBattle)stopFollow();
 if(motion.onField){
  pointer=worldPos(motion.x,motion.y);
  hovered=hit(pointer);canvas.style.cursor=hovered?'pointer':'crosshair'
 }
}
window.addEventListener('pointermove',detectEdge,{passive:true});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget)resetEdge()});
document.documentElement.addEventListener('pointerleave',resetEdge);
for(const name of ['blur','resize','pointercancel','pagehide'])window.addEventListener(name,resetEdge);
document.addEventListener('visibilitychange',resetEdge);
function refresh(){
 hud4();
 let p=game.sides[me],u=game.supply(me);
 $('power').innerText=[('息壤 '+Math.floor(p.stock)+' · '+p.links+' 联'),('潮卵 '+Math.floor(p.stock)+'/'+p.stockMax),((p.on?'燃日 ':'蓄日 ')+Math.floor(p.stock))][faction];
 $('power').title=lineages[faction]+'　点击或按 L 发动';
 $('quick').innerText=['回春','催生',p.on?'蓄日':'燃日'][faction];
 Array.from($('rapid').children).forEach((el,i)=>{let d=game.fords[i];el.style.color=d.owner===-1?'#f6d69f':teamColor(d.owner)});
 if(!$('bigmap').hidden)drawMap();
 $('resource').innerText=Math.floor(p.jade);$('amber').innerText=Math.floor(p.amber);$('faith').innerText=Math.floor(p.faith);$('pop').innerText=(u.n+u.q)+'/'+u.cap;$('pop').style.color=u.n+u.q>=u.cap?'#ffac85':'';
 $('timer').innerText=clock(game.time);$('stage').innerText=(game.flood?'平息 ':['涨水 ','暴雪 ','烈日 '][game.map])+Math.ceil(game.until)+' 秒';$('water').style.color=game.flood?'#54e8ff':game.until<=10?'#ffae89':'';
 $('baseHealth').style.width=100*p.hq.hp/p.hq.max+'%';
 const baseHint='选中本营 · 空格　生命 '+showLife(p.hq);
 if($('base').title!==baseHint)$('base').title=baseHint;
 const mapLabel='小地图，当前视野中心 '+Math.round(view.x)+'，'+Math.round(view.y)+'。左键定位，右键派兵';
 if(mini.getAttribute('aria-label')!==mapLabel)mini.setAttribute('aria-label',mapLabel);
 if(!$('fordUI').childElementCount)$('fordUI').innerHTML='<i></i><i></i><i></i>';
 game.fords.forEach((a,i)=>{$('fordUI').children[i].style.background=a.owner<0?'transparent':teamColor(a.owner)});
 let who=game.sides.find(e=>e.hold>0);
 $('objective').innerText=(replaying?'回放　':'')+(who?(who.s!==me?'敌方':'我方')+'占齐三地，再守 '+Math.ceil(40-who.hold)+' 秒获胜':game.mode?'摧毁敌方本营':'攻破敌营　或　全占三地 40 秒');
 $('objective').style.color=who?teamColor(who.s):'';
 chosen=chosen.filter(e=>e.hp>0);
 let jobs=game.own(me).filter(e=>e.q.length).flatMap(e=>e.q.map((o,i)=>({e,o,i}))).sort((a,b)=>chosen.includes(b.e)-chosen.includes(a.e)||a.i-b.i).slice(0,9);
 let q=jobs.map(({e,o,i})=>e.id+'_'+i+'_'+(o.k??o.id+20)).join('/');
 if(q!==lastQueue){
  lastQueue=q;$('trainQ').innerHTML=list(jobs,({e,o,i})=>'<button data-index="'+i+'" data-id="'+e.id+'" title="点击取消 · '+(o.k!=null?names[p.f][o.k]:techName(p.f,o.id))+'">'+(o.k!=null?pic(p.f,o.k):techName(p.f,o.id))+'<i></i></button>')
 }
 Array.from($('trainQ').children).forEach((b,i)=>b.lastElementChild.style.width=100*(1-jobs[i].o.left/jobs[i].o.sec)+'%');
 Array.from($('recruit').children).forEach((b,i)=>{
  let d=dataFor(i),off=d.err||p.jade<d.j||p.amber<d.a||(page===0||page===4)&&(u.n+u.q+d.pop>u.cap||p.f===1&&p.stock<d.eggs);
  b.classList.toggle('locked',!!off);b.classList.toggle('armed',page===1&&ability==='build'&&d.k===buildK||page===3&&milCode[i]===ability);
  let text=d.extra||d.j+(d.a?' <i class="gem">◆'+d.a+'</i>':'');let sm=b.querySelector('small');if(sm.innerHTML!==text)sm.innerHTML=text;
  if(b.querySelector('b').textContent!==d.label)b.querySelector('b').textContent=d.label
 });
 $('god').classList.toggle('dim',p.faith<60);
 const a=chosen[0],sk=a?.id+'-'+chosen.length;
 let hp=chosen.reduce((x,y)=>x+y.hp,0),max=chosen.reduce((x,y)=>x+y.max,0);
 if(lastSel!==sk){lastSel=sk;$('portrait').innerHTML=pic(faction,a?a.k:4);$('selectedName').innerText=!a?'未选中':chosen.length===1?names[a.f][a.k]:'部队 × '+chosen.length}
 Array.from($('squads').children).slice(0,4).forEach((b,i)=>{
  let g=groups[i+1]?.filter(a=>a.hp>0)||[],text=g.length?(i+1)+' · '+g.length:String(i+1);
  b.classList.toggle('active',!!g.length&&g.length===chosen.length&&g.every(x=>chosen.includes(x)));
  if(b.textContent!==text)b.textContent=text
 });
 if(replaying&&!scrubbing)$('scrollTime').value=game.frame;
 $('detail').innerText=!a?'点击部众或框选':chosen.length===1?(a.structure?showLife(a):a.k===0?(a.mine>=0?'采集'+(game.mines[a.mine].ore?'琥珀':'灵玉'):'点矿脉采集'):Math.ceil(a.hp)+' / '+a.max+(a.cool>0?' · '+Math.ceil(a.cool)+'s':'')):formations[formation]+' · 战技 '+chosen.filter(e=>isArmy(e)&&e.cool<=0).length;
 const hint=a?.structure&&chosen.length===1?(a.work?'建造中':[4,9,11,12].includes(a.k)?'点地设集结点':''):'';
 if($('structureNote').textContent!==hint)$('structureNote').textContent=hint;
 $('hp').style.width=(max?hp/max*100:0)+'%';
 $('toast').classList.toggle('show',performance.now()<toastEnd);
 if(performance.now()-begun>9000)$('hint').hidden=true
}
function showLife(a){return clamp(Math.ceil(a.hp-1e-7),0,a.max)+' / '+a.max}
$('trainQ').onclick=e=>{let t=e.target.closest('button');if(t)issue({kind:'cancel',id:+t.dataset.id,i:+t.dataset.index})};
function hit(b){
 let unit,score=1e6;
 for(const e of game.people){
  if(e.carrier||e.hp<=0||!game.sees(me,e))continue;
  let w=e.w,h=w*.82;
  const delta=dist(project(b),bodyPoint(e))/view.sx;
  if((delta<Math.max(w*.52,14/view.sx)||dist(e,b)<e.r*1.3)&&delta<score){score=delta;unit=e}
 }
 return unit
}
function inputPoint(b,right=false,add=false){
 $('hint').hidden=true;
 if(right&&ability){setMode('');return}
 if(ability==='build'||ability==='cast'){
  if(issue({kind:ability,pos:b,k:buildK})&&!add)setMode('');return
 }
 let e=hit(b),now=performance.now(),mineral=game.mines.find(m=>dist(m,{x:b.x,y:b.y+13})<51),bridge=game.fords.find(m=>dist(m,b)<66);
 if(ability==='skill'){
  let group=groupD(),actor=group.find(u=>u.follow>game.frame);
  if(issue({kind:'skill',ids:actor?[actor.id]:group.map(u=>u.id),pos:coords(b),target:e?.id,extra:add}))setMode('');
  return
 }
 if(!right&&e&&e.s===me&&!ability){
  if(lastPicked===e.id&&now-lastAt<360)pick(game.own(me,e.k));else pick([e],add);
  lastAt=now;lastPicked=e.id;return
 }
 let foe=ability==='move'||ability==='patrol'?null:e&&e.s!==me?e:game.blocks.find(a=>a.hp>0&&dist(a,b)<52);
 if(!chosen.length){
  if(foe){notify((foe.id<0?'封石':names[foe.f][foe.k])+' · 生命 '+Math.ceil(foe.hp));return}
  notify('请先选择部众，或点「全军」');return
 }
 if(chosen[0].structure){
  if([4,9,11,12].includes(chosen[0].k)){for(let a of chosen)if(issue({kind:'rally',pos:b,id:a.id}))notify('已设置集结点')}
  else notify(chosen[0].k===10?'从研习页选择升级':'防御台自动守卫');return
 }
 let dest=foe||(ability==='move'?null:mineral||bridge)||b;
 if(issue({kind:'order',ids:chosen.map(e=>e.id),pos:coords(dest),mode:ability||'march',form:formation,append:add||chain,enemy:foe?.id,mine:ability==='move'?undefined:mineral?.idx})){
  if(mineral&&chosen.some(a=>!a.k))notify('已改派采集者');
  game.ring(dest,foe?'#ff6944':'#fff5b6',foe?64:38);selectionFlash=performance.now()+1550
 }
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
 if(drag.pan)panAt(drag.cx,drag.cy,-dx/view.sx,-dy/view.sy)
});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId||dialog)return;
 let a=drag,p=worldPos(e.clientX,e.clientY);
 if(a.box){
   let arr=game.own(me).filter(u=>!u.structure&&!u.carrier&&insideBox(u,e.clientX,e.clientY));
   if(arr.some(u=>u.k>0))arr=arr.filter(u=>u.k>0);
   pick(arr,a.add)
 }else if(!a.pan)inputPoint(p,a.button===2,a.add);
 drag=null;pointer=a.mouse?p:null;
});
canvas.onpointercancel=()=>drag=pointer=null;
canvas.onpointerleave=()=>{if(!drag){pointer=hovered=null}};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!drag)zoomBy(e.deltaY>0?.84:1.19,worldPos(e.clientX,e.clientY))},{passive:false});
$('zplus').onclick=()=>zoomBy(1.25);$('zminus').onclick=()=>zoomBy(.8);$('zreset').onclick=()=>{view.z=view.z>.6?.48:1;center(view.x,view.y)};
function centerHome(){
 let b=game.sides[me].hq;
 view.z=1.26;center(b.x+(me?-1:1)*(innerWidth<560?50:196),b.y)
}
function campaign(x,y,b){
 if(chosen.length&&chosen[0].structure&&!b){inputPoint({x,y},true);return}
 if(!chosen.some(isArmy))all();
 if(!chosen.length)return;
 if(issue({kind:'order',ids:chosen.filter(isArmy).map(a=>a.id),mode:'march',pos:{x,y},form:formation,append:chain})){
  game.ring({x,y},'#ffda71',74);selectionFlash=performance.now()+2600;
  notify('已出发 · '+(b?.title||'地图标记'))
 }
}
function mapToggle(){
 hideRates();resetEdge();
 let board=$('bigmap');board.hidden=!board.hidden;
 if(!board.hidden){setMode('');$('hint').hidden=true;drawMap()}
}
function drawMap(){
 let a=$('overview'),m=a.getContext('2d');atlasDraw(m,game,a.width,a.height,false);
 m.fillStyle='#fff0b5';m.font='bold 20px serif';m.textAlign='center';
 m.shadowBlur=5;m.shadowColor='#001112';m.lineWidth=5;m.strokeStyle='#091919';
 const label=(txt,x,y)=>{m.strokeText(txt,x,y);m.fillText(txt,x,y)};
 for(let b of game.fords)label(b.title,b.x*.25,b.y*.25-35);
 m.font='bold 16px sans-serif';m.fillStyle='#efdeb3';
 game.camps.forEach((q,i)=>{let own=(i<5?0:1)===me;label(i%5?['','近矿','侧矿','丰矿','前矿'][i%5]:own?'我方本营':'敌方本营',q.x*.25,q.y*.25+(i%5?6:43))})
}
$('goMap').onclick=mapToggle;$('exitMap').onclick=mapToggle;
$('overview').oncontextmenu=e=>e.preventDefault();
$('overview').onpointerdown=e=>{
 let r=e.currentTarget.getBoundingClientRect(),p={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
 let b=game.fords.find(b=>sq(b,p)<164**2);if(b)p=b;
 if(e.button===2||$('sendMap').classList.contains('active'))campaign(p.x,p.y,b);
 view.z=1;center(p.x,p.y);mapToggle()
};
$('sendMap').onclick=()=>{let b=$('sendMap');b.classList.toggle('active');b.innerText=b.classList.contains('active')?'点击派兵':'点击定位'};
$('jumpHome').onclick=()=>{centerHome();homeBase()};
function supplyAction(){if(playing&&!dialog)issue({kind:'invoke'})}
$('power').onclick=supplyAction;
$('quick').onclick=supplyAction;
function miniMove(e){
 let r=mini.getBoundingClientRect();
 let p=xy(clamp((e.clientX-r.left)*W/r.width,0,W),clamp((e.clientY-r.top)*H/r.height,0,H)),b=game.fords.find(b=>sq(p,b)<133**2);
 if(e.button===2||ability==='march'){campaign(b?.x||p.x,b?.y||p.y,b);setMode('');return}
 center(p.x,p.y)
}
mini.onpointerdown=e=>{if(e.button!==2&&!ability)mini.setPointerCapture(e.pointerId);miniMove(e)};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))miniMove(e)};
mini.oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
 let k=e.key.toUpperCase();
 if(k==='ESCAPE'){if(!$('tree4').hidden){$('tree4').hidden=true;return}if(!speedMenu.hidden){hideRates();clockButton.focus();return}if(playing&&!dialog&&!$('bigmap').hidden){mapToggle();return}if(dialog)closeDialog();else if(playing){if(ability)setMode('');else pause()}return}
 if(!playing)return;
 if(k==='P'&&!e.repeat&&(!dialog||dialog==='pause')){if(dialog)hidePanel();else pause();return}
 if(dialog)return;
 if((e.code==='BracketLeft'||e.code==='BracketRight')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();if(e.repeat)return;

  let a=rateList(),j=a.indexOf(rate)+(e.code==='BracketLeft'?-1:1);
  chooseRate(a[clamp(j,0,a.length-1)]);return
 }
 if(!speedMenu.hidden&&k!=='TAB'&&k!=='ENTER'&&k!==' ')hideRates();
 if((k===' '||k==='ENTER')&&(e.target===clockButton||speedMenu.contains(e.target))&&e.target.matches(':focus-visible'))return;
 if(k.startsWith('ARROW')){e.preventDefault();keyMove.add(k);return}
 if(e.repeat)return;
 if(k===','||k==='.'||k==='/'){orbit=k==='/'?0:orbit+(k===','?-1:1)*Math.PI/8;return}
 if(/^Digit[0-9]$/.test(e.code)){
  k=e.code.slice(-1);e.preventDefault();
  if(e.altKey){if(e.shiftKey){let v=cameras[k];if(v){view.z=v.z;center(v.x,v.y)}}else{cameras[k]={x:view.x,y:view.y,z:view.z};notify('已存视角 '+k)}return}
  if(e.ctrlKey||e.metaKey||e.shiftKey){groups[k]=[...new Set([...(e.shiftKey&&groups[k]||[]),...chosen])].filter(a=>a.hp>0);notify('编队 '+k+' · '+groups[k].length+' 名')}
  else if(groups[k]){pick(groups[k].filter(x=>x.hp>0));if(prevGroup===k&&performance.now()-prevTime<420)$('selection').click();prevGroup=k;prevTime=performance.now()}return
 }
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='L')supplyAction();else if(k==='N')mapToggle();else if(tabKeys.includes(k)){setMode('');buildDock(tabKeys.indexOf(k));refresh()}
 else if(milKeys.includes(k))milOrder(milKeys.indexOf(k));
 else if(cmdKeys.includes(k)&&page!==3)action(cmdKeys.indexOf(k));
 else if(k==='TAB'){e.preventDefault();let types=[...new Set(subPool.filter(e=>e.hp>0).map(e=>e.k))];if(types.length){subIndex=(subIndex+1)%(types.length+1);pick(!subIndex?subPool:subPool.filter(a=>a.k===types[subIndex-1]),false,true)}}
 else if(k==='I'){let a=game.own(me,0).find(e=>e.mine<0&&!e.goal);if(a){pick([a]);center(a.x,a.y)}else notify('没有闲置的采集者')}
 else if(k==='Z')all();else if(k==='F')magic();else if(k===' '){e.preventDefault();homeBase()}else if(k==='+'||k==='=')zoomBy(1.2);else if(k==='-')zoomBy(1/1.2)
});
window.addEventListener('blur',()=>keyMove.clear());
window.addEventListener('keyup',e=>keyMove.delete(e.key.toUpperCase()));
document.addEventListener('visibilitychange',()=>{if(!localGame&&document.hidden&&playing&&!dialog)pause()});
window.addEventListener('resize',()=>{if(playing){pointer=drag=null;viewport();render()}});
new ResizeObserver(()=>{if(playing)viewport()}).observe(canvas);
function animate(now){
 let dt=Math.min(.24,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 if(dialog==='book')exhibit(now);
 if(!dialog&&playing&&!scrubbing){
  scrollEdges(now,dt);
  if(keyMove.size)panAt(view.x,view.y,dt*1030*(keyMove.has('ARROWRIGHT')-keyMove.has('ARROWLEFT')),dt*1030*(keyMove.has('ARROWDOWN')-keyMove.has('ARROWUP')));
  lag+=dt*rate;
  if(localGame)lag=0;while(lag>=DT&&game.over<0){lag-=DT;advance()}
  if(replaying&&followBattle&&game.frame>=eyeFrame){
   const focus=game.people.filter(e=>e.hp>0&&(wide||game.sees(me,e))&&(e.hit>0||e.swing>0)&&!e.structure);
   if(focus.length){
    const by=focus.map(e=>[e,focus.filter(a=>sq(e,a)<240**2).length]).sort((a,b)=>b[1]-a[1])[0][0];
    if(!onView(by.x,by.y,-110)||game.frame>eyeFrame+330)center(by.x,by.y);
    eyeFrame=game.frame+86
   }else eyeFrame=game.frame+12
  }
  if(now>uiTime){refresh();uiTime=now+105}
  battlefieldSound();render();if(game.over>=0)ending()
 }else if(!playing&&!dialog&&now>frameTime){ambience(now);frameTime=now+32}
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate);
$('chain').onclick=()=>{chain=!chain;$('chain').classList.toggle('active',chain);notify(chain?'追加路径 · 最多十段':'已关闭连续指令')};
Array.from($('squads').children).slice(0,4).forEach((b,i)=>{
 let timeout,held=false,k=i+1;
 function save(){groups[k]=chosen.slice();notify(chosen.length?'编队 '+k+' · '+chosen.length+' 名':'已清空编队 '+k);refresh()}
 b.onpointerdown=()=>{held=false;timeout=setTimeout(()=>{held=true;save()},460)};
 b.onpointercancel=b.onpointerup=b.onpointerleave=()=>clearTimeout(timeout);
 b.oncontextmenu=e=>e.preventDefault();
 b.onclick=()=>{if(held)return;let g=(groups[k]||[]).filter(e=>e.hp>0);if(!g.length){if(chosen.length)save();else notify('先点选要编队的单位');return}
  pick(g);if(prevGroup===k&&performance.now()-prevTime<410)$('selection').click();prevGroup=k;prevTime=performance.now()}
});
function rewind(target){
 if(!replaying||!lastGame||dialog)return;
 target=Math.floor(clamp(target,0,lastGame.frames));
 let [f,l,seed,m,b,mode,open]=lastGame.opt;
 let notifyReplay=game.notify;
 if(target<game.frame){game=new War(f,l,()=>{},seed,m,b,mode,!!open);seek=0}
 game.notify=()=>{};while(game.frame<target&&game.over<0)advance();
 game.notify=notifyReplay;eyeFrame=game.frame;lastFrame=performance.now();lag=0;chosen=[];hovered=null;groups={};subPool=[];lastQueue='?';toastEnd=0;refresh();render()
}
$('eyes').onclick=()=>{wide=!wide;$('eyes').innerText=wide?'双方视野':'我方视野'};
$('rew').onclick=()=>rewind(game.frame-300);
$('scrollTime').oninput=()=>scrubbing=true;
$('scrollTime').onchange=()=>{scrubbing=false;rewind(+$('scrollTime').value)};
$('scrollTime').onblur=$('scrollTime').onpointercancel=()=>scrubbing=false;

function stopFollow(){followBattle=false;$('autoEye').innerText='手动镜头'}
$('autoEye').onclick=()=>{if(followBattle)stopFollow();else{followBattle=true;eyeFrame=0;$('autoEye').innerText='自动跟随'}};
for(let b of [canvas,mini,$('jumpHome'),$('overview'),$('base')])b.addEventListener('pointerdown',()=>{if(replaying)stopFollow()});

// Tactical inspector stays non-modal, including in two-player matches.
function groupD(){return chosen.filter(e=>!e.structure&&!e.carrier&&e.k===chosen[0]?.k)}
function doSkill(){
 const a=groupD().find(e=>e.follow>game.frame)||groupD().find(e=>!e.cool&&!e.wind);
 if(!a)return notify('请选中可用战技的部众');
 const d=arts[codeOf(a)];
 if(ability==='skill'){setMode('');return}
 if(a.follow>game.frame?![7,16,18,121,208,217].includes(codeOf(a)):d.target==='自'){
 issue({kind:'skill',ids:[a.id],pos:coords(a),extra:!!$('overload4')?.checked});return
 }
 setMode('skill');$('targetMsg').innerText=d.name+' · '+(a.follow>game.frame?'二段':d.target+' '+d.range)+'　× 取消'
}
function hud4(){
 let a=groupD().find(e=>e.follow>game.frame)||groupD().find(e=>!e.cool)||chosen[0],d=a&&arts[codeOf(a)];
 $('d4').hidden=!d||replaying;
 if(d){$('d4').textContent='D · '+d.name+(a.follow>game.frame?' Ⅱ '+Math.ceil((a.follow-game.frame)/20):a.cool>0?' '+Math.ceil(a.cool):'');$('d4').title=d.target+' '+d.range+' · '+d.text}
}
$('d4').onclick=doSkill;
$('turn4').onclick=()=>{orbit+=Math.PI/4;render()};
$('quality4').onclick=()=>{low=!low;$('quality4').innerText=low?'低':'高';render()};
$('legacy4').onclick=()=>inspect4('tree');
$('coach4').onclick=()=>inspect4('guide');
function inspect4(tab,force=false){
 const box=$('tree4'),p=game.sides[me],a=chosen[0],d=a&&arts[codeOf(a)];
 if(!force&&!box.hidden&&box.dataset.tab===tab){box.hidden=true;return}
 box.hidden=false;box.dataset.tab=tab;
 let html='<button style="float:right" id="close4">关闭 ×</button>';
 if(tab==='tree'){
 html+='<strong>传承　·　'+(p.tree.map(id=>branches[id][0]).join(' / ')||'未选主修')+'</strong><p>先在研究所选一门主修。族建解锁主修进阶，矿坊解锁一门辅修。点队列可撤销。</p>';
 for(let id of Object.keys(branches).filter(k=>k[0]==='WGJ'[p.f])){
 let [n,desc]=branches[id],q=study(game,me,id,true);
 html+='<button class="branch4" data-off="'+!!q.err+'" data-lvl="'+id.length+'" data-study="'+id+'"><b>'+id+'　'+n+'</b>　'+(q.err||q.j+' 玉　'+q.a+' 珀　'+q.sec+' 秒')+'<small>'+desc+'</small></button>'
 }
 if(p.tree.includes('J3B'))html+='<label><input id="overload4" type="checkbox"> 月缺二段延后 1 秒 · 消耗 10 辉</label><br>';
 if(p.tree.includes('J3'))html+='<button id="reserve4">切换保留日辉 · '+(p.reserve||0)+'</button>';
 if(p.tree.includes('G2B'))html+='<button id="move4">迁移所选建筑一批潮卵</button>';
 }else{
 html+='<strong>'+teams[p.f]+'　·　行军要诀</strong><p>左键选择，右键行军。Tab 切换子组，D 瞄准，S 可中断前摇。逗号和句号转镜，斜杠回正。B 营建，V 研习，F 神通。</p>';
 if(d)html+='<b>'+names[a.f][a.k]+'　'+d.name+'</b>　'+d.target+' '+d.range+'　起手 '+d.wind/20+' 秒　冷却 '+d.cd+' 秒<p>'+d.text+'</p><p>应对　'+d.counter+'</p>';
 if(a?.structure)html+='<b>'+names[a.f][a.k]+' · 队列 '+a.q.length+'</b><p>'+[a.powered?'地脉连通':'离网或施工中','潮卵 '+Math.floor(p.stock)+' / '+p.stockMax+' · 工人 '+game.own(me,0).length,'可燃日 '+Math.floor(p.stock/4.5)+' 秒 · 远端集结 '+(p.tree.includes('J1')?385:340)][p.f]+'</p>';
 html+='<b>五条起手　·　点选查看顺序</b>';
 for(let i=p.f*5;i<p.f*5+5;i++){
 let [n,seq]=openings[i];
 html+='<details><summary>BO'+String(i+1).padStart(2,'0')+'　'+n+'</summary><p>'+seq.split(' ').map(w=>({P:'两名地面部众探近矿',R:'兵营集结至日晷前',L:'燃日'})[w]||(w[0]==='t'?techName(p.f,+w.slice(1)):names[p.f][+w.slice(1)])).join(' → ')+'</p></details>'
 }
 if(!localGame&&!replaying){
 html+='<hr><button id="lab4">'+(game.lab?'重置技能与资源':'转入训练 · 停用电脑与录像')+'</button>';
 html+='<p>另开训练局会结束当前对战</p><button data-lesson="0">不周采玉</button><button data-lesson="1">昆仑辨迹</button><button data-lesson="2">暮鼓争夺</button>';
 if(game.lab)html+='<p>在镜头中心附近生成部众</p><select id="spawn4">'+recruits.map(k=>'<option value="'+k+'">'+names[p.f][k]+' / '+names[game.sides[1].f][k]+'</option>').join('')+'</select><button id="ally4">我方</button><button id="foe4">敌方</button>'
 }
 }
 box.innerHTML=html;$('close4').onclick=()=>box.hidden=true;
 box.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{if(game.lab||confirm('结束本局并进入训练？'))lesson(+b.dataset.lesson)});
 box.querySelectorAll('[data-study]').forEach(b=>b.onclick=()=>{issue({kind:'legacy',id:b.dataset.study});inspect4(tab,true)});
 if($('reserve4'))$('reserve4').onclick=()=>{issue({kind:'reserve'});inspect4(tab,true)};
 if($('move4'))$('move4').onclick=()=>issue({kind:'transfer',id:a?.id});
 if($('lab4'))$('lab4').onclick=()=>{game.lab=game.clear=true;p.amber=p.jade=9999;p.faith=100;for(let u of game.own(me)){u.cool=u.follow=0;u.wind=null}inspect4(tab,true)};
 if($('spawn4'))['ally4','foe4'].forEach((id,s)=>$(id).onclick=()=>{let v=centers[game.snap(xy(view.x+(s?55:-55),view.y))],u=game.add(s,+$('spawn4').value,v.x,v.y);if(!s)pick([u])})
}
