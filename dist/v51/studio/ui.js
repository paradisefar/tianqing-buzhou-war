'use strict';
const UI51=(()=>{
 const B=TQBalance,$=id=>document.getElementById(id),api=TQ51_STATIC?'http://127.0.0.1:18552':globalThis.TQ51_ORIGIN;
 const esc=v=>String(v).replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';');
 const num=v=>+v.toFixed(3), get=k=>draft[k]??B.base[k],old=k=>live.values[k]??B.base[k];
 let f=0,k=1,tab='u',tech='0',page='edit',pose=0,spin=false,angle=.83,zoom=1,timer,token='',online=false;
 let live={id:0,values:{}},draft={},parent=0,edited=false,stack=[],keys=[],dirty=[],localSaved=true;
 const storeKey='tq51-edit-'+location.host;
 const id=()=>f*100+k,unit=()=>names[f][k],prefix=()=>tab==='e'?'e.':tab==='t'?(isNaN(+tech)?'b.':'t.')+tech+'.':tab+'.'+id()+'.';
 const toast=text=>{clearTimeout(timer);$('toast').textContent=text;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,4300)};
 function notice(text=''){$('notice').textContent=text;$('notice').hidden=!text}
 async function call(route,data){
  if(!api)throw Error('尚未连接配置服务，仍可离线编辑和测试');
  if(TQ51_STATIC&&route==='current'){
   const res=await fetch('rules.json?v='+Date.now(),{cache:'no-store'});
   if(!res.ok)throw Error('线上规则暂不可用');
   return res.json()
  }
  const headers={};
  if(token)headers.Authorization='Bearer '+token;
  if(data)headers['Content-Type']='application/json';
  const response=await fetch(api+'/api/51/'+route,{cache:'no-store',method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,headers,signal:AbortSignal.timeout(125000)}).catch(e=>{
   if(TQ51_STATIC)throw Error('请先启动本机云发布服务，并允许访问本地网络。也可在本机工坊导入草稿发布。');
   throw e
  });
  const result=await response.json().catch(()=>({error:'服务尚未就绪，请稍后重试'}));
  if(!response.ok||result.error){
   if(response.status===401){token='';$('account').textContent='管理登录'}
   throw Error(result.error||'操作失败')
  }
  return result
 }
 function modal(title,body,button,action){
  $('box').innerHTML='<h2>'+title+'</h2>'+body+'<p id="bad" style="color:#ffb798"></p><div class="buttons"><button type="button" id="close">'+(action?'取消':'关闭')+'</button>'+(action?'<button class="gold" id="proceed">'+button+'</button>':'')+'</div>';
  $('close').onclick=()=>$('modal').close();
  $('box').onsubmit=async e=>{
   e.preventDefault();if(!action)return;
   const btn=$('proceed');btn.disabled=true;
   try{await action();if(btn.isConnected)$('modal').close()}catch(e){$('bad').textContent=e.message}finally{btn.disabled=false}
  };
  if(!$('modal').open)$('modal').showModal()
 }
 function login(then){
  modal('管理员登录',(TQ51_STATIC?'<p>当前使用云静态托管。请先在电脑上启动 <a href="https://github.com/paradisefar/tianqing-buzhou-war/releases/tag/v5.1.0-beta.1" target="_blank" rel="noopener" style="color:#83dfca">本机云发布服务 ↗</a>，完成腾讯云授权后输入本机 studio.key。仅将会话请求发往本机 127.0.0.1:18552。</p>':'')+'<p>管理密钥仅供项目负责人使用。会话保存在本页内存，关闭页面后需重新登录。</p><input type="password" id="owner" autocomplete="off" required placeholder="输入管理密钥" aria-label="管理密钥">','登录',async()=>{
   const key=$('owner').value.trim();$('owner').value='';
   token=(await call('login',{key})).token;
   $('account').textContent='退出管理';toast('已登录，管理会话有效期 4 小时');
   if(then)await then()
  })
 }
 $('account').onclick=async()=>{
  if(!token)return login(page==='history'?historyRows:null);
  try{await call('logout',{})}catch{}token='';$('account').textContent='管理登录';$('historyRows').replaceChildren();toast('已退出管理')
 };
 function remember(){
  localSaved=true;
  try{
   if(!dirty.length&&parent===live.id)localStorage.removeItem(storeKey);
   else localStorage.setItem(storeKey,JSON.stringify({parent,values:draft}))
  }catch{localSaved=false}
 }
 function metrics(){
  const u=key=>B.get('u.'+id()+'.'+key),d=arts[id()],s=key=>B.get('s.'+id()+'.'+key);
  const metrics=tab==='e'?[['开局灵玉',get('e.jade')],['采集者',get('e.workers')],['人口上限',get('e.cap')]]:tab==='s'?[['冷却秒数',s('cd')],['前摇秒数',s('wind')],['施法距离',s('range')||'自身']]:tab==='t'?[['研究灵玉',get(prefix()+'jade')],['研究琥珀',get(prefix()+'amber')],['研究秒数',get(prefix()+'time')]]:[['生命值',u('hp')],['基础秒伤',num(u('attack')/u('period'))],['每分钟训练',num(60/u('time')*(id()===101?2:1))]];
  const desc=tab==='e'?'每分钟基础收入 '+get('e.income')+' 灵玉，神力恢复 '+get('e.regen')+'。资源和采集设定作用于常规对局。':tab==='t'?'完成研究需 '+get(prefix()+'time')+' 秒，消耗 '+get(prefix()+'jade')+' 灵玉、'+get(prefix()+'amber')+' 琥珀。':tab==='s'?B.fields['s.'+id()+'.effect'].label+' '+s('effect')+'，从开始施法到再次就绪约 '+num(s('wind')+s('cd'))+' 秒。':blurbs[f][k]+'。'+(id()===101?'每批训练两只。':'')+'单次训练消耗 '+u('jade')+' 灵玉和 '+u('amber')+' 琥珀。';
  $('metrics').innerHTML='<div class="readouts">'+metrics.map(([name,v])=>'<div><span>'+name+'</span><strong>'+v+'</strong></div>').join('')+'</div><div class="info"><b>'+(tab==='e'?'经济预览':tab==='t'?'研究预览':'战技 · '+d.name)+'</b><p>'+desc+'</p></div>'
 }
 function track(save=true){
  B.apply({id:parent,values:draft});
  dirty=Object.keys(B.fields).filter(k=>get(k)!==old(k));
  if(save)remember();
  $('draftState').textContent=(online?'线上 R'+live.id:'本地基线')+'　·　'+(dirty.length?dirty.length+' 项差异　·　'+(localSaved?'已存本机':'本机保存失败，请导出'):'无未发布改动');
  $('undo').disabled=!stack.length;$('restore').disabled=!keys.some(k=>dirty.includes(k));
  $('publish').disabled=!dirty.length;
  $('diff').textContent='查看改动'+(dirty.length?' ('+dirty.length+')':'');
  for(const input of document.querySelectorAll('#form [data-key],#globalForm [data-key]')){
   const key=input.dataset.key,changed=dirty.includes(key),label=input.closest('label');
   label.classList.toggle('dirty',changed);
   const rate=B.rateKey(key),isRate=key.startsWith('rate.');
   label.querySelector('small').textContent=changed?'原 '+(B.fields[key].options?.[old(key)]??old(key))+(isRate?'×':''):'';
   if(rate){
    const note=label.querySelector('.appliedStat');
    note.textContent='基础 '+(rate==='rate.attack'?'÷':'×')+' '+get(rate)+' → 实战 '+B.get(key)+(key.endsWith('.speed')?'':' 秒');
    note.hidden=get(rate)===1
   }
  }
  metrics();globalPreview()
 }
 function update(next,render=true,merge=false){
  const clean=B.validate(next);
  if(JSON.stringify(clean)!==JSON.stringify(draft)){
   if(!merge){stack.push({...draft});if(stack.length>100)stack.shift()}
   draft=clean;edited=true
  }
  if(render)form();else track()
 }
 function change(input,v){
  const text=input.type==='text';if(!text&&(v===''||!Number.isFinite(+v)))return;
  try{update({...draft,[input.dataset.key]:text?v:+v},false);input.setCustomValidity('');input.style.borderColor=''}
  catch(e){input.setCustomValidity(e.message);input.style.borderColor='#ef9c77';if(input.tagName==='SELECT'){toast(e.message);input.value=get(input.dataset.key);input.setCustomValidity('');input.style.borderColor=''}}
 }
 const selectHTML=(list,selected)=>Object.entries(list).map(([v,n])=>'<option value="'+v+'" '+(v==selected?'selected':'')+'>'+esc(n)+'</option>').join('');
 function inputHTML(key){
  const {label,min,max,step,options}=B.fields[key],n=get(key);
  if(B.fields[key].length)return '<label>'+label+'<small></small><input type="text" data-key="'+key+'" value="'+esc(n)+'" maxlength="'+B.fields[key].length+'" placeholder="留空隐藏"></label>';
  const ctrl=options?'<select data-key="'+key+'">'+selectHTML(options,n)+'</select>':'<div class="num"><button data-step="-1" aria-label="减少'+label+'">−</button><input type="number" data-key="'+key+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+n+'"><button data-step="1" aria-label="增加'+label+'">＋</button></div>';
  const rate=B.rateKey(key);
  return '<label>'+(rate?'基础':'')+label+(key.startsWith('rate.')?' · ×':'')+'<small></small>'+ctrl+(rate?'<span class="appliedStat"></span>':'')+'</label>'
 }
 function form(save=true){
  const p=prefix();
  keys=Object.keys(B.fields).filter(key=>key.startsWith(p));
  const group=(label,list,caption='',cols='')=>'<div class="group"><div class="line"><h3>'+label+'</h3><small>'+caption+'</small></div><div class="fields '+cols+'">'+list.map(inputHTML).join('')+'</div></div>';
  let body='';
  if(tab==='u')body=group('作战属性',keys.slice(0,6),'基础数值','triple')+group('视野与训练',keys.slice(6),id()===101?'一批两名':'一批一名','triple');
  if(tab==='s'){
   const a=arts[id()];body=group(a.name,keys,'目标 · '+a.target)+'<p>基础机制　'+a.text+'</p><p>机制描述保留出厂数值。实战数值已计入全局倍率。</p><div class="group"><h3>配合与反制</h3><p>'+a.combo+'</p><p>'+a.counter+'</p></div>'
  }
  if(tab==='m')body=group('对各类敌军的伤害倍率',keys,'× 基础伤害')+'<p>跨阵营按兵种定位计算。1 表示原伤害，实际承伤另计护甲、地形和战技。</p>';
  if(tab==='e')body=group('开局资源',keys.slice(0,3).concat(keys.slice(-1)))+group('人口与建筑',keys.slice(3,7))+group('生产与采集',keys.slice(7,-1));
  if(tab==='t'){
   const tree=Object.fromEntries(Object.entries(branches).filter(([v])=>v[0]==='WGJ'[f]).map(([v,d])=>[v,(v.length===3?'　↳ ':'')+d[0]]));
   const list=research.map((r,i)=>i<5?r:doctrines[f][(i-5)*2]);
   body='<select id="node" aria-label="研究节点"><optgroup label="常规研究">'+selectHTML(list,tech)+'</optgroup><optgroup label="'+teams[f]+'传承">'+selectHTML(tree,tech)+'</optgroup></select>';
   const label=list[tech]||branches[tech][0];
   body+=group(label,keys,tech.length===3?'主修 '+branches[tech.slice(0,2)][0]:tech.length===2?'传承主修':'基础研究')+'<p>原始效果　'+(branches[tech]?.[1]||techDesc[tech]||doctrines[f][(tech-5)*2+1])+'</p><p>调整后的价格和增量以输入值为准。前置研究叠加在建筑、等级和分支互斥条件之上。</p>'
  }
  $('form').innerHTML=body;
  if($('node'))$('node').onchange=e=>{tech=e.target.value;form()};
  bind($('form'));
  if(page==='global')globalPanel();
  track(save)
 }
 function bind(root){
  for(const input of root.querySelectorAll('[data-key]')){
   input.oninput=()=>change(input,input.value);
   input.onblur=()=>{
    if(input.type!=='text'&&input.value===''||!input.validity.valid){toast(input.validationMessage||'已还原空值');input.value=get(input.dataset.key);input.style.borderColor='';input.setCustomValidity('')}
   }
  }
  for(const btn of root.querySelectorAll('[data-step]'))btn.onclick=e=>{
   e.preventDefault();const input=btn.parentElement.querySelector('input'),key=input.dataset.key,def=B.fields[key];
   input.value=num(clamp(get(key)+Number(btn.dataset.step)*def.step,def.min,def.max));change(input,input.value)
  };
 }
 function draw(save=true){
  $('clans').innerHTML=teams.map((n,i)=>'<button data-clan="'+i+'" class="'+(i===f?'active':'')+'">'+n+'</button>').join('');
  $('roster').innerHTML=[1,2,6,13,3,7,8,18,0].map(j=>'<button data-unit="'+j+'" class="unit '+(j===k?'active':'')+'"><img src="art/'+icon(f,j)+'.webp" alt=""><span>'+names[f][j]+'<small>'+ranks41[j]+'</small></span><i>'+phase41(j)+'</i></button>').join('');
  $('category').textContent=teams[f]+'　/　'+ranks41[k]+'　/　'+String(id()).padStart(3,'0');
  $('name').innerHTML=unit()+'<small>◆　'+skillName(k,f)+'</small>';
  for(const b of $('tabs').children)b.classList.toggle('active',b.dataset.tab===tab);
  form(save);dirtyView=true
 }
 for(const node of ['clans','roster','tabs','motions'])$(node).onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.clan!=null){f=+d.clan;if(isNaN(+tech))tech='WGJ'[f]+tech.slice(1)}
  if(d.unit!=null){k=+d.unit;if(tab==='e'||tab==='t')tab='u'}
  if(d.tab)tab=d.tab;
  if(d.pose){pose=+d.pose;for(const o of $('motions').children)o.classList.toggle('active',o===b);dirtyView=true;return}
  draw()
 };
 $('undo').onclick=()=>{if(stack.length){draft=stack.pop();form()}};
 $('restore').onclick=()=>{const next={...draft};keys.forEach(key=>next[key]=old(key));update(next)};
 const canvas=$('model'),ctx=canvas.getContext('2d');let dirtyView=true,drag=null,prev=0;
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);spin=false;$('rotate').classList.remove('active')};
 canvas.onpointermove=e=>{if(drag!=null){angle+=(e.clientX-drag)*.014;drag=e.clientX;dirtyView=true}};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 function magnify(z){zoom=clamp(zoom+z,.6,1.65);dirtyView=true}
 canvas.onwheel=e=>{e.preventDefault();magnify(-Math.sign(e.deltaY)*.08)};
 $('minus').onclick=()=>magnify(-.1);$('plus').onclick=()=>magnify(.1);$('rotate').onclick=()=>{spin=!spin;$('rotate').classList.toggle('active',spin)};
 function frame(t){
  requestAnimationFrame(frame);
  if(page!=='edit'||document.hidden||!dirtyView&&t-prev<(spin||pose?50:125))return;
  if(spin)angle+=Math.min(100,t-prev)*.00055;
  prev=t;dirtyView=false;ctx.clearRect(0,0,560,530);
  const a={f,k,dir:angle,walking:pose===1};
  const scale=pose===1?clamp(B.get('u.'+id()+'.speed')/90,.35,3):pose===2?clamp(2/B.get('u.'+id()+'.period'),.12,4):1;
  if(!archiveModel(ctx,a,{time:t*.001*scale,pose,zoom})){
   const img=Pavilion.frame(a,t*.001,480,0,true);ctx.drawImage(img,40,25,480,480)
  }
 }
 requestAnimationFrame(frame);
 const captions={rate:'速度倍率',u:'兵种',s:'战技',m:'克制',t:'研究',b:'传承',e:'经济',g:'对局',h:'建筑',home:'首页'};
 function detail(key){
  const [group,n]=key.split('.');
  let obj=['e','home','g','rate'].includes(group)?'':group==='t'?research[n]:group==='b'?branches[n][0]:teams[Math.floor(n/100)]+' '+names[Math.floor(n/100)][+n%100];
  return captions[group]+' '+obj+' · '+B.fields[key].label
 }
 function delta(){
  return dirty.length?dirty.map(key=>'<div class="row"><span>'+detail(key)+'</span><em>'+esc(B.fields[key].options?.[old(key)]??old(key))+' → '+esc(B.fields[key].options?.[get(key)]??get(key))+(key.startsWith('rate.')?' ×':'')+'</em></div>').join(''):'<p>当前草稿与线上一致。</p>'
 }
 $('diff').onclick=()=>modal('改动明细',delta(),'重置全部',dirty.length?()=>{parent=live.id;update(live.values);notice()}:null);
 function download(data,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='TQ51-'+name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 $('export').onclick=()=>download({schema:51,parent,values:draft},'draft-R'+parent);
 $('import').onclick=()=>$('file').click();
 $('file').onchange=async e=>{
  try{
   const file=e.target.files[0];if(!file)return;
   if(file.size>65536)throw Error('配置文件超过 64 KB');
   const x=JSON.parse(await file.text());if(x.schema!==51)throw Error('需要 v5.1 配置文件');
   update(B.asDraft(x.values));toast('已导入为草稿')
  }catch(e){toast(e.message)}finally{$('file').value=''}
 };
 function sandbox(opts){
  try{
   const key=crypto.randomUUID();
   for(const id of Object.keys(localStorage))if(id.startsWith('tq51-preview-')){
    try{if(JSON.parse(localStorage.getItem(id)).until<Date.now())localStorage.removeItem(id)}catch{}
   }
   localStorage.setItem('tq51-preview-'+key,JSON.stringify({id:parent,values:draft,until:Date.now()+3600000,f,k,opts}));
   window.open('./?preview='+key,'_blank','noopener')
  }catch(e){toast('预览需要启用浏览器本地存储')}
 }
 $('play').onclick=()=>sandbox(null);
 function adopt(v){
  live={id:v.id,values:B.asDraft(v.values)};online=true;
  $('status').textContent=(TQ51_STATIC?'云托管 R':location.port==='18551'?'本机 R':'在线 R')+live.id
 }
 function conflict(){
  notice('草稿来自 R'+parent+'，当前线上为 R'+live.id+'。请先查看改动，再决定是否以草稿覆盖。');
  $('diff').onclick=()=>modal('版本差异',delta()+'<p>保留草稿将以当前线上版本为基准。下次发布会覆盖以上差异。</p><button id="discard" type="button">改用线上配置</button>','保留草稿',()=>{parent=live.id;clearConflict();form()});
  $('diff').onclick=wrap($('diff').onclick)
 }
 const diffDefault=$('diff').onclick;
 function wrap(fn){return ()=>{fn();$('discard').onclick=()=>{adoptClean(live);$('modal').close()}}}
 function clearConflict(){$('diff').onclick=diffDefault;notice()}
 function adoptClean(v){
  adopt(v);draft={...live.values};parent=live.id;stack=[];edited=false;clearConflict();draw()
 }
 async function sync(init=false){
  try{
   const v=await call('current');const wasClean=!dirty.length&&(!init||!edited);
   if(wasClean)adoptClean(v);
   else{adopt(v);if(parent!==live.id)conflict();else clearConflict();form()}
  }catch{
   online=false;$('status').textContent='离线编辑';notice('配置服务暂不可用，草稿和本地模拟仍可用。恢复后请刷新发布记录。')
  }
 }
 async function commit(route,payload){
  try{
   const v=await call(route,{...payload,base:live.id});
   adoptClean(v);
   try{localStorage.setItem('tq51-published',String(v.id))}catch{}
   toast('已生效 · R'+v.id+'，新房间和新对局将采用此版本');
   if(page==='history')await historyRows()
  }catch(e){if(/变动/.test(e.message))await sync();throw e}
 }
 function publish(){
  if(!online)return toast('请先刷新发布记录并连接服务器');
  if(parent!==live.id)return $('diff').click();
  if(!token)return login(publish);
  modal('发布到 v5.1','<p>基于 R'+live.id+'，共有 '+dirty.length+' 项改动。现有对局保持不变。</p><input maxlength="96" id="note" placeholder="版本说明（公开可见，请勿填入密钥）" aria-label="版本说明"><div style="max-height:42vh;overflow:auto;margin-top:14px">'+delta()+'</div>','确认发布',()=>commit('publish',{values:draft,note:$('note').value}))
 }
 $('publish').onclick=publish;
 async function historyRows(){
  const rows=$('historyRows');
  if(!token){rows.innerHTML='<p>登录后可查阅并回滚版本。</p><button class="jade" id="histLogin">管理登录</button>';$('histLogin').onclick=()=>login(historyRows);return}
  try{
   const data=await call('history');rows.innerHTML='';
   for(const r of data.items){
    const div=document.createElement('div');div.className='row';
    div.innerHTML='<div><strong>R'+Number(r.id)+(r.id===live.id?'　·　当前':'')+'</strong>　'+(r.kind==='rollback'?'回滚至 R'+Number(r.from):esc(r.note)||'发布配置')+'<br><span>'+(r.at?new Date(r.at).toLocaleString():'初始版本')+'　/　相对初始配置 '+Number(r.count)+' 项变化</span></div><div class="buttons"><button>载入草稿</button>'+(r.id!==live.id?'<button class="jade">回滚</button>':'')+'</div>';
    div.querySelector('button').onclick=async()=>{
     try{const d=await call('version',{id:r.id});parent=live.id;clearConflict();update(B.asDraft(d.values));show('edit');toast('已载入 R'+r.id+' 的配置')}catch(e){toast(e.message)}
    };
    const back=div.querySelector('.jade');
    if(back)back.onclick=()=>modal('回滚到 R'+r.id,'<p>将生成新版本并保留原有记录。'+(dirty.length?'当前草稿会被替换，请先导出保存。':'')+'</p>','确认回滚',()=>commit('rollback',{id:r.id}));
    rows.append(div)
   }
  }catch(e){rows.textContent=e.message}
 }
 async function refresh(){await sync();await historyRows()}
 $('reload').onclick=refresh;
 let panel='e',clan=0,house=4,gKeys=[],resize;
 const blocks={rate:'速度倍率',e:'人口与经济',h:'建筑',g:'对局规则',home:'首页布局'};
 const homes=[4,5,9,10,11,12];
 let rateUnit=1;
 function rateGroup(title,list,caption){
  const render=key=>{
   const {min,max,step,label}=B.fields[key];
   return '<div class="rateField">'+inputHTML(key)+'<input type="range" aria-label="'+label+'滑杆" data-slider="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+get(key)+'"></div>'
  };
  return '<div class="group"><div class="line"><h3>'+title+'</h3><small>'+caption+'</small></div><div class="fields">'+list.map(render).join('')+'</div></div>'
 }
 function bindRates(root){
  for(const slider of root.querySelectorAll('[data-slider]')){
   const key=slider.dataset.slider,input=slider.parentElement.querySelector('[data-key]');
   let dragging=false;
   slider.oninput=()=>{
    input.value=slider.value;input.setCustomValidity('');input.style.borderColor='';
    update({...draft,[key]:+slider.value},false,dragging);
    dragging=true
   };
   slider.onchange=slider.onblur=slider.onpointercancel=()=>dragging=false
  }
  $('neutralRates').onclick=()=>update({...draft,...Object.fromEntries(gKeys.map(k=>[k,1]))});
  $('rateUnit').onchange=e=>{rateUnit=+e.target.value;globalPreview()}
 }
 function previewRates(){
  for(const slider of $('globalForm').querySelectorAll('[data-slider]')){
   const value=get(slider.dataset.slider);
   if(+slider.value!==value)slider.value=value;
   slider.setAttribute('aria-valuetext',value+' 倍')
  }
  const unit='u.'+rateUnit+'.',art='s.'+rateUnit+'.',photo=$('rateArt');
  const src='art/'+icon(Math.floor(rateUnit/100),rateUnit%100)+'.webp';
  if(photo.getAttribute('src')!==src)photo.src=src;
  const rows=[
   ['移动速度',unit+'speed',''],['普攻间隔',unit+'period',' 秒'],
   ['技能冷却',art+'cd',' 秒'],['技能前摇',art+'wind',' 秒'],
   ['锁定输入 100 像素','rate.mouse',' 像素',100],['边缘移屏速度','rate.edge','×']
  ];
  $('summary51').innerHTML='<table class="rateTable"><thead><tr><th>实战参数</th><th>'+(online?'线上 R'+live.id:'本地基线')+'</th><th>当前草稿</th></tr></thead><tbody>'+rows.map(([title,key,suffix,factor=1])=>{
   const prev=B.effective(key,live.values),next=B.get(key);
   return '<tr class="'+(prev!==next?'changed':'')+'"><th scope="row">'+title+'</th><td>'+num(prev*factor)+suffix+'</td><td>'+num(next*factor)+suffix+'</td></tr>'
  }).join('')+'</tbody></table>'
 }
 function globalPanel(){
  resize?.disconnect();
  const root=$('globalForm'),side=$('globalView'),prefix=panel==='h'?'h.'+(100*clan+house)+'.':panel+'.';
  for(const btn of $('gSwitch').children)btn.classList.toggle('active',btn.dataset.panel===panel);
  gKeys=Object.keys(B.fields).filter(k=>k.startsWith(prefix));
  const group=(title,arr)=>'<div class="group"><h3>'+title+'</h3><div class="fields">'+arr.map(inputHTML).join('')+'</div></div>';
  let html='',top='',hint='';
  if(panel==='e'){
   html=group('人口与扩建',gKeys.slice(3,7))+group('开局资源',gKeys.slice(0,3).concat(gKeys.slice(-1)))+group('生产与采集',gKeys.slice(7,-1));
   hint='防御台和矿坊完工时增加人口容量。人口上限限制后续招募，千军争渡与演武关卡有各自的开局编制。'
  }else if(panel==='rate'){
   const units=teams.map((team,f)=>'<optgroup label="'+team+'">'+selectHTML(Object.fromEntries(B.recruits.slice(1).map(k=>[100*f+k,team+' · '+names[f][k]])),rateUnit)+'</optgroup>').join('');
   html=rateGroup('战斗单位',gKeys.slice(0,4),'三阵营 · 24 个兵种')+
    '<p class="rateHelp">攻速 2× 表示普攻间隔减半。冷却、前摇按时长计算，0.5× 表示用时减半。采集者和建筑保持原值。</p>'+
    rateGroup('鼠标与视角',gKeys.slice(4),'未锁定时沿用系统指针')+
    '<div class="line rateFoot"><small>0.25–4×　每格 0.05×</small><button id="neutralRates">全部设为 1×</button></div>';
   top='<div class="rateUnit"><img alt="" id="rateArt"><label>预览兵种<select id="rateUnit" aria-label="预览兵种">'+units+'</select></label></div>';
   hint='各兵种基础值可在「数值设计」里微调。结果受属性上下限约束，技能时长取整到 0.1 秒。发布后用于新对局和新房间。'
  }else if(panel==='h'){
   const list=Object.fromEntries(homes.map(k=>[k,names[clan][k]]));
   html='<div class="pair building"><label>阵营<select id="gClan">'+selectHTML(teams,clan)+'</select></label><label>建筑<select id="gHouse">'+selectHTML(list,house)+'</select></label></div>'+group(list[house]+' · 独立参数',gKeys);
   top='<img class="buildingArt" src="art/'+icon(clan,house)+'.webp" alt=""><div class="overline">'+teams[clan]+'</div><h2>'+list[house]+'</h2>';
   hint='只影响当前阵营的这座建筑。单体生产速度与全局速度相乘，研究与训练仍要满足科技树前置条件。'
  }else if(panel==='g'){
   html=group('开局默认选项',gKeys.slice(13))+group('胜负与神通',gKeys.slice(0,3))+group('初始编队',gKeys.slice(3,7))+group('建造、队列与速度',gKeys.slice(7,13));
   hint='默认选项用于新建单人对局，玩家可以在开局前更改。胜负、生产与神通规则由对战房间锁定。'
  }else{
   html=group('标题与公告',gKeys.slice(-2))+group('游戏入口',gKeys.slice(0,8))+group('工具与标识',gKeys.slice(8,-2));
   hint='至少保留一个可玩入口。隐藏工坊链接后，仍可通过原网址进入。首页文案仅支持纯文本。';
   top='<div class="mini"><iframe aria-label="首页实时预览" tabindex="-1" id="gFrame" src="./?layout51=1"></iframe></div>'
  }
  root.innerHTML=html;
  side.innerHTML='<div class="overline">草稿预览　/　'+blocks[panel]+'</div>'+top+'<div id="summary51"></div><p>'+hint+'</p>';
  if(panel==='rate')bindRates(root);
  if(panel==='home'){
   const frame=$('gFrame');
   resize=new ResizeObserver(()=>frame.style.transform='scale('+frame.parentElement.clientWidth/1280+')');
   resize.observe(frame.parentElement);frame.onload=globalPreview
  }
  if(panel==='h'){
   $('gClan').onchange=e=>{clan=+e.target.value;globalPanel()};
   $('gHouse').onchange=e=>{house=+e.target.value;globalPanel()}
  }
  $('gTry').textContent=panel==='home'?'查看完整首页 ↗':'▷　试玩草稿';
  bind(root);track(false)
 }
 function globalPreview(){
  if(page!=='global'||!$('summary51'))return;
  $('gState').textContent=$('draftState').textContent;
  $('gUndo').disabled=!stack.length;
  $('gReset').disabled=!gKeys.some(k=>dirty.includes(k));
  if(panel==='rate')return previewRates();
  if(panel==='home')$('gFrame')?.contentWindow?.postMessage({layout51:draft},location.origin);
  const h='h.'+(clan*100+house)+'.';
  const arr=panel==='e'?['e.base','e.cap','e.tower','e.mine','e.jade','e.income']:panel==='h'?gKeys.filter(k=>!k.endsWith('.sight')).slice(0,6):panel==='g'?['g.clan','g.map','g.difficulty','g.magic','g.control','g.speed']:[];
  const name=(key,v)=>B.fields[key].options?.[v]??v;
  $('summary51').innerHTML=arr.map(key=>'<div><span>'+B.fields[key].label+'</span><strong>'+(old(key)!==get(key)?'<s>'+esc(name(key,old(key)))+'</s> ':'')+esc(name(key,get(key)))+'</strong></div>').join('')
 }
 $('gSwitch').onclick=e=>{const p=e.target.dataset.panel;if(p){panel=p;globalPanel()}};
 $('gTry').onclick=()=>sandbox(panel==='home'?{home:true}:null);
 $('gReset').onclick=()=>{const next={...draft};for(const key of gKeys)next[key]=old(key);update(next)};
 for(const name of ['Undo','Diff','Export','Import'])$('g'+name).onclick=()=>$(name.toLowerCase()).click();
 function show(next){
  if(page==='global'){resize?.disconnect();$('globalView').replaceChildren();$('globalForm').replaceChildren()}
  page=next;
  if(page==='global')globalPanel();
  if(page==='edit')form(false);
  for(const b of $('nav').children){const on=b.dataset.page===next;b.classList.toggle('active',on);$(b.dataset.page).hidden=!on}
  if(page==='history')refresh();if(page==='lab')globalThis.openLab51?.(id())
 }
 $('nav').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.page)};
 try{
  const data=JSON.parse(localStorage.getItem(storeKey));if(data&&Number.isSafeInteger(data.parent)){
   draft=B.asDraft(data.values);parent=data.parent;edited=true
  }
 }catch{notice('旧草稿未能载入，请检查文件格式。')}
 draw(false);const ready=sync(true);
 function openRates(){
  if(location.hash==='#rates'){panel='rate';show('global')}
 }
 openRates();window.addEventListener('hashchange',openRates);
 return {$,toast,download,sandbox,selectHTML,ready,get live(){return live},get draft(){return {...draft}},get unit(){return id()}}
})();
