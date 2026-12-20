'use strict';
importScripts('war.js?v=512');
const solver=new Routes();
let grids;
self.onmessage=({data:{version,tasks,walkable}})=>{
 if(walkable)grids=walkable;
 const results=tasks.map(([f,a,b])=>[(f*L+a)*L+b,solver.find(a,b,grids[f])]);
 postMessage({version,results})
};
