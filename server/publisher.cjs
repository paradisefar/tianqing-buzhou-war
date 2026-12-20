'use strict';
// Optional local publisher. MCP runs only on the administrator's machine.
// The browser sees numeric, public rules and a short-lived Studio session.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const envId='bruce-playground-d9encpr4a67ccf7',serviceName='buzhoushan2';
const site='https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function plugin(){
 const file=process.env.TQ_MCP_CLI||path.join(__dirname,'node_modules/@cloudbase/cloudbase-mcp/dist/cli.cjs');
 if(!fs.existsSync(file))throw Error('请先安装 CloudBase MCP 插件，详见说明。');
 const cp=spawn(process.execPath,[file],{env:{...process.env,CLOUDBASE_MCP_TELEMETRY_DISABLED:'true'},stdio:['pipe','pipe','pipe']});
 cp.stderr.resume();process.on('exit',()=>cp.kill());
 let seq=0;const waits=new Map();
 cp.once('exit',()=>{for(const cb of [...waits.values()])cb({error:true})});
 createInterface({input:cp.stdout}).on('line',line=>{
  try{const msg=JSON.parse(line);waits.get(msg.id)?.(msg)}catch{}
 });
 function rpc(method,params,notify=false){
  if(cp.exitCode!==null)throw Error('CloudBase MCP 已断开');
  const id=notify?undefined:++seq;
  const send=()=>cp.stdin.write(JSON.stringify({jsonrpc:'2.0',method,id,params})+'\n');
  if(notify)return send();
  return new Promise((resolve,reject)=>{
   const t=setTimeout(()=>{waits.delete(id);reject(Error('CloudBase 请求超时'))},110000);
   waits.set(id,msg=>{clearTimeout(t);waits.delete(id);msg.error?reject(Error('MCP 请求失败')):resolve(msg.result)});
   send()
  })
 }
 async function call(name,args){
  const r=await rpc('tools/call',{name,arguments:args});
  try{return JSON.parse(r.content.map(v=>v.text||'').join(' '))}catch{throw Error('CloudBase 返回格式异常')}
 }
 const ready=(async()=>{
  await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'tianqing-studio',version:'5.1.0'}});
  rpc('notifications/initialized',{},true);
  const auth=action=>call('auth',{action,authMode:'device',site:'domestic',envId});
  let s=await auth('status');
  if(!['READY','AUTHENTICATED','AUTH_READY'].includes(s.auth_status)){
   s=await auth('start_auth');const a=s.auth_challenge||s;
   if(a.verification_uri_complete||a.verification_uri)console.log('请通过腾讯云授权本机工坊',a.verification_uri_complete||a.verification_uri);
   for(let i=0;i<90&&['REQUIRED','PENDING','AUTH_PENDING','IN_PROGRESS'].includes(s.auth_status);i++){await sleep(6500);s=await auth('status')}
  }
  if(!['READY','AUTHENTICATED','AUTH_READY'].includes(s.auth_status))throw Error('CloudBase 授权失效，请重新启动发布服务');
  if(s.env_status!=='READY')await auth('set_env');
  const app=(await call('queryApps',{action:'getApp',envId,serviceName})).data?.app;
  if(!app||app.AppPath!=='/buzhoushan2'||app.ServiceName!==serviceName)throw Error('目标应用核对失败');
  console.log('CloudBase 已连接，仅写入 buzhoushan2/v51 配置')
 })();
 return async function upload(file,data){
  await ready;
  if(!/^(rules|versions\/r\d+-[a-f0-9]{24})\.json$/.test(file))throw Error('配置路径无效');
  const output=path.join(process.env.TQ_DATA,'outbox',file);
  fs.mkdirSync(path.dirname(output),{recursive:true,mode:0o700});
  fs.writeFileSync(output,JSON.stringify(data),{mode:0o600});
  const result=await call('manageHosting',{action:'upload',envId,localPath:output,cloudPath:serviceName+'/v51/'+file});
  if(!result.success)throw Error('CloudBase 上传未完成')
 }
}
async function get(file){
 const url=site+'/v51/'+file+'?revision='+crypto.randomUUID();
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('无法读取已发布配置 '+r.status);
 return r.json()
}
function publishStore(){
 const upload=plugin();
 async function head(){
  const a=await get('rules.json');
  if(!Number.isSafeInteger(a.id)||a.id<0||!Array.isArray(a.history))throw Error('配置版本索引无效');
  return a
 }
 return {
  async history(){const a=await head();return a.history.map((r,i)=>i?{...r,values:null}:{...r,values:a.values})},
  async read(id){
   const h=await head(),item=h.history.find(v=>v.id===id);
   if(!item||!/^versions\/r\d+-[a-f0-9]{24}\.json$/.test(item.file))return;
   const old=await get(item.file);
   if(old.id!==item.id)throw Error('版本不一致');return old
  },
  async add(v){
   const file='versions/r'+v.id+'-'+crypto.randomBytes(12).toString('hex')+'.json';
   const h=await head();if(h.id!==v.id-1)throw Object.assign(Error('线上版本已变动，请重启本机发布服务'),{status:409});
   // Only public match data goes online. Never upload server settings or login data.
   const {id,at,values,kind,from,note}=v;
   await upload(file,{id,at,values,kind,from,note});
   const copy=await get(file);
   if(copy.id!==id||JSON.stringify(copy.values)!==JSON.stringify(values))throw Error('历史版本校验失败');
   const latest=await head();
   if(latest.id!==h.id||latest.history[0]?.file!==h.history[0]?.file)throw Object.assign(Error('线上版本已变动，请重启本机发布服务'),{status:409});
   const item={id,at,kind,from,note,file,count:Object.keys(values).length};
   await upload('rules.json',{id,values,history:[item,...h.history]});
   for(let n=0;n<5;n++){const check=await head();if(check.history[0]?.file===file)return;await sleep(1000)}
   throw Error('线上版本验证失败，请刷新核实')
  }
 }
}
module.exports={publishStore,site};
