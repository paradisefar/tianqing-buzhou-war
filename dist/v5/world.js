'use strict';
// Orthographic basis in map units. Three Y = elevation, Z = south.
let orbit=0, tilt=.89, low=false,world;
function panDelta(x,y){const a=Math.cos(orbit),b=Math.sin(orbit);return xy(x*a+y*b,y*a-x*b)}
function panAt(x,y,dx,dy){let q=panDelta(dx,dy);center(x+q.x,y+q.y)}
function heightAt(x,y){return Terrain.height(game,x,y)}
function project(b,up=0){
 let x=b.x-view.x,y=b.y-view.y,a=Math.cos(orbit),d=Math.sin(orbit);
 return xy(view.w/2+(x*a-y*d)*view.sx,view.h/2+((x*d+y*a)*Math.sin(tilt)-(heightAt(b.x,b.y)+up)*Math.cos(tilt))*view.sx)
}
function atScreen(x,y){
 // Invert the same projection used for actors. Bracketing prevents oscillation on steep terraces.
 let a=panDelta((x-view.w/2)/view.sx,(y-view.h/2)/(view.sx*Math.sin(tilt)));
 let k=1/Math.tan(tilt),dx=Math.sin(orbit)*k,dy=Math.cos(orbit)*k;
 a.x+=view.x;a.y+=view.y;
 let lo=-60,hi=255,z=0;
 for(let i=0;i<17;i++){
  let h=heightAt(a.x+dx*z,a.y+dy*z);
  if(Math.abs(h-z)<.012)break;
  if(h>z)lo=z;else hi=z;
  z=i<5&&h>lo&&h<hi?h:(lo+hi)*.5
 }
 return xy(a.x+dx*z,a.y+dy*z)
}
function worldPos(x,y){let r=canvas.getBoundingClientRect();return world?.failed?legacyPos(x,y):atScreen(x-r.x,y-r.y)}
function footprint(ctx){ctx.beginPath();for(let [x,y] of [[0,0],[1,0],[1,1],[0,1]]){let p=atScreen(view.w*x,view.h*y);ctx.lineTo(p.x,p.y)}ctx.closePath();ctx.stroke()}
function lift(a){return ground(a)?0:58+6*Math.sin(Motion.time*3+a.id)}
function bodyPoint(e){return project(e,lift(e)+e.w*.34)}
function insideBox(u,x,y){let q=bodyPoint(u),r=canvas.getBoundingClientRect(),a=drag.x-r.x,b=drag.y-r.y;return q.x>=Math.min(a,x-r.x)-5&&q.x<=Math.max(a,x-r.x)+5&&q.y>=Math.min(b,y-r.y)-5&&q.y<=Math.max(b,y-r.y)+5}
function createWorld(){
 const T=THREE,V=T.Vector3,renderer=new T.WebGLRenderer({antialias:true,alpha:false}),cam=new T.OrthographicCamera(-1,1,1,-1,1,11000);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 if(!renderer.capabilities.floatVertexTextures||!renderer.capabilities.isWebGL2&&!renderer.extensions.has('ANGLE_instanced_arrays')){
  renderer.dispose();throw Error('GPU 不支持浮点骨骼或实例绘制')
 }
 renderer.domElement.className='field3D';
 renderer.domElement.setAttribute('aria-hidden','true');
 canvas.before(renderer.domElement);
 Patina.stream(renderer);
 const layer=backdrop(T,renderer,cam);renderer.info.autoReset=false;
 let small=[],scene,map=-1,sun,water,rocks,ore,mat;
 const mesh=(geo,m)=>{let v=new T.Mesh(geo,m);scene.add(v);v.receiveShadow=true;return v};
 function setup(){
 if(scene){
  layer.detach();
  const gone=new Set();
  function release(x){if(x&&!gone.has(x)){gone.add(x);x.dispose()}}
  scene.traverse(o=>{
   if(o.isInstancedMesh)release(o);
   release(o.geometry);release(o.material?.map);release(o.material);
  });
  sun.shadow.dispose()
 }
 scene=new T.Scene();map=game.map;small=[];rocks=[];ore=[];
 ({sun,water}=Terrain.build({T,scene,game,map,mesh,small,rocks,ore}));
 layer.prepare(scene,water);mat=forgeMaterial(T);
 }
 let legion;
 function draw(){
 if(game.map!==map){legion?.dispose();setup();legion=createLegion(T,scene,mat)}
 Terrain.update(Motion.time,low,view.sx);
 let v=view,w=v.w/v.sx,h=v.h/v.sx,D=low?.73:Meter.scale*Math.max(1,Math.min(1.6,devicePixelRatio,Math.sqrt(2800000/(v.w*v.h))));
 if(renderer.domElement.width!==Math.floor(v.w*D)||renderer.domElement.height!==Math.floor(v.h*D))renderer.setSize(v.w*D,v.h*D,false);
 Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
 cam.position.set(v.x+5000*Math.cos(tilt)*Math.sin(orbit),5000*Math.sin(tilt),v.y+5000*Math.cos(tilt)*Math.cos(orbit));cam.lookAt(v.x,0,v.y);cam.updateProjectionMatrix();
 sun.position.set(v.x-750,1060,v.y-440);sun.target.position.set(v.x,0,v.y);
 let r=Math.max(w,h)*.8+110;Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:10,far:4900});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.enabled=!low;for(let o of small)o.visible=!low&&view.sx>.6;
 if(water){water.position.y=game.flood?2:-9;water.material.uniforms.t.value=Motion.time}
 let changed=false;
 for(let i=0;i<rocks.length;i++){let on=game.blocks[i].hp>0;if(rocks[i].visible!==on)changed=true;rocks[i].visible=on}
 for(let i=0;i<ore.length;i++){let on=game.mines[i].left!==0;if(ore[i].visible!==on)changed=true;ore[i].visible=on}
 legion.begin();
 for(let z of game.fields||[])if(z.tag==="歧踪"&&(z.s===me||wide||game.visible(me,z)))legion.add({...z,k:6,f:1,id:z.id,w:46,dir:z.dir||0,walking:true});
 for(let a of game.people)if(!a.carrier&&(wide||game.sees(me,a))&&dist(a,v)<r+240)legion.add(a);
 for(let a of game.fx)if(a.type===3&&Motion.fx(a)<1&&(wide||game.visible(me,a)))legion.add({...a,id:1,structure:buildType(a.k)},Motion.fx(a));
 legion.finish();
 renderer.info.reset();Meter.startGPU(renderer.getContext());
 layer.draw(scene,v,changed,legion.stat.levels.reduce((a,b)=>a+b,0),legion);
 Meter.finishGPU();
 c.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0);
 c.clearRect(0,0,v.w,v.h)
 }
 return {draw,renderer,get stats(){return legion?.stat}}
}

// Only flag the edge facing the player. Range overlays are reserved for aiming.
function pennant(p,width,sx,team,selected){
 const w=clamp(width*sx*.17,4.5,14),y=p.y+clamp(width*sx*.16,5,22);
 c.save();c.translate(p.x,y);c.beginPath();
 c.moveTo(-w,-1);c.lineTo(0,2.5);c.lineTo(w,-1);
 c.lineJoin='round';c.lineWidth=selected?3.8:2.8;c.strokeStyle='#072221bb';c.stroke();
 c.lineWidth=selected?2.1:1.2;c.strokeStyle=selected?'#abffe3':team;c.stroke();c.restore()
}
let fogRef=null,maskFrame=-1,miniFrame=-1,miniGame=null,miniX,miniY,miniZoom,miniAngle,miniEye,miniTilt;
function render(){
 if(!playing||!game||!view.w)return;
 if(!world){try{world=createWorld()}catch(e){console.error(e);world={failed:true}}}
 if(world.failed){viewport();renderLegacy();$('quality4').textContent='兼容 2D';return}
 world.draw();
 const v=view,t=Motion.time,s=v.sx;
 function line(a,b,col,w=2){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function ring(a,r,color,fill=false,w=1.6){let p=project(a);circle(p.x,p.y,r*s,fill?color+'25':null,color,w,Math.sin(tilt))}
 function label(a,h,txt,col='#fff0bb'){let p=project(a,h);tag(txt,p.x,p.y,col,13)}
 if(!MistGPU.draw(!game.clear&&!wide,game.sides[me].beacons,v)&&!game.clear&&!wide){
 if(fogRef!==game.sides[me].beacons||game.frame<maskFrame){
 fogRef=game.sides[me].beacons;maskFrame=game.frame;
 fog.globalCompositeOperation='source-over';fog.fillStyle='#041722';fog.fillRect(0,0,mist.width,mist.height);
 fog.globalCompositeOperation='destination-out';
 for(let b of game.sides[me].beacons){let x=b.x/5,y=b.y/5,r=b.r/5;let g=fog.createRadialGradient(x,y,r*.73,x,y,r*1.08);g.addColorStop(0,'black');g.addColorStop(1,'transparent');fog.fillStyle=g;fog.fillRect(x-r*1.1,y-r*1.1,r*2.2,r*2.2)}
 }
 c.save();c.translate(v.w/2,v.h/2);c.scale(s,s*Math.sin(tilt));c.rotate(orbit);c.globalAlpha=.67;c.drawImage(mist,-v.x,-v.y,W,H);c.restore()
 }
 Splendor.draw();
 const focus=new Set(chosen);
 for(let b of game.fords){
  const col=b.owner<0?'#ffe8a8':teamColor(b.owner),p=project(b);
  const take=Math.abs(b.value);
  c.save();c.lineWidth=1.35;c.strokeStyle=col+'b8';c.setLineDash([7,5]);
  c.beginPath();c.ellipse(p.x,p.y,115*s,115*s*Math.sin(tilt),0,0,TAU);c.stroke();
  if(take>.003){c.setLineDash([]);c.lineWidth=2;c.strokeStyle=col;
   c.beginPath();c.ellipse(p.x,p.y,115*s,115*s*Math.sin(tilt),0,-Math.PI/2,TAU*take-Math.PI/2);c.stroke()}
  c.restore();label(b,48,b.title+'  '+Math.round(take*100)+'%',col)
 }
 for(let m of game.mines)if(m.left>0&&game.visible(me,m)&&s>.65)label(m,70,(m.ore?'珀 ':'玉 ')+m.left,m.ore?'#ffc869':'#99ffdf');
 for(let z of game.rites)if(wide||game.visible(me,z)){if(z.delay>0)ring(z,z.r*z.delay/1.8,'#fff6bb');
 label(z,28,gods[z.f]+' '+matchSeconds(z.delay>0?z.delay:z.left).toFixed(1))}
 for(let z of game.fields||[])if(z.s===me||wide||!z.private&&game.visible(me,z)&&(!z.b||game.visible(me,z.b))){
 let col=z.color||paint[game.sides[z.s].f];
 if(z.tag==='落石'){
  const q=project(z),left=clamp((z.end-game.frame)/16,0,1);
  ring(z,z.r,z.s===me?'#f8d58e':'#ff604e',false,2);
  ring(z,z.r*left,'#fff2bf',false,1.3);
  if(z.s!==me&&s>.8)label(z,15,'避开 '+((z.end-game.frame)/5).toFixed(1),'#ffebbc');
  continue
 }
 if(z.b){line(project(z),project(z.b),col+(z.private?'55':'28'),z.r*s*2);line(project(z),project(z.b),col)}
 else ring(z,z.r,col,false,1);
 if(z.tag==='月缺')ring(z,60,'#fff9ef');
 if(z.tag==='九声')for(let j=0;j<3;j++)ring(polar(z,j*TAU/3+Math.ceil((game.frame-z.from)/16)*1.76,35),48,'#ffe98d');
 if(z.tag&&z.tag!=='歧踪'&&(z.tag!=='辨迹'||game.fields.find(u=>u.tag===z.tag&&u.s===z.s)===z))label(z,12,z.tag+' '+Math.ceil(matchSeconds((z.end-game.frame)*DT)),col)
 }
 for(let a of game.people){
 if(a.carrier||!wide&&!game.sees(me,a))continue;
 const pos=smoothPosition(a),p=project(pos);
 if(p.x < -156*s||p.x>v.w+156*s||p.y< -64*s||p.y>v.h+216*s)continue;
 let col=a.s===me?'#7effdb':'#ff7959',sel=focus.has(a),q=project(pos,lift(a)+a.w*1.24);
 if(a.link&&a.s===me&&(sel||s>1.18)){let b=game.people.find(u=>u.id===a.link);if(b)line(p,project(b),'#acffedaa',3)}
 if(!ground(a)&&(sel||a===hovered||s>1.8))line(p,bodyPoint(a),col+'aa',1);
 if(a.anchor&&(wide||a.s===me||game.visible(me,a.anchor)))ring(a.anchor,20,'#ffce63');
 if(a.wall&&(sel||a===hovered||s>1.12)){
  let prev;
  for(let i=0;i<9;i++){
   const v=project(polar(pos,a.wall.dir+(i-4)*Math.PI/12,24));
   if(prev)line(prev,v,a.wall.at>game.frame?'#aaa594':'#ffdf8b',2);
   prev=v
  }
 }
 if(sel&&a.stride>game.frame&&chosen.length<=8)line({x:p.x-10,y:p.y+7},{x:p.x+10,y:p.y+7},'#74ffe2',2);
 if(sel||a===hovered)pennant(p,a.w,s,col,sel);
 if(sel&&(a.rally||a.goal)&&chosen.length<9){c.setLineDash([4,6]);line(p,project(a.rally||a.goal),'#fff9ccb0');c.setLineDash([])}
 if(a.wind&&(wide||a.s===me||game.visible(me,a.wind.pos))){line(p,project(a.wind.pos),'#fff3a5',2);ring(a.wind.pos,26,'#ffea92');label(a,a.w+18,a.wind.name)}
 if(a===hovered){
  const hint=a.s!==me&&isArmy(a)?'　用'+names[faction][reply41[a.k]]:'';
  label(a,lift(a)+a.w*1.2+28,names[a.f][a.k]+' '+Math.ceil(a.hp)+(a.rent>0?'　破甲':a.high?'  高地':a.wood?'  林隐':'')+hint,col);
 }
 if(!((sel&&!savedLens)||a===hovered||a.s!==me&&game.people.length<90||a.hp<a.max||a.work||a.q?.length||a.shield||a.mark>game.frame||a.ward))continue;
 let w=clamp(a.w*s*.51,13,72);
 rect(q.x-w/2-1,q.y-1,w+2,4,'#101c20bf');rect(q.x-w/2,q.y,w*a.hp/a.max,2,col);
 if(a.s===me&&a.q?.length)rect(q.x-w/2,q.y+5,w*(1-a.q[0].left/a.q[0].sec),2,'#ffa760');
 if(a.work)rect(q.x-w/2,q.y+5,w*(1-a.work/kinds[a.f][a.k][6]),2,'#ffd86a');
 if(a.mark>game.frame||a.shield>0||a.ward>0)rect(q.x-w/2,q.y-4,w*.55,2,'#f6fffe')
 }
 for(let z of game.fx)if(wide||game.visible(me,z)&&(z.tx==null||game.visible(me,xy(z.tx,z.ty)))){
 let k=Motion.fx(z);c.globalAlpha=1-k;
 if(z.type===2)label(z,30+42*k,z.text,z.c);
 c.globalAlpha=1
 }
 if(pointer&&ability){if(ability==='build'){
 let valid=!game.canBuild(me,pointer,buildK);
 ring(pointer,55,valid?'#90ffcb':'#ff623c',true);
 label(pointer,82,names[faction][buildK]+(valid?'':' · 无法落位'));
 if(faction===1){let u=nearest(game.own(me,0),pointer);if(u){line(project(u),project(pointer),'#ff9966');label(u,46,'化建 · 携货 '+u.carrying)}}
 }if(ability==='cast')ring(pointer,140,'#ffde84',true);if(ability==='skill'&&chosen.length){
 const a=skillActor();
 if(a){
 const range=aimFor(a)[1];
 const aimColor=range&&dist(a,pointer)>range?'#ff936e':'#ffe991';
 if(range>0){c.setLineDash([4,6]);ring(a,range,aimColor+'a1',false,1.15);c.setLineDash([])}
 line(bodyPoint(a),project(pointer),aimColor,1.2);
 const code=codeOf(a),rad={3:112,102:80,107:88,208:65}[code];
 ring(pointer,rad||17,aimColor);
 if([103,207,8,108].includes(code)&&!(a.follow>game.frame)){
  const end=polar(a,angle(a,pointer),range),w=code===103?62:code===207?65:46;
  line(project(a),project(end),aimColor+'36',w*s);line(project(a),project(end),aimColor,1.1)
 }
 }
}}
 if(drag?.box&&pointer){let r=canvas.getBoundingClientRect(),a=project(pointer);rect(drag.x-r.x,drag.y-r.y,a.x-drag.x+r.x,a.y-drag.y+r.y,'#96ffea55')}
 if(game.flood)for(let i=0;i<160;i++)rect((i*137+t*92)%v.w,(i*i*127+t*71)%v.h,[1,4,5].includes(game.map)?3:12,2,['#bcffff62','#ffffffc8','#ffd45c99','#98e0e366','#ff7e3296','#ffbed774','#ecca7e53','#9bbafb85'][game.map]);
 if(game!==miniGame||miniFrame!==game.frame||miniX!==v.x||miniY!==v.y||miniZoom!==s||miniAngle!==orbit||miniEye!==wide||miniTilt!==tilt){
  atlasDraw(mc,game,mini.width,mini.height,false);
  miniFrame=game.frame;miniGame=game;miniX=v.x;miniY=v.y;miniZoom=s;miniAngle=orbit;miniEye=wide;miniTilt=tilt;
 }
}

// Alternate close inspection perspective. The camera changes without changing simulation.
let savedLens=null;
function resetLens(){
 savedLens=null;tilt=.89;$('lens').setAttribute('aria-pressed','false');
}
function focusLens(){
 if(!playing||dialog||world?.failed)return;
 if(savedLens){
  const old=savedLens;resetLens();orbit=old.orbit;view.z=old.z;center(old.x,old.y);
 }else{
  savedLens={x:view.x,y:view.y,orbit,z:view.z};
  let a=chosen.find(e=>!e.structure&&e.hp>0)||chosen[0]||view;
  tilt=.59;orbit=a.structure?.44:Math.PI*.5-(a.dir||0)-.52;
  view.z=clamp(Math.min(260,view.h*.38)/(a.w||52),1.85,5.6);
  const depth=((a.w||52)*.54+heightAt(a.x,a.y))/Math.tan(tilt);
  center(a.x-depth*Math.sin(orbit),a.y-depth*Math.cos(orbit));$('lens').setAttribute('aria-pressed','true');
 }
 render()
}
$('lens').onclick=focusLens;
window.addEventListener('keydown',e=>{
 if(e.code==='F2'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&playing&&!dialog&&$('tree4').hidden){e.preventDefault();focusLens()}
});
new MutationObserver(()=>{if($('play').hidden)resetLens()}).observe($('play'),{attributes:true,attributeFilter:['hidden']});
