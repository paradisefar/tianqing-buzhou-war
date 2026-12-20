'use strict';
/* Offline games keep the standard client. Network sessions receive authoritative snapshots. */
localGame=location.protocol==='http:'&&/^#[a-f0-9]{10}$/.test(location.hash);
const net={transport:null,epoch:0,round:0,seq:0,pending:[],room:null,busy:false,timer:0,waiting:'',active:false,fail:0,lastFrame:0,token:''};
// Only a deliberate Create or Join opens the signalling connection.
const lanSession=localGame;
const invitation=()=>location.hash.match(/^#duel=([a-f0-9]{10})$/i)?.[1].toUpperCase()||'';
function roomName(){return net.transport?'联网对战':'局域网对战'}
function openInternet(code='',error=''){
 showDialog('friends','联网对战',
  '<p class="onlineSub">双人对决　·　创建房间，邀请好友一同出战</p>'+
  (cloudEndpoint?'<button class="red" id="openRoom">创建云端房间</button><button id="peerRoom" class="quiet">好友直连</button>':'<button class="red" id="openRoom">创建房间</button>')+
  '<div class="onlineOr">或输入房间码</div>'+
  '<form class="joinOnline"><input id="guestCode" aria-label="房间码" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="300" placeholder="房间码或邀请链接"><button type="submit" id="enterRoom">加入房间</button></form>'+
  '<p id="netError" role="alert"></p>'+
  '<div class="onlineNote">'+(cloudEndpoint?'云端房间由上海服务器裁决，断线后有 60 秒重连时间。<br>':'')+'好友直连使用 PeerJS 和 WebRTC，对手可能看到你的网络地址，房主离开即解散。</div>',true);
 $('panel').classList.add('friendsPanel');
 $('guestCode').value=code;
 $('netError').textContent=error;
 $('openRoom').onclick=()=>cloudEndpoint?joinCloud(true):startInternet(true);
 if($('peerRoom'))$('peerRoom').onclick=()=>startInternet(true);
 el('.joinOnline').onsubmit=e=>{
  e.preventDefault();
  const text=$('guestCode').value.trim().toUpperCase();
  const room=text.match(/(?:^|#DUEL=)([A-F0-9]{10})$/)?.[1];
  if(!room){$('netError').textContent='请填写完整的 10 位房间码或邀请链接。';$('guestCode').focus();return}
  if(room.startsWith('C'))joinCloud(false,room);else startInternet(false,room)
 };
 if(code)$('enterRoom').focus()
}
function loadNetScript(src){
 return new Promise((ok,fail)=>{
  const script=document.createElement('script');
  script.src=src+'?v=511';script.onload=ok;script.onerror=()=>{script.remove();fail(Error('联机组件未加载，请刷新后重试。'))};
  document.head.append(script)
 })
}
function connectionNote(text){
 lobby('联网对战',text);
 const back=document.createElement('button');
 back.className='quiet';back.textContent='退出连接';back.id='abortJoin';
 back.onclick=leaveHome;$('panel').append(back)
}
async function startInternet(host,code=''){
 if(!window.isSecureContext||!window.RTCPeerConnection||!window.Worker||!crypto.subtle){
  openInternet(code,'请用支持 WebRTC 的浏览器打开 HTTPS 游戏链接。');return
 }
 const attempt=++net.epoch;
 connectionNote(host?'正在创建房间…':'正在连接房主…');
 try{
  if(!window.Peer)await loadNetScript('peerjs.min.js');
  if(!window.InternetRoom)await loadNetScript('online.js');
  if(attempt!==net.epoch)return;
  if(host)code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  if(host&&code.startsWith('C'))code='B'+code.slice(1);
  const room=net.transport=new InternetRoom(code,host);
  await room.start();
  if(attempt!==net.epoch)return;
  const seat=await room.request('join',{room:code,token:host?null:storedSeat()});
  if(attempt!==net.epoch)return;
  if(seat.error)throw Error(seat.error);
  Rules51.seat(seat.balance);net.side=seat.side;net.token=seat.token;net.seq=seat.seq;net.active=true;
  if(!host){
   storedSeat(seat.token);
   history.replaceState(null,'',location.pathname+location.search+'#duel='+code)
  }else if(invitation())history.replaceState(null,'',location.pathname+location.search);
  localGame=true;poll()
 }catch(err){
  if(attempt!==net.epoch)return;
  leaveHome();
  openInternet(host?'':code,err.message||'无法建立房间连接。')
 }
}
function inviteBar(){
 const room=net.transport;
 if(!room)return;
 const url=new URL(location.href);
 url.search='';url.hash='duel='+room.code;
 const bar=document.createElement('div');bar.className='inviteBar';
 bar.innerHTML='<span>房间码</span><b id="privateCode"></b><button id="inviteLink">复制邀请链接</button><span id="netPing"></span>';
 $('panelTitle').after(bar);
 $('privateCode').textContent=room.code;
 $('inviteLink').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(url.href);
   if(net.transport!==room||!$('inviteLink'))return;
   $('inviteLink').textContent='已复制';
   setTimeout(()=>{if($('inviteLink'))$('inviteLink').textContent='复制邀请链接'},2000)
  }catch{
   let field=$('inviteText');
   if(!field){field=document.createElement('input');field.id='inviteText';field.readOnly=true;field.setAttribute('aria-label','选择邀请链接并复制');bar.after(field)}
   field.value=url.href;field.select()
  }
 }
}
function send(kind,data={}){
 if(!net.active||net.pending.length>30)return;
 net.pending.push({seq:++net.seq,kind,round:net.round,...data});
 if(net.transport?.push){net.transport.flush();return}
 if(net.transport&&!net.busy&&!net.fail){
  clearTimeout(net.timer);net.timer=setTimeout(poll,0)
 }
}
async function request(endpoint,body){
 if(net.transport)return net.transport.request(endpoint,body);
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

function storedSeat(value){
 const seatKey=net.transport?'tq51-seat-'+net.transport.code:'seat'+location.hash.slice(1);
 try{
  if(value===undefined)return sessionStorage.getItem(seatKey);
  if(value)sessionStorage.setItem(seatKey,value);else sessionStorage.removeItem(seatKey)
 }catch{} // The lobby remains playable with browser storage turned off.
}
function leaveHome(){
 clearTimeout(net.timer);net.epoch++;net.busy=false;net.waiting='';
 if(net.transport){
  net.transport.close();net.transport=null;
  if(invitation())history.replaceState(null,'',location.pathname+location.search);
 }
 localGame=lanSession;me=0;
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
 if(!net.active||net.busy||net.transport?.push)return;
 net.busy=true;
 const epoch=net.epoch,then=performance.now(),sent=net.pending.slice();
 let st;
 try{
  st=await request('sync',{token:net.token,actions:sent})
 }catch{
  if(epoch!==net.epoch)return;
  if(++net.fail===2){
   net.waiting='网络中断';
   if(net.transport)connectionNote(net.transport.failure||'连接暂时中断，正尝试重连。请确认房主仍在线。');
   else lobby('重新连接中','请保持房主的终端打开。连接恢复后将继续。')
  }
 }finally{if(epoch===net.epoch)net.busy=false}
 if(epoch!==net.epoch)return;
 if(st){
  if(st.leftRoom||st.error&&sent.some(c=>c.kind==='leaveRoom')){storedSeat(null);leaveHome();return}
  if(st.error){
   const code=net.transport?.code;
   storedSeat(null);leaveHome();
   if(code)openInternet(code,st.error);else lobby('席位已释放',st.error,true);
   return
  }
  net.pending=net.pending.filter(a=>a.seq>st.seq);net.fail=0;applySnapshot(st)
 }
 const delay=net.fail?1000:net.pending.length?12:playing&&game?.over<0?70:240;
 clearTimeout(net.timer);net.timer=setTimeout(poll,Math.max(12,delay-(performance.now()-then)))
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
 showDialog('room',roomName(),banner+controls+footer);inviteBar();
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
 if(net.transport?.host)$('depart').textContent='解散房间';
 $('depart').onclick=()=>{
  if(!net.transport?.host)return roomCommand('leaveRoom');
  if(net.transport.push)net.transport.post({op:'close'});
  leaveHome()
 };
 $('readyUp').onclick=()=>{
  const room=net.room;
  roomCommand('ready',{on:!room.seats[net.side].ready,revision:room.revision});
  tone(pitch[4])
 };
 net.drawRoom=(r)=>{
  const mine=net.side,host=mine===0,us=r.seats[mine],other=r.seats[1-mine];
  const stamp=JSON.stringify([mine,r,net.pending]);
  if($('netPing'))$('netPing').textContent=net.transport.push?'云端 '+net.transport.latency+' ms':net.transport.host?'房主在线':net.transport.latency+' ms';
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
 if(net.transport?.push)game.netGap=Math.min(45,net.transport.jitter*1.4);
 if(st.rate!==rate)displayRate(st.rate,!fresh);
 const g=game,now=performance.now();
 const old=g.viewIndex5||new Map(),byId=g.spareIndex5||new Map();
 byId.clear();
 g.people=st.people.map(row=>{
   let {id,s,k,f}=row;
   let [max,speed,atk,range,period,cost,sec,pop,r,w]=kinds[f][k];
   let obj=old.get(id)||{id,s,k,f,max,speed,atk,range,period,sight:kinds[f][k][12],trait:traits[f][k],pop:f===1&&k===1?pop/2:pop,r,w};
   byId.set(id,obj);return Object.assign(obj,row)
  });
 g.viewIndex5=byId;g.spareIndex5=old;
 for(let [id,e] of old)if(!byId.has(id))e.hp=0;
 for(let p of st.sides)p.hq=byId.get(p.hq.id)||{...p.hq,hp:0,max:kinds[p.f][4][0]};
 let diff=g.blocks.some((b,i)=>!!b.hp!==!!st.blocks[i].hp);
 for(let key of ['acknowledged','fields','frame','sides','mines','fords','rites','over','seal','flood','time','until','surrender','fx','blocks','stats','events'])g[key]=st[key];
 let key=g.people.filter(e=>e.structure).map(e=>e.id).join(',');if(diff||g.buildKey!==key){g.initNav();g.buildKey=key}
 if(fresh){centerHome();pick(g.army(me));$('hint').hidden=false;$('hint').innerText='你在'+(me?'右':'左')+'侧 · 点据点进军，先占者获得额外神力';begun=now}
 if(st.over>=0){
  if(dialog!=='over'||fresh){
   refresh();render();ending();$('quit').hidden=true;
   if(st.tape){$('replay').hidden=false;$('replay').textContent='另页复盘';$('replay').onclick=()=>{localStorage.setItem('tq51-film',JSON.stringify(st.tape));window.open(location.pathname+'?replay=1','_blank','noopener')}}
   $('rematch').innerText='返回大厅';$('change').innerText='改用对方种族回大厅';
   const again=swap=>{send('again',{swap});$('rematch').disabled=$('change').disabled=true};
   $('rematch').onclick=()=>again(false);$('change').onclick=()=>again(true)
  }
  return
 }
 if(st.waiting&&!st.paused){
  const msg=st.waiting+'\n'+teams[faction]+' · '+(net.side?'右岸':'左岸');
  if(dialog!=='lobby'){
   if(net.transport&&st.waiting.includes('重连'))connectionNote(msg+' · 掉线 60 秒判负');
   else lobby(st.waiting==='对战暂停'?'对手暂停了游戏':roomName(),msg)
  }
  else if($('netInfo').innerText!==msg)$('netInfo').innerText=msg
 }else if(dialog==='lobby')hidePanel();
 if(st.paused&&!dialog&&net.pending.length===0)pause();
 for(let [txt,kind] of st.notes)notify(txt,kind);
 net.lastFrame=now
}
if(localGame){
 document.title='天倾 · 局域网对战 v5.1 开发版';
 $('watch').hidden=true;
 $('begin').innerText='加入对战';$('begin').onclick=joinDuel;
 el('.version').innerText='局域网双人对战  /  v5.1 开发版';
}
{
 const originalPause=pause;
 pause=function(){
  if(!localGame)return originalPause();
  if(!playing||game.over!==-1||dialog==='lobby')return;
  send('pause',{on:true});originalPause();$('again').hidden=true;
  el('#panel .lore').innerText=teams[faction]+' · '+roomName()+' · '+clock(game.time);
  $('leave').innerText='认负';
  $('leave').onclick=()=>{showDialog('exit','确认认负','<p class="lore">认负后，对方将赢得本局。</p><button id="yes" class="red">确认认负</button><button class="quiet" id="no">取消</button>',true);$('yes').onclick=()=>send('surrender');$('no').onclick=pause}
 };
 $('pauseGame').onclick=pause;
 let oldHide=hidePanel;
 hidePanel=function(){if(localGame&&dialog==='pause')send('pause',{on:false});oldHide()};
 const oldClose=closeDialog;
 closeDialog=function(){if(dialog!=='lobby'&&dialog!=='room')oldClose()};

}

// Only a static host publishes the sibling v0.2 directory.
if(!localGame){
 const classic=$('classic');
 if(!location.pathname.endsWith('/v51/')&&!location.pathname.endsWith('/v51/index.html'))classic.hidden=true;
 else classic.search=location.search;
}
if($('online')){
 $('online').hidden=localGame||location.protocol==='file:';
 $('online').onclick=()=>openInternet(invitation())
}
window.addEventListener('pagehide',()=>net.transport?.close());
if(!localGame&&location.search==='?replay=1'&&lastGame.lan)startGame(lastGame);
else if(!localGame&&invitation())openInternet(invitation());

if(Rules51.entry&&!localGame&&!Rules51.entry.opts?.home){
 const entry=Rules51.entry;
 const banner=document.createElement('div');
 banner.style.cssText='position:fixed;z-index:490;left:50%;top:0;transform:translateX(-50%);color:#ffe3a6;background:#18332fe6;border-radius:0 0 10px 10px;font-size:11px;padding:3px 12px;pointer-events:none';
 banner.textContent='工坊试玩 · 未发布';document.body.append(banner);
 try{
  const o=entry.opts?Trial51.check(entry.opts):null,arena=o&&o.mode!=='ai';
  if(o){mapID=o.map;faction=Math.floor(o.left/100);opponent=Math.floor(o.right/100)}
  else{faction=[0,1,2].includes(entry.f)?entry.f:0;opponent=(faction+1)%3}
  fogID=arena?1:0;difficulty=1;modeID=1;
  if(arena){Trial51.count(o.left,o);Trial51.count(o.right,o)}
  startGame(null,!!arena,false,arena?o:null)
 }catch(e){banner.textContent=e.message}
}
