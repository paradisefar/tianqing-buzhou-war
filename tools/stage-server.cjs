'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/cloudrun');
fs.mkdirSync(out,{recursive:true});
for(const f of ['server/Dockerfile','server/main.cjs','server/package.json','server/package-lock.json','dist/v41/war.js','dist/v41/kernel.js','dist/v41/authority.js','dist/v41/wire.js']){
 fs.copyFileSync(path.join(root,f),path.join(out,path.basename(f)))
}
const ws=path.resolve(root,'server/node_modules/ws');
// Cloud providers often exclude node_modules from source bundles.
fs.cpSync(ws,path.join(out,'vendor/ws'),{recursive:true});

fs.mkdirSync(path.join(out,'classic'),{recursive:true});
for(const f of ['war.js','kernel.js','authority.js','wire.js'])
 fs.copyFileSync(path.join(root,'dist/v3',f),path.join(out,'classic',f));
