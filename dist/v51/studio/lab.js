'use strict';
(()=>{
 const {$,toast,download,sandbox,selectHTML}=UI51;
 let worker=null,report;
 const makeOptions=()=>Object.fromEntries([0,1,2].flatMap(f=>recruits.slice(1).map(k=>[f*100+k,teams[f]+' · '+names[f][k]])));
 const opts=makeOptions(),method=$('method'),size=$('size');
 $('map').innerHTML=selectHTML(maps,0);
 $('left').innerHTML=selectHTML(opts,1);$('right').innerHTML=selectHTML(opts,106);
 let lastUnit;
 window.openLab51=unit=>{if(lastUnit!==unit&&!worker&&method.value!=='ai')$('left').value=unit%100?unit:unit+1;lastUnit=unit};
 function settings(){
  const ai=method.value==='ai';
  if(!ai&&!size.checkValidity())throw Error('人数或预算超出范围');
  return {mode:method.value,left:+$('left').value,right:+$('right').value,map:+$('map').value,size:ai?1:+size.value,spells:$('spells').checked}
 }
 method.onchange=()=>{
  const ai=method.value==='ai',cost=method.value==='cost';
  $('sizeLabel').hidden=$('spellrow').hidden=ai;$('sizeCaption').textContent=cost?'每军灵玉':'每队人数';
  size.max=cost?5000:100;size.value=cost?520:8;
  for(const key of ['left','right']){
   const next=+$ (key).value,f=Math.floor(next/100);
   $(key).innerHTML=ai?selectHTML({1:teams[0],101:teams[1],201:teams[2]},f*100+1):selectHTML(opts,next)
  }
  $('methodInfo').textContent=ai?'双方从基地开局，自主采集、发展与作战。每场上限 20 分钟游戏时间。':(cost?'按灵玉单价取整，鳞爪每批两只。未折算琥珀和训练时间。':'两军使用相同人数。')+'单场最多 130 秒。超时单列，不计作获胜。'
 };
 method.onchange();
 const ctx=$('battle').getContext('2d');
 function plot(points,ai){
  ctx.clearRect(0,0,960,360);
  ctx.beginPath();ctx.strokeStyle='#64897a35';
  for(let x=0;x<=960;x+=48){ctx.moveTo(x,0);ctx.lineTo(x,360)}
  for(let y=36;y<=360;y+=48){ctx.moveTo(0,y);ctx.lineTo(960,y)}
  ctx.stroke();
  for(const [x,y,s] of points){
   ctx.fillStyle=s?'#ea937b':'#97f0d6';ctx.beginPath();
   ctx.arc(480+(x-2160)*(ai?.21:.69),180+(y-1350)*(ai?.126:.58),ai?4:7,0,Math.PI*2);ctx.fill()
  }
 }
 plot([],false);
 function paint(){
  const rates=[];
  $('report').innerHTML=['live','draft'].map(group=>{
   const r=report[group],n=r.length,number=kind=>r.filter(x=>x.result===kind).length;
   const win=number('win'),loss=number('loss'),scale=100/Math.max(n,1);
   rates.push(win*scale);
   const avg=n?(r.reduce((s,x)=>s+x.seconds,0)/n).toFixed(1):'—';
   return '<div class="line"><h3>'+(group==='live'?'线上 R'+report.version:'当前草稿')+'</h3><strong>'+(n?(win*scale).toFixed(1)+'%':'—')+'</strong></div><div class="bar51"><i style="width:'+win*scale+'%"></i><b style="width:'+loss*scale+'%"></b></div><p>'+win+' 胜　'+loss+' 负　'+number('draw')+' 平　'+number('timeout')+' 超时　·　平均 '+avg+' 秒</p>'
  }).join('')+(report.done?'<h3>我方胜率变化 '+(rates[1]>rates[0]?'+':'')+(rates[1]-rates[0]).toFixed(1)+' 个百分点</h3>':'');
  $('progress').value=(report.live.length+report.draft.length)/(report.rounds*2);
 }
 function stop(){
  worker?.terminate();worker=null;
  $('run').textContent='开始对照试炼';$('saveResults').disabled=!report?.live.length;
  for(const c of document.querySelectorAll('#lab select,#lab input,#sandbox'))c.disabled=false
 }
 $('sandbox').onclick=()=>{try{const o=settings();sandbox(o)}catch(e){toast(e.message)}};
 $('saveResults').onclick=()=>download(report,'trial');
 $('run').onclick=async()=>{
  if(worker){stop();$('reportNote').textContent+='　·　已中止';return}
  await UI51.ready;
  try{
   report={version:UI51.live.id,values:UI51.live.values,candidate:UI51.draft,settings:settings(),rounds:+$('rounds').value,live:[],draft:[],done:false};
   const o=report.settings;
   $('reportNote').textContent=(o.mode==='ai'?teams[Math.floor(o.left/100)]+' 对 '+teams[Math.floor(o.right/100)]:opts[o.left]+' 对 '+opts[o.right])+'　·　'+maps[o.map]+'　·　每版 '+report.rounds+' 场。胜率按全部场次计算。';
   $('run').textContent='停止试炼';$('saveResults').disabled=true;
   for(const c of document.querySelectorAll('#lab select,#lab input,#sandbox'))c.disabled=true;
   paint();
   worker=new Worker('studio/sim.js?v=512');
   worker.onmessage=({data:d})=>{
    if(d.error){toast(d.error);stop();return}
    if(d.points){plot(d.points,o.mode==='ai');return}
    if(d.done){report.done=true;stop()}else report[d.group].push(d.row);
    paint()
   };
   worker.onerror=()=>{stop();toast('模拟线程发生错误')};
   worker.postMessage({settings:o,rounds:report.rounds,live:report.values,draft:report.candidate})
  }catch(e){stop();toast(e.message)}
 }
})();
