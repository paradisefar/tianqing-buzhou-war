'use strict';
// Round-trip the actor projection over passable grid cells. This exercises
// terrain math without a GPU, including the steeper inspection camera.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../dist/v51/'+name+'.js','utf8');
const source=[read('war'),read('terrain'),'let game,view={x:1400,y:1410,w:1365,h:810,sx:1.26};',
 read('world').split('function worldPos')[0]].join('\n');
vm.runInNewContext(source+`
 for(let m=0;m<maps.length;m++){
  game=new War(0,1,()=>{},32032,m);
  for(const pitch of [.89,.59]){
   tilt=pitch;
   let worst=0,n=0;
   for(let j=0;j<8;j++){
    orbit=j*Math.PI/4;
    for(let y=30;y<H;y+=35)for(let x=30;x<W;x+=40){
     if(!game.walkable[0][cell({x,y})])continue;
     const p=project({x,y}),q=atScreen(p.x,p.y);
     worst=Math.max(worst,Math.hypot(q.x-x,q.y-y));n++;
    }
   }
   assert(n>40000 && worst<1);
   console.log('PASS map',m,'tilt',tilt,'samples',n,'max error',worst);
  }
 }
`,{console,assert});
