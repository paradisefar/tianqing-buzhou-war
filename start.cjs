/* 天倾 1v1 · 仅在可信局域网内手动运行。仅使用 Node.js 标准库。 */
'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const os=require('node:os');
const {DT}=require('./dist/v51/war.js');
const Duel=require('./dist/v51/authority.js');
function server(duel){
 const assets=path.join(__dirname,'dist','v51');
 const files=new Set(fs.readdirSync(assets).filter(f=>/\.(html|webp|js|css)$/.test(f)).concat(fs.readdirSync(path.join(assets,'art')).filter(f=>/\.(webp|svg|png|jpg)$/.test(f)).map(f=>'art/'+f)));
 for(const fn of fs.readdirSync(path.join(assets,'pbr')))if(/\.(ktx2|png|wasm|js)$/.test(fn))files.add('pbr/'+fn);
 const mime={'.ktx2':'image/ktx2','.wasm':'application/wasm','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'};
 return http.createServer({maxHeaderSize:8192,requestTimeout:9000},(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; frame-ancestors 'none'");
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
 let room=new Duel(option(2,0,7),option(3,0),option(4,1),option(5,0,1)),app=server(room);

 app.on('error',err=>{console.log('无法启动房间：'+err.message);process.exitCode=1});
 app.listen(0,'0.0.0.0',()=>{
  const port=app.address().port;
  console.log('\n天倾 · 山海拓疆   v5.1 先行版   |   局域网双人大厅\n');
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
