'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
if(process.argv.includes('--publish'))process.env.TQ_PUBLISH='1';
const publish=process.env.TQ_PUBLISH==='1';
const dir=path.resolve(process.env.TQ_DATA||(publish?'build/publisher51':'build/local51'));
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const keyPath=path.join(dir,'studio.key');
if(!fs.existsSync(keyPath))fs.writeFileSync(keyPath,crypto.randomBytes(32).toString('base64url'),{mode:0o600,flag:'wx'});
const port=Number(process.env.PORT||(publish?18552:18551));
Object.assign(process.env,{TQ_LOCAL:'1',TQ_DATA:dir,TQ_SERVE:'1',TQ_ORIGIN:'http://127.0.0.1:'+port,PORT:String(port),
 TQ_ADMIN_HASH:crypto.createHash('sha256').update(fs.readFileSync(keyPath,'utf8').trim()).digest('hex')});
console.log('游戏',process.env.TQ_ORIGIN+'/v51/','Studio',process.env.TQ_ORIGIN+'/v51/studio/','本机管理密钥文件',keyPath);
require('./main.cjs')
