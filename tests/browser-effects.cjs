'use strict';
// From the repository root with Playwright and Chromium installed:
//   CHROME=/usr/bin/chromium node tests/browser-effects.cjs
// No network or web server. An isolated transparent overlay makes fog leaks visible.
const {chromium} = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--autoplay-policy=no-user-gesture-required', '--disable-accelerated-2d-canvas']
  });
  try {
    const page = await browser.newPage({viewport: {width:1000,height:720}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await page.setContent('<canvas id="layer" width="1000" height="720"></canvas>');
    for (const name of ['war.js','splendor.js']) {
      await page.addScriptTag({path:path.join(__dirname, '../dist/v51', name)});
    }
    const stats = await page.evaluate(async () => {
      const canvas = document.getElementById('layer');
      Object.assign(window, {
        view:{x:460,y:1350,sx:1.12,w:1000,h:720}, lag:0, me:0, tilt:.89, orbit:.33,
        low:false, dialog:'', scrubbing:false, sound:true, wide:false,
        game:new War(0,0,()=>{},19,0), audioCtx:new AudioContext(),
        lift:u=>ground(u)?0:58, c:canvas.getContext('2d'),
        project(a,h=0){return {x:a.x,y:a.y-1000-h*.72}}
      });
      await audioCtx.resume();
      let tones=0, air=0;
      const osc=audioCtx.createOscillator.bind(audioCtx);
      const src=audioCtx.createBufferSource.bind(audioCtx);
      audioCtx.createOscillator=()=>{tones++;return osc()};
      audioCtx.createBufferSource=()=>{air++;return src()};
      const draw=()=>{
        c.clearRect(0,0,1000,720);
        Splendor.draw();
        if(c.globalAlpha!==1||c.globalCompositeOperation!=='source-over')throw Error('Context not restored');
      };
      const blank=canvas.toDataURL();
      draw();
      game.sides[0].faith=80;
      if(game.cast(0,{x:450,y:1300}))throw Error('Test cast failed');
      game.tick(0);
      const a=game.own(0,1)[0];
      a.lastD=game.frame;
      draw();
      const signature=canvas.toDataURL(),notes=tones+air;
      if(!tones||!air||blank===signature)throw Error('Missing VFX or layered audio');
      draw();
      if(signature!==canvas.toDataURL()||notes!==tones+air)throw Error('Paused frame changed');
      a.x+=80;a.stun=.8;a.shield=32;a.dot=2;
      draw();
      const snapshot=()=>JSON.stringify([game.people,game.fx,game.fields,game.rites,game.seed]);
      const data=snapshot();
      for(let i=0;i<6;i++)draw();
      if(data!==snapshot())throw Error('Drawing changed the simulation');

      // Render every field family, mixed projectile arcs, deaths and construction.
      sound=false;
      const tags=['疾风','玉契','雷','日食','月缺','望烽','留波','折光','填隙','孵瘴','潮痕',
        '迁疫','援军','甘霖移庭','回音','校晷','九声','九曲','迴翎','走火','划昼'];
      const segments=['疾风','雷','日食','填隙','潮痕','九曲','迴翎','走火','划昼'];
      for(const [i,tag] of tags.entries()){
        game.fields.push({s:0,tag,x:90+i*36,y:1100+(i%4)*120,r:80,from:0,end:88,
          b:segments.includes(tag)?{x:120+i*36,y:1390}:null});
      }
      for(let f=0;f<3;f++){
        for(const z of game.fields)if(z.tag==='月缺')z.flip=f?2:100;
        game.add(0,5,450,1350,true);
        game.rites=[{x:420,y:1380,f,r:140,s:0,delay:0,left:[10,8,5.4][f]}];
        for(const k of [1,2,8,18,19,21]){
          game.fx.push({type:1,trait:traits[f][k],kind:k,c:paint[f],melee:k===1,
            x:410,y:1300+k*2,tx:530,ty:1370,d:.26,life:.26,
            srcW:60,dstW:43,srcAir:k===18||k===19,dstAir:k===2});
        }
        game.fx.push({type:3,x:475,y:1310,f,k:1,w:44,d:.9,life:.9});
        draw();
        for(let i=0;i<15;i++){game.tick(0);low=!!(i%2);draw()}
      }
      if(notes!==tones+air)throw Error('Sound played while muted');

      // A new game must not inherit trails. Exercise hostile and source-only visibility.
      window.game={
        people:[{f:1,s:1,x:40,y:1110,k:1,shield:123}],frame:100,time:5,
        rites:[{x:480,y:1290,f:0,r:140,left:9}],
        fx:[{type:1,x:812,y:1320,tx:331,ty:1230,kind:3,c:'#ffe388',d:.26,life:.15}],
        fields:[{tag:'日食',x:450,y:1370,r:35,s:1,b:{x:740,y:1300}}],
        mines:[{left:55,x:360,y:1200}],visible(){return false},sees(){return false}
      };
      low=false;draw();
      if(canvas.toDataURL()!==blank)throw Error('Hidden effects were visible');
      game.visible=(_,obj)=>obj.x===812||obj.x===450;
      draw();
      if(canvas.toDataURL()!==blank)throw Error('Target in the fog was visible');
      await audioCtx.close();
      return {tones,air,fields:tags.length};
    });
    assert.deepEqual(errors, []);
    console.log('OK FX, audio, pause, fog, no mutation',stats);
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1});
