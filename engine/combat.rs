// Structure-of-arrays mirror owned exclusively by the synchronous JS tick.
// Same iteration order, f64 arithmetic and strict '<' tie break as War.stepUnit.
const LIMIT:usize=2048;
static mut DATA: [f64; LIMIT*8]=[0.; LIMIT*8];
#[no_mangle]
pub extern "C" fn base()->*mut f64 {core::ptr::addr_of_mut!(DATA).cast()}
#[no_mangle]
pub extern "C" fn choose(n:usize,x:f64,y:f64,side:f64,kind:i32,focus:f64,reach:f64,extra:f64,anti:i32)->i32 {
 let rows=unsafe{&*core::ptr::addr_of!(DATA)};
 let mut best=1e6;
 let mut hit=-1;
 for i in 0..n.min(LIMIT) {
  if rows[3*LIMIT+i]!=side {continue}
  let dx=rows[i]-x;
  if dx.abs()>reach+168. {continue}
  let dy=rows[LIMIT+i]-y;
  if dy.abs()>reach+168. {continue}
  let air=rows[4*LIMIT+i]!=0.;
  if air&&anti==0 {continue}
  let d=(dx*dx+dy*dy).sqrt()-rows[2*LIMIT+i];
  if d>reach+extra {continue}
  let mut score=d+if d>reach {46.}else{0.};
  if rows[5*LIMIT+i]==focus {score-=26.}
  if rows[6*LIMIT+i]==0. {score+=if kind==6 {-68.}else{12.}}
  else if rows[7*LIMIT+i]!=0. {score+=if kind==8 {-110.}else{45.}}
  if air&&matches!(kind,2|14|18) {score-=95.}
  if score<best {best=score;hit=i as i32}
 }
 hit
}
