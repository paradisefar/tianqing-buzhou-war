"use strict";
const $=id=>document.getElementById(id);
const art=Array.from({length:37},(_,i)=>loadImage('art/'+i+'.webp')), fields=mapPics.map(loadImage), regionArt=maps.map((_,i)=>loadImage("art/region-"+i+".webp")), crossing=loadImage('art/bridge.webp'), jadeRock=loadImage('art/jade.webp');
function loadImage(url){const img=new Image();img.src=url;return img}
const canvas=$('land'),c=canvas.getContext('2d',{alpha:true}),mini=$('mini'),mc=mini.getContext('2d');
const view={w:0,h:0,x:W/2,y:H/2,z:1,sx:1,sy:1,px:0,py:0};
let game,chosen=[],drag=null,pointer=null,ability='',playing=false,dialog='',frameTime=0,selectionFlash=0;
function ready(img){return img.complete&&img.naturalWidth}
function viewport(){
 let v=view;let d=Math.min(2,window.devicePixelRatio||1);
 v.w=canvas.clientWidth;v.h=canvas.clientHeight;
 if(!v.w||!v.h)return;
 if(canvas.width!==Math.round(v.w*d)||canvas.height!==Math.round(v.h*d)){
   canvas.width=Math.round(v.w*d);canvas.height=Math.round(v.h*d)
 }
 let factor=Math.max(v.w/W,v.h/H/.83);
 const base=Math.max(factor,Math.min(1.26,Math.max(v.w/1410,v.h/860,.61)));
 let z=v.z===0?factor:Math.max(factor,base*v.z);
 v.sx=z;v.sy=z*.83;v.min=factor/base;
 let hw=v.w/v.sx/2,hh=v.h/v.sy/2;
 v.x=clamp(v.x,hw,W-hw);v.y=clamp(v.y,hh,H-hh);
 v.px=v.w/2-v.x*v.sx;v.py=v.h/2-v.y*v.sy;
 mini.hidden=false;
 c.setTransform(d*v.sx,0,0,d*v.sy,d*v.px,d*v.py);
}
function legacyPos(x,y){let r=canvas.getBoundingClientRect();return {x:(x-r.x-view.px)/view.sx,y:(y-r.y-view.py)/view.sy}}
function center(x,y){view.x=x;view.y=y;viewport()}
function zoomBy(f,p){
 const v=view,prev=v.z||v.min;
 v.z=clamp((v.z||v.min)*f,v.min,5.6);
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
 c.save();c.translate(x,y);let scale=Math.min(1.42,Math.max(.78,12.5/(size*view.sx)));
 c.scale(scale,scale*clamp(view.sx/view.sy,1,1.48));c.font='600 '+size+'px "Songti SC","Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';
 if(bg){let w=c.measureText(txt).width/2+10;path([-w-4,0,-w,-size*.8,w,-size*.8,w+4,0,w,size*.8,-w,size*.8],'#0b1718df','#c7ac7085',1)}
 if(!bg){c.shadowColor='#0a1614';c.shadowBlur=3;}c.fillStyle=clr;c.fillText(txt,0,0);c.restore()
}
function onView(x,y,r=160){return Math.abs(x-view.x)<view.w/(2*view.sx)+r&&Math.abs(y-view.y)<view.h/(2*view.sy)+r}
function waterways(g,t){
 for(let layer=0;layer<4;layer++){
  let p=[];
  for(let s of [1,-1])for(let i=0;i<=180;i++){
   let y=(s===1?i:180-i)*15;
   p.push(bank(y)+s*((g.flood?165:96)-layer*(g.flood?28:11)+4*Math.sin(y/13+t*1.7)+6*Math.sin(y/35-t)),y)
  }
  path(p,['#45776d91','#237e819e','#176e77cc','#0c626ae6'][layer],'#c7eee47d',1.4)
 }
 for(let i=0;i<220;i++){
  let y=(i*99+t*(29+(i%9)*3))%H,x=bank(y)+(g.flood?122:61)*Math.sin(i*7.1+t*.5);
  path([x-6,y,x,y+3,x+6,y-2],null,'#d9fff58d',1.7,false)
 }
}
let floorMap;
function floor(field,t){
 const id=game.map;
 if(!floorMap||floorMap.id!==id){
  const tile=document.createElement('canvas');tile.width=2592;tile.height=1620;
  const pen=tile.getContext('2d');pen.scale(.6,.6);pen.drawImage(field,0,0,W,H);
  // Fixed ground decoration is cached. No randomness enters the simulation.
  let u=371+id,rnd=()=>((u=Math.imul(u,1664525)+1013904223>>>0)/4294967296);
  if(id===0){
   for(let s of [0,1]){
    pen.save();if(s){pen.translate(W,0);pen.scale(-1,1)}
    pen.drawImage(field,0,0,field.width*.418,field.height,0,0,W/2+2,H);
    pen.restore()
   }
  }
  if(id>2){
   pen.fillStyle=['#16697266','#73322588','#54386488','#b5854866','#293f7c88'][id-3];pen.fillRect(0,0,W,H);
   for(const b of game.ridges)if(b.chasm){
    const glow=pen.createRadialGradient(b.x,b.y,3,b.x,b.y,b.r);
    glow.addColorStop(0,'#080b12');glow.addColorStop(.8,id===4?'#db4821':'#199ca7');glow.addColorStop(1,'#161a22');
    pen.fillStyle=glow;pen.beginPath();pen.arc(b.x,b.y,b.r,0,TAU);pen.fill()
   }
  }
  function road(a,b){
   pen.beginPath();pen.moveTo(a.x,a.y);let dx=b.x-a.x,dy=b.y-a.y;
   pen.bezierCurveTo(a.x+dx*.45-dy*.07,a.y+dy*.27+dx*.08,a.x+dx*.72+dy*.08,a.y+dy*.72-dx*.07,b.x,b.y);
   for(let [w,al] of [[65,.05],[48,.06],[28,.045],[16,.04]]){
    pen.strokeStyle='rgba(238,209,145,'+al+')';pen.lineWidth=w;pen.stroke()
   }
  }
  for(let i=0;i<2;i++){
   let base=game.camps[5*i];for(let j of [1,2])road(base,game.camps[5*i+j]);
   for(let b of game.fords){let close=nearest(game.camps.slice(i*5+1,i*5+5),b);road(close,b);road(close,game.camps[i*5+1])}
  }
  for(let i=0;i<21000;i++){
   let x=W*rnd(),y=H*rnd(),r=1+rnd()*3;
   pen.fillStyle=i%3?'rgba(36,46,28,.13)':'rgba(255,245,184,.2)';
   pen.beginPath();pen.ellipse(x,y,r*1.43,r*.79,rnd()*2,0,TAU);pen.fill()
  }
  for(let [i,b] of game.camps.entries()){
   pen.save();pen.translate(b.x,b.y);pen.rotate(.3927);
   for(let br of [86,91,110]){
    pen.strokeStyle='#f9dda855';pen.lineWidth=br===86?4:1.9;
    pen.beginPath();for(let n=0;n<=8;n++)pen.lineTo(br*Math.cos(n*TAU/8),br*Math.sin(n*TAU/8));pen.stroke()
   }pen.restore()
  }
  floorMap={id,tile}
 }
 c.drawImage(floorMap.tile,0,0,W,H);
 rect(0,0,W,H,'#0317162c');
 if(!id)waterways(game,t);
}
function atlasDraw(ctx,g,w,h,observer){
 ctx.save();ctx.setTransform(w/W,0,0,h/H,0,0);
 const field=fields[g.map];if(ready(field))ctx.drawImage(field,0,0,W,H);
 ctx.fillStyle=['#091e1fc7','#112736bf','#302111c0','#032739cf','#371914c9','#221231bc','#392311bb','#0f1b40d4'][g.map];ctx.fillRect(0,0,W,H);
 const dot=(b,r,color,stroke)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(b.x,b.y,r,0,TAU);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=17;ctx.stroke()}};
 const tile=(b,r,col)=>{ctx.fillStyle=col;ctx.fillRect(b.x-r,b.y-r,r*2,r*2)};
 if(!g.map){ctx.beginPath();for(let i=0;i<=H;i+=15)ctx.lineTo(bank(i),i);ctx.lineWidth=158;ctx.strokeStyle='#537f94';ctx.stroke()}
 for(let e of g.ridges){
  if(e.chasm){dot(e,e.r,'#07141e',['#55c7cd','#fa7744','#000','#000','#949ff7'][g.map-3]);continue}
  dot(e,e.r,'#89908385','#151e1e66');
  if(w>500&&ready(art[35]))ctx.drawImage(art[35],e.x-1.2*e.r,e.y-1.1*e.r,e.r*2.4,e.r*2)
 }
 for(let e of g.blocks)if(e.hp>0)tile(e,e.r,'#c9a37e');
 for(let e of g.trees){
  dot(e,e.r,g.map===5?'#de90b0c7':'#508d6fbb');if(w>500&&ready(art[34]))ctx.drawImage(art[34],e.x-e.r,e.y-e.r,2*e.r,1.8*e.r)
 }
 for(let b of g.heights)dot(b,b.r,'#e0c68935','#e2cf827a');
 for(let e of g.mines)dot(e,observer?35:31,e.ore?'#f4ae59':'#81f7ca');
 for(let i=0;i<2;i++){let b=g.camps[i*5];dot(b,95,'#131e1c',observer?(i?'#ff7a6a':'#69f1da'):teamColor(i))}
 for(let e of g.fords){
  if(!g.map){ctx.fillStyle='#f2dfb975';ctx.fillRect(e.x-182,e.y-47,364,94)}
  let col=e.owner<0?'#f9e4a7':teamColor(e.owner);
  dot(e,113,'#162726',col);dot(e,53,col)
 }
 if(!observer){
  for(let e of g.people)if(wide||g.sees(me,e)){let col=teamColor(e.s);if(e.structure)tile(e,e.k===4?91:48,col);else dot(e,e.k===0?19:31,col)}
  let v=view;ctx.lineWidth=18;ctx.strokeStyle='#fff6db';if(typeof footprint==="function")footprint(ctx);
 }
 ctx.restore()
}
function bridge(a,g,t){
 if(!onView(a.x,a.y,220))return;const sunk=!g.map&&g.flood&&a.idx!==1;
 const color=a.owner<0?'#f9dfa0':teamColor(a.owner);
 c.save();c.translate(a.x,a.y);let w=a.idx===1?155:132;
 if(sunk)c.globalAlpha=.43;
 circle(0,6,w,'#08110f80',null,1,.33);
 if(g.map&&ready(art[36]))c.drawImage(art[36],-80,-65,160,122);else if(ready(crossing))c.drawImage(crossing,-w-5,-60,2*w+10,112);
 else rect(-w,-34,w*2,71,'#65543e');
 c.globalAlpha=1;
 if(sunk)rect(-w,-37,2*w,76,'#158dab50');
 let s=a.value===0?color:teamColor(a.value>0?0:1);
 c.save();c.setLineDash([9,6]);circle(0,0,115,color+'10',color+'99',2);c.restore();
 circle(0,0,34,'#151f21bd',color,2);circle(0,0,27,'#1a2927bb',color+'bb',1);
 c.save();c.rotate(.7854);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-17,-17,34,34);c.rotate(-1.5708);c.strokeRect(-13,-13,26,26);c.restore();
 circle(0,0,6,color);
 if(a.value){c.beginPath();c.arc(0,0,39,-Math.PI/2,Math.abs(a.value)*TAU-Math.PI/2);c.strokeStyle=s;c.lineWidth=5;c.stroke()}
 for(let x of [-w+8,w-8]){rect(x-2,-76,4,46,'#381b0c');rect(x-2,-76,1.6,46,'#d2a064');circle(x,-77,3.4,'#ffe4a2');
 let fl=3*Math.sin(t*3+a.idx);path([x+1,-73,x+26,-71+fl,x+20,-62,x+26,-53+fl,x+1,-56],a.owner<0?'#d4b17a':color,color,1)}
 tag(a.title+(a.contest?' · 争夺':a.owner===me?' · 我':a.owner>=0?' · 敌':''),0,-91,color,17);c.restore()
}
function teamColor(s){return game.sides[0].f===game.sides[1].f?['#63ffdc','#ff785d'][s]:paint[game.sides[s].f]}
function mine(m,t){
 if(!onView(m.x,m.y))return;let gem=m.ore?art[33]:jadeRock,col=m.ore?'#ffcb74':'#a2ffe1',n=m.ore?2:5,vis=wide||game.visible(me,m),dry=vis&&!m.left;
 c.save();c.translate(m.x,m.y);if(!dry)glow(0,-18,60,col+'66');else c.globalAlpha=.36;
 circle(0,0,42,'#242d23ab',null,1,.48);
 if(ready(gem))c.drawImage(gem,-46,-54,92,69);
 if(!dry)for(let i=0;i<6;i++){let f=(t*.47+i*.3)%1;c.globalAlpha=1-f;circle(Math.sin(i*12.8)*32,-17-48*f,2,col)}
 c.globalAlpha=1;
 tag(dry?'枯竭':(m.ore?'琥珀':'灵玉')+(vis?' '+m.n+'/'+n:''),0,-68,vis&&m.n>n?'#ffa58c':col,15);
 if(vis&&!dry){
  let max=m.total;
  rect(-27,15,54,5,'#111c1a');rect(-26,16,52*m.left/max,3,col)
 }
 c.restore()
}
const mist=document.createElement('canvas'),fog=mist.getContext('2d');
mist.width=W/5;mist.height=H/5;
function mistPass(){
 if(game.clear||wide)return;
 fog.globalCompositeOperation='source-over';fog.fillStyle='#06151e';fog.fillRect(0,0,W,H);
 fog.globalCompositeOperation='destination-out';
 for(let b of game.sides[me].beacons){
  let x=b.x/5,y=b.y/5,r=b.r/5;
  const a=fog.createRadialGradient(x,y,r*.78,x,y,r*1.08);
  a.addColorStop(0,'black');a.addColorStop(1,'transparent');fog.fillStyle=a;fog.fillRect(x-r*1.08,y-r*1.08,r*2.16,r*2.16)
 }
 c.globalAlpha=.57;c.drawImage(mist,0,0,W,H);c.globalAlpha=1;
 let hq=game.sides[1-me].hq;if(!game.visible(me,hq))tag('敌营',hq.x,hq.y,teamColor(1-me),18)
}
function relief(){
 for(let b of game.heights){if(!onView(b.x,b.y,b.r+40))continue;
  circle(b.x,b.y,b.r,'#eac28530','#f6cf8888',2,.9);
  for(let d of [0,8])path([b.x-14,b.y+4+d,b.x,b.y-6+d,b.x+14,b.y+4+d],null,'#fcebb7ed',3,false)
 }
 function tile(im,x,y,w,h){if(ready(im))c.drawImage(im,x-w/2,y-h*.71,w,h)}
 for(let b of game.trees){if(!onView(b.x,b.y,b.r+125))continue;
  circle(b.x,b.y,b.r,'#184a35a8','#a8e4bf99',1.8,.95);
  for(let i=0;i<5;i++)tile(art[34],b.x+b.r*.63*Math.sin(i*2.5),b.y+b.r*.53*Math.cos(i*2.5),b.r*1.08,b.r*1.04)
 }
 for(let b of game.ridges)if(onView(b.x,b.y,2*b.r)){
  circle(b.x,b.y,b.r*1.09,'#111c1f66','#302d2655',1,.83);
  tile(art[35],b.x,b.y+6,2.48*b.r,2.07*b.r);
 }
 for(let b of game.blocks)if(b.hp>0){
  circle(b.x,b.y,b.r+4,'#28190ddd','#ffe4a1',3);
  tile(art[35],b.x,b.y,91,83);tag('封石',b.x,b.y+19);rect(b.x-31,b.y-51,62,6,'#1a1a0d');rect(b.x-30,b.y-50,b.hp/7,4,'#ffca76')
 }
}
function weather(t){
 if(!game.flood||!game.map)return;
 rect(0,0,W,H,game.map===1?'#d8efff1c':'#ff922020');
 for(let i=0;i<440;i++){
  const x=(i*313+t*55)%W,y=(i*129+t*(32+(i%7)*18))%H;
  if(game.map===1)path([x,y,x+4,y+6],null,'#efffffad',2,false);else circle(x,H-y,1.8,'#ffe097bf')
 }
}
function effect(z){
 let r=Motion.fx(z);if(r>=1)return;c.save();c.globalAlpha=1-r;
 if(z.type===3){
  let size=z.w*2.04,im=Pavilion.frame(z,Motion.time,96,r);
  c.drawImage(im,z.x-size*.5,z.y-size*.68,size,size);
  for(let j=0;j<10;j++)circle(z.x+Math.cos(j*2.4)*r*49,z.y-r*(58+j%3*13)+r*r*64+Math.sin(j*2.4)*r*31,3*(1-r)+1,paint[z.f])
 }
 if(z.type===0)circle(z.x,z.y,5+r*z.r,null,z.c,3.5,.85);
 if(z.type===2)tag(z.text,z.x,z.y-r*45,z.c,18,false);
 if(z.type===1){
  let dx=z.tx-z.x,dy=z.ty-z.y,p=Math.min(1,r*1.5),x=z.x+dx*p,y=z.y+dy*p;
  if(z.trait==='beam'){
    glow(z.tx,z.ty,40,'#fff091bf');
    for(let k of [12,6,2.5])path([z.x,z.y,z.tx,z.ty],null,k>8?'#ffb3326c':k>3?'#ffcc3b':'#fffbe7',k,false)
  }else if(['arc','hydra','freeze'].includes(z.trait)){
   let col=z.trait==='hydra'?'#ff9470':'#80eaff',ps=[z.x,z.y];
   for(let j=1;j<7;j++)ps.push(z.x+dx*j/7+10*Math.sin(j*31+r*21),z.y+dy*j/7+11*Math.cos(j*7+r*17));
   ps.push(z.tx,z.ty);path(ps,null,col,6,false);path(ps,null,'#fffce3',2,false);
   if(z.trait==='freeze')for(let i=0;i<6;i++){
    let b=i*TAU/6,x=z.tx+Math.cos(b)*18,y=z.ty+Math.sin(b)*10;
    path([x-6,y,x,y-25-r*17,x+6,y,x,y+6],'#a6e4ff9e','#d8ffff',1)
   }
  }else if(['moon','aegis','dawn','quake','cleave'].includes(z.trait)){
   let col=z.trait==='moon'?'#b7bcff':z.c;
   glow(z.tx,z.ty,35,col+'88');
   for(let j=0;j<3;j++){
    let a=j*TAU/3+r*2;c.beginPath();c.ellipse(z.tx,z.ty,21+r*42,14+r*25,0,a,a+1.65);c.strokeStyle=col;c.lineWidth=6-4*r;c.stroke()
   }
  }else if(['fire','plague','venom','bomb'].includes(z.trait)||z.kind===8){
   const col=z.trait==='fire'?'#fc8a27':['venom','plague'].includes(z.trait)?'#bdff68':z.c;
   y-=Math.sin(p*Math.PI)*38;
   glow(x,y,35,col+'a0');
   for(let j=1;j<=7;j++)circle(x+Math.sin(j*2.6)*j*1.35-dx*j*.024,y+Math.cos(j*2.6)*j*1.3-dy*j*.024,7-j*.64,col);
   circle(x,y,6,'#fff0ad',col,2);
   if(p>=1)circle(x,y,12+(r-.66)*127,null,col,3,.62)
  }else if(z.melee){for(let i=-1;i<2;i++)path([z.tx+13*i-8,z.ty+12,z.tx+13*i+9,z.ty-14,z.tx+13*i,z.ty+6],'#ffdd8f')}
  else{c.shadowBlur=9;c.shadowColor=z.c;path([x-dx*.32,y-dy*.32,x,y],null,z.c,4,false);circle(x,y,5,'#fffccc',z.c,2)}
 }
 c.restore()
}
function drawMan(a,t){
 const picked=chosen.includes(a),team=teamColor(a.s),show=picked||a.hit||a.hp<a.max||a.structure||a===hovered;
 const b=a.structure;
 let w=a.w,h=w*(b?1.03:1.04);
 let up=!ground(a)?27+Math.sin(t*4+a.id)*4:0;
 let x=a.x,y=a.y,dy=y-h-up;
 if(!onView(x,y,w*1.72))return;
 if(view.sx<.395&&!b){circle(x,y,14,team,'#101e1c',3);if(picked)path([x-9,y+14,x,y+19,x+9,y+14],null,'#afffda',3,false);return}
 if(a.f===0&&b&&a.link){const node=game.people.find(e=>e.id===a.link&&e.s===a.s&&game.sees(me,e));if(node){
   c.save();c.setLineDash([10,12]);c.lineDashOffset=-t*22;path([x,y,node.x,node.y],null,'#94ffe982',2.2,false);c.restore()
 }}
 if(a.boost>0||a.guard||a.haste)glow(x,y-h*.45,w*.93,team+'a7');
 if(a.wood)circle(x,y,w*.55,'#49e99725','#9dff83aa',2,.44);
 circle(x,y,w*.34,'#0c170e6a',null,1,.4);
 if(picked||a===hovered)path([x-w*.17,y+w*.17,x,y+w*.23,x+w*.17,y+w*.17],null,picked?'#adffe5':team,2.1/view.sx,false);
 let size=w*(b?2.16:a.k===21?2.19:a.k===0?2.22:2.42);
 let n=view.sx>1.25?b?304:194:b?204:view.sx<.68?76:118;

 if(a.hit>.05||a.boost>0||a.shield>0)glow(x,y-h*.45,w,team+'74');
 let model=Pavilion.frame(a,t,n);
 if(!a.work){
  const mask=Pavilion.shadow(model);
  let angle=t*.065+.4;
  c.save();c.translate(x,y);c.globalAlpha=.37;
  c.transform(1,0,-.47*Math.cos(angle),-.35-.16*Math.sin(angle),up*.22,0);
  c.drawImage(mask,-size*.5,-size*.68,size,size);c.restore()
 }
 c.save();
 if(a.work)c.globalAlpha=.4+.6*(1-a.work/kinds[a.f][a.k][6]);
 c.drawImage(model,x-size*.5,y-up-size*.68,size,size);
 c.restore();
 if(b&&a.s===me&&a.k!==4&&view.sx>.55)tag(names[a.f][a.k]+(a.f===0&&!a.powered&&!a.work?' · 离网':''),x,y+27,team,14);
 if(a.stun>0||a.dot>0||a.shield>0||a.rent>0)tag(a.stun>0?'冻':a.dot>0?'蚀':a.shield>0?'盾':'破',x,dy-18,'#ffe6b6',13,false);
 if(a.k===0&&a.carrying){glow(x-7,y-h*.64,12,'#8affda');circle(x-7,y-h*.64,3,'#deffe9')}
 if(!b&&a.s!==me){path([x-5,dy-16,x+5,dy-16,x,dy-10],team,'#24120f',1)}
 if(a.boost>0)circle(x,y,w*.64,null,'#ffe995',2,.51);
 if(a.q.length&&a.s===me){const q=a.q[0];rect(x-33,y+7,66,6,'#09191b');rect(x-32,y+8,64*(1-q.left/q.sec),4,'#ffd58b')}
 if(a.work)tag('建造 '+Math.ceil(a.work)+'s',x,y-28,'#ffe6a1',14);
 if(show){
  let len=b?w*.7:Math.max(35,w*.74),hpy=dy-9;
  rect(x-len/2-1,hpy-1,len+2,b?9:7,'#0a1718e6');
  rect(x-len/2,hpy,len*(a.work?1-a.work/kinds[a.f][a.k][6]:a.hp/a.max),b?6.5:4.5,a.work?'#ffdd7a':team);
  if(a.k===4)tag((a.s!==me?'敌方':'我方')+' · '+names[a.f][4],x,y+h*.23,team,17)
 }
}
function markZone(z,t){
 c.save();let col=z.f===2?(z.delay>0?'#ff7964':'#ffbc46'):z.f?'#75d7ff':'#aaffc1';c.translate(z.x,z.y);c.rotate(t*.3);glow(0,0,z.r*1.12,col+'67');circle(0,0,z.r,col+'25',col,2.8);c.setLineDash([7,10]);circle(0,0,z.r-9,null,col,5);
 for(let i=0;i<8;i++){c.rotate(TAU/8);path([-9,z.r-12,0,z.r-20,9,z.r-12,0,z.r],col)}c.restore();
 if(z.f===2){if(z.delay>0)circle(z.x,z.y,Math.max(1,z.delay*76),null,col,4);else for(let i=0;i<10;i++){let b=i*.628+1;glow(z.x+86*Math.sin(b),z.y+86*Math.cos(b),27+12*Math.cos(t*6+i),'#ffcc58aa')}}
 tag(gods[z.f]+' '+Math.ceil(matchSeconds(z.left)),z.x,z.y-z.r+15,col,15)
}
let hovered;
function renderLegacy(){
 if(!playing||!game||!view.w)return;
 let t=Motion.time,field=fields[game.map];
 if(ready(field))floor(field,t);else rect(0,0,W,H,'#435544');
 relief();
 for(let i=0;i<game.camps.length;i++){
  let b=game.camps[i];if(i%5&&onView(b.x,b.y)&&!game.people.some(e=>e.structure&&game.sees(me,e)&&sq(e,b)<101**2))tag(['','近矿','侧矿','丰矿','前矿'][i%5],b.x,b.y,'#ecce90',15)
 }
 for(let m of game.mines)mine(m,t);
 mistPass();for(let a of game.fords)bridge(a,game,t);for(let z of game.rites)if(wide||game.visible(me,z))markZone(z,t);
 let p=chosen.find(a=>a.rally)||game.sides[me].hq;
 if(p.rally){let {x,y}=p.rally;path([x,y,x,y-48],null,'#ffe8a8',3,false);path([x,y-48,x+32,y-39,x,y-29],paint[p.f],'#fff5b1')}
 if((selectionFlash>performance.now()||chain||chosen.some(e=>e.orders?.length))&&chosen.length<11){
  for(const a of chosen){let b=game.people.find(u=>u.id===a.lock&&game.sees(me,u))||a.goal;if(b){c.save();c.setLineDash([6,9]);path([a.x,a.y,b.x,b.y,...(a.orders||[]).flatMap(o=>[o.pos.x,o.pos.y])],null,'#ffffc29e',1.8,false);c.restore()}}
 }
 for(let e of game.people.filter(a=>onView(a.x,a.y,280)&&(wide||game.sees(me,a))).sort((a,b)=>(!ground(a))-(!ground(b))||a.y-b.y))drawMan(e,t);
 game.fx.filter(z=>onView(z.x,z.y,245)&&(wide||game.visible(me,z))).forEach(effect);weather(t);
 if(hovered&&pointer&&!drag&&!ability&&hovered.hp>0&&(wide||game.sees(me,hovered))){
  let a=hovered;tag(names[a.f][a.k]+' · '+Math.ceil(a.hp)+(a.wood?' 隐':a.high?' 高':''),clamp(a.x,88,W-88),Math.min(H-24,a.y+(a.k===4?59:33)),teamColor(a.s),15)
 }
 if(pointer&&(ability==='build'||ability==='cast')){
  let {x,y}=pointer;
  if(ability==='build'){
   let valid=!game.canBuild(me,pointer,buildK);circle(x,y,buildK===5?167:53,valid?'#77ffe323':'#f64c3533',valid?'#b3ffdf':'#ff8b77',2);
   c.globalAlpha=.77;
   c.drawImage(Pavilion.frame({k:buildK,f:faction},t,148),x-100,y-136,200,200);c.globalAlpha=1;
   if(faction===0)for(let b of game.own(me).filter(a=>a.powered&&[4,5,11,12].includes(a.k)))circle(b.x,b.y,b.k===12?645:490,null,'#a6ffe2a1',1.5)
  }else circle(x,y,140,'#fff0b32a','#fff4be',2)
 }
 if(drag&&drag.box){
  let w=pointer.x-drag.p.x,h=pointer.y-drag.p.y;
  rect(drag.p.x,drag.p.y,w,h,'#a6ffdf22');c.lineWidth=1.8;c.strokeStyle='#c8ffe7';c.strokeRect(drag.p.x,drag.p.y,w,h)
 }
 if(!mini.hidden)atlasDraw(mc,game,mini.width,mini.height,false)
}
