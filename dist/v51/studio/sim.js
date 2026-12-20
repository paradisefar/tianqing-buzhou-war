'use strict';
importScripts('../kernel.js','../war.js?v=512','../trial51.js');
self.onmessage=({data:{settings,live,draft,rounds}})=>{
 try{
  if(!Number.isInteger(rounds)||rounds>1000||rounds<1)throw Error('场次数无效');
  for(let i=0;i<rounds;i++)for(let group of ['live','draft']){
   TQBalance.apply({id:0,values:group==='live'?live:draft});
   const row=Trial51.run(settings,i,i<2?points=>postMessage({points}):null);
   postMessage({group,row})
  }
  postMessage({done:true})
 }catch(e){postMessage({error:e.message})}
};
