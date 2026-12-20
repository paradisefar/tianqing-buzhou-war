'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function(req,res){
 const root=path.resolve(__dirname,'../dist/v51'),route=req.url.split('?')[0];
 if(route==='/v3/'){res.writeHead(302,{Location:'https://buzhoushan2-bruce-playground-d9encpr4a67ccf7.webapps.tcloudbase.com/v3/'});res.end();return}
 if(route==='/'||route==='/v51'||route==='/v51/studio'){
  res.writeHead(302,{Location:route==='/'?'/v51/':route+'/'});res.end();return
 }
 if(!/^\/v51\/[a-zA-Z0-9._/-]*$/.test(route)||route.includes('..')){res.writeHead(404);return res.end()}
 const file=path.resolve(root,'.'+route.slice(4)+(route.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 const type={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ktx2':'image/ktx2'}[path.extname(file)]||'application/octet-stream';
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});fs.createReadStream(file).pipe(res)
};
