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
function clock(t){
 const seconds=Math.floor(matchSeconds(t)),m=Math.floor(seconds/60);
 return (m>=60?[Math.floor(m/60),m%60,seconds%60]:[m,seconds%60]).map(n=>String(n).padStart(2,'0')).join(':')
}
let pitch=[196,246.94,293.66,329.63,392,493.88,587.33,659.25,784];
function tone(n,d=.45,vol=.04,type='sine',wait=0){
 if(!sound||!audioCtx)return;
 let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),tm=audioCtx.currentTime+wait;
 osc.type=type;osc.frequency.value=n;gain.gain.setValueAtTime(.0001,tm);gain.gain.exponentialRampToValueAtTime(vol,tm+.018);gain.gain.exponentialRampToValueAtTime(.0001,tm+d);
 osc.connect(gain);gain.connect(audioCtx.destination);osc.start(tm);osc.stop(tm+d+.03)
}
function chime(a=[0,3,5]){a.forEach((x,i)=>{tone(pitch[x],1.45,.047,'sine',i*.095);tone(pitch[x]*2.001,.46,.01,'triangle',i*.095)})}
function toggleAudio(){
 if(!audioCtx){let Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){notify('当前设备不支持音频');return}audioCtx=new Audio()}
 sound=!sound;if(sound){audioCtx.resume();Soundscape.init(audioCtx);chime();Soundscape.musicTick()}else audioCtx.suspend();audioBtns();
 try{localStorage.setItem('tq51-audio',sound?'on':'off')}catch{}
}
function audioBtns(){document.querySelectorAll('.audio').forEach(a=>{a.innerHTML=svg(sound?'audio':'silent');a.title=sound?'关闭声音':'打开声音';a.onclick=toggleAudio;a.setAttribute('aria-pressed',sound)})}
audioBtns();
document.addEventListener('click',e=>{
 if(e.target.closest('.audio')||!e.isTrusted)return;
 let on=true;try{on=localStorage.getItem('tq51-audio')!=='off'}catch{}
 if(on&&!audioCtx)toggleAudio()
},{once:true,capture:true});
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
 Rules51.refresh();
 TQE5.stop();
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
 return '<div class="cards terrain" role="group" aria-label="战场">'+list(maps,(n,i)=>'<button data-pick="1" data-v="'+i+'"><canvas width="496" height="248" aria-hidden="true"></canvas><b>'+n+'</b></button>')+'</div><p class="tipline" id="terrainText"></p>'
}
function previewFields(){
 document.querySelectorAll('.terrain canvas').forEach((b,i)=>{
  const source=regionArt[i],ctx=b.getContext('2d');
  const draw=()=>ctx.drawImage(source,0,0,b.width,b.height);
  if(ready(source))draw();
  else{
   atlasDraw(ctx,new War(0,1,()=>{},145,i,1),b.width,b.height,true);
   source.addEventListener('load',draw,{once:true})
  }
 })
}
function describeChoices(f,m){
 $('trait').textContent=lineages[f]+'　神通 · '+gods[f];$('terrainText').textContent=mapInfo[m]
}
function setup(){
 if(!localGame){
  TQBalance.apply(Rules51.live);
  faction=val51('g.clan');opponent=(faction+1)%3;
  mapID=val51('g.map');difficulty=val51('g.difficulty');modeID=val51('g.mode');fogID=val51('g.fog')
 }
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
 museum.f=f;museum.k=1;museum.active=true;
 showDialog('book','山海图录','<div class="tabs" id="bTeams">'+list(teams,(n,i)=>'<button class="tab '+(f===i?'on':'')+'">'+n+'</button>')+'</div><div class="museum"><div class="dais"><canvas id="model" width="560" height="530" aria-label="可旋转三维模型"></canvas><div class="poses"><button>静立</button><button class="on">行进</button><button>施术</button><button id="spin">旋转</button></div></div><div id="spec"></div></div><div class="indexGrid">'+list([...recruits,4,...builds],k=>'<button data-kind="'+k+'">'+pic(f,k)+'<small>'+names[f][k]+'</small></button>')+'</div><div class="data">'+lineages[f]+'<br>'+gods[f]+'　'+spellInfo[f]+'<br>'+list(research,(_,i)=>techName(f,i)+'　'+techDetail(f,i)+'<br>')+'两条宗法只能选择一条。攻防各可升三级。</div><button class="quiet" id="bookBack">返回</button>');
 document.querySelectorAll('#bTeams .tab').forEach((b,i)=>b.onclick=()=>book(i));
 function show(k){
  museum.zoom=1;museum.k=k;museum.rot=k===6?.59:k===18?.66:1.14;let [hp,v,d,r,cd,cost,sec,pop,,,a,arm,sight]=kinds[f][k];
  if(f===1&&builds.includes(k))cost=Math.ceil(cost*.53);
  if(f===1&&!k){cost=29;sec=2.8}
  let needs=k===12?names[f][10]:k>=18?[9,10,12].map(i=>names[f][i]).join(' · ')+(k===21?' · 破阵':''):k===8?names[f][9]+' · '+names[f][10]+' · 破阵':[7,3,16,17].includes(k)?names[f][9]+' · '+names[f][10]:k>=13?names[f][9]:'';
  let attrs=[['生命',hp],['护甲',arm],['攻击',d||'—'],['间隔',d?matchSeconds(cd)+'s':'—'],['速度',v/PACE],['射程',r],['视野',sight],['人口',pop||'—']];
  $('spec').innerHTML='<strong style="color:'+paint[f]+'">'+names[f][k]+'</strong>　'+jobs[k]+'<p>'+blurbs[f][k]+'</p><div class="nums">'+list(attrs,([key,n])=>'<span>'+key+'<b>'+n+'</b></span>')+'</div><p>'+(cost?cost+' 玉 · '+a+' 珀 · '+matchSeconds(sec)+' 秒':'开局建筑')+(f===1?(builds.includes(k)?' · 化工人 × 1':k!==4?' · 卵 '+(pop>=4?2:1):''):'')+'</p><small>'+(needs?'前置　'+needs+'<br>':'')+(arts[f*100+k]?'战技　'+arts[f*100+k]?.name+'　｜　'+(ground({k})?'地面':'飞行')+(canAir(k)?' · 对空':''):'')+'</small>';
  let technique=arts[f*100+k];if(technique)$('spec').innerHTML+='<p class="guide41">'+Script41.detail(k,(f+1)%3)+'</p>'+'<p><strong class="codexSkill">'+technique.name+'</strong>　'+technique.target+' '+technique.range+' · 冷却 '+matchSeconds(technique.cd)+' 秒<br>'+technique.text+(technique.combo?'<br>配合　'+technique.combo:'')+'</p>';
  document.querySelectorAll('[data-kind]').forEach(b=>{b.classList.toggle('on',+b.dataset.kind===k);b.onclick=()=>{show(+b.dataset.kind);tone(330,.13)}})
 }
 const q=$('model');let dragX;
 q.title='拖动旋转 · 滚轮放大细节 · 双击复原';
 q.addEventListener('wheel',e=>{e.preventDefault();museum.zoom=clamp((museum.zoom||1)*(e.deltaY<0?1.13:.885),.85,1.9)},{passive:false});
 q.ondblclick=()=>{museum.zoom=1;museum.rot=.96};
 q.onpointerdown=e=>{q.setPointerCapture(e.pointerId);dragX=e.clientX;museum.spin=false};
 q.onpointermove=e=>{if(dragX!=null){museum.rot+=(e.clientX-dragX)*.021;dragX=e.clientX}};
 q.onpointercancel=q.onpointerup=()=>dragX=null;
 document.querySelectorAll('.poses button').forEach((b,i)=>b.onclick=()=>{
  if(i===3)museum.spin=!museum.spin;else museum.pose=i;
  document.querySelectorAll('.poses button').forEach((n,j)=>n.classList.toggle('on',museum.pose===j))
 });
 $('bookBack').onclick=closeDialog;show(f===1?6:f===2?13:1)
}
function exhibit(now){
 let u=museum;if(now-u.prev<30)return;
 let delta=Math.min(.12,(now-u.prev)/1000);u.prev=now;u.time+=delta;if(u.spin)u.rot+=delta*.54;
 const canvas=$('model');if(!canvas)return;
 const panel=canvas.getContext('2d');panel.clearRect(0,0,560,530);
 const e={k:u.k,f:u.f,dir:u.rot,walking:u.pose===1,swing:u.pose===2?Math.max(0,.24-(u.time%.93)*.46):0};
 if(archiveModel(panel,e,u))return;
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
 ['对局速度','新对局默认 1×。点右上角倍率，或用 [ 和 ] 逐档调慢、调快。共六档，1× 时每秒走一秒，战斗节奏相当于旧版 0.25×，回放另有 4×。局域网由左岸房主统一调速。计时、生产与技能按游戏时间计算。'],
 ['近景镜头','选中一名部众并按 F2，或点右下角相机，切换近景。逗号和句号转动视角，再按 F2 恢复。'],
 ['移动镜头','鼠标靠近战场四边会自动卷屏，停在角落可斜向移动。移回场内即可停止。也可用方向键、滚轮、小地图或拖动。镜头速度不受对局倍率影响。'],
 ['十倍疆域','战场 4320 × 2700。右下小地图点按移动视角，右键派兵。按 N 或点「图」打开全图，在定位与派兵之间切换。左上数字键下方的据点按钮可以一键进军。按空格或点「营」回到本营。'],
 ['开局','已选全军，点中间的据点按钮出发。C 常备，B 营建，V 研习，X 军令，K 精锐。按 B、W 在本营附近放兵营，B、E 造研究所，B、T 建阵营专属建筑。兵营和研究所可解锁第一批空军，破阵再解锁攻坚和神将。'],
 ['扩矿','每侧主矿、近矿、侧矿、丰矿、前矿共五个矿区。派部众过去，按 B、R 在矿区圆环中建矿坊，最多两名采玉工人会自动转场。分别用 5 人采玉、2 人采珀，超过后会拥挤。防御台加 12 人口，矿坊加 8，上限 110。'],
 ['娲皇氏 · 地脉','从本营经防御台、矿坊和息壤坛接力。通常连接半径 490，息壤坛为 645。每个连通节点每秒增产 0.06 玉。联网建筑生产效率 113%，离网降至 70%。建起息壤坛后按 L 用 45 息壤修复相连建筑并加速 32 秒。'],
 ['共工氏 · 潮卵','每造一栋建筑，最近的一名拾玉人会化为建筑，造价随之降低。记得及时补工。工人与战斗部众共用潮卵，每栋可同时孵化四批，神将耗卵两枚。潮卵池增加上限和恢复。按 L 花 24 珀催生至多三卵。'],
 ['帝俊氏 · 日辉','蓄日每次采珀额外获得 2 珀。日辉达到 20 时可按 L 燃日，生产与研究效率 ×1.87，采集交付降至约八成。再按 L 切回蓄日。战斗单位的集结点距日晷不超过 340 时直接从日晷出兵。'],
 ['视野与夺点','只有地面战斗单位能占点，持续 16 秒可夺中立点。全占 160 秒或摧毁敌营获胜。选仅破城则只认后者。高地增加视野与远程射程，林地可隐蔽，攻击后暴露。右键攻击封石打通近路。'+mapInfo.map((desc,i)=>maps[i]+'　'+desc).join('<br>')],
 ['配兵','每族 1 名采集者和 8 个战斗兵种。前卫挡游骑，游骑切射手，射手消耗前卫。中期加突袭、军阵与飞翼，后期用攻城逼走密阵，天将截空。F4 打开军阵看对手与兵种建议。'],
 ['交战','Z 全军，A 进攻，右键点地脱战，H 驻守，S 停止，J 巡逻，G 换阵，D 战技。右键点战技单选该兵种，按反引号键归队。落石在 3.2 秒后命中，散开或及时撤步可以躲过。'],
 ['时机','前卫面朝来敌后按 H，0.8 秒后架盾。射手攻击后看脚下青线，趁 1.4 秒窗口右键撤步。突袭兵从目标身后进攻，比正面多造成 35% 基础伤害。'],
 ['控制','左键点选或框选，点空地取消选择。右键点地强行移动，途中不接敌。右键敌人集火，A 后左键攻击移动，滚轮缩放，方向键平移。Ctrl 加数字编队，Shift 加数字扩编，双按定位，Shift 追加指令。Tab 切子组，I 闲工，P 暂停。Alt 加数字存镜头，再按 Alt、Shift 加数字调取。'],
 ['手机','建议横屏。点选，双击选同类。点空地清空选择，先点军令里的移动或进攻，再点目的地。拖动平移，长按后拖动框选。数字按钮空位建队，长按改编。「连令」可追加路径。按住生产图标看详情。点队列头像退费。图录里拖动可旋转模型。']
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
 $('yes').onclick=()=>restart?(game.drill?Script41.launch(game.drill.index):startGame(null,!!game.crossing,!!game.crossing?.pass,game.crossing?.arena?game.crossing.options:null)):home();$('no').onclick=pause
}
$('pauseGame').onclick=()=>pause();
function ending(){
 if(game.drill){Script41.finish();return}
 let p=game.sides[me],win=game.over===me,winner=game.sides[game.over];
 if(!game.lab&&!localGame&&!replaying&&!Rules51.preview){recording.frames=game.frame;lastGame=recording;$('watch').innerText='▷　上局回放';try{localStorage.setItem('tq51-film',JSON.stringify(lastGame))}catch{}}
 let rows=[['采玉','harvest'],['采珀','gems'],['出战','trained'],['击破','kills'],['损失','lost'],['神通','skillUsed'],['研究',p=>p.tech.reduce((a,b)=>a+b,0)],['有效指令 / 分',p=>Math.round(p.actions*60/Math.max(1,matchSeconds(game.time)))]];
 const chart=game.stats.length?'<div class="history"><b>在场兵力　每 40 秒</b><svg viewBox="0 0 520 86">'+list(game.sides,(p,i)=>'<polyline fill="none" stroke="'+teamColor(i)+'" stroke-width="2.8" points="'+list(game.stats,(r,j)=>j*515/Math.max(1,game.stats.length-1)+','+(80-r[i][2]*73/Math.max(...game.stats.flat().map(d=>d[2]),5))+' ')+'"/>')+'</svg></div>':'';
 showDialog('over',(replaying?'回放 · ':'')+(win?'胜　利':'落　败'),' <p class="lore">'+clock(game.time)+'　'+teams[winner.f]+(game.crossing?game.crossing.winner+'。':game.surrender?'获胜，对手认负。':game.seal?'守住三处据点。':'攻破了敌营。')+'<br>'+['天裂弥合，河谷里又升起了炊烟。','天河长流。人间的屋顶沉入了水底。','十日归轨。洪水退尽，泥里留下了鱼的轮廓。'][winner.f]+'</p>'+Script41.after(p)+'<div class="after"><div><div class="score"><b>战绩</b>'+list([me,1-me],s=>'<b style="color:'+teamColor(s)+'">'+(s===me?'我':'敌')+' · '+teams[game.sides[s].f]+'</b>')+list(rows,([n,k])=>'<span>'+n+'</span>'+list([me,1-me],s=>'<span>'+(typeof k==='string'?game.sides[s][k]:n==='有效指令 / 分'&&!localGame&&s!==me?'—':k(game.sides[s]))+'</span>'))+'</div></div><div>'+chart+'<div class="eventlist">'+list(game.events.slice(-30).reverse(),e=>clock(e[0])+'　'+e[1]+'<br>')+'</div></div></div><button id="rematch" class="red">再战一局</button><div class="tabs"><button class="tab" id="replay">回放本局</button><button class="tab" id="change">更换阵营</button><button class="tab" id="quit">返回主页</button></div>');
 $('rematch').onclick=()=>startGame(null,!!game.crossing,!!game.crossing?.pass,game.crossing?.arena?game.crossing.options:null);$('replay').onclick=()=>startGame(lastGame);$('replay').hidden=localGame||game.lab;
 $('change').onclick=()=>{home();setup()};$('quit').onclick=home;chime(win?[0,2,4,6,8]:[4,3,1,0])
}
let cameras={},subPool=[],subIndex=0;
$('trial').onclick=()=>startGame(null,true);
$('pass5').onclick=()=>startGame(null,true,true);
function startGame(tape=null,trial=!!tape?.trial,pass=!!tape?.pass,arena=tape?.arena||null){
 TQE5.stop();
 Rules51.start(tape,localGame);
 if(trial&&!tape&&!arena){faction=0;mapID=pass?1:0;opponent=1;difficulty=1;modeID=1;fogID=1}
 Meter.reset();
 resetLens();
 skillKind=-1;skillStage=0;planCursor=planAck=0;planChoice=-1;comboSetting=pathNotice=false;planStamp=treeStamp=skillStamp='';
 $('tree4').hidden=true;hidePanel();$('home').hidden=$('scene').hidden=true;$('play').hidden=false;
 replaying=!!tape;seek=0;
 let opt=tape?.opt||[faction,difficulty,Math.floor(Math.random()*1e8),mapID,opponent,modeID,fogID];
 if(pass&&!tape)opt[2]=3232;
 [faction,difficulty,,mapID,opponent,modeID,fogID]=opt;
 recording={balance:TQBalance.current,opt,log:[],version:51,trial,pass,arena};orbit=0;
 game=new War(localGame&&me===1?opponent:faction,difficulty,(msg,k,s)=>{if(s===me||s===-1)notify(msg,k)},opt[2],mapID,localGame&&me===1?faction:opponent,modeID,!!fogID);
 if(arena)Trial51.seed(game,arena);else if(pass){Pass5.seed(game,1000,true);if(!tape)TQE5.start(opt)}else if(trial)Crossing.seed(game);
 playing=true;lag=0;Motion.step(0);lastQueue=lastSel='*';groups={};cameras={};subPool=[];formation=0;resetEdge();hideRates();keyMove.clear();lastPicked=lastAt=0;hovered=null;
 chain=false;wide=replaying;followBattle=replaying;eyeFrame=0;scrubbing=false;$('chain').classList.remove('active');$('eyes').innerText=wide?'双方视野':'我方视野';$('autoEye').innerText='自动跟随';
 $('squads').hidden=replaying;$('film').hidden=!replaying||!tape.frames;
 if(replaying){lastGame=tape;$('scrollTime').max=tape.frames;$('scrollTime').value=0;$('endTime').innerText=clock(tape.frames*DT)}
 displayRate(localGame?DEFAULT_RATE:GAME_RATES[val51('g.speed')]);$('crest').src=art[icon(faction,4)].src;$('tribe').innerText=teams[faction];$('play').style.setProperty('--team',paint[faction]);
 $('god').querySelector('span').innerText=gods[faction];$('god').title=spellInfo[faction]+'  消耗 '+val51('g.magic')+' 神力';
 $('sendMap').classList.remove('active');$('sendMap').innerText='点击定位';$('bigmap').hidden=true;$('mapName').innerText=maps[mapID]+'　·　4320 × 2700';
 $('quick').innerText=['回春','催生','燃日'][faction];
 $('rapid').innerHTML=list(game.fords,b=>'<button>'+b.title+' ↗</button>');
 Array.from($('rapid').children).forEach((b,i)=>b.onclick=()=>{let d=game.fords[i];if(!replaying){setMode('');campaign(d.x,d.y,d)}else stopFollow();center(d.x,d.y)});
 centerHome();if(trial){view.z=pass?.70:1.19;center(2160,1350)}drag=pointer=null;chosen=[];
 buildDock(0);pick(trial?game.army(me).slice(0,10):game.army(me));$('hint').hidden=false;
 $('hint').innerText=replaying?(tape===sampleTape?'示范局 · 点据点名称观察前线':'上局回放 · 可调速与观察'):'右键移动 · A 进攻 · 左上「'+game.fords[1].title+'」进军　·　右上定策　·　左下战技';
 if(arena){
  groups={1:game.army(me)};$('hint').innerText='工坊沙盒 · 1 选全队　右键移动　A 进攻　D 战技'
 }else if(pass){
  groups=Pass5.groups(game);$('hint').innerText='天门 · 守住 45 秒　 1 前卫　2 灵巫　3 北翼　4 南翼　F3 性能'
 }else if(trial){
  const army=game.army(me);
  groups={1:army.slice(0,40),2:army.slice(40,70),3:army.slice(70,90),4:army.slice(90)};
  $('hint').innerText='1 前卫 · H 驻守　2 中军　3 重阵 · D 移庭护前排　4 应龙'
 }
 begun=performance.now();toastEnd=0;refresh();render();chime([0,2,3,4])
}
try{
 const t=JSON.parse(localStorage.getItem('tq51-film'));
 if(t&&Array.isArray(t.log)&&t.opt?.length===7&&Number.isInteger(t.frames)&&t.frames>0&&t.opt.every(x=>Number.isInteger(x)&&x>=0)&&t.opt[3]<maps.length&&[0,1,4].every(i=>t.opt[i]<3)){lastGame=t;$('watch').innerText='▷　上局回放'}
}catch{}
$('watch').onclick=()=>startGame(lastGame);
function issue(o){
 if((game?.crossing||game?.drill)&&['train','tech','build','legacy','path'].includes(o.kind)){notify('中渡之战使用预编部队');return false}
 if(replaying){notify('回放中，只能观察');return false}
 if(localGame){send(o.kind,o);Soundscape.order(o);return true}
 if(TQE5.enqueue(o)){Soundscape.order(o);tone(330,.16,.018);return true}
 let msg=game.execute(me,o);
 if(msg){notify(msg,'warn');return false}
 if(!game.crossing?.pass&&o.kind==='order'&&o.ids?.length>=6)planFormation(o.ids);
 Soundscape.order(o);planAccepted(o);recording.log.push([game.orderFrame,o]);tone(330,.16,.018);refresh();return true
}
function replayThrough(phase){
 while(seek<lastGame.log.length&&lastGame.log[seek][0]<=phase){
  const row=lastGame.log[seek++];game.execute(row[2]??me,row[1])
 }
}
function skillHalfStep(){
 if(replaying)replayThrough(game.frame);
 game.skillMidpoint()
}
function advance(){
 if(replaying){
  skillHalfStep();
  if(game.splitSkills)replayThrough(game.frame+.5)
 }
 if(replaying&&lastGame.lan&&game.frame>=lastGame.frames){game.over=lastGame.winner;game.surrender=lastGame.surrender;return}
 game.tick(game.crossing||game.lab||replaying&&lastGame.lan?0:2);if(game.crossing?.arena)Trial51.step(game,true);else if(game.crossing)Crossing.step(game);if(game.drill)School41.step(game)
}
const deck=[[0,1,2,6,13],builds,[],[],[3,7,8,18]];
const pageNames=['常备','营建','研习','军令','精锐','族术'],tabKeys=['C','B','V','X','K'];
Array.from($('pages').children).forEach((b,i)=>{if(i===5)return;b.title=pageNames[i]+' · '+tabKeys[i];b.onclick=()=>{setMode('');buildDock(i);refresh()}});
function dataFor(i){
 let p=game.sides[me],f=faction;
 if(page<=1||page===4){
  let k=deck[page][i],d=game.plan(me,k),u=kinds[f][k],err=game.need(me,k);
  return {...d,label:names[f][k],art:pic(f,k),err,desc:(page===1?'':Script41.detail(k,game.sides[1-me].f)+'\n')+blurbs[f][k]+' · '+matchSeconds(d.sec)+' 秒'+(page===1?'':' · '+d.pop+' 人口 · '+arts[f*100+k]?.name)+(f===1?(page===1?' · 消耗 1 工人':' · 消耗 '+d.eggs+' 卵'):'')+'\n生命 '+u[0]+'　护甲 '+u[11]+(u[2]?'　攻击 '+u[2]+'　射程 '+u[3]:'')}
 }
 if(page===2){
  if(i===7)return {j:0,a:0,label:'传承',art:sealIcon(20),extra:p.tree.length+' 项',desc:'选择一门主修，搭配辅修与进阶。打开本族传承图。'};
  let lv=p.tech[i],cap=i<2?3:1,err=game.checkTech(me,i),d=game.cost(me,i);
  return {...d,err,label:techName(f,i)+(cap===3?' '+lv:''),art:svg(['banner','h','jade','focus','mount','sun','mana'][i]),desc:techDetail(f,i)+' · '+(lv===cap?'已完成':matchSeconds(d.sec)+' 秒')+(i>=5?'\n宗法只能选择一条':''),extra:lv===cap?'已完成':err==='正在研究'?'研究中':err.startsWith('两条')?'互斥':''}
 }
 return {j:0,a:0,art:svg(['focus','banner','h','close','tide','sun','mount'][i]),label:military[i],extra:i===6?formations[formation]:['接敌','直达','原地','取消','往返','发动'][i],desc:['沿途接敌，点敌人集火','移动途中不攻击','原地攻击。前卫 0.8 秒后正面架盾，反击游骑与突袭兵。','取消路径，恢复自主接敌','当前位置与目标之间巡逻','每种兵种各有一项主动战技，混编可点左下对应图标施展，长按或悬停查看配合','在方阵、散开、密阵间切换，下一道命令生效'][i]}
}
function buildDock(idx){
 $('play').classList.toggle('crossing',!!game?.crossing);
 if(game?.crossing||game?.drill)idx=3;
 page=idx;$('tip').hidden=true;Array.from($('pages').children).forEach((b,i)=>b.classList.toggle('active',i===idx));
 $('recruit').innerHTML=list(Array.from({length:page===2?8:deck[page]?.length||7}),(_,i)=>{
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
 if(page===2&&i===7)return inspect4('tree');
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
 if(mode!=='skill'){skillKind=-1;skillStage=0}
 ability=mode;canvas.classList.toggle('targeting',!!mode);window.syncFieldPointer?.();$('hint').hidden=true;$('targetMsg').hidden=!mode;
 $('targetMsg').innerText=({build:'在己方附近建造'+names[faction][buildK],cast:'选区域施展「'+gods[faction]+'」',move:'点地强制移动',march:'点地进攻或集火',patrol:'点选巡逻终点',skill:'选择战技目标'})[mode]+'　× 取消';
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
function homeBase(){resetLens();orbit=0;view.z=1.26;let h=game.sides[me].hq;pick([h]);center(h.x+(me?-1:1)*100,h.y)}
function magic(){if(game.sides[me].faith<val51('g.magic'))return notify('需要 '+val51('g.magic')+' 神力，占点可加快积累');setMode(ability==='cast'?'':'cast')}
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
 $('speedNote').textContent=localGame?(controlsClock()?'双方同步生效':'由先加入的玩家调速'):replaying?'仅影响回放速度':'1× 默认　·　每秒走一秒';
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
 if(e.isTrusted&&document.pointerLockElement===canvas)return;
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
 const prev=edgeMotion;
 edgeMotion={x,y,dx,dy,onField};
 if(prev&&Math.sign(prev.dx)===Math.sign(dx)&&Math.sign(prev.dy)===Math.sign(dy))return;
 rim.style.boxShadow=[dx&&('inset '+(-Math.sign(dx)*14)+'px 0 17px -13px #ffe3a8aa'),dy&&('inset 0 '+(-Math.sign(dy)*14)+'px 17px -13px #ffe3a8aa')].filter(Boolean).join(',');
}
function scrollEdges(now,seconds){
 let motion=edgeMotion;
 if(!motion)return;
 if(edgeBlocked()||keyMove.size)return resetEdge();
 // Apply the existing distance curve on the very first frame. The multiplier
 // follows the clamp, including at the minimum and maximum screen sizes.
 const travel=clamp(Math.min(innerWidth,innerHeight*1.7)*.94,640,1370)*val51('rate.edge')*Math.min(.1,seconds);
 let oldX=view.x,oldY=view.y;
 panAt(oldX,oldY,motion.dx*travel/view.sx,motion.dy*travel/view.sy);
 rim.hidden=oldX===view.x&&oldY===view.y;
 if(rim.hidden)return;
 if(replaying&&followBattle)stopFollow();
 if(motion.onField){
  pointer=worldPos(motion.x,motion.y);
  hoverPending=true
 }
}
window.addEventListener('pointermove',detectEdge,{passive:true});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget)resetEdge()});
document.documentElement.addEventListener('pointerleave',resetEdge);
for(const name of ['blur','resize','pointercancel','pagehide'])window.addEventListener(name,resetEdge);
document.addEventListener('visibilitychange',resetEdge);
function refresh(){
 let p=game.sides[me],u=game.supply(me);
 $('power').innerText=[('息壤 '+Math.floor(p.stock)+' · '+p.links+' 联'),('潮卵 '+Math.floor(p.stock)+'/'+p.stockMax),((p.on?'燃日 ':'蓄日 ')+Math.floor(p.stock))][faction];
 $('power').title=lineages[faction]+'　点击或按 L 发动';
 $('quick').innerText=['回春','催生',p.on?'蓄日':'燃日'][faction];
 Array.from($('rapid').children).forEach((el,i)=>{let d=game.fords[i];el.style.color=d.owner===-1?'#f6d69f':teamColor(d.owner)});
 if(!$('bigmap').hidden)drawMap();
 $('resource').innerText=Math.floor(p.jade);$('amber').innerText=Math.floor(p.amber);$('faith').innerText=Math.floor(p.faith);$('pop').innerText=(u.n+u.q)+'/'+u.cap;$('pop').style.color=u.n+u.q>=u.cap?'#ffac85':'';
 $('timer').innerText=clock(game.time);$('stage').innerText=(game.flood?'平息 ':weatherNames[game.map]+' ')+Math.ceil(matchSeconds(game.until))+' 秒';$('water').style.color=game.flood?'#54e8ff':matchSeconds(game.until)<=40?'#ffae89':'';
 $('baseHealth').style.width=100*p.hq.hp/p.hq.max+'%';
 const baseHint='选中本营 · 空格　生命 '+showLife(p.hq);
 if($('base').title!==baseHint)$('base').title=baseHint;
 const mapLabel='小地图，当前视野中心 '+Math.round(view.x)+'，'+Math.round(view.y)+'。左键定位，右键派兵';
 if(mini.getAttribute('aria-label')!==mapLabel)mini.setAttribute('aria-label',mapLabel);
 if(!$('fordUI').childElementCount)$('fordUI').innerHTML='<i></i><i></i><i></i>';
 game.fords.forEach((a,i)=>{$('fordUI').children[i].style.background=a.owner<0?'transparent':teamColor(a.owner)});
 let who=game.sides.find(e=>e.hold>0);
 $('objective').innerText=(replaying?'回放　':'')+(who?(who.s!==me?'敌方':'我方')+'占齐三地，再守 '+Math.ceil(matchSeconds(val51('g.control')/PACE-who.hold))+' 秒获胜':game.mode?'摧毁敌方本营':'攻破敌营　或　全占三地 '+val51('g.control')+' 秒');
 if(game.crossing){$('objective').innerText=game.crossing.arena?'工坊沙盒 · '+game.army(0).length+' 对 '+game.army(1).length:Crossing.objective(game);$('pop').innerText=game.army(me).length+(game.crossing.arena?' 人':game.crossing.pass?' / 500':' / 100');$('pop').style.color=''}
 $('objective').style.color=who?teamColor(who.s):'';
 chosen=chosen.filter(e=>e.hp>0);hud4();Script41.hud();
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
 $('god').classList.toggle('dim',p.faith<val51('g.magic'));
 const a=chosen[0],sk=a?.id+'-'+chosen.length;
 let hp=chosen.reduce((x,y)=>x+y.hp,0),max=chosen.reduce((x,y)=>x+y.max,0);
 if(lastSel!==sk){lastSel=sk;$('portrait').innerHTML=pic(faction,a?a.k:4);$('selectedName').innerText=!a?'未选中':chosen.length===1?names[a.f][a.k]:'部队 × '+chosen.length}
 Array.from($('squads').children).slice(0,4).forEach((b,i)=>{
  let g=groups[i+1]?.filter(a=>a.hp>0)||[],text=g.length?(i+1)+' · '+g.length:String(i+1);
  b.classList.toggle('active',!!g.length&&g.length===chosen.length&&g.every(x=>chosen.includes(x)));
  if(b.textContent!==text)b.textContent=text
 });
 if(replaying&&!scrubbing)$('scrollTime').value=game.frame;
 $('detail').innerText=!a?'点击部众或框选':chosen.length===1?(a.structure?showLife(a):a.k===0?(a.mine>=0?'采集'+(game.mines[a.mine].ore?'琥珀':'灵玉'):'右键矿脉采集'):Math.ceil(a.hp)+' / '+a.max+(a.cool>0?' · '+Math.ceil(matchSeconds(a.cool))+'s':'')):formations[formation]+' · 战技 '+chosen.filter(e=>isArmy(e)&&e.cool<=0).length;
 const hint=a?.structure&&chosen.length===1?(a.work?'建造中':[4,9,11,12].includes(a.k)?'右键设置集结点':''):'';
 if($('structureNote').textContent!==hint)$('structureNote').textContent=hint;
 $('hp').style.width=(max?hp/max*100:0)+'%';
 $('toast').classList.toggle('show',performance.now()<toastEnd);
 if(performance.now()-begun>9000)$('hint').hidden=true
}
function showLife(a){return clamp(Math.ceil(a.hp-1e-7),0,a.max)+' / '+a.max}
$('trainQ').onclick=e=>{let t=e.target.closest('button');if(t)issue({kind:'cancel',id:+t.dataset.id,i:+t.dataset.index})};
// Resolve hover at most once per rendered frame. Clicks always query immediately.
let hoverPending=false;
function hit(b){
 const projected=project(b);
 let unit,score=1e6;
 for(const e of game.people){
  if(e.carrier||e.hp<=0||!game.sees(me,e))continue;
  const w=e.w,delta=dist(projected,bodyPoint(e))/view.sx;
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
  let group=groupD(),actor=skillActor();
  if(!actor){setMode('');return notify('战技已失效')}
  const [target]=aimFor(actor);
  if(/^[友敌]/.test(target)&&!e)return notify('请选择'+aimNames[target]);
  if(issue({kind:'skill',ids:skillStage?[actor.id]:group.filter(prepared).map(u=>u.id),pos:coords(b),target:e?.id,extra:add||comboSetting}))setMode('');
  return
 }
 // A plain left click may only change selection, including when over
 // a resource, an enemy, a capture point or a production building's rally.
 if(!right&&!ability&&(!e||e.s!==me)){
  lastPicked=lastAt=0;pick([]);
  if(e&&isArmy(e)&&game.sees(me,e))notify(names[e.f][e.k]+' · '+ranks41[e.k]+'　可用'+names[faction][reply41[e.k]]+'应对');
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
 if(issue({kind:'order',ids:chosen.map(e=>e.id),pos:coords(dest),mode:ability||(foe?'march':'move'),form:formation,append:add||chain,enemy:foe?.id,mine:ability==='move'?undefined:mineral?.idx})){
  if(mineral&&chosen.some(a=>!a.k))notify('已改派采集者');
  game.ring(dest,foe?'#ff6944':'#fff5b6',foe?64:38);selectionFlash=performance.now()+1550
 }
 setMode('')
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(dialog||drag)return;
 if(e.isTrusted)tryConfine(e);
 if(!lockedCursor())canvas.setPointerCapture(e.pointerId);
 let p=worldPos(e.clientX,e.clientY);pointer=p;
 drag={id:e.pointerId,p,x:e.clientX,y:e.clientY,cx:view.x,cy:view.y,t:performance.now(),pan:false,box:false,add:e.shiftKey,mouse:e.pointerType==='mouse',button:e.button}
});
canvas.addEventListener('pointermove',e=>{
 if(dialog||drag&&e.pointerId!==drag.id)return;
 let p=worldPos(e.clientX,e.clientY);pointer=p;
 if(!drag){hoverPending=true;return}
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(ability&&drag.button===0)return;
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
 }else if(!a.pan&&a.button!==1)inputPoint(p,a.button===2,a.add);
 drag=null;pointer=a.mouse?p:null;
});
canvas.onpointercancel=()=>drag=pointer=null;
canvas.onpointerleave=()=>{hoverPending=false;if(!drag){pointer=hovered=null}};
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!drag)zoomBy(e.deltaY>0?.84:1.19,worldPos(e.clientX,e.clientY))},{passive:false});
$('zplus').onclick=()=>zoomBy(1.25);$('zminus').onclick=()=>zoomBy(.8);$('zreset').onclick=()=>{view.z=view.z>.6?.48:1;center(view.x,view.y)};
function centerHome(){
 let b=game.sides[me].hq;
 view.z=1.43;center(b.x+(me?-1:1)*(innerWidth<560?50:196),b.y)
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
 if(!board.hidden){setMode('');$('tree4').hidden=true;$('hint').hidden=true;drawMap()}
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
 if(e.button===2)inputPoint(p,true,e.shiftKey);else if($('sendMap').classList.contains('active'))campaign(p.x,p.y,b);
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
 if(e.button===2||ability){inputPoint(b?coords(b):p,e.button===2,e.shiftKey);return}
 center(p.x,p.y)
}
mini.onpointerdown=e=>{if(e.button!==2&&!ability&&!lockedCursor())mini.setPointerCapture(e.pointerId);miniMove(e)};mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))miniMove(e)};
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
 if(e.code==='Backquote'&&subPool.length){subIndex=0;pick(subPool.filter(a=>a.hp>0),false,true);return}
 if(k==='F4'){e.preventDefault();if(!game.drill)inspect4('army');return}
 if(e.shiftKey&&cmdKeys.includes(k)&&skillKinds().length>cmdKeys.indexOf(k)+1){
  e.preventDefault();doSkill(skillKinds()[cmdKeys.indexOf(k)+1]);return
 }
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
 let dt=Math.min(2,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 if(dialog==='book')exhibit(now);
 if(!dialog&&playing&&!scrubbing){
  window.flushFieldPointer?.();
  Motion.step(dt);Meter.frame(now);scrollEdges(now,dt);
  if(hoverPending){hoverPending=false;if(pointer&&!drag)hovered=hit(pointer)}
  if(keyMove.size)panAt(view.x,view.y,dt*1030*(keyMove.has('ARROWRIGHT')-keyMove.has('ARROWLEFT')),dt*1030*(keyMove.has('ARROWDOWN')-keyMove.has('ARROWUP')));
  lag+=dt*rate/PACE;
  if(localGame)lag=0;
  if(!TQE5.step())while(lag>=DT&&game.over<0){lag-=DT;const tic=performance.now();advance();TQE5.sample(performance.now()-tic)}
  if(!localGame&&!TQE5.worker&&game.splitSkills&&lag>=DT/2)skillHalfStep();
  if(replaying&&followBattle&&game.frame>=eyeFrame){
   const focus=game.people.filter(e=>e.hp>0&&(wide||game.sees(me,e))&&(e.hit>0||e.swing>0)&&!e.structure);
   if(focus.length){
    const by=focus.map(e=>[e,focus.filter(a=>sq(e,a)<240**2).length]).sort((a,b)=>b[1]-a[1])[0][0];
    if(!onView(by.x,by.y,-110)||game.frame>eyeFrame+330)center(by.x,by.y);
    eyeFrame=game.frame+86
   }else eyeFrame=game.frame+12
  }
  if(now>uiTime){refresh();uiTime=now+105}
  battlefieldSound();render();Meter.end();if(game.over>=0)ending()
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
 if(target<game.frame){game=new War(f,l,()=>{},seed,m,b,mode,!!open);if(lastGame.arena)Trial51.seed(game,lastGame.arena);else if(lastGame.pass)Pass5.seed(game,1000,true);else if(lastGame.trial)Crossing.seed(game);seek=0}
 game.notify=()=>{};while(game.frame<target&&game.over<0)advance();
 game.notify=notifyReplay;eyeFrame=game.frame;lastFrame=performance.now();lag=0;chosen=[];hovered=null;groups={};subPool=[];lastQueue='?';toastEnd=0;refresh();render()
}
$('eyes').onclick=()=>{wide=!wide;$('eyes').innerText=wide?'双方视野':'我方视野'};
$('rew').onclick=()=>rewind(game.frame-Math.round(15/(DT*PACE)));
$('scrollTime').oninput=()=>scrubbing=true;
$('scrollTime').onchange=()=>{scrubbing=false;rewind(+$('scrollTime').value)};
$('scrollTime').onblur=$('scrollTime').onpointercancel=()=>scrubbing=false;

function stopFollow(){followBattle=false;$('autoEye').innerText='手动镜头'}
$('autoEye').onclick=()=>{if(followBattle)stopFollow();else{followBattle=true;eyeFrame=0;$('autoEye').innerText='自动跟随'}};
for(let b of [canvas,mini,$('jumpHome'),$('overview'),$('base')])b.addEventListener('pointerdown',()=>{if(replaying)stopFollow()});

// Tactical inspector stays non-modal, including in two-player matches.
// Each slot casts for a single unit type without losing the mixed selection.
let skillKind=-1,skillStage=0,skillStamp='',comboSetting=false;
let planChoice=-1,planCursor=0,planStamp='',pathNotice=false;
const skillRail=document.createElement('section');
skillRail.id='skillRail';skillRail.setAttribute('aria-label','选中部众的主动战技');
$('world').append(skillRail);
$('d4').remove();
$('tools4').insertAdjacentHTML('afterbegin','<button id="path4" title="开局路线与建造顺序">定策</button>');
$('world').insertAdjacentHTML('beforeend','<div id="plan4" hidden></div><div id="skillInfo" hidden></div>');
$('path4').onclick=()=>inspect4('path');
const skillKeys=['D','⇧Q','⇧W','⇧E','⇧R','⇧T','⇧Y','⇧U','⇧O'];
const aimNames={友:'友军',友地:'友方地面',友建:'友方建筑',敌:'敌军',敌空:'敌方空军',敌地:'敌方地面',点:'指定落点',向:'指定方向',自:'立即施放'};
const extraAims={6:['向',285],7:['点',155],16:['友',165],18:['敌',165],106:['点',210],121:['点',240],202:['点',150],208:['点',45],213:['向',60],217:['向',60]};
// Hand-drawn seal motifs by battlefield role. Coordinates use a 32-unit square.
const seals={
 0:'M16 3 5 15l11 14 11-14zM5 15h22M16 3l-4 12 4 14 4-14z',
 1:'M4 9h21l-5-5m5 5-5 5M28 23H7l5-5m-5 5 5 5M16 12l-3 4 3 4 3-4z',
 2:'M16 2l3 10 10 4-10 3-3 11-3-11-10-3 10-4zM6 5l3 4m17-4-3 4M6 27l3-4m17 4-3-4',
 3:'M16 3Q5 13 7 20q2 8 9 8t9-8Q26 15 16 3M11 18q0 5 6 6M3 15q13 9 26-1',
 6:'M2 16q14-18 28 0Q16 34 2 16M21 16a5 5 0 1 1-5-5q0 5 5 5M16 3v3m0 20v3',
 7:'M3 6q10 1 15 9L29 7q-3 15-13 20Q7 23 3 6m2 5 10 10v6m13-15-9 9m-12-4 5 5',
 8:'M3 25l8-14 6 13M9 15l8-12 12 22zM16 16l2-5 5 9M7 29h18',
 13:'M4 27 24 7m-9 1 12-4-3 12M4 20l5-5m3 12 5-5M9 10 4 12l7 10 9 6 2-6',
 14:'M4 19 28 3Q27 22 9 27l8-10zM5 28 25 6M12 19h-3m9-7h-3',
 15:'M5 8 16 3l11 5v9q-1 7-11 12Q6 24 5 17zM16 7v17m-6-12 6 4 6-4',
 16:'M16 7Q23 1 27 7q4 7-11 21Q1 14 5 7q4-6 11 0M16 10v9m-4-5h8',
 17:'M3 10h12V4l13 12-13 12v-6H3m2-6h14m-5-4 5 4-5 4',
 18:'M19 2 6 18h9l-2 12 13-17h-9zM3 8l6 3m14 11 6 2',
 19:'M16 3 2 11l14 8 14-8zM3 17l13 7 13-7M3 22l13 7 13-7',
 20:'M3 16Q13 6 19 15q4 8-4 8t-3-14q7-6 13 2t0 14q-7 6-15 2M2 20h6m15-1h7',
 21:'M28 16A12 12 0 1 1 4 16a12 12 0 1 1 24 0M16 4a6 6 0 0 0 0 12 6 6 0 1 1 0 12M16 10h1m-1 12h-1',
 100:'M16 3Q7 6 5 14T9 26l9 3-9-9 6-9zM17 13l8-7 3 9-6 12m-4-3 4-10-6 4z',
 101:'M16 29V18Q16 11 5 6M3 13l1-9 9 1m6 0 9-1 1 9M16 23Q16 12 27 6M9 27l-5-8m19 8 5-8',
 102:'M4 9q11 1 11 13M4 16l-1-9 8-3m17 5q-11 1-11 13m11-6 1-9-8-3M12 18l4 5 4-5M3 27q6-3 13 0t13 0',
 103:'M2 23q6 5 10-4 5-13 18-9-8-9-19-3M2 17Q8 6 23 7M10 26q4 1 7-6 5-9 11-5-10-2-7 9h8',
 106:'M5 8q9 4 10 11 4-10 12-11l-4 10-7 10-7-10zM5 8l1-4 10 4 10-4 1 4M10 19l3 2m9-2-3 2',
 107:'M13 6 7 11 3 11v10h4l6 5zM18 11q6 5 0 10m4-14q9 9 0 18m3-22q12 13 0 26',
 108:'M15 29Q2 24 9 17q9-8 15 2T22 28M8 17q-9-3-4-9l6 5M23 17q10-3 5-9l-6 5M16 14V2l-4 5 4 5 4-5z',
 113:'M4 21Q2 11 28 3q1 25-17 24m-9 2L22 10M11 20l-1-6m6 2 6 1m-9 4 6 1',
 114:'M16 30Q9 21 8 16V6l8-4 8 4v10q-1 5-8 14zm-4-18 4 7 4-7M3 7v9l5 9M29 7v9l-5 9',
 115:'M16 29Q7 21 6 9l10 7 10-7Q25 21 16 29zm0-20-5-6 5-1 5 1zM7 21l-5 1 6 6m17-7 5 1-6 6',
 116:'M16 3l8 8v9l-8 8-8-8v-9zM12 13l4 5 4-5M4 7l2 6m-3 8 5 6M28 7l-2 6m3 8-5 6',
 117:'M6 6q-7 7 0 13l4 3 12-12 4 3q7 6 0 13l-3 2M7 5l5-2 4 4m-1 17 4 5 6-1M8 13l12 12m-6-18 11 12',
 118:'M3 8l12 7 14-7-8 12-5 9-6-10zM2 3l13 6 15-6M11 18l5 2 5-2',
 119:'M4 14a4 4 0 1 0 6 0 4 4 0 1 0-6 0m10-5h14l-5-5m5 5-5 5M10 24h13l-5-4m5 4-5 5M6 8l2 2m0 8-2 3',
 120:'M2 11h18q9 0 9 6t-9 6q-5-2-1-6M8 6l-6 5 6 5M3 21h8m-4-4-4 4 4 4M15 6h9',
 121:'M2 16q0-14 14-14t14 14q0 14-14 14T2 16M8 10h1m6 0h1m6 0h1M8 16h1m6 0h1m6 0h1M8 22h1m6 0h1m6 0h1',
 200:'M16 2v5m-9-2 3 3m15-3-3 3M9 15a7 7 0 1 1 14 0 7 7 0 0 1-14 0M3 16l5 9 8 4 8-4 5-9M16 12v6m-3-3h6',
 201:'M2 24Q14 23 28 7l-1 8m1-8-8 1M7 16q7 0 11-4M10 28l11-5m-5 6 10-5',
 202:'M3 6l14 12 12-2M5 26l11-22 11 22zM12 22l7-3 9 2',
 203:'M6 16q0-10 10-10t10 10-10 10T6 16M8 2l12 15m4-15L12 17M4 12v12M28 12v12M10 28h12',
 206:'M20 4Q7 3 6 15 6 28 21 27 6 17 20 4M15 15h14l-5-5m5 5-5 5M18 23h9',
 207:'M5 24q10-1 19-17l4-2-1 7M3 19Q13 17 22 6m-8 20 12-7M11 14 7 5l10 5',
 208:'M16 2v10m0 8v10M2 16h9m10 0h9M5 13Q6 6 13 5m6 0q7 1 8 8m0 6q-1 7-8 8m-6 0q-7-1-8-8M13 16l3-3 3 3-3 3z',
 213:'M4 26 15 10l4 7 10-13M29 4l-1 8m1-8-8 1M9 27l6-10 4 7 8-9',
 214:'M6 6l12 3 8 9-11 9-8-8zM3 6l3-3 3 3-3 3zM15 9l3-3 3 3-3 3zM23 18l3-3 3 3-3 3zM15 27l3-3m-7-1-4-4M6 6l20 12',
 215:'M12 5 3 10l2 11 7 7 6-7M20 5l9 5-2 11-7 7-6-7M9 14h14l-4-4m4 4-4 4',
 216:'M5 16q0 10 11 11t11-11T16 5L6 9M6 3v7h7M16 10v7l6 2M3 13l1 4',
 217:'M4 5l11 11L4 27m9-22 11 11-11 11m8-22 8 11-8 11',
 218:'M2 13q7-13 15 1T30 16M2 13q7 17 15 4t13-1M10 13v4m13-4v4M10 5l-1-3m14 21 1 4',
 219:'M15 2q0 8-8 15l2-7q-11 17 7 20-5-5 2-12l3 8q10-5 5-16l-4 5Q22 8 15 2',
 220:'M20 3Q5 2 4 16t24 5Q8 26 20 3M25 5l1 4 4 1-4 1-1 5-1-5-4-1 4-1z',
 221:'M25 16a9 9 0 1 1-9-9 9 9 0 0 1 9 9M16 1v4m0 22v4M1 16h4m22 0h4M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3M20 9Q10 12 15 24'
};
function sealIcon(k){
 return '<svg aria-hidden="true" viewBox="0 0 32 32"><path d="'+seals[k]+'"/></svg>'
}
function skillKinds(){
 return [...new Set(chosen.filter(e=>e.hp>0&&!e.structure&&!e.carrier&&arts[codeOf(e)]).map(e=>e.k))]
}
function groupD(k=skillKind<0?skillKinds()[0]:skillKind){
 return chosen.filter(e=>e.hp>0&&!e.structure&&!e.carrier&&e.k===k)
}
function prepared(e){
 return !e.wind&&!(e.cool>0||e.stun>0||e.rooted>game.frame||e.channel>game.frame)
}
function chooseCaster(group){
 return group.find(e=>e.follow>game.frame&&!(e.stun>0))||group.find(prepared)
}
function skillActor(){
 const group=groupD();
 if(skillStage)return group.find(u=>u.id===skillStage&&u.follow>game.frame);
 if(pointer&&ability==='skill')return nearest(group,pointer,prepared)||chooseCaster(group);
 return chooseCaster(group)
}
function aimFor(a){
 const k=codeOf(a),d=arts[k],t=game.sides[a.s].tree;
 if(a.follow>game.frame){
  if(k===208&&t.includes('J3A'))return ['点',75];
  if(k===213&&a.anchor&&t.includes('J2A'))return ['自',0];
  return extraAims[k]||['自',0]
 }
 if(k===213)return ['向',95];
 return [d.target,d.range+(k===116&&t.includes('G3')?20:0)]
}
function doSkill(k=skillKinds()[0]){
 if(replaying)return notify('回放中，只能观察');
 $('skillInfo').hidden=true;
 if(ability==='skill'&&k===skillKind){setMode('');return}
 const group=groupD(k),a=chooseCaster(group);
 if(!a){
  if(!group.length)return notify('请选中可用战技的部众');
  const soon=group.reduce((x,y)=>x.cool<y.cool?x:y);
  return notify(arts[codeOf(soon)].name+' · '+(soon.cool>0?'还需冷却 '+matchSeconds(soon.cool).toFixed(1)+' 秒':'尚未就绪'))
 }
 const d=arts[codeOf(a)],stage=a.follow>game.frame,[aim,range]=aimFor(a);
 setMode('');$('tree4').hidden=true;
 if(aim==='自'){
  issue({kind:'skill',ids:[a.id],pos:coords(a),extra:comboSetting});return
 }
 skillKind=k;skillStage=stage?a.id:0;
 setMode('skill');
 $('targetMsg').innerText=d.name+(stage?' · 二段':'')+'　'+aimNames[aim]+'  '+range+'　× 取消';
 hud4()
}
function skillTip(k,b){
 const info=$('skillInfo'),group=groupD(k),a=chooseCaster(group)||group[0];
 if(!a)return;
 const d=arts[codeOf(a)], [aim,r]=aimFor(a);
 info.innerHTML='<strong>'+names[a.f][k]+'　·　'+d.name+'</strong><small>'+aimNames[aim]+(r?' '+r:'')+'　起手 '+matchSeconds(d.wind*DT)+' 秒　冷却 '+matchSeconds(d.cd)+' 秒</small>'+
 '<p>'+d.text+'</p>'+(d.again?'<p><b>二段</b>　'+d.again+'</p>':'')+(d.combo?'<p><b>配合</b>　'+d.combo+'</p>':'');
 info.hidden=false;info.style.left=clamp(b.getBoundingClientRect().left,6,innerWidth-info.offsetWidth-6)+'px'
}
function drawSkills(types){
 skillRail.innerHTML=list(types,(k,i)=>'<button class="castSlot" '+(!i?'id="d4" ':'')+'data-cast="'+k+'">'+
  '<span class="castSeal">'+sealIcon(faction*100+k)+'</span><span class="castLabel"><b>'+arts[faction*100+k].name+'</b><span class="castType">'+names[faction][k]+'</span><small></small></span>'+
  '<kbd>'+(skillKeys[i]||'')+'</kbd><i></i></button>');
 $('skillInfo').hidden=true;
 skillRail.scrollLeft=0;
 skillRail.onwheel=e=>{
  if(skillRail.scrollWidth>skillRail.clientWidth){e.preventDefault();skillRail.scrollLeft+=e.deltaY||e.deltaX}
 };
 for(const b of skillRail.children){
  const k=+b.dataset.cast;let held=false,timer;
  b.onclick=()=>{if(!held)doSkill(k);held=false};
  b.oncontextmenu=e=>{e.preventDefault();const pool=subPool.filter(a=>a.hp>0),types=[...new Set(pool.map(a=>a.k))];subIndex=types.indexOf(k)+1;pick(pool.filter(a=>a.k===k),false,true)};
  b.onpointerenter=e=>{if(e.pointerType==='mouse')skillTip(k,b)};
  b.onpointerleave=()=>{if(!held)$('skillInfo').hidden=true};
  b.onpointerdown=e=>{held=false;if(e.pointerType!=='mouse')timer=setTimeout(()=>{held=true;skillTip(k,b)},360)};
  b.onpointercancel=()=>{clearTimeout(timer);$('skillInfo').hidden=true};
  b.onpointerup=()=>{clearTimeout(timer);if(held)setTimeout(()=>$('skillInfo').hidden=true,3400)};
 }
}
function showAim(){
 const a=skillActor(), d=arts[codeOf(a)],[aim,range]=aimFor(a);
 let label=aimNames[aim]+' '+range;
 if(/^[友敌]/.test(aim)&&hovered)label+=' · '+names[hovered.f][hovered.k];
 const tip=$('targetMsg'),msg=(skillStage?d.again||d.name+' · 二段':d.name)+'　'+label+'　× 取消';
 if(tip.textContent!==msg)tip.textContent=msg
}
function hud4(){
 const types=replaying?[]:skillKinds(),stamp=faction+':'+types.join(',');
 if(skillStamp!==stamp){skillStamp=stamp;drawSkills(types)}
 skillRail.hidden=!types.length;
 if(ability==='skill'&&!skillActor())setMode('');
 if(ability==='skill'&&pointer)showAim();
 for(const b of skillRail.children){
  const k=+b.dataset.cast,g=groupD(k),a=chooseCaster(g),e=a||g.reduce((x,y)=>x.cool<y.cool?x:y),d=arts[codeOf(e)];
  const second=e.follow>game.frame,armed=ability==='skill'&&skillKind===k,ready=g.filter(prepared).length;
  let note=aimNames[aimFor(e)[0]],frac=1,status='ready';
  if(second){status='follow';note='二段 '+matchSeconds((e.follow-game.frame)*DT).toFixed(1)+'s'}
  else if(!a){
   status='busy';note=e.wind?'施放中':e.cool>0?'冷却 '+Math.ceil(matchSeconds(e.cool))+'s':'受限';
   frac=e.wind?1-(e.wind.end-game.frame)/Math.max(1,d.wind):1-e.cool/d.cd
  }else if(g.length>1)note+=' · '+ready+'/'+g.length;
  if(armed)status='aim';
  if(b.dataset.state!==status){b.dataset.state=status;b.setAttribute('aria-pressed',String(armed))}
  const sm=b.querySelector('small');
  if(sm.textContent!==note){
   sm.textContent=note;b.setAttribute('aria-label',names[e.f][k]+' · '+d.name+' · '+note)
  }
  b.lastElementChild.style.transform='scaleX('+clamp(frac,0,1)+')'
 }
 updateStrategy()
}
// An opening is a checklist. Only orders accepted by the simulation advance it.
const plansFor=openingPaths;
let planAck=0,treeStamp='';
function planLabel(w){
 return ({P:'探近矿',R:'集结至日晷',L:'燃日'})[w]||(w[0]==='t'?techName(faction,+w.slice(1)):names[faction][+w.slice(1)])
}
function planSteps(){return planChoice<0?[]:openings[planChoice][1].split(' ')}
function planAccepted(o){
 const step=planSteps()[planCursor];
 if(!step)return;
 const id=+step.slice(1);
 if((step==='P'&&o.kind==='order'&&o.mode==='move')||(step==='L'&&o.kind==='invoke')||(step==='R'&&o.kind==='rally')||
   (o.kind===({t:'tech',u:'train',b:'build'})[step[0]]&&(o.kind==='tech'?o.id:o.k)===id)){
  planCursor++;
  if(planCursor>=planSteps().length)notify(openings[planChoice][0]+' · 开局完成','done')
 }
}
function planCommand(){
 const step=planSteps()[planCursor];
 if(!step)return inspect4('path');
 const k=+step.slice(1),side=game.sides[me];
 if(step[0]==='b'){
  buildDock(1);action(builds.indexOf(k));refresh();return
 }
 if(step[0]==='u')return issue({kind:'train',k,producer:planChoice===14?game.own(me,9)[0]?.id:undefined});
 if(step[0]==='t')return issue({kind:'tech',id:k});
 if(step==='L')return side.on?(planCursor++,pinPlan()):supplyAction();
 if(step==='P'){
  const ids=game.army(me).filter(ground).slice(0,2).map(e=>e.id);
  return issue({kind:'order',ids,mode:'move',form:0,pos:coords(game.camps[me*5+1])})
 }
 if(step==='R'){
  const a=game.own(me,9).find(e=>!e.work),b=game.own(me,12).find(e=>!e.work);
  if(!a||!b)return notify('等待兵营和日晷完工');
  return issue({kind:'rally',id:a.id,pos:xy(b.x+(me?-90:90),b.y)})
 }
}
function pinPlan(){
 const box=$('plan4'),steps=planSteps(),w=steps[planCursor],stamp=planChoice+'-'+planCursor;
 if(stamp===planStamp)return;
 planStamp=stamp;box.hidden=planChoice<0||replaying;
 if(box.hidden)return;
 const name=openings[planChoice][0];
 box.innerHTML='<button id="planPrev" aria-label="上一步">‹</button><button id="planGo" title="执行这一步，建造时需点选落位"><small>'+name+'　'+Math.min(planCursor+1,steps.length)+'/'+steps.length+'</small>'+
 '<b>'+(w?(({u:'招募',b:'营建',t:'研习'})[w[0]]||'')+planLabel(w):'已完成')+'</b></button><button id="planNext" aria-label="跳过本步">›</button><button id="planQuit" aria-label="取消指引">×</button>';
 $('planPrev').onclick=()=>{planCursor=Math.max(0,planCursor-1);pinPlan()};
 $('planNext').onclick=()=>{planCursor=Math.min(steps.length,planCursor+1);pinPlan()};
 $('planQuit').onclick=()=>{planChoice=-1;pinPlan()};
 $('planGo').onclick=planCommand
}
function openingPanel(p){
 let h='';
 if(typeof paths!=='undefined'){
  if(p.path>=0){
   const a=paths[p.path],i=pathInfo(game,me);
   h+='<section id="routeProgress"><b>'+a.name+'</b>　'+a.desc+'<p>'+a.goal+'　<span id="progressCount">'+i.progress+' / '+i.total+'</span></p><progress id="progressGauge" value="'+i.progress+'" max="'+i.total+'"></progress></section>';
   h+='<div class="fork4">'+list(a.choices,(v,j)=>'<button data-path="'+(j+3)+'" data-have="'+(p.perk===j)+'"><b>'+v.name+'</b><small>'+v.desc+'</small><em>'+(p.perk===j?'已领悟':p.perk>=0?'已舍弃':i.ready?'领悟此项':'达成目标后可选')+'</em></button>')+'</div>';
  }else{
   h+='<h3>本局定策 <small>三选一，选定后不可更改</small></h3><div class="roots4">'+list(paths,(v,i)=>'<button data-path="'+i+'">'+sealIcon([0,13,2][i])+'<b>'+v.name+'</b><small>'+v.desc+'</small><em>'+v.goal+'　›</em><small>'+v.choices.map(c=>c.name).join(' / ')+'</small></button>')+'</div>'
  }
 }
 h+='<h3>开局指引 <small>点选一条钉在战场上，再逐步下令</small></h3>';
 const options=Array.from({length:5},(_,j)=>p.f*5+j);
 options.sort((a,b)=>(plansFor[b]===p.path)-(plansFor[a]===p.path));
 for(const i of options){
  let [n,seq]=openings[i];
  h+='<button data-plan="'+i+'" data-suggest="'+(plansFor[i]===p.path)+'" data-have="'+(planChoice===i)+'"><b>'+n+'</b><span>'+seq.split(' ').map(planLabel).join(' › ')+'</span><em>'+(planChoice===i?'已钉住':typeof paths!=='undefined'?paths[plansFor[i]].name+' ›':'选择')+'</em></button>'
 }
 return h
}
function branchesPanel(p){
 let h='<h3>'+teams[p.f]+' · 传承 <small>'+(p.tree.map(id=>branches[id][0]).join(' / ')||'尚未主修')+'</small></h3>';
 h+='<p>在'+names[p.f][10]+'选主修，建'+names[p.f][12]+'后进阶二选一。'+(p.path===2&&p.perk===0?'并修可为辅修再选一项进阶。':'建'+names[p.f][11]+'后可另选一门辅修。')+'</p>';
 if(!game.own(me,10).length)h+='<button data-build="10">营建'+names[p.f][10]+'　›</button>';
 if(p.tree.length&&!game.own(me,12).length)h+='<button data-build="12">营建'+names[p.f][12]+'　›</button>';
 if(p.tree.length&&!game.own(me,11).length&&!(p.path===2&&p.perk===0))h+='<button data-build="11">营建'+names[p.f][11]+'　›</button>';
 const node=id=>{
  let [name,text]=branches[id];
  return '<button data-study="'+id+'"><b>'+name+'</b><small>'+text+'</small><em></em></button>'
 };
 for(let i=1;i<=3;i++){
  let id='WGJ'[p.f]+i;
  h+='<div class="treeRow">'+node(id)+node(id+'A')+node(id+'B')+'</div>'
 }
 if(p.tree.includes('J3B'))h+='<label><input id="overload4" type="checkbox" '+(comboSetting?'checked':'')+'> 月缺二段延后 4 秒 · 消耗 10 辉</label><br>';
 if(p.tree.includes('J3'))h+='<button id="reserve4">切换保留日辉 · '+(p.reserve||0)+'</button>';
 if(p.tree.includes('G2B'))h+='<button id="move4">迁移所选建筑一批潮卵</button>';
 return h
}
function refreshNodes(p){
 for(const btn of $('tree4').querySelectorAll('[data-study]')){
  const id=btn.dataset.study,q=study(game,me,id,true);
  const job=game.own(me,10).flatMap(u=>u.q).find(j=>j.id===id);
  const have=p.tree.includes(id),limited=p.jade<q.j||p.amber<q.a;
  btn.dataset.have=String(have);
  btn.dataset.off=String(!have&&!!(q.err||limited));
  const label=have?(id===p.tree[0]?'主修':id.length===2?'辅修':'已进阶'):job?'研习中 · '+Math.ceil(matchSeconds(job.left))+' 秒':q.err||q.j+' 玉　'+q.a+' 珀　'+matchSeconds(q.sec)+' 秒';
  const em=btn.querySelector('em');
  if(em.textContent!==label)em.textContent=label
 }
}
function updateStrategy(){
 const p=game.sides[me],box=$('tree4'),hasPaths=typeof paths!=='undefined'&&p.path!=null;
 const progress=hasPaths&&p.path>=0?pathInfo(game,me):null;
 const ready=!!progress?.ready;
 if(ready&&!pathNotice&&!replaying){pathNotice=true;notify('目标达成 · 点右上「进阶」选择天赋','done')}
 if(localGame)for(const o of game.acknowledged||[])if(o.seq>planAck){planAck=o.seq;planAccepted(o)}
 const b=$('path4');
 if(b.hidden!==replaying)b.hidden=replaying;
 const lit=String(!progress||ready);
 if(b.dataset.lit!==lit)b.dataset.lit=lit;
 const text=ready?'可进阶':!progress?'开局定策':p.perk>=0?paths[p.path].choices[p.perk].name:paths[p.path].name+' '+progress.progress+'/'+progress.total;
 if(b.textContent!==text)b.textContent=text;
 pinPlan();
 if(box.hidden)return;
 const tab=box.dataset.tab;
 if(!['path','tree'].includes(tab))return;
 const stamp=[tab,p.path,p.perk,p.tree.join(','),p.reserve,ready,planChoice,game.has(me,10),game.has(me,11),game.has(me,12)].join(':');
 if(stamp!==treeStamp){treeStamp=stamp;inspect4(tab,true)}
 if(tab==='tree')refreshNodes(p);
 else if(progress&&$('progressCount')){
  $('progressCount').textContent=progress.progress+' / '+progress.total;
  $('progressGauge').value=progress.progress
 }
}
function wireStrategy(p,box){
 box.querySelectorAll('[data-path]').forEach(b=>b.onclick=()=>{
  const id=+b.dataset.path;
  if(id>=3&&p.perk>=0)return notify('本局已选定进阶');
  if(id>=3&&!pathInfo(game,me).ready)return notify('尚需'+paths[p.path].goal);
  if(issue({kind:'path',id})){
   if(!localGame)inspect4('path',true);
   tone(pitch[6])
  }
 });
 box.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{
  if(replaying)return;
  const i=+b.dataset.plan;
  if(i!==planChoice)planCursor=0;
  planChoice=i;box.hidden=true;pinPlan();notify('点击左侧指引下令，可用 ‹ › 调整步骤')
 });
 box.querySelectorAll('[data-build]').forEach(b=>b.onclick=()=>{box.hidden=true;buildDock(1);action(builds.indexOf(+b.dataset.build));refresh()});
 if($('overload4'))$('overload4').onchange=e=>comboSetting=e.target.checked;
 if(box.dataset.tab==='tree')refreshNodes(p)
}
$('turn4').onclick=()=>{orbit+=Math.PI/4;render()};
$('quality4').onclick=Meter.quality;
$('legacy4').onclick=()=>inspect4('tree');
$('coach4').onclick=()=>inspect4('guide');
function inspect4(tab,force=false){
 const box=$('tree4'),p=game.sides[me],a=chosen[0],d=a&&arts[codeOf(a)];
 if(!force&&!box.hidden&&box.dataset.tab===tab){box.hidden=true;return}
 if(!force){setMode('');$('bigmap').hidden=true;hideRates()}
 box.hidden=false;box.dataset.tab=tab;$('hint').hidden=true;$('skillInfo').hidden=true;
 let html='<header class="treeHeader"><strong>'+teams[p.f]+'</strong>'+list([['path','定策'],['tree','传承'],['army','军阵'],['guide','兵书']],([key,label])=>'<button data-inspect="'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>')+'<button aria-label="关闭" id="close4">×</button></header>';
 if(tab==='army')html+=Script41.armyPanel();
 else if(tab==='tree')html+=branchesPanel(p);
 else if(tab==='path')html+=openingPanel(p);
 else{
 html+='<strong>'+teams[p.f]+'　·　行军要诀</strong><p>左键选择，点空地取消。右键移动途中不接敌，A 后左键进攻。全屏时按 F8 锁定或释放鼠标。点击左下战技或按 D 发动首项，Shift + Q / W 切换下一种战技。F4 看军阵，右键战技选同类，反引号归队。Tab 切换子组，S 可中断前摇。按 F2 近看选中的部队，再按 F2 返回。逗号和句号转镜，斜杠回正。B 营建，V 研习，F 神通。</p>';
 if(d)html+='<b>'+names[a.f][a.k]+'　'+d.name+'</b>　'+d.target+' '+d.range+'　起手 '+matchSeconds(d.wind*DT)+' 秒　冷却 '+matchSeconds(d.cd)+' 秒<p>'+d.text+'</p><p>应对　'+d.counter+'</p>';
 if(a?.structure)html+='<b>'+names[a.f][a.k]+' · 队列 '+a.q.length+'</b><p>'+[a.powered?'地脉连通':'离网或施工中','潮卵 '+Math.floor(p.stock)+' / '+p.stockMax+' · 工人 '+game.own(me,0).length,'可燃日 '+Math.floor(matchSeconds(p.stock/4.5))+' 秒 · 远端集结 '+(p.tree.includes('J1')?385:340)][p.f]+'</p>';
 if(d?.combo)html+='<p><b>配合</b>　'+d.combo+'</p>';
 html+='<button data-inspect="path">开局规划与建造顺序　›</button>';
 if(!localGame&&!replaying&&!game.crossing&&!game.drill){
 html+='<hr><button id="lab4">'+(game.lab?'重置技能与资源':'转入训练 · 停用电脑与录像')+'</button>';
 html+='<p>另开训练局会结束当前对战</p><button data-lesson="0">不周采玉</button><button data-lesson="1">昆仑辨迹</button><button data-lesson="2">暮鼓争夺</button>';
 if(game.lab)html+='<p>在镜头中心附近生成部众</p><select id="spawn4">'+recruits.map(k=>'<option value="'+k+'">'+names[p.f][k]+' / '+names[game.sides[1].f][k]+'</option>').join('')+'</select><button id="ally4">我方</button><button id="foe4">敌方</button>'
 }
 }
 const offset=force?box.scrollTop:0;
 box.innerHTML=html;box.scrollTop=offset;
 wireStrategy(p,box);
 if(tab==='army')Script41.bind(box);
 box.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect4(b.dataset.inspect));$('close4').onclick=()=>box.hidden=true;
 box.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{if(game.lab||confirm('结束本局并进入训练？'))lesson(+b.dataset.lesson)});
 box.querySelectorAll('[data-study]').forEach(b=>b.onclick=()=>{issue({kind:'legacy',id:b.dataset.study});inspect4(tab,true)});
 if($('reserve4'))$('reserve4').onclick=()=>{issue({kind:'reserve'});inspect4(tab,true)};
 if($('move4'))$('move4').onclick=()=>issue({kind:'transfer',id:chosen[0]?.id});
 if($('lab4'))$('lab4').onclick=()=>{game.lab=game.clear=true;p.amber=p.jade=9999;p.faith=100;for(let u of game.own(me)){u.cool=u.follow=0;u.wind=null}inspect4(tab,true)};
 if($('spawn4'))['ally4','foe4'].forEach((id,s)=>$(id).onclick=()=>{let v=centers[game.snap(xy(view.x+(s?55:-55),view.y))],u=game.add(s,+$('spawn4').value,v.x,v.y);if(!s)pick([u])})
}

// Precompute independent formation paths during the gap before the next tick.
// Entries are advisory. A late or stale result cannot change an issued order.
const planFormation=(()=>{
 let worker,current,version,batch=0,disabled=false;
 return ids=>{
  if(disabled||!window.Worker||location.protocol==='file:'||document.querySelector('meta[http-equiv="Content-Security-Policy"]'))return;
  try{
   if(!worker){
    worker=new Worker('routes-worker.js?v=512');
    worker.onerror=()=>{disabled=true;worker.terminate()};
    worker.onmessage=({data})=>{
     if(current!==game||data.version!==batch||version!==game.version)return;
     for(const [key,path] of data.results)if(game.paths.size<2000)game.paths.set(key,path)
    }
   }
   const next=current!==game||version!==game.version;
   if(next){batch++;current=game;version=game.version}
   const chosen=new Set(ids),tasks=[];
   for(const u of game.people)if(u.goal&&ground(u)&&chosen.has(u.id)&&!u.lock){
    const from=cell(u),dest=cell(u.goal),f=game.free(u);
    if(game.walkable[f][dest]&&!game.paths.has((f*L+from)*L+dest))tasks.push([f,from,dest])
   }
   worker.postMessage({version:batch,walkable:next?game.walkable:null,tasks:tasks.slice(0,256)})
  }catch{disabled=true}
 }
})();
