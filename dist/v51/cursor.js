'use strict';
// Pointer Lock provides relative motion. Dispatch input at a bounded virtual
// cursor so that the OS pointer never reaches Edge's reveal strip.
const lockedCursor=()=>document.pointerLockElement===canvas;
const mouseFence=(()=>{
 const pin=document.createElement('button'),tip=document.createElement('div');
 pin.id='pointerFence';pin.hidden=true;tip.hidden=true;tip.id='fieldPointer';tip.setAttribute('aria-hidden','true');
 tip.innerHTML='<svg class="arrow" viewBox="0 0 24 30"><path d="M2 2L20 16 12 17 16 26 12 28 8 19 2 24Z" fill="#ffe6ae" stroke="#121719" stroke-width="2"/><path fill="#397977" d="M5 8 12 14 5 16Z"/></svg><svg class="reticle" viewBox="0 0 24 24"><g fill="none" stroke="#101b19"><circle cx="12" cy="12" r="7" stroke-width="3"/><path stroke-width="4" d="M12 0v8m0 8v8M0 12h8m8 0h8"/></g><g fill="none" stroke="#ffe6ae"><circle cx="12" cy="12" r="7"/><path stroke-width="2" d="M12 0v8m0 8v8M0 12h8m8 0h8"/></g></svg>';
 $('world').append(pin);document.body.append(tip);
 let x=0,y=0,pressed=null,over=null,enabled=true,busy=false,pending=false;
 function full(){
  return !!document.fullscreenElement||matchMedia('(display-mode: fullscreen)').matches
 }
 function update(){
  if(!full()||!playing||dialog||!$('tree4').hidden||!$('bigmap').hidden){release();return}
  pin.hidden=!matchMedia('(pointer:fine)').matches;
  pin.textContent=lockedCursor()?'释放鼠标 · F8':'锁定鼠标 · F8';
  pin.title='将鼠标限制在信息栏下方。按 F8 解锁或重新锁定'
 }
 function release(){
  pin.hidden=true;pending=false;
  if(lockedCursor())document.exitPointerLock()
 }
 function reject(){
  busy=false;enabled=false;resetEdge();
  if(playing&&!dialog)notify('未能锁定鼠标 · 移到信息栏下沿可向上卷屏，F8 重试')
 }
 function lock(){
  if(!enabled||busy||lockedCursor()||!playing||dialog||!full()||!$('tree4').hidden||!$('bigmap').hidden)return;
  if(!canvas.requestPointerLock){reject();return}
  busy=true;
  try{canvas.requestPointerLock()?.catch(reject)}catch(e){reject()}
 }
 function toggle(){
  if(lockedCursor()){enabled=false;document.exitPointerLock()}
  else{enabled=true;x=innerWidth/2;y=innerHeight/2;lock()}
 }
 pin.onclick=toggle;
 function down(e){
  if(full()&&e.pointerType==='mouse'&&enabled&&!lockedCursor()){
   x=e.clientX;y=e.clientY;pending=true
  }
 }
 canvas.addEventListener('pointerup',e=>{
  if(!e.isTrusted||!pending)return;
  x=e.clientX;y=e.clientY;pending=false;lock()
 });
 window.addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat&&playing&&!dialog&&full()){e.preventDefault();toggle()}
  if(e.key==='Escape'&&lockedCursor()){enabled=false;document.exitPointerLock();e.stopImmediatePropagation()}
 },true);
 let minY=1,motion=null,usesPointer=false;
 function measure(){
  if(!lockedCursor())return;
  minY=canvas.getBoundingClientRect().top+1;
  place()
 }
 new ResizeObserver(measure).observe(canvas);
 window.addEventListener('resize',measure);
 function syncAim(){
  tip.classList.toggle('aiming',!!ability&&(pressed||over||canvas)===canvas)
 }
 window.syncFieldPointer=syncAim;
 function place(){
  x=clamp(x,1,innerWidth-2);
  y=clamp(y,minY,innerHeight-2);
  tip.style.transform='translate3d('+x+'px,'+y+'px,0)';
 }
 function asPointer(el,name,e){
  el?.dispatchEvent(new PointerEvent(name,{bubbles:!name.endsWith('enter')&&!name.endsWith('leave'),cancelable:true,
   pointerType:'mouse',pointerId:91,isPrimary:true,clientX:x,clientY:y,buttons:e.buttons,button:e.button,
   shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey}))
 }
 function hover(el,e){
  if(over===el)return;
  if(over){over.classList.remove('virtualHover');asPointer(over,'pointerleave',e)}
  over=el;syncAim();
  if(el){if(el.matches('button'))el.classList.add('virtualHover');asPointer(el,'pointerenter',e)}
 }
 function target(){
  const node=document.elementFromPoint(x,y);
  return node?.closest('button,input,select')||node||canvas
 }
 // Movement only adjusts a composited cursor. Coalesce hit testing and hover
 // dispatch until the next draw, flushing before clicks, drags and wheel input.
 function flush(){
  if(!motion||!lockedCursor())return;
  const e=motion;motion=null;
  const el=target();
  hover(el,e);
  if(pressed===mini){miniMove({clientX:x,clientY:y,button:-1});return}
  asPointer(pressed||el,'pointermove',e)
 }
 window.flushFieldPointer=flush;
 function redirect(e){
  if(!lockedCursor()||!e.isTrusted)return;
  e.stopImmediatePropagation();
  if(e.type==='pointermove'||e.type==='mousemove'){
   // Chromium sends both streams under lock. Consume every delta exactly once.
   if(e.type==='pointermove')usesPointer=true;
   else if(usesPointer)return;
   const gain=val51('rate.mouse');
   x+=e.movementX*gain;y+=e.movementY*gain;motion=e;place();
   return
  }
  if(e.cancelable)e.preventDefault();
  if(e.type==='click'||e.type==='contextmenu')return;
  if(e.type==='pointerdown'||e.type==='pointerup')usesPointer=true;
  else if(usesPointer&&e.type!=='wheel')return;
  flush();
  const el=target();hover(el,e);
  if(e.type==='pointerdown'||e.type==='mousedown'){
   if(pressed)return;
   if(e.button===2&&el.matches('.castSlot')){el.oncontextmenu?.(e);return}
   pressed=el;asPointer(el,'pointerdown',e)
  }else if(e.type==='pointerup'||e.type==='mouseup'){
   const held=pressed;pressed=null;syncAim();
   if(!held)return;
   asPointer(held,'pointerup',e);
   if(held===el&&e.button===0&&el.matches('button'))el.click()
  }else if(e.type==='wheel'){
   const scrollable=el.closest('#dock,#recruit,#pages');
   if(scrollable)scrollable.scrollLeft+=e.deltaY;
   else canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:e.deltaY,clientX:x,clientY:y}))
  }
 }
 for(const type of ['mousemove','mousedown','mouseup','wheel','click','contextmenu','pointerdown','pointermove','pointerup'])
  window.addEventListener(type,redirect,{capture:true,passive:type.endsWith('move')});
 document.addEventListener('pointerlockchange',()=>{
  busy=false;usesPointer=false;motion=pressed=drag=null;resetEdge();tip.hidden=!lockedCursor();
  if(lockedCursor()){measure();syncAim();notify('鼠标已锁定 · F8 恢复顶部操作')}
  else{hover(null,{});pointer=null;hovered=null}
  update()
 });
 document.addEventListener('pointerlockerror',()=>{if(busy)reject()});
 window.addEventListener('blur',release);
 window.addEventListener('focus',update);
 window.addEventListener('resize',update);
 document.addEventListener('fullscreenchange',()=>{enabled=true;update()});
 const watch=new MutationObserver(update);
 for(const el of [$('play'),$('veil'),$('tree4'),$('bigmap')])watch.observe(el,{attributes:true,attributeFilter:['hidden']});
 return {down}
})();
function tryConfine(e){mouseFence.down(e)}
