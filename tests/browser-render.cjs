'use strict';
// Local, deterministic render checks. WebGL timing depends on the machine,
// so assert geometry, terrain picking and draw calls, never a universal FPS.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=new URL(process.argv[2]||'http://127.0.0.1:18540/v51/');
assert(['127.0.0.1','localhost'].includes(url.hostname));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1152,height:720}});
  p.setDefaultTimeout(95000);const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  fs.mkdirSync('evidence',{recursive:true});
  await p.goto(url.href);
  await p.click('#atlas');
  await p.waitForFunction(()=>!!studio);
  await p.click('[data-kind="1"]');
  await p.screenshot({path:'evidence/codex.jpg'});
  await p.click('#bookBack');
  for(let i=0;i<8;i++){
   let row=await p.evaluate(i=>{
    mapID=i;faction=i%3;opponent=(i+1)%3;low=false;startGame();dialog='freeze';
    let g=game;
    let picks=[];
    for(let angle of [0,1.3,2.9]){
     orbit=angle;
     for(let a of [g.start,...g.heights,...g.fords]){
      let q=project(a);
      picks.push(dist(a,atScreen(q.x,q.y)));
     }
    }
    orbit=0;
    const heightRange=[];
    for(let y=0;y<2700;y+=48)for(let x=0;x<4320;x+=48)heightRange.push(heightAt(x,y));
    return {map:g.map,relief:Math.max(...heightRange)-Math.min(...heightRange),
     error:Math.max(...picks),...world.stats};
   },i);
   console.log(row);
   assert(row.levels.length===5 && row.levels[0]+row.levels[1]>0 && row.relief>50 && row.error<2);
   await p.screenshot({path:'evidence/map-'+i+'.jpg'});
   if(i>=3){
    await p.evaluate(()=>{wide=true;view.z=.72;center(1980,1210);render()});
    await p.screenshot({path:'evidence/valley-'+i+'.jpg',quality:92})
   }
   if(!i){
    const focus=await p.evaluate(()=>{
     dialog='';const before=view.z;focusLens();const close=view.z;
     focusLens();dialog='freeze';return [close>before,before===view.z,tilt===.89]
    });
    assert(focus.every(Boolean));
   }
  }
  let crowd=await p.evaluate(()=>{
   wide=true;center(1960,1220);
   for(let j=0;j<120;j++)game.add(0,1,1736+(j%15)*32,1108+Math.floor(j/15)*32);
   view.z=1.03;center(1960,1220);render();
   let standard=world.stats;
   low=true;render();const light=world.stats;
   return {standard,light}
  });
  console.log('120 soldiers',crowd);
  assert.equal(crowd.standard.levels.reduce((a,b)=>a+b),120);
  assert(crowd.standard.calls<=3 && crowd.light.triangles<crowd.standard.triangles);
  assert.deepEqual(errors,[]);
  console.log('PASS 3D scene, atlas, picking, zoom, crowds, LOD');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
