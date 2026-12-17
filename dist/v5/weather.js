'use strict';
// Screen-facing quads with trajectory interpolation in WGSL. Only visible
// hits receive an emitter. The simulation never needs to read anything back.
async function weatherPass(device,format){
 const shader=device.createShaderModule({code:`
 struct Vertex {@builtin(position) position: vec4f, @location(0) uv: vec2f, @location(1) color: vec4f}
 fn hash(i:f32)->f32 { return fract(sin(i*27.19+73.18)*21759.137); }
 @vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32,
 @location(0) source:vec4f, @location(1) params:vec4f)->Vertex{
  let quad=vec2f(f32(v&1u),f32(v>>1u))*2.-1.;
  let i=f32(id)+source.w;
  let life=params.w;
  let el=hash(i+273.);
  var rad=el*6.283185;
  var age=source.z;
  let extent=params.xy;
  var center=source.xy;
  var tint=vec3f(1.,.57,.22);
  var opacity=.88;
  var len=2.8;
  var width=1.36;
  if(life<0.){
   let clock=params.z;
   let wind=.026+el*.032;
   let seed=hash(i*5.12);
   center=fract(vec2f(seed+wind*clock+.017*sin(clock+rad),hash(i*1.65)+life*clock*(.69+seed)));
   let g=hash(i*.47);
   rad=1.72+life*2.+.55*sin(rad+clock);
   tint=mix(vec3f(.43,.76,1.),vec3f(1.,.58,.21),age);
   if(age>1.){tint=vec3f(1.,.63,.72);}
   opacity=.32*pow(.51+.49*sin(rad+clock*1.84),2.);
   len=2.+5.*g; width=.81+1.73*g;
  }else{
   let d=age*(1.-.5*age)*(23.+hash(i*7.9)*74.)*params.z;
   center+=extent*vec2f(cos(rad)*d,sin(rad)*d*.61+31.*age*age-18.*age);
   opacity*=max(0.,1.-age*age);
   tint=mix(vec3f(.26,.96,.97),tint,life);
   len=(2.+hash(i*9.3)*5.)*(1.-age*.64);
  }
  let axis=vec2f(cos(rad),sin(rad));
  let p=center+extent*(quad.x*len*axis+quad.y*width*vec2f(-axis.y,axis.x));
  return Vertex(vec4f(p*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),quad,vec4f(tint,opacity));
 }
 @fragment fn fs(p:Vertex)->@location(0) vec4f {
  let s=max(0.,1.-dot(p.uv,p.uv));
  let a=p.color.w*s*s;
  return vec4f(p.color.xyz*a,a);
 }`});
 const blend={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'};
 const pipeline=await device.createRenderPipelineAsync({layout:'auto',
  vertex:{module:shader,entryPoint:'vs',buffers:[{arrayStride:32,stepMode:'instance',attributes:[
   {shaderLocation:0,offset:0,format:'float32x4'},{shaderLocation:1,offset:16,format:'float32x4'}]}]},
  fragment:{module:shader,entryPoint:'fs',targets:[{format,blend:{color:blend,alpha:blend}}]},
  primitive:{topology:'triangle-strip'}});
 const data=new Float32Array(4096*8),gpu=device.createBuffer({size:data.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.VERTEX});
 function draw(pass,v){
  let n=0;
  function add(count,x,y,age,seed,scale,heat){
   for(let i=0;i<count&&n<4096;i++){
    const j=n++*8;
    data[j]=x/v.w;data[j+1]=y/v.h;data[j+2]=age;data[j+3]=seed;
    data[j+4]=1/v.w;data[j+5]=1/v.h;data[j+6]=scale;data[j+7]=heat
   }
  }
  const m=game.map;
  add(game.flood?260:82,0,0,m===5?2:[2,4,6].includes(m)?1:.16,137,Motion.time,[2,4].includes(m)?-.047:-.022);
  // Short trails on active fields use the same instance buffer as weather.
  for(const z of game.fields){
   if(n>=3264)break;
   if(z.s!==me&&!wide&&(z.private||!game.visible(me,z)))continue;
   const burst=z.tag==='落石'||z.tag==='画潮'||z.tag==='划昼'||z.tag==='甘霖移庭'||z.tag==='潮痕';
   if(!burst)continue;
   const a=project(z,8);
   if(a.x<0||a.y<0||a.x>v.w||a.y>v.h)continue;
   const age=Math.min(1,Motion.age(z.from)/.8);
   if(age<1)add(22,a.x,a.y,age,z.id*271,Math.min(1.9,v.sx*1.25),z.tag==='落石'?1:0);
  }
  for(const a of game.people){
   if(n>=4096)break;
   if(a.carrier||!a.hit||!wide&&!game.sees(me,a))continue;
   const p=project(a,lift(a)+a.w*.64),k=Motion.age(game.frame-Math.round((.15-a.hit)/DT))/.43;
   if(k>=1||p.x<0||p.x>v.w||p.y<0||p.y>v.h)continue;
   add(TQE5.load===2&&v.sx<.8?8:12,p.x,p.y,k,a.id,Math.min(1.4,v.sx),a.s===me?1:0)
  }
  device.queue.writeBuffer(gpu,0,data,0,n*8);
  pass.setPipeline(pipeline);pass.setVertexBuffer(0,gpu);pass.draw(4,n);draw.count=n
 }
 return draw
}
