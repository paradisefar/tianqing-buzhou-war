// TQE 5.0. Single-threaded per worker, no allocation inside a tick. All positions
// stay f64. The v4.1 network/replay contract requires original index tie breaks.
use core::arch::wasm32::*;
const N:usize=2048;
const B:usize=40*24;
const L:usize=16000;
const END:u16=u16::MAX;
static mut DATA:[f64;10*N]=[0.;10*N];
static mut WALK:[u8;2*L]=[0;2*L];
static mut NEXT:[u16;N]=[END;N];
static mut PREV:[u16;N]=[END;N];
static mut HEAD:[u16;B]=[END;B];
#[no_mangle] pub extern "C" fn base()->*mut f64{core::ptr::addr_of_mut!(DATA).cast()}
#[no_mangle] pub extern "C" fn grids()->*mut u8{core::ptr::addr_of_mut!(WALK).cast()}
#[inline] fn bin(x:f64,y:f64)->usize{(x/135.) as usize+40*(y/135.) as usize}
#[inline] unsafe fn link(i:usize,k:usize){
 let j=HEAD[k];NEXT[i]=j;PREV[i]=END;
 if j!=END{PREV[j as usize]=i as u16}
 HEAD[k]=i as u16;
}
#[no_mangle] pub unsafe extern "C" fn index(n:usize){
 core::ptr::write_bytes(core::ptr::addr_of_mut!(HEAD).cast::<u8>(),255,B*2);
 for i in (0..n.min(N)).rev(){link(i,bin(DATA[i],DATA[i+N]))}
}
#[no_mangle] pub unsafe extern "C" fn moved(i:usize,x:f64,y:f64){
 let old=bin(DATA[i],DATA[i+N]);let new=bin(x,y);
 DATA[i]=x;DATA[i+N]=y;
 if old==new{return}
 let a=PREV[i];let b=NEXT[i];
 if a==END{HEAD[old]=b}else{NEXT[a as usize]=b}
 if b!=END{PREV[b as usize]=a}
 link(i,new)
}
#[no_mangle] pub unsafe extern "C" fn choose(x:f64,y:f64,side:f64,kind:i32,focus:f64,reach:f64,extra:f64,anti:i32)->i32{
 let rows=&*core::ptr::addr_of!(DATA);
 let mut best=1e6;
 let mut hit=-1;
 let r=reach+168.;
 let a=bin((x-r).max(0.),0.);let b=bin((x+r).min(4320.),0.);
 let top=bin(0.,(y-r).max(0.));let bottom=bin(0.,(y+r).min(2700.));
 for row in (top..=bottom).step_by(40){
  for k in (row+a)..=(row+b){
   let mut cur=HEAD[k];
   while cur!=END{
    let i=cur as usize;cur=NEXT[i];
    if rows[3*N+i]!=side{continue}
    let dx=rows[i]-x;let dy=rows[N+i]-y;
    if dx.abs()>r||dy.abs()>r{continue}
    let air=rows[4*N+i]!=0.;
    if air&&anti==0{continue}
    let d2=dx*dx+dy*dy;
    let bound=reach+extra+rows[2*N+i]+0.000001;
    if d2>bound*bound{continue}
    let d=d2.sqrt()-rows[2*N+i];
    if d>reach+extra{continue}
    let mut score=d+if d>reach {46.}else{0.};
    if rows[5*N+i]==focus{score-=26.}
    if rows[6*N+i]==0.{score+=if kind==6{-68.}else{12.}}
    else if rows[7*N+i]!=0.{score+=if kind==8{-110.}else{45.}}
    if air&&matches!(kind,2|14|18){score-=95.}
    if score<best||(score==best&&(i as i32)<hit){best=score;hit=i as i32}
   }
  }
 }
 hit
}
// Resolve pairs in exactly the old nine-cell order, using the pre-solve grid.
#[inline] unsafe fn push(i:usize,dx:f64,dy:f64,force:f64,m:f64){
 let x=(DATA[i]+dx*force*m).clamp(30.,4290.);
 let y=(DATA[i+N]+dy*force*m).clamp(34.,2666.);
 let cell=(x/27.) as usize+160*((y/27.) as usize);
 if DATA[4*N+i]!=0.||WALK[cell+L*(DATA[i+9*N] as usize)]!=0{DATA[i]=x;DATA[N+i]=y}
}
#[no_mangle] pub unsafe extern "C" fn solve(n:usize){
 index(n);
 for i in 0..n.min(N){
  if DATA[7*N+i]!=0.{continue}
  let key=bin(DATA[i],DATA[i+N]) as i32;
  for offset in [-41,-40,-39,-1,0,1,39,40,41]{
   let k=key+offset;if k<0||k>=B as i32{continue}
   let mut cur=HEAD[k as usize];
   while cur!=END{
    let j=cur as usize;cur=NEXT[j];
    let structure=DATA[7*N+j]!=0.;
    if i==j||DATA[4*N+i]!=DATA[4*N+j]||(!structure&&DATA[5*N+i]>DATA[5*N+j]){continue}
    let r=if structure{DATA[2*N+j]+DATA[2*N+i]*0.78}else{(DATA[2*N+j]+DATA[2*N+i])*0.95};
    let mut dx=DATA[i]-DATA[j];let mut dy=DATA[i+N]-DATA[j+N];
    if dx.abs()>=r||dy.abs()>=r{continue}
    let mut d=(dx*dx+dy*dy).sqrt();if d>=r{continue}
    if d==0.{dx=1.;dy=0.;d=1.}
    let force=(r-d)*(if structure{0.9}else{0.38})/d;
    push(i,dx,dy,force,if structure{1.}else{DATA[8*N+i]});
    if !structure{push(j,dx,dy,force,-DATA[8*N+j])}
   }
  }
 }
}
// Two beacons per WASM SIMD operation. Eliminate covered lanes only after
// high-ground and forest detection modifiers have been accounted for.
static mut LIGHT:[f64;5*N]=[0.;5*N];
#[no_mangle]pub extern "C" fn lights()->*mut f64{core::ptr::addr_of_mut!(LIGHT).cast()}
#[no_mangle]pub unsafe extern "C" fn reveal(n:usize,x:f64,y:f64,woods:i32,high:i32,exposed:i32)->bool{
 let p=core::ptr::addr_of!(LIGHT).cast::<v128>();
 for i in 0..(n+1)/2{
  let load=|r:usize|v128_load(p.add(i+r*(N/2)));
  let dx=f64x2_sub(load(0),f64x2_splat(x));let dy=f64x2_sub(load(1),f64x2_splat(y));
  let d=f64x2_add(f64x2_mul(dx,dx),f64x2_mul(dy,dy));
  let mut hit=f64x2_lt(d,load(2));
  if exposed==0&&(woods!=0||high!=0){
   let mut ok=i64x2_splat(-1);
   if woods!=0 {ok=f64x2_ne(load(3),f64x2_splat(0.))}
   if high!=0 {ok=v128_and(ok,v128_or(f64x2_ne(load(4),f64x2_splat(0.)),f64x2_lt(d,f64x2_splat(19600.))))}
   hit=v128_and(hit,v128_or(ok,f64x2_lt(d,f64x2_splat(7569.))));
  }
  if v128_any_true(hit){return true}
 }
 false
}
