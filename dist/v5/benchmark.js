'use strict';
// Fixed camera, interleaved mixed armies on the central crossing. This fixture bypasses supply limits.
function populate(g,n){
 const cols=Math.ceil(Math.sqrt(n*1.55)),rows=Math.ceil(n/cols);
 const classes=[1,2,3,6,1,7,8,2];
 for(let j=0;j<n;j++){
  const s=j%2, x=2160+(j%cols-(cols-1)*.5)*30, y=1350+(Math.floor(j/cols)-(rows-1)*.5)*29;
  const u=g.add(s,classes[(j>>1)%classes.length],x,y);
  u.mode='march';u.goal={x:x+(s?-95:95),y};
 }
 g.vision()
}
if(typeof module==='object')module.exports={populate};
else (()=>{
 const counts=[100,200,400,500,800,1000],params=new URLSearchParams(location.search);
 const homeURL=()=>location.pathname;
 function choose(){
  showDialog('bench','团战性能测试','<p class="lore">昆仑隘 · 两军交锋 · 预热 3 秒，采样 15 秒<br>固定画质和镜头。请选择双方合计的初始兵力。</p>'+
   '<div class="benchCounts">'+counts.map(n=>'<button class="ghost" data-army="'+n+'">'+n+' 人</button>').join('')+'</div>',true);
  for(const b of document.querySelectorAll('[data-army]'))b.onclick=()=>location.search='?stress='+b.dataset.army
 }
 $('benchOpen').onclick=choose;
 const n=Number(params.get('stress'));
 if(!counts.includes(n)||location.hash)return;
 let stopped=false;
 function run(){
  if(params.get('full')==='1')Object.assign($('world').style,{position:'fixed',inset:'0',width:'100vw',height:'100vh'});
  mapID=1;faction=0;opponent=1;startGame();dialog='bench';
  game=new War(0,1,()=>{},3232,1,1,0,false);populate(game,n);pick([]);
  view.z=Math.min(1.04,19/Math.sqrt(n),view.w/(Math.ceil(Math.sqrt(n*1.55))*34),view.h/(Math.ceil(Math.sqrt(n/1.55))*29));center(2160,1350);wide=false;
  // Simulate a sustained battle; high HP avoids a deceptively cheap last half.
  for(const u of game.people)if(!u.structure&&u.k){u.hp*=12;u.max*=12}
  const bar=document.createElement('div');bar.id='benchBar';
  bar.innerHTML='<strong>昆仑隘　'+n+' 人</strong><span id="benchTime">正在预热</span><button>退出测试</button>';
  document.body.append(bar);bar.querySelector('button').onclick=()=>location.replace(homeURL());
  $('play').inert=true;$('hint').hidden=true;
  $('meterButton').click();
  const history=[],visible=[],triangles=[],calls=[],steps=[];
  let ready=false;
  Promise.race([Patina.ready(),new Promise(ok=>setTimeout(ok,15000))]).then(()=>{ready=true});
  let previous=0,elapsed=0,acc=0,clockAt=0,first=true;
  function frame(now){
   if(stopped)return;
   if(document.hidden||!ready){previous=0;requestAnimationFrame(frame);return}
   const dt=previous?now-previous:0;previous=now;
   if(elapsed>=3000&&dt>0){
    history.push(dt);
    visible.push(world.stats?.levels.reduce((a,b)=>a+b,0)||0);
    // Battalion5 accounts for indirect draws in renderer.info once.
    triangles.push(world.renderer?.info.render.triangles||0);
    calls.push(world.renderer?.info.render.calls||0)
   }
   elapsed+=dt;acc+=Math.min(200,dt);
   if(first&&elapsed>=3000){first=false;Meter.reset()}
   Motion.step(dt/1000);Meter.frame(now);
   while(acc>=200){acc-=200;const t=performance.now();game.tick(0);if(!first){const ms=performance.now()-t;steps.push(ms);TQE5.sample(ms)}}
   render();Meter.end();
   if(now>=clockAt){
    refresh();
    $('benchTime').textContent=elapsed<3000?'正在预热':'采样剩余 '+Math.max(0,Math.ceil((18000-elapsed)/1000))+' 秒';
    clockAt=now+250
   }
   if(elapsed<18000||history.length<3){requestAnimationFrame(frame);return}
   stopped=true;bar.remove();$('play').inert=false;
   const values=history.slice().sort((a,b)=>a-b),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
   const sorted=steps.slice().sort((a,b)=>a-b);
   const result={version:'5.0-alpha.1',engine:TQE5.stats(),route:location.pathname,simSamples:steps.length,elapsedMs:Math.round(values.reduce((x,y)=>x+y,0)),p95:+values[Math.ceil(.95*values.length)-1].toFixed(2),units:n,visible:Math.round(mean(visible)),drawCalls:Math.round(mean(calls)),triangles:Math.round(mean(triangles)),
    msSimulationP95:+(sorted[Math.ceil(sorted.length*.95)-1]||0).toFixed(2),
    webgpu:MistGPU.available,pbr:Patina.status,quality:low?'low':'high',frames:values.length,fps:+(1000/mean(values)).toFixed(1),p99:+values[Math.ceil(.99*values.length)-1].toFixed(2),
    low:+(1000/mean(values.slice(-Math.ceil(.01*values.length)))).toFixed(1)};
   window.TQ_RESULT=result;
   const gl=world.renderer?.domElement;
   const res=gl?gl.width+' × '+gl.height:'兼容 2D';
   result.resolution=res;
   result.stable60=result.frames<100?null:values[Math.ceil(.99*values.length)-1]<=1000/60&&mean(values)<=1000/60;
   result.intervalsMS=history.map(v=>+v.toFixed(2));
   result.simulationMS=steps.map(v=>+v.toFixed(3));
   result.hardware=world.renderer?.getContext().getParameter(world.renderer.getContext().RENDERER);
   result.profile={width:view.w,height:view.h,qualityScale:Meter.scale,wasm:!!globalThis.TQKernel?.solve};
   showDialog('bench','昆仑隘 · '+n+'人','<p class="lore">'+(low?'低画质':'高画质')+'　·　战场 '+res+'　·　'+result.frames+' 帧</p>'+
    '<div class="benchResult"><div><strong>'+result.fps+'</strong>平均 FPS</div><div><strong>'+(values.length<100?'—':result.low)+'</strong>1% Low</div><div><strong>'+result.p99+'</strong>P99 毫秒</div></div>'+
    '<p class="lore">'+(values.length<100?'样本不足 100 帧，暂不显示 1% Low。':result.stable60?'99% 的帧间隔不超过 16.7 毫秒。':'长帧超过 16.7 毫秒，建议使用自动画质。')+'</p>'+
    '<p class="lore">平均在场 '+result.visible+' 个模型 · '+result.drawCalls+' 次绘制 · '+Math.round(result.triangles/1000)+'k 三角面<br>模拟步 P95 '+result.msSimulationP95+' ms · '+(result.webgpu?'WebGPU 特效':'兼容特效')+' · 已载入 '+result.pbr.loaded+'/9 地表纹理</p>'+
    '<button id="savePerf" class="ghost">保存测试数据</button><button id="retryLoad" class="red">再测一组</button><button id="benchBack" class="ghost">返回主菜单</button>',true);
   $('savePerf').onclick=()=>{
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    a.href=url;a.download='Tianqing-v5-'+n+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
   };
   $('retryLoad').onclick=choose;$('benchBack').onclick=$('closePanel').onclick=()=>location.replace(homeURL())
  }
  window.addEventListener('click',e=>{
   if(e.target===$('veil')||e.target.closest?.('#closePanel')){
    e.stopImmediatePropagation();location.replace(homeURL())
   }
  },true);
  document.addEventListener('visibilitychange',()=>{previous=0});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopImmediatePropagation();location.replace(homeURL())}},true);
  requestAnimationFrame(frame)
 }
 queueMicrotask(run);
})();
