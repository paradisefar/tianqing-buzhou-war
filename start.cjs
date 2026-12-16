/* 天倾 1v1 · 仅在可信局域网内手动运行。仅使用 Node.js 标准库。 */
'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const crypto=require('node:crypto'), os=require('node:os');
const {War,teams,maps,GAME_RATES,DEFAULT_RATE,DT}=require('./dist/v3/war.js');
const secret=()=>crypto.randomBytes(18).toString('hex');
const OFFLINE_MS=4500, RELEASE_MS=45000, COUNTDOWN=4000;
class Duel{
 constructor(map=0,left=0,right=1,mode=0){
   this.options={map,left,right,mode,fog:0,rate:DEFAULT_RATE};
   this.rate=DEFAULT_RATE;this.fraction=0;
   this.code=secret().slice(0,10);this.seats=[];this.round=0;this.game=null;
   this.next=0;this.revision=0
 }
 invalidate(){
   this.next=0;this.revision++;
   for(const p of this.seats)p.ready=false
 }
 // An unavailable seat never counts towards the countdown. A match keeps both
 // reservations indefinitely. Only unused pre/post-match seats may expire.
 maintain(now){
   const active=this.game&&this.game.over<0;
   for(const p of this.seats.slice()){
    if(now-p.at>(this.next?3200:OFFLINE_MS)&&!p.offline){p.offline=true;this.invalidate()}
    if(!active&&now-p.at>RELEASE_MS)this.release(p)
   }
 }
 touch(p,now){
   if(p.offline){p.offline=false;this.invalidate()}
   p.at=now
 }
 release(p){
   if(this.game?.over<0)return;
   if(p.side===0&&this.seats.length===2){
    [this.options.left,this.options.right]=[this.options.right,this.options.left]
   }
   this.seats=this.seats.filter(s=>s!==p);
   this.seats.forEach((s,i)=>{s.side=i;s.again=false;s.paused=false});
   this.game=null;this.invalidate()
 }
 join(room,token){
   if(room!==this.code)return {error:'房间号不正确，请使用终端里显示的完整网址。'};
   const now=Date.now();this.maintain(now);
   let seat=this.seats.find(p=>p.token===token);
   if(!seat){
    if(this.seats.length===2)return {error:'两席已满。请在原标签页重连，或等一位玩家退出大厅。'};
    seat={token:secret(),side:this.seats.length,again:false,paused:false,at:now,seq:0,notes:[],offline:false,ready:false};
    this.seats.push(seat);this.invalidate()
   }
   this.touch(seat,now);
   return {token:seat.token,side:seat.side,seq:seat.seq}
 }
 inRoom(p){return !this.game||this.game.over>=0&&p.again}
 canStart(){return this.seats.length===2&&this.seats.every(p=>this.inRoom(p)&&!p.offline)}
 setup(p,cmd){
   const o=this.options;
   if(cmd.kind==='ready'){
    if(cmd.on===false){p.ready=false;this.next=0}
    if(cmd.on===true&&this.canStart()&&cmd.revision===this.revision)p.ready=true;
    return
   }
   if(cmd.kind!=='pick')return;
   const key=cmd.key,v=cmd.value;
   let field;
   if(key==='faction'&&Number.isInteger(v)&&v>=0&&v<teams.length)field=p.side?'right':'left';
   else if(p.side===0&&(
     (key==='map'&&Number.isInteger(v)&&v>=0&&v<maps.length)||
     ((key==='mode'||key==='fog')&&(v===0||v===1))||
     (key==='rate'&&GAME_RATES.includes(v))
   ))field=key;
   if(field&&o[field]!==v){o[field]=v;this.invalidate()}
 }
 roomState(now){
   const o=this.options;
   return {map:o.map,mode:o.mode,fog:o.fog,rate:o.rate,revision:this.revision,
    seconds:this.next?Math.max(1,Math.ceil((this.next-now)/1000)):0,
    seats:this.seats.map(p=>({side:p.side,faction:p.side?o.right:o.left,
     ready:p.ready,online:!p.offline,here:this.inRoom(p)}))}
 }
 begin(now){
   this.round++;this.next=0;this.rate=this.options.rate;this.fraction=0;
   this.seats.forEach(p=>{p.again=p.paused=p.ready=false;p.notes=[]});
   const {left,right,map,mode,fog}=this.options;
   this.tape={lan:true,version:4,opt:[left,1,this.round*23,map,right,mode,fog],log:[]};this.game=new War(left,1,(txt,kind,side)=>{
    for(const p of this.seats)if(side===-1||side===p.side){
     p.notes.push([txt,kind]);if(p.notes.length>6)p.notes.shift()
    }
   },this.round*23,map,right,mode,!!fog)
 }
 waiting(now){
  if(this.seats.length<2)return '等待另一名玩家加入';
  if(this.seats.some(a=>a.offline||now-a.at>OFFLINE_MS))return '等待掉线的玩家重连';
  if(!this.game)return this.next?'开战倒计时 '+Math.max(1,Math.ceil((this.next-now)/1000)):'等待双方准备';
  if(this.seats.some(a=>a.paused))return '对战暂停';
  return ''
 }
 tick(now=Date.now()){
  this.maintain(now);
  if(!this.game){
   if(!this.canStart()||this.seats.some(p=>!p.ready)){this.next=0;return}
   if(!this.next)this.next=now+COUNTDOWN;
   if(now>=this.next)this.begin(now);
   return
  }
  if(this.waiting(now)||this.game.over!==-1)return;
  this.fraction+=this.rate;
  while(this.fraction>=1){this.fraction-=1;this.game.tick(0)}
 }
 act(p,cmd){
  if(!cmd)return;
  const g=this.game,s=p.side,k=cmd.kind;
  if(this.inRoom(p)){this.setup(p,cmd);return}
  if(g.over!==-1){
   // Each player can review the score at their own pace. Choosing a different
   // faction for the next round affects only the seat making the request.
   if(k==='again'){
    if(cmd.swap===true)this.options[s?'right':'left']=g.sides[1-s].f;
    p.again=true;p.paused=false;this.invalidate();
    if(this.seats.every(q=>q.again)){this.game=null;this.seats.forEach(q=>q.again=false)}
   }
   return
  }
  if(k==='speed'){
   if(s===0&&GAME_RATES.includes(cmd.value))this.rate=cmd.value;
   return
  }
  if(k==='pause'){p.paused=cmd.on===true;return}
  if(k==='surrender'){g.over=1-s;g.surrender=true;return}
  if(this.waiting(Date.now()))return;
  const msg=g.execute(s,cmd);
  if(msg)p.notes.push([msg,'warn']);else this.tape.log.push([g.frame,cmd,s])
 }
 snapshot(p,now=Date.now()){
   let g=this.game,waiting=this.waiting(now);
   let status={round:this.round,rate:this.rate,waiting,side:p.side,paused:p.paused,again:p.again,seq:p.seq};
   if(this.inRoom(p))return {...status,room:this.roomState(now)};
   const id=p.side,done=g.over>=0;
   const people=g.people.filter(e=>g.sees(id,e)).map(e=>{
    const own=e.s===id;
    const {s,k,f,x,y,hp,work,walking,face,carrying,hit,swing,wood,high,boost,guard,haste,structure,dir,shield,stun,dot,rent,powered}=e;
    return {lastD:e.lastD??null,wind:e.wind&& (own||g.visible(id,e.wind.pos))?{name:e.wind.name,end:e.wind.end,pos:e.wind.pos}:null,carrier:e.carrier?1:0,anchor:e.anchor&&(own||g.visible(id,e.anchor))?e.anchor:null,follow:own?e.follow||0:0,mark:own?e.mark||0:0,ward:e.ward||0,ore:own?e.ore:0,id:e.id,s,k,f,x:+x.toFixed(2),y:+y.toFixed(2),hp:Math.ceil(hp),work,walking,face,carrying,hit,swing,wood,high,boost,guard,haste,structure,dir,shield,stun,dot,rent,powered,seen:[true,true],q:own?e.q:[],...(own?{link:e.link,cool:e.cool,goal:e.goal,orders:e.orders,rally:e.rally,mine:e.mine,lock:e.lock}:{})}
   });
   const sides=g.sides.map(u=>{
    let {s,f,hq,hold,jade,amber,faith,kills,tech,harvest,gems,lost,trained,actions,skillUsed,stock,stockMax,on,concd,shrines,links,molts}=u;
    return {tree:s===id||done?u.tree:[],reserve:s===id?u.reserve:0,s,f,hold,hq:{x:hq.x,y:hq.y,id:hq.id},...(s===id||done?{jade,amber,faith,kills,tech,harvest,gems,lost,trained,actions,skillUsed,stock,stockMax,on,concd,shrines,links,molts}:{tech:[0,0,0,0,0,0,0]}),beacons:s===id?u.beacons:[]}
   });
   return {...status,frame:g.frame,tape:done?{...this.tape,winner:g.over,frames:g.frame,surrender:!!g.surrender}:null,fields:g.fields.filter(z=>z.s===id||!z.private&&g.visible(id,z)&&(!z.b||g.visible(id,z.b))).map(({x,y,s,b,r,tag,end,from,color})=>({x,y,s,b,r,tag,end,from,color})),notes:p.notes.splice(0),people,sides,over:g.over,seal:g.seal,surrender:!!g.surrender,time:g.time,flood:g.flood,until:g.until,fx:g.fx.filter(e=>g.visible(id,e)&&(e.tx==null||g.visible(id,{x:e.tx,y:e.ty}))),
    map:g.map,mode:g.mode,fog:Number(g.clear),blocks:g.blocks,stats:done?g.stats:[],events:done?g.events:[],
    fords:g.fords,mines:g.mines.map(m=>g.visible(id,m)?m:{...m,left:-1,n:0}),rites:g.rites.filter(z=>g.visible(id,z))}
 }
 sync(data){
  const now=Date.now();this.maintain(now);
  const p=this.seats.find(a=>a.token===data.token);
  if(!p)return {error:'没有有效席位，请使用房主提供的链接重新加入。'};
  this.touch(p,now);
  if(Array.isArray(data.actions))for(const a of data.actions.slice(0,40)){
   if(!a||a.seq!==p.seq+1)continue;
   p.seq=a.seq;
   if(a.round!==this.round)continue;
   if(a.kind==='leaveRoom'&&this.inRoom(p)){
    this.release(p);return {leftRoom:true,seq:p.seq}
   }
   this.act(p,a)
  }
  return this.snapshot(p)
 }
}
function server(duel){
 const assets=path.join(__dirname,'dist','v3');
 const files=new Set(fs.readdirSync(assets).filter(f=>/\.(html|webp|js|css)$/.test(f)).concat(fs.readdirSync(path.join(assets,'art')).filter(f=>f.endsWith('.webp')).map(f=>'art/'+f)));
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp'};
 return http.createServer({maxHeaderSize:8192,requestTimeout:9000},(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'");
  if(req.method==='GET'){
   const pathname=req.url.split('?',1)[0];
   const f=pathname==='/'?'index.html':pathname.slice(1);
   if(!files.has(f))return res.writeHead(404).end();
   res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-cache'});return fs.createReadStream(path.join(assets,f)).pipe(res)
  }
  if(req.method!=='POST'||!['/join','/sync'].includes(req.url)||req.headers['content-type']!=='application/json'||(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return res.writeHead(403).end();
  let body='';req.setEncoding('utf8');
  req.on('data',part=>{body+=part;if(body.length>32000)req.destroy()});
  req.on('end',()=>{
   try{
    let o=JSON.parse(body);
    if(!o||typeof o!=='object')throw Error();
    const data=req.url==='/join'?duel.join(o.room,o.token):duel.sync(o);
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))
   }catch{res.writeHead(400).end()}
  })
 })
}
module.exports={Duel,server,launch};
if(require.main===module)launch();
function launch(){
 const option=(i,d,max=2)=>{let x=Number(process.argv[i]);return x>=0&&x<=max&&Number.isInteger(x)?x:d};
 let room=new Duel(option(2,0),option(3,0),option(4,1),option(5,0,1)),app=server(room);

 app.on('error',err=>{console.log('无法启动房间：'+err.message);process.exitCode=1});
 app.listen(0,'0.0.0.0',()=>{
  const port=app.address().port;
  console.log('\n天倾 · 山海拓疆   v3 开发版   |   局域网双人大厅\n');
  console.log('请先在本机打开，点击「加入对战」成为房主  http://127.0.0.1:'+port+'/#'+room.code);
  console.log('同一局域网的朋友打开以下地址加入');
  let addresses=[];
  try{addresses=Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal).map(a=>a.address)}catch{}
  if(!addresses.length)console.log('   无法自动读取本机地址。把上方网址中的 127.0.0.1 换成房主的局域网 IPv4，保留端口和房间号。');
  for(let ip of addresses)console.log('   http://'+ip+':'+port+'/#'+room.code);
  console.log('\n双方在网页里各选种族，房主设置地图、胜法、视野和速度。双方准备后倒计时开战。\n仅向一起玩的朋友提供本次房间地址。按 Ctrl+C 关闭房间。');
  setInterval(()=>room.tick(),1000*DT)
 })
}
