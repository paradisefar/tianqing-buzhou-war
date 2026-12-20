require('node:fs').mkdirSync('evidence',{recursive:true});
const {Duel}=require('../start.cjs'),{War}=require('../dist/v51/war'),assert=require('node:assert/strict'),crypto=require('crypto'),fs=require('fs');
let rows=[],digest=g=>crypto.createHash('sha256').update(JSON.stringify([g.frame,g.people,g.sides,g.fields,g.shots,g.mines,g.fords,g.seed,g.events])).digest('hex');
for(let f=0;f<3;f++)for(let b=0;b<3;b++)for(let m=0;m<8;m++)for(let fog of [0,1])for(let mode of [0,1]){
 let d=new Duel(m,f,b,mode);d.options.fog=fog;
 let a=d.join(d.code),c=d.join(d.code);d.begin(Date.now());let g=d.game;
 let cmd=(side,seq,x)=>d.sync({token:side?c.token:a.token,actions:[{seq,round:1,...x}]});
 let left=d.snapshot(d.seats[0]),right=d.snapshot(d.seats[1]);
 assert(!left.tape&&!right.tape);assert.equal(left.people.some(u=>u.s===1),!!fog);assert.equal(right.people.some(u=>u.s===0),!!fog);
 for(let s=0;s<2;s++){
 let e=g.own(s,1)[0],target=g.own(s,2)[0],o={kind:'skill',ids:[e.id],target:target.id,pos:{x:target.x,y:target.y}};
 let st=cmd(s,1,o);assert(st.people.find(u=>u.id===e.id).wind);cmd(s,1,o);assert.equal(d.tape.log.length,s+1)
 }
 let hash=[];
 for(let t=0;t<200;t++){g.tick(0);if(t%200===199)hash.push(digest(g))}
 for(let s=0;s<2;s++)assert.equal(g.own(s,1)[0].commits,1);
 let tape=JSON.parse(JSON.stringify(cmd(0,2,{kind:'surrender'}).tape));assert.equal(tape.winner,1);
 let h=new War(f,1,()=>{},23,m,b,mode,!!fog);
 let seek=0;while(h.frame<tape.frames){
 while(tape.log[seek]?.[0]===h.frame){let [,o,s]=tape.log[seek++];assert(!h.execute(s,o))}
 h.tick(0);if(h.frame%200===0)assert.equal(digest(h),hash[h.frame/200-1])}
 rows.push({f,b,m,fog,mode,first:left.frame,winner:tape.winner,surrender:tape.surrender,frames:tape.frames,hash});
 if(!fog&&!mode&&f===m&&b===(f+1)%3)fs.writeFileSync('evidence/lan-'+m+'.json',JSON.stringify(tape))
}
fs.writeFileSync('evidence/lan.json',JSON.stringify(rows,null,1));console.log('OK',rows.length,'authority snapshots, both sides D, duplicates, surrender and replay at 200 ticks');
