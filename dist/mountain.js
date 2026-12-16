import * as T from './lib/three.module.min.js';
const {sin,cos,PI,sqrt}=Math, V=T.Vector3, M=T.Matrix4;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-720,720,405,-405,1,4600);
const surface=$('mountain'),context=surface.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
if(context){
 const renderer=new T.WebGLRenderer({canvas:surface,context,antialias:true});
 const software=/swiftshader|llvmpipe/i.test(context.getExtension('WEBGL_debug_renderer_info')?context.getParameter(context.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL):'');
 const sun=new T.DirectionalLight(0xffe1ad,2.25);
 sun.position.set(190,920,800);sun.target.position.set(720,0,405);
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-895,right:895,top:805,bottom:-805,near:20,far:2200});
 sun.shadow.normalBias=1.2;sun.shadow.bias=-.00025;sun.castShadow=true;
 renderer.shadowMap.enabled=!software;renderer.shadowMap.type=T.PCFShadowMap;
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f6ff,0x998a7a,1.62));
 const rim=new T.DirectionalLight(0xb7eaff,1.4);rim.position.set(1,1,-2);scene.add(rim);
 scene.background=new T.Color('#243d40');
 let seed=1892;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const tmp=new T.Object3D(),matrix=new M(),tint=new T.Color(),colorCache=new Map();
 const shapes={box:new T.BoxGeometry(),gem:new T.OctahedronGeometry(.61),stone:new T.DodecahedronGeometry(.56),orb:new T.SphereGeometry(.5,10,7),tube:new T.CylinderGeometry(.5,.5,1,9),cone:new T.CylinderGeometry(.03,.5,1,9),flared:new T.CylinderGeometry(.32,.5,1,10),ring:new T.TorusGeometry(.5,.038,5,28),roof:new T.CylinderGeometry(.14,.707,1,4,1,false,Math.PI/4)};
 const lit=new T.MeshStandardMaterial({roughness:.67,metalness:.12}),metal=new T.MeshStandardMaterial({roughness:.32,metalness:.48}),light=new T.MeshBasicMaterial(),mats=[lit,metal,light];
 // Local surface grain and a soft canopy shadow in world space.
 function patina(material,terrain=false){
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 worldInk;\n'+shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec4 localInk=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      localInk=instanceMatrix*localInk;
    #endif
    worldInk=(modelMatrix*localInk).xyz;`);
   shader.fragmentShader='varying vec3 worldInk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 q=worldInk;
    float grain=fract(sin(dot(floor(q*2.7),vec3(11.3,73.47,18.67)))*1437.55);
    float clouds=sin(q.x*.023+cos(q.z*.029))*cos(q.z*.014+q.x*.006)+.52*sin(q.z*.049+q.x*.032);
    diffuseColor.rgb *= ${terrain?'vec3(.79,.83,.86)+.135*clouds+.12*grain':'vec3(.82,.82,.85)+.18*grain+.05*clouds+.05*sin(q.y*4.2)'};
    ${terrain?'diffuseColor.rgb*=1.-.22*smoothstep(.32,.73,length((q.xz-vec2(720.,405.))/vec2(1440.,810.)));':'diffuseColor.rgb*=.66+.34*smoothstep(0.,17.,q.y);'}
   `)
  };
  material.customProgramCacheKey=()=>terrain?'ground':'armor'
 }
 patina(lit);patina(metal);
 const fixed={},moving={};let pool=fixed,parent=new M(),flash=0;
 function frame(x,h,z,ry=0,rz=0,rx=0){
  tmp.position.set(x,h,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(1,1,1);tmp.updateMatrix();
  return parent.clone().multiply(tmp.matrix)
 }
 function part(type,col,x,h,z,w,b,d,rz=0,ry=0,rx=0,mat=0){
  const key=type+mat;
  let mesh=pool[key];
  if(!mesh){
   let cap=pool===fixed?8192:512;
   mesh=pool[key]=new T.InstancedMesh(shapes[type],mats[mat],cap);
   mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=mat<2;mesh.receiveShadow=mat<2;mesh.instanceMatrix.setUsage(pool===moving?T.DynamicDrawUsage:T.StaticDrawUsage);scene.add(mesh)
  }
  if(mesh.count===mesh.instanceMatrix.count){
   const next=new T.InstancedMesh(mesh.geometry,mesh.material,mesh.count*2);next.count=mesh.count;
   next.instanceMatrix.array.set(mesh.instanceMatrix.array);next.setColorAt(0,tint);next.instanceColor.array.set(mesh.instanceColor.array);
   next.frustumCulled=false;next.castShadow=mesh.castShadow;next.receiveShadow=mesh.receiveShadow;
   scene.remove(mesh);mesh.dispose();scene.add(next);pool[key]=mesh=next
  }
  tmp.position.set(x,h,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,b,d);tmp.updateMatrix();
  mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(parent,tmp.matrix));
  if(!colorCache.has(col))colorCache.set(col,new T.Color(col));
  tint.copy(colorCache.get(col));if(flash)tint.lerp(white,flash);
  mesh.setColorAt(mesh.count++,tint)
 }
 const white=new T.Color('#fff5bd'),gold='#ebb860',bronze='#af7135',ink='#1d2029',ivory='#fff0cf';
 const box=(...args)=>part('box',...args),orb=(...args)=>part('orb',...args),gem=(...args)=>part('gem',...args),tube=(...args)=>part('tube',...args);
 const beam=(col,x,h,z,w,b,d,rot=0)=>part('gem',col,x,h,z,w,b,d,rot,0,0,2);
 const hoop=(col,x,h,z,n,angle=0)=>part('ring',col,x,h,z,n,n,n,0,angle,PI/2,2);
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
 let sc=shadeCanvas.getContext('2d'),grad=sc.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'rgba(0,0,0,.8)');grad.addColorStop(.55,'rgba(0,0,0,.46)');grad.addColorStop(1,'rgba(0,0,0,0)');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
 shapes.shade=new T.PlaneGeometry();mats.push(new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,opacity:.92}));
 function shadow(x,h,z,w,d){part('shade',0xffffff,x,h,z,w,d,1,0,0,-PI/2,3)}
 const texture=new T.TextureLoader().load('field.webp');texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const terrain=new T.PlaneGeometry(W,H,200,115);terrain.rotateX(-PI/2);terrain.translate(W/2,0,H/2);
 const pos=terrain.attributes.position;
 for(let i=0;i<pos.count;i++){
  let x=pos.getX(i),y=pos.getZ(i),edge=Math.min(x,W-x,y,H-y),a=Math.abs(x-bank(y));
  let h=-1.2+sin(x*.04)*sin(y*.047)*.8+rnd()*.5+Math.max(0,42-edge)*(.22+rnd()*.43);
  if(a<48)h=-7;
  pos.setY(i,h)
 }
 terrain.computeVertexNormals();
 const ground=new T.Mesh(terrain,new T.MeshStandardMaterial({map:texture,color:0xc7d3cc,roughness:1}));patina(ground.material,true);ground.receiveShadow=true;scene.add(ground);
 // Irregular shallows, ribbons of moving foam and specular ripples.
 const waterGeo=new T.PlaneGeometry(2,1,36,215);
 const waterMat=new T.ShaderMaterial({
 uniforms:{t:{value:0},flood:{value:0}},transparent:true,depthWrite:false,
 vertexShader:`uniform float t,flood;varying vec2 coord;
 void main(){float z=(1.-uv.y)*810.;float u=uv.x*2.-1.;
 float x=707.+17.*sin(z/75.)-14.*sin(z/42.)+u*(46.+flood*84.+3.*sin(z*.11+t)+2.*cos(z*.23-t));
 float h=0.1+flood*5.5+0.6*sin(z*.2-t*3.+x*.1)+0.32*cos(x*.38+z*.3-t*5.);
 coord=vec2(u,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(x,h,z,1.);}`,
 fragmentShader:`uniform float t,flood; varying vec2 coord;
 float hash(vec2 p){return fract(sin(dot(p,vec2(133.73,35.21)))*7415.173);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){float u=coord.x,z=coord.y-t*(37.+flood*41.);
 vec2 p=vec2(u*6.,z*.038);float n=noise(p+noise(p*2.+t*.25));float r=noise(p*vec2(4.,9.)+n*3.);
 float edge=abs(u);vec3 color=mix(vec3(.012,.099,.134),vec3(.055,.47,.42),n*.75+edge*.42);
 float foam=smoothstep(.84,.97,edge*.62+n*.25+r*.29)+smoothstep(.86,.96,r*.8+n*.25);
 gl_FragColor=vec4(color+vec3(.56,.8,.76)*foam,.86-flood*.2);
 #include <colorspace_fragment>
 }`});
 scene.add(new T.Mesh(waterGeo,waterMat));
 function pine(x,z,s,red){
  parent.makeTranslation(x,-3,z).scale(new V(s,s,s));
  shadow(4,5,-1,79,52);tube('#523b2c',0,25,0,5,54,5,.07);
  for(let i=0;i<5;i++){
   let a=i*2.4+x,b=18-i*2.8,h=22+i*10,xx=cos(a)*b*.55,zz=sin(a)*b*.55;
   if(i<4)tube('#3d3330',xx*.6,h-4,zz*.6,2,b*1.4,2,1.12,-a);
   let color=red?['#7d291c','#a0351c','#bc4b25','#db652a','#ed9a44']:['#153336','#1d4940','#275747','#487454','#799258'];
   for(let j=0;j<3;j++){
    let w=(29-i*3)*(.85+rnd()*.48);
    part('stone',color[i],xx+cos(j*2.1)*b*.5,h+rnd()*6,zz+sin(j*2.1)*b*.6,w,12+rnd()*8,w*.83,.14,a)
   }
  }
 }
 function rock(x,z,s){
  parent.makeTranslation(x,0,z);
  part('stone',rnd()<.5?'#505b57':'#68726b',0,s*.23,0,s,s*(.68+rnd()),s*.84,rnd(),rnd()*6);
  part('stone','#607549',-s*.12,s*.55,0,s*.74,s*.31,s*.66,.18,rnd());
 }
 for(let i=0;i<235;i++){
  let x=rnd()*W,z=rnd()*H;
  if(i%2)x=(i%4===1?rnd()*64:W-rnd()*64);else z=i%4?rnd()*48:H-rnd()*42;
  if(Math.abs(x-bank(z))<65)continue;
  rock(x,z,22+rnd()*54);if(rnd()<.68)pine(x,z,.6+rnd()*.92,rnd()<.21)
 }
 for(let i=0;i<215;i++){
  let z=rnd()*H,x=bank(z)+(rnd()<.5?-1:1)*(47+rnd()*21);
  if([178,414,643].some(y=>Math.abs(y-z)<49))continue;
  rock(x,z,5+rnd()*16);if(i%13===0)pine(x,z,.39+rnd()*.33,rnd()<.4)
 }
 for(let i=0;i<1050;i++){
  let x=rnd()*W,z=rnd()*H;if(Math.abs(x-bank(z))<55||Math.abs(z-415)<73)continue;
  parent.makeTranslation(x,0,z);
  for(let j=0;j<4;j++)part('cone',j%2?'#889847':'#98ab62',rnd()*9,1,rnd()*6,1.5,4+rnd()*6,1.5,rnd()-.5,rnd()*6);
  if(i%4===0)gem(i%3?'#e7c660':'#eee1bd',2,5,3,2.8,2,2.8)
 }
 for(let y of [178,414,643]){
  parent.makeTranslation(bank(y),0,y);
  for(let i=-10;i<=10;i++){
   let h=1+6*cos(i*.15);
   for(let j=-1;j<=1;j++)box((i+j)%2?'#948675':'#b4a282',i*9,h-4,j*22,8.8,7,21.7);
   for(let s of [-1,1]){
    box('#6d4f32',i*9,h+1,s*34,9.1,4,4);
    if(i%4===0){box('#765b42',i*9,h+7,s*34,5,18,5);gem(gold,i*9,h+17,s*34,7,7,7)}
    if(Math.abs(i)<9)box('#ccb485',i*9,h+11,s*34,9.1,2,2)
   }
  }
  for(let j of [-1,1]){
   tube(bronze,j*84,25,-33,3,53,3);part('cone',gold,j*84,55,-33,7,12,7);
  }
 }
 for(let x of [177,452,W-177,W-452]){
  parent.makeTranslation(x,0,x===177||x===W-177?244:635);
  shadow(0,1,0,105,79);
  for(let i=0;i<25;i++){
   let a=i*2.4,d=sqrt(i)*7,xx=d*cos(a),zz=d*sin(a),h=52-d*1.1;
   part('stone','#485651',xx,4,zz,21,14,19,rnd(),a);
   part('gem',i%2?'#40f0bc':'#1caf9d',xx,h*.36+4,zz,16,h,15,-d*.018,-a);
   beam('#afffe1',xx,h*.65,zz,5,h*.46,4,-d*.018)
  }
 }
 pool=moving;parent.identity();
 const cloth=['#08766b','#bd2c1a'],dark=['#144746','#5c1922'],hair=['#232033','#251c1d'];
 function palace(e,t){
  const f=e.f,roof=cloth[f],wall=f?'#564348':'#e4d6b6',trim=f?'#c3532d':'#35a08a',hq=e.k===4;
  let base=parent;parent=frame(0,0,0,e.s?-.26:.26);
  if(!hq)parent=parent.clone().scale(new V(.57,.79,.57));
  box('#665748',0,5,0,133,10,107);
  box(wall,0,14,0,125,12,100);
  box(bronze,0,20,0,130,3,104);
  for(let j of [-1,1])for(let i=-5;i<=5;i++){
   box(i%2?wall:'#aa977c',i*11,11,j*51,10.6,15,3);
   box('#645139',j*63,11,i*8,3,14,7.7)
  }
  for(let s of [-1,1]){
   box(gold,s*22,11,63,3.4,4,38,0,0,.52);
   for(let i=0;i<4;i++){
    box(wall,s*22,7+i*5,76-i*8,4,12,4);gem(gold,s*22,14+i*5,76-i*8,5,6,5)
   }
   for(let j=0;j<4;j++){
    tube(bronze,s*(32+j*7),27,46,2,12,2);gem(gold,s*(32+j*7),33,46,3,4,3)
   }
  }
  for(let i=0;i<8;i++)box(wall,0,1.4+i*2.5,77-3.8*i,40,3,5);
  for(let side of [-1,1]){
   for(let i=-2;i<=2;i++){
    box(wall,side*58,25,i*22,5,14,5);part('cone',gold,side*58,34,i*22,8,6,8)
   }
   box(wall,side*40,26,47,36,7,4);
   for(let j of [-1,1]){tube(trim,side*52,39,j*42,6,37,6);gem(gold,side*52,62,j*42,9,21,9)}
  }
  for(let i=0;i<(hq?3:2);i++){
   let w=100-i*25,y=22+i*34;
   box(dark[f],0,y+11,0,w*.79,24,w*.61);
   for(let side of [-1,1]){
    for(let j=-2;j<=2;j++){
     box(bronze,j*w*.18,y+11,side*w*.33,4,25,4);
     box(gold,side*w*.41,y+11,j*w*.14,3,25,3);
     if(j!==0)part('box','#ffbe58',(j-Math.sign(j)*.5)*w*.18,y+13,side*w*.31,w*.12,11,1,0,0,0,2)
    }
    for(let j of [-1,1]){
     let x=side*w*.54,z=j*w*.43;
     part('cone',gold,x,y+30,z,7,19,7,-side*.32);
     orb('#ff7937',x,y+16,z,6,8,6);tube(gold,x,y+10,z,1,6,1)
    }
   }
   box('#352722',0,y+21,0,w*1.1,4,w*.9);
   box(gold,0,y+23,0,w*1.12,2,w*.91);
   part('roof',roof,0,y+32,0,w*1.15,17,w*.96);
   for(let side of [-1,1]){
    for(let j=-10;j<=10;j++){
     let q=j/10,h=4*q**4,angle=Math.atan2(16,w*.375);
     let d=Math.hypot(16,w*.375);
     box(j%5===0?gold:trim,q*w*.331,y+32,side*w*.286,1.35,1.9,d,0,0,side*angle);
     box(roof,q*w*.055*10,y+24+h,side*w*.464,w*.057,4,w*.084,q*.28);
     box(gold,q*w*.055*10,y+23+h,side*w*.501,w*.057,1.55,2,q*.28);
     box(bronze,side*w*.55,y+24+h,q*w*.045*10,3,2,w*.048,0,0,-q*.28)
    }
    for(let j of [-1,1]){
     for(let n=0;n<6;n++)gem(n===5?gold:roof,side*w*(.36+n*.046),y+30+n*n*.36,j*w*(.30+n*.034),w*.12,7,w*.105,side*.55);
     tube(gold,side*w*.49,y+12,j*w*.41,1,19,1);
     beam('#ff9f3d',side*w*.49,y+10,j*w*.41,5,10,5)
    }
   }
   box(gold,0,y+41,0,w*.42,3,5);
  }
  let h=hq?135:101;
  tube(gold,0,h-6,0,3,22,3);beam(paint[f],0,h+6+sin(t*2)*3,0,12,25,12);
  hoop(gold,0,h+5,0,24+sin(t*2)*3);parent=base
 }
 function human(e,t,rider=false){
  const f=e.f,k=e.k,mage=k===2||k===7,guard=k===1,body=parent;
  let phase=t*12+e.id,walk=e.walking?sin(phase):0,atk=sin((e.swing||0)/.36*PI),cloak=cloth[f],armor=guard?f?'#474251':'#c79243':dark[f];
  let bounce=1+Math.abs(walk)*1.7+sin(t*3+e.id)*.45+(mage?2+sin(t*3)*1.4:0);
  for(let s of [-1,1]){
   parent=body;parent=frame(0,14+bounce,s*3,0,rider?s*.25:walk*s*.65,rider?s*-.6:0);
   tube(ink,0,-5,0,5,10,5);tube(bronze,0,-9,0,5.6,2,5.6);
   orb(ink,1,-12,0,8,5,5);
  }
  parent=body;parent=frame(atk*3,15+bounce,0,0,-atk*.29+(e.stun?.25:0));
  const chest=parent;
  part('flared',cloak,0,0,0,17,mage?20:9,18);
  orb(armor,0,7,0,14,17,guard?19:14);
  if(guard||rider){
   for(let i=0;i<3;i++){
    tube(i===2?bronze:dark[f],0,5+i*2.8,0,14.7,2.1,18);
    for(let s of [-1,1])gem(gold,5.4,5+i*2.8,s*6,2.4,2.2,2.1)
   }
   for(let j=-2;j<=2;j++){
    let a=j*.65;box(armor,7*cos(a),-.7,8*sin(a),2,7,4.4,-.22,-a);
    gem(gold,8*cos(a),-3,8.8*sin(a),2,2.7,2);
   }
  }
  tube(gold,0,3,0,14,2.2,15);gem(gold,7,8,0,3,9,7);
  if(k){
   for(let j=-1;j<=1;j++)part('flared',j===0?cloak:dark[f],-7-j*j,3,j*4,4,21,6,-.26-.28*Math.abs(walk)+.1*sin(t*4+j));
  }else{
   tube('#845830',-8,8,0,11,13,13);for(let i=0;i<3;i++)tube(gold,-8,i*5+3,0,12,1,14);
   if(e.carrying)beam('#50ffcd',-8,16,0,11,12,11)
  }
  for(let s of [-1,1]){
   parent=chest;parent=frame(0,11,s*8,0,.25-s*walk*.45+atk*(s>0?1.55:.52));
   orb(armor,0,0,0,guard?11:7,8,guard?11:7);tube(gold,0,-2,0,guard?11:7,1.6,guard?11:7);
   tube(cloak,1,-5,0,5,8,5,.28);orb('#e1ad7b',3,-9,0,4,4,4);
   if(s===-1&&guard&&!f){
    parent=chest;parent=frame(6,15,9,-.73,0);
    for(let j=0;j<10;j++)gem(gold,10,-7+7*sin(j*.628),-2+7*cos(j*.628),2,2,2);
    tube(dark[f],6,-7,-2,22,4,22,PI/2);tube(gold,8,-7,-2,20,2,20,PI/2);
    tube(cloak,9.3,-7,-2,17,1.6,17,PI/2);gem(gold,10,-7,-2,6,11,11);gem(dark[f],12,-7,-2,4,6,6);beam(paint[f],14,-7,-2,2,4,4)
   }else if(guard&&f){
    for(let j=-1;j<=1;j++)gem(ivory,9,-10,j*2,3,17,1.7,-1.26);
    gem('#ff5034',6,-8,0,5,6,7)
   }else if(s===1&&mage){
    tube(gold,5,-4,0,1.9,37,2,.11);beam(paint[f],3,16,0,8,13,8);
    part('ring',gold,3,16,0,14,14,14,0,t*2)
   }else if(s===1&&k){
    let l=rider?45:25; tube(bronze,7,-4,0,2.5,l,2.5,-.54);
    gem(ivory,8+l*.25,-4+l*.45,0,5,16,3,-.54);
    gem(cloak,6+l*.2,-6+l*.37,0,9,7,5)
   }
  }
  parent=chest;orb('#edba86',1,18,0,11,12,11);
  orb(hair[f],-1,21,0,13,11,13);
  for(let s of [-1,1])orb(ink,6,18,s*2.2,1.3,1.4,1.4);
  if(!k){part('cone',f?cloak:'#d4a55b',0,24,0,24,9,24);tube(bronze,0,20,0,24,1,24)}
  else {
   tube(gold,0,21,0,14,2.2,14);
   if(guard||rider){orb(armor,0,23,0,13,9,13);gem(cloak,-4,30,0,9,16,5,.87);
    for(let s of [-1,1]){gem(bronze,1,18,s*5.5,9,11,3);gem(gold,6,21,s*3,3,4,7,0,s*.4)}
    tube(ink,0,17.3,0,12.8,4.2,12.8);
    for(let s of [-1,1])beam(paint[f],6.3,18,s*2.2,1.8,1.1,3.3);
    gem(gold,6,24,0,3,9,5);gem(cloak,7,24,0,3,5,3);
    for(let j=0;j<4;j++)orb(cloak,-7-j*2,32-j*j*.43,0,7-j,4,4,.2*j)}
   else {orb(ink,-3,27,0,8,7,8);gem(gold,2,26,0,5,10,5);orb(hair[f],-7,15,0,8,23,10,-.23)}
   if(f||mage)for(let s of [-1,1])part('cone',gold,-1,26,s*7,4,13,4,.45,0,s*.51)
  }
  if(mage){
   for(let s of [-1,1])for(let j=0;j<8;j++){
    let q=j*.62+t*3;orb(s<0?ivory:cloth[f],-6-j*2.7,14+sin(q)*4-j*.9,s*(6+j*.8),5,2.5,2)
   }
  }
  if(k===7){
   part('ring',gold,-8,14,0,36,36,36,0,PI/2);
   for(let i=0;i<6;i++)beam(paint[f],-8,14+17*cos(t*2+i*PI/3),17*sin(t*2+i*PI/3),4,7,4)
  }
  parent=body
 }
 function beast(e,t){
  const f=e.f,ride=e.k===6,dragon=f&&!ride,body=parent,skin=ride?(f?'#473033':'#ac8157'):f?'#5f2923':'#e2e5d6',mane=f?'#f24b22':'#5cdcc1';
  const a=sin((e.swing||0)/.36*PI),stride=e.walking?sin(t*12+e.id):0;
  let h=(dragon?28+4*sin(t*3):22)+Math.abs(stride)*2;
  orb(skin,0,h,0,40,22,18);orb(cloth[f],1,h+5,0,22,17,21);
  for(let s of [-1,1])for(let j of [-1,1]){
   parent=body;parent=frame(s*12,h-2,j*6,0,s*j*stride*.66+(dragon?-.78:0));
   orb(skin,0,-4,0,9,14,8);tube(skin,-1,-12,0,4,13,4,-.16);
   tube(gold,-2,-15,0,5.5,3,5.5);orb(ink,-1,-19,0,7,6,5);
  }
  for(let i=0;i<(dragon?13:6);i++){
   parent=body;
   let b=h+sin(t*4-i*.47)*i*.9-i*.44,x=-14-i*4,z=sin(i*.64-t*3)*i;
   orb(dragon?skin:mane,x,b,z,14-i*.6,13-i*.72,13-i*.78);gem(i%2?gold:mane,x-3,b+6,z,6,12-i*.5,4,.55)
  }
  parent=body;parent=frame(13,h,0,0,-.5*a+.065*sin(t*5));
  orb(skin,4,8,0,17,26,14,-.36);orb(skin,13,17,0,21,14,14,-.25);
  orb(skin,21,14,0,12,10,10);orb(ink,25,14,0,5,6,8);
  for(let s of [-1,1]){
   beam(mane,16,19,s*6,5,3,3);
   part('cone',gold,5,27,s*4,5,ride?10:23,5,.72,0,.25*s);
   if(!ride)part('cone',gold,1,31,s*5,3,12,3,.15,0,s*.4);
   for(let i=0;i<5;i++)gem(i%2?mane:gold,-2+i*2,5+i*4,s*5,8,20,5,1.1);
  }
  parent=body;
  if(ride){parent=frame(-3,h+5,0).scale(new V(.76,.76,.76));human(e,t,true);parent=body}
 }
 function model(e,t,death=0){
  let x=e.x,z=e.y,f=e.f,h=groundAt(e);
  if(e.leap){
   let l=e.leap,p=clamp((t-l.start)/.28,0,1);
   x=l.x+(l.tx-l.x)*p;z=l.y+(l.ty-l.y)*p;h+=sin(p*PI)*39
  }
  parent.identity();shadow(x,groundAt(e)+.55,z,e.r*3.6,e.r*2.6);
  let theta=e.theta??e.dir;
  theta+=Math.atan2(sin(e.dir-theta),cos(e.dir-theta))*Math.min(1,(t-(e.drawTime??t))*16);
  e.theta=theta;e.drawTime=t;
  parent=frame(x,h,z,mobile(e)?-theta:0,death*1.62);
  let scale=(mobile(e)?e.k===3?1.16:1.18:1)*(1-death*.58);
  parent.scale(new V(scale,scale*(e.work?1-.85*e.work/8:1),scale));flash=e.hit>.075?.68:0;
  if(!mobile(e))palace(e,t);else if(e.k===6||e.k===3)beast(e,t);else human(e,t);
  flash=0;parent.identity();
  if(e.shield)for(let i=0;i<3;i++)hoop('#9affed',x,10+i*10+sin(t*4),z,40-i*2);
  if(e.stun&&!e.leap)for(let i=0;i<3;i++)beam(gold,x+10*cos(t*6+i*2.1),56,z+10*sin(t*6+i*2.1),5,7,5)
 }
 function effects(g,t){
  for(let a of g.fords){
   let col=a.owner<0?'#ffcf75':paint[g.sides[a.owner].f];
   for(let s of [-1,1])for(let j=0;j<8;j++)part('box',col,a.x+s*84+2+j*3,42+sin(t*5+j*.52)*1.8,a.y-33+sin(t*4+j*.64)*3,3.3,16-j*.6,1,0,0,0,2)
  }
  for(let z of g.fx){
   if(z.s===1&&!g.visible(0,z))continue;
   let p=1-z.life/z.d;
   if(z.type===4){model(z.body,t,p);continue}
   if(z.type===1&&!z.melee){
    for(let i=0;i<8;i++){
     let u=clamp(p-i*.028,0,1);
     beam(i?z.c:ivory,z.x+(z.tx-z.x)*u,z.h+(z.th-z.h)*u+27*sin(u*PI),z.y+(z.ty-z.y)*u,8-i,9-i,8-i)
    }
   }
   if(z.type===3&&z.k===7){
    for(let j=0;j<9;j++){
     let a=j*TAU/9+t*3,r=z.r*(1-p*.65);
     beam(z.f?'#c476ff':'#b3faff',z.x+r*cos(a),p*46,z.y+r*sin(a),7,27,7,a)
    }
   }
   if(z.type===5&&z.k===7){
    for(let j=0;j<12;j++){
     let a=j*PI/6+t,r=z.r*(z.f?1-p:.85);
     part('cone',z.f?'#c074ed':'#90ffed',z.x+r*cos(a),20*sin(PI*p),z.y+r*sin(a),14,86*sin(PI*p),14,.28,-a,0,2)
    }
   }
   if(z.type===5&&z.k===3){
    for(let i=0;i<4;i++)hoop(i%2?gold:z.c,z.x,8+i*p*18,z.y,2*z.r*(.15+p*.8))
   }
   if(z.type===3&&z.k===2)for(let i=0;i<5;i++)beam(i?z.c:ivory,z.x-68*(1-p)-i*3,208*(1-p)+i*9,z.y,19-i*3,39-i*5,20-i*3,.32);
   if(z.type===5||z.type===1&&p>.72){
    let skill=z.type===5,count=skill?36:9,q=skill?p:(p-.72)/.28;
    for(let i=0;i<count;i++){
     let u=i*2.4,r=(skill?z.r:25)*sqrt(q)*(.5+.5*sin(i*23));
     beam(i%3?z.c:ivory,(z.tx??z.x)+r*cos(u),10+sin(PI*q)*(skill?64:22)*(.7+.3*cos(i)),(z.ty??z.y)+r*sin(u),5-q*4,14-q*11,4,-u)
    }
   }
  }
  for(let z of g.rites)for(let i=0;i<55;i++){
   let u=(i*.819+t*.85)%1,a=i*2.4+t*.5,r=z.r*(.64+.34*sin(i));
   beam(z.kind==='fire'?'#ff962d':paint[z.f],z.x+r*cos(a),u*47,z.y+sin(a)*r,4,15*(1-u),4,.33)
  }
  for(let i=0;i<165;i++){
   let x=(i*147.4+t*8)%1440,y=(i*237.8+t*3)%810;
   part('gem',i%3?'#ffe5a0':'#ff853f',x,38+30*sin(t*.64+i),y,2.4,4.2,1.6,t+i,t,0,2)
  }
 }
 let width=0,height=0,low=software,slowFrames=0,lastTick=0;
 window.qualityMode=low?'流畅':'精细';
 window.switchQuality=()=>{
  low=!low;window.qualityMode=low?'流畅':'精细';width=0;
  renderer.shadowMap.enabled=!low;
  for(let mat of mats)mat.needsUpdate=true;
  ground.material.needsUpdate=true;
  slowFrames=-1
 };
 window.battle3D=function(g,v){
  let now=performance.now(),ms=now-lastTick;lastTick=now;
  if(!low&&slowFrames>=0&&ms<500){
   slowFrames=Math.max(0,slowFrames+(ms>65?1:-1));
   if(slowFrames>32){window.switchQuality();notify('已切换流畅画质，可在暂停菜单调整')}
  }
  const d=low?(software?.85:1):Math.min(devicePixelRatio,1.65);
  if(v.w!==width||v.h!==height){renderer.setPixelRatio(d);renderer.setSize(width=v.w,height=v.h,false)}
  let hw=v.w/v.sx/2,hh=v.h/v.sx/2,angle=Math.asin(v.sy/v.sx);
  Object.assign(camera,{left:-hw,right:hw,top:hh,bottom:-hh});
  camera.position.set(v.x,1750*sin(angle),v.y+1750*cos(angle));camera.lookAt(v.x,0,v.y);camera.updateProjectionMatrix();
  waterMat.uniforms.t.value=g.time;waterMat.uniforms.flood.value=g.flood?Math.min(1,16-g.until):Math.max(0,g.until-59);
  for(let mesh of Object.values(moving))mesh.count=0;
  for(let e of g.people){
   if(e.concealed||Math.abs(e.x-v.x)>hw+155||Math.abs(e.y-v.y)>v.h/v.sy/2+325)continue;
   model(e,g.time)
  }
  effects(g,g.time);
  for(let mesh of Object.values(moving)){if(mesh.count){
   mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);mesh.instanceMatrix.needsUpdate=true;
   mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,mesh.count*3);mesh.instanceColor.needsUpdate=true
  }}
  renderer.render(scene,camera)
 };
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();window.battle3D=null;surface.hidden=true});
 if(playing)viewport()
}
