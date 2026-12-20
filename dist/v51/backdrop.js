'use strict';
// Cache the opaque, stationary landscape at native render resolution. Restore depth
// as well as colour so moving actors still disappear behind cliffs and rooftops.
function backdrop(T,renderer,cam){
 let target,stamp='',age=0,prevGame,quad,frames=0,settled=0,shadowFrame=0,priorCount=-1;
 const caps=renderer.capabilities,gpu=Battalion5(T,renderer,cam);let exported=false;
 function allocate(w,h){
  if(!target){
   const depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
   target=new T.WebGLRenderTarget(w,h,{depthTexture,colorSpace:T.SRGBColorSpace,
    samples:Math.min(4,caps.maxSamples),magFilter:T.NearestFilter,minFilter:T.NearestFilter});
   quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{ground:{value:target.texture},elevation:{value:depthTexture}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D ground;uniform highp sampler2D elevation;
     void main(){
      ivec2 uv=ivec2(gl_FragCoord.xy);
      gl_FragColor=texelFetch(ground,uv,0);
      gl_FragDepth=texelFetch(elevation,uv,0).r;
      #include <colorspace_fragment>
     }`,
    depthFunc:T.AlwaysDepth
   }));
   quad.frustumCulled=false;quad.renderOrder=-10000;
  }else if(target.width!==w||target.height!==h){
   target.setSize(w,h);quad.material.uniforms.elevation.value=target.depthTexture;
  }
 }
 function prepare(scene,water){
  stamp='';settled=0;
  scene.traverse(o=>{
   if(o.isLight)o.layers.enableAll();
   if(o.isMesh&&o!==water&&!o.material.transparent)o.layers.set(1)
  });
 }
 function draw(scene,v,changed,visible,units){
  const w=renderer.domElement.width,h=renderer.domElement.height;
  const key=[v.x,v.y,v.sx,orbit,tilt,w,h,low,Patina.revision].join('/');
  const invalidate=prevGame!==game||stamp!==key||changed;
  if(invalidate){prevGame=game;stamp=key;settled=0}
  // Avoid an extra pass when panning, inspecting a unit, or using a very large framebuffer.
  const cache=caps.isWebGL2&&w*h<=3000000&&visible>=48&&!savedLens&&++settled>=2;
  renderer.shadowMap.autoUpdate=false;
  if(!cache){
   gpu.hide();exported=false;
   if(visible<48||savedLens)settled=0;
   const restore=!!quad?.visible;
   if(quad)quad.visible=false;
   cam.layers.enableAll();
   // While stationary update distant cast shadows every third frame. Contact
   // shadows still follow each unit, and visibility/camera changes refresh immediately.
   renderer.shadowMap.needsUpdate=!low&&(restore||invalidate||visible!==priorCount||savedLens!==null||++shadowFrame>=3);
   if(renderer.shadowMap.needsUpdate)shadowFrame=0;
   priorCount=visible;
   renderer.render(scene,cam);return
  }
  const native=gpu.eligible(units);
  if(settled===2||frames>=(10+TQE5.load*3)&&!native&&game.time-age>=.2||game.time<age){
   exported=false;
   allocate(w,h);
   if(quad.parent!==scene)scene.add(quad);
   cam.layers.set(1);renderer.setRenderTarget(target);
   renderer.shadowMap.needsUpdate=!low;
   renderer.render(scene,cam);
   renderer.setRenderTarget(null);
   frames=0;age=game.time
  }
  if(native){if(!exported){gpu.take(target);exported=true}gpu.draw(units)}else gpu.hide();
  ++frames;quad.visible=true;cam.layers.set(0);
  renderer.render(scene,cam)
 }
 return {draw,prepare,detach(){quad?.removeFromParent()}}
}
