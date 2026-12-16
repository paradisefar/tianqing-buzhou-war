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
 const counts=[100,200,400,800],params=new URLSearchParams(location.search);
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
  mapID=1;faction=0;opponent=1;startGame();dialog='bench';
  game=new War(0,1,()=>{},3232,1,1,0,false);populate(game,n);pick([]);
  view.z=Math.min(1.04,19/Math.sqrt(n));center(2160,1350);wide=false;
  // Simulate a sustained battle; high HP avoids a deceptively cheap last half.
  for(const u of game.people)if(!u.structure&&u.k){u.hp*=12;u.max*=12}
  const bar=document.createElement('div');bar.id='benchBar';
  bar.innerHTML='<strong>昆仑隘　'+n+' 人</strong><span id="benchTime">正在预热</span><button>退出测试</button>';
  document.body.append(bar);bar.querySelector('button').onclick=()=>location.replace(homeURL());
  $('play').inert=true;$('hint').hidden=true;
  $('meterButton').click();
  const history=[];
  let previous=0,elapsed=0,acc=0,clockAt=0,first=true;
  function frame(now){
   if(stopped)return;
   if(document.hidden){previous=0;requestAnimationFrame(frame);return}
   const dt=previous?now-previous:0;previous=now;
   if(elapsed>=3000&&dt>0)history.push(dt);
   elapsed+=dt;acc+=Math.min(200,dt);
   if(first&&elapsed>=3000){first=false;Meter.reset()}
   Motion.step(dt/1000);Meter.frame(now);
   while(acc>=200){acc-=200;game.tick(0)}
   render();Meter.end();
   if(now>=clockAt){
    refresh();
    $('benchTime').textContent=elapsed<3000?'正在预热':'采样剩余 '+Math.max(0,Math.ceil((18000-elapsed)/1000))+' 秒';
    clockAt=now+250
   }
   if(elapsed<18000||history.length<3){requestAnimationFrame(frame);return}
   stopped=true;bar.remove();$('play').inert=false;
   const values=history.sort((a,b)=>a-b),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
   const result={units:n,frames:values.length,fps:+(1000/mean(values)).toFixed(1),p99:+values[Math.ceil(.99*values.length)-1].toFixed(2),
    low:+(1000/mean(values.slice(-Math.ceil(.01*values.length)))).toFixed(1)};
   window.TQ_RESULT=result;
   const gl=world.renderer?.domElement;
   const res=gl?gl.width+' × '+gl.height:'兼容 2D';
   showDialog('bench','昆仑隘 · '+n+'人','<p class="lore">固定高画质　·　战场 '+res+'　·　'+result.frames+' 帧</p>'+
    '<div class="benchResult"><div><strong>'+result.fps+'</strong>平均 FPS</div><div><strong>'+(values.length<100?'—':result.low)+'</strong>1% Low</div><div><strong>'+result.p99+'</strong>P99 毫秒</div></div>'+
    '<p class="lore">'+(values.length<100?'样本不足 100 帧，暂不显示 1% Low。':result.p99<=16.7?'99% 的帧间隔不超过 16.7 毫秒。':'长帧超过 16.7 毫秒，建议使用自动画质。')+'</p>'+
    '<button id="retryLoad" class="red">再测一组</button><button id="benchBack" class="ghost">返回主菜单</button>',true);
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
