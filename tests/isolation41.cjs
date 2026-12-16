'use strict';
const assert=require('node:assert/strict'),WS=require('../server/node_modules/ws'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),origin='https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com';
const code='C'+crypto.randomBytes(5).toString('hex').slice(0,9).toUpperCase(),sockets=[];
let server,endpoint=process.env.TQ_WSS;
function join(api,create=false){
 return new Promise((ok,fail)=>{
  const ws=new WS(endpoint,{origin,...(process.env.TQ_PROXY_MODULE?{agent:new(require(process.env.TQ_PROXY_MODULE).HttpsProxyAgent)(process.env.HTTPS_PROXY)}:{})});sockets.push(ws);
  const timer=setTimeout(()=>fail(Error('timeout')),16000);
  ws.on('error',fail);ws.once('open',()=>ws.send(JSON.stringify({op:'join',api,code,create})));
  ws.on('message',(data,binary)=>{if(binary)return;clearTimeout(timer);ok(JSON.parse(data))})
 })
}
(async()=>{
 if(!endpoint){
  server=spawn(process.execPath,['build/cloudrun/main.cjs'],{env:{...process.env,PORT:0}});
  server.stderr.pipe(process.stderr);
  endpoint='ws://127.0.0.1:'+await new Promise((ok,no)=>{server.once('exit',()=>no(Error('no server')));server.stdout.once('data',d=>ok(d.toString().trim().split(' ').at(-1)))})+'/duel'
 }
 assert((await join('tq33',true)).seat);
 assert.match((await join('tq41')).error,/不存在/);
 assert((await join('tq41',true)).seat);
 assert((await join('tq33')).seat);assert((await join('tq41')).seat);
 assert.match((await join('tq41')).error,/两席/);
 assert.match((await join('tq33')).error,/两席/);
 for(const i of [0,2])sockets[i].send(JSON.stringify({op:'close'}));
 await new Promise(ok=>setTimeout(ok,550));console.log('PASS same code, separate protocol rooms and seat limits')
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{for(const ws of sockets)ws.terminate();server?.kill()})
