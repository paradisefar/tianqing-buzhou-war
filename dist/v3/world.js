'use strict';
// Orthographic basis in map units. Three Y = elevation, Z = south.
let orbit=0, tilt=.89, low=false,world;
function panDelta(x,y){const a=Math.cos(orbit),b=Math.sin(orbit);return xy(x*a+y*b,y*a-x*b)}
function panAt(x,y,dx,dy){let q=panDelta(dx,dy);center(x+q.x,y+q.y)}
function heightAt(x,y){
 let z=2.1*Math.sin(x*.021)*Math.cos(y*.018)+1.2*Math.sin(y*.046+x*.009);
 for(let h of game.heights){let d=((x-h.x)**2+(y-h.y)**2)/h.r**2;if(d<1.7)z+=42*clamp((1.7-d)*.84,0,1)}
 if(!game.map){let d=Math.abs(x-bank(y));if(d<140){
 if(game.fords.some(b=>Math.abs(y-b.y)<(b.idx===1?96:72)))return 5;
 z-=32*clamp((126-d)/63,0,1)}}
 return z
}
function project(b,up=0){
 let x=b.x-view.x,y=b.y-view.y,a=Math.cos(orbit),d=Math.sin(orbit);
 return xy(view.w/2+(x*a-y*d)*view.sx,view.h/2+((x*d+y*a)*Math.sin(tilt)-(heightAt(b.x,b.y)+up)*Math.cos(tilt))*view.sx)
}
function atScreen(x,y){
 let z=0,p;
 for(let i=0;i<9;i++){p=panDelta((x-view.w/2)/view.sx,((y-view.h/2)/view.sx+z*Math.cos(tilt))/Math.sin(tilt));p.x+=view.x;p.y+=view.y;z=heightAt(p.x,p.y)}
 return p
}
function worldPos(x,y){let r=canvas.getBoundingClientRect();return world?.failed?legacyPos(x,y):atScreen(x-r.x,y-r.y)}
function footprint(ctx){ctx.beginPath();for(let [x,y] of [[0,0],[1,0],[1,1],[0,1]]){let p=atScreen(view.w*x,view.h*y);ctx.lineTo(p.x,p.y)}ctx.closePath();ctx.stroke()}
function lift(a){return ground(a)?0:58+6*Math.sin(game.time*3+a.id)}
function bodyPoint(e){return project(e,lift(e)+e.w*.34)}
function insideBox(u,x,y){let q=bodyPoint(u),r=canvas.getBoundingClientRect(),a=drag.x-r.x,b=drag.y-r.y;return q.x>=Math.min(a,x-r.x)-5&&q.x<=Math.max(a,x-r.x)+5&&q.y>=Math.min(b,y-r.y)-5&&q.y<=Math.max(b,y-r.y)+5}
function createWorld(){
 const T=THREE,V=T.Vector3,renderer=new T.WebGLRenderer({antialias:true,alpha:false}),cam=new T.OrthographicCamera(-1,1,1,-1,1,11000);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 let small=[],scene,map=-1,sun,water,units,rocks,ore,mat,shadow,crystal,air,seed;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const mesh=(geo,m)=>{let v=new T.Mesh(geo,m);scene.add(v);v.receiveShadow=true;return v};
 const stone=new T.DodecahedronGeometry(1),spire=new T.CylinderGeometry(.05,1,1,7),beam=new T.BoxGeometry(),post=new T.CylinderGeometry(.86,1,1,8);
 function setup(){
 if(scene){scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});sun.shadow.dispose()}
 scene=new T.Scene();map=game.map;seed=345+map;small=[];units=new Map;rocks=[];ore=[];
 scene.background=new T.Color([0x193839,0x49627a,0x724630][map]);
 scene.add(new T.HemisphereLight(0xfff8ea,0x8699b0,1.65));
 sun=new T.DirectionalLight(map===1?0xfff5ef:0xffe3ac,2.22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 sun.shadow.bias=-.00032;sun.shadow.normalBias=1.2;scene.add(sun,sun.target);
 const batch=new Map,ob=new T.Object3D;
 const tc=document.createElement('canvas');tc.width=3456;tc.height=2160;
 const g=tc.getContext('2d',{willReadFrequently:true});g.scale(.8,.8);g.fillStyle=['#779266','#a8c1cc','#cf9958'][map];g.fillRect(0,0,W,H);
 for(let i=0;i<3300;i++){let x=rnd()*W,y=rnd()*H,r=rnd()*130+15,q=g.createRadialGradient(x,y,0,x,y,r);
 q.addColorStop(0,rnd()<.5?['#14412d55','#39567443','#853b2048'][map]:['#e3d27d61','#ffffff88','#ffe4a377'][map]);q.addColorStop(1,'transparent');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
 for(let a of game.routes){g.beginPath();g.moveTo(a[0].x,a[0].y);g.quadraticCurveTo(a[1].x,a[1].y,a[2].x,a[2].y);g.strokeStyle=map===1?'#fcffff12':'#f2c58b13';for(let w=109;w>8;w-=12){g.lineWidth=w;g.stroke()}}
 for(let b of game.camps){for(let r=180;r>10;r-=10){g.fillStyle=map===1?'#ecfaff0b':'#f7d1980d';g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill()}}
 for(let i=0;i<150000;i++){g.fillStyle=rnd()<.5?'#fff2c31d':'#14282915';g.fillRect(rnd()*W,rnd()*H,1+rnd()*6,1+rnd()*3)}
 // Stone inlays radiate from each palace and weather into the road.
 for(let h of [game.start,mirror(game.start)]){
  g.save();g.translate(h.x,h.y);
  for(let j=0;j<3;j++)for(let i=0;i<40;i++){
   g.rotate(TAU/40);let r=66+18*j;
   g.beginPath();g.arc(0,0,r,0,.144);g.lineWidth=16;g.strokeStyle=rnd()<.55?'#665a4166':'#b5a98880';g.stroke();
   if(!(i%5)){g.fillStyle='#fff3b77a';g.fillRect(r-6,-1,13,3)}
  }
  g.restore()
 }
 if(!map)for(let i=0;i<1250;i++){let y=rnd()*H,x=bank(y)+(rnd()>.5?1:-1)*(97+28*rnd());
  if(!game.fords.some(b=>Math.abs(y-b.y)<105))add(stone,x,y,-7,3+rnd()*9,3+rnd()*10,4+rnd()*5,rnd()<.5?0x687568:0xa29e83,y)
 }
 const tex=new T.CanvasTexture(tc);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const geo=new T.PlaneGeometry(W,H,216,135).rotateX(-Math.PI/2).translate(W/2,0,H/2),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,heightAt(pos.getX(i),pos.getZ(i)));
 geo.computeVertexNormals();mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:1}));

 function add(shape,x,y,z,w,h,d,col,r=0,lean=0){
  let key=shape.id+'.'+Math.floor(x/420)+'.'+Math.floor(y/420)+'.'+(h<5&&w<6);
  if(!batch.has(key))batch.set(key,{shape,list:[],tiny:h<5&&w<6});ob.position.set(x,z,y);ob.scale.set(w,h,d);ob.rotation.set(0,r,lean,'YXZ');ob.updateMatrix();batch.get(key).list.push([ob.matrix.clone(),new T.Color(col)])
 }
 for(let b of game.ridges)for(let i=0;i<19;i++){
  let r=b.r,d=r*Math.sqrt(rnd())*.86,a=i*2.4,x=b.x+d*Math.cos(a),y=b.y+d*Math.sin(a),h=(r-d*.88)*(.68+rnd()),w=r*(.16+rnd()*.29);
  add(stone,x,y,h*.24,w,h*.88,w*.88,['#405952','#52647d','#825543'][map],a,rnd()*.33);
  add(stone,x,y,h*.91,w*.76,h*.32,w*.72,['#77874f','#effaff','#d1965a'][map],a,.17)
 }
 for(let b of game.trees)for(let i=0;i<27;i++){
  let d=b.r*Math.sqrt(rnd()),a=i*2.4,x=b.x+d*Math.cos(a),y=b.y+d*Math.sin(a),z=heightAt(x,y),h=23+44*rnd();
  add(post,x,y,z+h*.31,3,h*.72,3,0x493628);
  for(let j=0;j<3;j++)add(map===1?spire:stone,x+j*2,y,z+h*(.54+j*.2),h*(.44-j*.08),h*(map===1?.64:.29),h*(.43-j*.08),[['#174b41','#28624c','#699346'],['#27434f','#486879','#e0f6ff'],['#943619','#d6681d','#ffbb32']][map][j],a)
 }
 for(let i=0;i<9300;i++){
  let x=rnd()*W,y=rnd()*H,z=heightAt(x,y),r=1+rnd()*4;
  if(z>-6)add(stone,x,y,z,r,r*.72,r*.7,rnd()<.45?[0x52733a,0x8594a2,0x9a723a][map]:[0xa4af65,0xf2fdff,0xeabe66][map],x)
 }
 for(let b of game.fords){
 if(!map){for(let i=-11;i<=11;i++)add(beam,b.x+i*12,b.y,1,11.6,9,b.idx===1?192:144,i%2?0xb3a384:0xcabc98)}
 for(let d of [-1,1]){
 let x=b.x+d*98,y=b.y-76,z=heightAt(x,y);
 add(post,x,y,z+31,9,72,9,0x434549,0,map?0:d*.22);
 for(let u of [5,58,68])add(post,x,y,z+u,13,5,13,0xeac079);
 add(spire,x,y,z+81,10,22,10,[0x5afadd,0xb2ecff,0xffad31][map])
 }}
 for(let m of game.mines){
 for(let i=0;i<13;i++){let x=m.x+Math.cos(i*2.4)*i*2.8,y=m.y+Math.sin(i*2.4)*i*2.8;
 add(stone,x,y,heightAt(x,y)+4,14,10,14,0x4a5148,i)}
 }
 let nature=new T.MeshStandardMaterial({flatShading:true});
 for(let {shape,list,tiny} of batch.values()){let obj=new T.InstancedMesh(shape,nature,list.length);
 if(tiny)small.push(obj);
 list.forEach(([m,col],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,col)});obj.castShadow=!tiny;obj.receiveShadow=true;obj.computeBoundingSphere();scene.add(obj)}
 for(let b of game.blocks){let o=mesh(stone,new T.MeshStandardMaterial({color:0x5e4e45}));o.position.set(b.x,12,b.y);o.scale.set(b.r,57,b.r);o.castShadow=true;rocks.push(o)}
 for(let m of game.mines){let group=new T.Group;scene.add(group);ore.push(group);
 for(let i=0;i<8;i++){let t=i*2.4,r=i*3,o=mesh(new T.OctahedronGeometry(),new T.MeshStandardMaterial({color:m.ore?0xffb128:0x58ffcf,emissive:m.ore?0x8a3606:0x087a65,roughness:.18,metalness:.27}));group.add(o);o.position.set(m.x+r*Math.cos(t),heightAt(m.x,m.y)+19,m.y+r*Math.sin(t));o.scale.set(12,38-i*3,11);o.rotation.z=Math.cos(t)*.63;o.castShadow=true}}
 water=null;
 if(!map){let geo=new T.PlaneGeometry(225,H,16,240).rotateX(-Math.PI/2).translate(0,0,H/2),p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+bank(p.getZ(i)));
 water=mesh(geo,new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float t;
 void main(){float u=v.x,y=v.y*280.+t*1.8;float a=sin(y+4.*sin(u*8.+t)+sin(y*1.72))+sin(y*2.9+u*17.);
 float f=abs(u-.5)*2.+a*.054;vec3 c=mix(vec3(.057,.32,.38),vec3(.27,.75,.69),smoothstep(.12,1.,f));
 c+=.045*a+.28*smoothstep(1.65,2.,a)+.42*smoothstep(.83,.93,f);gl_FragColor=vec4(c,1.);}`}))
 }
 mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.21,flatShading:true,side:T.DoubleSide});
 crystal=new T.OctahedronGeometry(7);
 }
 const models=new Map;
 function actor(a,key,fall=0){
 let id=a.f*100+a.k,m=models.get(id);if(!m){m=Pavilion.make(a.f,a.k);models.set(id,m)}
 let o=units.get(key);
 if(!o||o.userData.id!==id){
 if(o){scene.remove(o);o.geometry.dispose()}
 let geo=new T.BufferGeometry(),n=m.faces.length/4*9,col=new Float32Array(n);
 for(let i=0;i<m.faces.length;i+=4){let rgb=Pavilion.paints[a.f][m.faces[i+3]],v=new T.Color(...rgb.map(x=>x/255)).convertSRGBToLinear();for(let j=0;j<3;j++)v.toArray(col,i/4*9+j*3)}
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n),3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(col,3));
 o=mesh(geo,mat);o.castShadow=true;o.frustumCulled=false;o.userData={id,buf:new Float32Array(m.verts.length)};units.set(key,o);
 if(!a.k){let bag=new T.Mesh(crystal,new T.MeshBasicMaterial());o.add(bag)}
 }
 o.visible=true;let t=game.time,sw=a.wind?.end>game.frame?.85:a.swing>0?Math.sin(Math.PI*a.swing/.24):!a.k&&a.wait>0?.36+.3*Math.sin(t*10):0;
 let pose=Pavilion.animate(m,t*(a.walking?10:ground(a)?2.2:7)+(a.id||1),a.dir||0,+!!a.walking,sw,fall,0,null,a.wind?.end>game.frame?1:Math.max(0,1-(game.frame-(a.lastD??-90))/10));
 let arr=o.userData.buf,{verts,rig,faces}=m,cap=a.work?6+73*(1-a.work/kinds[a.f][a.k][6]):999;
 for(let i=0;i<arr.length;i+=3){let p=pose[rig[i/3]],x=verts[i],y=verts[i+1],z=verts[i+2];
 arr[i]=p[0]*x+p[1]*y+p[2]*z+p[3];arr[i+2]=p[4]*x+p[5]*y+p[6]*z+p[7];arr[i+1]=Math.min(cap,p[8]*x+p[9]*y+p[10]*z+p[11])}
 let prop=o.geometry.attributes.position,v=prop.array;
 for(let i=0,j=0;i<faces.length;i+=4)for(let b=i;b<i+3;b++){let u=faces[b];v[j++]=arr[u];v[j++]=arr[u+1];v[j++]=arr[u+2]}
 prop.needsUpdate=true;
 let scale=a.w/(a.structure?65:60);o.scale.setScalar(scale);o.position.set(a.x,heightAt(a.x,a.y)+lift(a)*(1-fall)+1,a.y);
 if(!a.k){let bag=o.children[0];bag.visible=!!a.carrying;bag.position.set(-10*Math.cos(a.dir),41,-10*Math.sin(a.dir));bag.material.color.set(a.ore?0xffab29:0x6affdc)}
 }
 function draw(){
 if(game.map!==map)setup();
 let v=view,w=v.w/v.sx,h=v.h/v.sx,D=low?.68:1;
 if(renderer.domElement.width!==Math.floor(v.w*D)||renderer.domElement.height!==Math.floor(v.h*D))renderer.setSize(v.w*D,v.h*D,false);
 Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
 cam.position.set(v.x+5000*Math.cos(tilt)*Math.sin(orbit),5000*Math.sin(tilt),v.y+5000*Math.cos(tilt)*Math.cos(orbit));cam.lookAt(v.x,0,v.y);cam.updateProjectionMatrix();
 sun.position.set(v.x-750,1060,v.y-440);sun.target.position.set(v.x,0,v.y);
 let r=Math.max(w,h)*.8+110;Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:10,far:4900});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.enabled=!low;for(let o of small)o.visible=!low&&view.sx>.6;
 if(water){water.position.y=game.flood?2:-9;water.material.uniforms.t.value=game.time}
 rocks.forEach((o,i)=>o.visible=game.blocks[i].hp>0);ore.forEach((o,i)=>o.visible=game.mines[i].left!==0);
 for(let o of units.values())o.visible=false;
 for(let z of game.fields||[])if(z.tag==="歧踪"&&(z.s===me||wide||game.visible(me,z)))actor({...z,k:6,f:1,id:z.id,w:46,dir:z.dir||0,walking:true},z);
 for(let a of game.people)if(!a.carrier&&(wide||game.sees(me,a))&&dist(a,v)<r+200)actor(a,a.id);
 for(let a of game.fx)if(a.type===3&&(wide||game.visible(me,a)))actor({...a,id:1,structure:buildType(a.k)},a,1-a.life/a.d);
 for(let [k,o] of units)if(!o.visible){scene.remove(o);o.geometry.dispose();o.children[0]?.material.dispose();units.delete(k)}
 renderer.render(scene,cam);c.setTransform(canvas.width/v.w,0,0,canvas.height/v.h,0,0);c.drawImage(renderer.domElement,0,0,v.w,v.h)
 }
 return {draw,renderer}
}
function render(){
 if(!playing||!game||!view.w)return;
 if(!world){try{world=createWorld()}catch(e){console.error(e);world={failed:true}}}
 if(world.failed){viewport();renderLegacy();$('quality4').textContent='兼容 2D';return}
 world.draw();
 const v=view,t=game.time,s=v.sx;
 function line(a,b,col,w=2){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function ring(a,r,color,fill=false,w=1.6){let p=project(a);circle(p.x,p.y,r*s,fill?color+'25':null,color,w,Math.sin(tilt))}
 function label(a,h,txt,col='#fff0bb'){let p=project(a,h);tag(txt,p.x,p.y,col,13)}
 if(!game.clear&&!wide){
 fog.globalCompositeOperation='source-over';fog.fillStyle='#041722';fog.fillRect(0,0,mist.width,mist.height);
 fog.globalCompositeOperation='destination-out';
 for(let b of game.sides[me].beacons){let x=b.x/5,y=b.y/5,r=b.r/5;let g=fog.createRadialGradient(x,y,r*.73,x,y,r*1.08);g.addColorStop(0,'black');g.addColorStop(1,'transparent');fog.fillStyle=g;fog.fillRect(x-r*1.1,y-r*1.1,r*2.2,r*2.2)}
 c.save();c.translate(v.w/2,v.h/2);c.scale(s,s*Math.sin(tilt));c.rotate(orbit);c.globalAlpha=.67;c.drawImage(mist,-v.x,-v.y,W,H);c.restore()
 }
 for(let b of game.fords){let col=b.owner<0?'#ffe8a8':teamColor(b.owner);ring(b,115,col,true);ring(b,109,col);label(b,48,b.title+'  '+Math.round(Math.abs(b.value)*100)+'%',col)}
 for(let m of game.mines)if(m.left>0&&game.visible(me,m)&&s>.65)label(m,70,(m.ore?'珀 ':'玉 ')+m.left,m.ore?'#ffc869':'#99ffdf');
 for(let z of game.rites)if(wide||game.visible(me,z)){ring(z,z.r,paint[z.f],true,3);if(z.delay>0)ring(z,z.r*z.delay/1.8,'#fff6bb');
 for(let j=0;j<[5,7,10][z.f];j++){
 let a=polar(z,j*TAU/[5,7,10][z.f]+t*.54,110),b=project(a,28+25*Math.sin(j+t*4)),h=project(a);
 line(h,b,paint[z.f]+'a8',2);circle(b.x,b.y,s*6,paint[z.f],'#fff3ce',1)
 }label(z,28,gods[z.f]+' '+(z.delay>0?z.delay:z.left).toFixed(1))}
 for(let z of game.fields||[])if(z.s===me||wide||!z.private&&game.visible(me,z)&&(!z.b||game.visible(me,z.b))){
 let col=z.color||paint[game.sides[z.s].f];
 if(z.b){line(project(z),project(z.b),col+'55',z.r*s*2);line(project(z),project(z.b),col)}
 else ring(z,z.r,col,true);
 if(z.tag==='月缺')ring(z,60,'#fff9ef');
 if(z.tag==='九声')for(let j=0;j<3;j++)ring(polar(z,j*TAU/3+Math.ceil((game.frame-z.from)/16)*1.76,35),48,'#ffe98d');
 if(z.tag&&z.tag!=='歧踪'&&(z.tag!=='辨迹'||game.fields.find(u=>u.tag===z.tag&&u.s===z.s)===z))label(z,12,z.tag+' '+Math.ceil((z.end-game.frame)/20),col)
 }
 for(let a of game.people){
 if(a.carrier||!wide&&!game.sees(me,a))continue;
 let col=a.s===me?'#7effdb':'#ff7959',sel=chosen.includes(a),p=project(a),q=project(a,lift(a)+a.w*.92);
 if(a.link&&a.s===me){let b=game.people.find(u=>u.id===a.link);if(b)line(p,project(b),'#acffedaa',3)}
 if(!ground(a))line(p,bodyPoint(a),col+'aa',1);
 if(a.anchor&&(wide||a.s===me||game.visible(me,a.anchor)))ring(a.anchor,20,'#ffce63');
 if(a.lastD!=null&&game.frame-a.lastD<10){
  let k=(game.frame-a.lastD)/10;
  for(let j=0;j<7;j++){
   let b=polar(a,j*TAU/7+k*2,a.r*(1+2*k)),h=project(b,65*k),l=project(b,42*k);
   line(l,h,paint[a.f],2)
  }
 }
 if(a.hit>0)ring(a,a.r+2,'#fff6c4',false,2);
 if(sel||a===hovered)ring(a,a.r+5,col,false,2);
 if(sel&&chosen.length===1&&a.atk){ring(a,game.reach(a),col+'77');if(a.k===8)ring(a,85,'#fa8544')}
 if(sel&&(a.rally||a.goal)&&chosen.length<9){c.setLineDash([4,6]);line(p,project(a.rally||a.goal),'#fff9ccb0');c.setLineDash([])}
 if(a.wind&&(wide||a.s===me||game.visible(me,a.wind.pos))){line(p,project(a.wind.pos),'#fff3a5',2);ring(a.wind.pos,26,'#ffea92');label(a,a.w+18,a.wind.name)}
 if(a===hovered)label(a,lift(a)+a.w+35,names[a.f][a.k]+' '+Math.ceil(a.hp),col);
 let w=clamp(a.w*s*.56,15,86);
 rect(q.x-w/2-1,q.y-1,w+2,5,'#101c20');rect(q.x-w/2,q.y,w*a.hp/a.max,3,col);
 if(a.s===me&&a.q?.length)rect(q.x-w/2,q.y+5,w*(1-a.q[0].left/a.q[0].sec),2,'#ffa760');
 if(a.work)rect(q.x-w/2,q.y+5,w*(1-a.work/kinds[a.f][a.k][6]),2,'#ffd86a');
 if(a.mark>game.frame||a.shield>0||a.ward>0)rect(q.x-w/2,q.y-4,w*.55,2,'#f6fffe')
 }
 for(let z of game.fx)if(wide||game.visible(me,z)&&(z.tx==null||game.visible(me,xy(z.tx,z.ty)))){
 let k=1-z.life/z.d;c.globalAlpha=1-k;
 if(z.type===0)ring(z,z.r*(.3+.7*k),z.c,false,3);
 if(z.type===2)label(z,30+42*k,z.text,z.c);
 if(z.type===1){let a=project(z),b=project(xy(z.tx,z.ty)),q=xy(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k-16*Math.sin(k*Math.PI));line(a,q,z.c,3);circle(q.x,q.y,4,'#fffbd6')}
 c.globalAlpha=1
 }
 if(pointer&&ability){if(ability==='build'){
 let valid=!game.canBuild(me,pointer,buildK);
 ring(pointer,55,valid?'#90ffcb':'#ff623c',true);
 label(pointer,82,names[faction][buildK]+(valid?'':' · 无法落位'));
 if(faction===1){let u=nearest(game.own(me,0),pointer);if(u){line(project(u),project(pointer),'#ff9966');label(u,46,'化建 · 携货 '+u.carrying)}}
 }if(ability==='cast')ring(pointer,140,'#ffde84',true);if(ability==='skill'&&chosen.length){let a=chosen[0];ring(a,arts[a.f*100+a.k]?.range||30,'#fff3ad');line(bodyPoint(a),project(pointer),'#ffe991');ring(pointer,25,'#ffe991')}}
 if(drag?.box&&pointer){let r=canvas.getBoundingClientRect(),a=project(pointer);rect(drag.x-r.x,drag.y-r.y,a.x-drag.x+r.x,a.y-drag.y+r.y,'#96ffea55')}
 if(game.flood)for(let i=0;i<160;i++)rect((i*137+t*92)%v.w,(i*i*127+t*71)%v.h,game.map===1?3:12,2,['#bcffff62','#ffffffc8','#ffd45c99'][game.map]);
 atlasDraw(mc,game,mini.width,mini.height,false)
}
