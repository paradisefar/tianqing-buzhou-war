// Kunlun. Six companies share three roles. IDs/positions are identical in A/B runs.
const Pass5=(()=>{
 function seed(g,n=1000,deploy=false){
  g.people=g.people.filter(e=>e.structure);
  g.crossing={held:0,side:-1,winner:'',pass:n};
  const used=new Set();
  for(const s of [0,1]){
   const side=g.sides[s];side.trained=0;side.faith=100;side.jade=side.amber=0;
   const dir=s?-1:1,rows=Math.round(Math.sqrt(n*.55));
   for(let j=0;j<n/2;j++){
    const rank=Math.floor(j/rows),row=j%rows,ratio=j/(n/2);
    const k=ratio<(deploy&&s?.16:.40)?1:ratio<.78?2:6;
    const y=1350+(row-(rows-1)*.5)*31;
    let cell=g.snap({x:2160-dir*((deploy?188:64)+rank*32),y});
    if(deploy&&used.has(cell)){
     const x=cell%160,z=cell/160|0;
     search:for(let r=1;r<160;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      if(Math.max(Math.abs(a),Math.abs(b))!==r||x+b<0||x+b>=160)continue;
      const i=(z+a)*160+x+b;
      if(g.walkable[0][i]&&!used.has(i)&&(centers[i].x-2160)*dir<0){cell=i;break search}
     }
    }
    used.add(cell);
    const p=centers[cell];
    const u=g.add(s,k,p.x,p.y);
    u.goal={x:2160+dir*(k===6?252:103),y:1350+(y-1350)*.75};u.mode='march'
   }
  }
  g.spatial();g.vision()
 }
 function groups(g,s=0){
  const army=g.army(s);
  return {1:army.filter(u=>u.k===1),2:army.filter(u=>u.k===2),3:army.filter(u=>u.k===6&&u.y<1350),4:army.filter(u=>u.k===6&&u.y>=1350)}
 }
 const cols='id x y dir face hp cd hit swing walking exposed boost shield cool high wood ward rent wet wait stride glide stun rooted follow mark carrier channel bind slow lock focus'.split(' ');
 return {seed,groups,cols}
})();
if(typeof module==='object')module.exports=Pass5;
