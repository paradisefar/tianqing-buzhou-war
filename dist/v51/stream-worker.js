// One codec per WebSocket generation. Never carry an old fog baseline into a new seat.
'use strict';
importScripts('wire.js?v=500');
const codec=new TQStream();
onmessage=({data})=>{
 try{
  const state=codec.decode(new Uint8Array(data.buffer));
  postMessage({state,at:data.at,size:data.buffer.byteLength})
 }catch{postMessage({invalid:true})}
};
