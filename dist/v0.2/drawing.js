"use strict";
const $=id=>document.getElementById(id);
const art=Array.from({length:16},(_,i)=>loadImage('art/'+i+(i>=12?'.svg':'.webp'))), field=loadImage('field.webp'), crossing=loadImage('art/bridge.webp'), jadeRock=loadImage('art/jade.webp');
function loadImage(url){const img=new Image();img.src=url;return img}
const canvas=$('land'),c=canvas.getContext('2d'),mini=$('mini'),mc=mini.getContext('2d');
const view={w:0,h:0,x:W/2,y:H/2,z:1,tilt:.71,sx:1,sy:1,px:0,py:0};
let game,chosen=[],drag=null,pointer=null,ability='',playing=false,dialog='',frameTime=0,selectionFlash=0;
function ready(img){return img.complete&&img.naturalWidth}
function viewport(){
 let v=view;let d=Math.min(2,window.devicePixelRatio||1);
 v.w=canvas.clientWidth;v.h=canvas.clientHeight;
 if(!v.w||!v.h)return;
 if(canvas.width!==Math.round(v.w*d)||canvas.height!==Math.round(v.h*d)){
   canvas.width=Math.round(v.w*d);canvas.height=Math.round(v.h*d)
 }
 let tilt=window.battle3D?v.tilt:.88;
 v.sx=Math.max(v.w/W,v.h/H/tilt)*v.z;v.sy=v.sx*tilt;
 let hw=v.w/v.sx/2,hh=v.h/v.sy/2;
 v.x=clamp(v.x,hw,W-hw);v.y=clamp(v.y,hh,H-hh);
 v.px=v.w/2-v.x*v.sx;v.py=v.h/2-v.y*v.sy;
 mini.hidden=false;
 c.setTransform(d*v.sx,0,0,d*v.sy,d*v.px,d*v.py);
}
function worldPos(x,y){let r=canvas.getBoundingClientRect();return {x:(x-r.x-view.px)/view.sx,y:(y-r.y-view.py)/view.sy}}
function center(x,y){view.x=x;view.y=y;viewport()}
function zoomBy(f,p){
 const v=view,prev=v.z;
 v.z=clamp(v.z*f,1,4.6);
 if(p){v.x=p.x+(v.x-p.x)*prev/v.z;v.y=p.y+(v.y-p.y)*prev/v.z}
 viewport()
}
function circle(x,y,r,fill,stroke,l=1,b=1){c.beginPath();c.ellipse(x,y,r,r*b,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}}
function path(points,fill,stroke,l=1,close=true){
 c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);if(close)c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function glow(x,y,r,clr){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,clr);g.addColorStop(1,'transparent');rect(x-r,y-r,r*2,r*2,g)}
function tag(txt,x,y,clr='#ffecbf',size=17,bg=true){
 c.save();c.translate(x,y);let scale=clamp(15/(size*view.sx),.32,2.4);
 c.scale(scale,scale*view.sx/view.sy);c.font='600 '+size+'px "Songti SC","Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';
 if(bg){let w=c.measureText(txt).width/2+10;path([-w-4,0,-w,-size*.8,w,-size*.8,w+4,0,w,size*.8,-w,size*.8],'#0b1718df','#c7ac7085',1)}
 if(!bg){c.shadowColor='#0a1614';c.shadowBlur=3;}c.fillStyle=clr;c.fillText(txt,0,0);c.restore()
}
function river(g,t){
 if(g.flood){
  for(let layer=0;layer<3;layer++){
   let edges=[];
   for(let s of [1,-1])for(let i=0;i<=81;i++){
    let y=(s>0?i:81-i)*10;edges.push(bank(y)+s*(140-19*layer+6*Math.sin(y/33+t*2)+3*Math.sin(y/9-t*1.4)),y)
   }
   path(edges,['#50c8c336','#138ea764','#05758a93'][layer],'#aeede680',1)
  }
 }
 for(let i=0;i<80;i++){
   let y=(i*99+t*(40+(i%9)*3))%812,xx=bank(y)+(g.flood?109:32)*Math.sin(i*7.1+t*.5);
   path([xx-4,y,xx+1,y+3,xx+7,y-2],null,'#cffffc66',1.45,false)
 }
}
function bridge(a,g,t){
 const sunk=g.flood&&a.idx!==1;
 const color=a.owner<0?'#f9dfa0':paint[g.sides[a.owner].f];
 c.save();c.translate(a.x,a.y);let w=a.idx===1?122:105;
 if(!window.battle3D){if(sunk)c.globalAlpha=.43;
 circle(0,6,w,'#08110f80',null,1,.33);
 if(ready(crossing))c.drawImage(crossing,-w-5,-60,2*w+10,112);
 else rect(-w,-34,w*2,71,'#65543e');
 c.globalAlpha=1;
 if(sunk)rect(-w,-37,2*w,76,'#158dab50');
 }
 let s=a.value===0?color:paint[g.sides[a.value>0?0:1].f];
 c.save();c.setLineDash([9,6]);circle(0,0,85,color+'10',color+'99',2);c.restore();
 circle(0,0,34,window.battle3D?'#151f2150':'#151f21bd',color,2);circle(0,0,27,window.battle3D?'#1a292737':'#1a2927bb',color+'bb',1);
 c.save();c.rotate(.7854);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-17,-17,34,34);c.rotate(-1.5708);c.strokeRect(-13,-13,26,26);c.restore();
 circle(0,0,6,color);
 if(a.value){c.beginPath();c.arc(0,0,39,-Math.PI/2,Math.abs(a.value)*TAU-Math.PI/2);c.strokeStyle=s;c.lineWidth=5;c.stroke()}
 if(!window.battle3D)for(let x of [-w+8,w-8]){rect(x-2,-76,4,46,'#381b0c');rect(x-2,-76,1.6,46,'#d2a064');circle(x,-77,3.4,'#ffe4a2');
 let fl=3*Math.sin(t*3+a.idx);path([x+1,-73,x+26,-71+fl,x+20,-62,x+26,-53+fl,x+1,-56],a.owner<0?'#d4b17a':g.sides[a.owner].f?'#b93822':'#108678',color,1)}
 tag(a.title+(a.contest?' · 争夺':a.owner===0?' · 我':a.owner===1?' · 敌':''),0,-91,color,17);c.restore()
}
function mine(m,t){
 c.save();c.translate(m.x,m.y);glow(0,-18,67,'#48e2ca8c');if(!window.battle3D)circle(0,0,45,'#242d23ab',null,1,.48);
 if(!window.battle3D&&ready(jadeRock))c.drawImage(jadeRock,-58,-65,116,81);
 for(let i=0;i<7;i++){let f=(t*.47+i*.3)%1;c.globalAlpha=1-f;circle(Math.sin(i*12.8)*35,-22-48*f,2.5,'#dcffdf')}
 c.globalAlpha=1;tag('灵玉 '+(game.fog&&!game.visible(0,{x:m.x,y:m.y})?'':m.n+'/4'),0,-85,m.n>4?'#f7b279':'#bfffe0',15);c.restore()
}
function effect(z){
 let r=1-z.life/z.d;c.save();c.globalAlpha=1-r;
 if(z.type===0)circle(z.x,z.y,5+r*z.r,null,z.c,3.5,.85);
 if(z.type===2)tag(z.text,z.x,z.y-r*45,z.c,18,false);
 if(z.type===1){
  let dx=z.tx-z.x,dy=z.ty-z.y,p=Math.min(1,r*1.5),x=z.x+dx*p,y=z.y+dy*p;
  if(z.melee){
   c.translate(0,window.battle3D?-lift()*19:-17);
   let angle=Math.atan2(dy,dx);
   c.beginPath();c.arc(z.x,z.y,Math.max(24,Math.hypot(dx,dy)*.8),angle-1.1+1.5*r,angle+1.3*r);
   c.strokeStyle=z.c;c.lineWidth=4;c.shadowBlur=9;c.shadowColor=z.c;c.stroke();
   for(let i=-1;i<2;i++)path([z.tx+13*i-8,z.ty+12,z.tx+13*i+9,z.ty-14,z.tx+13*i,z.ty+6],'#ffdd8f')}
  else{c.shadowBlur=9;c.shadowColor=z.c;path([x-dx*.32,y-dy*.32,x,y],null,z.c,4,false);circle(x,y,5,'#fffccc',z.c,2)}
 }
 c.restore()
}
function drawMan(a,t){
 const picked=chosen.includes(a),team=paint[a.f],show=picked||a.hit||a.hp<a.max||a.k>=4||a===hovered;
 const im=art[icon(a.f,a.k)],b=!mobile(a);
 let w=a.w*(a.k===5?.93:1),h=ready(im)?w*im.height/im.width:w;
 h*=clamp(view.sx/view.sy,1,1.35);
 let up=a.walking?Math.abs(Math.sin(t*10+a.id))*4:!b&&a.k>=2?Math.sin(t*3+a.id)*1.6:0;
 let x=a.x,y=a.y,sway=(a.swing||0)>0?Math.sin(a.swing/.22*Math.PI):0;
 let dy=y-h*.88-up;
 if(picked&&b&&a.atk){c.save();c.setLineDash([8,6]);circle(x,y,a.range,team+'09',team+'85',1.7);c.restore()}
 circle(x,y,w*.47,'#0c170e70',null,1,.44);circle(x,y,w*.35,'#080c0ba8',null,1,.44);
 if(picked||a===hovered){circle(x,y,w*.50,team+'43',picked?'#fff2ae':team,2.6,.49);circle(x,y,w*.55,null,team,1.3,.48)}
 else if(!b)circle(x,y,w*.36,null,team+'aa',1.5,.49);
 c.save();c.translate(x+sway*a.face*6,y);if(!b&&a.face!==(a.f?-1:1))c.scale(-1,1);
 if(a.work)c.globalAlpha=.45+.55*(1-a.work/8);
 if(a.hit>.075){glow(0,-h*.42,44,'#ffbe6ec7');c.globalAlpha=.78}
 if(ready(im))c.drawImage(im,-w/2,dy-y,w,h);
 c.restore();
 if(a.k===0&&a.carrying){glow(x-7,y-h*.64,12,'#8affda');circle(x-7,y-h*.64,3,'#deffe9')}
 if(a.work)tag('建造 '+Math.ceil(a.work)+'s',x,y+22,'#ffe6a1',14);
 if(show){
  let len=b?w*.7:Math.max(35,w*.74),hpy=dy-9;
  rect(x-len/2-1,hpy-1,len+2,b?9:7,'#0a1718e6');
  rect(x-len/2,hpy,len*(a.work?1-a.work/8:a.hp/a.max),b?6.5:4.5,a.work?'#ffdd7a':team);
  if(a.k===4)tag((a.s?'敌方':'我方')+' · '+names[a.f][4],x,y+h*.23,team,17)
 }
}
function markZone(z,t){
 c.save();let col=z.kind==='fire'?'#ff7c28':z.f?'#75d7ff':'#aaffc1';c.translate(z.x,z.y);c.rotate(t*.3);glow(0,0,z.r*1.12,col+'67');circle(0,0,z.r,col+'25',col,2.8);c.setLineDash([7,10]);circle(0,0,z.r-9,null,col,5);
 for(let i=0;i<8;i++){c.rotate(TAU/8);path([-9,z.r-12,0,z.r-20,9,z.r-12,0,z.r],col)}c.restore();
 tag((z.kind?z.kind==='fire'?'焚川':'天锁':gods[z.f])+' '+Math.ceil(z.left),z.x,z.y-z.r+15,col,15)
}
function groundAt(a){
 if(Math.abs(a.x-bank(a.y))<98&&[178,414,643].some(y=>Math.abs(y-a.y)<38))return 8;
 return Math.abs(a.x-bank(a.y))<47?3:0
}
function lift(){return Math.sqrt(1-(view.sy/view.sx)**2)*view.sx/view.sy}
function stature(e){return [43,54,52,69,144,88,72,54][e.k]}
function hud3(e){
 let col=paint[e.f],sel=chosen.includes(e),x=e.x,y=e.y-(groundAt(e)+1)*lift(),r=e.r*1.23,bar=y-stature(e)*lift()-7;
 let pixel=1/view.sx;
 if(sel&&!mobile(e))circle(x,y,e.range,col+'0d',col+'aa',1.4);
 if(sel||hovered===e){
  circle(x,y,r+2,null,'#0b15169e',4*pixel);
  circle(x,y,r+2,null,sel?'#ffeba2':col,1.7*pixel);
  circle(x,y,r+6,null,col,1.1*pixel);
  for(let s of [-1,1])path([x+s*(r+11),y-4,x+s*(r+5),y,x+s*(r+11),y+4],'#fff0ba')
 }
 if(e.k===4)tag((e.s?'敌方':'我方')+' · '+names[e.f][4],x,e.y+88,col,16);
 if(e.work)tag('建造 '+Math.ceil(e.work)+' 秒',x,y+45,'#fff3aa',14);
 if(e.buff||e.mark||e.slow||e.stun&&!e.leap)tag(e.stun?'眩晕':e.mark?'易伤':e.slow?'迟缓':arts[e.f][e.k][0],x,bar-19*pixel,e.buff?'#fff1a5':'#ffbaa1',14);
 let len=mobile(e)?clamp(32*view.sx,17,62)*pixel:clamp(e.w*.67*view.sx,38,145)*pixel,h=(mobile(e)?4:6)/view.sy;
 if(sel||e.hit||e.hp<e.max||!mobile(e)||hovered===e||e.focus||e.s){
  rect(x-len/2-pixel,bar-pixel,len+2*pixel,h+2*pixel,'#091313ed');
  rect(x-len/2,bar,len*(e.work?1-e.work/8:e.hp/e.max),h,e.work?'#ffce60':col);
  if(e.shield)rect(x-len/2,bar-3*pixel,len*e.shield/32,2*pixel,'#fff')
 }
 if(e.k===7||e.k===2||e.k===5)glow(x,y-(e.k===5?86:42)*lift(),13,col+'ad')
}
function burst(z){
 let p=1-z.life/z.d;
 if(z.type===3){
  let col=z.s?'#ff663e':'#ffe695';
  circle(z.x,z.y,z.r,col+'2a',col,1.6);
  circle(z.x,z.y,z.r*(1-p),null,col,2.5);
  if(z.k===1||z.k===6)path([z.ox,z.oy,z.x,z.y],null,col,4,false)
 }
 if(z.type===5||z.type===4){
  let r=z.r||32;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-p;
  glow(z.x,z.y,r*1.32,z.c+'aa');circle(z.x,z.y,r*Math.sqrt(p),null,z.c,3);
  for(let i=0;i<20;i++){let a=i*2.4,b=(.76+.24*Math.sin(i))*r;
   let x=z.x+b*p*Math.cos(a),y=z.y+b*p*Math.sin(a)-Math.sin(p*Math.PI)*b*.45;
   glow(x,y,8,z.c);circle(x,y,1.6,'#fffed2')
  }c.restore()
 }
}

const fogCanvas=document.createElement('canvas'),mist=fogCanvas.getContext('2d');
fogCanvas.width=W/3;fogCanvas.height=H/3;
function shroud(g,t){
 mist.globalCompositeOperation='source-over';mist.clearRect(0,0,W/3,H/3);
 mist.fillStyle='#020f20af';mist.fillRect(0,0,W/3,H/3);
 mist.globalCompositeOperation='destination-out';
 for(let e of g.people){
  if(e.s&&!e.mark||e.work)continue;
  const x=e.x/3,y=e.y/3,r=e.mark&&e.s?23:g.sight(e)/3;
  const grd=mist.createRadialGradient(x,y,r*.72,x,y,r*1.1);
  grd.addColorStop(0,'#000');grd.addColorStop(.63,'#000c');grd.addColorStop(1,'#0000');
  mist.fillStyle=grd;mist.fillRect(x-r*1.1,y-r*1.1,r*2.2,r*2.2)
 }
 c.drawImage(fogCanvas,0,0,W,H)
}
let hovered;
function render(){
 if(!playing||!game||!view.w)return;
 let t=game.time;
 for(let e of game.people)e.concealed=!game.visible(0,e);
 c.clearRect(0,0,W,H);
 if(window.battle3D){
   try{window.battle3D(game,view)}catch(err){console.error(err);window.battle3D=null}
 }
 $('mountain').hidden=!window.battle3D;
 if(!window.battle3D){if(ready(field))c.drawImage(field,0,0,W,H);else rect(0,0,W,H,'#435544');
 rect(0,0,W,H,'#021f233d');
 river(game,t)}for(let a of game.fords)bridge(a,game,t);
 for(let m of game.mines)mine(m,t);
 for(let z of game.rites)markZone(z,t);
 let p=game.sides[0];
 if(p.rally){let {x,y}=p.rally;path([x,y,x,y-48],null,'#ffe8a8',3,false);path([x,y-48,x+32,y-39,x,y-29],paint[p.f],'#fff5b1')}
 if(selectionFlash>performance.now()&&chosen.length<11){
  for(const a of chosen){let b=a.lock||a.goal;if(b){c.save();c.setLineDash([6,9]);path([a.x,a.y,b.x,b.y],null,'#ffffc29e',1.8,false);c.restore()}}
 }
 for(let e of game.people.filter(e=>!e.concealed).sort((a,b)=>a.y-b.y))window.battle3D?hud3(e):drawMan(e,t);
 game.fx.forEach(z=>{if(z.s===1&&!game.visible(0,z))return;if(z.type===1&&window.battle3D&&!z.melee){let p=1-z.life/z.d;glow(z.x+(z.tx-z.x)*p,z.y+(z.ty-z.y)*p-(z.h+(z.th-z.h)*p+27*Math.sin(p*Math.PI))*lift(),19,z.c+'bb')}else effect(z);burst(z)});
 if(game.fog)shroud(game,t);
 battleAudio();
 for(let e of chosen)if(e.orders.length){let start=e.goal||e.lock||e;c.save();c.setLineDash([4,5]);for(let {b} of e.orders){path([start.x,start.y,b.x,b.y],null,'#ffe499a0',1.5,false);circle(b.x,b.y,5,'#ffe0ab');start=b}c.restore()}
 if(ability==='skill'&&skillUser()){
  let a=skillUser(pointer),[n,cd,range,r]=arts[a.f][a.k];
  c.save();c.setLineDash([6,5]);circle(a.x,a.y,range,'#5afad609','#fbe8a5',1.6);c.restore();
  if(pointer){let col=dist(pointer,a)>range?'#ff8164':'#8bffdc';circle(pointer.x,pointer.y,r,col+'42',col,2);path([a.x,a.y,pointer.x,pointer.y],null,col,1.5,false)}
 }
 if(pointer&&(ability==='build'||ability==='cast')){
  let {x,y}=pointer;
  if(ability==='build'){
   let valid=!game.canBuild(0,pointer);circle(x,y,161,valid?'#77ffe323':'#f64c3533',valid?'#b3ffdf':'#ff8b77',2);
   c.globalAlpha=.74;let im=art[icon(p.f,5)];if(ready(im))c.drawImage(im,x-32,y-82,64,90);c.globalAlpha=1
  }else circle(x,y,p.tech.has(11)?190:140,'#fff0b32a','#fff4be',2)
 }
 if(drag&&drag.box){
  let w=pointer.x-drag.p.x,h=pointer.y-drag.p.y;
  rect(drag.p.x,drag.p.y,w,h,'#a6ffdf22');c.lineWidth=1.8;c.strokeStyle='#c8ffe7';c.strokeRect(drag.p.x,drag.p.y,w,h)
 }
 if(!mini.hidden){
  const v=view;mc.setTransform(mini.width/W,0,0,mini.height/H,0,0);if(ready(field))mc.drawImage(field,0,0,W,H);
  mc.fillStyle='#010b0d88';mc.fillRect(0,0,W,H);
  for(let g of game.fords){mc.fillStyle=g.owner<0?'#f5de99':paint[game.sides[g.owner].f];mc.fillRect(g.x-24,g.y-24,48,48)}
  if(game.fog)mc.drawImage(fogCanvas,0,0,W,H);
  for(let e of game.people){if(e.concealed)continue;mc.fillStyle=paint[e.f];let w=mobile(e)?22:60;mc.fillRect(e.x-w/2,e.y-w/2,w,w)}
  mc.lineWidth=10;mc.strokeStyle='#fff9ce';mc.strokeRect(-v.px/v.sx,-v.py/v.sy,v.w/v.sx,v.h/v.sy)
 }
}
