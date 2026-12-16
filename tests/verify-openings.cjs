const {War,ground}=require('../dist/v4/war.js');
const plans=[
['地脉双矿','P b5 u0 b11 u0 b9 u1 u2'],
['陆吾探后','b9 u6 u13 u13 u0 b5 u2'],
['归元续战','b10 b9 u0 u3 t6 u16'],
['负岳破关','b10 b9 t4 u0 b5 u8 u15'],
['云鹤巡天','b9 b10 u7 u6 u7 t3 u14'],
['群卵压渡','b9 u0 u1 u1 u1 u0 b5 u1 u2'],
['近潮繁育','P u0 b11 u0 b10 u0 b12 u0 u1'],
['林隐夺矿','b9 u0 u6 u13 u13 b10 t5 u0'],
['赤虬蚀地','b9 u0 b10 u0 u3 u16 u15'],
['高空散疫','b9 u0 b10 u0 b12 u0 u19 u18'],
['燃日抢研','b10 b9 L t4 u0 u8 u1'],
['双矿蓄光','P u0 b11 u0 b10 t2 u0 b9'],
['逐日截空','b10 b9 u7 b12 t5 u18 u0'],
['驳群夺隙','b9 u6 u13 u13 u0 b5 u1'],
['日晷前移','P b9 b10 u0 b12 R u2 u17']
];
function run(i,m,s){
 const f=Math.floor(i/5),enemy=(f+1)%3;
 const g=new War(s?enemy:f,1,()=>{},32032,m,s?f:enemy,0,false),p=g.sides[s],h=p.hq,near=g.camps[5*s+1],d=s?-1:1;
 let steps=plans[i][1].split(' '),j=0,buf=[],last='',marks=[];
 let issue=o=>{last=g.execute(s,o);return !last};
 function step(token){
  const k=+token.slice(1);
  if(token==='P')return issue({kind:'order',mode:'move',ids:g.army(s).filter(ground).slice(0,2).map(u=>u.id),pos:{x:near.x,y:near.y},form:0});
  if(token==='L')return issue({kind:'invoke'});
  if(token==='R'){let a=g.own(s,9)[0],b=g.own(s,12)[0];if(!a||!b||a.work||b.work)return false;return issue({kind:'rally',id:a.id,pos:{x:b.x+d*90,y:b.y}})}
  if(token[0]==='u')return issue({kind:'train',k,producer:i===14?g.own(s,9)[0]?.id:undefined});
  if(token[0]==='t')return issue({kind:'tech',id:k});
  if(token[0]==='b'){
   let [x,y]={5:[200,42],9:[160,-145],10:[120,169],12:[-182,-61],11:[0,0]}[k],a=(k===11||i===14&&k===12)?near:h;
   if(i===14&&k===12){x=0;y=0}
   for(let [dx,dy] of [[0,0],[56,-75],[-73,35],[87,38],[-103,100],[0,124],[116,-124],[-85,-115],[20,70],[45,-50],[-50,-40],[35,55]]){
    let pos={x:a.x+d*(x+dx),y:a.y+d*(y+dy)};
    if(issue({kind:'build',k,pos})){marks.push([k,pos.x,pos.y]);return true}
   }
  }
  return false
 }
 for(;g.frame<=3600;g.tick(0)){
  if(g.frame%5===0)while(j<steps.length&&step(steps[j])){buf.push([steps[j],+g.time.toFixed(2)]);j++}
  if(j===steps.length&&!g.own(s).some(e=>e.work||e.q.length)){
   return {i,m,s,buf,done:+g.time.toFixed(2),marks,final:[g.supply(s).n,g.supply(s).cap,Math.floor(p.jade),Math.floor(p.amber)]}
  }
 }
 return {i,m,s,buf,last,stuck:steps[j],marks}
}
const rows=[];
for(let i=0;i<plans.length;i++)for(let m=0;m<3;m++)for(let s=0;s<2;s++)rows.push(run(i,m,s));
const failures=rows.filter(r=>r.done===undefined);
console.log(JSON.stringify({passed:rows.length-failures.length,total:rows.length,failures,rows},null,2));
if(failures.length || rows.length!==90) process.exitCode=1;
