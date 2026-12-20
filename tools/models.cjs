/* 将对局运行时的骨骼、网格和动作导出为 glTF 2.0。无需 npm。 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Pavilion,teams,names,builds,recruits}=vm.runInNewContext(['dist/v51/war.js','dist/v51/sculpture.js'].map(s=>fs.readFileSync(s,'utf8')).join('\n')+';({Pavilion,teams,names,builds,recruits})');
const {sin,cos,PI}=Math;
function quat(x,y,z){
 const c=cos(x/2),d=sin(x/2),e=cos(y/2),f=sin(y/2),a=cos(z/2),b=sin(z/2);
 return [d*e*a-c*f*b,c*f*a+d*e*b,c*e*b-d*f*a,c*e*a+d*f*b]
}
const pad=(b,c=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,c)]);
function exportModel(f,k){
 const name=names[f][k],m=Pavilion.make(f,k);
 let views=[],acc=[],blocks=[],bytes=0;
 function buf(row,type,code=5126,target=0,range=false){
  assert(row.every(Number.isFinite));
  let n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type];
  const typed=new ({5126:Float32Array,5121:Uint8Array,5123:Uint16Array}[code])(row);
  let data=Buffer.from(typed.buffer),v={buffer:0,byteOffset:bytes,byteLength:data.length};
  if(target)v.target=target;
  let info={bufferView:views.push(v)-1,componentType:code,count:row.length/n,type};
  if(range){
   info.min=[];info.max=[];
   for(let j=0;j<n;j++){let a=typed.filter((x,i)=>i%n===j);info.min.push(Math.min(...a));info.max.push(Math.max(...a))}
  }
  data=pad(data);blocks.push(data);bytes+=data.length;
  return acc.push(info)-1
 }
 let origin=[],nodes=[],bind=[],primitives=[],animations=[];
 for(let [i,b] of m.bones.entries()){
  let [p,x,y,z,kind]=b,vec=[x,y,z];
  nodes.push({name:kind+'_'+i,translation:vec});
  let pos=p<0?vec:origin[p].map((u,j)=>u+vec[j]);
  if(p>=0)(nodes[p].children??=[]).push(i);
  origin.push(pos);
  bind.push(1,0,0,0,0,1,0,0,0,0,1,0,-pos[0],-pos[1],-pos[2],1)
 }
 // Pack each primitive independently. Retain the vertex normals from the game
 // instead of relying on the importer to weld across bevels and dye seams.
 const pigments=['玄','主釉','亮釉','金','象牙','墨','织锦','灵玉','肤','赭','暗锦','明锦','素绢','绛绢','古铜','描金','玄铁','精钢','木','瓦','瓦底','灯','黄铜','火'];
 const materials=[];
 const byColor=new Map();
 for(let i=0;i<m.faces.length;i+=4){
  let c=m.faces[i+3];
  if(!byColor.has(c))byColor.set(c,[]);
  byColor.get(c).push(m.faces[i]/3,m.faces[i+1]/3,m.faces[i+2]/3);
 }
 for(let [q,faces] of byColor){
  const xyz=[],uv=[],normals=[],joints=[],weights=[],tri=[],map=new Map();
  for(let i of faces){
   if(!map.has(i)){
    let j=m.rig[i];assert(Number.isInteger(j)&&j<m.bones.length);
    uv.push((m.verts[i*3+1]+.34*m.verts[i*3])*.113,1-(m.verts[i*3+2]+.17*m.verts[i*3])*.113);
    map.set(i,map.size);joints.push(j,0,0,0);weights.push(1,0,0,0);
    for(let h=0;h<3;h++){
     xyz.push(m.verts[i*3+h]+origin[j][h]);normals.push(m.normals[i*3+h]);
    }
   }
   tri.push(map.get(i))
  }
  const attributes={TEXCOORD_0:buf(uv,'VEC2',5126,34962),POSITION:buf(xyz,'VEC3',5126,34962,true),NORMAL:buf(normals,'VEC3',5126,34962),JOINTS_0:buf(joints,'VEC4',5121,34962),WEIGHTS_0:buf(weights,'VEC4',5126,34962)};
  const rgb=Pavilion.paints[f][q].map(n=>n/255),metal=[3,14,15,16,17,22].includes(q),glow=[7,21,23].includes(q);
  primitives.push({attributes,indices:buf(tri,'SCALAR',5123,34963),material:materials.length});
  materials.push({name:pigments[q],doubleSided:true,normalTexture:metal?{index:0,scale:.36}:undefined,
   pbrMetallicRoughness:{baseColorFactor:[...rgb.map(n=>n**2.2),1],metallicFactor:metal?.62:.03,roughnessFactor:metal?.34:glow||q===19?.27:.72},
   emissiveFactor:rgb.map(n=>glow?n**2.2*.85:0)})
 }
 let skin={joints:nodes.map((_,i)=>i),inverseBindMatrices:buf(bind,'MAT4'),skeleton:0};
 for(let [anim,duration] of (m.style==='hall'?[['Idle',4]]:[['Idle',2.8],['Walk',1.26],['Cast',.96],['Technique',1.1],['Run',.78],['Stagger',.44],['Turn',1.26],['Windup',1.08],['Fall',.9]])){
  const poses=[],times=[],samplers=[],channels=[],n=24;
  for(let j=0;j<=n;j++){
   let u=j/n,tmp=[];times.push(u*duration);
   const stride=anim==='Walk'||anim==='Run', t=u*PI*(stride?4:2);
   Pavilion.animate(m,t,anim==='Turn'?sin(2*PI*u)*1.26:0,stride?(anim==='Run'?1:.83):0,anim==='Cast'?sin(PI*u)**4:anim==='Windup'?.58*sin(PI*u):0,anim==='Fall'?u:0,anim==='Run'?.14:0,tmp,anim==='Technique'?sin(PI*u):0,anim==='Stagger'?{impact:sin(PI*u)}:null);
   poses.push(tmp)
  }
  const input=buf(times,'SCALAR',5126,0,true);
  for(let i=0;i<m.bones.length;i++){
   for(let path of (i<2?['translation','rotation']:['rotation'])){
    let values=poses.map(p=>path==='translation'?p[i].slice(0,3):quat(...p[i].slice(3)));
    // Blend the final keys to the opening pose for cyclic clips.
    if(anim!=='Fall')for(let j=n-4;j<=n;j++){
     const a=(n-j)/5;
     values[j]=values[j].map((v,k)=>values[0][k]*(1-a)+v*a);
     if(path==='rotation'){const l=Math.hypot(...values[j]);values[j]=values[j].map(v=>v/l)}
    }
    const output=buf(values.flat(),path==='translation'?'VEC3':'VEC4');
    channels.push({sampler:samplers.push({input,output,interpolation:'LINEAR'})-1,target:{node:i,path}})
   }
  }animations.push({name:anim,channels,samplers})
 }
 const mesh=nodes.push({name,mesh:0,skin:0})-1;
 // Only the rig carries the basis transform so even simple glTF viewers show an upright model.
 const root=nodes.push({name:'Zup_to_Yup',children:[0],rotation:quat(-PI/2,0,0),scale:[.035,.035,.035]})-1;
 const png=fs.readFileSync('dist/v51/pbr/die.png'), idx=views.push({buffer:0,byteOffset:bytes,byteLength:png.length})-1;
 const normal=pad(png);blocks.push(normal);bytes+=normal.length;
 let doc={textures:[{source:0}],images:[{bufferView:idx,mimeType:'image/png'}],asset:{version:'2.0',generator:'Tianqing / Pavilion v41'},scene:0,scenes:[{nodes:[root,mesh]}],nodes,meshes:[{name,primitives}],skins:[skin],materials,animations,buffers:[{byteLength:bytes}],bufferViews:views,accessors:acc};
 let json=pad(Buffer.from(JSON.stringify(doc)),32),len=28+json.length+bytes;
 let head=Buffer.alloc(20),bh=Buffer.alloc(8);
 [0x46546c67,2,len,json.length,0x4e4f534a].forEach((v,i)=>head.writeUInt32LE(v,i*4));bh.writeUInt32LE(bytes);bh.writeUInt32LE(0x004e4942,4);
 let file=Buffer.concat([head,json,bh,...blocks]);assert.equal(file.length,len);
 let dir='models/'+teams[f];fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/'+String(k).padStart(2,'0')+'_'+name+'.glb',file);
 return [teams[f],name,k,m.style,m.bones.length,m.rig.length,m.faces.length/4,animations.length]
}
let rows=[];for(let f=0;f<3;f++)for(let k of [...recruits,4,...builds])rows.push(exportModel(f,k));
fs.writeFileSync('models/索引.csv','\uFEFF阵营,名称,编号,骨架,骨骼数,顶点数,三角形数,动作数\r\n'+rows.map(d=>d.join(',')).join('\r\n'));
console.log('GLB',rows.length,'models',rows.reduce((n,x)=>n+x[6],0),'triangles');
