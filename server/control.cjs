'use strict';
// One writer per instance. Each committed document is immutable. A rollback
// appends another version so an existing room never changes underneath players.
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const B=require(fs.existsSync(__dirname+'/war.js')?'./war.js':'../dist/v51/war.js').TQBalance;
const genesis={id:0,at:0,values:{},from:0,kind:'base',note:'v5.1 初始规则'};
function fail(message,status=400){throw Object.assign(Error(message),{status})}
function validateVersion(v){
 if(!Number.isSafeInteger(v?.id)||v.id<0)throw Error('规则版本无效');
 return {...v,values:B.validate(v.values)}
}
function store(){
 if(process.env.TQ_PUBLISH==='1'&&process.env.TQ_LOCAL==='1')return require('./publisher.cjs').publishStore();
 if(process.env.TQ_DATABASE){
  const {TQ_DATABASE:env,TQ_DB_PROOF:proof,TQ_PUBLIC_KEY:key}=process.env;
  if(!/^[a-z0-9-]+$/.test(env)||!proof||proof.length<40||!key)throw Error('Missing CloudBase settings');
  const url='https://'+env+'.api.tcloudbasegateway.com/v1/rdb/rest/rpc/tq_studio_api';
  async function query(op,seq=0,entry=null){
   const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
    headers:{'Content-Type':'application/json',apikey:key,Authorization:'Bearer '+key},
    body:JSON.stringify({proof,op,seq,entry})});
   if(!res.ok)throw Object.assign(Error('PG access failed'),{code:'DB_'+res.status});
   return res.json()
  }
  return {
   async history(){const a=await query('history');if(!Array.isArray(a))throw Error('Invalid history');return a},
   async read(id){return query('read',id)},
   async add(v){const r=await query('add',v.id,v);if(r?.id!==v.id)throw Error('Insert unconfirmed')}
  }
 }
 const dir=process.env.TQ_DATA;
 if(!dir)return {history:async()=>[],read:async()=>null,add:async()=>fail('未连接持久存储',503)};
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=id=>path.join(dir,'v'+id+'.json');
 const read=id=>fs.existsSync(file(id))?JSON.parse(fs.readFileSync(file(id),'utf8')):null;
 return {history:async()=>fs.readdirSync(dir).filter(n=>/^v\d+\.json$/.test(n)).map(n=>Number(n.slice(1,-5))).sort((a,b)=>b-a).slice(0,100).map(read),
  read:async id=>read(id),
  async add(v){
   const tmp=file(v.id)+'.'+crypto.randomUUID();
   fs.writeFileSync(tmp,JSON.stringify(v),{flag:'wx',mode:0o600,flush:true});
   try{fs.linkSync(tmp,file(v.id))}finally{fs.unlinkSync(tmp)}
  }}
}
function publicRecord(r){return {id:r.id,values:r.values}}
function summary(r){return {id:r.id,at:r.at,from:r.from,kind:r.kind,note:r.note,count:r.count??Object.keys(r.values).length}}
function api(options={}){
 const db=options.db||store(),tokens=new Map(),attempts=new Map();
 const hash=options.hash||process.env.TQ_ADMIN_HASH||'';
 const ready=(async()=>{for(let i=0;;i++){
  try{const list=await db.history();current=validateVersion(list[0]||genesis);return}
  catch(err){if(!process.env.TQ_DATABASE||i>=3)throw err;await new Promise(resolve=>setTimeout(resolve,500*(i+1)))}
 }})();
 let current,locked=false;
 const sessionMs=4*3600000;
 const digest=a=>crypto.createHash('sha256').update(a).digest('hex');
 function login(key,ip){
  const now=Date.now();
  for(const [token,expires] of tokens)if(expires<=now)tokens.delete(token);
  for(const [id,row] of attempts)if(row.until<now)attempts.delete(id);
  const row=attempts.get(ip)||{count:0,until:now+60000};
  if(++row.count>10||attempts.size>10000)fail('请稍后再次登录',429);
  attempts.set(ip,row);
  if(!/^[a-f0-9]{64}$/.test(hash))fail('此服务没有启用发布功能',503);
  if(typeof key!=='string'||key.length<32||!crypto.timingSafeEqual(Buffer.from(digest(key)),Buffer.from(hash)))fail('管理密钥无效',401);
  const token=crypto.randomBytes(32).toString('base64url');
  tokens.set(digest(token),now+sessionMs);attempts.delete(ip);
  return {token,expires:now+sessionMs}
 }
 async function execute(route,method,body,token,ip){
  await ready;
  if(route==='current'&&method==='GET')return publicRecord(current);
  if(route==='login'&&method==='POST')return login(body.key,ip);
  const k=digest(token);
  if(!(tokens.get(k)>Date.now()))fail('请使用管理员密钥登录',401);
  if(route==='logout'&&method==='POST'){tokens.delete(k);return {ok:true}}
  if(route==='history'&&method==='GET')return {items:[...(await db.history()),genesis].map(summary)};
  if(route==='version'&&method==='POST'&&Number.isSafeInteger(body.id)&&body.id>=0)
   return publicRecord(body.id===0?genesis:(await db.read(body.id))||fail('版本不存在',404));
  if(!['publish','rollback'].includes(route)||method!=='POST')fail('无此操作',404);
  if(locked||body.base!==current.id)fail('线上版本已变动，请刷新并核对差异',409);
  locked=true;
  try{
   let from=current.id,values;
   if(route==='rollback'){
    if(!Number.isSafeInteger(body.id)||body.id<0||body.id>=current.id)fail('回滚目标无效');
    from=body.id;
    const old=from===0?genesis:await db.read(from);
    if(!old)fail('目标版本不存在',404);
    values=validateVersion(old).values
   }else{
    try{values=B.validate(body.values)}catch(e){fail(e.message)}
   }
   const row={id:current.id+1,values,kind:route,at:Date.now(),from,note:String(body.note||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,96)};
   try{await db.add(row)}catch(e){
    // A gateway timeout may happen after PG has committed. Recover the head.
    const list=await db.history();
    if(list[0]&&list[0].id>current.id){current=validateVersion(list[0]);fail('线上版本已变动，请刷新并核对差异',409)}
    throw e
   }
   current=row;
   return publicRecord(row)
  }finally{locked=false}
 }
 async function handle(req,res,origin){
  const send=(code,result)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(result))};
  if(process.env.TQ_LOCAL==='1'&&process.env.TQ_PUBLISH==='1'&&req.headers.origin===require('./publisher.cjs').site){
   origin=req.headers.origin;res.setHeader('Access-Control-Allow-Private-Network','true')
  }
  if(req.headers.origin&&req.headers.origin!==origin)return send(403,{error:'来源无效'});
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
  try{
   const route=req.url.split('?')[0].slice('/api/51/'.length);
   let body={};
   if(req.method==='POST'){
    if(!/^application\/json\b/i.test(req.headers['content-type']||''))fail('需要 JSON 格式',415);
    const chunks=[];let size=0;
    for await(const data of req){size+=data.length;if(size>65536)fail('数据过大',413);chunks.push(data)}
    try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{fail('无法解析数据')}
    if(!body||Array.isArray(body)||typeof body!=='object')fail('无效数据')
   }
   const token=(req.headers.authorization||'').match(/^Bearer ([a-zA-Z0-9_-]+)$/)?.[1]||'';
   send(200,await execute(route,req.method,body,token,req.socket.remoteAddress))
  }catch(e){send(e.status||503,{error:e.status?e.message:'无法读取或保存版本，请稍后重试'})}
 }
 return {ready,handle,execute,get revision(){return publicRecord(current)}}
}
module.exports={api,store,genesis}
