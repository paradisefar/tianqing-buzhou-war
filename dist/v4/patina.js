'use strict';
// One material library shared across maps. Keep neutral inputs bound during
// streaming, on a lost worker or when the user's WebGL implementation lacks compressed textures.
const Patina=(()=>{
 const T=THREE,files=['moor','silt','stone'],textures={},tasks=[];
 let revision=0,started=false,loaded=0,failed=0;
 function neutral(r,g,b){
  const tex=new T.DataTexture(Uint8Array.of(r,g,b,255),1,1);
  tex.needsUpdate=true;return {value:tex}
 }
 function repeat(tex){
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=2;tex.needsUpdate=true;return tex
 }
 const relief=neutral(128,128,255);
 new T.TextureLoader().load('pbr/twin.png',tex=>{relief.value.dispose();relief.value=repeat(tex);revision++});
 for(const id of files){
  textures[id+'Color']=neutral(143,143,143);
  textures[id+'Normal']=neutral(128,128,255);textures[id+'Arm']=neutral(255,220,0)
 }
 function stream(renderer){
  if(started)return;
  started=true;
  if(typeof TQTextures==='undefined'||location.protocol==='file:')return;
  const loader=new TQTextures.KTX2Loader().setTranscoderPath('pbr/').setWorkerLimit(2).detectSupport(renderer);
  for(const part of ['Color','Normal','Arm'])for(const id of files){
   const key=id+part;
   const job=loader.loadAsync('pbr/'+id+'-'+part.toLowerCase()+'.ktx2').then(tex=>{
    tex.colorSpace=part==='Color'?T.SRGBColorSpace:T.NoColorSpace;
    const old=textures[key].value;
    textures[key].value=repeat(tex);old.dispose();loaded++;revision++
   }).catch(e=>{console.warn('Texture fallback',key,e.message);failed++});
   tasks.push(job)
  }
  Promise.all(tasks).then(()=>loader.dispose())
 }
 // Linear HDR environment, sampled from two warm softboxes, a cold strip
 // light and a shaded lower hemisphere. PMREM builds the roughness mip chain.
 function studio(t,renderer,scene){
  const data=new Float32Array(256*128*4);
  for(let j=0,i=0;j<128;j++)for(let k=0;k<256;k++){
   const a=k/256*2*Math.PI,b=(j/128-.5)*Math.PI;
   const x=Math.cos(a)*Math.cos(b),y=Math.sin(b),z=Math.sin(a)*Math.cos(b);
   const key=6*Math.pow(Math.max(0,.66*x+.57*y+.48*z),26);
   const fill=4.6*Math.pow(Math.max(0,-.77*x+.26*y-.58*z),14);
   const sky=.053+.29*Math.max(0,y);
   data[i++]=sky+key+.56*fill;data[i++]=sky+key*.78+.79*fill;
   data[i++]=sky*1.18+key*.49+fill;data[i++]=1;
  }
  const hdr=new t.DataTexture(data,256,128,t.RGBAFormat,t.FloatType);
  hdr.mapping=t.EquirectangularReflectionMapping;hdr.needsUpdate=true;
  const filter=new t.PMREMGenerator(renderer);
  scene.environment=filter.fromEquirectangular(hdr).texture;
  hdr.dispose();filter.dispose();
  renderer.toneMapping=t.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 }
 function soil(shader,map){
  Object.assign(shader.uniforms,textures,{climate:{value:map}});
  shader.fragmentShader='uniform sampler2D moorColor,moorNormal,moorArm,siltColor,siltNormal,siltArm; uniform int climate;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rockFactors.g*.86+.08,.32,1.);')
   .replace('float earth=',`
    vec2 uv1=groundUV/322.+.018*crags.gb;
    vec2 uv2=mat2(.8,.6,-.6,.8)*groundUV/192.+.015*pebble.rg;
    float dry=smoothstep(.15,.8,crags.r*1.42+pebble.r*.57-.59+(albedo.r-albedo.g)*2.);
    if(climate==2||climate==4||climate==6)dry=max(.62,dry);
    vec3 scree=mix(texture2D(moorColor,uv1).rgb,texture2D(siltColor,uv2).rgb,dry);
    vec3 rockFactors=mix(texture2D(moorArm,uv1).rgb,texture2D(siltArm,uv2).rgb,dry);
    vec2 landNormal=mix(texture2D(moorNormal,uv1).xy,texture2D(siltNormal,uv2).xy,dry)-.5;
    albedo*=clamp(mix(vec3(.27),scree,.85)*3.68,.28,2.36)*mix(.47,1.,rockFactors.r);
    float earth=`)
   .replace('grains*.18','landNormal*.95+grains*.12');
 }
 function cliff(shader){
  Object.assign(shader.uniforms,textures);
  shader.fragmentShader='uniform sampler2D stoneColor,stoneNormal,stoneArm;\n'+shader.fragmentShader
   .replace('float erosion=',`
    vec2 strata=(cliff.xz+cliff.y*vec2(.84,-.57))/123.;
    vec3 basalt=texture2D(stoneColor,strata).rgb;
    vec3 strataArm=texture2D(stoneArm,strata).rgb;
    vec2 rockN=texture2D(stoneNormal,strata).rg-.5;
    diffuseColor.rgb*=clamp((basalt+.061)*3.75,.43,2.1)*mix(.62,1.,strataArm.r);
    float erosion=`)
   .replace('(rough.gb+cracks.bg-1.)*.48','rockN*.76+(rough.gb+cracks.bg-1.)*.31')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(strataArm.g,.3,.98);')
 }
 return {soil,cliff,relief,stream,studio,get revision(){return revision},get status(){return {loaded,failed}},ready:()=>Promise.all(tasks)}
})();
