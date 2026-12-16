'use strict';
/* Offline games keep the standard client. Network sessions receive authoritative snapshots. */
localGame=location.protocol==='http:'&&/^#[a-f0-9]{10}$/.test(location.hash);
const net={round:0,seq:0,pending:[],room:null,busy:false,timer:0,waiting:'',active:false,fail:0,lastFrame:0,token:''};
function send(kind,data={}){
 if(!net.active||net.pending.length>30)return;
 net.pending.push({seq:++net.seq,kind,round:net.round,...data})
}
async function request(endpoint,body){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),3500);
 try{
  let res=await fetch('/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctrl.signal});
  if(!res.ok)throw Error('房间未响应');return await res.json()
 }finally{clearTimeout(timer)}
}
function lobby(title,text,retry=false){
 showDialog('lobby',title,'<p class="lore" id="netInfo"></p>'+(retry?'<button class="red" id="tryJoin">重新加入</button><button class="quiet" id="backHome">返回主界面</button>':''),true);
 $('closePanel').hidden=true;$('netInfo').innerText=text;
 if(retry){
  $('tryJoin').onclick=joinDuel;
  $('backHome').onclick=leaveHome
 }
}
const seatKey='seat'+location.hash.slice(1);
function storedSeat(value){
 try{
  if(value===undefined)return sessionStorage.getItem(seatKey);
  if(value)sessionStorage.setItem(seatKey,value);else sessionStorage.removeItem(seatKey)
 }catch{} // The lobby remains playable with browser storage turned off.
}
function leaveHome(){
 clearTimeout(net.timer);
 net.active=false;net.token='';net.room=null;net.pending=[];net.round=net.seq=0;net.fail=0;
 $('begin').disabled=false;home()
}
async function joinDuel(){
 const room=location.hash.slice(1);
 $('begin').disabled=true;
 lobby('局域网对战','正在连接房间…');
 try{
  const m=await request('join',{room,token:storedSeat()});
  if(m.error){lobby('无法加入',m.error,true);return}
  net.side=m.side;net.token=m.token;net.seq=m.seq;net.active=true;
  storedSeat(m.token);poll()
 }catch{lobby('无法连接','请确认房主的终端仍在运行，使用本次房间的完整链接加入。',true)}
}
async function poll(){
 if(!net.active)return;
 net.busy=true;
 const then=performance.now(),sent=net.pending.slice();
 let st;
 try{
  st=await request('sync',{token:net.token,actions:sent})
 }catch{
  if(++net.fail===2){net.waiting='网络中断';lobby('重新连接中','请保持房主的终端打开。连接恢复后将继续。')}
 }finally{net.busy=false}
 if(st){
  if(st.leftRoom||st.error&&sent.some(c=>c.kind==='leaveRoom')){storedSeat(null);leaveHome();return}
  if(st.error){
   storedSeat(null);leaveHome();lobby('席位已释放',st.error,true);return
  }
  net.pending=net.pending.filter(a=>a.seq>st.seq);net.fail=0;applySnapshot(st)
 }
 const delay=net.fail?750:net.pending.length?12:playing?70:240;
 net.timer=setTimeout(poll,Math.max(12,delay-(performance.now()-then)))
}
const roomKeys=['faction','map',null,null,'mode','fog','rate'];
function roomCommand(kind,params={}){
 if(!net.room||net.fail>=2)return;
 send(kind,params);
 updateRoom(net.room);
 if(!net.busy){clearTimeout(net.timer);net.timer=setTimeout(poll,0)}
}
function showRoom(){
 playing=false;chosen=[];game=null;pointer=hovered=drag=null;
 $('scene').hidden=false;$('home').hidden=true;$('play').hidden=true;
 const seats=[0,1].map(i=>'<div class="seat" id="seat'+i+'"><div><small id="role'+i+'"></small><b id="seatName'+i+'"></b></div><span id="seatState'+i+'"></span></div>');
 const banner='<div class="duellists">'+seats[0]+'<i aria-hidden="true">战</i>'+seats[1]+'</div>';
 const controls='<div class="roomChoices"><section><div class="roomHead"><b>我的种族</b><small>双方可选同族</small></div>'+clanCards()+'</section>'+
   '<section><div class="roomHead"><b>对战地图</b><small id="ruleOwner"></small></div>'+mapCards()+'</section></div>'+
   '<div class="opts">'+ruleRow('胜法',4,winChoices)+ruleRow('视野',5,fogChoices)+ruleRow('速度',6,GAME_RATES.map(v=>v+'×'))+'</div>';
 const footer='<div class="roomFoot"><button id="depart">退出房间</button><p id="roomHint" role="status"></p><button id="readyUp" class="red">准备</button></div>';
 showDialog('room','局域网对战',banner+controls+footer);
 $('panel').classList.add('netRoom');$('closePanel').hidden=true;
 previewFields();
 let prev='';
 for(const b of $('panel').querySelectorAll('[data-pick]')){
  const k=+b.dataset.pick,v=+b.dataset.v;
  b.onclick=()=>{
   if(b.getAttribute('aria-pressed')==='true')return;
   roomCommand('pick',{key:roomKeys[k],value:k===6?GAME_RATES[v]:v});
   tone(pitch[3])
  }
 }
 $('depart').onclick=()=>roomCommand('leaveRoom');
 $('readyUp').onclick=()=>{
  const room=net.room;
  roomCommand('ready',{on:!room.seats[net.side].ready,revision:room.revision});
  tone(pitch[4])
 };
 net.drawRoom=(r)=>{
  const mine=net.side,host=mine===0,us=r.seats[mine],other=r.seats[1-mine];
  const stamp=JSON.stringify([mine,r,net.pending]);
  if(stamp===prev)return;
  prev=stamp;
  const edits=net.pending.filter(a=>a.kind==='pick');
  const shown={...r,faction:us.faction};
  for(const a of edits)shown[a.key]=a.value;
  const picks=[shown.faction,shown.map,0,0,shown.mode,shown.fog,GAME_RATES.indexOf(shown.rate)];
  for(let i=0;i<2;i++){
   const seat=r.seats[i],you=i===mine,box=$('seat'+i);
   const f=you?shown.faction:seat?.faction;
   const ready=seat?.ready&&!edits.length;
   box.classList.toggle('mine',you);box.classList.toggle('isReady',!!ready);
   $('role'+i).textContent=(you?'我方':'对手')+(i?' · 右岸':' · 左岸 · 房主');
   $('seatName'+i).textContent=seat?teams[f]:'等待加入';
   $('seatName'+i).style.color=seat?paint[f]:'';
   $('seatState'+i).textContent=!seat?'空席':!seat.online?'离线':!seat.here?'结算中':ready?'已准备':'未准备'
  }
  for(const b of $('panel').querySelectorAll('[data-pick]')){
   const k=+b.dataset.pick;
   b.disabled=k!==0&&!host;
   b.setAttribute('aria-pressed',picks[k]===+b.dataset.v)
  }
  describeChoices(shown.faction,shown.map);
  $('ruleOwner').textContent=host?'你是房主，可调整地图与规则':'地图与规则由房主设置';
  const readyButton=$('readyUp'),cancel=us.ready,online=other&&other.online&&other.here;
  const sending=net.pending.some(a=>a.kind==='ready'||a.kind==='leaveRoom');
  readyButton.disabled=!online||!!edits.length||sending;
  readyButton.classList.toggle('cancelReady',cancel);
  readyButton.textContent=cancel?'取消准备':'准备';
  $('depart').disabled=sending;
  const notice=$('roomHint');
  const counting=r.seconds&&!edits.length;
  notice.classList.toggle('counting',!!counting);
  notice.textContent=!other?'等待对手加入，可先选择种族':!other.online?'等待对手重新连接':!other.here?'对手正在查看上局战绩':edits.length?'正在同步设置…':counting?r.seconds+' 秒后开战':cancel?'已准备，等待对手':other.ready?'对手已准备，等你确认':'双方准备后开战，改动设置需重新准备'
 };
 chime([2,3])
}
function updateRoom(r){
 if(dialog!=='room')showRoom();
 net.drawRoom(r)
}
function applySnapshot(st){
 net.waiting=st.waiting;
 net.side=st.side;
 if(st.room){
  net.round=st.round;net.room=st.room;updateRoom(st.room);return
 }
 if(!st.people)return;
 let fresh=!playing||st.round!==net.round;
 net.room=null;
 if(fresh){
  net.round=st.round;me=st.side;faction=st.sides[me].f;opponent=st.sides[1-me].f;mapID=st.map;modeID=st.mode;fogID=st.fog;
  startGame();chosen=[];
 }
 if(st.rate!==rate)displayRate(st.rate,!fresh);
 const g=game,now=performance.now();
 let old=fresh?new Map():new Map(g.people.map(e=>[e.id,e]));
 g.people=st.people.map(row=>{
   let {id,s,k,f}=row;
   let [max,speed,atk,range,period,cost,sec,pop,r,w]=kinds[f][k];
   let obj=old.get(id)||{id,s,k,f,max,speed,atk,range,period,sight:kinds[f][k][12],trait:traits[f][k],pop:f===1&&k===1?1:pop,r,w};
   return Object.assign(obj,row)
  });
 const byId=new Map(g.people.map(e=>[e.id,e]));
 for(let [id,e] of old)if(!byId.has(id))e.hp=0;
 for(let p of st.sides)p.hq=byId.get(p.hq.id)||{...p.hq,hp:0,max:kinds[p.f][4][0]};
 let diff=g.blocks.some((b,i)=>!!b.hp!==!!st.blocks[i].hp);
 for(let key of ['fields','frame','sides','mines','fords','rites','over','seal','flood','time','until','surrender','fx','blocks','stats','events'])g[key]=st[key];
 let key=g.people.filter(e=>e.structure).map(e=>e.id).join(',');if(diff||g.buildKey!==key){g.initNav();g.buildKey=key}
 if(fresh){centerHome();pick(g.army(me));$('hint').hidden=false;$('hint').innerText='你在'+(me?'右':'左')+'侧 · 点据点进军，先占者获得额外神力';begun=now}
 if(st.over>=0){
  if(dialog!=='over'||fresh){
   refresh();render();ending();$('quit').hidden=true;
   if(st.tape){$('replay').hidden=false;$('replay').textContent='另页复盘';$('replay').onclick=()=>{localStorage.setItem('tq04dev2',JSON.stringify(st.tape));window.open('/?replay=1','_blank','noopener')}}
   $('rematch').innerText='返回大厅';$('change').innerText='改用对方种族回大厅';
   const again=swap=>{send('again',{swap});$('rematch').disabled=$('change').disabled=true};
   $('rematch').onclick=()=>again(false);$('change').onclick=()=>again(true)
  }
  return
 }
 if(st.waiting&&!st.paused){
  const msg=st.waiting+'\n'+teams[faction]+' · '+(net.side?'右岸':'左岸');
  if(dialog!=='lobby')lobby(st.waiting==='对战暂停'?'对手暂停了游戏':'局域网对战',msg);
  else if($('netInfo').innerText!==msg)$('netInfo').innerText=msg
 }else if(dialog==='lobby')hidePanel();
 if(st.paused&&!dialog&&net.pending.length===0)pause();
 for(let [txt,kind] of st.notes)notify(txt,kind);
 net.lastFrame=now
}
if(localGame){
 document.title='天倾 · 局域网对战 v3 开发版';
 $('watch').hidden=true;
 $('begin').innerText='加入对战';$('begin').onclick=joinDuel;
 el('.version').innerText='局域网双人对战  /  v3 开发版';
 const originalPause=pause;
 pause=function(){
  if(!playing||game.over!==-1||dialog==='lobby')return;
  send('pause',{on:true});originalPause();$('again').hidden=true;
  el('#panel .lore').innerText=teams[faction]+' · 局域网对战 · '+clock(game.time);
  $('leave').innerText='认负';
  $('leave').onclick=()=>{showDialog('exit','确认认负','<p class="lore">认负后，对方将赢得本局。</p><button id="yes" class="red">确认认负</button><button class="quiet" id="no">取消</button>',true);$('yes').onclick=()=>send('surrender');$('no').onclick=pause}
 };
 $('pauseGame').onclick=pause;
 let oldHide=hidePanel;
 hidePanel=function(){if(dialog==='pause')send('pause',{on:false});oldHide()};
 const oldClose=closeDialog;
 closeDialog=function(){if(dialog!=='lobby'&&dialog!=='room')oldClose()};

}

// Only a static host publishes the sibling v0.2 directory.
if(!localGame){
 const classic=$('classic');
 if(!location.pathname.endsWith('/v3/')&&!location.pathname.endsWith('/v3/index.html'))classic.hidden=true;
 else classic.search=location.search;
}
if(!localGame&&location.search==='?replay=1'&&lastGame.lan)startGame(lastGame);
