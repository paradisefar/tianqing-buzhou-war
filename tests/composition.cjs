'use strict';
// Draw troops from the actual jade budget. Compare both approach directions
// in the open field. No special skills or orders after the initial march.
const assert=require('node:assert/strict');
const {War,kinds}=require(require('node:path').resolve(process.env.TQ_RULES||'dist/v51/war.js'));
function field(f=0,g=1,seed=7){
 const w=new War(f,1,()=>{},seed,0,g,1,true);
 w.people=w.people.filter(e=>e.k===4);
 return w
}
function duel(f,g,left,right,swap,range,budget=455){
 const w=field(swap?g:f,swap?f:g);
 for(let s=0;s<2;s++){
  const k=s===+swap?left:right,F=w.sides[s].f;
  const count=Math.floor(budget/kinds[F][k][5])*(F===1&&k===1?2:1);
  for(let i=0;i<count;i++){
   const u=w.add(s,k,1400+(s?1:-1)*(range/2+35*(i/6|0)),750+(i%6-(Math.min(count-6*(i/6|0),6)-1)*.5)*33);
   u.mode='march';u.goal={x:1400+(s?-1:1)*150,y:750+(u.y-750)*.8}
  }
 }
 w.spatial();w.vision();
 for(let i=0;i<530&&w.army(0).length&&w.army(1).length;i++)w.tick(0);
 const alive=s=>w.army(s).reduce((n,u)=>n+u.hp/u.max*kinds[u.f][u.k][5]/(u.f===1&&u.k===1?2:1),0);
 return Math.sign(alive(+swap)-alive(1-(+swap)))
}
if(require.main===module){
 const data=[];
 for(const [k,t] of [[1,6],[6,2],[2,1],[2,7],[13,8],[1,13]]){
  const result={attacker:k,defender:t,win:0,loss:0,draw:0,byFaction:[]};
  for(let f=0;f<3;f++){
   let wins=0;
   for(let g=0;g<3;g++)for(let side=0;side<2;side++)for(let range of [175,245]){
    const r=duel(f,g,k,t,side,range);
    result[r>0?'win':r<0?'loss':'draw']++;if(r>0)wins++
   }
   result.byFaction.push(wins)
  }
  data.push(result);console.log(JSON.stringify(result))
 }
 if(!process.env.TQ_RULES)for(let r of data)assert(r.win>=22,'Counter below threshold '+JSON.stringify(r))
}
module.exports={field,duel};
