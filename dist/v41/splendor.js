'use strict';
// A render clock separate from combat ticks. Key onset times by tick index so that
// repeated network snapshots, replays and different refresh rates agree.
const Motion=(()=>{
 let now=0,owner=null,prev=-1,stepStart=0;
 const arrivals=new Map();
 function step(delta){
  if(owner!==game||game.frame<prev){
   owner=game;now=0;arrivals.clear();prev=-1
  }
  now+=Math.min(.25,delta);
  if(prev!==game.frame){
   prev=game.frame;stepStart=now;
   arrivals.set(prev,now);
   for(const key of arrivals.keys())if(prev-key>100)arrivals.delete(key)
  }
 }
 function age(born){
  return owner===game&&arrivals.has(born)?now-arrivals.get(born):Math.max(0,(game.frame-born)*DT*PACE)
 }
 function fx(z){
  const born=game.frame-Math.max(0,Math.round((z.d-z.life)/DT)-1);
  return Math.min(1,age(born)/z.d)
 }
 function impact(u){
  return u.hit>0?Math.max(0,1-age(game.frame-Math.round((.15-u.hit)/DT))/.15):0
 }
 return {step,age,fx,impact,get time(){return now},get sub(){return Math.min(DT,(now-stepStart)*(typeof rate==='number'?rate:1)/PACE)}}
})();
/* 时间轴以对局帧为准。只读经过视野过滤的对象，在正交相机投影后合成；
   不写回模拟，不读取帧缓冲，不为粒子分配 Three 对象。 */
const Splendor = (() => {
  const {sin,cos,PI,min,max,hypot,floor,sqrt} = Math;
  const tau = PI*2, ice = '#8fe5ff', foam = '#54cbff', jade = '#55ffce',
        flame = '#ff813a', sun = '#ffcd50', mist = '#bc9dff', toxin = '#c4ff65',
        warm = '#fff1ad', white = '#fffdf1', fire = '#ff5e39';
  const pigment = [jade,'#ff6756',sun], spirit = [jade,foam,sun];
  const stone = [jade,ice,warm,'#ffa488','#c6adff'];
  const saturate = v => min(1,max(0,v));
  const fract = x => x-floor(x);
  const seed = i => fract(sin(i*41.277+12.71)*17739.727);
  const at = (p,q,u) => ({x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u});
  let px,sy,up,time,part,lite,count;
  let eye,frame = -1;
  const games=new WeakSet();
  const seen = new Map(), atlas = new Map();

  // A short metallic partial, a resonant body and filtered air for each sound.
  // All notes share the player's audio switch. Scatter uses an independent RNG.
  let stamp=-1, readyAt=[0,0,0], noise;
  const voices=new Set();
  function quiet(){
    for(const node of voices)node.stop();
    voices.clear();readyAt=[0,0,0];stamp=-1;
  }
  function cue(f,p,kind,onset,k=0){
    if(!sound||!audioCtx||audioCtx.state!=='running'||dialog||scrubbing||
       onset<=stamp||onset>game.frame||!inside(p,0)||voices.size>=24)return;
    const ac=audioCtx,now=ac.currentTime;
    if(readyAt[kind]>now)return;
    readyAt[kind]=now+[.14,.52,.38][kind];
    const x=p.x/view.w*2-1,y=p.y/view.h*2-1,large=kind!==0;
    const bus=ac.createGain();
    bus.gain.value=(large?.76:.68)/(1+.33*(x*x+y*y));
    if(ac.createStereoPanner){
      const pan=ac.createStereoPanner();pan.pan.value=x*.64;bus.connect(pan);pan.connect(ac.destination);
    }else bus.connect(ac.destination);
    function note(start,end,vol,length,wait=0,type='sine',attack=.009){
      const env=ac.createGain(),t=now+wait;
      const air=type==='air';
      const node=air?ac.createBufferSource():ac.createOscillator();
      let pitch;
      if(air){
        if(!noise){
          noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
          let n=15737,arr=noise.getChannelData(0);
          for(let i=0;i<arr.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;arr[i]=n/2147483648-1}
        }
        node.buffer=noise;
        const filter=ac.createBiquadFilter();
        filter.type='bandpass';filter.Q.value=.81;pitch=filter.frequency;
        node.connect(filter);filter.connect(env);
      }else{
        node.type=type;node.connect(env);pitch=node.frequency;
      }
      pitch.setValueAtTime(start,t);pitch.exponentialRampToValueAtTime(end,t+length);
      env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(vol,t+attack);
      env.gain.exponentialRampToValueAtTime(.0001,t+length);
      env.connect(bus);node.start(t);node.stop(t+length+.01);
      voices.add(node);node.onended=()=>{voices.delete(node);node.disconnect();env.disconnect()};
    }
    if(kind===2){
      note(146,38,.124,1.29,.012);note(2800,88,.218,1.24,0,'air');
      note(310,67,.052,.44,.064,'triangle');return;
    }
    const deep=[3,8,15,17,21].includes(k);
    const base=[392,220,293.66][f]*(large||deep ? .5 : 1);
    const tail=large?1.4:.52;
    if(!f){
      note(base,base,.032,tail);note(base*2.011,base*2,.023,tail*.69,.024);
      note(base*3.57,base*3.51,.012,tail*.39,.013);
      note(2300,470,.049,tail*.56,0,'air');
    }else if(f===1){
      note(base,base*.36,.054,tail,0,'triangle');
      note(180,1370,.119,tail*.83,0,'air',.074);
      note(870,95,.082,tail,.064,'air',.08);
    }else{
      note(base*1.5,base,.048,tail*.52,0,'triangle');
      note(base*3,base*2.99,.016,tail,.017);
      note(3300,315,.085,tail*.74,0,'air');
    }
    if(large)note(118,49,.084,1.17,.024);
  }

  // Small cached falloff textures replace per-frame gradients and shadowBlur.
  function light(x,y,r,col,opacity,ratio=1) {
    if(opacity<.015||r<.35||count<=0)return;
    let tile=atlas.get(col);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=72;
      const pen=tile.getContext('2d'),g=pen.createRadialGradient(36,36,0,36,36,36);
      for(const [d,a] of [[0,'ff'],[.12,'de'],[.28,'8a'],[.52,'3b'],[.8,'0c'],[1,'00']])g.addColorStop(d,col+a);
      pen.fillStyle=g;pen.fillRect(0,0,72,72);atlas.set(col,tile);
    }
    count--; c.globalAlpha=min(1,opacity);
    c.drawImage(tile,x-r,y-r*ratio,r*2,r*ratio*2);
  }
  function stroke(col,w,alpha){
    if(w<=0||alpha<=.015||count<=0)return;
    count--; c.globalAlpha=min(1,alpha);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function fill(col,alpha){
    if(alpha<=.015||count<=0)return;
    count--; c.globalAlpha=min(1,alpha);c.fillStyle=col;c.fill();
  }
  function line(x,y,u,v,col,w,a){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(col,w,a);
  }
  function star(x,y,r,col,a) {
    if(a<.025||r<=0||count<=0)return;
    light(x,y,r*2,col,a*.59);
    const core=r*.107;
    c.beginPath();c.moveTo(x-r,y);
    c.lineTo(x-core,y-core);c.lineTo(x,y-r*1.28);c.lineTo(x+core,y-core);
    c.lineTo(x+r,y);c.lineTo(x+core,y+core);c.lineTo(x,y+r*1.28);c.lineTo(x-core,y+core);
    fill(white,a);
    if(!lite&&r>7)light(x,y,r*.54,white,a);
  }
  function sweep(p,r,phase,span,col,w,a,flat=sy){
    if(r<.5||a<.015||count<=0)return;
    c.beginPath();c.ellipse(p.x,p.y,r,r*flat,0,phase,phase+span);stroke(col,w,a);
  }
  function beam(p,q,col,w,a){
    if(!lite)line(p.x,p.y,q.x,q.y,col,w*7,.13*a);
    line(p.x,p.y,q.x,q.y,col,w*2.6,.58*a);
    line(p.x,p.y,q.x,q.y,white,max(.8,w),a);
  }
  // A hand-tip and a target are projected separately, so a high-ground shot
  // and a dive to the river line up from any angle, even on a rotated view.
  function bolt(p,q,col,a,phase){
    const dx=q.x-p.x,dy=q.y-p.y,len=hypot(dx,dy)||1;
    const n=min(24,max(4,floor(len/11))),r=min(11*px,len*.16);
    let last=p;
    for(let i=1;i<=n;i++){
      const u=i/n,k=(seed(i+phase)-.5)*r*(i<n?1:0);
      const v={x:p.x+dx*u-k*dy/len,y:p.y+dy*u+k*dx/len};
      beam(last,v,col,1.2,a);
      if(!lite&&i%4===1)line(v.x,v.y,v.x-k-dy*.094,v.y+k+dx*.094,col,.85,a*.7);
      last=v;
    }
  }
  // Analytic arcs with gravity. Drawing does not depend on the render rate.
  function scatter(p,col,u,r,n,key=0,energy=1){
    if(u<0||u>=1||count<=0)return;
    if(lite)n=Math.ceil(n*.4);
    for(let i=0;i<n&&count>0;i++){
      const d=seed(i+key),angle=i*2.4+key,vel=r*(.54+d*.6),t=u*(.87+.54*seed(i+116+key));
      if(t>1)continue;
      const vx=cos(angle)*vel,vy=sin(angle)*vel*sy-vel*up*(1.1+d),
            x=p.x+vx*t,y=p.y+vy*t+up*vel*1.9*t*t,hot=energy*(1-t*t);
      const w=min(2.8,.55+px*(.48+d*.88)),tail=.05+.1*d;
      line(x,y,x-vx*tail,y-(vy+up*3.8*vel*t)*tail,i%3?col:white,w,hot);
      if(!lite&&i%3===0)light(x,y,w*4,col,hot*.76);
    }
  }
  function inside(p,r=0){
    return p.x>-r&&p.x<view.w+r&&p.y>-r&&p.y<view.h+r;
  }
  function slash(p,q,col,u,key,big){
    const a=Math.atan2(q.y-p.y,q.x-p.x),flip=(key&1)?1:-1;
    const w=px*(big?52:31),length=w*(1.35-.24*u);
    const angle=a+flip*(u-.6)*1.87;
    const x=q.x+cos(angle)*w*.16,y=q.y+sin(angle)*w*.16;
    const nx=cos(angle)*w,ny=sin(angle)*w,dx=-sin(angle)*length*flip,dy=cos(angle)*length*flip;
    const alpha=sin(PI*(u*.89+.085));
    c.beginPath();c.moveTo(x-dx*.48-nx*.42,y-dy*.48-ny*.42);
    c.quadraticCurveTo(x+nx*.48,y+ny*.48,x+dx*.85-nx*.57,y+dy*.85-ny*.57);
    c.quadraticCurveTo(x+nx*.24,y+ny*.24,x-dx*.48-nx*.42,y-dy*.48-ny*.42);
    fill(col,.5*alpha);stroke(white,.94,alpha);
    if(!lite){
      c.beginPath();c.moveTo(x-dx*.39-nx*.5,y-dy*.39-ny*.5);
      c.quadraticCurveTo(x+nx*.11,y+ny*.11,x+dx*.45-nx*.06,y+dy*.45-ny*.06);
      stroke(col,1.3,alpha*.7);
    }
    scatter(q,warm,u,w*.86,5,key,.76);
  }
  function attack(z,u) {
    const f=max(0,paint.indexOf(z.c)),trait=z.trait;
    const p=project(z,(z.srcW||0)*.56+(z.srcAir?58:0)),q=project({x:z.tx,y:z.ty},(z.dstW||0)*.43+(z.dstAir?58:0));
    if(!inside(p,340*px)&&!inside(q,340*px))return;
    const poison=trait==='plague'||trait==='venom',frost=trait==='frost'||trait==='freeze';
    const col=poison?toxin:frost?ice:trait==='moon'?mist:trait==='fire'?flame:pigment[f];
    const key=floor(z.x*.73+z.ty);
    if(z.melee){
      slash(p,q,col,u,key,trait==='cleave'||trait==='quake'||z.kind===3);
      return;
    }
    if(trait==='beam'||trait==='hydra'||trait==='arc'||z.kind==null){
      const a=sin(.22+u*2.88);
      if(trait==='beam')beam(p,q,col,px*(1.5+2*a),a);
      else bolt(p,q,trait==='arc'?ice:col,a,key+floor(u*3));
      light(p.x,p.y,18*px,col,.79*a);star(q.x,q.y,15*px,col,a);return;
    }
    const heavy=z.kind===8||trait==='bomb'||trait==='fire'||trait==='dawn';
    const rad=(heavy?6.2:3.5)*px,top=px*(heavy?58:poison?32:frost?4:16)*up;
    const head=saturate(u*1.04),n=lite?3:heavy?9:6;
    let h;
    for(let j=n;j>=0;j--){
      const t=max(0,head-j*(heavy?.49:.32)/n),b=at(p,q,t),a=1-j/(n+1);
      b.y-=4*t*(1-t)*top;
      if(h){
        if(!lite)line(h.x,h.y,b.x,b.y,col,rad*2*a,.22*a);
        line(h.x,h.y,b.x,b.y,j<2?white:col,.55+rad*.63*a,a*.92);
        if(heavy||poison)light(b.x+sin(key+j)*j*.72,b.y+cos(key-j)*j*.63,rad*(a*2+.5),col,a*.67);
      }
      h=b;
    }
    if(heavy)scatter(h,warm,.44,rad*2.7,4,key+floor(head*5),.85);
    light(h.x,h.y,rad*3.8,col,.98);light(h.x,h.y,rad*1.3,white,.98);
    if(frost||trait==='moon')star(h.x,h.y,rad*2,col,1);
  }
  function bloom(p,r,col,u) {
    // Four discontinuous tapered wave fronts leave the centre readable.
    const v=1-(1-u)**3;
    if(r<18||u<.05)light(p.x,p.y,r*.79,col,.52*(1-u),sy);
    for(let j=0;j<4;j++){
      const d=j*PI/2+u*.78;
      sweep(p,r*v,d,1.16,col,1+3.2*px*(1-u)**2,.8*(1-u));
      if(!lite)sweep(p,r*(v*.81+.08),d+.64,.54,white,1.1,.61*(1-u));
    }
  }
  function mote(p,col,r,key,a=1) {
    const u=fract(key*.8143+time*.47);
    const theta=key*2.4+u*.92;
    const v=sqrt(seed(key))*r;
    const x=p.x+cos(theta)*v,y=p.y+sin(theta)*v*sy-up*r*.84*u;
    const power=sin(u*PI)*a;
    light(x,y,6*px,col,power);
    line(x,y,x+cos(theta)*1.1*px,y+(2+u*3)*px,white,.7+px*.5,power);
  }
  function petal(x,y,t,r,col,a) {
    const dx=cos(t)*r,dy=sin(t)*r*sy,bx=-sin(t)*r*.44,by=cos(t)*r*sy*.44;
    c.beginPath();c.moveTo(x-dx,y-dy);
    c.quadraticCurveTo(x+bx,y+by,x+dx,y+dy);
    c.quadraticCurveTo(x-bx,y-by,x-dx,y-dy);
    fill(col,a);stroke(white,.8,a*.8);
  }
  function boundary(z,fade,age){
    // Follow the same terrain samples as the units on slopes and riverbanks.
    const col=spirit[z.f],n=[5,7,10][z.f],step=tau/n;
    const tail=.82+.14*sin(age*3.6),samples=lite?36:90;
    const point=(t,r)=>project({x:z.x+r*cos(t),y:z.y+r*sin(t)},2);
    c.globalCompositeOperation='source-over';
    c.beginPath();
    for(let i=0;i<samples;i++){
      const b=point(tau*i/samples,z.r);
      c.lineTo(b.x,b.y);
    }
    c.closePath();
    fill(col,.068*fade);stroke('#182334',2.65,fade*.57);
    stroke(col,1.28,fade*.96);
    c.globalCompositeOperation='lighter';
    if(lite)return;
    for(let i=0;i<n;i++){
      const t=i*step+age*.28,q=point(t,z.r),d=point(t,z.r*.938);
      c.beginPath();
      for(let j=0;j<=10;j++){
        const b=point(t+.032+step*.077*j,z.r*.957);
        c.lineTo(b.x,b.y);
      }
      stroke(col,1.1,fade*tail*.64);
      line(q.x,q.y,d.x,d.y,white,1.2,.82*fade);
      light(q.x,q.y,px*10,col,fade*.79);
    }
  }
  function rite(z){
    const p=project(z),r=z.r*px,age=[12,10,6.8][z.f]-z.left+part,fade=saturate(z.left*2);
    if(!inside(p,r*3.2))return;
    const m=lite?12:27;
    const onset=game.frame-Math.round((age-part)*20)+1;
    cue(z.f,p,1,onset);
    if(z.f===2)cue(2,p,2,onset+35);
    boundary(z,fade,age);
    if(!z.f){
      // Five colours of ritual jade, interwoven across an opening lotus.
      const open=sin(PI*.5*saturate(age*1.3)),w=sin(time*3.4)*.16+.66;
      const r1=r*.88*open;
      for(let i=0;i<5;i++){
        const theta=age*PACE*.27+i*tau/5,j=stone[i];
        const x=p.x+cos(theta)*r1,y=p.y+sin(theta)*r1*sy;
        const h=(.38+sin(age*2+i*2.6)*.11)*r*open*up;
        light(x,y,26*px,j,.62*fade,sy*.48);
        light(x,y-h*.5,13*px,j,fade*.15,1+h/(21*px));
        line(x,y,x,y-h,j,1,fade*.45);
        star(x,y-h,10*px,j,w*fade);
        if(!lite){
          for(let sign of [1,-1]){
            const d=theta+sign*.6;
            c.beginPath();c.moveTo(p.x,p.y);
            c.quadraticCurveTo(p.x+r1*.75*cos(d),p.y+r1*.75*sin(d)*sy,x,y);
            stroke(j,1.4,w*.42*fade);
          }
          const d=theta+PI*.17;
          petal(p.x+cos(d)*r1*.74,p.y+sin(d)*r1*.74*sy,d,r1*.22,j,.24*fade);
        }
      }
      for(let j=0;j<m;j++)mote(p,stone[j%5],r,j,fade*.93);
    }else if(z.f===1){
      // Curled crests mark the direction of the flood without a solid disc.
      for(let j=0;j<(lite?4:8);j++){
        const v=fract(age*PACE*.76+j*.618);
        const b=age*PACE*.71+j*2.4;
        const a=fade*sin(PI*v),d=r*(.24+v*.76);
        const x=p.x+cos(b)*d,y=p.y+sin(b)*d*sy;
        c.beginPath();c.ellipse(p.x,p.y,d,d*sy,0,b-1.43,b);
        c.quadraticCurveTo(x-sin(b)*r*.17,y+cos(b)*r*.12,x-cos(b)*r*.08,y-sin(b)*r*.13);
        stroke(foam,3.7*px,a*.46);stroke('#c6ffff',1.23*px,.98*a);
        light(x,y,r*.12,ice,a*.55);
        if(!lite)for(let i=0;i<4;i++){
          const h=fract(i*.23+age*PACE*1.46+j);
          light(x+cos(b+i*.41)*d*h*.36,y+sin(b+i*.41)*d*h*.22-up*r*.45*h*(1-h),2.8*px,white,a*(1-h));
        }
      }
      if(age<1)scatter(p,ice,age,r,20,9);
    }else{
      // Keep the ten suns aligned to the authoritative impact, then collapse into a single impact.
      const dt=(age-1.8)*PACE,a=fade*(.8+.2*cos(time*4));
      if(dt<.3)for(let j=0;j<10;j++){
        const t=age*PACE*.8+j*tau/10,u=saturate(1+dt/.56),fall=u*u*u;
        const rad=r*(.9-.52*fall),x=p.x+cos(t)*rad,y=p.y+sin(t)*rad*sy,
              h=(up*r*(1.33+.24*sin(2*t)))*(1-fall),op=saturate(1-dt/.3);
        light(x,y,px*20,flame,.62*op,sy*.5);
        line(x,y,x,y-h,sun,px,op*(.33+.67*fall));
        light(x,y-h,px*(23+25*fall),flame,.92*op);
        light(x,y-h,px*9,white,.94*op);
        if(!lite)sweep({x,y:y-h},px*7,j*.66,5.86,white,1.22*px,op*.74,1);
      }
      if(dt>=0&&dt<.86){
        const x=p.x,y=p.y,u=dt/.86;
        light(x,y,r*1.56,sun,(1-u)*.54,sy);
        light(x,y-up*r*.71,r*.53,flame,(1-u)**2,4);
        star(x,y,px*41,sun,(1-u)**2);
        light(x,y,r*.95,warm,(1-u)**2,.062);
        scatter(p,sun,u,r*1.15,28,14);
      }
      if(dt>=0)for(let j=0;j<m;j++)mote(p,j%2?fire:sun,r*1.06,j,a);
    }
  }
  function channel(z,p,age,a){
    const q=project(z.b,6);
    const dx=q.x-p.x,dy=q.y-p.y,len=hypot(dx,dy)||1;
    const r=z.r*px,w=dx/len*r*sy,h=-dy/len*r;
    const tag=z.tag;
    if(tag==='雷'){bolt(p,q,ice,a,floor(time*18));return}
    if(tag==='日食'){
      const source=project(z,43),d=sin(age*tau/5)*.35+.65;
      beam(source,q,sun,(3+d)*px,a);light(q.x,q.y,24*px,flame,a);
      light(source.x,source.y,26*px,sun,a);
      c.beginPath();c.arc(source.x,source.y,10*px,0,tau);fill('#170c16',a);stroke(warm,1.6*px,a);
      scatter(q,sun,fract(age/5),33*px,7,floor(age*.2));
      return;
    }
    const fireTrail=tag==='走火'||tag==='划昼';
    const col=tag==='疾风'?sun:tag==='玉契'?jade:fireTrail?flame:tag==='九曲'?'#de88ff':tag==='填隙'?warm:tag==='迴翎'?white:
      tag==='昼夜两仪'?jade:foam;
    const n=lite?4:fireTrail?15:9;
    for(let i=0;i<n;i++){
      const t=fract(age*.029+i*.618),u=fireTrail?(i+.5)/n:t;
      const s=sin(i*12.7+age*.08)*.76,x=p.x+dx*u+h*s,y=p.y+dy*u+w*s;
      if(fireTrail){
        const k=sin(PI*t)*a;
        light(x,y-23*t*px,13*px,col,k*.92,1.67);
        line(x,y-42*t*px,x+2*px,y-37*t*px,warm,1.18*px,k);
      }else{
        const alpha=a*sin(PI*t);
        light(x,y,12*px,col,alpha*.42);
        line(x-dx*.087,y-dy*.087,x,y,col,1.46*px,alpha);
        if(tag==='填隙')petal(x,y,time+i*2.1,px*5,col,alpha);
      }
    }
    if(tag==='迴翎'||tag==='九曲'){
      const f=fract(age/(z.end-z.from)),t=tag==='迴翎'?sin(PI*f):f;
      const b=at(p,q,t);b.y-=45*px*up*sin(t*PI);
      star(b.x,b.y,12*px,col,a);
    }
  }
  function field(z) {
    if(!z.tag||z.tag==='歧踪'||z.tag==='辨迹')return;
    const p=project(z,4),r=z.r*px,a=saturate((z.end-game.frame)*.24);
    if(!inside(p,r+px*(z.b?340:80))||a<=0)return;
    const age=game.frame-z.from+part*20,t=age*DT*PACE,tag=z.tag;
    if(z.b){channel(z,p,age,a);return}
    if(tag==='月缺'){
      const m=z.flip<=game.frame;
      const inner=m?0:60/r*px,outer=m?60/r*px:1;
      for(let j=0;j<(lite?3:10);j++){
        const v=fract(t*.4+j*.618),d=.3*t+j*2.4;
        sweep(p,r*(inner+(outer-inner)*v),d,.42,mist,1.7*px,a*.62*sin(v*PI));
      }
      sweep(p,r,t,PI*1.62,'#efe7ff',1.7*px,a*.72);
      star(p.x+cos(t)*r,p.y+sin(t)*r*sy,8*px,mist,a);return;
    }
    if(tag==='校晷'||tag==='望烽'||tag==='援军'){
      const k=tag==='校晷'?fire:sun;
      const u=saturate(age/(z.end-z.from));
      for(let j=0;j<8;j++){
        const d=t+j*PI*.25;
        const dx=cos(d)*r,dy=sin(d)*r*sy;
        line(p.x+dx,p.y+dy,p.x+dx*.8,p.y+dy*.8,warm,1.9,a);
        sweep(p,r*(1-u),d,.46,k,1.3*px,a);
      }
      star(p.x,p.y,px*10,k,a);return;
    }
    if(tag==='九声'){
      const k=fract(age/16);
      for(let j=0;j<3;j++){
        const d=j*tau/3+Math.ceil(age/16)*1.76+orbit,b={x:p.x+cos(d)*35*px,y:p.y+sin(d)*35*px*sy};
        light(b.x,b.y,33*px,mist,a*(1-k),sy);
        sweep(b,px*(5+43*k),d,5.48,foam,1.84*px,a*(1-k));
      }
      return;
    }
    const venom=tag==='迁疫'||tag==='孵瘴',heal=tag==='甘霖移庭'||tag==='玉契';
    const col=venom?toxin:heal?jade:tag==='折光'?sun:tag==='留波'?ice:foam;
    for(let i=0;i<(lite?3:7);i++){
      const u=i*2.4+t*.78;
      if(heal||venom)mote(p,col,r,i,a*.7);
      else sweep(p,r*(.3+.1*i),u,.6,col,1.5*px,a*.53);
      if(heal)petal(p.x+cos(u)*r*.66,p.y+sin(u)*r*sy*.66,u+.5,r*.08,col,a*.53);
      if(venom)light(p.x+cos(u)*r*.55,p.y+sin(u)*r*.55*sy,r*.48,col,a*.14,sy);
    }
  }
  function collapse(z,u){
    const p=project(z,ground(z)?3:58*(1-u)),r=z.w*px,col=pigment[z.f];
    if(!inside(p,r*2))return;
    const wall=buildType(z.k);
    if(wall){
      c.globalCompositeOperation='source-over';
      for(let i=0;i<(lite?3:8);i++){
        const d=i*2.4,x=p.x+r*cos(d)*(.22+.25*u),y=p.y+r*(.22*sin(d)*sy-u*.46);
        light(x,y,r*(.21+u*.33),'#534537',sin(u*PI)*.62);
      }
      c.globalCompositeOperation='lighter';
      scatter(p,flame,u,r*.9,18,42);
      light(p.x,p.y-r*.19,r*.63,flame,(1-u)*.78);
    }else{
      scatter(p,warm,u,r*.66,9,floor(z.y));
      for(let i=0;i<(lite?2:6);i++){
        const x=p.x+sin(i*2.4+u*3)*r*(.11+.35*u),y=p.y-r*(i*.09+u*u*1.26);
        light(x,y,px*8,col,sin(PI*u)*.86);
        petal(x,y,u*5+i,px*(2+i%3),col,sin(PI*u)*.86);
      }
    }
  }
  function guard(p,r,col,id,a){
    const d=(time*.75+id*.96)%tau;
    for(let i=0;i<3;i++){
      const t=d+i*tau/3;
      const x=p.x+r*cos(t),y=p.y+r*sy*.65*sin(t),dx=sin(t)*r*.49;
      c.beginPath();c.moveTo(x,y-r*.65);c.lineTo(x+dx,y-r*.39);
      c.lineTo(x+dx*.82,y+r*.24);c.lineTo(x,y+r*.58);
      c.lineTo(x-dx*.82,y+r*.24);c.lineTo(x-dx,y-r*.39);c.closePath();
      fill(col,.072*a);stroke(col,1.07,.56*a);
      if(!lite)line(x-dx,y-r*.39,x,y-r*.65,white,.83,.87*a);
    }
  }
  function unit(a,p,e) {
    const col=spirit[a.f],r=a.w*px,h=lift(a);
    const id=a.id,b={x:p.x,y:p.y+.18*up*r};
    if(Motion.impact(a)>0){
      const v=1-Motion.impact(a);
      const k=a.ward||a.shield?col:warm;
      const j=seed(id+floor((game.frame+a.hit*20)*.5));
      const impact={x:b.x+(j-.5)*r*.43,y:b.y-.08*r};
      light(impact.x,impact.y,r*.41,k,.72*(1-v));
      scatter(impact,k,v,r*.55,lite?3:6,id,.84);
      if(!lite)star(impact.x,impact.y,r*.19,k,1-v);
    }
    if(a.shield>0||a.ward>0||a.cover>game.frame)
      guard(b,r*.46,col,id,a.hit>0?1.55:.84);
    if(a.stun>0)for(let i=0;i<3;i++){
      const t=time*4+i*tau/3;
      star(p.x+cos(t)*r*.27,p.y-r*.33+sin(t)*r*.12,px*4,ice,.93);
    }
    if(a.dot>0&&!lite){
      const fireDot=a.dotD>4.5;
      for(let j=0;j<3;j++)mote(b,fireDot?flame:toxin,r*.37,id+j,.82);
    }
    if(a.wind){
      const d=arts[a.f*100+a.k];
      const k=1-saturate((a.wind.end-game.frame-part*20)/(d?.wind||6));
      for(let j=0;j<(lite?3:6);j++){
        const t=j*2.4+time*4.7;
        const u=(.07+.68*(1-k))*r;
        const x=p.x+u*cos(t),y=p.y+u*sy*sin(t)-k*r*.14;
        light(x,y,px*(6+7*k),col,.8);
        line(x,y,x+sin(t)*u*.43,y-cos(t)*u*.43,col,1.55*px,.74);
      }
    }
    if(a.lastD!=null){
      const u=Motion.age(a.lastD)/.65;
      if(u>=0&&u<1){
        cue(a.f,p,0,a.lastD,a.k);
        const w=r*(.22+u*.44),y=p.y-r*u*.44;
        for(let j=0;j<(lite?3:6);j++){
          const t=j*tau/6+u*3;
          const x=p.x+w*cos(t),v=y+w*.6*sin(t);
          petal(x,v,t+u,w*.18,col,1-u);
          light(x,v,w*.33,col,.82*(1-u));
        }
        light(p.x,p.y,w*1.15,col,.55*(1-u),1.25);
        if(e?.aim&&e.aimFrame===a.lastD&&game.visible(me,e.aim)){
          const q=project(e.aim,19),to=at(p,q,min(1,u*2.5));
          if(a.k===18&&a.f===0)bolt(p,to,ice,1-u,id+floor(u*4));
          else if(a.k===16||a.k===2||a.k===15){
            const tail=at(p,q,max(0,min(1,u*2.5-.38)));
            beam(tail,to,col,px,1-u);
            light(to.x,to.y,15*px,col,.89*(1-u));
          }
        }
      }
    }
    if(e&&Motion.age(e.born)<.8){
      const u=saturate(Motion.age(e.born)/.8);
      const q=project(a,h);
      bloom(q,r*.57,col,u);
      if(!lite)for(let j=0;j<5;j++){
        const x=q.x+r*.31*cos(j*2.4),y=q.y+r*.22*sin(j*2.4)-u*r;
        line(x,y,x,y+r*.3,col,2.1*px,1-u);
        light(x,y,px*7,white,.92*(1-u));
      }
    }
    if(e?.dash&&Motion.age(e.dash.start)<.45&&game.visible(me,e.dash)){
      const u=saturate(Motion.age(e.dash.start)/.45);
      const q=project(e.dash,h+a.w*.55),first=at(q,p,u*u);
      for(let j=-1;j<=1;j++){
        const shift=j*r*.18;
        c.beginPath();c.moveTo(first.x,first.y+shift*.32);
        c.quadraticCurveTo((first.x+p.x)*.5,(first.y+p.y)*.5+shift,p.x,p.y+shift*.73);
        stroke(col,(j?1.36:3.21)*px,(1-u)*(j?.74:.45));
      }
      light(p.x,p.y,12*px,col,.48*(1-u));
    }
    if(a.work&&count>0){
      const built=saturate(1-a.work/kinds[a.f][a.k][6]);
      const q=project(a,6+1.04*built*a.w);
      for(let i=0;i<(lite?1:3);i++){
        const u=fract(time*1.76+i*.36),k=floor(time*1.76+i*.36)+i*67;
        const x=q.x+(seed(k+id)-.5)*r*.6,y=q.y+sin(k*42+id)*r*.14;
        star(x,y,px*9,warm,1-u);
        scatter({x,y},warm,u,20*px,4,id,.83);
      }
    }
  }
  function ambient(a,p){
    const r=a.w*px;
    if(a.walking&&ground(a)&&!a.structure){
      const u=fract(time*1.8+a.id*.66);
      const d=a.dir+orbit;
      const x=p.x-(.11+.42*u)*cos(d)*r,y=p.y-(.11+.42*u)*sin(d)*r*sy+r*.30;
      c.globalCompositeOperation='source-over';
      light(x,y,r*(.09+u*.19),'#d8c89d',sin(PI*u)*.3,sy*.78);
      c.globalCompositeOperation='lighter';
    }
    if(a.structure&&!a.work&&a.hp/a.max<.4){
      const n=a.k===4?6:3;
      for(let j=0;j<n;j++){
        const u=fract(time*.77+j*.38);
        const x=p.x+cos(j*2.4)*r*.27+u*u*r*.25,y=p.y+(j%2?.1:-.08)*r-u*r*.52;
        if(u<.54)light(x,y,r*.13,flame,.95-u,1.7);
        else{
          c.globalCompositeOperation='source-over';
          light(x,y,r*(.06+u*.12),'#312d27',sin(u*PI)*.74);
          c.globalCompositeOperation='lighter';
        }
      }
    }else if(!a.work&&(a.k===4||a.k===12)){
      for(let i=0;i<5;i++)mote(p,spirit[a.f],r*.45,a.id+i,.64);
    }
  }
  function draw(){
    if(!game||!view.w)return;
    c.save();
    c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
    px=view.sx;sy=sin(tilt);up=cos(tilt);
    part=Motion.sub;time=Motion.time;
    const canSee=b=>wide||game.visible(me,b);
    const events=game.fx.length ? game.fx.filter(z=>z.type!==2&&canSee(z)&&
      (z.tx==null||canSee({x:z.tx,y:z.ty}))) : game.fx;
    lite=low||px<.58||events.length>40||game.people.length>210;
    count=low?840:lite?1460:2180;
    // Drop trails on a new game, perspective change or seek. No historical
    // enemy state is retained, including in replays and network snapshots.
    const reset=!games.has(game)||eye!==me||frame>game.frame||game.frame-frame>10;
    if(reset||(!sound&&voices.size))quiet();
    if(reset){seen.clear();stamp=game.frame}
    games.add(game);eye=me;frame=game.frame;
    for(const z of game.rites)if(canSee(z))rite(z);
    for(const z of game.fields||[]){
      if(count<120)break;
      if(z.s===me||wide||(!z.private&&canSee(z)&&(!z.b||canSee(z.b))))field(z);
    }
    for(const z of events){
      if(count<1)break;
      const u=Motion.fx(z);if(u>=1)continue;
      if(z.type===1)attack(z,u);
      else if(z.type===3)collapse(z,u);
      else if(z.type===0){
        const p=project(z,2);
        if(inside(p,z.r*px))bloom(p,z.r*px,z.c,u);
      }
    }
    for(const a of game.people){
      if(a.carrier||(!wide&&!game.sees(me,a)))continue;
      let e;
      if(a.s===me){
        e=seen.get(a.id);
        if(!e){e={x:a.x,y:a.y,born:reset||a.structure?-100:frame};seen.set(a.id,e)}
        if(e.work&&!a.work)e.born=frame;
        if((e.x-a.x)**2+(e.y-a.y)**2>34**2)
          e.dash={x:e.x,y:e.y,start:frame};
        if(a.wind){e.aim=a.wind.pos;e.aimFrame=a.wind.end}
        if(e.aimFrame+13<frame)e.aim=null;
        if(e.dash&&frame-e.dash.start>=9)e.dash=null;
        e.x=a.x;e.y=a.y;e.work=a.work;e.at=frame;
      }
      if(count<=0)continue;
      const active=a.hit||a.shield||a.ward||a.cover>frame||a.stun||a.dot||a.wind||
        a.lastD!=null&&frame-a.lastD<13||a.work||e&&(frame-e.born<16||e.dash);
      if(!active&&(lite||!a.walking&&!a.structure))continue;
      const p=project(a,lift(a)+a.w*.55);
      if(!inside(p,a.w*px*1.66))continue;
      unit(a,p,e);
      if(!lite&&count>150)ambient(a,p);
    }
    for(const [id,e] of seen)if(e.at!==frame)seen.delete(id);
    if(!lite)for(const m of game.mines){
      if(count<45)break;
      if(m.left<=0||!canSee(m))continue;
      const p=project(m,28);
      if(!inside(p,90*px))continue;
      const col=m.ore?sun:jade;
      light(p.x,p.y,px*35,col,.15+.04*sin(time*3+m.x),.8);
      for(let j=0;j<5;j++)mote(p,col,px*37,j+m.idx,.63);
      const u=sin(time*1.93+m.x);
      if(u>.67)star(p.x+px*7,p.y-px*5,px*8,col,(u-.67)*2.6);
    }
    stamp=frame;
    c.restore();
  }
  return {draw};
})();
