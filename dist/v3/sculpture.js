'use strict';
/* 雕塑工坊。局部坐标 x 向前，z 向上。三角网格、分层骨骼、正交投影、浮点深度缓冲。 */
const Pavilion=(()=>{
 const cache=new Map(),library=new Map(),{cos,sin,PI,abs,max,min,sqrt}=Math;
 const palettes=[
 ['#0b393f','#087b77','#71dfba','#fee09b','#e2f7df','#262639','#b83b32','#84ffde'],
 ['#3d1923','#b33127','#ff7648','#ffd686','#d2ba98','#292336','#00a399','#ffb899'],
 ['#462558','#ac5712','#f39c29','#ffe491','#fff3db','#392d51','#139bc1','#fff8ac']];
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
 function make(f,k){
  let bones=[],verts=[],faces=[],rig=[],key=f*100+k;
  function bone(parent,x,y,z,axis='',phase=1){return bones.push([parent,x,y,z,axis,phase])-1}
  function v(b,x,y,z){rig.push(b);verts.push(x,y,z);return verts.length-3}
  function face(a,b,c,col){faces.push(a,b,c,col)}
  function band(b,x,y,z,r,s,h,col,top=.8,n=8,offset=0,tilt=0){
   let lo=[],hi=[];
   for(let i=0;i<n;i++){
    let t=(i+.5)*PI*2/n,l=cos(t)*r,w=sin(t)*s;
    lo.push(v(b,x+l,y+w,z+tilt*l));hi.push(v(b,x+l*top+offset,y+w*top,z+h+tilt*l*top))
   }
   for(let i=0;i<n;i++){
    let j=(i+1)%n;face(lo[i],lo[j],hi[i],col);face(hi[i],lo[j],hi[j],col);
    if(i>0&&i<n-1){face(hi[0],hi[i],hi[j],col);face(lo[0],lo[j],lo[i],col)}
   }
  }
  function rod(b,p,q,r,col,end=0,n=5){
   let [x,y,z]=p,a=q[0]-x,c=q[1]-y,d=q[2]-z,l=Math.hypot(a,c,d)||1; a/=l;c/=l;d/=l;
   let h=Math.hypot(a,c),u=h?-c/h:1,vv=h?a/h:0,lo=[],hi=[];
   for(let i=0;i<n;i++){
    let t=TAU*i/n,ux=u*cos(t)-d*vv*sin(t),uy=vv*cos(t)+d*u*sin(t),uz=(a*vv-c*u)*sin(t);
    lo.push(v(b,x+r*ux,y+r*uy,z+r*uz));hi.push(v(b,q[0]+end*ux,q[1]+end*uy,q[2]+end*uz))
   }
   for(let i=0;i<n;i++){let j=(i+1)%n;face(lo[i],lo[j],hi[i],col);if(end)face(hi[i],lo[j],hi[j],col);
    if(i>0&&i<n-1){face(lo[0],lo[j],lo[i],col);if(end)face(hi[0],hi[i],hi[j],col)}}
  }
  function gem(b,x,y,z,r,col,zz=1){band(b,x,y,z-r*zz,0.01,.01,r*zz,col,r/.01,6);band(b,x,y,z,r,r,r*zz,col,.01,6)}
  function hoop(b,x,z,r,color,w=1.2){
   for(let i=0;i<16;i++){let t=TAU*i/16,d=TAU/16;rod(b,[x,r*sin(t),z+r*cos(t)],[x,r*sin(t+d),z+r*cos(t+d)],w,color,w,4)}
  }
  const root=bone(-1,0,0,0,'root'),body=bone(root,0,0,0,'chest');
  let style='',size=1;
  const beast=k===3||k===6||k===8||k===13||k===15||k===21||k===17&&f===1;
  const flight=[7,18,19].includes(k)||f===2&&k===21;
  function crowns(head,z,beak,variant){
   band(head,0,0,z,7,7,7,0,1.13);
   band(head,1,0,z+1,7,6.8,5,4,.93);
   band(head,0,0,z+5.5,8.5,9.2,3,3,.9);
   band(head,-1,0,z+8,8.3,8.4,5,1,.48);
   for(let d of [-1,1]){
    rod(head,[6,d*2,z+3.2],[7,d*5,z+4.6],1.1,0,1.2,4);
    gem(head,7.5,d*3,z+3.9,1.04,7,.6);
    if(variant!==0){
     rod(head,[0,d*5,z+9],[-3-f*2,d*(8+f),z+17],2.35,3,1);
     rod(head,[-3-f*2,d*(8+f),z+17],[f===1?-1:-10,d*(10+f),z+22+(variant%3)*2],1.35,f===0?4:3);
     if(!f)rod(head,[-2,d*7,z+14],[2,d*11,z+19],1,3)
    }
   }
   if(beak)rod(head,[6,0,z+3],[18,0,z+1],3.6,3);
   else if(variant)gem(head,7.3,0,z+8,2.3,7,1.5);
   if(f===2&&variant)hoop(head,-5,z+7,12,3,.75)
  }
  function wings(b,h,span){
   for(let s of [-1,1]){
    let w=bone(b,0,5*s,h,'wing',s),tip=bone(w,0,span*.5*s,4,'tip',s);
    rod(w,[0,0,0],[0,s*span*.56,4],6,1,3);
    for(let j=0;j<10;j++){
     let o=j/10,r=j<5?w:tip,d=o-(j<5?0:.5),z=j<5?7*o:0;
     rod(r,[1,span*s*d,z],[-23+14*o,s*span*(d+.23),z+(f===0?3:6)+3*sin(j)],4.9,j<3?1:j%2?4:2,.15,5);
     rod(r,[4,span*s*d,z+1],[-7,s*span*(d+.15),z+3],2.85,j%3?3:1,.65,4)
    }
   }
  }
  function tail(parent,x,y,z,length,spread,count,col,wiggle){
   let last=bone(parent,x,y,z,'tail',wiggle);
   for(let j=0;j<count;j++){
    let p=length/count,r=4.3-2.6*j/count;
    rod(last,[0,0,0],[-p,spread/count,3],r,j===count-1?3:col,r*.83,6);
    last=bone(last,-p,spread/count,3,'tail',wiggle+j*.17)
   }
   gem(last,0,0,0,2.8,7)
  }
  if(buildType(k)){
   style='hall';size=.92;
   const tier=k===4?3:k===5?3:k===11?1:2,rad=k===5?14:k===4?24:21;
   band(root,0,0,0,rad+6,rad+6,4,5,.96,8);
   band(root,0,0,4,rad+4,rad+4,2,3,1,8);
   for(let j=0;j<tier;j++){
    let z=6+j*14,r=rad*(1-j*.17);
    band(root,0,0,z,r*.78,r*.78,11,0,.96,8);
    for(let u=0;u<8;u++){
     let a=u*PI/4,x=cos(a)*r,y=sin(a)*r;
     rod(root,[x*.7,y*.7,z],[x*.7,y*.7,z+12],1.9,3,1.45,6);
     rod(root,[x*.75,y*.75,z+9],[x*1.25,y*1.25,z+15],2.4,3,.4);
     if(j===0&&k!==11)gem(root,x*.77,y*.77,z+6,1.85,7,1.8)
    }
    band(root,0,0,z+10,r*1.19,r*1.19,1.5,3,.96);
    band(root,0,0,z+11,r*1.13,r*1.13,7,1,.35);
    band(root,0,0,z+16,r*.49,r*.49,2,2,.86)
   }
   // Segment each eave into raised tile ribs. Alternate bronze ends and glaze.
   for(let j=0;j<tier;j++){
    let z=6+j*14,r=rad*(1-j*.17);
    for(let i=0;i<48;i++){
     let d=i*TAU/48,dx=cos(d),dy=sin(d),a=.924/cos(d-Math.round(d*4/PI)*PI/4);
     rod(root,[dx*r*.43*a,dy*r*.43*a,z+17.7],[dx*r*1.135*a,dy*r*1.135*a,z+11.4],.33,i%6?0:3,.48,4);
     if(i%6===3){rod(root,[dx*r*a,dy*r*a,z+12],[dx*r*1.42,dy*r*1.42,z+16],1.63,3,.42);gem(root,dx*r*1.33,dy*r*1.33,z+12,1.5,7,1.8)}
     if(i%2===1)rod(root,[dx*r*.747,dy*r*.747,z+3],[dx*r*.747,dy*r*.747,z+8],.75,7,.81,4)
    }
   }
   let z=tier*14+8;
   if(f===0){
    for(let i=0;i<8;i++){let a=i*PI/4;gem(root,cos(a)*(rad+2),sin(a)*(rad+2),8,3.5,4,2.3)}
    if(k===4||k===10)hoop(root,0,z+9,14,3,.9)
   }else if(f===1){
    for(let i=0;i<9;i++){
     let a=i*TAU/9,r=rad+4,b=bone(root,cos(a)*r,sin(a)*r,4,'fin',i);
     rod(b,[0,0,0],[cos(a)*5,sin(a)*5,z*.48],4,0,3);
     rod(b,[cos(a)*5,sin(a)*5,z*.48],[-cos(a)*8,-sin(a)*8,z*.8],3.2,2,.24);
     gem(b,0,0,7,5,6,1.32)
    }
   }else{
    let b=bone(root,0,0,z+5,'wheel');hoop(b,0,0,15,3,1.9);
    for(let i=0;i<16;i++){let a=i*TAU/16;rod(b,[0,14*cos(a),14*sin(a)],[0,23*cos(a),23*sin(a)],2.1,i%2?2:3)}
   }
   if(k===4||k===9){
    for(let i=0;i<6;i++)band(root,rad-3+i*2,0,i*.7,11-i,12-i,1.1,i%2?3:5,.99,8);
    for(let d of [-1,1]){rod(root,[rad,d*12,0],[rad,d*12,28],.8,3,.7);band(root,rad,d*12,14,.8,4,12,6,.9,6);gem(root,rad+1,d*12,20,2,3,1.7)}
   }

   if([10,12].includes(k)){let b=bone(root,0,0,z+6,'wheel');hoop(b,0,0,13,3);gem(b,0,0,0,8,7,1.4);if(k===12)hoop(b,0,0,18,2)}
   else{band(root,0,0,z,4,4,8,3,.12);gem(root,0,0,z+9,3,7)}
   if(k===9||k===4)for(let s of [-1,1]){band(root,0,s*rad,5,6,6,14,1);band(root,0,s*rad,19,9,9,7,3,.01)}
  }else if(flight){
   style='bird';size=k===21?.83:k===18?.78:.86;
   let head=bone(body,10,0,21,'neck');
   rod(body,[-18,0,15],[7,0,18],5,0,9,8);rod(body,[7,0,18],[12,0,23],8,1,5,7);
   crowns(head,0,true,k);wings(body,19,k===7?31:k===18?37:k===21?38:25);
   if(k===21||k===7&&f===2){
    rod(body,[4,0,16],[-3,0,3],3,3,1.2);rod(body,[-3,0,3],[1,0,2],1.8,0,1);
    if(k===21){
     hoop(body,-7,26,22,3,2.1);hoop(body,-7,26,27,2,1);
     for(let i=0;i<12;i++){
      let d=TAU*i/12;rod(body,[-7,25*cos(d),26+25*sin(d)],[-7,32*cos(d),26+32*sin(d)],3,i%2?4:3)
     }
    }
   }
   if(k===7&&!f){rod(head,[0,0,11],[-5,0,21],5,6,1.2);rod(head,[10,0,3],[26,0,-2],2.6,5)}
   if(k===19&&f===0)gem(head,20,0,0,4,6);
   if(k===19&&f===2){for(let j=-2;j<=2;j++)rod(body,[-9,j*3,16],[-36,j*7,26+4*cos(j)],4.2,j%2?2:6)}
   if(k===18&&!f){for(let j=0;j<6;j++)gem(body,-5-j*5,0,18+2*j,6-j*.6,j%2?3:1)}
   for(let d=-1;d<=1;d++)tail(body,-11,d*3,16,19+(k===19?11:3),d*11,3,d===0?3:2,d);
   if(k===18)hoop(body,-3,22,18,3,1);
   if(k===19)gem(body,6,0,8,7,7,1.25);
   for(let s of (k===19&&f===2?[0]:[-1,1]))rod(body,[-3,s*4,15],[-10,s*6,5],2.4,3,.55)
  }else if(f===1&&(k===17||k===8||k===21||k===3)){
   style='serpent';size=k===21?.72:k===8?.78:.84;
   let n=k===21?9:k===8?9:1;
   for(let i=0;i<25;i++){
    let a=i*.43,b=a+.43,l=18+i*.17;
    rod(body,[l*cos(a),l*sin(a),7+i*.37],[l*cos(b),l*sin(b),7+(i+1)*.37],7.6,i%3===0?3:1,7.6,7)
   }
   for(let i=0;i<n;i++){
    let a=n===1?0:TAU*i/n,r=n===1?8:29,z=n===1?39:38-8*cos(a)+(i%2)*7;
    let neck=bone(body,0,0,12,'neck',i);
    let h=bone(neck,r*cos(a),r*sin(a),z-12,'neck',i*.8);
    rod(neck,[0,0,0],[r*cos(a),r*sin(a),z-12],n===1?10:6,i%2?1:0,n===1?8:4.3,7);
    if(n===1){crowns(h,0,false,k);if(k===17)for(let j of [-1,1])rod(h,[0,j*6,1],[-11,j*22,-7],6,2,1.6)}
    else{band(h,0,0,-2,7,6,8,1,1.1,6);band(h,0,0,5,7,6,3,3,.45,6);gem(h,6,0,2,3,i%2?7:3)}
    rod(h,[1,0,0],[11,0,-2],5.2,2,3.8,6);
    for(let j of [-1,1]){rod(h,[7,j*3,-1],[9,j*4,-8],1.5,4);rod(h,[0,j*3,5],[-6,j*6,13],2,3)}
   }
   if(k===8){gem(body,0,0,38,11,7,1.9);hoop(body,0,29,26,3,1.5)}
   if(k===3)for(let j of [-1,1])tail(body,-5,j*4,22,25,j*18,4,3,j);
  }else if(beast){
   style='beast';size=k===21?.83:.88;
   let tall=k===15||k===8?13:10,len=k===6?18:16;
   rod(body,[-len,0,19],[len,0,22],tall,1,tall+1,9);
   rod(body,[-len+1,0,23],[len,0,27],tall*.77,0,tall*.85,8);
   for(let end of [-1,1])for(let s of [-1,1]){
    let leg=bone(body,12*end,s*7,19,'leg',s*end),foot=bone(leg,-3,0,-10,'paw',s*end);
    rod(leg,[0,0,2],[-3,0,-9],5.5,2,3.7);
    rod(foot,[0,0,1],[2,0,-8],3.7,0,2.5);
    band(foot,4,0,-10,5,3,4,3,.65,6)
   }
   const heads=k===21&&f===1?5:k===8&&f===1?3:1;
   for(let i=0;i<heads;i++){
    let off=i-(heads-1)*.5,h=bone(body,16-abs(off)*6,off*11,25+(heads>1?10-abs(off)*4:0),'neck',i+1);
    if(heads>1)rod(h,[-9,-off*7,-11],[0,0,2],6,2,5);
    crowns(h,0,k===21&&f===2,k);rod(h,[5,0,1],[15,0,-1],5.3,4,3.8,6);
    for(let s of [-1,1])rod(h,[8,6*s,3],[1,11*s,-5],1.6,3)
   }
   for(let j=-2;j<=2;j++){
    let x=j*6;
    band(body,x,0,24,5,tall+2,6,j%2?3:2,.56,6,-4);
    if(k!==15)rod(body,[x,0,29],[x-6,0,33+(k===13?7:2)],3.5,3)
   }
   if(k===15){band(body,0,0,28,22,17,7,3,.91);band(body,0,0,34,19,15,8,0,.42);gem(body,0,0,42,6,7)}
   if(k===8){let turret=bone(body,-4,0,32,'wheel');hoop(turret,0,9,13,3,1.8);gem(turret,0,0,10,8,7,1.45)}
   if(k===21&&f!==1){hoop(body,-8,26,23,3);wings(body,29,26)}
   if(k===6&&f===0)for(let q of [-1,1]){for(let i=0;i<3;i++){gem(body,i*9-9,10*q,23,4,4);gem(body,i*9-9,13*q,23,2,0)}}
   if(k===6&&f===2)for(let d of [-1,1])for(let i=-2;i<=2;i++)gem(body,6*i,d*10,21+(i%2)*4,2.7,0);
   if(k===13&&f===0)for(let d of [-1,1])for(let i=-2;i<=2;i++)rod(body,[i*5,d*7,27],[i*5-6,d*14,39],3.8,0);
   if(k===13&&f===1)wings(body,24,21);
   if(k===13&&f===2)rod(body,[17,0,33],[35,0,55],4.8,4);
   if(k===15&&!f){for(let i=0;i<6;i++){let d=TAU*i/6;band(body,11*cos(d),9*sin(d),32,6,6,6,1,.6,6)}tail(body,-16,0,30,12,10,6,3,.3)}
   if(k===15&&f===2)rod(body,[25,0,26],[36,0,43],6,4);
   if(k===3&&f===2)for(let i=0;i<13;i++){let d=TAU*i/13;gem(body,13,13*cos(d),27+13*sin(d),6,i%2?2:3,1.25)}
   let tails=k===6&&f===1||k===13&&f===0?9:k===3?3:1;
   for(let i=0;i<tails;i++){let w=(i-(tails-1)*.5);tail(body,-15,w*2,20,(tails===9?24:16)-abs(w)*1.5,w*(tails===9?6:4),4,i%2?4:2,i*.3)}
  }else{
   style='human';size=.88;
   const robe=[2,16,20].includes(k),heavy=[1,17].includes(k);
   for(let s of [-1,1]){
    let leg=bone(root,0,s*4.5,20,'leg',s),shin=bone(leg,1,0,-9,'knee',s);
    band(leg,1,0,-10,3.8,4,11,5,1.12);
    band(shin,0,0,-10,3.4,3.7,10,0,1.1);band(shin,0,0,-3,4.1,4.1,2.4,3);
    band(shin,2,0,-11,5.7,3.8,4,5,.92);
    let arm=bone(body,0,s*10,32,'arm',s),wrist=bone(arm,1,s*2,-10,'wrist',s);
    rod(arm,[0,0,0],[1,s*2,-10],4.4,1,3);
    rod(wrist,[0,0,0],[8,0,-4],3.3,3,2.5);gem(wrist,8,0,-4,3,5);
    band(arm,0,0,-4,heavy?8:6,heavy?7:5,5,3,.89,6,-1);
    band(arm,-1,0,1,heavy?7:5,heavy?6:4,4,1,.54,6,-3);
    if(s===1&&heavy){rod(wrist,[6,0,-3],[9,2,-3],11.8,3,10,8);rod(wrist,[9,2,-3],[12,3,-3],9,1,7,8);gem(wrist,13,3,-3,5,7)}
    if(s===-1&&k){
     rod(wrist,[6,0,-17],[12,0,17],1.45,3,1.35,6);gem(wrist,12,0,18,robe?5.3:3.8,7,1.45);
     if(k===14||k===20)hoop(wrist,11,16,k===20?8:6,3,1)
    }
   }
   band(body,0,0,robe?5:14,robe?14:11,robe?16:13,robe?17:8,1,.58,8);
   band(body,0,0,20,7,8,13,0,1.36,8);
   for(let z of [20,24,28,32])band(body,1,0,z,7+(z-19)*.22,8+(z-18)*.24,2.35,z===20?3:2,.96);
   gem(body,10,0,30,3.5,7,1.23);
   let head=bone(body,0,0,34,'neck');
   if(k===17&&f===2){
    band(body,0,0,19,12,15,15,0,1.2);
    for(let d of [-1,1]){gem(body,13,d*6,30,3.6,7,.6);rod(body,[8,11*d,34],[13,d*3,31],2.4,3,1.3)}
    band(body,3,0,21,11,11,2.6,6,.84);hoop(body,-9,25,20,3,1.8)
   }else crowns(head,0,false,k);
   if(k===14)for(let j of [-1,1])for(let i=0;i<4;i++)rod(body,[-6,j*6,26+i*3],[-21,j*(16+i*2),21+i*9],3.6,i%2?2:4,.6);
   if(k===20)for(let i=0;i<7;i++){let a=TAU*i/7;gem(body,-8,22*cos(a),33+22*sin(a),3,7)}
   if(k===2){band(head,0,0,12,11,10,5,3,.7,7);band(head,-1,0,16,7,7,8,1,.27,6)}
   if(k===16&&f===1)for(let d of [-1,1])rod(head,[2,d*4,9],[-12,d*18,15],5,2,.9);
   if(!k){band(head,0,0,7,14,14,6,3,.18,10);band(body,-10,0,18,7,8,16,1,1.07);gem(body,-10,0,34,6,7)}
   if(k===16){for(let s of [-1,1])rod(head,[0,s*3,9],[-7,s*8,26],3,4,1.7)}
   if(k===20||k===14)hoop(body,-9,33,k===20?21:15,3,k===20?1.8:1);
   if(k===17)for(let s of [-1,1])rod(body,[1,s*9,31],[-12,s*17,44],4,3);
   tail(body,-5,0,33,robe?23:12,0,3,6,.8)
  }
  // Secondary silhouettes use the same joint hierarchy in portraits, GLB and battle.
  if(style==='human'){
   for(let side of [-1,1]){
    let cape=bone(body,-6,side*6,32,'sash',side);
    for(let j=0;j<5;j++){
     band(cape,-2-j*1.4,side*j*.96,-4.4*j,2,5,4.9,j===4?3:f===1?6:1,1,6,1.5);
     gem(cape,-4-j*1.4,side*j*.96,-4.4*j,1.14,3)
    }
    if(f===1)for(let j=0;j<4;j++)rod(body,[0,side*10,26-j*3],[-10,side*(21-j),35-j*3],3.1,j%2?2:6)
    if(f===2)for(let j=0;j<5;j++)rod(body,[-5,side*9,30-j*2],[-20,side*(21-j),47-j*4],2.6,j%2?3:4);
    if(f===0&&k===1)for(let j=0;j<4;j++)band(body,-1,side*11,23+j*2.5,7,5,2.7,j%2?1:3,.88,7)
   }
   if(!k)for(let i=0;i<12;i++){let a=i*PI/6;rod(body,[-11+6*cos(a),7*sin(a),18],[-11+7*cos(a),9*sin(a),34],.71,3,.71)}
  }
  if(style==='beast'&&k===6&&!f)for(let d of [-1,1]){
   let b=bone(body,16,d*4,33,'antler',d);
   for(let j=0;j<4;j++){rod(b,[-4*j,d*4*j,j*5],[-4*j-4,d*(4*j+4),5*j+5],1.8,4,1.3);rod(b,[-4*j,d*4*j,j*5],[1-4*j,d*(4*j+2),5*j+9],1.3,3)}
  }
  const model={key,bones,verts:new Float32Array(verts),faces:new Uint16Array(faces),rig:new Uint8Array(rig),style,size};
  library.set(key,model);return model
 }
 function animate(model,t,yaw,walk,swing,fall,tilt,local=null,cast=0){
  const pose=[],gait=sin(t)*walk,flap=sin(t*.79),root=mat(0,0,0,tilt,0,0);
  for(let [parent,x,y,z,axis,sg] of model.bones){
   let rx=0,ry=0,rz=0;
   switch(axis){
    case 'fin':rx=.11*sin(t+sg);ry=.15*cos(t+sg);break;
    case 'antler':ry=.42*cast;rx=sg*.48*cast;break;
    case 'sash':ry=.32+.22*sin(t*.6)*walk+.4*cast;rx=sg*(.08+.14*sin(t*.41));break;
    case 'root':rz=yaw;z=walk*1.8*abs(gait)+.52*sin(t*.5);rx=fall*1.48;z-=fall*5;break;
    case 'chest':ry=swing*.31;rz=gait*.08-swing*.2;x=7*swing;break;
    case 'neck':ry=-.085*sin(t+sg)+swing*.18;rz=.1*sin(t*.63+sg);break;
    case 'leg':ry=.68*gait*sg;break;
    case 'knee':case 'paw':ry=max(0,-gait*sg)*.75;break;
    case 'arm':ry=-gait*sg*.48+swing*1.35;rx=sg*(.07+swing*.25);break;
    case 'wrist':ry=-.03+swing*.7;break;
    case 'wing':rx=sg*(.11+flap*.6+swing*.4);rz=sg*.15;break;
    case 'tip':rx=sg*(.34*sin(t*.79-1.14)-.05);break;
    case 'tail':ry=.17*sin(t*.9+sg);rz=.18*cos(t*.5+sg);break;
    case 'wheel':rz=t*.15;rx=t*.13;break;
   }
   if(cast){
    let k=model.key%100,f=Math.floor(model.key/100);
    if(axis==='chest'){rz+=cast*(k===1?1.05:.22*f);ry+=cast*(k===0?.56:k===6?-.38:-.17);z-=cast*(k===1?4:2)}
    if(axis==='wing')rx=sg*(.35-cast*.28);
    if(axis==='neck')ry+=cast*(f===1?.53*sin(t+sg):-.42);
    if(axis==='arm'){ry+=cast*(sg===1?.69:-1.1);rz+=sg*cast*.64}
    if(axis==='knee')ry+=cast*.38
   }
   if(local)local.push([x,y,z,rx,ry,rz]);
   pose.push(compose(parent<0?root:pose[parent],mat(x,y,z,rx,ry,rz)))
  }
  return pose
 }
 let work=new Float32Array(20000),depth=new Float32Array(20000);
 function raster(f,k,t,yaw,walking,swing,fall,pitch,light,n,accent,boost){
  let m=library.get(100*f+k)||make(f,k),pose=animate(m,t,yaw,walking,swing,fall,pitch);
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
