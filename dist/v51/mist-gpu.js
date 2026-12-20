'use strict';
// WebGPU: stamp all sources of sight with one instanced draw. The authority
// still filters enemies. An unavailable or lost device uses the cached 2D mask.
const MistGPU=(()=>{
 let rain,layer,pass,booted=false,warning=false;
 function fallback(){pass=null;layer?.remove();warning=true}
 async function boot(){
  try{
   const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
   if(!adapter||adapter.info?.isFallbackAdapter&&!globalThis.TQ_TEST_WEBGPU)return;
   const device=await adapter.requestDevice();
   device.lost.then(fallback);device.addEventListener('uncapturederror',fallback);
   const format=navigator.gpu.getPreferredCanvasFormat();
   const code=`
    struct View{centre:vec2f, extent:vec2f, rotation:vec2f, pitch:f32, pad:f32}
    @group(0) @binding(0) var<uniform> v:View;
    struct Vertex { @builtin(position) position:vec4f, @location(0) uv:vec2f, @location(1) @interpolate(flat) base:u32 }
    @vertex fn vs(@builtin(vertex_index) i:u32, @builtin(instance_index) j:u32, @location(0) source:vec4f)->Vertex{
      let uv=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
      let w=source.xy+uv*source.zw-v.centre;
      let t=vec2f(dot(w,v.rotation*vec2f(1.,-1.)),dot(w,v.rotation.yx));
      return Vertex(vec4f(t*vec2f(2.,-2.*v.pitch)/v.extent,0.,1.),uv,j);
    }
    @fragment fn fs(a:Vertex)->@location(0) vec4f{
      if(a.base==0u){return vec4f(vec3f(4.,23.,34.)/255.*.67,.67);}
      return vec4f(0.,0.,0.,1.-clamp((length(a.uv)*1.08-.73)/.35,0.,1.));
    }`;
   const module=device.createShaderModule({code});
   // First put the map colour on a clear canvas, then subtract visibility.
   const blend={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'};
   function make(clear){
    const part=clear?{...blend,srcFactor:'zero'}:blend;
    return device.createRenderPipelineAsync({layout:'auto',
     vertex:{module,entryPoint:'vs',buffers:[{arrayStride:16,stepMode:'instance',attributes:[{format:'float32x4',offset:0,shaderLocation:0}]}]},
     primitive:{topology:'triangle-strip'},
     fragment:{module,entryPoint:'fs',targets:[{format,blend:{color:part,alpha:part}}]}
    })
   }
   const pipes=await Promise.all([make(false),make(true)]);
   const sources=new Float32Array(4096*4),viewData=new Float32Array(8);
   const instances=device.createBuffer({size:sources.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
   const uniform=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
   const sets=pipes.map(p=>device.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}}]}));
   rain=await weatherPass(device,format);
   if(warning)return;
   layer=document.createElement('canvas');layer.className='field3D';layer.hidden=true;layer.setAttribute('aria-hidden','true');
   canvas.before(layer);
   const ctx=layer.getContext('webgpu');ctx.configure({device,format,alphaMode:'premultiplied'});
   let ref,key;
   pass=(list,v,enabled)=>{
    if(list.length>=4096){layer.hidden=true;return false}
    layer.hidden=false;
    const stamp=[low,enabled,v.x,v.y,v.w,v.h,v.sx,orbit,tilt].join('/');
    if(low&&key===stamp&&list===ref&&enabled)return true;
    if(layer.width!==v.w||layer.height!==v.h){layer.width=v.w;layer.height=v.h}
    key=stamp;
    if(ref!==list){
     ref=list;sources.set([W/2,H/2,W/2,H/2]);let i=4;
     for(const b of list){sources[i++]=b.x;sources[i++]=b.y;sources[i++]=b.r*1.08;sources[i++]=b.r*1.08}
     device.queue.writeBuffer(instances,0,sources,0,i)
    }
    viewData.set([v.x,v.y,v.w/v.sx,v.h/v.sx,Math.cos(orbit),Math.sin(orbit),Math.sin(tilt),0]);
    device.queue.writeBuffer(uniform,0,viewData);
    const enc=device.createCommandEncoder();
    const p=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]});
    p.setVertexBuffer(0,instances);
    if(enabled)for(let i=0;i<2;i++){p.setPipeline(pipes[i]);p.setBindGroup(0,sets[i]);p.draw(4,i?list.length:1,0,i)}
    if(!low)rain(p,v);
    p.end();device.queue.submit([enc.finish()]);return true
   }
  }catch{fallback()}
 }
 return {get sparks(){return rain?.count||0},get available(){return !!pass},draw(enabled,list,v){
  if(!booted){booted=true;boot()}
  if(!pass||low&&!enabled){if(layer)layer.hidden=true;return false}
  try{return pass(list,v,enabled)}catch{fallback();return false}
 }}
})();
