'use strict';
// Every vertex, texture and planting decision comes from the map seed.
// Coordinates are in simulation units. No additional fetches or image decoders.
const Terrain=(()=>{
 const S=12,NX=360,NY=225,stride=NX+1;
 const {floor,abs,sqrt,sin,cos,max,min,PI}=Math;
 const sat=x=>min(1,max(0,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const fields=new Map;
 let active=-1,levels,wind={value:0},scaleUniform={value:1},grain;
 function generator(seed){return ()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296}
 // Periodic smooth value noise: one 512² page also supplies the edge perturbation and fine relief.
 function page(){
  if(grain)return grain;
  const rnd=generator(866),f=new Float32Array(512*512),noise=new Float32Array(f.length);
  for(let i=0;i<f.length;i++)noise[i]=rnd()-.5;
  for(let step=64;step>=1;step>>=1){
   const amp=Math.pow(step,.355);
   for(let y=0;y<512;y++){
    let y0=(y-y%step)*512,y1=(y0+step*512)&(f.length-1),t=smooth(y%step/step);
    for(let x=0;x<512;x++){
     let x0=x-x%step,x1=(x0+step)&511,s=smooth(x%step/step);
     f[y*512+x]+=amp*((1-t)*(noise[y0+x0]*(1-s)+noise[y0+x1]*s)+t*(noise[y1+x0]*(1-s)+noise[y1+x1]*s));
    }
   }
  }
  let data=new Uint8ClampedArray(f.length*4);
  for(let i=0;i<f.length;i++){
   let x=(i&511),y=i-x;
   data[i*4]=128+f[i]*25;
   data[i*4+1]=128+(f[y+((x+1)&511)]-f[y+((x-1)&511)])*90;
   data[i*4+2]=128+(f[(i+512)&262143]-f[(i-512)&262143])*90;
   data[i*4+3]=128+noise[i]*254
  }
  return grain={data,f}
 }
 function relief(g){
  active=g.map;if(fields.has(active)){levels=fields.get(active);return}
  levels=new Float32Array(stride*(NY+1));fields.set(active,levels);
  const f=page().f;
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
   let x=i*S,y=j*S,u=f[(j*512+i)],v=f[((j*3&511)*512+(i*3&511))];
   let z=14+8*sin(x*.007+sin(y*.011)) + 7*cos(y*.009-x*.003)+u*2+v*.6;
   let h=0,cut=0;
   for(let b of g.heights){
    let d=Math.hypot(x-b.x,y-b.y)/b.r;
    if(d<1.65)h=max(h, (54+b.r*.12)*smooth((1.49-d+u*.021)/1.03))
   }
   for(let b of g.ridges){
    let d=((x-b.x)**2+(y-b.y)**2)/(b.r*b.r);
    if(b.chasm){
     cut=max(cut,smooth((1.23-d)/1.18)*min(99,b.r*.49));continue
    }
    if(d<2.56)h=max(h,b.r*smooth((2.47-d+u*.05)*.44)*(.69+.04*v))
   }
   z+=h-cut;
   for(let b of g.camps){
    let r=(x-b.x)**2+(y-b.y)**2;
    if(r<48000)z+=(18-z)*smooth((48000-r)/35500)
   }
   if(!active){
    let d=abs(x-bank(y));
    if(d<210){
     let t=1-smooth((d-107)/102);
     z=z*(1-t)+t*(-24+32*smooth((d-35+v*1.1)/85));
     for(let b of g.fords)if(abs(y-b.y)<=(b.idx===1?200:176)){
      const dy=abs(y-b.y)-(b.idx===1?101:77);
      z+=(6-z)*(1-smooth((d-130)/75))*(1-smooth(dy/99));break
     }
    }
   }
   levels[j*stride+i]=z
  }
  // Keep the ground invertible at both camera tilts: the largest gradient
  // on either triangle is bounded by sqrt(2)*.445 < tan(.59). Steep,
  // impassable cliff faces and escarpments are supplied by separate meshes.
  const limit=S*.445;
  for(let n=0;n<2;n++){
   const sign=n?-1:1;
   for(let k=0;k<levels.length;k++){
    let i=n?levels.length-1-k:k;
    if(i%stride!==(n?NX:0))levels[i]=min(levels[i],levels[i-sign]+limit);
    if(i-sign*stride>=0&&i-sign*stride<levels.length)
     levels[i]=min(levels[i],levels[i-sign*stride]+limit)
   }
  }
 }
 // Interpolate on the same triangle diagonal used by THREE.PlaneGeometry.
 function height(g,x,y){
  if(g.map!==active)relief(g);
  x=max(0,min(NX,x/S));y=max(0,min(NY,y/S));
  const a=min(NX-1,x|0),b=min(NY-1,y|0),i=b*stride+a,u=x-a,v=y-b;
  return u+v<1?levels[i]*(1-u-v)+levels[i+1]*u+levels[i+stride]*v:
   levels[i+stride+1]*(u+v-1)+levels[i+1]*(1-v)+levels[i+stride]*(1-u)
 }
 function canvas(w,h){const p=document.createElement('canvas');p.width=w;p.height=h;return p}
 function build({T,scene,game:g,map,mesh,small,rocks,ore}){
  // Biome materials share a geometry pipeline. The first two tints are the
  // cliff foot and the weathered cap, followed by exposed soil and foliage.
  const biome=[
   ['#25535a','#79978a','#a39378',['#1d484e','#416765','#36746a','#5b8876','#99a782'],[0x132f38,0x175953,0x3a8175,0x53b8a0,0xb8dcc8],0x426572,0xf0f9fa,0x92b6b6,0x74eacc],
   ['#48282a','#96513b','#976849',['#432e33','#71524b','#6f4132','#422f34','#ad6542'],[0x332327,0x592d26,0x98331c,0xca5320,0xf1ad4e],0x7d3931,0xffcb98,0xa17b88,0xff6720],
   ['#30324e','#79617b','#897079',['#3d405e','#445872','#395358','#71526a','#708171'],[0x47233e,0x9c3756,0xd96c92,0xffb1bf,0xffe8da],0x534464,0xffe5ed,0x9093bb,0xffa6cf],
   ['#7d5432','#cea877','#d4ae77',['#b88251','#c09463','#b18452','#ddbb87','#bb8d53'],[0x514635,0x776034,0x9c6b1c,0xcc881d,0xe2bb63],0xd5a577,0xffe2a4,0xb49782,0xffde81],
   ['#272941','#575d89','#726c78',['#273448','#485776','#3d5462','#484367','#728294'],[0x142144,0x193459,0x305e85,0x598da8,0x9cd6f1],0x445788,0xbadfff,0x9497ca,0x77c7ff]
  ][map-3];
  const climate=[0,1,2,0,2,0,2,1][map];
  const snow=climate===1,autumn=climate===2,rnd=generator(94563+map),heightAt=(x,y)=>height(g,x,y);
  relief(g);
  scene.background=new T.Color(biome?.[5]??[0x385452,0x91a9be,0xa3734d][climate]);
  scene.add(new T.HemisphereLight(snow?0xe5f4ff:0xfffbf1,biome?.[7]??[0x8790ad,0x98b5dc,0xa697a1][climate],1.47));
  scene.fog=new T.Fog(biome?.[5]??[0x839e91,0xa9bdcf,0xd9ae79][climate],5280,7970);
  const sun=new T.DirectionalLight(biome?.[6]??[0xffedcf,0xfff2ed,0xffdeb2][climate],2.32);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00024;sun.shadow.normalBias=.9;scene.add(sun,sun.target);
  const tex=canvas(2592,1620),ctx=tex.getContext('2d',{willReadFrequently:true}),k=.6;
  ctx.scale(k,k);
  // The red channel of this relief texture is a seeded fractal height field.
  const noise=new T.DataTexture(new Uint8Array(page().data.buffer),512,512);
  noise.wrapT=noise.wrapS=T.RepeatWrapping;noise.magFilter=T.LinearFilter;
  noise.generateMipmaps=true;noise.minFilter=T.LinearMipmapLinearFilter;noise.needsUpdate=true;
  const paper=canvas(512,512),paperCtx=paper.getContext('2d'),image=paperCtx.createImageData(512,512);
  for(let i=0;i<image.data.length;i+=4){
   let f=page().data[i];image.data[i]=image.data[i+1]=image.data[i+2]=f;image.data[i+3]=255
  }
  paperCtx.putImageData(image,0,0);
  function stamp(x,y,r,c,opacity=.8,ys=1){
   ctx.save();ctx.translate(x,y);ctx.scale(r,r*ys);ctx.globalAlpha=opacity;
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,c);grad.addColorStop(.45,c+'aa');grad.addColorStop(1,c+'00');
   ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  const occlude=(x,y,r,a=.55)=>stamp(x,y,r,snow?'#405974':'#18282c',a,.84);
  const grass=biome?.[3][1]??['#6e8a50','#cad9df','#b88443'][climate],soil=biome?.[2]??['#bba17a','#9e9e97','#cf9b63'][climate];
  ctx.fillStyle=grass;ctx.fillRect(0,0,W,H);
  const tones=biome?.[3]??[['#345e4b','#768e4d','#365e39','#b3ad68','#c1b27b'],['#8ba8b9','#e4e8e8','#919da9','#fbf9ef'],['#793e2c','#827137','#d59b50','#f1be5a','#c17e43']][climate];
  for(let i=0;i<1940;i++)stamp(rnd()*W,rnd()*H,36+rnd()*169,tones[floor(rnd()*tones.length)],.35+rnd()*.54);
  for(let b of g.ridges.concat(g.trees))occlude(b.x,b.y,b.r*1.84,.75);
  for(let b of g.heights){
   occlude(b.x+18,b.y+36,b.r*1.72,.84);
   stamp(b.x-15,b.y-25,b.r*1.33,biome?.[1]??['#a3b075','#edf4f5','#fbca62'][climate],.95)
  }
  for(let b of g.camps)stamp(b.x,b.y,238,soil,.64);
  function trace(path,w,a,color){
   ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
   for(let p of path)ctx.lineTo(p[0],p[1]);
   ctx.lineWidth=w;ctx.globalAlpha=a;ctx.strokeStyle=color;ctx.stroke();ctx.globalAlpha=1
  }
  if(!map){
   let river=Array.from({length:181},(_,i)=>[bank(i*15),i*15]);
   for(let w=409;w>152;w-=25)trace(river,w,.28,w<280?'#425552':'#afa284')
  }
  // Rutted, irregular paths and three long axes through the river passes.
  const paths=[...g.routes];
  for(let h of [g.start,mirror(g.start)]){
   let d=h.x<W/2?1:-1;
   for(let m of g.mines.filter(m=>m.camp===0&&abs(m.x-h.x)<200))
    paths.push([h,{x:h.x-80*d,y:(h.y+m.y)/2},m]);
   paths.push([h,{x:h.x-d*215,y:h.y-27*d},{x:d===1?-40:W+40,y:h.y+d*92}])
  }
  for(let [n,[a,b,d]] of paths.entries()){
   let p=[],wide=n<g.routes.length,w=wide?65:31;
   for(let i=0;i<=64;i++){
    let t=i/64,u=1-t,s=sin(PI*t)*5;
    p.push([a.x*u*u+2*b.x*u*t+d.x*t*t+s*sin(17*t),a.y*u*u+2*b.y*u*t+d.y*t*t+s*cos(42*t)])
   }
   for(let j=0;j<6;j++)trace(p,w*(1.9-.28*j),.15+j*.035,soil);
   for(let j=0;j<2;j++)trace(p.map(([x,y])=>[x,y+(j-.5)*w*.42]),4,.11,'#725331');
   for(let j=0;j<(wide?420:80);j++){
    let h=rnd()*64,k=h|0,t=h-k;
    let x=p[k][0]*(1-t)+p[k+1][0]*t+(rnd()-.5)*w,y=p[k][1]*(1-t)+p[k+1][1]*t+(rnd()-.5)*w;
    ctx.fillStyle=rnd()<.38?'#fff1c94a':'#35271528';ctx.fillRect(x,y,3+rnd()*8,1+rnd()*3)
   }
  }
  // Paving follows each octagonal palace. Chips and gaps expose the original soil.
  for(let h of [g.start,mirror(g.start)]){
   occlude(h.x,h.y,147,.65);
   ctx.save();ctx.translate(h.x,h.y);ctx.rotate(PI/8);
   const flagstones=snow?['#a3a6aa','#92969d','#b4b7b6']:['#8f8980','#a89d89','#807c6f','#b7ad99'];
   for(let k=0;k<8;k++){
    ctx.rotate(PI/4);
    for(let row=0;row<4;row++)for(let j=0;j<5;j++){
     if(row===3&&rnd()<.3)continue;
     let x=49+row*17,a=(j-2.5)*.16568+.006,b=a+.153;
     ctx.beginPath();ctx.moveTo(x,x*a);ctx.lineTo(x+15,(x+15)*a);
     ctx.lineTo(x+15,(x+15)*b-rnd()*2);ctx.lineTo(x,x*b);
     ctx.closePath();ctx.strokeStyle='#3b372a6a';ctx.lineWidth=3;ctx.stroke();
     ctx.fillStyle=flagstones[floor(rnd()*flagstones.length)];ctx.globalAlpha=.78-.08*row;ctx.fill();
     ctx.fillStyle='#f4deb6';ctx.fillRect(x,x*a,14,1.45)
    }
    // Segmented 'heaven and earth' trigram stones.
    ctx.globalAlpha=.84;ctx.fillStyle='#564f45';ctx.fillRect(73,-13,21,26);
    ctx.fillStyle='#dbc288';
    for(let j=0;j<3;j++){
     let x=75+6*j;
     if((k>>j)&1){ctx.fillRect(x,-10,3.5,7);ctx.fillRect(x,3,3.5,7)}
     else ctx.fillRect(x,-10,3.5,20)
    }
    ctx.fillStyle='#c3a665';ctx.fillRect(97,-39,2,78);
    ctx.fillStyle='#2d3335';ctx.fillRect(100,-41,3,82);
    ctx.strokeStyle='#e5ca82';ctx.lineWidth=1.3;ctx.strokeRect(64,-26,3,52)
   }
   ctx.restore()
  }
  ctx.globalCompositeOperation='overlay';ctx.globalAlpha=snow?.19:.28;
  for(let i=0;i<W;i+=830)for(let j=0;j<H;j+=830)ctx.drawImage(paper,i,j,830,830);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const base=new T.CanvasTexture(tex);base.colorSpace=T.SRGBColorSpace;base.anisotropy=2;
  const soilMat=new T.MeshStandardMaterial({map:base,roughness:.94});
  soilMat.onBeforeCompile=shader=>{
   shader.uniforms.relief={value:noise};
   shader.uniforms.windT=wind;
   shader.fragmentShader='uniform sampler2D relief; uniform float windT;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 groundUV=vMapUv*vec2(4320.,2700.);
    vec4 crags=texture2D(relief,groundUV/541.);
    vec4 pebble=texture2D(relief,(groundUV+crags.gb*1.2)/296.);
    vec2 distort=(crags.ra+pebble.rg-1.)*vec2(.0008,.001);
    vec3 albedo=texture2D(map,vMapUv+distort).rgb;
    float earth=clamp(0.98+(crags.r-.5)*.59+(pebble.r-.5)*.42+(crags.a-.5)*.34,.44,1.48);
    vec4 grit=texture2D(relief,groundUV/108.);
    float clouds=texture2D(relief,groundUV/2710.-vec2(.004,.001)*windT).r;
    float cloudsLight=.83+.26*smoothstep(.27,.56,clouds);
    diffuseColor.rgb*=albedo*earth*cloudsLight*(.84+grit.r*.32+grit.a*.075);
   `).replace('#include <normal_fragment_maps>',`
    vec2 grains=(crags.gb+pebble.gb-1.);
    normal=normalize(normal+vec3(grains*.18+(grit.gb-.5)*.19,0.));
   `)
   Patina.soil(shader,map);
  };
  soilMat.addEventListener('dispose',()=>noise.dispose());
  // Split surface for native frustum culling while retaining identical boundary normals.
  for(let ty=0;ty<5;ty++)for(let tx=0;tx<6;tx++){
   const plane=new T.PlaneGeometry(720,540,60,45).rotateX(-PI/2).translate(360+tx*720,0,270+ty*540);
   const {position,uv,normal}=plane.attributes;
   const n=new T.Vector3;
   for(let i=0;i<position.count;i++){
    let x=position.getX(i),y=position.getZ(i);
    let h=heightAt(x,y);
    // Where the height field represents the walkable bridge deck, draw the
    // submerged bed separately. This keeps the river flowing beneath the planks.
    if(!map&&abs(x-bank(y))<114&&g.fords.some(b=>abs(y-b.y)<216)){
     let d=abs(x-bank(y));
     h=min(h,-24+32*smooth((d-35)/79))
    }
    position.setY(i,h);uv.setXY(i,x/W,1-y/H);
    n.set(heightAt(x-S,y)-heightAt(x+S,y),2*S,heightAt(x,y-S)-heightAt(x,y+S)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z)
   }
   mesh(plane,soilMat)
  }
  const batches=new Map(),dummy=new T.Object3D,col=new T.Color();
  const stoneMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.82});
  // World-space granite streaks run across separate outcrops; no seams in a shared rock batch.
  stoneMat.onBeforeCompile=shader=>{
   shader.uniforms.relief={value:noise};
   shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     cliff=(instanceMatrix*vec4(position,1.)).xyz;
    #else
     cliff=(modelMatrix*vec4(position,1.)).xyz;
    #endif
   `);
   shader.fragmentShader='varying vec3 cliff; uniform sampler2D relief;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 stoneUV=(cliff.xz+cliff.y*vec2(.24,.57))/244.;
    vec4 rough=texture2D(relief,stoneUV);
    vec4 cracks=texture2D(relief,vec2(stoneUV.x+stoneUV.y,cliff.y/113.+rough.r*.06));
    float erosion=.58+rough.r*.68+rough.a*.25;
    float stratum=smoothstep(.31,.48,cracks.r+rough.r*.13);
    diffuseColor.rgb*=mix(.42,1.1,stratum)*erosion;
   `).replace('#include <normal_fragment_maps>',`
    normal=normalize(normal+vec3((rough.gb+cracks.bg-1.)*.48,0.));
   `)
   Patina.cliff(shader);
  };
  const matte=new T.MeshStandardMaterial({flatShading:true,roughness:.8});
  const gilt=new T.MeshStandardMaterial({metalness:.42,roughness:.4});
  const fire=new T.MeshBasicMaterial({color:0xffebae});
  const v=new T.Vector3(),up=new T.Vector3(0,1,0);
  const trunk=new T.CylinderGeometry(.44,1,1,4,1,true),beam=new T.BoxGeometry(),column=new T.CylinderGeometry(.96,1,1,8);
  const cone=new T.CylinderGeometry(.1,1,1,8),tile=new T.CylinderGeometry(.42,1,1,4);
  // Piecewise strata with lighter growing surfaces and a darker base.
  function monolith(n,lean){
   const p=[],colors=[],idx=[],moss=new T.Color(biome?.[1]??[0x789665,0xcbd7e4,0xac7852][climate]);
   const base=new T.Color(biome?.[0]??[0x5b6667,0x526474,0x88513d][climate]);
   let facing=Array.from({length:n},()=>.68+rnd()*.4);
   for(let i=0;i<5;i++){
    const z=[-.48,.1,.55,.81,.96][i],r=[1,1.13,.95,.87,.64][i];
    for(let j=0;j<n;j++){
     const t=TAU*j/n,u=cos(t)*facing[j],w=sin(t)*facing[j];
     const s=r*(.93+rnd()*.14),h=z+w*.11+rnd()*.073;
     p.push(u*s+z*lean,h,w*s);
     col.copy(base).lerp(moss,i===4?.95:i===3?.28:0).multiplyScalar((.57+i*.19)*(.68+rnd()*.64));
     colors.push(col.r,col.g,col.b);
     let a=i*n+j,b=i*n+(j+1)%n;
     if(i)idx.push(a-n,a,b,b,b-n,a-n);
     if(i===4&&j&&j<n-1)idx.push(4*n,b,a)
    }
   }
   let geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geo.setIndex(idx);geo.computeVertexNormals();return geo
  }
  const rocksGeo=[monolith(9,-.12),monolith(7,.15),monolith(5,.22)];
  function submit(geo,m,color,detail=0,cast=true){
   const p=dummy.position;
   let key=geo.id+' '+m.id+' '+floor(p.x/1080)+' '+floor(p.z/900)+' '+detail;
   let b=batches.get(key);
   if(!b){b={geo,m,detail,cast,matrices:[],tints:[]};batches.set(key,b)}
   dummy.updateMatrix();b.matrices.push(dummy.matrix.clone());b.tints.push(new T.Color(color))
  }
  function add(geo,m,x,y,z,w,h,d,tint,rot=0,tilt=0,detail=0,cast=true){
   dummy.position.set(x,z,y);dummy.scale.set(w,h,d);dummy.rotation.set(0,rot,tilt,'YXZ');
   submit(geo,m,tint,detail,cast)
  }
  function twig(a,b,w,c=0x553a28){
   v.subVectors(b,a);dummy.position.lerpVectors(a,b,.5);
   dummy.scale.set(w,v.length(),w);dummy.quaternion.setFromUnitVectors(up,v.normalize());
   submit(trunk,matte,c)
  }
  function slab(x,y,r,h,shade=1,detail=0,geo=rocksGeo[0],z=heightAt(x,y)){
   col.setScalar(shade);
   add(geo,stoneMat,x,y,z,r,h,r*(.58+rnd()*.42),col,rnd()*TAU,(rnd()-.5)*.37,detail,!detail)
  }
  // A branch atlas drawn once per biome, shared by every tree. Alpha-cut cards
  // occupy several intersecting sloped planes, never a camera-facing billboard.
  const tiles=canvas(256,256),tc=tiles.getContext('2d');
  tc.translate(128,124);
  for(let j=0;j<20;j++){
   const angle=TAU*j/20+rnd()*.12,rad=66+rnd()*44;
   tc.save();tc.rotate(angle);
   tc.fillStyle='#856b58';tc.beginPath();tc.moveTo(0,-5);tc.lineTo(0,5);tc.lineTo(rad,1);tc.fill();
   for(let i=0;i<138;i++){
    let x=rnd()*rad*1.04,y=(rnd()-.5)*(snow?30:62)*sin(PI*x/(rad*1.08));
    const a=(rnd()+.68)*.51+x/rad*.29;
    let c=min(255,130*a+rnd()*63+34);
    tc.fillStyle='rgb('+c+','+c+','+c+')';tc.beginPath();
    tc.ellipse(x,y,snow?9:4+rnd()*7,snow?1.6:3+rnd()*4,(y>0?.65:-.65)*rnd(),0,TAU);tc.fill()
   }
   tc.restore()
  }
  const leaves=new T.CanvasTexture(tiles);leaves.colorSpace=T.SRGBColorSpace;leaves.anisotropy=2;
  const leafMat=new T.MeshLambertMaterial({map:leaves,side:T.DoubleSide,alphaTest:.48});
  const sprig=new T.PlaneGeometry(1,1,2,2).rotateX(-PI/2);
  for(let i=0;i<sprig.attributes.position.count;i++){
   const p=sprig.attributes.position;
   p.setY(i,-Math.hypot(p.getX(i),p.getZ(i))*(snow?.54:.24)+rnd()*.068)
  }
  sprig.computeVertexNormals();
  leafMat.onBeforeCompile=shader=>{
   shader.uniforms.windT=wind;
   shader.vertexShader='uniform float windT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 offset=instanceMatrix[3].xyz;
    transformed.y+=.028*length(position)*sin(windT*2.3+offset.x*.054+offset.z*.032);
   `)
  };
  const palettes=[
   [0x194e40,0x246547,0x448751,0x8ba94c,0xb9bd5d],
   [0x1f4451,0x355865,0x668894,0xe1f5fa,0xf8ffff],
   [0x7c2514,0xb23c0e,0xed6507,0xff9722,0xffce54]
  ];
  const bloom=[0x944940,0xc55a59,0xfb887e,0xffb0a5,0xffd9c3];
  function tree(x,y,h,accent=false){
   if(!map&&abs(x-bank(y))<92)return;
   const z=heightAt(x,y)-3,t=rnd()*TAU,crown=biome?.[4]??(accent&&!snow&&!autumn?bloom:palettes[climate]);
   const bend=h*(snow?.02:.21),dx=cos(t)*bend,dy=sin(t)*bend,r=h*(snow?.24:accent?.44:.36);
   let tint=rnd()*.68+.85;
   const root=new T.Vector3(x,z,y),joint=new T.Vector3(x+dx,z+h*.48,y+dy),tip=new T.Vector3(x+dx*.65,z+h*.97,y+dy*.65);
   twig(root,joint,h*.058);twig(joint,joint.clone().lerp(tip,.57),h*.046);
   const n=snow?8:accent?11:8;
   for(let j=0;j<n;j++){
    let s=(j+.45)/n,a=t+j*2.4,d=(1-s*.83)*r*(.84+rnd()*.81);
    let b=joint.clone().lerp(tip,s*.92-.21),end=b.clone();
    end.x+=cos(a)*d;end.z+=sin(a)*d;end.y+=h*(snow?.04:.12)*(.67+rnd()*.6);
    twig(b,end,max(.82,h*.023));
    const v=col.setHex(crown[min(4,floor(s*3.7+rnd()*1.1))]).multiplyScalar(tint);
    let w=r*(snow?2.89-2.25*s:1.07+rnd()*.58);
    add(sprig,leafMat,end.x,end.z,end.y,w,w,w*.94,v,a,(rnd()-.5)*.61);
    add(sprig,leafMat,end.x,end.z,end.y-3,w*.94,w,w,v,a+1.51,(rnd()-.5)*1.48,1,false)
   }
   occlude(x,y,h*.79,.7);occlude(x+h*.22,y+h*.11,h*.6,.34)
  }
  for(let b of g.ridges){
   if(b.chasm)continue;
   let r=b.r;
   for(let j=0;j<13;j++){
    let t=j*2.4,d=r*.24*sqrt(j),x=b.x+cos(t)*d,y=b.y+sin(t)*d;
    let w=r*(.18+rnd()*.23),h=r*(.95-d/r*.77)*(.56+rnd()*.74);
    slab(x,y,w,h,.73+rnd()*.66,0,rocksGeo[j%2]);
    if(j%3===1&&![4,6,7].includes(map))tree(x+cos(t)*w,y+sin(t)*w,h*.68+38)
   }
   for(let j=0;j<22;j++){
    const t=rnd()*TAU,d=r*(.88+rnd()*.25);
    slab(b.x+cos(t)*d,b.y+sin(t)*d,7+rnd()*13,6+rnd()*19,.65+rnd()*.46,1,rocksGeo[2])
   }
  }
  for(let b of g.trees){
   for(let j=0;j<22;j++){
    let a=j*2.4,d=b.r*sqrt(rnd()),h=38+(1-.45*d/b.r)*79*rnd();
    tree(b.x+cos(a)*d,b.y+sin(a)*d,h,j%10===0)
   }
  }
  // Mark both home territories with a small tiled courtyard, flowering
  // trees and a broken ceremonial approach; keep the mineral routes clear.
  const timber=new T.MeshStandardMaterial({roughness:.85});
  timber.onBeforeCompile=shader=>{
   shader.uniforms.relief={value:noise};
   shader.vertexShader='varying vec2 plank;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    plank=vec2(position.x,position.z);
   `);
   shader.fragmentShader='varying vec2 plank; uniform sampler2D relief;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 uv=vec2(plank.x+.095*sin(plank.y*4.8+plank.x),plank.y);
    vec4 wood=texture2D(relief,uv*vec2(.38,.11));
    vec4 fibre=texture2D(relief,uv*vec2(1.3,.29));
    float edge=smoothstep(.465,.5,abs(plank.x));
    float bolt=smoothstep(.77,1.,1.-length((abs(plank)-vec2(.27,.4))*vec2(1.7,9.)));
    diffuseColor.rgb*=.52+wood.r*.47+fibre.r*.16-.47*edge-.29*bolt;
   `)
  };
  // Bracket sets under a concave four-rib roof with gently raised corners.
  const roof=new T.PlaneGeometry(2,2,8,8).rotateX(-PI/2);
  for(let i=0;i<roof.attributes.position.count;i++){
   const attr=roof.attributes.position,x=abs(attr.getX(i)),y=abs(attr.getZ(i)),r=max(x,y);
   attr.setY(i,.67*(1-r)**1.84+.295*(x*y)**2.64)
  }
  roof.computeVertexNormals();
  const jadeTiles=new T.MeshStandardMaterial({roughness:.54,metalness:.16,side:T.DoubleSide});
  const ridgeColor=snow?0x60819c:autumn?0x383a44:0x20504c;
  function canopy(x,y,z,r){
   add(roof,jadeTiles,x,y,z,r,r,r,ridgeColor);
   for(let d of [-1,1]){
    add(beam,matte,x,y+d*r*.32,z-1.5*r*.12,r*1.73,r*.14,r*.14,0x793f27);
    add(beam,matte,x+d*r*.38,y,z-r*.29,r*.14,r*.14,r*1.64,0xa75430);
    for(let e of [-1,1]){
     for(let j=0;j<4;j++){
      let q=j/4,q1=q+.25,u=(q+q1)/2,th=PI/4*d*e;
      const h=t=>.67*(1-t)**1.84+.295*t**5.28,m=h(q1)-h(q);
      add(beam,gilt,x+d*r*u,y+e*r*u,z+r*(.028+h(q)+m*.5),r*Math.hypot(.37,m),r*.066,r*.068,0xd6a55e,-th,Math.atan(m/.3535)*d)
     }
     add(column,gilt,x+d*r,y+e*r,z+r*.21,r*.044,r*.15,r*.044,0xf4d076);
     add(cone,gilt,x+d*r,y+e*r,z+r*.37,r*.082,r*.194,r*.082,0xffcc69);
     add(column,gilt,x+d*r*.83,y+e*r*.83,z-r*.071,r*.026,r*.33,r*.026,0xc39749);
     add(column,fire,x+d*r*.83,y+e*r*.83,z-r*.32,r*.072,r*.18,r*.072,0xff8144)
    }
   }
   add(column,gilt,x,y,z+r*.68,r*.19,r*.14,r*.19,0xb8883f);
   add(cone,gilt,x,y,z+r*.9,r*.107,r*.34,r*.107,0xffcb65)
  }
  function lantern(x,y,h){
   const z=heightAt(x,y),r=h*.095;
   add(column,matte,x,y,z+h*.37,r,h*.86,r,0x542d22);
   for(let q of [.02,.14,.64,.83])add(column,gilt,x,y,z+h*q,r*1.72,h*.056,r*1.72,0xd29c4c);
   add(column,matte,x,y,z+h*.077,r*1.95,h*.12,r*1.95,0x61655c);
   add(column,fire,x,y,z+h*.75,r*1.35,h*.17,r*1.35,0xffba56);
   if(h>=54){
    for(let j=0;j<8;j++){
     let a=TAU*j/8;
     add(column,matte,x+cos(a)*1.32*r,y+sin(a)*1.32*r,z+h*.74,.89,h*.2,.89,0x602718)
    }
    canopy(x,y,z+h*.9,h*.33)
   }else{
    add(tile,matte,x,y,z+h*.94,r*3.73,h*.155,r*3.73,ridgeColor,PI/4);
    add(tile,gilt,x,y,z+h*.895,r*3.91,h*.078,r*3.91,0xcb9746,PI/4);
    add(cone,gilt,x,y,z+h*1.08,r*.72,r*1.8,r*.72,0xf7db77)
   }
   occlude(x,y,r*4)
  }
  // Painted silk banner. Cut slits and hem survive at close zoom, folds are
  // displaced in world space with the same breeze as reeds on the shore.
  const bannerImg=canvas(128,224),cloth=bannerImg.getContext('2d');
  let felt=biome?.[0]??['#087267','#35678a','#b43a16'][climate],gold='#fed682';
  cloth.fillStyle=felt;cloth.fillRect(0,0,128,192);
  cloth.fillRect(0,192,18,32);cloth.fillRect(110,192,18,32);
  cloth.beginPath();cloth.moveTo(27,190);cloth.lineTo(64,224);cloth.lineTo(101,190);cloth.fill();
  cloth.strokeStyle=gold;cloth.lineWidth=4;cloth.strokeRect(6,8,116,174);
  cloth.save();cloth.translate(64,95);cloth.rotate(PI/4);
  cloth.strokeRect(-34,-34,68,68);cloth.fillStyle=gold;cloth.fillRect(-24,-24,48,48);
  cloth.fillStyle=felt;cloth.fillRect(-12,-12,24,24);
  for(let i=0;i<4;i++){
   cloth.rotate(PI/2);cloth.fillStyle=gold;cloth.fillRect(-37,-38,15,12);
   cloth.fillStyle=felt;cloth.fillRect(-32,-33,5,4)
  }
  cloth.restore();
  for(let j of [17,157])for(let i=0;i<4;i++)cloth.strokeRect(15+i*26,j,16,14);
  const silk=new T.CanvasTexture(bannerImg);silk.colorSpace=T.SRGBColorSpace;
  const pennant=new T.MeshLambertMaterial({map:silk,alphaTest:.48,side:T.DoubleSide});
  pennant.onBeforeCompile=shader=>{
   shader.uniforms.windT=wind;
   shader.vertexShader='uniform float windT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float h=.5-position.y;
    float f=3.6*windT+instanceMatrix[3].x*.17;
    transformed.x+=h*.37;
    transformed.z+=h*(.16*sin(f+position.x*7.+h*3.)+.12*sin(f*.67+h*8.));
    transformed.y+=h*.06*sin(f*.69+h*4.);
   `)
  };
  const clothShape=new T.PlaneGeometry(1,1,7,8);
  for(let i=0;i<clothShape.attributes.position.count;i++){
   let p=clothShape.attributes.position;
   p.setZ(i,.055*sin(p.getX(i)*19.3))
  }
  clothShape.computeVertexNormals();
  // Bronze thunder patterns, eight wings and a raised jade centre plate.
  const sealImg=canvas(512,512),seal=sealImg.getContext('2d');
  seal.translate(256,256);
  function octagon(r,c){
   seal.beginPath();for(let i=0;i<8;i++)seal.lineTo(cos(i*PI/4+PI/8)*r,sin(i*PI/4+PI/8)*r);
   seal.closePath();seal.fillStyle=c;seal.fill()
  }
  let oxide='#395c50';
  octagon(255,'#352b21');octagon(247,'#ce9855');octagon(233,oxide);
  for(let i=0;i<8;i++){
   seal.rotate(PI/4);seal.strokeStyle=gold;seal.lineWidth=7;
   seal.beginPath();seal.moveTo(117,-37);seal.lineTo(186,-66);seal.lineTo(198,-66);seal.lineTo(198,66);
   seal.lineTo(146,66);seal.lineTo(146,15);seal.lineTo(174,15);seal.lineTo(174,38);
   seal.stroke();seal.fillStyle=gold;seal.fillRect(92,-11,38,21)
  }
  octagon(109,gold);octagon(97,'#253f39');octagon(80,'#b27e3f');
  octagon(53,'#19443e');octagon(35,'#9ff4d6');
  const inlay=new T.CanvasTexture(sealImg);inlay.colorSpace=T.SRGBColorSpace;
  const disk=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const bronze=new T.MeshStandardMaterial({map:inlay,metalness:.32,roughness:.51,alphaTest:.52});
  function inlaidBridge(b,half){
   add(disk,bronze,b.x,b.y,8.49,110,1,110,0xffffff,0,0,0,false);
   for(let d of [-1,1]){
    let y=b.y+d*(half-17);
    add(beam,matte,b.x,y,8.03,256,.65,6,0x54392f);
    add(beam,gilt,b.x,y,8.45,257,.38,2,0xd5b063);
    add(beam,matte,b.x+d*111,b.y,8.21,8,.66,half*2,0x4d3432);
    for(let j=0;j<13;j++){
     let x=b.x+(j-6)*19;
     add(beam,gilt,x,y,8.72,5,.52,5,0xdcb86d,PI/4);
     add(beam,gilt,b.x+d*111,b.y+(j-6)*half*.145,8.68,4,.52,4,0xdeac5e,PI/4);
     add(beam,matte,x,b.y+d*half,12.4,5,10,3,0x822c1a,0,j%2?.85:-.85);
    }
   }
  }
  for(let [i,b] of [g.start,mirror(g.start)].entries()){
   let dir=i?-1:1;
   for(let d of [-1,1]){
    const x=b.x-dir*216,y=b.y+dir*160*d;
    tree(x,y,108,true);tree(x-53*dir,y+35*d*dir,81);
    tree(x-101*dir,y-18*d*dir,85);
    for(let j=0;j<13;j++){
     let a=j*2.4,r=20+rnd()*45;
     slab(x+cos(a)*r,y+sin(a)*r,6+rnd()*10,5+rnd()*9,.83,0,rocksGeo[2])
    }
    lantern(b.x-dir*126,b.y+d*67,45);
    if(!snow){
     let petals=generator(4354+i);
     ctx.fillStyle=autumn?'#ffa62998':'#ffcab0c9';
     for(let j=0;j<329;j++){
      const a=j*2.4,r=petals()*84;
      ctx.fillRect(x+19+cos(a)*r,y+12+sin(a)*r,2+petals()*3,1.3+petals()*3)
     }
    }
    for(let j=0;j<7;j++){
     let x=b.x-dir*(168+j*32),y=b.y+d*(74+j*11.5),z=heightAt(x,y);
     let h=14+rnd()*15;
     if(j===2||j===5)continue;
     add(beam,timber,x,y,z+2,33,h,12,0x8e8679,dir*d*.32);
     add(beam,gilt,x,y,z+h*.5-1.45,34,1.6,13,0xc99858,dir*d*.32);
     if(j===0||j===4){
      add(column,matte,x+13*dir,y-d*4,z+h*.44,5,h+10,5,0x484346);
      add(cone,gilt,x+13*dir,y-d*4,z+h+6,5.9,9,5.9,0xf4c984);
     }
     add(beam,matte,x,y,z+h*.5+1,34,3,15,0x4f5852,dir*d*.32);
     occlude(x,y,23)
    }
   }
  }
  for(let b of g.heights){
   // Low stone cairns and pale scree at the cliff lip indicate the high ground.
   for(let j=0;j<72;j++){
    let t=j*2.39996;
    if(abs(cos(t))>.91||abs(sin(t))>.98)continue;
    let d=b.r*(.98+rnd()*.21),x=b.x+cos(t)*d,y=b.y+sin(t)*d;
    slab(x,y,10+rnd()*10,6+rnd()*15,1.09,0,rocksGeo[2]);occlude(x,y,16,.39)
   }
   for(let d of [-1,1])lantern(b.x+d*b.r*.76,b.y-d*b.r*.48,32)
  }
  for(let b of g.fords){
   let half=b.idx===1?96:72;
   if(!map){
    inlaidBridge(b,half);
    add(beam,matte,b.x,b.y,-5,263,18,half*2,0x5f554b);
    for(let i=-9;i<=9;i++){
     let x=b.x+i*14;
     for(let d of [-1,1]){
      add(beam,timber,x,b.y+d*half*.5,4.5,13.61,6.8,half-1,rnd()<.5?0xba9376:0xa28670);
      if(i%3===0){
       add(column,matte,x,b.y+d*half,11,5,24,5,0xa59a83);
       add(cone,gilt,x,b.y+d*half,26,6.5,10,6.5,0xcf9a52);
      }
     }
    }
    for(let d of [-1,1]){
     add(beam,matte,b.x,b.y+d*half,17,259,5,5,0x8b3c26);
     add(beam,gilt,b.x,b.y+d*half,19.8,263,1.5,6,0xd6aa60);
    }
   }
   for(let d of [-1,1]){
    const x=b.x+d*112,y=b.y-half,z=heightAt(x,y);
    lantern(x,y,82);
    lantern(x,b.y+half,37);
    add(column,matte,x,y,z+56,3,118,3,0x5e4630);
    add(cone,gilt,x,y,z+120,3,8,3,0xf9dc7c);
    add(beam,matte,x+d*34,y,z+110,69,2.8,3,0x5e3725);
    add(beam,gilt,x+d*67,y,z+110,5,5,5,0xf2be56);
    add(clothShape,pennant,x+d*48,y,z+84,29,51,29,0xffffff,0,0,0,false)
   }
  }
  // Two ancient sentinels in the unwalkable river margins, well clear of
  // the ford. The canopy overhangs the river rather than the passage.
  if(!map)for(let b of g.fords)for(let d of [-1,1]){
   let y=b.y+d*226,x=bank(y)+d*77;
   for(let j=0;j<5;j++){
    let t=2.4*j;
    slab(x+cos(t)*19,y+sin(t)*21,12+7*rnd(),22+rnd()*18,.86,0,rocksGeo[1],-17)
   }
   slab(x,y,25,79,.89,0,rocksGeo[0],-24);
   tree(x-d*19,y,143);
   tree(x+d*9,y+d*36,99);
   tree(x+d*4,y-d*32,91);
  }
  if(map===1&&typeof Observatory5!=='undefined'){
   // Authored in Blender, all materials packed into one two-instance batch.
   const src=Uint8Array.from(atob(Observatory5.data),c=>c.charCodeAt(0)),n=Observatory5.vertices;
   const values=new Int16Array(src.buffer,0,n*4),idx=new Uint16Array(src.buffer,n*8);
   const colors=[0x334345,0xe1a95b,0x24625e,0x97f6d2,0x882c23].map(v=>new T.Color(v));
   const pos=new Float32Array(n*3),rgb=new Float32Array(n*3);
   for(let j=0;j<n;j++){
    for(let a=0;a<3;a++)pos[j*3+a]=values[j*4+a]*.01;
    colors[values[j*4+3]].toArray(rgb,j*3)
   }
   const geo=new T.BufferGeometry();
   geo.setIndex(new T.BufferAttribute(idx,1));geo.setAttribute('position',new T.BufferAttribute(pos,3));
   geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.computeVertexNormals();
   const batch=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.41,flatShading:true}),2);
   for(let i=0;i<2;i++){
    const x=i?2570:1750,y=i?1660:1040;
    batch.setMatrixAt(i,new T.Matrix4().makeRotationY(i?-.38:.38).setPosition(x,heightAt(x,y)+47,y))
   }
   batch.castShadow=batch.receiveShadow=true;batch.name='昆仑 · 浑天仪';scene.add(batch)
  }
  // The passes on Kunlun and Fusang stand on an older, half-buried road.
  if(map)for(let b of g.fords){
   for(let d of [-1,1]){
    let x=b.x+d*121,y=b.y+40;
    for(let i=0;i<3;i++)add(beam,timber,x+i*d*12,y,heightAt(x+i*d*12,y)+4,9,14+(2-i)*8,17,0xa3937e,0,d*i*.17)
   }
   for(let i=-7;i<=7;i++){
    ctx.fillStyle=snow?'#5b656738':'#5b433855';
    ctx.fillRect(b.x+i*17,b.y-44,15,91);
    ctx.fillStyle='#efddab45';
    ctx.fillRect(b.x+i*17,b.y-44,1.8,91)
   }
  }
  for(let b of g.blocks){
   let o=mesh(rocksGeo[1],stoneMat);o.position.set(b.x,heightAt(b.x,b.y),b.y);o.scale.set(b.r,58,b.r);o.castShadow=true;rocks.push(o)
  }
  // A mineral vein is one mesh. Inclined prism sides, glowing fissures and
  // a sharp cap keep amber and jade legible without an expensive light.
  let gemGeom;
  function vein(){
   const p=[],c=[],idx=[];
   const r=generator(395);
   for(let i=0;i<11;i++){
    const a=2.4*i,d=i*2.55,x=cos(a)*d,y=sin(a)*d;
    const k=10-i*.55,h=48-i*3,tilt=i*.07;
    const first=p.length/3;
    for(let j=0;j<4;j++){
     let z=[-5,h*.19,h*.69,h][j],w=k*[.82,1,.77,.02][j];
     for(let t=0;t<6;t++){
      let th=a+PI*t/3;
      p.push(x+cos(a)*z*tilt+cos(th)*w,z,y+sin(a)*z*tilt+sin(th)*w);
      let v=[.16,.6,1.1,1.8][j]*(.74+r()*.54);
      c.push(v,v,v);
      let q=first+6*j+t,u=first+6*j+(t+1)%6;
      if(j)idx.push(q-6,q,u,u,u-6,q-6)
     }
    }
   }
   let o=new T.BufferGeometry();
   o.setAttribute('position',new T.Float32BufferAttribute(p,3));
   o.setAttribute('color',new T.Float32BufferAttribute(c,3));
   o.setIndex(idx);o.computeVertexNormals();return o
  }
  const gems=[0x29eabc,0xffa72d].map((c,j)=>{
   const mat=new T.MeshStandardMaterial({vertexColors:true,color:c,flatShading:true,roughness:.19,metalness:.18});
   mat.onBeforeCompile=shader=>{
    shader.uniforms.windT=wind;
    shader.uniforms.relief={value:noise};
    shader.vertexShader='varying vec3 facet;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     facet=position;
    `);
    shader.fragmentShader='varying vec3 facet;uniform float windT;uniform sampler2D relief;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec4 crystal=texture2D(relief,vec2(facet.x+facet.z*.7,facet.y)/148.);
     float stria=smoothstep(.62,.72,crystal.r+crystal.a*.07);
     float energy=max(.0,facet.y/48.)*.18+.18*stria;
     float shimmer=pow(max(0.,cos(facet.y*.13+facet.x*.041-windT*1.57)),8.);
     totalEmissiveRadiance+=vec3(.83,.92,1.)*(.25*stria+.23*shimmer)*energy+diffuseColor.rgb*(energy+.12);
    `).replace('#include <normal_fragment_maps>',`
     float edgeReflect=pow(1.-abs(dot(normal,vec3(0.,0.,1.))),4.);
     totalEmissiveRadiance+=vec3(1.,1.,.85)*step(.52,edgeReflect)*.48;
    `)
   };
   return mat
  });
  for(let m of g.mines){
   const z=heightAt(m.x,m.y),group=mesh(gemGeom||(gemGeom=vein()),gems[m.ore]);
   group.position.set(m.x,z,m.y);group.rotation.y=rnd()*TAU;group.castShadow=true;ore.push(group);
   occlude(m.x,m.y,72,.87);
   for(let i=0;i<16;i++){
    let t=i*2.4,r=16+rnd()*24;
    slab(m.x+r*cos(t),m.y+r*sin(t),8+rnd()*10,6+rnd()*10,.58+rnd()*.47,0,rocksGeo[2])
   }
  }
  // Instanced rushes / meadows. Every blade bends towards lee and receives a
  // darker tint at its root, so sparse clumps still read against the rock.
  const stalks=[],tints=[];
  for(let i=0;i<10;i++){
   let a=rnd()*TAU,d=rnd()*8,x=cos(a)*d,z=sin(a)*d,h=5+rnd()*7;
   const tx=cos(3*a)*.83,tz=sin(3*a)*.83;
   stalks.push(x-tx,0,z-tz,x+tx,0,z+tz,x+3+cos(a)*3,h,z+sin(a)*3);
   tints.push(.19,.29,.22,.27,.31,.25,1,.98,.88)
  }
  const tuft=new T.BufferGeometry();
  tuft.setAttribute('position',new T.Float32BufferAttribute(stalks,3));
  tuft.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const straw=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  straw.onBeforeCompile=shader=>{
   shader.uniforms.windT=wind;
   shader.vertexShader='uniform float windT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 offset=instanceMatrix[3].xyz;
    transformed.x+=.18*position.y*sin(2.2*windT+.042*offset.x+.026*offset.z);
   `)
  };
  let colors=biome?.[4]??[ [0x517346,0x84994a,0x748242,0xabbf65], [0x8f9ea6,0xc4b99a,0xf7feff,0xaebdbd], [0xca7135,0xd5a146,0xf8c352,0xd9b167] ][climate];
  function grassClump(x,y,r,waterfront=false){
   const tint=colors[(rnd()*colors.length)|0];
   for(let j=0;j<8;j++){
    const a=j*2.4,d=rnd()*r,xx=x+cos(a)*d,yy=y+sin(a)*d,h=.45+rnd()*.81;
    const z=heightAt(xx,yy);
    if(z<-12||!map&&abs(xx-bank(yy))<140&&g.fords.some(b=>abs(yy-b.y)<=(b.idx===1?101:77)))continue;
    add(tuft,straw,xx,yy,z-1,1.22,waterfront?h*2.75:h,1.22,tint,a,0,1,false)
   }
  }
  for(let i=0;i<(snow?390:1160);i++){
   let x=rnd()*W,y=rnd()*H;
   if(g.camps.some(b=>(x-b.x)**2+(y-b.y)**2<110**2))continue;
   grassClump(x,y,26+rnd()*34);
   if(i%2===0&&(map||abs(x-bank(y))>137))slab(x,y,3+rnd()*3,2+rnd()*5,.9,1,rocksGeo[2])
  }
  for(let b of g.camps)for(let i=0;i<13;i++){
   let a=TAU*rnd(),r=165+rnd()*135;
   grassClump(b.x+cos(a)*r,b.y+sin(a)*r,24)
  }
  if(!map)for(let i=0;i<560;i++){
   let y=rnd()*H,x=bank(y)+(rnd()>.5?1:-1)*(93+20*rnd());
   if(g.fords.some(b=>abs(y-b.y)<(b.idx===1?108:86)))continue;
   slab(x,y,3+rnd()*13,4+rnd()*14,.85,0,rocksGeo[2]);
   if(!(i%3))grassClump(x,y,17,true)
  }
  // Stray shale, grasses and scattered flower petals collect in the lee of
  // cliffs. Cheap contact stains remain visible when the close LOD fades.
  for(const b of g.ridges){
   for(let j=0;j<38;j++){
    const t=rnd()*TAU,d=b.r*(1+rnd()*.45),x=b.x+d*cos(t),y=b.y+d*sin(t);
    if(j%6===0)stamp(x,y,12+rnd()*16,'#241f1c',.34);
    slab(x,y,1+5*rnd(),1+rnd()*5,.5+rnd()*.74,1,rocksGeo[2])
   }
  }
  if(map===5)for(const b of g.trees)for(let j=0;j<460;j++){
   const t=rnd()*TAU,d=b.r*(.3+rnd()*1.28),x=b.x+cos(t)*d,y=b.y+sin(t)*d;
   ctx.fillStyle=j%3?'#eeadac77':'#ffe5c998';
   ctx.beginPath();ctx.ellipse(x,y,2.9,1.26,t+j,0,TAU);ctx.fill()
  }
  // Cut real depressions into the height field. A single merged, depth-tested
  // surface follows the rim of each pit. Emit light only inside the rapids.
  const sinks=g.ridges.filter(a=>a.chasm);
  if(sinks.length){
   const points=[],uvs=[],faces=[];
   for(const b of sinks){
    const n=60;
    for(let j=0;j<=6;j++)for(let i=0;i<n;i++){
     const t=i*TAU/n,u=cos(t)*j/6,v=sin(t)*j/6;
     const radius=b.r*(1+.08*cos(7*t+b.x)+.055*sin(11*t+b.y)+.06*sin(4*t));
     const x=b.x+u*radius,y=b.y+v*radius;
     const a=points.length/3,d=i===n-1?1-n:1;
     points.push(x,heightAt(x,y)+3.4,y);uvs.push(u,v);
     if(j)faces.push(a-n,a,a+d,a-n,a+d,a+d-n)
    }
    for(let i=0;i<30;i++){
     const t=i*TAU/30,x=b.x+cos(t)*b.r*(.9+rnd()*.16),y=b.y+sin(t)*b.r*(.9+rnd()*.16);
     if(sinks.some(other=>other!==b&&Math.hypot(x-other.x,y-other.y)<other.r*1.06))continue;
     slab(x,y,b.r*(.066+rnd()*.154),9+42*rnd(),.7+rnd()*.4,0,rocksGeo[i%3]);
     if(i%3===0)slab(x,y,b.r*.08,42+rnd()*64,.84,0,rocksGeo[2])
    }
   }
   const pit=new T.BufferGeometry();
   pit.setAttribute('position',new T.Float32BufferAttribute(points,3));
   pit.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));pit.setIndex(faces);
   const pools=mesh(pit,new T.ShaderMaterial({
    uniforms:{t:wind,grain:{value:noise},tint:{value:new T.Color(biome[8])},hot:{value:map===4?1:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 p;varying vec2 floorPt;
     void main(){p=uv;floorPt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float t,hot;uniform sampler2D grain;uniform vec3 tint;varying vec2 p;varying vec2 floorPt;
     void main(){
      float r=length(p),w=sin(r*13.-t*.35)*.3+2.6*r-t*.28;
      vec2 q=mix(mat2(cos(w),-sin(w),sin(w),cos(w))*p,floorPt/154.,hot);
      q+=.13*texture2D(grain,q*.41+.012*t).rg;
      float f=texture2D(grain,q*.58+t*.013).r;
      float band=sin(57.*r-t*2.+f*12.)*.5+.5;
      float crack=1.-smoothstep(.015,.12,abs(f-.52));
      float fireline=1.-smoothstep(.006,.055,abs(texture2D(grain,q*2.7-.017*t).r-.49));
      vec3 cold=tint*(.035+.29*r+pow(band,4.)*.48)*(.2+f)+vec3(.7)*smoothstep(.86,.97,r+f*.1);
      vec3 lava=vec3(.033,.008,.007)+tint*(.04+crack*2.35+fireline*.46)+vec3(.5,.24,.018)*pow(crack,4.);
      gl_FragColor=vec4(mix(cold,lava,hot),1.-smoothstep(.88,1.,r));
      #include <colorspace_fragment>
     }`
   }));pools.renderOrder=1;
  }
  // Large silhouette landmarks are static instances. Their bases sit inside
  // the collision silhouettes. The playable saddle at each pass stays clear.
  const masonry=new T.MeshStandardMaterial({flatShading:true,roughness:.86});
  masonry.onBeforeCompile=shader=>{
   stoneMat.onBeforeCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb*=mix(.42,1.1,stratum)*erosion;',`
     vec2 wall=vec2((cliff.x+cliff.z)/29.,cliff.y/13.);
     wall.x+=.5*mod(floor(wall.y),2.);
     vec2 joint=abs(fract(wall+.046*rough.gb)-.5);
     float edge=max(joint.x,joint.y);
     float chip=smoothstep(.405,.49,edge+.082*rough.a);
     diffuseColor.rgb*=mix(.53,1.15,stratum)*erosion*(1.-chip*.42);
   `)
  };
  const torus=new T.TorusGeometry(1,.065,6,40);
  for(const [i,b] of g.ridges.entries()){
   if(b.chasm)continue;
   const {x,y,r}=b,z=heightAt(x,y);
   if(map===6){
    const upright=g.ridges.some(q=>q!==b&&abs(q.x-x)<33&&abs(q.y-y)<210),angle=upright?PI/2:0;
    for(let j=-2;j<=2;j++){
     const u=x+cos(angle)*j*r*.36,v=y+sin(angle)*j*r*.36,h=86+19*sin(j*1.7+i),cap=z+h-16;
     add(beam,masonry,u,v,z+h/2-26,r*.39,h+43,r*.7,0x88664d,angle);
     add(beam,masonry,u,v,cap,r*.42,12,r*.81,0xc39568,angle);
     if(j%2===0)add(beam,masonry,u,v,cap+11,r*.23,16,r*.71,0xb98c5f,angle);
     if(!j&&i%4<2){
      add(beam,masonry,u,v,cap+14,72,89,73,0x7c5b4a);
      canopy(u,v,cap+57,52);
      add(beam,gilt,u,v,cap+34,76,3,75,0xdab777)
     }
    }
   }else if(map===7){
    for(let j=0;j<7;j++){
     const t=j*2.4,d=sqrt(j)*r*.32,h=(j===0?174:100+rnd()*55);
     slab(x+cos(t)*d,y+sin(t)*d,r*.27,h,.64+.5*rnd(),0,rocksGeo[j%3],z-16);
     if(j%3===0)add(column,gilt,x+cos(t)*d,y+sin(t)*d,z+h-23,4,43,4,0x6f85af,t);
     if(!j)add(torus,gilt,x,y,z+h-18,25,25,25,0xa7cfde,t,.23)
    }
   }else if(map===5&&i%4<2){
    tree(x,y,210,true);
    add(torus,gilt,x,y,z+128,r*.84,r*.84,r*.84,0xefd896,.13)
   }else if(map===3&&i%4<2){
    for(let s of [-1,1]){
     add(column,matte,x+s*26,y,z+69,10,164,11,0x505e64,.1,s*.1);
     add(column,gilt,x+s*19,y,z+137,13,12,13,0xc89b46)
    }
    add(torus,gilt,x,y,z+169,37,37,37,0xe6bd79,.18)
   }else if(map===4&&i%4<2){
    for(let j=-1;j<2;j++){
     add(cone,matte,x+32*j,y,z+68,27,170-48*abs(j),23,0x362632,0,-j*.29);
     add(cone,gilt,x+45*j,y,z+102,9,107-40*abs(j),10,0xff9737,0,-j*.29)
    }
   }
  }
  // Combine world-space instances by coarse tile. Extra foliage and micro
  // relief disappear at strategic zoom, large silhouettes remain in low mode.
  for(let {geo,m,detail,cast,matrices,tints} of batches.values()){
   let o=new T.InstancedMesh(geo,m,matrices.length);
   for(let j=0;j<matrices.length;j++){o.setMatrixAt(j,matrices[j]);o.setColorAt(j,tints[j])}
   o.castShadow=cast;o.receiveShadow=m!==straw;o.computeBoundingSphere();scene.add(o);
   if(detail)small.push(o)
  }
  // Below the cliffs, distant cloud banks cover the corners exposed by
  // orbiting the map. Only shade pixels where the terrain has already ended.
  const clouds=mesh(new T.PlaneGeometry(12600,12600).rotateX(-PI/2).translate(W/2,-190,H/2),
   new T.ShaderMaterial({
    uniforms:{t:wind,relief:{value:noise},hue:{value:new T.Color(biome?.[5]??[0x629185,0x9caec4,0xa87253][climate])}},
    vertexShader:`
     varying vec2 p;
     void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
     uniform sampler2D relief;
     uniform vec3 hue;
     uniform float t;
     varying vec2 p;
     void main(){
      vec2 q=p*vec2(.00035,.00078);
      float a=texture2D(relief,q+vec2(-.006,.001)*t).r;
      float b=texture2D(relief,q*2.35+a*.11-vec2(.011,0.)*t).r;
      float e=max(abs(p.x-2160.)-2160.,abs(p.y-1350.)-1350.);
      float haze=smoothstep(-225.,750.,e);
      vec3 fog=mix(hue*.28,hue*.74,haze)+vec3(.57,.68,.78)*smoothstep(.39,.78,a*.67+b*.33)*(.36+.56*haze);
      gl_FragColor=vec4(fog,1.);
      #include <colorspace_fragment>
     }`
   }));
  clouds.renderOrder=18;
  // Eroded geology continues below each playable edge. Edge positions exactly
  // match the terrain vertices, so an oblique camera sees no disconnected lip.
  for(let i=0;i<4;i++){
   const n=(i%2)?NY:NX,points=[],tint=[],idx=[];
   for(let j=0;j<=n;j++){
    let x=i%2?(i===3?0:W):j*S,y=i%2?j*S:(i===0?0:H),z=heightAt(x,y);
    let noise=page().f[i*4096+j];
    const colors=snow?[0x939ead,0x66788b,0x35414e]:autumn?[0x815037,0x59403a,0x30241f]:[0x607064,0x3c5148,0x253339];
    for(let q=0;q<3;q++){
     let d=q===0?0:q===1?22+noise*2:178+noise*29;
     points.push(x+(i===1?d:i===3?-d:0),q===0?z:q===1?-28+noise*8:-237,y+(i===0?-d:i===2?d:0));
     col.setHex(colors[q]).multiplyScalar(1+.09*noise);
     tint.push(col.r,col.g,col.b);
     let k=j*3+q;
     if(j&&q)idx.push(k-4,k-3,k,k,k-1,k-4)
    }
   }
   const skirt=new T.BufferGeometry();
   skirt.setAttribute('position',new T.Float32BufferAttribute(points,3));skirt.setAttribute('color',new T.Float32BufferAttribute(tint,3));skirt.setIndex(idx);
   const m=stoneMat.clone();m.side=T.DoubleSide;m.onBeforeCompile=stoneMat.onBeforeCompile;
   mesh(skirt,m)
  }
  // Soft shafts of pollen, frost or autumn leaves at tree line. One draw.
  const dust=new T.BufferGeometry(),particles=[],colorsDust=[],speeds=[];
  const dr=generator(635);
  for(let i=0;i<850;i++){
   let x=dr()*W,y=dr()*H;
   particles.push(x,heightAt(x,y)+22,y);
   let tint=new T.Color(biome?.[8]??[0xffefb7,0xeaf7ff,0xffba58][climate]);
   colorsDust.push(tint.r,tint.g,tint.b);speeds.push(.65+dr(),dr()*TAU)
  }
  dust.setAttribute('position',new T.Float32BufferAttribute(particles,3));
  dust.setAttribute('tint',new T.Float32BufferAttribute(colorsDust,3));
  dust.setAttribute('speed',new T.Float32BufferAttribute(speeds,2));
  const dustMat=new T.ShaderMaterial({
   uniforms:{t:wind,scale:scaleUniform},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float t,scale;
    attribute vec3 tint;
    attribute vec2 speed;
    varying vec4 ink;
    void main(){
     float phase=fract(.16*t*speed.x+speed.y);
     vec3 p=position+vec3(125.*phase+12.*sin(speed.y+t),96.*(1.-phase),18.*sin(3.*phase+speed.y));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     gl_PointSize=clamp(4.6*speed.x*scale,2.,14.);
     ink=vec4(tint,sin(3.14*phase)*.6);
    }`,
   fragmentShader:`
    varying vec4 ink;
    void main(){
     vec2 q=gl_PointCoord-.5;
     float core=max(0.,1.-dot(q,q)*4.);
     gl_FragColor=vec4(ink.rgb,ink.a*core*core*core);
    }`
  });
  const motes=new T.Points(dust,dustMat);scene.add(motes);small.push(motes);
  const water=map?null:makeRiver(T,mesh,noise);
  base.needsUpdate=true;
  return {sun,water}
 }
 function makeRiver(T,mesh,noise){
  let geo=new T.PlaneGeometry(242,H,2,240).rotateX(-PI/2).translate(0,0,H/2),p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+bank(p.getZ(i)));
  return mesh(geo,new T.ShaderMaterial({
   uniforms:{t:{value:0},relief:{value:noise}},
   vertexShader:`
    varying vec2 path;
    varying float flood;
    void main(){
     path=uv;flood=modelMatrix[3].y;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 path;
    varying float flood;
    uniform float t;
    uniform sampler2D relief;
    void main(){
     vec2 flow=path*vec2(.66,11.);
     vec4 swell=texture2D(relief,flow+vec2(.018,.071)*t);
     vec4 waves=texture2D(relief,flow*vec2(2.3,4.3)+vec2(-.019,.155)*t+swell.rr*.087);
     vec4 ripple=texture2D(relief,flow*vec2(3.2,7.7)+vec2(.021,.244)*t+.24*swell.rr);
     vec2 slope=(swell.gb*.32+waves.gb*.41+ripple.gb*.27-.5)*1.72;
     vec3 n=normalize(vec3(slope.x,.85,slope.y));
     vec3 eye=normalize(vec3(.02,.91,.72)),sun=normalize(vec3(-.39,1.,-.36));
     float glint=pow(max(dot(n,normalize(eye+sun)),0.),98.);
     float shore=2.*abs(path.x-.5)+.092*(swell.r-.5)+.041*(waves.g-.5)-flood*.0075;
     float eddies=smoothstep(.54,.84,swell.r+.4*(waves.r-.6)+.17*sin(45.*flow.x+8.*swell.r));
     float shoal=smoothstep(.32,.91,shore);
     vec3 deep=vec3(.006,.044,.052),shallow=vec3(.102,.267,.212);
     vec3 water=mix(deep,shallow,shoal)*(.72+swell.r*.47+ripple.r*.32);
     float foam=smoothstep(.57,.8,shore+.17*(waves.r+ripple.r-1.))*smoothstep(.47,.71,waves.r*.35+ripple.r*.65);
     vec3 sky=vec3(.39,.69,.82);
     water=mix(water,sky,.045+.25*(1.-max(0.,dot(eye,n))));
     water+=vec3(1.,.91,.73)*glint*.86+vec3(.83,.93,.91)*foam*.69+vec3(.13,.19,.16)*eddies*ripple.r;
     gl_FragColor=vec4(water,1.);
     #include <colorspace_fragment>
    }`
  }))
 }
 function update(t,low,scale){wind.value=low?0:t;scaleUniform.value=scale}
 return {height,build,update}
})();
