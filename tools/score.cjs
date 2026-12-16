// Render the same browser score for the downloadable soundtrack and test its signal.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process'),{maps}=require('../dist/v41/war.js');
(async()=>{
 fs.mkdirSync('build/music',{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  const p=await b.newPage();
  await p.addScriptTag({content:'let sound=false;'+fs.readFileSync('dist/v41/score.js','utf8')});
  for(const i of [8,0,1,2,3,4,5,6,7]){
   const {peak,rms,blocks}=await p.evaluate(async m=>{
    const hz=32000;
    // Render offline in chunks so no more than one phrase is scheduled at once.
    const chunks=[];let max=0,sq=0,size=0;
    for(let part=0;part<4;part++){
     const ctx=new OfflineAudioContext(2,hz*14,hz);
     Soundscape.init(ctx);
     let time=.04;
     for(let j=0;j<16;j++)time+=Soundscape.arrange(m,part*16+j,time,m<8&&part===2,part===2&&m<8);
     const audio=await ctx.startRendering();
     const pcm=new Int16Array(Math.round(hz*(time+3.5))*2);
     for(let s=0;s<2;s++){
      const row=audio.getChannelData(s);
      for(let k=0;k<pcm.length/2;k++){
       const v=row[k];
       max=Math.max(max,Math.abs(v));sq+=v*v;
       pcm[2*k+s]=Math.min(32767,Math.max(-32767,Math.round(v*32767)))
      }
     }
     const bytes=new Uint8Array(pcm.buffer);
     size+=pcm.length;
     const str=[];
     for(let j=0;j<bytes.length;j+=16384)str.push(String.fromCharCode(...bytes.subarray(j,j+16384)));
     chunks.push([time,btoa(str.join(''))])
    }
    return {peak:max,rms:Math.sqrt(sq/size),blocks:chunks}
   },i);
   assert(peak<.999&&rms>.004&&rms<.23);
   const name=maps[i]||'天倾序曲',n=i===8?0:i+1;
   const mix=new Float32Array(32000*2*48);let offset=0,last=0;
   for(const [seconds,part] of blocks){
    const pcm=new Int16Array(Uint8Array.from(Buffer.from(part,'base64')).buffer);
    for(let j=0;j<pcm.length;j++)mix[offset+j]+=pcm[j]/32768;
    last=offset+pcm.length;offset+=Math.round(32000*seconds)*2
   }
   const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','f32le','-ar','32000','-ac','2','-i','pipe:0','-metadata','title='+name,'-metadata','album=天倾 · 山海拓疆','-af','loudnorm=I=-19:TP=-2:LRA=11','-ar','44100','-b:a','160k','build/music/0'+n+'_'+name+'.mp3'],{input:Buffer.from(mix.buffer,0,last*4)});
   assert.equal(result.status,0,result.stderr.toString());
   console.log(name,'peak',peak.toFixed(4),'rms',rms.toFixed(4))
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
