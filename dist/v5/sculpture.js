'use strict';
/* 雕塑工坊。骨骼采用局部坐标，X 向前，Z 向上。近景、战场和远景分别建模；
   轮廓、挂饰与动作共享同一设计，细部在生成几何体前裁减。 */
const Pavilion=(()=>{
 const cache=new Map(),library=new Map(),{cos,sin,PI,abs,max,min,sqrt}=Math;
 const palettes=[
 ['#132528','#194e4e','#639b88','#b68b54','#ebeedb','#202333','#b7392f','#8fffe5',
  '#e8b486','#a36146','#144b53','#58bdaa','#f3f5dd','#255c6a','#99602a','#ffdf91','#26353d','#779599','#77442f','#2d746b','#103c46','#fff7a6','#c48b47','#e8863d'],
 ['#32182a','#801c27','#cd5830','#e3a757','#f6d9b1','#212238','#1c8789','#ff9781',
  '#cd8872','#853d44','#6a223a','#c5412b','#d7d4ba','#643459','#99502e','#ffca79','#342337','#937985','#612831','#893748','#461939','#ffdea4','#bd7847','#fc5623'],
 ['#2c2334','#99451c','#d89239','#e7b454','#fff0ce','#231b3b','#1f888d','#fff3a4',
  '#dfa788','#985042','#622d42','#db6b20','#fce7c9','#705068','#9e5427','#ffe4a2','#352548','#947387','#6a383a','#9d5830','#3d2545','#fff6af','#c47c46','#fc6d1d']];
 const rgb=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
 const paints=palettes.map(d=>d.map(rgb));
 function mat(x,y,z,rx,ry,rz){
  const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
  return [c*e,b*d*e-a*f,a*d*e+b*f,x,c*f,b*d*f+a*e,a*d*f-b*e,y,-d,b*c,a*c,z]
 }
 function compose(p,q){
  let r=[];for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
   r.push(p[i]*q[j]+p[i+1]*q[j+4]+p[i+2]*q[j+8]+(j===3?p[i+3]:0));
  return r
 }
 function make(f,k,lod=0){
  const key=f*100+k,id=lod*1000+key;
  if(library.has(id))return library.get(id);
  const bones=[],verts=[],faces=[],rig=[],hero=lod===0,hi=lod<=1,mid=lod<3,ring=hero?28:hi?16:mid?8:5;
  function bone(parent,x,y,z,axis='',phase=1){return bones.push([parent,x,y,z,axis,phase])-1}
  function v(b,x,y,z){rig.push(b);verts.push(x,y,z);return verts.length-3}
  function face(a,b,c,col){faces.push(a,b,c,col)}
  function strip(a,b,col){
   for(let i=0;i<a.length;i++){let j=(i+1)%a.length;
    if(a[i]!==a[j])face(a[i],a[j],b[j],col);
    if(b[i]!==b[j])face(b[j],b[i],a[i],col)
   }
  }
  function lid(arr,rev,col){
   if(arr[0]===arr[1])return;
   let a=arr.map(i=>v(rig[i/3],verts[i],verts[i+1],verts[i+2]));
   if(rev)a.reverse();
   for(let i=2;i<a.length;i++)face(a[0],a[i-1],a[i],col)
  }
  // Section lofts. A row is [height, half depth, half width, front offset, side offset, glaze].
  function form(b,x,y,z,rows,col,n=ring,cap=true,angle=0){
   let prev;
   for(let [h,r,w=r,dx=0,dy=0,tint=col] of rows){
    let a=[];
    if(!r&&!w)a=Array(n).fill(v(b,x+dx,y+dy,z+h));
    else for(let j=0;j<n;j++){
     let t=TAU*j/n+angle;
     a.push(v(b,x+dx+cos(t)*r,y+dy+sin(t)*w,z+h))
    }
    if(prev)strip(prev,a,tint);else if(cap)lid(a,true,col);
    prev=a
   }
   if(cap)lid(prev,false,col)
  }
  function band(b,x,y,z,r,s,h,col,top=.9,n=mid?8:5,offset=0){
   form(b,x,y,z,[[0,r,s],[h,r*top,s*top,offset]],col,n,true,PI/n)
  }
  function egg(b,x,y,z,a,d,h,col,n=ring,m=hi?8:mid?4:3){
   let rows=[[ -h,0 ]];for(let j=1;j<m;j++){
    let t=PI*j/m;rows.push([-h*cos(t),a*sin(t),d*sin(t)])
   }
   rows.push([h,0]);form(b,x,y,z,rows,col,n,false)
  }
  function gem(b,x,y,z,r,col,zz=1){
   form(b,x,y,z,[[-r*zz,0],[0,r],[r*zz,0]],col,mid?6:4,false)
  }
  // Sweep a tapering circular profile along a chain, keeping a stable frame through bends.
  function sweep(b,chain,col,n=mid?5:3,closed=false){
   let prev,u0=0,u1=0,u2=0;
   for(let j=0;j<chain.length;j++){
    let [x,y,z,s,tint=col]=chain[j],p=chain[max(0,j-1)],q=chain[min(chain.length-1,j+1)];
    let a=q[0]-p[0],c=q[1]-p[1],d=q[2]-p[2],l=Math.hypot(a,c,d)||1;
    a/=l;c/=l;d/=l;
    let dot=a*u0+c*u1+d*u2;
    u0-=a*dot;u1-=c*dot;u2-=d*dot;
    let r=Math.hypot(u0,u1,u2);
    if(r<.01){
     if(abs(d)>.96){u0=d;u1=0;u2=-a}else{u0=-c;u1=a;u2=0}
     r=Math.hypot(u0,u1,u2)||1
    }
    u0/=r;u1/=r;u2/=r;
    let h0=c*u2-d*u1,h1=d*u0-a*u2,h2=a*u1-c*u0,arr=[];
    if(!s)arr=Array(n).fill(v(b,x,y,z));
    else for(let i=0;i<n;i++){let t=i*TAU/n,o=s*cos(t),w=s*sin(t);arr.push(v(b,x+o*u0+w*h0,y+o*u1+w*h1,z+o*u2+w*h2))}
    if(prev)strip(prev,arr,tint);else if(closed)lid(arr,true,col);
    prev=arr
   }
   if(closed)lid(prev,false,col)
  }
  function rod(b,p,q,r,col,end=0,n=mid?5:3){sweep(b,[[...p,r],[...q,end]],col,n,true)}
  function hoop(b,x,z,r,col,w=1.15){
   let a=[],n=hi?36:mid?16:9;
   for(let i=0;i<=n;i++){let t=i*TAU/n;a.push([x,r*cos(t),z+r*sin(t),w])}
   sweep(b,a,col,hi?6:mid?4:3)
  }
  function box(b,x,y,z,a,d,h,col){
   let p=[[x-a,y-d],[x+a,y-d],[x+a,y+d],[x-a,y+d]];
   for(let j=0;j<4;j++){
    let p0=p[j],p1=p[(j+1)%4],i=v(b,...p0,z),l=v(b,...p1,z),m=v(b,...p1,z+h),n=v(b,...p0,z+h);
    face(i,l,m,col);face(m,n,i,col)
   }
   let top=p.map(s=>v(b,...s,z+h)),bottom=p.map(s=>v(b,...s,z));
   face(...top.slice(0,3),col);face(top[2],top[3],top[0],col);face(bottom[2],bottom[1],bottom[0],col);face(bottom[0],bottom[3],bottom[2],col)
  }
  // Broad silk and feather vanes. A shallow central fold catches rim light.
  function vane(b,p,q,width,col,tint=col,bend=0){
   let [x,y,z]=p,dx=q[0]-x,dy=q[1]-y,dz=q[2]-z,t=Math.hypot(dx,dy)||1;
   let l=v(b,x,y,z),tail=v(b,...q),u=v(b,x+dx*.49,y+dy*.49,z+dz*.49+width*.46+bend);
   for(let s of [-1,1]){
    let i=v(b,x+dx*.33-s*dy*width/t,y+dy*.33+s*dx*width/t,z+dz*.33+bend*.7),
        j=v(b,x+dx*.71-s*dy*width*.6/t,y+dy*.71+s*dx*width*.6/t,z+dz*.71+bend*.7);
    if(s>0){face(l,u,i,col);face(i,u,j,col);face(j,u,tail,tint)}
    else{face(l,i,u,col);face(i,j,u,col);face(j,tail,u,tint)}
   }
  }
  const root=bone(-1,0,0,0,'root'),body=bone(root,0,0,0,'chest');
  let style='',size=1;
  const beast=[3,6,8,13,15,21].includes(k),flight=[7,18,19].includes(k)||f===2&&k===21;
  function crest(b,x,y,z,dir,span,col=3){
   sweep(b,[[x,y,z,span*.27],[x-2,y+dir*span*.39,z+span*.48,span*.18],[x-span*.48,y+dir*span*.52,z+span*.68,span*.10],[x-span*.73,y+dir*span*.48,z+span,0]],col);
   if(hi)sweep(b,[[x-2,y+dir*span*.39,z+span*.46,span*.10],[x+2,y+dir*span*.64,z+span*.77,0]],15)
  }
  function wingPair(b,h,span){
   for(let s of [-1,1]){
    let w=bone(b,0,5*s,h,'wing',s),tip=bone(w,0,span*.5*s,4,'tip',s);
    sweep(w,[[0,0,0,5],[2,s*span*.24,3,4],[0,s*span*.54,4,2]],1);
    sweep(tip,[[0,0,0,2.9],[-1,s*span*.43,3,1],[-9,s*span*.72,5,0]],3);
    for(let row=0;row<(hi?3:mid?2:1);row++){
     const count=hi?23:mid?12:8;
     for(let i=0;i<count;i++){
      let t=i/count,a=i<count/2?w:tip,d=i<count/2?t:t-.5,z=d*7+row*.88;
      let mapped=k===7&&f===0?4:f===1?10:f===2&&k===7?5:k===14?2:12;
      vane(a,[2,d*span*s,z],[-17-9*sin(t*PI)+row*8,s*(d*span+5+t*t*span*.37),z+3*t-6*sin(t*PI)+row*2],
       (1.22+row*.25)*span/count,row===2?3:row===1?1:mapped,(i%3===0?3:row===0?mapped:2),1.7);
      if(hi&&row===0)sweep(a,[[1,d*span*s,z+.7,.15],[-12,s*(d*span+3+t*t*span*.22),z+2*t-3*sin(t*PI)+3,0]],15,3)
     }
    }
   }
  }
  function tail(parent,x,y,z,length,spread,count,col,wiggle,fluffy=false){
   let last=bone(parent,x,y,z,'tail',wiggle),r=fluffy?2.88:2.26;
   for(let j=0;j<count;j++){
    let p=length/count,sz=(j+1)/count,
     h=fluffy?(3.05+2.84*cos(1.31*wiggle)+1.9*sin(sz*5+wiggle)):(-.91+1.82*sin(sz*4.7)+1.39*sin(wiggle))*((mid?4:2)/count);
    if(k===13&&!f)h+=3.32*cos(wiggle);
    if(k===3)h+=4.18*sin(sz*3.14);
    if(k===6&&!f)h-=.53;
    let nx=-p,ny=spread/count,nr=fluffy?1.85+sin(PI*sz)*3.2:2.32-1.31*sz;
    sweep(last,[[.22,-ny*.034,-h*.05,r],[nx-.34,ny*1.05,h*1.05,nr]],j===count-1&&fluffy?4:col,hi?8:5);
    if(hi&&fluffy)for(let s of [-1,1])vane(last,[0,s*r*.7,1],[nx-3,ny+s*nr,h+2],2,col,4,1);
    last=bone(last,nx,ny,h,'tail',wiggle+j*.44);r=nr
   }
   if(fluffy)sweep(last,[[0,0,0,r],[-6,0,0,0]],4);
   else{
    sweep(last,[[1,0,0,r],[0,0,0,r*1.4],[-3,.4,0,2.24],[-7,1,-2,0]],f===1?6:k===13?1:3);
    if(hi)for(let s of [-1,1])vane(last,[-1,0,.4],[-7,s*1.76,-3],1.51,k===6?0:3,col)
   }
  }
  // Hipped roofs with raised corners. Each side is a curved ribbon from
  // ridge to drip line. Tile seams follow this exact surface.
  function pagoda(b,x,y,z,r,h,ratio=1,small=false){
   let seg=!mid?2:small?4:hi?16:6,steps=hi&&!small?4:mid?2:1;
   for(let i=0;i<4;i++){
    let sn=sin(i*PI/2),cs=cos(i*PI/2);
    function pt(s,t){
     const d=.14+t*.86,bend=s*s*s*s*.21*t*t;
     return [x+r*d*(cs-sn*s),y+r*ratio*d*(sn+cs*s),z+h*((1-t)**1.63+bend)]
    }
    let prev;
    for(let a=0;a<=steps;a++){
     let row=[];
     for(let j=0;j<=seg;j++)row.push(v(b,...pt(2*j/seg-1,a/steps)));
     if(prev)for(let j=1;j<=seg;j++){
      let col=a===steps&&j%2&&hi?19:20;
      face(prev[j-1],row[j-1],row[j],col);face(prev[j],prev[j-1],row[j],col)
     }
     prev=row
    }
    let edge=[];
    for(let j=0;j<=seg;j++){
     let [u,o,t]=pt(j*2/seg-1,1),a=v(b,u,o,t-.92);
     if(j){face(prev[j-1],edge[j-1],a,14);face(prev[j-1],a,prev[j],14)}
     edge.push(a)
    }
    if(mid){
     let cable=[];
     for(let j=0;j<=seg;j++)cable.push([...pt(j*2/seg-1,1),small?.26:.42]);
     sweep(b,cable,3,4)
    }
    let ridge=[];
    for(let j=0;j<=steps;j++){
     let [u,o,t]=pt(-1,j/steps);ridge.push([u,o,t+.4,small?.47:.68])
    }
    let [u,o,t]=pt(-1,1);ridge.push([x+1.14*(u-x),y+1.14*(o-y),t+h*.42,0]);
    sweep(b,ridge,3,mid?5:3);
    if(!mid||small)continue;
    if(hi){
     for(let j=0;j<seg;j+=2){
      const [a,c,d]=pt((j+.5)*2/seg-1,1);
      gem(b,a+cs*.11,c+sn*.11,d-.78,.41,j%4?22:15,1.18)
     }
     for(let j=1;j<seg;j++){
      let channel=[],s=j*2/seg-1;
      for(let l=0;l<=steps;l++){
       let [p,q,z0]=pt(s,l/steps);channel.push([p,q,z0+.04,.14+l*.056])
      }
      sweep(b,channel,j%6?19:22,4)
     }
    }
    if(hi||r>15){
     let t1=t-1.9;
     rod(b,[u,o,t],[u,o,t1],.15,3,.15,3);
     form(b,u,o,t1,[[-3.4,0],[-2.9,.79],[-2,1.05],[-.8,1.05],[0,.61,.61,0,0,3]],f===2?23:21,6);
     if(hi)rod(b,[u,o,t1-3],[u,o,t1-5.6],.34,6,.15,4)
    }
   }
   box(b,x,y,z-.96,r*.92,r*ratio*.92,.7,0);
   box(b,x,y,z+h-.53,r*.15,r*ratio*.15,.7,3)
  }
  function hall(x,y,z,r,h,ratio=1,mini=false){
   box(root,x,y,z,r,ratio*r,h,16);
   if(mid){
    box(root,x,y,z-.1,r*1.08,r*ratio*1.08,.94,17);
    box(root,x,y,z+h-1.8,r*1.14,r*ratio*1.14,1.6,18)
   }
   for(let i=0;i<4;i++){
    let sn=sin(i*PI/2),cs=cos(i*PI/2);
    const place=(s,t,up)=>[x+r*(cs*t-sn*s),y+r*ratio*(sn*t+cs*s),z+up];
    const facade=(s,t,up,depth,width,height,color)=>{
     let [a,c,d]=place(s,t,up),w=width*r;
     box(root,a,c,d,i%2?w:depth,i%2?depth:w*ratio,height,color)
    };
    facade(0,1.012,h*.18,.15,.86,h*.58,hi?21:22);
    for(let s of mid?[-1,-.36,.36]:[-1]){let [u,o]=place(s,1.035,0);
     if(mid&&!mini){
      band(root,u,o,z,.85,.85,h,18,.8,hi?6:4);
      if(hi){
       box(root,u,o,z+h-2,1.3,1.3,1,3);
       box(root,u,o,z+h-1,1.75,1.75,.75,14);
       box(root,u,o,z,.98,.98,1,3)
      }
     }else box(root,u,o,z,.65,.65,h,14)
    }
    if(hi&&!mini){
     for(let j=-6;j<7;j++)facade(j*.13,1.03,h*.16,.22,.024,h*.61,0);
     for(let p of [.28,.65])facade(0,1.04,p*h,.19,.89,.23,14);
     facade(0,1.07,h*.12,.36,.28,h*.64,10);
     facade(0,1.09,h*.12,.36,.018,h*.64,3);
     facade(0,1.095,.16,.24,.38,.64,14)
    }
   }
  }
  function flag(x,y,h,s,col){
   rod(root,[x,y,2],[x,y,h],.48,14,.28,5);
   gem(root,x,y,h,1.1,15,1.6);
   if(!mid){box(root,x,y+s*2,h-9,.14,2,8,col);return}
   let o=bone(root,x,y,h-1,'streamer',s),last;
   for(let j=0;j<=7;j++){
    let t=j/7,a=v(o,-9*t,-2*sin(6*t),.7*sin(t*3)),
     m=v(o,-9*t,-2*sin(6*t)+.5,1.7*sin(t*3)-4),
     c=v(o,-9*t,-2*sin(6*t),.7*sin(t*3)-8+1.8*t);
    if(j){let [p,q,u]=last;
     face(p,a,m,j===1||j===7?3:col);face(m,q,p,col);
     face(q,m,c,col);face(c,u,q,j===1||j===7?3:col)
    }
    last=[a,m,c]
   }
   gem(o,-4,-1,-3,1.4,3,1.5)
  }
  function complex(){
   style='hall';size=.83;
   let palace=k===4,tower=k===5,camp=k===9,study=k===10,mine=k===11,shrine=k===12,
    r=tower?10:palace?14:camp?18:mine?16:12,
    ratio=camp?1.15:tower?1:palace?1.1:1.04,
    floors=palace||tower?3:study?2:1;
   // Bronze footings, carved stone plinth, access stairs.
   let rad=tower?16:palace?26:24;
   box(root,0,0,0,rad,rad,3,16);
   box(root,0,0,3,rad*.99,rad*.99,1.5,17);
   if(mid)box(root,0,0,3.1,rad*1.01,rad*1.01,.44,14);
   for(let j=0;j<(mid?5:1);j++){
    const s=mid?j:4;
    box(root,rad+3.7-j*1.86,0,.72*s,mid?1:5,8,1.02,17);
    if(hi)box(root,rad+4.72-j*1.86,0,.72*s,.12,8,.94,14)
   }
   if(hi){
    for(let d of [-1,1]){
     box(root,0,rad*d,4.5,rad,.35,1.1,14);
     for(let j=0;j<8;j++)box(root,(j/7-.5)*rad*2,rad*d,4.3,.74,.74,2.8,17);
     box(root,0,rad*d,6.4,rad,.48,.59,3);
     sweep(root,[[rad+5,d*8,.5,.73],[rad-4,d*8,5,.8],[rad-5,d*8,6.4,0]],3,5)
    }
   }
   if(hero){
    for(let s of [-1,1]){
     const z=5.1,y=rad*s*.89;
     for(let i=-7;i<=7;i++){
      const x=i*rad/8;
      box(root,x,y,z,rad*.049,.52,1.32,i%2?16:17);
      box(root,x,y,z+1.29,.34,.5,1.42,14);
      egg(root,x,y,z+2.85,.54,.54,.63,3,7,4)
     }
     for(let q of [-1,1]){
      const x=rad*.84*q;
      band(root,x,y,z,1.92,1.92,2.7,16,.74,10);
      band(root,x,y,z+2.4,1.11,1.11,4.8,18,1,8);
      for(let j of [2.53,5.71,6.8,9.46])band(root,x,y,z+j,1.43,1.43,.38,3,.9,10);
      egg(root,x,y,z+8.3,1.61,1.61,1.49,21,10,6);
      for(let i=0;i<8;i++)rod(root,[x+1.53*cos(i*.7854),y+1.53*sin(i*.7854),z+6.85],[x+1.53*cos(i*.7854),y+1.53*sin(i*.7854),z+9.71],.14,14,.14,4);
      band(root,x,y,z+9.55,2.43,2.43,1.63,19,.16,8);gem(root,x,y,z+11.5,.56,15,2.13)
     }
    }
    for(let j=0;j<5;j++)for(let n=0;n<22;n++){
     const y=(n-10.5)*.675;
     box(root,rad+4.33-j*1.86,y,.72*j+1.03,.47,.29,.063,n%5===1?3:16)
    }
   }
   let top=4.5;
   if(!shrine){
    for(let j=0;j<floors;j++){
     let half=r*(1-j*.17),h=tower?12:camp?15:mine?10:9.2-j*.67;
     hall(0,0,top,half,h,ratio);top+=h;
     pagoda(root,0,0,top,half*(tower?1.56:1.39),j===floors-1?8.1:7,ratio);
     top+=j===floors-1?8.1:4.3
    }
   }else{
    for(let j=0;j<3;j++)band(root,0,0,top+j*2,24-2*j,24-2*j,2,j===1?3:16,1);
    band(root,0,0,top+6,17,17,1,7,.98,hi?20:8);top+=6
   }
   if(palace||camp||mine){
    for(let d of [-1,1]){
     const x=palace?9:mine?-8:17,y=d*(palace?22:mine?19:21);
     if(mid){
      hall(x,y,4.5,5.6,9,1,true);pagoda(root,x,y,13.5,8,6,1,true);
      gem(root,x,y,20.6,1.5,7,1.6)
     }
     if(palace||camp)flag(rad-3,d*13,palace?29:35,d,6);
     if(mine)for(let j=0;j<4;j++){
      let x=9+j*3,y=d*20;
      if(hi)box(root,x,y,4.5,1.45,2,2.5,18);
      gem(root,x,y,7+j%2,2.2,j%2?7:3,1.8)
     }
    }
   }
   if(f===1&&!tower){
    for(let j=0;j<(mid?8:4);j++){
     let a=TAU*j/(mid?8:4)+.39,dx=cos(a),dy=sin(a),x=rad*dx,y=rad*dy,h=palace?27:shrine?21:13;
     let b=bone(root,x,y,4,'fin',j);
     sweep(b,[[0,0,0,3],[dx*3,dy*3,h*.45,2.9],[dx*2,dy*2,h*.78,1.6,2],[-dx*3,-dy*3,h,0,4]],1,hi?8:4);
     if(hi)gem(b,dx*5,dy*5,h*.44,1.6,7,2)
    }
   }
   if(study||shrine||tower||palace){
    let r=shrine?17:study?14:tower?7:10,z=top+r*.85;
    let b=bone(root,0,0,z,'wheel',f+1);
    if(!tower||f===2)hoop(b,0,0,r,3,.82);
    gem(b,0,0,0,r*.46,7,1.44);
    if(f===2||shrine&&f===0){
     let count=mid?12:6;
     for(let i=0;i<count;i++){let a=TAU*i/count,c=cos(a),s=sin(a);
      rod(b,[0,c*r,s*r],[0,c*r*1.48,s*r*1.48],1.46,i%2?2:3,0,4)
     }
    }
    if(mid&&study){
     let b2=bone(root,0,0,z,'wheel',-2);
     hoop(b2,0,0,11,2,.66)
    }
    if(tower||palace)form(root,0,0,top-1,[[0,3],[5,2],[9,0]],3,6)
   }else{
    for(let j of [-1,1])crest(root,0,j*2,top-1,j,7);
    gem(root,0,0,top+1,3.5,7,1.5)
   }
  }
  function faceMask(head,heavy,robe){
   let skin=heavy?16:8,front=heavy?17:9;
   form(head,0,0,0,[[-1,1.66,1.85,2.64],[.12,3.13,2.84,1.68],[1.8,4.1,3.75,.94],[3.25,4.6,4.19,.76],[4.12,4.54,4.21,.59],[5.27,4.83,4.49,.43],[7,4.9,4.8,0],[10,.8,.8]],skin);
   if(hi)for(let s of [-1,1]){
    // Gilt brow, beaten cheek scales and knotted ear ornaments.
    if(heavy){
     sweep(head,[[5.94,.1*s,5.6,.39],[5.36,2.75*s,5.95,.41],[4.22,4.11*s,6.32,.32],[1.27,5.3*s,7.4,.11]],15,6);
     for(let j=0;j<4;j++){
      const z=3.77-j*.84;
      sweep(head,[[4.89-j*.11,1.44*s,z,.24],[4.31-j*.08,3.3*s,z+.37,.33],[2.76,4.74*s,z+.22,.14]],j%2?14:17,5);
      gem(head,3.85,s*3.88,z+.3,.22,15,1.18)
     }
    }else{
     const b=bone(head,1.3,4.74*s,2.76,'locks',s);
     for(let i=0;i<4;i++)gem(b,0,0,-i*.62,.25,i===3?7:15,1.38);
     rod(b,[0,0,-2],[0,0,-3.77],.36,3,0,5)
    }
   }
   if(hi&&!heavy){
    // Soft lower cheek planes, upper lip, angled lower eyelids and fringe.
    for(let d of [-1,1]){
     egg(head,4.23,2.36*d,3.07,.59,.84,.72,8,7,4);
     sweep(head,[[5.22,.77*d,4.11,.097],[4.97,2.01*d,3.77,.11],[4.31,3.05*d,4.09,.04]],9,4);
     sweep(head,[[5.59,.24*d,7.1,.51],[5.16,2.65*d,6.1,.63],[3.76,3.94*d,5.19,.34],[2.83,3.87*d,2.27,0]],5,5);
     sweep(head,[[1.66,4.14*d,5.44,.75],[1.92,4.31*d,2.13,.42],[2.49,4.07*d,1.17,0]],5,5)
    }
    sweep(head,[[4.87,-1.25,1.61,.02],[5.01,-.45,1.77,.15],[5.08,0,1.72,.11],[5.01,.45,1.77,.15],[4.87,1.25,1.61,.02]],9,4)
   }
   if(mid){
    for(let s of [-1,1]){
     // Brows follow the cheek plane. Deep inset slit and reflective point.
     sweep(head,[[5.42,s*.58,4.91,.18],[5.04,s*2.28,5.11,.28],[4.38,s*3.34,5.57,.04]],5,4);
     egg(head,4.86,s*1.94,4.21,.32,1.16,.43,heavy?7:4,8,5);
     if(!heavy)egg(head,5.09,s*1.87,4.22,.19,.45,.45,5,6,4);
     if(hi){
      gem(head,5.31,s*1.77,4.32,.095,12,.85);
      egg(head,0,s*4.48,3.32,.87,.62,1.49,front,6,3);
      rod(head,[0,s*4.66,3],[0,s*4.87,1.4],.3,15,.24);
      gem(head,0,s*4.85,1.2,.55,7,1.63)
     }
     if(heavy){
      if(hi){
       sweep(head,[[6.54,.3*s,5.86,.58],[6.08,3.56*s,6.18,.44],[4.28,5.21*s,6.71,.41],[1.04,6.43*s,7.06,.59]],15,5);
       sweep(head,[[5.89,.41*s,2.48,.46],[4.66,2.81*s,1.91,.36],[3.1,4.11*s,2.46,.39]],14,5);
       for(let j=0;j<3;j++)sweep(head,[[5.55-j*.41,s*(.57+j*.94),2.74,.29],[4.98-j*.39,s*(.6+j*.99),.77,.26],[4.16-j*.28,s*(.41+j*.7),-.81,.12]],j===2?3:14,4)
      }
      sweep(head,[[1,s*4.91,6.1,1.36],[2.97,s*4.39,2.82,1.25],[4.13,s*2.67,.5,.48]],3);
      sweep(head,[[4.41,s*3.24,2,1.02],[5.28,s*.2,2.31,1.02]],16)
     }
    }
    if(hi){
     sweep(head,[[5.16,0,4.93,.36],[5.51,0,3.24,.46],[5.81,0,2.86,.52],[5.03,0,2.57,.48]],skin,7);
     sweep(head,[[4.76,-1.16,1.34,.08],[5.08,0,1.42,.15],[4.76,1.16,1.34,.08]],heavy?front:9,4)
    }
   }
   form(head,-1,0,0,[[2,3.8,5.1,-1.34],[6.39,6.01,5.58,.63],[10.4,4.63,4.25],[12,1.2]],heavy?0:5,ring);
   if(k===0){
    // Woven hat, turned-up lining, dark central tuft and tied chin cords.
    form(head,0,0,0,[[6.35,4.5],[6.45,11.76],[7.22,12.3],[9.39,7.63,7.63,0,0,22],[12.2,3],[12.2,0]],3,hi?20:mid?12:6,false);
    band(head,0,0,11.5,3.3,3.3,1.42,6,.8);
    if(hi){
     for(let j=0;j<16;j++){let t=j*TAU/16;
      sweep(head,[[cos(t)*12.26,sin(t)*12.26,7.1,.13],[cos(t)*7,sin(t)*7,9.96,.14],[cos(t)*2,sin(t)*2,12.26,.1]],j%4?14:15,3)
     }
     for(let s of [-1,1])sweep(head,[[0,s*6,6.39,.17],[2.77,s*4.84,.4,.15],[3.8,s*.4,-1.2,.14]],18,4)
    }
   }else if(heavy){
    form(head,0,0,0,[[5,5.7,6],[6,6.3,6.9],[6.9,6.54,6.74,0,0,15],[9.36,6.1,6.4,-.36,0,0],[12,4.48,4.86,-.83,0,1],[13.4,.01,.01,-1.4,0,0]],3,ring);
    for(let s of [-1,1]){
     crest(head,0,s*4.61,8,s,f===1?12:8,f===1?4:3);
     if(hi)for(let i=0;i<4;i++)vane(head,[-1,s*5,7-i*1.64],[-7,s*7,3-i*2],2,1,i%2?3:2);
     if(f===2&&mid)for(let j=0;j<5;j++)vane(head,[0,s*5,6+j*.66],[-12,s*8,8+j*2.8],1.92,j%2?2:4,15,1.9)
    }
    if(mid){
     sweep(head,[[6.11,0,4.58,.32],[6.73,0,7.56,.93],[5.41,0,10.27,.87],[2.36,0,12.94,.59],[-3,0,13.16,.58]],3,6);
     for(let s of [-1,1]){
      for(let i=1;i<=3;i++){
       let a=s*.73*i;
       sweep(head,[[6.34*cos(a),6.91*sin(a),6.95,.34],[6.01*cos(a)-.42,6.39*sin(a),9.27,.36],[4.54*cos(a)-.83,4.9*sin(a),12.06,.32],[-1,0,13.45,.15]],i===2?14:3,4)
      }
     }
    }
    gem(head,6.79,0,6.31,.69,7,1.47);
    let q=bone(head,-1,0,12,'plume');
    sweep(q,[[0,0,0,1.4],[-2,0,4,1.8],[-7,0,6,2.2],[-13,0,4,1.6],[-18,0,-1,0]],6);
    if(hi)for(let d of [-1,1])sweep(q,[[0,0,1,.3],[-3,d*1.41,5.3,.5],[-10,d*1.8,5,.7],[-17,d*1.5,2,0]],d>0?2:23,4)
   }else{
    form(head,0,0,0,[[6,5.9,6.1],[7,6.14,6.31],[7.6,5.03,5.15]],3,ring);
    if(f===1)for(let s of [-1,1])crest(head,0,s*5,5,s,11,4);
    else if(f===2&&k===2)hoop(head,-5,7,12,3,.69);
    else if(k===2)for(let s of [-1,1])crest(head,0,s*4.4,7,s,9,3);
    if(robe||k===14)for(let s of [-1,1]){
     let b=bone(head,-3,s*3.6,6,'locks',s);
     sweep(b,[[0,0,0,1.72],[-1,s, -5,1.5],[-3,s*2,-11,1.2],[-7,s*3,-16,0]],5,mid?6:3);
     if(hi)sweep(b,[[1.67,0,0,.29],[.35,s,-5,.24],[-2,s*2,-11,.11]],3,4)
    }
    let b=bone(head,-2.4,0,10,'plume');
    egg(b,0,0,2.2,3.56,3.25,3.57,5,mid?8:5,mid?4:3);
    band(b,0,0,0,3.28,3.2,1.4,3);
    gem(head,6.04,0,6.63,.67,7,1.33);
    if(mid)for(let i=0;i<3;i++){
     let p=(i-1)*1.6;
     sweep(b,[[0,0,1,.47],[-3,p*3.5,2,.34],[-4,p*5,4.2,0]],15);
     gem(b,-3,p*3.4,2,.76,i===1?3:6)
    }
   }
  }
  function shawl(side,robe,heavy){
   if(!k)return;
   let start=bone(body,-4.67,side*4.45,39,'sash',side),prev=[],last=start;
   let count=hi?8:mid?5:2,length=(robe?35:heavy?31:23)/count,width=robe?4.9:heavy?5.6:2.8;
   const panels=hi?14:4;
   for(let j=0;j<=count;j++){
    let t=j/count,w=width*(.72+.45*t),row=[];
    for(let r=0;r<=panels;r++){
     let u=2*r/panels-1;
     const crease=.48*sin(u*PI*3.5+1.4*t+side)*t;
     row.push(v(last,-1.44*cos(u*PI+t*2)-1.64-crease,side*width*.54*t+u*w,1.16*u*u+t*u*side*2.7+(j===count?.7*cos(u*7):0)))
    }
    if(j)for(let l=0;l<panels;l++){
     const selvage=l===0||l===panels-1;
     const border=hi&&(j===count-1||(l===2||l===panels-3)&&j%2);
     let color=j===count?14:selvage?3:border?22:heavy?6:1;
     face(prev[l],row[l],row[l+1],color);face(prev[l],row[l+1],prev[l+1],color);
    }
    if(j<count)last=bone(last,-(robe?1.17:1.34),side*.46,-length,'silk',side*(1+t));
    if(hi&&j===count)for(let l=1;l<panels;l+=2){
     const n=row[l],x=verts[n],y=verts[n+1],z=verts[n+2];
     gem(last,x,y,z,.33,15,1.45);
     sweep(last,[[x,y,z,.18],[x-.5,y,z-1.17,.28],[x-1.3,y+side*.33,z-2.85-(l%3)*.38,0]],l%3?6:3,4)
    }
    prev=row
   }
  }
  function workerBasket(){
   form(body,-9.41,0,0,[[19,3.7,4.1],[20,4.12,5],[33,5.4,6.17],[34,5.65,6.35,0,0,22],[34.3,4.7,5.3,0,0,14],[30,4.5,5,0,0,5]],18,hi?16:mid?10:5);
   if(mid){
    for(let i=0;i<(hi?12:6);i++){
     let a=TAU*i/(hi?12:6);
     sweep(body,[[-9.41+4.33*cos(a),5.1*sin(a),20,.35],[-9.41+5.7*cos(a),6.45*sin(a),34,.35]],3,4)
    }
    for(let z of [21,29,32])band(body,-9.41,0,z,5.3+(z-28)*.1,6.1+(z-28)*.1,.74,z===29?1:22,1,10);
    gem(body,-10,-2,34,2.55,7,1.78);
    gem(body,-9,2,34,2.9,2,1.32)
   }
   if(hi)for(let s of [-1,1])sweep(body,[[-10,s*6,29,.48],[-1,s*6,39,.78],[4,s*4.25,38.44,.8],[6,s*5.1,33,.84],[3,s*6,26,.76],[-9,s*4,23,.6]],14,6)
  }
  // Nine flame-shaped brushes with a separate three-joint curve per tail.
  function spiritFox(){
   style='beast';size=.82;
   const white=12,red=2;
   sweep(body,[[-20,0,20,1],[-16,0,20,6],[-11,0,21,7.4],[-3,0,21,6.1],[6,0,22,7.3],[12,0,24,8.6],[15,0,28,6.3],[16,0,30,4.7]],white,ring);
   sweep(body,[[7,0,25,7.5],[13,0,25,8],[16,0,29,6.8],[18,0,31,4.4]],4,ring);
   const head=bone(body,17,0,32,'neck');
   egg(head,.3,0,1.5,6.8,6.36,6.48,white,ring,hi?12:5);
   sweep(head,[[2,0,1,4.9],[6,0,.15,3.4],[10,0,-1,1.7],[11.5,0,-.65,1.16]],white,ring,true);
   egg(head,11.3,0,-.51,1.01,1.32,.84,5,8,5);
   for(const s of [-1,1]){
    const ear=bone(head,-1,s*3.6,5,'ear',s);
    form(ear,0,0,0,[[-2,2.9,3],[1.6,2.1,3.2,-.1,s*.8],[5.6,1.37,2.14,-1,s*2.3],[10.4,0,0,-2.3,4.9*s]],white,mid?10:4);
    sweep(ear,[[1.47,s*.98,.2,1.51],[.79,2*s,4.1,1.29],[-1.72,4.2*s,9.4,0]],1,mid?6:3);
    sweep(head,[[5.9,s*2.1,1.65,.14],[5.21,3.77*s,2.1,.83],[4.1,5.2*s,3.12,.64],[1.5,6.2*s,4.02,0]],1,7);
    egg(head,5.52,s*3.82,2.2,.57,.63,.49,21,8,4);
    if(hi)egg(head,5.93,s*4.04,2.26,.14,.21,.4,5,8,4);
    sweep(head,[[10,s*.87,-1.98,.046],[6,s*2.9,-1.32,.12],[4,s*3.67,-.96,0]],5,4);
    for(let i=0;i<(hi?16:5);i++){
     let d=i/(hi?16:5);
     sweep(head,[[3,s*4.6,3.1-6*d,1.1],[1,s*6,2.4-6*d,1.27],[-3-4*d,s*(8+cos(i)*2),2-8*d,0]],i%4===0?red:white,hi?5:3)
    }
    for(const front of [-1,1]){
     const x=front*11,leg=bone(body,x,4.05*s,22,'leg',s*front),paw=bone(leg,front===1?-.8:2,0,-9,'paw',s*front);
     sweep(leg,[[0,0,2,3.57],[front===1?0:2,0,-5,3.28],[front===1?-.8:2,0,-10,1.69]],white,ring);
     sweep(paw,[[0,0,.8,1.88],[front===1?0:-4,0,-4,1.48,red],[front===1?.1:-3,0,-11,1.12,5]],0,mid?9:4);
     const dx=front===1?0:-3;
     egg(paw,dx+1.2,0,-11.4,2.69,1.92,1.47,5,mid?10:5,5);
     if(mid)band(paw,dx+.16,0,-9.45,1.49,1.49,.85,3)
    }
    sweep(body,[[10,s*6.4,29,.72],[15,s*7,25,.69],[19,s*4.2,21,.48],[20,0,19,.65]],3)
   }
   gem(body,20,0,18,1.76,3,1.7);gem(body,21,0,18,1.21,21,1.49);
   if(hi)for(let i=0;i<64;i++){
    const a=i*2.399,x=sin(a),y=cos(a),z=26+3*cos(i*.6);
    sweep(body,[[11+6*x,6*y,z,1.86],[12+8*x,8*y,z-2,1.55],[10+10*x,10*y,z-6-3*sin(i),0]],i%6?12:4,6)
   }
   for(let t=-4;t<=4;t++){
    let a=t*.342,cr=cos(a),sn=sin(a),last=body,p=[-14,sn*4,21],r=2.78;
    for(let j=0;j<3;j++){
     const q=bone(last,...(j?[0,0,0]:p),'brush',t*.61+j*.88);
     const u=j*1.2+t*1.63,dx=[-10,-8,4][j]+2.6*sin(u),dy=sn*[11,17,14][j]+2*sin(u),dz=cr*[9,15,16][j]+2.6*cos(u),
      rr=[4.92,6.18,0][j],color=j===0?1:j===1?red:white;
     sweep(q,[[0,0,0,r],[.5*dx-1.3,dy*.5,dz*.5,r*.47+rr*.53+1.01],[dx,dy,dz,rr]],color,hi?14:mid?8:5);
     if(hi)for(let n=0;n<(hero?25:8);n++){
      const phi=n*2.4,l=.07+.6*(n%7)/6,w=r*(1-l)+rr*l+.16,
       o=cos(phi)*w,vv=sin(phi)*w;
      sweep(q,[[l*dx+o-1,dy*l+vv*cr,dz*l-vv*sn,.88],
       [dx*(l+.28)+o*1.23-1,dy*(l+.28)+vv*cr*1.15,dz*(l+.28)-vv*sn*1.15,.8],
       [dx*(l+.52)+o*.94,dy*(l+.52)+vv*cr*.94,dz*(l+.52)-vv*sn*.94,0]],j===2||j===1&&l>.51?white:n%6?color:4,5)
     }
     if(mid&&j===0)rod(q,[dx*.87,dy*.87,dz*.87],[dx*.93,dy*.93,dz*.93],5.26,3,5.28,10);
     last=bone(q,dx,dy,dz);r=rr
    }
   }
  }
  // A winged river dragon: continuous taper, overlapping scales, a hinged jaw,
  // whiskers and a flexible caudal chain. The animation is shared with the GLB export.
  function rainDragon(){
   style='bird';size=.72;
   const curve=[[-25,0,16,4],[-16,0,17,6.6],[-3,0,17,8.26],[6,0,17,8.41],[12,0,22,7.35],[12,0,30,5.59],[17,0,36,5.14],[22,0,37,4.82]];
   sweep(body,curve,0,ring);wingPair(body,22,41);
   let head=bone(body,22,0,37,'neck');animalHead(head,false,true,true);
   let last=body,anchor=[-23,0,16];
   for(let j=0;j<8;j++){
    const q=bone(last,...anchor,'spine',j*.49),r=4.37-j*.49;
    anchor=[-5-j*.37,3.3*sin(j*.87),2.72*cos(j*.64)];
    sweep(q,[[.5,0,0,r],[...anchor,j===7?0:r-.42]],j%2?0:1,mid?10:4);
    if(mid)for(let s of [-1,1])vane(q,[0,s*.52,r],[-7,s*2.29,r+3.2],1.23,3,1,1);
    last=q
   }
   for(let s of [-1,1]){
    sweep(head,[[-2,3*s,5,1.91],[-5,6*s,9,1.47],[-13,7*s,11,1.18],[-17,8*s,16,.86],[-24,11*s,19,0]],3,mid?10:4);
    sweep(head,[[-11,s*7,10,1.02],[-10,s*9,15,.8],[-14,s*11,19,0]],15,6);
    sweep(head,[[10,3*s,-1,.53],[17,7*s,-5,.43],[15,16*s,-5,.37],[5,23*s,1,.33],[-7,24*s,-2,.23],[-14,29*s,-6,0]],15,6);
    for(let n=0;n<(hi?27:6);n++){
     const a=n*2.4,x=-5+4*cos(a),y=s*(5+sin(a)*2),z=-2+n*.27;
     sweep(head,[[x,y,z,1.2],[x-5,y*1.4,z+1,1.26],[x-12,y*1.72,z+2+3*sin(a),.74],[x-20+3*cos(a),y*1.4,z+1,0]],n%5===0?15:n%2?4:2,hi?6:3)
    }
    for(let x of [-14,6]){
     const claw=bone(body,x,s*4,16,'talon',s);
     sweep(claw,[[0,0,0,3.21],[-3,4*s,-6,2.56],[4,6*s,-10,1.77],[8,6*s,-9,2.16]],1,mid?9:4);
     for(let j=-1;j<=1;j++)sweep(claw,[[8,6*s,-9,1.23],[11,6*s+2*j,-8,1],[13,6*s+3*j,-10,.78],[12,6*s+3*j,-13,0]],4,mid?6:3)
    }
   }
   if(mid)for(let i=0;i<curve.length-1;i++)for(let j=0;j<(hero?5:2);j++){
    let p=curve[i],q=curve[i+1],u=j/(hero?5:2),[x,y,z,r]=p.map((h,n)=>h+(q[n]-h)*u);
    const t=Math.atan2(q[2]-p[2],q[0]-p[0]),b=sin(t),c=cos(t);
    for(let d=-6;d<=6;d++){
     const a=(d+.34*(j%2))*.38,w=cos(a),h=sin(a),l=r+.56;
     const point=(e,r)=>[x-b*r*w+c*e,r*h,z+c*r*w+b*e];
     if(hero)sweep(body,[[...point(1,l-.68),.2],[...point(-.12,l),1.17],[...point(-1.47,l+.05),.81],[...point(-2.43,l-.06),0]],abs(d)>4?4:(d+j)%6?1:3,7);
     else vane(body,point(1,l),point(-3,l+.33),1.34,abs(d)>4?4:1,3,.65)
    }
    if(j===0)sweep(body,[[x-b*r,0,z+c*r,1.42],[x-b*(r+3)-2*c,0,z+c*(r+3)-b*2,.82],[x-b*(r+5)-7*c,0,z+c*(r+5)-7*b,0]],15);
   }
  }
  function human(){
   style='human';size=.94;
   let robe=[2,16,20].includes(k),heavy=k===1||k===17,giant=k===17,
    radius=giant?1.39:heavy?1.15:robe?.88:1,skin=f===1&&heavy?17:8;
   for(let s of [-1,1]){
    let thigh=bone(root,0,s*3.64,24,'leg',s),shin=bone(thigh,1.6,0,-11.23,'knee',s),foot=bone(shin,-1,0,-10.4,'foot',s);
    form(thigh,0,0,0,[[-12,2.85,2.77,1.51],[-6,3.71,3.65,.7],[.84,3.95,3.86]],5,mid?8:4);
    form(shin,0,0,0,[[-10.81,2.38,2.33,-1],[-6,3.21,2.84,-1],[-3,3.35,2.86,-.61],[.81,2.91,2.62]],0,mid?7:4);
    form(foot,0,0,0,[[-2.41,4.99,2.68,1.76],[-1.4,5.2,2.81,1.74,0,14],[.56,4.62,2.78,1.57],[2.34,2.17,2.39]],5,mid?8:5);
    if(mid){
     egg(shin,2.46,0,-.45,1.45,2.67,3.25,heavy?3:1,7,4);
     band(shin,-.6,0,-4.6,3.57,3.22,.87,heavy?3:14,.98,7);
     if(hi){
      for(let i=0;i<4;i++)sweep(shin,[[1.3,-1.93,-5.43-i*1.3,.31],[2.14-.18*i,0,-6-i*1.3,.36],[1.36,1.93,-5.43-i*1.3,.3]],i%2?22:17,4);
      gem(shin,3.9,0,-.36,1.11,0,1.74)
     }
    }
    let arm=bone(body,0,s*7.67*radius,36.4,'arm',s),wrist=bone(arm,1.1,s*2,-9.43,'wrist',s);
    sweep(arm,[[0,0,1,2.73],[.17,s*.6,-3.5,3.73],[1.1,s*2,-9.54,robe?4.69:2.53]],heavy?16:1,mid?8:4,true);
    sweep(wrist,[[0,0,0,2.5],[4,s*.27,-.4,2.43],[8,.1,-.97,1.68]],k?0:skin,mid?8:4);
    egg(wrist,8.34,0,-.87,2.3,1.9,2.38,k?5:skin,mid?7:5,mid?4:3);
    if(mid){
     rod(wrist,[1.33,.14,-.19],[2.33,.16,-.24],2.91,22,2.87,7);
     rod(wrist,[6,0,-.74],[7.11,0,-.87],2.28,3,2.25,7);
     if(hi){
      for(let i=0;i<4;i++)sweep(wrist,[[8.55,s*1.24,-2.32+i*.91,.61],[10.1,s,-2.42+i*.95,.62],[10.14,-s*.45,-2.4+i*.9,.45]],k?16:9,5);
      rod(wrist,[6.9,-s,1.32],[9.5,-s*1.2,.34],1,k?16:9,.70)
     }
    }
    if(!k){
     band(arm,.23,s*1.19,-6,4.11,4.06,1.73,12,1.02,7);
     if(s===-1)sweep(wrist,[[9.1,0,-6.8,.74],[8.21,0,7,.88],[11,0,10.26,1.7,17],[13.9,0,10.3,0,7]],18)
    }else{
     // Layered pauldrons, gilt edges and cabochons.
     let span=heavy?5.98:4.18;
     form(arm,0,s*1.73,0,[[-3.8,span*1.03,span,-1],[-2.93,span*1.08,span*1.12,-1,0,3],[.66,span,span,-2,0,0],[2.6,span*.66,span*.8,-2.6,0,1],[3.74,1.7,1.85,-3,0,3]],14,ring);
     if(mid){
      egg(arm,.38,s*(span+1.76),.07,.98,.42,1.22,3,7,4);
      if(hi){
       // Enamel cloud scrolls and double-hung tassels on hero pauldrons.
       if(hero){
        for(let u=0;u<2;u++){
         const arc=[];
         for(let i=0;i<11;i++){
          const a=i*.58+u*PI,rr=2.15-.154*i;
          arc.push([-.9+rr*cos(a),s*(span+2.04+.32*sin(a)),.13+rr*sin(a),.22])
         }
         sweep(arm,arc,u?15:3,4)
        }
        for(let j=0;j<3;j++){
         const x=-2.32+j*1.46,y=s*(span+1.54);
         gem(arm,x,y,-2.43,.49,7,1.4);
         sweep(arm,[[x,y,-2.81,.2],[x-.34,y+s*.33,-4.1,.31],[x-.87,y+s*.6,-5.11-j*.37,0]],j===1?3:1,5)
        }
       }
       const rx=span+.24,dy=1.73;
       for(let i=0;i<7;i++){
        let a=PI*i/7;
        sweep(arm,[[rx*cos(a)-1,s*(dy+rx*1.1*sin(a)),-2.9,.29],[span*cos(a)-2,s*(dy+span*sin(a)),.66,.26],[-2.6+span*.66*cos(a),s*(dy+span*.81*sin(a)),2.6,.22]],i%3?14:3,4)
       }
       for(let i=0;i<5;i++){
        let t=i*.51+.21;
        gem(arm,-.96+(span+.51)*cos(t),s*(1.66+span*1.15*sin(t)),-3.27,.36,15)
       }
      }
      if(heavy)for(let j=0;j<(hi?4:2);j++){
       band(arm,.18,s*(2+j*.39),-3.66-j*1.56,5.44-j*.53,5.38-j*.53,1.67,j%2?1:14,1.12,7,-.59)
      }
     }
     if(f===2||k===14||f===1&&heavy)for(let j=0;j<(mid?5:2);j++){
      vane(arm,[-1,s*3,1-j],[-11-j,s*(9+j),14-j*3.3],2.14, f===1?6:j%2?2:4,3,1)
     }
     if(s>0&&heavy&&f===1){
      for(let j=-1;j<=1;j++){
       sweep(wrist,[[5,j*1.41,-1,1.26],[10,s*2+j*2,-1,1.49],[15,2+j*2.71,.63,1.23],[19,j*2.94,3.53,0]],4,mid?6:4)
      }
     }
     if(s>0&&heavy&&f!==1){
      // Embossed guardian medallion.
      const r=giant?12:10;
      sweep(wrist,[[8,0,-1,3],[9.5,2,-1,r],[11,2.8,-1,r,3],[13,3.8,-1,r*.69,1],[14,4.3,-1,2,0]],0,hi?16:mid?10:6,true);
      sweep(wrist,[[14,4,-1,3.6],[15.41,4.64,-1,2.64],[16,5,-1,1.2]],3,mid?9:5,true);
      egg(wrist,16.04,5.07,-1,.64,1.05,1.12,7,7,4);
      if(hi)for(let j of [4,7,9.86]){
       let arr=[];
       for(let i=0;i<=28;i++){
        let t=TAU*i/28,c=j*cos(t),d=j*sin(t);
        arr.push([15.41-j*.27-c*.46,5.21-j*.14+c*.89,-1+d,.29])
       }
       sweep(wrist,arr,j===7?14:3,4)
      }
      if(f===2)for(let j=0;j<(mid?9:5);j++){
       let t=TAU*j/(mid?9:5);
       sweep(wrist,[[11-4*cos(t),3+8*cos(t),-1+9*sin(t),1.68],[10-5*cos(t+.11),3+10*cos(t+.11),-1+11*sin(t+.11),1.19],[11-7*cos(t+.24),3+13*cos(t+.24),-1+14*sin(t+.24),0]],15,4)
      }
      if(hi)for(let i=0;i<12;i++){
       let t=TAU*i/12,c=cos(t),d=sin(t);
       sweep(wrist,[[14.5-c*1.6,4.4+c*2.84,d*3.2-1,.37],[13.83-c*3.16,4.1+c*5.51,d*6.1-1,.61],[11.8-c*4.65,3.1+c*7.98,d*9-1,.2]],i%2?3:15,4)
      }
     }
     if(s<0){
      const height=robe?18:k===14?15:giant?11:14;
      rod(wrist,[5,-.15,-16],[12,.12,height],1.1,18,.92,6);
      if(mid)for(let j of [-1,1])rod(wrist,[8.47+1.13*j,0,5*j],[8.62+1.13*j,0,5*j+.93],1.36,3,1.23,7);
      if(robe||k===14){
       egg(wrist,12,0,height,2.44,2.44,2.9,7,ring,mid?6:3);
       if(hi)for(let j=0;j<6;j++){
        let a=TAU*j/6;
        sweep(wrist,[[11.42,0,height-3.41,.58],[11.64+3*cos(a),3*sin(a),height-1.3,.32],[12+3*cos(a),3*sin(a),height+2.54,0]],3,4)
       }
       if(mid)hoop(wrist,12,height,5.8,3,.51);
       for(let d of [-1,1])crest(wrist,11,d*1.26,height-3.7,d,7,15)
      }else{
       form(wrist,12,0,height,[[-3,1.4,1.5,-1],[0,2.9,1.6],[3,2.7,1.31,.77],[12,0,0,2.47]],giant?3:17,6);
       gem(wrist,13.88,0,height,1.13,15,1.52)
      }
     }
    }
    shawl(s,robe,heavy)
   }
   // Hinged rows of overlapping lacquered lames with copper crimped edges.
   if(hero&&heavy){
    for(let row=0;row<5;row++)for(let j=0;j<24;j++){
     const a=TAU*(j+.5*(row%2))/24,c=cos(a),d=sin(a),r=radius*(7.21+.69*row),z=22.5-row*1.92;
     const point=(u,t)=>[(r+.83*t)*cos(a+u*.122)-.28-row*.37,(r+.83*t)*1.13*sin(a+u*.122),z-2.51*t+.3*u*u];
     const vs=[];
     for(let n=0;n<=3;n++){
      const ids=[];
      for(let u=-2;u<=2;u++)ids.push(v(body,...point(u/2,n/3)));
      if(n)for(let l=1;l<5;l++){
       const q=(n===3?14:(j+row)%4===0?1:16);
       face(vs[n-1][l-1],ids[l-1],ids[l],q);face(vs[n-1][l-1],ids[l],vs[n-1][l],q)
      }
      vs.push(ids)
     }
     for(let s of [-1,1]){
      let [x,y,z0]=point(s*.56,.63);
      egg(body,x+.09*c,y+.09*d,z0,.165,.165,.165,15,5,3);
     }
    }
    for(let s of [-1,1])for(let row=0;row<4;row++){
     let strand=[];
     for(let n=0;n<16;n++){
      const a=n/15,x=8.2*radius*cos(a*1.5),y=s*9.8*radius*sin(a*1.5);
      strand.push([x+.37,y,34+row*.51-2*sin(a*PI),.13])
     }
     sweep(body,strand,row%2?14:15,5)
    }
    for(let j=0;j<11;j++){
     const p=bone(body,-5.6,(j-5)*1.32,37.1,'mantle',j*.61);
     let prev;
     for(let i=0;i<14;i++){
      let t=i/13,x=-1-14*t-2.5*sin(t*PI),y=(j-5)*t*1.28,z=-t*(30+sin(j*2)*2.3);
      const cur=[];
      for(let n=0;n<4;n++)cur.push(v(p,x+1.12*cos(j+n*.75),y+(n-1.5)*(.49+t*.42),z));
      if(i)for(let l=0;l<3;l++){
       const dye=i===12||i===2?3:j===0||j===10?14:j%3?6:10;
       face(prev[l],prev[l+1],cur[l],dye);face(cur[l],prev[l+1],cur[l+1],dye)
      }
      prev=cur
     }
    }
   }
   const wide=radius*(robe?11.7:heavy?8.45:7),low=robe?3:heavy?13:16;
   form(body,0,0,0,[[low,wide,wide*1.12,-1.91],[low+1.13,wide,wide*1.12,-1.8,0,3],[22,6.27*radius,7.31*radius,-.45],[26,5.9*radius,6.77*radius]],1);
   form(body,0,0,0,[[23,5.8*radius,6.5*radius],[27,5.3*radius,6.3*radius],[34,6.89*radius,8.79*radius,.38],[37.21,5.48*radius,8.16*radius,-.24],[39.9,3.46,3.7]],heavy?16:10);
   if(mid){
    for(let j=0;j<(hi?12:6);j++){
     let t=j*TAU/(hi?12:6);
     sweep(body,[[6.6*cos(t)*radius,7.29*sin(t)*radius,24,.42],[wide*cos(t)-1.83,wide*1.12*sin(t),low+1,robe?.53:.31]],j%3?0:3,4);
    }
    for(let s of [-1,1])sweep(body,[[0,s*3.8,39,.8],[4.3*radius,s*4.5,37.56,.7],[6.98*radius,s*1.64,33,.8],[6.2*radius,-s*3.6,29,.55]],robe?4:3,5);
    if(heavy)for(let j=0;j<4;j++)band(body,.38,0,26+j*2.28,5.72*radius+j*.47,6.49*radius+j*.69,1.23,j%2?1:17,1.06,10);
    if(hi&&heavy)for(let j=0;j<10;j++){
     let t=TAU*j/10;
     for(let l=0;l<3;l++)gem(body,cos(t)*(6.65+.47*l)*radius+.4,sin(t)*(7.64+.73*l)*radius,27.6+l*2.29,.54,3)
    }
   }
   band(body,0,0,23,6.49*radius,7.68*radius,2.31,14,.99);
   band(body,0,0,24,6.8*radius,7.89*radius,.67,3,.99);
   box(body,6.68*radius,0,22.94,.55,1.67,2.43,3);
   box(body,7.26*radius,0,23.44,.21,1.12,1.42,1);
   if(k){
    egg(body,7.21*radius,0,33,.94,2.2,2.61,14,mid?8:4,4);
    egg(body,7.96*radius,0,33,.57,1.21,1.59,7,mid?9:4,4)
   }
   if(hi){
    // A chain of linked copper rings follows the drape of the chest.
    for(let s of [-1,1]){
     for(let j=0;j<11;j++){
      const t=j*.1,a=t*1.08,x=radius*(7.89*cos(a)+.38),y=s*8.6*radius*sin(a),z=29.38+6.84*t*t;
      const strand=[];
      for(let i=0;i<=8;i++){
       const angle=i*PI*.25,dx=cos(angle)*.58;
       strand.push([x-dx*sin(a),y+s*dx*cos(a),z+.65*sin(angle)+dx*(j%2?.67:-.15),.126])
      }
      sweep(body,strand,j%3===0?15:3,4)
     }
     for(let j=0;j<8;j++){
      const u=j/8;
      vane(body,[-4.7+7*u,s*(5.8+u*1.21),38.9],[-8.7+7*u,s*(8.2+u*.88),34.7+.83*sin(j)],.73,robe?12:16,j%2?17:4,.78)
     }
    }
    egg(body,8.52*radius,0,29.43,.66,1.61,2.08,14,10,6);
    egg(body,8.96*radius,0,29.43,.57,1.1,1.51,7,10,6);
    // Embroidered hem and staggered lamellar plates. A front slit exposes
    // the leggings when the leading foot advances.
    for(let side of [-1,1]){
     for(let i=0;i<6;i++){
      let a=side*(i+.5)*.42,c=cos(a),d=sin(a);
      const seam=[];
      for(let j=0;j<5;j++){
       let t=j*.25,xx=wide*(1-t)+6.21*radius*t,yy=wide*1.12*(1-t)+7.31*radius*t,z=low+1+(21-low)*t;
       seam.push([(xx+.28)*c-1.89+1.48*t,(yy+.3)*d,z,.22])
      }
      sweep(body,seam,robe?13:heavy?17:14,4);
      for(let j=0;j<3;j++){
       let a1=a+.142*(j-1),t=i%2===1?.76:1;
       gem(body,(wide+.26)*cos(a1)-1.89,(wide*1.12+.24)*sin(a1),low+(j===1?3.17:2.21)*t,.48,j===1?3:22,1.38)
      }
     }
     if(heavy){
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
       let a=side*(i+.63)*.32,rx=radius*(6.41+.43*j),ry=radius*(7.31+.68*j),dx=rx*cos(a)+.49,dy=ry*sin(a);
       sweep(body,[[dx,dy,27+j*2.19,1.27],[dx+.31,dy+.13*side,28.11+j*2.19,1.25]],(i+j)%3===0?1:0,5,true);
       gem(body,dx+1.37*cos(a),dy+1.36*sin(a),27.48+j*2.19,.32,3)
      }
     }else{
      sweep(body,[[1.11,side*3.72,39.7,.38],[4.87*radius,side*5.07,37,.44],[7.68*radius,side*2.14,33,.39],[6.98*radius,-side*3.6,29,.42]],3,5);
      for(let j=0;j<4;j++){
       let a=side*(j+.71)*.43;
       egg(body,6.82*radius*cos(a),7.74*radius*sin(a),24,.46,.46,.56,15,6,3)
      }
     }
    }
   }
   if(giant&&f===2){
    band(body,0,0,27,11,13.1,12,0,1.14);
    for(let d of [-1,1]){
     egg(body,10.72,d*5.6,34,2,3.31,1.48,7);
     sweep(body,[[6,d*10,38,1.88],[10,d*7.3,36.51,2.1],[12,d*1.5,35,.64]],3);
     crest(body,0,d*8,37,d,15,3)
    }
    hoop(body,-8,28,19,3)
   }else{
    band(body,0,0,37.31,3.44,3.39,4.69,skin);
    let head=bone(body,.36,0,40.51,'neck');faceMask(head,heavy,robe);
    if(giant)for(let s of [-1,1])crest(head,0,s*5,6,s,15);
    // Fit the cranium, helm and separate pendants as one scaled assembly.
    const headRatio=.846;
    for(let i=head+1;i<bones.length;i++)for(let j=1;j<4;j++)bones[i][j]*=headRatio;
    for(let i=0;i<rig.length;i++)if(rig[i]>=head)for(let j=i*3;j<i*3+3;j++)verts[j]*=headRatio;
    if(!k)workerBasket();
    if(k===14)wingPair(body,34,17);
    if(f===1&&k===2)for(let d of [-1,1]){
     for(let j=0;j<(hi?7:4);j++){
      let p=j/(hi?7:4);
      vane(body,[-2,d*5,33],[-7,d*(12+9*p),53-p*21],2.96,6,j%2?2:3,1.74)
     }
    }
    if(f===2&&k===2){
     let disk=bone(body,-9,0,39,'wheel',2);
     for(let j=0;j<(mid?10:5);j++){
      let a=TAU*j/(mid?10:5);vane(disk,[0,9*cos(a),9*sin(a)],[-4,19*cos(a+.13),19*sin(a+.13)],1.94,2,15,2)
     }
    }
    if(k===16&&f===1)for(let s of [-1,1]){
     let fin=bone(body,-5,s*7,35,'fin',s);
     for(let j=0;j<6;j++)vane(fin,[0,0,0],[-20+1.6*j,s*(4+j*2.1),8-j*3.98],3.29,j%2?6:1,2,1)
    }
    if(k===16)for(let s of [-1,1]){
     if(!f){
      sweep(head,[[0,s*2,9,1.85],[-2,s*5,17,2.53],[-3,s*7.4,22,1.72],[-3,s*8,24,0]],4);
      if(mid)rod(head,[1.6,s*3.1,11],[-1.1,s*7.5,22],1.11,9)
     }else if(f===1)for(let j=0;j<4;j++)vane(head,[0,s*4,5-j],[-9-j,s*(11+j),9-j*2.77],1.83,2,3);
     else crest(head,0,s*4,7,s,12)
    }
    if(k===20||k===16&&f===2){
     let b=bone(body,-8,0,37,'wheel',1);
     hoop(b,0,0,k===20?22:15,3,.76);
     if(k===20)for(let i=0;i<7;i++){let a=TAU*i/7;gem(b,0,22*cos(a),22*sin(a),2.4,7)}
    }
   }
  }
  function animalHead(h,bird=false,horns=false,serpent=false){
   let ivory=k===6&&f===0,hide=ivory?4:f===2&&k===6?2:f===2&&k===7?5:serpent?1:0;
   if(hi)for(let s of [-1,1]){
    // Individual guard hairs and curled whiskers, rooted in the head bone.
    for(let row=0;row<2;row++)for(let j=0;j<10;j++){
     const a=j*.28-1.21,x=2.4-row*3,y=s*6.97*cos(a),z=1+6.93*sin(a),w=3.5+sin(j*1.7)+row*1.47;
     vane(h,[x,y,z],[x-w,s*(abs(y)+1.62+row*.43),z+sin(a)*2.15-.49],.88,hide,(j+row)%4?hide:bird?3:12,.8)
    }
    if(!bird)for(let j=0;j<4;j++){
     const q=3.15+j*.58;
     sweep(h,[[8.52,s*q,-.9,.16],[9.8,s*(q+3),-1.4+j*.35,.12],[6.94,s*(q+6.5),-3.5+j*.66,.08],[-.5,s*(q+9.4),-2.4+j*.67,0]],ivory?15:12,4)
    }
   }
   if(mid)egg(h,0,0,1,8.4,7.3,7.46,hide,hi?16:8,hi?9:4);
   else band(h,0,0,-5,8,7,12,hide,.84,6);
   if(bird){
    let length=k===7&&f===0?21:9;
    sweep(h,[[4,0,0,3.46],[7,0,.31,3.21],[6+length*.74,0,-.82,1.72],[6+length,0,-3.4,0]],k===7&&f===0?5:3,mid?7:4);
    if(mid)for(let j=0;j<3;j++)vane(h,[3,1.1*j-1,6],[-10-4*j,-4+j*4,11+2.5*sin(j*1.8)],2,k===7&&!f?6:3,2,3)
   }else{
    sweep(h,[[4,0,-1.5,5.23],[9,0,-1.55,4.27],[12,0,-2.14,3.31]],hide===2?4:hide,mid?8:4,true);
    egg(h,11.89,0,-1,1.51,3.51,1.9,5,mid?7:4,mid?4:3);
    let jaw=bone(h,4,0,-2.63,'jaw');
    sweep(jaw,[[0,0,-1,2.71],[5,0,-2.87,2.18],[8,0,-2.7,1.62]],ivory?4:serpent?2:1,mid?8:4,true);
    if(hi)sweep(jaw,[[0,0,-.79,1.44],[6.88,0,-1.44,1.17]],6,6);
    if(hi){
     for(let s of [-1,1]){
      egg(h,12.85,s*1.52,-.31,.57,.74,.61,16,7,3);
      sweep(h,[[11.64,s*2.02,-3.39,.24],[8.45,s*3.84,-2.94,.27],[5.53,s*4.61,-3.51,.14]],5,5)
     }
     for(let t=-2;t<=2;t++)vane(h,[-3,t*2.14,6.78],[-12-2*cos(t),t*3.87,10+1.41*cos(t)],2.9,hide,t%2?4:3,1.87)
    }
    if(mid||serpent)for(let s of [-1,1]){
     sweep(h,[[8.71,s*3.36,-2.8,1.06],[9.25,s*3.19,-5.1,.77],[8.84,s*2.87,-(serpent?8.47:6.14),0]],4);
     if(hi)for(let j=0;j<3;j++)rod(h,[5+j,s*3.42,-3.6],[5.4+j,s*3.09,-5.2],.48,12,0,4)
    }
   }
   for(let s of [-1,1]){
    let eye=serpent?21:7;
    if(mid){
     egg(h,5.54,s*4.84,2.07,2.03,1.29,1.15,5,8,4);
     egg(h,6.12,s*5.12,2.12,1.44,.98,.87,eye,8,4);
     sweep(h,[[6.8,s*2.91,2.87,.92],[4.33,s*5.91,4.26,1.03],[-1.04,s*7.33,5.18,0]],3);
     if(hi){
      egg(h,6.81,s*5.81,2.21,.34,.27,.62,5,6,3);
      gem(h,7.14,s*5.74,2.51,.23,12)
     }
    }else gem(h,6,s*4.65,2,1.57,eye);
    if(!bird){
     sweep(h,[[-1.66,s*4.6,4,2.44],[-3.24,s*6.58,7.92,1.86],[-5.71,s*7.8,11,0]],hide,mid?6:3);
     if(mid)rod(h,[.18,s*5.36,4.79],[-4.61,s*7.53,10],1.28,9)
    }
    if(horns){
     crest(h,-2,s*3.52,6.68,s,k===3?13:k===21?14:10,f===0?4:3);
     if(mid&&f===0)for(let i=0;i<2;i++){
      let j=i*3;
      sweep(h,[[-4-j,s*(8.26+i),11+j,1.09],[-1-j,s*(11+i),15+j,.67],[0-j,s*(12+i),18+j,0]],3)
     }
    }
    if(mid&&!bird){
     for(let j=0;j<(hi?6:3);j++){
      let z=4-j*(hi?1.58:3.62);
      vane(h,[2,s*5,z],[-8-j,s*(9+2*sin(j)),z+1.96-j*.74],2.52,j%2?hide:1,j%3?2:3,1)
     }
     if(horns||serpent){
      let whisker=bone(h,9.1,s*3.72,-1.82,'locks',s);
      sweep(whisker,[[0,0,0,.52],[2.63,s*4,.71,.46],[-2.6,s*8,-1,.34],[-10,s*9,-6,.19],[-16,s*12,-4,0]],3,hi?5:3)
     }
    }
   }
   if(horns||k===21)egg(h,5.91,0,5.86,1.32,.92,1.5,3,mid?8:4,4)
  }
  function bird(){
   style='bird';size=k===21?.77:k===18?.79:.84;
   let dragon=k===18&&!f,sun=k===21&&f===2,hawk=k===7&&f===2,
       coat=hawk?5:sun?16:dragon?1:k===7&&!f?4:f===1?0:2;
   sweep(body,[[-17,0,16,2.24],[-9,0,16,6.74],[1,0,16,8.72],[8,0,18,6.61],[13,0,21,3.77]],coat,ring);
   let head=bone(body,13,0,23,'neck');
   animalHead(head,!dragon,dragon);
   wingPair(body,20,k===7?31:k===18?37:sun?38:28);
   if(sun||hawk||k===19&&f===2){
    let count=k===19?1:3;
    for(let j=0;j<count;j++){
     const s=j-(count-1)/2,b=bone(body,s?2:5,s*4,14,'talon',s);
     sweep(b,[[0,0,0,2.14],[-3,s*2,-6,1.71],[-2,s*2,-10,.94]],3);
     for(let l=-1;l<=1;l++)sweep(b,[[-2,s*2,-10,.79],[1,s*2+l*1.66,-10,.63],[3,s*2+l*2,-12,0]],14,4)
    }
   }else for(let s of [-1,1])sweep(body,[[-3,s*4,15,1.81],[-11,s*6,8,1.14],[-7,s*7,7,0]],14);
   if(mid){
    for(let j=0;j<(hi?4:2);j++)for(let q=-3;q<=3;q++){
     let a=q*.45,offset=7-j*4;
     vane(body,[offset,6.82*sin(a),17+7.25*cos(a)], [offset-9,11*sin(a),17+7.26*cos(a)],2.34,coat,j===1?3:j%2?2:4,1.5)
    }
    gem(body,6,0,24,2.61,7,1.27)
   }
   if(sun||k===18){
    let disk=bone(body,-6,0,24,'wheel',1);
    hoop(disk,0,0,sun?24:16,3,1.21);
    if(sun)for(let j=0;j<16;j++){
     let a=TAU*j/16;sweep(disk,[[0,23*cos(a),23*sin(a),1.91],[0,28*cos(a),28*sin(a),1.2],[0,33*cos(a+.14),33*sin(a+.14),0]],j%2?2:15)
    }
   }
   if(k===19){
    if(!f)gem(head,15,0,-4.5,3.64,6);
    if(f===1)for(let d of [-1,1])crest(head,0,d*2,4,d,13);
    gem(body,5,0,7,4.67,7,1.31)
   }
   if(dragon)tail(body,-14,0,16,34,0,6,1,.79);
   else for(let d=-2;d<=2;d++){
    let q=bone(body,-11,d*2,16,'tail',d*.86),col=hawk?5:sun?2:d%2?1:4,tip=[-19-8*cos(d)+abs(d),d*7,6+5*sin(d)];
    vane(q,[0,0,0],tip,4.32,col,d%2?3:2,4);
    if(hi)rod(q,[0,0,1],[tip[0],tip[1],tip[2]+1],.52,15)
   }
  }
  function serpent(){
   style='serpent';size=k===21?.75:k===8?.76:.85;
   let n=k===21||k===8?9:1,curve=[];
   for(let i=0;i<=(mid?29:15);i++){
    let t=i/(mid?29:15),a=t*11.68,r=21-10*t;
    curve.push([r*cos(a),r*sin(a),4.95+11.62*t,min(8.5,56*t),i%6?0:14])
   }
   sweep(body,curve,1,hi?10:mid?7:4);
   if(hi)for(let i=2;i<curve.length;i++){
    let [x,y,z,r]=curve[i],a=i/29*11.68;
    vane(body,[x,y,z+r],[x+sin(a)*5,y-cos(a)*5,z+r+3],3,1,i%3?2:3)
   }
   for(let i=0;i<n;i++){
    let a=n===1?0:TAU*i/n,r=n===1?8:29,z=n===1?39:38-8*cos(a)+(i%2)*7;
    let neck=bone(body,0,0,12,'neck',i),x=r*cos(a),y=r*sin(a),
     h=bone(neck,x,y,z-12,n===1?'neck':'hydra',i*.8);
    sweep(neck,[[0,0,0,n===1?10:5.84],[x*.24-4,y*.66,(z-12)*.38,n===1?9.4:5.31],[x*.72-5,y*.92,(z-12)*.87,n===1?8.31:4.24,1],[x,y,z-12,n===1?6:3.61,3]],i%2?1:0,n===1?ring:mid?6:4);
    if(n===1)animalHead(h,false,true,true);
    else{
     egg(h,1,0,1.91,7.63,6.17,6.14,i%2?1:0,hi?10:mid?6:4,hi?5:3);
     if(mid){
      sweep(h,[[2,0,1,4.31],[8,0,-1,3.66],[11,0,-1.74,2.86]],k===8?16:1,6,true);
      if(hi){
       let jaw=bone(h,4,0,-1.46,'jaw');
       sweep(jaw,[[0,0,0,2.24],[4,0,-3.12,2.32],[7,0,-3.84,1.48]],2,6,true);
       sweep(h,[[4,0,.32,2.11],[8,0,-2.63,2.18],[10,0,-3.92,1.27]],5,6);
       egg(h,11.04,0,-1.14,.86,2.54,1.71,0,6,4);
       for(let p=1;p<=3;p++){
        let t=p/5;
        vane(neck,[x*t-6,y*t,(z-12)*t],[x*t-12,y*t,(z-12)*t+5],2.3,1,3,1.7)
       }
      }
      for(let j of [-1,1]){
       rod(h,[8,j*2.42,-3],[9,j*2.27,-8.3],.92,4);
       if(hi){
        crest(h,0,j*3,6,j,6,3);
        sweep(h,[[6.73,j*2.1,4.02,.56],[4.69,j*4.87,5.27,.83],[-1,j*6.81,5,0]],3,5);
        sweep(h,[[4.66,j*3.14,2.14,.82],[1,j*6.11,.88,.67],[-3,j*7.11,-1.72,0]],14,4)
       }
       gem(h,6,j*3.6,3,1.4,k===21?21:7,.69)
      }
     }else gem(h,5.8,0,2,3,7)
    }
   }
   if(k===8){
    egg(body,0,0,35,6,6,8.71,7,ring,6);
    if(mid)for(let j=0;j<8;j++){
     let a=j*TAU/8,x=cos(a),y=sin(a);
     sweep(body,[[0,0,23,1.4],[x*8,y*8,31,1.33],[x*7,y*7,38,.86],[x*4,y*4,44,0]],3,5)
    }
    hoop(body,0,29,26,3,1.09)
   }
   if(k===3)for(let j of [-1,1])tail(body,-5,j*4,22,25,j*18,4,3,j);
   if(k===17)for(let j of [-1,1])for(let q=0;q<5;q++)vane(body,[0,j*4,35-q*3],[-12-q,j*(20+q),45-q*6],4,2,q%2?4:3)
  }
  function quadruped(){
   style='beast';size=k===21?.78:.9;
   const shell=k===15,heavy=shell||k===8,tall=heavy?12.8:k===13?9.33:9.86,len=k===6?18:16,z=heavy?20:21,
    fox=k===6&&f===1,leopard=k===6&&f===2,ivory=k===6&&!f,
    hide=ivory?4:fox?6:leopard?2:k===13&&f===2?12:1;
   sweep(body,[[-len-3,0,z,2.31],[-len+1,0,z,8.12],[-len+7,0,z,tall*.99],[1,0,z+1,tall*.92],[9,0,z+1,tall*1.12],[15,0,z+3,tall*.94],[19,0,z+5,tall*.52]],hide,ring);
   if(mid)sweep(body,[[-len,0,z+4,4.25],[-8,0,z+5,tall*.64],[7,0,z+6,tall*.7],[16,0,z+6,tall*.53]],0,ring);
   if(mid&&!heavy){
    // Overlapping scale plates follow the changing radius of the spine.
    for(let j=0;j<(hi?8:4);j++){
     const x=14-j*(hi?3.64:6.75),h=z+5+tall*(.7-.1*(j/8)),half=3.92+.55*cos(j);
     vane(body,[x+2,0,h],[x-6.94,0,h+1.21],half,ivory?17:0,j%3===0?3:1,1.61);
     for(let d of [-1,1]){
      let q=hi?3:2;
       for(let i=0;i<q;i++){
        let a=(i+.5)*.46;
        vane(body,[x+1,d*tall*sin(a),z+1+tall*cos(a)],
          [x-6.32,d*(tall+2.6)*sin(a+.24),z+2+tall*cos(a+.24)],2.59,ivory?4:hide,(i+j)%4?1:14,1.27)
       }
     }
    }
   }
   for(let end of [-1,1])for(let s of [-1,1]){
    let y=s*(heavy?8.2:6.48),hind=end<0,dx=hind?2.4:-2.3,phase=s*end;
    let leg=bone(body,12*end,y,z,'leg',phase),foot=bone(leg,dx,0,-10.17,'paw',phase);
    sweep(leg,[[0,0,3.2,heavy?6.27:5.12],[-dx*.4,s*.44,-2.7,heavy?5.84:4.66],[dx,0,-10,heavy?4:3.09]],hide,mid?8:5);
    sweep(foot,[[0,0,.71,heavy?4.21:3.1],[hind?-2:1,0,-3.71,heavy?3.45:2.41],[.7,0,-8.57,heavy?3:2.51]],0,mid?7:4);
    form(foot,2,0,10.17-z,[[0,4.61,3.22],[1.1,4.87,3.46],[2.53,4.46,3.11,-.14,0,16],[3.8,2.65,2.44,-1.2,0,0]],16,mid?8:4);
    if(mid){
     band(foot,.75,0,-7.1,heavy?4.1:3.3,heavy?4:3.4,1.49,3,.95,7);
     for(let j=-1;j<2;j++){
      egg(foot,5.02,j*1.63,11.71-z,1.8,.96,1.5,hide,mid?6:4,3);
      rod(foot,[5,j*1.56,11.86-z],[7.17,j*1.63,10.56-z],.76,4)
     }
     egg(leg,0,s*3,1.5,5,3.4,5.3,heavy?0:hide,8,5)
    }
   }
   const head=bone(body,18,0,heavy?25:28,'neck');
   animalHead(head,k===13&&f===1,k===3&&!f||ivory||k===21);
   if(mid)for(let s of [-1,1]){
    for(let j=0;j<(hi?10:6);j++){
     let t=j/(hi?10:6),a=t*PI*.84;
     let u=14+cos(a)*8,y=s*(tall+1)*sin(a),h=z+tall*cos(a)+5;
     vane(body,[u,y,h],[u-12,s*(tall+3.82)*sin(a),h+3.5-6*t],2.49,
      k===3&&f===2?j%2?2:3:hide,j%3?2:15,2.4)
    }
    sweep(body,[[6,s*tall,z,.44],[6,s*tall*.7,z+8,.64],[7,0,z+tall+2,.67]],14);
    if(hi)for(let i=0;i<7;i++){
     let x=i*3.61-11;
     for(let row=0;row<3;row++){
      let y=s*tall*(1.05-.19*row),h=z+row*4;
      if(leopard||ivory)egg(body,x,y,h,1.27,.59,1.23,0,6,3);
      else vane(body,[x+2,y,h], [x-3.38,y+s*1.4,h-2.16],1.84,row===2?3:0,row%2?1:2,1.12)
     }
    }
   }
   if(shell){
    form(body,0,0,0,[[25,19.9,15.6],[29,22,17.53],[31,22,17.66,0,0,3],[37,17,14,0,0,0],[42,8,7,0,0,1],[43,0]],16,ring);
    if(mid)for(let j=0;j<8;j++){
     let a=j*TAU/8;
     band(body,11.74*cos(a),9.3*sin(a),34,6.25,5.11,5,14,.97,6);
     band(body,11.74*cos(a),9.3*sin(a),39,5.95,4.8,2.28,1,.61,6)
    }
    gem(body,0,0,43,5.28,7);
    if(!f)tail(body,-16,0,30,12,10,6,3,.3);
    if(f!==0)for(let d of [-1,1])sweep(head,[[9,d*3,-4,2.32],[15,d*4,0,1.56],[20,d*3,11,0]],4)
   }
   if(k===8){
    let turret=bone(body,-4,0,32,'wheel',1);
    band(body,-4,0,32,13,12,4,14,1.18);hoop(turret,0,12,13,3,1.4);gem(turret,0,0,12,7,7,1.45);
    if(f===2){let b=bone(head,8,0,-2,'jaw');sweep(b,[[0,0,0,3.74],[6,0,-8,2.52],[6,0,-16,2.16],[12,0,-20,1.71],[16,0,-16,1.54]],17)}
   }
   if(k===21){hoop(body,-8,26,23,3);wingPair(body,29,26)}
   if(k===13&&!f)for(let d of [-1,1])for(let i=-2;i<=2;i++)vane(body,[i*5,d*7,27],[i*5-6,d*14,39],3.8,0,3);
   if(k===13&&f===1)wingPair(body,24,21);
   if(k===13&&f===2)sweep(head,[[0,0,7,3.3],[5,0,16,2.4],[16,0,29,0]],4);
   if(k===3&&f===2)for(let i=0;i<(mid?17:8);i++){
    let a=TAU*i/(mid?17:8),d=sin(a),p=cos(a);
    sweep(head,[[-6,6*p,5*d,3.11],[-4,9*p,9*d,2.27],[-9,16*p,16*d,0]],i%2?2:3)
   }
   let tails=fox||k===13&&!f?9:k===3?3:1;
   for(let i=0;i<tails;i++){
    let w=i-(tails-1)*.5;
    tail(body,-15,w*1.5,21,(tails===9?25:21)-abs(w)*1.7,w*(tails===9?6:4),mid?4:2,i%2?4:hide,i*.4,fox)
   }
  }
  function horizon(){
   if(buildType(k)){
    style='hall';size=.83;
    const r=k===5?11:20;
    for(let j=0;j<(k===4||k===5?3:2);j++){
     const w=r-j*2.25;
     box(root,0,0,j*15,w,w,12,18);
     band(root,0,0,j*15+12,w*1.7,w*1.7,7,19,.45,4)
    }
    gem(root,0,0,k===4||k===5?51:34,4,15,2)
   }else if(flight||beast){
    style=flight?'bird':'beast';size=.85;
    const skin=key===106?12:1;
    sweep(body,[[-19,0,20,3],[-12,0,21,9],[9,0,21,9],[18,0,28,5]],skin,6,true);
    egg(body,19,0,27,8,7,7,skin,5,4);
    for(const s of [-1,1]){
     if(flight){
      let b=bone(body,0,s*5,22,'wing',s);
      for(let j=0;j<5;j++)vane(b,[1,j*s*6,0],[-19,s*(17+6*j),4],6,j<3?skin:3,2)
     }else for(let x of [-10,11]){
      let b=bone(body,x,s*5,20,'leg',s*Math.sign(x));band(b,0,0,-19,2,2,20,0,2,4)
     }
    }
    const count=key===106?9:3;
    for(let j=0;j<count;j++){
     const d=j-(count-1)/2;
     sweep(body,[[-12,d*1.32,20,3],[-26,d*4,25,4.2],[-40,d*7,36-abs(d)*2,0]],j%2?skin:2,4)
    }
   }else{
    style='human';size=.94;
    form(body,0,0,0,[[12,9,10],[27,6,7],[37,7,10],[42,3,4]],1,6);
    egg(body,0,0,46,5,5,7,3,6,4);
    for(const s of [-1,1]){
     let a=bone(body,0,8*s,37,'arm',s),leg=bone(root,0,s*3,23,'leg',s);
     sweep(a,[[0,0,0,4],[1,s*2,-10,3],[9,s*2,-10,2]],16,5,true);
     band(leg,0,0,-22,2.7,3,22,5,1.3,5);
     if(s===-1)rod(a,[3,0,-23],[15,0,k===1?18:10],1.4,3,1,4);
     else if(k===1)rod(a,[8,2,-10],[11,3,-10],10,1,9,7)
    }
    vane(body,[0,0,38],[-13,0,9],8,6,10)
   }
  }
  if(lod===4)horizon();
  else if(buildType(k))complex();

  else if(key===18)rainDragon();
  else if(key===106)spiritFox();
  else if(flight)bird();
  else if(f===1&&[17,8,21,3].includes(k))serpent();
  else if(beast)quadruped();
  else {
   human();
   // Give humans a narrow, upright build. Keep armor and hand-held objects
   // attached by scaling the entire joint hierarchy in the same basis.
   const width=k===17?.91:k===1?.86:.83;
   for(let i=0;i<verts.length;i+=3){verts[i]*=width;verts[i+1]*=width;verts[i+2]*=1.09}
   for(let b of bones){b[1]*=width;b[2]*=width;b[3]*=1.09}
  }
  // Close-range handwork is generated only for the model viewer and inspection lens.
  if(hero){
   if(style==='hall'){
    // A rhythm of transoms and copper end caps across the timber façades.
    for(let s of [-1,1])for(let j=0;j<8;j++){
     const y=s*((k===5?16:k===4?26:24)-.41),x=(j-3.5)*(k===5?3.6:5.44);
     for(let d of [-1,1]){
      rod(root,[x,y,6.4],[x+2.2*d,y,4.71],.18,3,.17,6);
      rod(root,[x,y,4.55],[x+2.2*d,y,6.2],.16,14,.15,6)
     }
     gem(root,x,y,6.7,.51,15,1.16)
    }
   }else if(style==='human'){
    const neck=bones.findIndex(b=>b[4]==='neck');
    if(neck>=0)for(let side of [-1,1]){
     // Chased cheek vanes, tied with silk tassels.
     const knot=bone(neck,-.1,side*4.38,3.53,'locks',side);
     for(let i=0;i<5;i++){
      const p=i*.37;
      sweep(knot,[[0,0,0,.16],[-p,side*p*.4,-2,.29],[-p*2,side*(p+.6),-4,.18],[-p*3,side*(p+1),-5.5-sin(p)*2,0]],i%2?15:6,6)
     }
     for(let i=0;i<7;i++){
      const a=i*.27;
      egg(neck,4.32*cos(a),side*(4.69*sin(a)),6.63+.46*sin(a*3),.29,.29,.28,i===3?7:3,7,5)
     }
    }
    for(const [n,b] of bones.entries()){
     if(b[4]==='knee'){
      for(let j=0;j<4;j++){
       const z=-4.9-j*1.16;
       band(n,-.68,0,z,3.04,3.12,.45,j%2?0:3,.99,12);
       gem(n,2.63,0,z,.29,15)
      }
     }
     if(b[4]==='arm'){
      const s=b[5];
      for(let j=0;j<5;j++){
       let cord=[];
       for(let i=0;i<=12;i++){
        let a=(i/12-.5)*PI;
        cord.push([4.57*sin(a),s*(.57+4.43*cos(a)),.61-j*.89-.79*cos(a),j===0?.34:.19])
       }
       sweep(n,cord,j===0||j===4?3:16,5);
       for(let i of [2,6,10])egg(n,...cord[i].slice(0,3),.26,.28,.21,15,6,4)
      }
     }
    }
   }else if(key!==106){
    // Layered quills and whiskers follow the local joint space.
    for(const [n,b] of bones.entries()){
     if(['neck','hydra'].includes(b[4])){
      for(let side of [-1,1])for(let j=0;j<13;j++){
       const a=(j/12-.5)*2.44,x=1.83*cos(a),y=side*6.83*cos(a),z=1.46+6.44*sin(a);
       sweep(n,[[x,y,z,.62],[-1.8,y*1.11,z*1.07,.84],[-4.61,y*1.29,z*1.24,.56],[-7-2*sin(j),y*1.48,z*1.33,0]],j%6===1?3:j%4===1?2:1,5)
      }
     }
     if(b[4]==='wing'||b[4]==='tip'){
      const s=b[5];
      for(let j=0;j<17;j++){
       const d=j*.76;
       for(let l=0;l<3;l++){
        let x=-3-l*2.54,z=(b[4]==='wing'?d*.24:0)+2.69-l;
        sweep(n,[[x,s*d,z,.22],[x-5,s*(d+1),z-.06,.44],[x-9,s*(d+3),z-1.81,0]],l===1?15:j%4===0?2:1,4)
       }
      }
     }
    }
   }
  }
  // Surface normals in local joint coordinates. Caps and mitred corners use
  // separate vertices. The strip sides share a smoothly shaded profile.
  if(verts.length>300000||bones.length>240)throw Error('Profile exceeds packed mesh bounds: '+id);
  const normals=new Float32Array(verts.length);
  for(let i=0;i<faces.length;i+=4){
   let a=faces[i],b=faces[i+1],c=faces[i+2],x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2],
       u=verts[c]-verts[a],w=verts[c+1]-verts[a+1],t=verts[c+2]-verts[a+2];
   let nx=y*t-z*w,ny=z*u-x*t,nz=x*w-y*u;
   for(let j=i;j<i+3;j++){let l=faces[j];normals[l]+=nx;normals[l+1]+=ny;normals[l+2]+=nz}
  }
  for(let i=0;i<normals.length;i+=3){
   let l=Math.hypot(normals[i],normals[i+1],normals[i+2]);
   if(l){normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l}else normals[i+2]=1
  }
  const model={key,lod,bones,verts:new Float32Array(verts),normals,faces:new (verts.length>65535?Uint32Array:Uint16Array)(faces),rig:new Uint8Array(rig),style,size};
  library.set(id,model);return model
 }
 function animate(model,t,yaw,walk,swing,fall,tilt,local=null,cast=0,stance=null){
  let {style,key}=model,k=key%100,f=Math.floor(key/100);
  const pose=[],root=mat(0,0,0,tilt,0,0),human=style==='human',hall=style==='hall',
   bird=style==='bird',beast=style==='beast',gait=sin(t)*walk,heel=cos(t)*walk,flap=sin(t*.79),
   breath=sin(t*.92),heavy=k===1||k===17,robust=k===15||k===8,ritual=k===2||k===20||k===16,
   action=min(1,max(0,swing)),charge=min(1,max(0,cast)),faint=fall*fall*(3-2*fall);
  // Planar two-link inverse kinematics. Authored bind offsets are included
  // in the thigh and shin vectors. The ankle counters both parent rotations.
  let legs;
  if(human&&model.lod<=1&&!fall){
   legs={};
   for(const s of [-1,1]){
    const forward=-s*gait*6.3-1.3*charge+action*2.2*s;
    const up=Math.max(0,s*heel)*3.4+charge*1.9+(stance?.[s]||0);
    const reach=23.28-up,L1=12.32,L2=11.37;
    const c=clamp((reach*reach+forward*forward-L1*L1-L2*L2)/(2*L1*L2),-.98,.999);
    const k=Math.acos(c),r=Math.atan2(-forward,reach)-Math.atan2(L2*sin(k),L1+L2*cos(k));
    legs[s]=[r+.11,k-.185,-r-k+.075+.12*s*gait]
   }
  }
  for(let [parent,x,y,z,axis,sg] of model.bones){
   let rx=0,ry=0,rz=0;
   switch(axis){
    case 'root':
     rz=yaw;rx=faint*1.44;
     if(!hall)z=bird?-flap*1.71:(human?.86:1.38)*gait*gait;
     z-=faint*2;break;
    case 'chest':{
     const pivot=human?26:beast?19:0;
     if(!hall){
      ry=(human?.054:.048)*walk+.018*breath+(human?.16:.22)*action;
      rx=(human?.034:.062)*heel;rz=gait*(human?.115:.058)-action*(heavy?.35:.12);
      z+=(human?.41:.82)*breath;
      if(charge){
       rz+=charge*(heavy?.66:.22*f);
       ry+=charge*(!k?.38:k===6?-.32:ritual?-.24:-.11);
       z+=charge*(heavy?-1.94:ritual?2.24:-.82)
      }
      // Rotate the chest around the waist so the stride stays planted.
      x+=action*(human?1.43:4.43)-pivot*sin(ry);
      y+=pivot*sin(rx);
      z+=pivot*(1-cos(ry)*cos(rx))
     }
     break
    }
    case 'spine':ry=.132*sin(t*.73-sg)+.041;rz=.157*cos(t*.52-sg);break;
    case 'brush':ry=.113*sin(t*.69-sg)+.062*walk;rz=.083*cos(t*.88+sg);rx=.082*charge;break;
    case 'ear':rx=sg*(.12+.25*max(0,cos(t*3.4+sg))**9);ry=-.14*walk-.3*action;break;
    case 'mantle':ry=.04+.24*walk+.075*sin(t*1.5+sg*.45)+.18*charge;rx=.032*cos(t+sg*.28);break;
    case 'neck':
     ry=-.046*sin(t+sg)+action*(beast?.22:.11)+charge*(f===1?.39*sin(t+sg):-.34);
     rz=.092*sin(t*.63+sg)-gait*.034;
     if(style==='serpent'){rx=.086*cos(t+sg);rz+=.14*sin(t*.57+sg)}
     break;
    case 'hydra':rz=sg*TAU/7.2+.23*cos(t*.61+sg);ry=.082*sin(t*.92+sg)+.18*charge;break;
    case 'jaw':ry=.055+.09*(1+cos(t*.69))+.44*action+.67*charge;break;
    case 'leg':
     if(legs){ry=legs[sg][0];rx=.01*sg;break}
     ry=(human?.45:robust?.34:.59)*gait*sg-(human?.27:.16)*max(0,sg*heel)-.15*charge;
     rx=.04*sg*(1+action+charge);break;
    case 'knee':ry=legs?legs[sg][1]:.08+.89*max(0,heel*sg)+.27*charge;break;
    case 'foot':ry=legs?legs[sg][2]:-.44*gait*sg-.51*max(0,sg*heel);break;
    case 'paw':ry=.58*max(0,heel*sg)-.12*charge;break;
    case 'arm':
     ry=-(k?.31:.51)*gait*sg+(sg===1&&heavy?-.22:0)-action*(sg===1?.56:ritual?1.21:.89);
     rx=sg*(.19+.046*breath+.21*action);rz=.07*gait;
     if(charge){ry-=charge*(ritual?1.52:sg===1?.41:.97);rx+=sg*charge*(ritual?.61:.33);rz+=sg*charge*.5}
     break;
    case 'wrist':
     ry=.24*heel*sg+.04*sin(t*.66+sg)+(k?.16:.51)+action*(k?.94:.27)-charge*(ritual?.45:.13);
     rx=.12*sg*charge;break;
    case 'wing':rx=sg*(.12+flap*.59+action*.4-charge*.34);rz=sg*(.15+.12*cos(t*.79));break;
    case 'tip':rx=sg*(.34*sin(t*.79-1.14)-.05+.2*charge);break;
    case 'talon':ry=.34+.14*cos(t+sg)-action*.89;break;
    case 'tail':ry=.16*sin(t*.78+sg)+.061*charge;rz=.16*cos(t*.53+sg);break;
    case 'plume':ry=.21+.09*sin(t*.66)+.14*heel+.41*charge;rz=.16*sin(t*.73);break;
    case 'locks':ry=.14+.12*cos(t*.62+sg)+.27*walk+.36*charge;rx=sg*.061*breath;break;
    case 'sash':ry=.15+.19*walk+.29*charge+.079*breath;rx=sg*(.17+.16*action);break;
    case 'silk':ry=.077*sin(t*.59-abs(sg)*6)+.044*walk+.087*charge;rx=.05*cos(t*.55-abs(sg)*4);rz=.032*sin(t*.67+abs(sg)*5);break;
    case 'streamer':rz=.32*sg*sin(t*1.2+sg);ry=.1*breath;break;
    case 'wheel':rz=t*.15*sg;rx=t*.13*sg;break;
    case 'fin':rx=.09*sin(t+sg);ry=.12*cos(t+sg);break
   }
   if(stance?.impact&&axis==='chest'){ry-=stance.impact*.18;rx+=stance.impact*.086}
   if(local)local.push([x,y,z,rx,ry,rz]);
   pose.push(compose(parent<0?root:pose[parent],mat(x,y,z,rx,ry,rz)))
  }
  return pose
 }
 let work=new Float32Array(20000),depth=new Float32Array(20000);
 function raster(f,k,t,yaw,walking,swing,fall,pitch,light,n,accent,boost){
  let m=make(f,k,n>200?1:n<94?3:2),pose=animate(m,t,yaw,walking,swing,fall,pitch);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  let cc=canvas.getContext('2d'),im=cc.createImageData(n,n),pix=im.data;
  const {verts,rig,faces}=m,scale=n/115*m.size;
  if(work.length<verts.length)work=new Float32Array(verts.length);
  if(depth.length<n*n)depth=new Float32Array(n*n);
  let xyz=work,colors=paints[f];
  depth.fill(-1e5,0,n*n);
  // Rotate so the depth axis points toward the observer.
  for(let i=0;i<verts.length;i+=3){
   let p=pose[rig[i/3]],x=verts[i],y=verts[i+1],z=verts[i+2];
   xyz[i]=n*.5+scale*(p[0]*x+p[1]*y+p[2]*z+p[3]);
   xyz[i+1]=n*.68+scale*(p[4]*x+p[5]*y+p[6]*z+p[7]);
   xyz[i+2]=scale*(p[8]*x+p[9]*y+p[10]*z+p[11])
  }
  let lx=-.51+.24*sin(light),ly=-.68,lz=.53+.2*cos(light),inv=1/Math.hypot(lx,ly,lz);lx*=inv;ly*=inv;lz*=inv;
  for(let j=0;j<faces.length;j+=4){
   const a=faces[j],b=faces[j+1],c=faces[j+2],q=faces[j+3];
   let x=xyz[a],y=xyz[a+1],z=xyz[a+2],bx=xyz[b],by=xyz[b+1],cx=xyz[c],cy=xyz[c+1];
   const x0=max(0,Math.ceil(min(x,bx,cx))),x1=min(n-1,Math.floor(max(x,bx,cx))),
         y0=max(0,Math.ceil(min(y,by,cy))),y1=min(n-1,Math.floor(max(y,by,cy)));
   if(x0>x1||y0>y1)continue;
   const u=bx-x,v=by-y,w=xyz[b+2]-z,r=cx-x,s=cy-y,o=xyz[c+2]-z;
   let nz=u*s-v*r;
   if(abs(nz)<.001)continue;
   let nx=v*o-w*s,ny=w*r-u*o,D=1/nz,il=(nz<0?-1:1)/sqrt(nx*nx+ny*ny+nz*nz);
   nx*=il;ny*=il;nz*=il;
   let sun=nx*lx+ny*ly+nz*lz,shine=max(0,sun*2*nz-lz);
   let gold=q===3||q===2,lit=q===7?1.09:.42+.51*max(0,sun)+.05*(1-ny);
   let reflection=(gold?65:22)*shine**10+16*(1-nz)**3+accent*70+(boost?13:0);
   const base=colors[q],R=base[0]*lit+reflection,G=base[1]*lit+reflection*.89,B=base[2]*lit+reflection*.69+8*(1-sun);
   let du=s*D,dv=-v*D;
   for(let j=y0;j<=y1;j++){
    let A=((x0-x)*s-(j-y)*r)*D,B2=((j-y)*u-(x0-x)*v)*D;
    for(let i=x0,idx=j*n+x0;i<=x1;i++,idx++,A+=du,B2+=dv){
     if(A<-.00005||B2<-.00005||A+B2>1.00005)continue;
     let Z=z+A*w+B2*o;
     if(Z<=depth[idx])continue;
     depth[idx]=Z;let a=idx*4;pix[a]=R;pix[a+1]=G;pix[a+2]=B;pix[a+3]=255
    }
   }
  }
  cc.putImageData(im,0,0);return canvas
 }
 // Keep the CPU path usable on mobile browsers without GPU access.
 function frame(a,t,n=100,fall=0,showcase=false){
  let dir=a.dir??(a.face<0?PI:0),building=buildType(a.k),hit=a.hit>0?1:0;
  let time=building?t*1.2:a.walking?t*10:!ground(a)?t*8:t*2.2,step=building&&![10,12].includes(a.k)?0:Math.round(time/PI*4)%80;
  let yaw=building?.68:Math.round(dir*8/PI)*PI/8,sw=a.swing>0?Math.round(sin(PI*a.swing/.24)*4):0;
  let lamp=(Math.floor(t*.65)%12),dead=Math.round(fall*7),motion=+!!a.walking,boost=+(a.boost>0);
  let id=[n,a.f,a.k,step,yaw,sw,lamp,hit,dead,motion,boost].join('.');
  if(showcase)return raster(a.f,a.k,time,dir,motion,sw*.25,fall,.99,t*.49,n,hit,boost);
  if(cache.has(id))return cache.get(id);
  let img=raster(a.f,a.k,step*PI/4,yaw,motion,sw*.25,dead/7,.79,lamp*PI/6,n,hit,boost);
  if(cache.size>=400)cache.delete(cache.keys().next().value);
  cache.set(id,img);return img
 }
 let previews=new Map();
 function thumbnail(f,k){
  let id=f*100+k;if(previews.has(id))return previews.get(id);
  let canvas=raster(f,k,1,.79,0,0,0,1.08,0,160,0,0);
  let thumb=document.createElement('canvas');thumb.width=thumb.height=112;
  thumb.getContext('2d').drawImage(canvas,-24,-8);
  const result=thumb.toDataURL('image/png');previews.set(id,result);return result
 }
 const shadows=new WeakMap;
 function shadow(model){
  if(shadows.has(model))return shadows.get(model);
  let q=document.createElement('canvas'),d=q.getContext('2d');
  q.width=q.height=64;d.drawImage(model,0,0,64,64);d.globalCompositeOperation='source-in';d.fillStyle='#060c18';d.fillRect(0,0,64,64);
  shadows.set(model,q);return q
 }
 return {frame,thumbnail,make,animate,raster,paints,shadow}
})();
