'use strict';
// The simulation owns transforms. The GPU receives an affine bone palette and a
// single batch per (faction, unit, LOD), including a matching shadow pass.
function forgeMaterial(T) {
 return new T.MeshStandardMaterial({vertexColors:true, roughness:.55, metalness:.08, side:T.DoubleSide});
}

function rigShader(material, palette, size, depth) {
 material.customProgramCacheKey=()=>depth?'tq-depth-40':'tq-silk-40';
 material.onBeforeCompile = shader=>{
  Object.assign(shader.uniforms,{jointAtlas:palette,atlasStep:size});
  const header=`
    uniform highp sampler2D jointAtlas;
    uniform vec2 atlasStep;
    attribute vec4 surface;
    attribute vec4 company;
    varying vec4 finish;
    varying vec3 rest;
    varying vec2 lighting;
    vec4 rowX, rowY, rowZ;
    void skeleton(){
      float index=company.x+surface.x;
      vec2 coord=(vec2(mod(index,256.)*3.,floor(index/256.))+.5)*atlasStep;
      rowX=texture2D(jointAtlas,coord);
      rowY=texture2D(jointAtlas,coord+vec2(atlasStep.x,0.));
      rowZ=texture2D(jointAtlas,coord+vec2(atlasStep.x*2.,0.));
      finish=vec4(surface.yzw,company.z);
      lighting=vec2(company.w,company.y);
      rest=position;
    }
    vec3 sculpt(vec3 p,float weight){
      vec4 v=vec4(p,weight);
      return vec3(dot(rowX,v),dot(rowZ,v),dot(rowY,v));
    }
  `;
  shader.vertexShader=header+shader.vertexShader
    .replace('void main() {','void main() {\n skeleton();')
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=sculpt(normal,0.);')
    .replace('#include <begin_vertex>','vec3 transformed=sculpt(position,1.); transformed.y=min(company.y,transformed.y);');
  if(depth)return;
  shader.uniforms.dieMap=Patina.relief;
  shader.fragmentShader='uniform sampler2D dieMap; varying vec4 finish; varying vec3 rest; varying vec2 lighting;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(finish.x+.23*patina+.13*tool*sharp,.18,.94);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=finish.y*(1.-patina);')
   .replace('#include <color_fragment>',`
     #include <color_fragment>
     // Dye grain follows the rest mesh. Filter the weave at distance.
     float sharp=1.-smoothstep(.38,2.,length(fwidth(rest)));
     vec2 runeUV=(rest.yz+vec2(.34,.17)*rest.x)*.113;
     vec3 curl=texture2D(dieMap,runeUV).xyz*2.-1.;
     float inlay=sharp*smoothstep(.23,.74,finish.y);
     float thread=sin(rest.z*7.+rest.y*2.)*sin((rest.x-rest.y)*4.6);
     vec2 q=rest.xy+vec2(rest.z*.34,rest.z);
     vec2 lattice=abs(fract(vec2(q.x-q.y,q.x+q.y)*.17)-.5);
     float embossed=1.-smoothstep(.027,.09,abs(max(lattice.x,lattice.y)-.32));
     float wash=sin(rest.z*.39+1.6*sin(rest.x*.21+rest.y*.34));
     // Chased bronze, verdigris in recesses and a silk warp on the
     // rest surface. Derivative attenuation prevents shimmer as units recede.
     float tool=sin(13.*q.x+sin(5.*q.y)+wash)*sin(q.y*9.7+q.x);
     float worn=smoothstep(.35,.97,wash*.48+thread*.19+.37);
     float patina=worn*finish.y*sharp*.63;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.112,.087),patina);
     diffuseColor.rgb*=.93+.12*wash+sharp*(.135*thread+.096*tool);
     diffuseColor.rgb+=finish.y*sharp*vec3(.137,.089,.029)*embossed*(1.-worn);
     diffuseColor.rgb+=vec3(.023,.015,.009)*embossed*sharp*(1.-finish.y);
   `)
   .replace('#include <normal_fragment_maps>', `
     normal=normalize(normal+vec3(curl.xy*.46*inlay,0.));
     diffuseColor.rgb+=inlay*vec3(.14,.08,.025)*(1.-curl.z);
   `)
   .replace('#include <opaque_fragment>',`
     float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
     vec3 signal=finish.w<0.?vec3(1.,.17,.06):vec3(.17,1.,.73);
     // Soft sky and earth reflections in the polished inlays.
     vec3 ref=reflect(-normalize(vViewPosition),normal);
     float sky=smoothstep(-.33,.35,ref.y);
     float glint=pow(max(0.,dot(ref,normalize(vec3(-.42,.65,.43)))),12.);
     vec3 ambient=mix(vec3(.16,.1,.066),vec3(.57,.63,.7),sky)+vec3(.95,.83,.6)*glint;
     outgoingLight+=diffuseColor.rgb*(finish.z*.42+finish.y*.53*ambient);
     outgoingLight+=.027*finish.y*.53*ambient;
     outgoingLight+=vec3(.56,.74,.9)*rim*(.07+.15*finish.y);
     outgoingLight+=signal*(.025+rim*.33)*abs(finish.w)+lighting.x*vec3(.42,.25,.12);
     #include <opaque_fragment>
   `);
 };
}

// Bake small crevices and overhangs in the rest pose once per mesh.
// The sampling grid uses material-independent occupancy so seams stay clean.
const reliefCache=new WeakMap();
function recess(m){
 if(reliefCache.has(m))return reliefCache.get(m);
 const {verts,rig,normals}=m,mask=new Float32Array(rig.length).fill(1);
 if(m.lod>2||!normals)return mask;
 const bind=Pavilion.animate(m,0,0,0,0,0,0);
 const grid=new Uint8Array(64*64*64),bindXYZ=new Float32Array(verts.length);
 const cell=(x,y,z)=>(x&63)|((y&63)<<6)|((z&63)<<12);
 for(let j=0,i=0;j<rig.length;j++,i+=3){
  let r=bind[rig[j]];
  for(let d=0;d<3;d++){
   const k=d*4;
   bindXYZ[i+d]=(verts[i]*r[k]+verts[i+1]*r[k+1]+verts[i+2]*r[k+2]+r[k+3])*.48+96;
  }
  grid[cell(bindXYZ[i],bindXYZ[i+1],bindXYZ[i+2])]=1;
 }
 for(let j=0,i=0;j<rig.length;j++,i+=3){
  const r=bind[rig[j]];
  const x=normals[i],y=normals[i+1],z=normals[i+2];
  const a=x*r[0]+y*r[1]+z*r[2],b=x*r[4]+y*r[5]+z*r[6],h=x*r[8]+y*r[9]+z*r[10];
  const X=bindXYZ[i]+1.6*a,Y=bindXYZ[i+1]+1.6*b,Z=bindXYZ[i+2]+1.6*h;
  let count=grid[cell(X,Y,Z)]*2+grid[cell(X,Y,Z+1)]+grid[cell(X,Y,Z+2)];
  count+=grid[cell(X+1,Y,Z)]+grid[cell(X-1,Y,Z)]+grid[cell(X,Y+1,Z)]+grid[cell(X,Y-1,Z)];
  mask[j]=Math.max(.43,1.-.064*count-.15*Math.max(0,-h));
 }
 reliefCache.set(m,mask);return mask
}

// Index by both authored vertex and material, preserving sharp edge seams.
function legionGeometry(T,m,f){
 const palette=Pavilion.paints[f].map(rgb=>new T.Color(...rgb.map(n=>n/255)).convertSRGBToLinear());
 const xyz=[],normals=[],pigment=[],surface=[],indices=[],lookup=new Map();
 const {faces,verts,rig}=m,occlusion=recess(m);
 for(let i=0;i<faces.length;i+=4){
  const ink=faces[i+3],color=palette[ink];
  const metal=ink===3||ink===14||ink===15||ink===16||ink===17||ink===22;
  const glow=ink===7||ink===21||ink===23;
  const rough=metal?(ink===15?.21:.34):glow||ink===19?.27:ink===8?.52:.72;
  // Swap B and C once when converting authoring Z-up to the Y-up world.
  for(let j=0;j<3;j++){
   const a=faces[i+(j===0?0:3-j)],key=a*64+ink;
   let v=lookup.get(key);
   if(v===undefined){
    v=xyz.length/3;lookup.set(key,v);
    xyz.push(verts[a],verts[a+1],verts[a+2]);
    if(m.normals)normals.push(m.normals[a],m.normals[a+1],m.normals[a+2]);
    const ao=glow?1:occlusion[a/3];pigment.push(color.r*ao,color.g*ao,color.b*ao);
    surface.push(rig[a/3],rough,metal?.78:.03,glow?1:0);
   }
   indices.push(v);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
 g.setAttribute('surface',new T.Float32BufferAttribute(surface,4));
 g.setIndex(indices);
 if(normals.length)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 else g.computeVertexNormals();
 return g;
}

// Interpolate only the presentation. Orders, visibility, combat, selection
// tests and replays keep using authoritative coordinates.
const smoothTracks=new WeakMap();
function smoothPosition(u){return smoothTracks.get(u)?.shown||u}
function followPose(u,now){
 let v=smoothTracks.get(u);
 if(!v||game.frame<v.frame||game.frame-v.frame>6||Math.hypot(v.x-u.x,v.y-u.y)>56||dialog){
  v={x:u.x,y:u.y,yaw:u.dir||0,frame:game.frame,shown:{x:u.x,y:u.y,dir:u.dir||0},at:now,ms:0};
  smoothTracks.set(u,v);
 }else if(game.frame!==v.frame){
  v.x0=v.shown.x;v.y0=v.shown.y;v.yaw0=v.shown.dir;
  v.x=u.x;v.y=u.y;v.yaw=u.dir||0;
  v.ms=Math.min(850,(game.frame-v.frame)*DT*PACE*1000/rate+(game.netGap||0));
  v.at=now;v.frame=game.frame;
 }
 if(v.ms>0){
  let t=Math.min(1,(now-v.at)/v.ms);
  v.shown.x=v.x0+(v.x-v.x0)*t;v.shown.y=v.y0+(v.y-v.y0)*t;
  let angle=v.yaw-v.yaw0;
  v.shown.dir=v.yaw0+Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,t*1.5)
 }
 return v.shown
}

// At strategic scale a single reflected lobe per vertex replaces the microdetail
// shader. Warm key, cold fill, silhouette tint and hit flashes remain visible.
function distantRig(T,palette,step){
 return new T.ShaderMaterial({
  uniforms:{jointAtlas:palette,atlasStep:step},vertexColors:true,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 surface,company;
   uniform highp sampler2D jointAtlas;
   uniform vec2 atlasStep;
   varying vec3 pigment;
   void main(){
    float idx=company.x+surface.x;
    vec2 uv=(vec2(mod(idx,256.)*3.,floor(idx/256.))+.5)*atlasStep;
    vec4 a=texture2D(jointAtlas,uv),b=texture2D(jointAtlas,uv+vec2(atlasStep.x,0.)),c=texture2D(jointAtlas,uv+vec2(2.*atlasStep.x,0.));
    vec4 v=vec4(position,1.);
    vec3 p=vec3(dot(a,v),min(company.y,dot(c,v)),dot(b,v));
    vec3 n=normalize(mat3(instanceMatrix)*vec3(dot(a.xyz,normal),dot(c.xyz,normal),dot(b.xyz,normal)));
    vec3 l=vec3(-.55,.77,-.32);
    float key=max(.0,dot(l,n));
    vec3 h=normalize(l+vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
    float gleam=pow(max(.0,dot(n,h)),13.);
    vec3 signal=company.z<0.?vec3(.89,.074,.028):vec3(.12,.95,.67);
    pigment=color*(vec3(.51,.56,.61)+key*vec3(.91,.8,.69)+surface.w*.46)
           +vec3(1.,.87,.61)*gleam*(.1+.54*surface.z)
           +signal*abs(company.z)*.093+company.w*vec3(.39,.23,.1);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 pigment;
   void main(){
    gl_FragColor=vec4(pigment,1.);
    #include <colorspace_fragment>
   }`
 })
}
function createLegion(T,scene,material){
 const palette={value:null},step={value:new T.Vector2()}, transform=new T.Matrix4();
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 rigShader(material,palette,step,false);rigShader(depth,palette,step,true);
 const distant=distantRig(T,palette,step);
 const batches=new Map(),counts=[0,0,0,0,0];
 let rows=0,occupied=0,atlas,frame=0,stat={},now=0,sim=-1,tickAt=0;
 function reserve(bones){
  if(bones<=rows*256)return;
  rows=Math.max(2,rows*2,Math.ceil(bones/256));
  let next=new Float32Array(768*rows*4);
  if(atlas){next.set(atlas);palette.value.dispose()}
  atlas=next;
  palette.value=new T.DataTexture(atlas,768,rows,T.RGBAFormat,T.FloatType);
  step.value.set(1/768,1/rows);
 }
 reserve(1);
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
 const ctx=shadeCanvas.getContext('2d'),shade=ctx.createRadialGradient(32,32,2,32,32,32);
 shade.addColorStop(0,'rgba(12,9,7,.72)');shade.addColorStop(.52,'rgba(13,11,6,.33)');shade.addColorStop(1,'rgba(10,8,5,0)');
 ctx.fillStyle=shade;ctx.fillRect(0,0,64,64);
 const contacts=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}),1280);
 const cargo=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),1280);
 for(const object of [contacts,cargo]){object.frustumCulled=false;object.count=0;scene.add(object)}
 function batchFor(f,k,lod){
  let key=f*1000+k*5+lod,group=batches.get(key);
  if(!group){
   let model=Pavilion.make(f,k,lod),geometry=legionGeometry(T,model,f);
   group={geometry,model,last:frame,capacity:0,obj:null};batches.set(key,group);
  }
  group.last=frame;
  let n=group.obj?.count||0;
  if(n===group.capacity){
   const old=group.obj;
   group.capacity=Math.max(8,n*2);
   const obj=new T.InstancedMesh(group.geometry,lod>=3?distant:material,group.capacity);
   const attr=new T.InstancedBufferAttribute(new Float32Array(group.capacity*4),4).setUsage(T.DynamicDrawUsage);
   if(old){
    obj.instanceMatrix.array.set(old.instanceMatrix.array);
    attr.array.set(group.geometry.attributes.company.array);
    scene.remove(old);old.dispose()
   }
   group.geometry.setAttribute('company',attr);
   obj.count=n;obj.castShadow=lod<3;obj.receiveShadow=true;obj.frustumCulled=false;
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   obj.customDepthMaterial=depth;group.obj=obj;scene.add(obj);
  }
  return group;
 }
 // Share interpolated, local-space motion across a formation. Instance yaw
 // stays independent. Attacks, falls, close-ups and casting use the full rig.
 const clips=new Map(),slots=new Map();
 function motion(m,phase,walking,step){
  const offset=phase*48/(2*Math.PI*Math.round(step*48/(2*Math.PI))),frame=Math.floor(offset),blend=offset-frame;
  function bake(n){
   n%=48;
   const key=m.key+'/'+m.lod+'/'+walking+'/'+step+'/'+n;
   let out=clips.get(key);
   if(!out){
    const duration=step*48,cycle=2*Math.PI*Math.round(duration/(2*Math.PI));
    const pose=Pavilion.animate(m,n/48*cycle,0,walking,0,0,0);
    if(n>=44){
     const end=Pavilion.animate(m,(n-48)/48*cycle,0,walking,0,0,0);
     const mix=(n-43)/5;
     for(let i=0;i<pose.length;i++)for(let j=0;j<12;j++)pose[i][j]+=(end[i][j]-pose[i][j])*mix
    }
    out=new Float32Array(pose.length*12);
    for(let i=0;i<pose.length;i++)out.set(pose[i],12*i);
    if(clips.size>=2048)clips.delete(clips.keys().next().value);
    clips.set(key,out)
   }
   return out
  }
  const a=bake(frame),b=bake(frame+1),start=occupied*12;
  for(let j=0;j<a.length;j++)atlas[start+j]=a[j]+(b[j]-a[j])*blend;
 }
 let density=0,lastBattle;
 const focusSet=new Set();
 function begin(){
  if(game===lastBattle&&stat.levels)density=stat.levels.reduce((a,b)=>a+b,0);
  else{
   // Preflight crowded opening frames before compiling unnecessary near meshes.
   lastBattle=game;density=0;
   if(game.people.length>120)for(const a of game.people){
    if(a.carrier||!wide&&!game.sees(me,a))continue;
    const p=project(a,lift(a)),m=a.w*view.sx*1.8+36;
    if(p.x>=-m&&p.x<=view.w+m&&p.y>=-m&&p.y<=view.h+m&&++density>340)break
   }
  }
  focusSet.clear();for(let a of chosen)focusSet.add(a);

  slots.clear();
  counts.fill(0);occupied=0;frame++;now=performance.now();
  if(sim!==game.frame){tickAt=now;sim=game.frame}
  for(let {obj} of batches.values())obj.count=0;
  contacts.count=cargo.count=0;
 }
 const amber=new T.Color(0xffab29),jade=new T.Color(0x6affdc);
 function add(a,fall=0){
  let p=project(a,lift(a)),pixels=a.w*view.sx;
  const margin=pixels*1.8+36;
  if(p.x < -margin||p.x>view.w+margin||p.y< -margin||p.y>view.h+margin)return;
  const picked=focusSet.has(a),inspect=picked&&focusSet.size<=32;
  let lod=pixels>=(a.structure?178:116)?0:pixels>=(a.structure?96:64)?1:pixels>=29?2:pixels>=14?3:4;
  // Allocate detail by projected size, preserving selected units. No order-dependent pop on camera pans.
  if(!a.structure){
   if(!inspect&&density>148&&pixels<50)lod=Math.max(3,lod);
   if(!inspect&&density>120&&pixels<102)lod=Math.max(2,lod);
   if(!inspect&&density>340&&pixels<36)lod=4;
   if(inspect&&pixels>=25)lod=Math.min(2,lod);
  }
  if(low)lod=Math.min(4,lod+1);
  counts[lod]++;
  const {model:m,obj:o}=batchFor(a.f,a.k,lod);
  let t=Motion.time,wind=a.wind?.end>game.frame;
  const pos=a.structure||fall?a:followPose(a,now);
  const strike=a.swing>0?Motion.age(game.frame-Math.round(((a.lastD!=null&&game.frame-a.lastD<5?.24:.21)-a.swing)/DT)):1;
  let sw=wind?.67+.12*Math.sin(t*9):strike<.24?Math.sin(Math.PI*strike/.24):!a.k&&a.wait>0?.36+.3*Math.sin(t*10):0;
  const walk=+!!a.walking,phase=t*(walk?10:ground(a)?2.2:7);
  const charge=wind?1:Math.max(0,1-Motion.age(a.lastD??-90)/.5);
  const share=lod>=2&&!a.structure&&!charge&&!sw&&!fall&&!inspect;
  const lane=(a.id||1)%(lod>=3?4:9);
  const key=((m.key*5+lod)*2+walk)*16+lane;
  let slot=share?slots.get(key):undefined;
  if(slot===undefined){
   reserve(occupied+m.bones.length);
   slot=occupied;
   if(share){
    motion(m,phase+lane,walk,lod>=3?.44:.27);slots.set(key,slot);
   }else{
    let stance=null;
    if(lod<=1&&!a.structure){
     const dir=pos.dir||0;
     stance={impact:Motion.impact(a)};
     if(m.style==='human'){
      const h=heightAt(pos.x,pos.y),scale=a.w/60;
      for(const side of [-1,1]){
       const off=side*3.16*scale;
       stance[side]=clamp((heightAt(pos.x-Math.sin(dir)*off,pos.y+Math.cos(dir)*off)-h)/scale,-1.1,3.1)
      }
     }
    }
    const pose=Pavilion.animate(m,phase+(a.id||1),pos.dir||0,walk,sw,fall,0,null,charge,stance);
    for(let j=0;j<pose.length;j++)atlas.set(pose[j],(slot+j)*12)
   }
   occupied+=m.bones.length
  }
  const i=o.count++;
  const cap=a.work?6+73*(1-a.work/kinds[a.f][a.k][6]):999;
  const lit=a.s!==me?-.47:picked?.67:0;
  o.geometry.attributes.company.setXYZW(i,slot,cap,lit,Motion.impact(a));

  const scale=a.w/(a.structure?65:60),z=heightAt(pos.x,pos.y);
  if(share){
   const yaw=pos.dir||0,x=scale*Math.cos(yaw),y=scale*Math.sin(yaw);
   transform.set(x,0,-y,0, 0,scale,0,0, y,0,x,0, 0,0,0,1)
  }else transform.makeScale(scale,scale,scale);
  transform.setPosition(pos.x,z+lift(a)*(1-fall)+1,pos.y);
  o.setMatrixAt(i,transform);
  if(contacts.count<1280){
   let r=a.w*(a.structure?1.46:.95);
   contacts.setMatrixAt(contacts.count++,transform.makeScale(r,1,r*.78).setPosition(pos.x,z+1.7,pos.y));
  }
  if(!a.k&&a.carrying&&cargo.count<1280){
   cargo.setColorAt(cargo.count,a.ore?amber:jade);
   cargo.setMatrixAt(cargo.count++,transform.makeScale(4,5,4).setPosition(pos.x-scale*10*Math.cos(pos.dir),z+41*scale,pos.y-scale*10*Math.sin(pos.dir)));
  }
 }
 function finish(){
  let calls=0,triangles=0;
  for(let [id,{obj,geometry,last}] of batches){
   obj.visible=!!obj.count;
   if(!obj.visible){
    if(frame-last>250){scene.remove(obj);obj.dispose();geometry.dispose();batches.delete(id)}
    continue
   }
   calls++;triangles+=obj.count*geometry.index.count/3;
   // The WebGL fallback can resume after any WebGPU frame. Keep just
   // the occupied prefix dirty rather than streaming the whole capacity.
   for(const attr of [obj.instanceMatrix,geometry.attributes.company]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,obj.count*attr.itemSize);attr.needsUpdate=true
   }
  }
  if(occupied)palette.value.needsUpdate=true;
  for(let o of [contacts,cargo]){o.visible=!!o.count;if(o.count)o.instanceMatrix.needsUpdate=true}
  if(cargo.count)cargo.instanceColor.needsUpdate=true;
  stat={calls,triangles,shared:slots.size,bones:occupied,levels:[...counts],uploadBytes:atlas.byteLength,activeBytes:occupied*48};
 }
 return {resources:()=>({batches,atlas,occupied}),begin,add,finish,get stat(){return stat},dispose(){palette.value.dispose();distant.dispose();depth.dispose()}};
}

// The codex shares the battle meshes and shaders. A small studio viewport
// provides a closer look at surface finishes and joint animation.
let studio;
function archiveModel(ctx,actor,state){
 if(studio===false)return false;
 if(!studio){
  try{studio=buildStudio(THREE)}catch(e){console.warn('图录使用兼容绘制',e);studio=false;return false}
 }
 studio.show(ctx,actor,state);
 return true;
}
function buildStudio(T){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 if(!renderer.capabilities.floatVertexTextures){renderer.dispose();throw Error('缺少骨骼纹理支持')}
 renderer.setSize(560,530,false);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-65,65,61.5,-61.5,1,600);
 const bronze=new T.MeshStandardMaterial({color:0x46392e,metalness:.48,roughness:.37});
 const jade=new T.MeshStandardMaterial({color:0x163538,metalness:.28,roughness:.33});
 const brass=new T.MeshStandardMaterial({color:0xd8ae67,metalness:.5,roughness:.26,emissive:0x3b2103});
 const table=new T.Group();
 function piece(geo,mat,y){
  let obj=new T.Mesh(geo,mat);obj.position.y=y;obj.receiveShadow=true;table.add(obj);return obj
 }
 piece(new T.CylinderGeometry(43,44,4,80),bronze,-4);
 piece(new T.CylinderGeometry(42,43,2,80),jade,-1);
 for(let r of [33,40,42])piece(new T.TorusGeometry(r,r===42?.44:.17,6,96),brass,.05).rotation.x=Math.PI/2;
 for(let i=0;i<32;i++){
  let a=i*Math.PI/16,gem=piece(new T.OctahedronGeometry(i%4===0?1.7:.65),brass,.02);
  gem.position.set(Math.cos(a)*36.8,0,Math.sin(a)*36.8);
  gem.scale.y=.26;
 }
 scene.add(table);
 let keyLight=new T.DirectionalLight(0xffe0b0,2.7);
 keyLight.castShadow=true;keyLight.shadow.mapSize.set(1024,1024);
 Object.assign(keyLight.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:10,far:340});
 keyLight.shadow.normalBias=.4;keyLight.shadow.bias=-.0003;
 keyLight.position.set(-90,156,88);
 let edge=new T.DirectionalLight(0xace9ff,3.5);edge.position.set(100,105,-110);
 scene.add(keyLight,edge,new T.HemisphereLight(0xfff7e2,0x93887d,1.24));
 Patina.studio(T,renderer,scene);
 const mat=forgeMaterial(T),palette={value:new T.DataTexture(new Float32Array(768*4),768,1,T.RGBAFormat,T.FloatType)};
 rigShader(mat,palette,{value:new T.Vector2(1/768,1)},false);
 const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
 rigShader(shadow,palette,{value:new T.Vector2(1/768,1)},true);
 let mesh,rig,k=-1;
 function show(ctx,a,u){
  const token=a.f*100+a.k;
  if(k!==token){
   if(mesh){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose()}
   k=token;rig=Pavilion.make(a.f,a.k,0);
   const geo=legionGeometry(T,rig,a.f);
   geo.setAttribute('company',new T.InstancedBufferAttribute(new Float32Array([0,999,0,0]),4));
   mesh=new T.InstancedMesh(geo,mat,1);
   mesh.frustumCulled=false;mesh.customDepthMaterial=shadow;mesh.castShadow=mesh.receiveShadow=true;
   scene.add(mesh);
   // Fit the bind pose vertically and account for outstretched wings.
   const pose=Pavilion.animate(rig,1,0,0,0,0,0);
   let height=4,radius=4;
   for(let i=0;i<rig.verts.length;i+=3){
    const m=pose[rig.rig[i/3]],x=rig.verts[i],y=rig.verts[i+1],z=rig.verts[i+2];
    height=Math.max(height,m[8]*x+m[9]*y+m[10]*z+m[11]);
    radius=Math.max(radius,Math.hypot(m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7]))
   }
   let scale=Math.min(96/height,(token===106?60:55)/radius,1.68);
   mesh.setMatrixAt(0,new T.Matrix4().makeScale(scale,scale,scale).setPosition(0,ground(a)?.18:8,0));mesh.instanceMatrix.needsUpdate=true;
   let center=height*scale*.46+(ground(a)?0:6);
   cam.position.set(0,center+56,205);cam.lookAt(0,center,0);
   edge.color.set([0x88f7fd,0xff9678,0xffcf84][a.f]);
  }
  cam.zoom=u.zoom||1;cam.updateProjectionMatrix();
  const act=u.pose===2?Math.pow(Math.max(0,Math.sin(u.time*3.3)),2):0;
  const bones=Pavilion.animate(rig,u.time*(a.walking?8:ground(a)?2:5),a.dir,+a.walking,act*.6,0,0,null,act);
  bones.forEach((p,i)=>palette.value.image.data.set(p,i*12));
  palette.value.needsUpdate=true;
  table.rotation.y=-a.dir;
  renderer.render(scene,cam);
  ctx.drawImage(renderer.domElement,0,0);
 }
 return {show};
}
