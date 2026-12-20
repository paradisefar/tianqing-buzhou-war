'use strict';
// TQE crowd path. Keep the authored WebGL terrain & its baked material shader.
// Export the cached static depth once on camera changes, never read pixels into JS.
// Close views, camera transitions and device loss route back to the GL rig.
function Battalion5(T,renderer,camera){
 const opts=new URLSearchParams(location.search);
 const canvasGPU=document.createElement('canvas');canvasGPU.className='field3D';canvasGPU.hidden=true;
 canvasGPU.setAttribute('aria-hidden','true');renderer.domElement.after(canvasGPU);
 let active=null,disabled=false,depthQuad=null;
 function hide(){
  TQE5.mode='WebGL2';canvasGPU.hidden=true
 }
 function lost(error){
  disabled=true;active=null;TQE5.gpuReady=false;hide();
  if(error)console.warn('TQE WebGPU fallback',error.message||String(error))
 }
 const code=`
 struct Scene { vp:mat4x4f, eye:vec4f, counts:vec4u }
 struct Body { model:mat4x4f, pose:vec4f, group:vec4u }
 struct Draw { indices:u32, count:atomic<u32>, first:u32, base:i32, start:u32 }
 struct Bone { x:vec4f,y:vec4f,z:vec4f }
 @group(0) @binding(0) var<uniform> s:Scene;
 @group(0) @binding(1) var<storage,read> army:array<Body>;
 @group(0) @binding(2) var<storage,read> bones:array<Bone>;
 @group(0) @binding(3) var terrain:texture_2d<f32>;
 @group(0) @binding(4) var<storage,read_write> draws:array<Draw>;
 @group(0) @binding(5) var<storage,read_write> live:array<u32>;
 @compute @workgroup_size(64) fn selectUnits(@builtin(global_invocation_id) t:vec3u) {
  let i=t.x;if(i>=s.counts.x){return;}
  let u=army[i];let pos=s.vp*u.model[3];
  let margin=110.*length(u.model[0].xyz)*vec2f(length(s.vp[0].xyz),length(s.vp[2].xyz));
  if(any(abs(pos.xy)>vec2f(1.)+max(margin,vec2f(.33)))){return;}
  let index=atomicAdd(&draws[u.group.x].count,1u);
  live[u.group.y+index]=i;
 }
 struct Vertex { @builtin(position) clip:vec4f, @location(0) color:vec3f }
 @vertex fn vert(@location(0) pos:vec3f,@location(1) normal:vec3f,@location(2) dye:vec3f,
                 @location(3) surf:vec4f,@location(4) i:u32)->Vertex{
  let body=army[i];let data=body.pose;
  let bone=bones[u32(surf.x+data.x)];
  let v=vec4f(pos,1.);
  let p=vec3f(dot(bone.x,v),min(data.y,dot(bone.z,v)),dot(bone.y,v));
  let n=normalize((body.model*vec4f(dot(bone.x.xyz,normal),dot(bone.z.xyz,normal),dot(bone.y.xyz,normal),0.)).xyz);
  let light=vec3f(-.55,.77,-.32);
  let key=max(0.,dot(light,n));
  let spec=pow(max(0.,dot(n,normalize(light+s.eye.xyz))),13.);
  let accent=select(vec3f(.12,.95,.67),vec3f(.89,.074,.028),data.z<0.);
  let color=dye*(vec3f(.51,.56,.61)+key*vec3f(.91,.8,.69)+surf.w*.46)
       +vec3f(1.,.87,.61)*spec*(.1+.54*surf.z)+accent*abs(data.z)*.093+data.w*vec3f(.39,.23,.1);
  let clip=s.vp*body.model*vec4f(p,1.);
  return Vertex(vec4f(clip.xy,clip.z*.5+.5,1.),color);
 }
 @fragment fn frag(f:Vertex)->@location(0) vec4f{
  let sample=textureLoad(terrain,vec2i(f.clip.xy),0).rg;
  let limit=dot(sample,vec2f(65280.,255.))/65535.;
  if(f.clip.z>limit+.000028){discard;}
  let c=max(vec3f(0.),f.color);
  let srgb=select(1.055*pow(c,vec3f(1./2.4))-.055,c*12.92,c<=vec3f(.0031308));
  return vec4f(srgb,1.);
 }`;
 async function boot(){
  if(opts.get('gpu')==='0'||!navigator.gpu)return;
  const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter||adapter.info?.isFallbackAdapter&&!globalThis.TQ_TEST_WEBGPU)return;
  const device=await adapter.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat();
  device.lost.then(lost);device.addEventListener('uncapturederror',e=>lost(e.error));
  const shader=device.createShaderModule({code});
  const errors=(await shader.getCompilationInfo()).messages.filter(e=>e.type==='error');
  if(errors.length)throw Error(errors.map(e=>e.lineNum+': '+e.message).join(', '));
  const inputs=[12,12,12,16,4].map((arrayStride,i)=>({arrayStride,stepMode:i===4?'instance':'vertex',attributes:[{offset:0,shaderLocation:i,format:i===4?'uint32':i===3?'float32x4':'float32x3'}]}));
  const [compute,pipe]=await Promise.all([
   device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'selectUnits'}}),
   device.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'vert',buffers:inputs},fragment:{module:shader,entryPoint:'frag',targets:[{format}]},primitive:{topology:'triangle-list'},multisample:{count:4},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}})
  ]);
  const out=canvasGPU.getContext('webgpu');out.configure({device,format,alphaMode:'premultiplied'});
  const B=GPUBufferUsage,U=GPUTextureUsage,max=4096;
  const meshCache=new Map();
  function alloc(size,usage){return device.createBuffer({size:(size+3)&~3,usage:usage|B.COPY_DST})}
  function mesh(g){
   if(meshCache.has(g))return meshCache.get(g);
   function store(a,u){
    const buf=alloc(a.byteLength,u);
    if(a.byteLength%4){const pad=new Uint8Array(buf.size);pad.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));device.queue.writeBuffer(buf,0,pad)}
    else device.queue.writeBuffer(buf,0,a);
    return buf
   }
   const buffers=['position','normal','color','surface'].map(k=>store(g.attributes[k].array,B.VERTEX));
   const index=store(g.index.array,B.INDEX);
   const result={buffers,index,type:g.index.array.BYTES_PER_ELEMENT===2?'uint16':'uint32'};
   meshCache.set(g,result);
   g.addEventListener('dispose',()=>{meshCache.delete(g);for(const b of buffers)b.destroy();index.destroy()});
   return result
  }
  const globals=new Float32Array(24),ids=new Uint32Array(globals.buffer),mat=new T.Matrix4();
  const uniforms=alloc(96,B.UNIFORM),bodies=alloc(max*96,B.STORAGE),bones=alloc(48*98304,B.STORAGE);
  const indirect=alloc(256*20,B.INDIRECT|B.STORAGE),visible=alloc(max*4,B.VERTEX|B.STORAGE);
  const body=new Float32Array(max*24),words=new Uint32Array(body.buffer),draws=new Uint32Array(256*5);
  const bind=(pipeline,pairs)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:pairs.map(([binding,buffer])=>({binding,resource:buffer instanceof GPUBuffer?{buffer}:buffer}))});
  const cb=bind(compute,[[0,uniforms],[1,bodies],[4,indirect],[5,visible]]);
  let tex,depth,color,group;
  function capture(target,depthImage){
   const w=target.width,h=target.height;
   if(!tex||w!==canvasGPU.width||h!==canvasGPU.height){
    canvasGPU.width=w;canvasGPU.height=h;
    color?.destroy();depth?.destroy();tex?.destroy();
    const make=(format,usage,sampleCount)=>device.createTexture({size:[w,h],format,usage,sampleCount});
    color=make(format,U.RENDER_ATTACHMENT,4);depth=make('depth24plus',U.RENDER_ATTACHMENT,4);
    tex=make('rgba8unorm',U.RENDER_ATTACHMENT|U.COPY_DST|U.TEXTURE_BINDING,1);
    group=bind(pipe,[[0,uniforms],[1,bodies],[2,bones],[3,tex.createView()]])
   }
   device.queue.copyExternalImageToTexture({source:depthImage},{texture:tex},[w,h])
  }
  function draw(units){
   const {batches,atlas,occupied}=units.resources();
   const list=[];let count=0,triangles=0;
   if(!group||occupied>98304||batches.size>256)return false;
   draws.fill(0);
   for(const {obj,geometry:g} of batches.values()){
    if(!obj.count)continue;
    const groupID=list.length,offset=count;
    if(offset+obj.count>max)return false;
    const mt=obj.instanceMatrix.array,attr=g.attributes.company.array;
    for(let j=0;j<obj.count;j++,count++){
     const k=count*24;
     for(let m=0;m<16;m++)body[k+m]=mt[j*16+m];
     for(let m=0;m<4;m++)body[k+16+m]=attr[j*4+m];
     words[k+20]=groupID;words[k+21]=offset
    }
    draws[groupID*5]=g.index.count;
    list.push({obj,m:mesh(g),offset});
    triangles+=g.index.count*obj.count/3
   }
   if(!count)return false;
   camera.updateMatrixWorld();
   mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   globals.set(mat.elements);const e=camera.matrixWorldInverse.elements;
   globals.set([e[2],e[6],e[10]],16);ids[20]=count;
   const q=device.queue;
   q.writeBuffer(uniforms,0,globals);q.writeBuffer(bodies,0,body,0,count*24);
   q.writeBuffer(bones,0,atlas,0,occupied*12);q.writeBuffer(indirect,0,draws,0,list.length*5);
   const enc=device.createCommandEncoder(),pick=enc.beginComputePass();
   pick.setPipeline(compute);pick.setBindGroup(0,cb);pick.dispatchWorkgroups(Math.ceil(count/64));pick.end();
   const pass=enc.beginRenderPass({colorAttachments:[{view:color.createView(),resolveTarget:out.getCurrentTexture().createView(),loadOp:'clear',clearValue:[0,0,0,0],storeOp:'discard'}],depthStencilAttachment:{view:depth.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}});
   pass.setPipeline(pipe);pass.setBindGroup(0,group);
   list.forEach(({m,offset},i)=>{
    m.buffers.forEach((b,j)=>pass.setVertexBuffer(j,b));
    pass.setVertexBuffer(4,visible,offset*4);pass.setIndexBuffer(m.index,m.type);
    pass.drawIndexedIndirect(indirect,i*20)
   });
   pass.end();q.submit([enc.finish()]);
   for(const {obj} of list)obj.visible=false;
   renderer.info.render.calls+=list.length;renderer.info.render.triangles+=triangles;
   TQE5.mode='WebGPU + GL';canvasGPU.hidden=false;return true
  }
  if(!disabled){active={capture,draw};TQE5.gpuReady=true}
 }
 boot().catch(lost);
 function take(target){
  if(!active)return;
  try{
   if(!depthQuad)depthQuad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{elevation:{value:null}},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform highp sampler2D elevation;
    void main(){float d=floor(texelFetch(elevation,ivec2(gl_FragCoord.xy),0).r*65535.+.5);
     gl_FragColor=vec4(floor(d/256.),mod(d,256.),0.,255.)/255.;}`
   }));
   depthQuad.frustumCulled=false;
   depthQuad.material.uniforms.elevation.value=target.depthTexture;
   camera.layers.enableAll();renderer.render(depthQuad,camera);camera.layers.set(1);
   active.capture(target,renderer.domElement)
  }catch(e){lost(e)}
 }
 return {hide,take,eligible(units){
   const l=units.stat.levels;
   return !!(active&&l[0]+l[1]+l[2]===0&&l[3]+l[4]>=100)
 },draw(units){try{if(!active?.draw(units))hide()}catch(e){lost(e)}}}
}
