'use strict';
const Rules51=(()=>{
 const api=globalThis.TQ51_ORIGIN,base={id:0,values:{}};
 let live=base,room=base,preview=false,entry=null,serial=0;
 const mark=text=>{const el=document.getElementById('build51');if(el)el.textContent=text};
 function valid(v){
  if(!Number.isSafeInteger(v?.id)||v.id<0)throw Error('版本格式不正确');
  return {id:v.id,values:TQBalance.validate(v.values)}
 }
 function layout(values){
  const get=k=>values['home.'+k]??TQBalance.base['home.'+k];
  const find=s=>document.querySelector('#home '+s);
  const select={guide:'.instructions',brand:'.brand',logo:'.logo',audio:'.audio',version:'#versionText51'};
  for(const name of Object.keys(TQBalance.fields)){
   if(!name.startsWith('home.')||TQBalance.fields[name].length)continue;
   const k=name.slice(5),el=find(select[k]||'#'+k);
   if(el)el.hidden=!get(k)
  }
  for(const [id,key] of [['#banner51','notice'],['#homeTitle51','title']]){
   const el=find(id);if(!el)continue;
   el.textContent=get(key);(key==='title'?el.parentNode:el).hidden=!get(key)
  }
  find('.trials41').hidden=!get('dojo')&&!get('trial');
  find('.two').hidden=!get('atlas')&&!get('guide');
  find('.two i').hidden=!get('atlas')||!get('guide')
 }
 const demo=window.parent!==window&&new URLSearchParams(location.search).has('layout51');
 if(demo)window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin||!e.data?.layout51)return;
  try{layout(TQBalance.validate(e.data.layout51))}catch{}
 });
 const key=new URLSearchParams(location.search).get('preview');
 if(key&&/^[0-9a-f-]{36}$/.test(key))try{
  entry=JSON.parse(localStorage.getItem('tq51-preview-'+key));
  if(entry.until>Date.now()){live=valid(entry);preview=true;TQBalance.apply(live);layout(live.values);mark('草稿试玩');document.getElementById('online').disabled=true}
 }catch{}
 async function refresh(){
  if(preview||demo)return;
  if(!api&&!TQ51_STATIC){mark('离线规则');return}
  const n=++serial;
  try{
   const res=await fetch(TQ51_STATIC?'rules.json?v='+Date.now():api+'/api/51/current',{cache:'no-store',signal:AbortSignal.timeout(6000)});
   if(!res.ok)throw Error();
   const v=valid(await res.json());
   if(n!==serial)return;
   live=v;layout(v.values);mark('规则 R'+v.id);
   if(!document.getElementById('home').hidden)TQBalance.apply(live)
  }catch{if(n===serial)mark('离线 R'+live.id)}
 }
 function start(tape,online){
  if(tape)TQBalance.apply(tape.balance?valid(tape.balance):base);
  else TQBalance.apply(online?room:live)
 }
 function seat(v){room=valid(v||base);TQBalance.apply(room)}
 const ready=refresh();
 // Keep the candidate for the next match current without touching an active one.
 let waiting=false,forwarded=false;
 document.addEventListener('click',async e=>{
  const b=e.target.closest('#start,#pass5,#trial,#rematch');
  if(!b||(!api&&!TQ51_STATIC)||preview||forwarded||location.hash||b.id==='rematch'&&localGame)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(waiting)return;
  waiting=true;
  try{await refresh();if(b.isConnected){forwarded=true;b.click()}}
  finally{waiting=false;forwarded=false}
 },true);
 window.addEventListener('focus',()=>{if(!document.getElementById('home').hidden)refresh()});
 window.addEventListener('storage',e=>{if(e.key==='tq51-published')refresh()});
 setInterval(()=>{if(!document.hidden&&!document.getElementById('home').hidden)refresh()},30000);
 return {api,seat,ready,start,refresh,get live(){return live},get preview(){return preview},get entry(){return preview?entry:null}}
})();
