/* Generated payload from engine/combat.rs. Rebuild with sh tools/build-kernel.sh.
   Keep WebAssembly optional for restrictive in-app browsers and offline CSPs. */
(function(){
 const binary='AGFzbQEAAAABEgJgAAF/YAl/fHx8f3x8fH8BfwMDAgABBAUBcAEBAQUDAQASBhkDfwFBgIDAAAt/AEGAgMgAC38AQYCAyAALBzUFBm1lbW9yeQIABGJhc2UAAAZjaG9vc2UAAQpfX2RhdGFfZW5kAwELX19oZWFwX2Jhc2UDAgrNBgIIAEGAgMCAAAvBBgYBfwN8AX8BfAF/AnwCQCAADQBBfw8LIABBgBAgAEGAEEkbIQlEAAAAAAAAUcBEAAAAAAAAKEAgBEEGRhshCkQAAAAAAIBbwEQAAAAAAIBGQCAEQQhGGyELIAYgB6AhDCAGRAAAAAAAAGVAoCEHAkACQCAIRQ0AQQAhCEF/IQ1EAAAAAICELkEhDiAEQRJLIQ8DQCAIQQN0QYCAwIAAaiEAIAghCAJAA0ACQCAAQYCAA2orAwAgA2INACAAKwMAIAGhIhCZIAdkDQAgAEGAgAFqKwMAIAKhIhGZIAdkDQAgECAQoiARIBGioJ8gAEGAgAJqKwMAoSIQIAxkRQ0CCyAAQQhqIQAgCEEBaiIIIAlJDQAMBAsLIBBEAAAAAAAAR0BEAAAAAAAAAAAgECAGZBugIhBEAAAAAAAAOsCgIBAgAEGAgAVqKwMAIAVhGyEQIABBgIAEaisDACERAkACQCAAQYCABmorAwBEAAAAAAAAAABhDQAgAEGAgAdqKwMARAAAAAAAAAAAYQ0BIAsgEKAhEAwBCyAKIBCgIRALAkAgEUQAAAAAAAAAAGENACAPDQBBASAEdEGEgBFxRQ0AIBBEAAAAAADAV8CgIRALIBAgDiAQIA5jIgAbIQ4gCCANIAAbIQ0gCEEBaiIIIAlJDQAMAgsLQQAhCEF/IQ1EAAAAAICELkEhDgNAIAhBA3RBgIDAgABqIQAgCCEIA0ACQCAAQYCAA2orAwAgA2INACAAKwMAIAGhIhCZIAdkDQAgAEGAgAFqKwMAIAKhIhGZIAdkDQAgAEGAgARqKwMARAAAAAAAAAAAYg0AIBAgEKIgESARoqCfIABBgIACaisDAKEiECAMZA0AIBBEAAAAAAAAR0BEAAAAAAAAAAAgECAGZBugIhBEAAAAAAAAOsCgIBAgAEGAgAVqKwMAIAVhGyEQAkACQCAAQYCABmorAwBEAAAAAAAAAABhDQAgAEGAgAdqKwMARAAAAAAAAAAAYQ0BIAsgEKAhEAwBCyAKIBCgIRALIBAgDiAQIA5jIgAbIQ4gCCANIAAbIQ0gCEEBaiIIIAlJDQIMAwsgAEEIaiEAIAhBAWoiCCAJSQ0ACwsLIA0L';
 try{
  const bytes=Uint8Array.from(atob(binary),c=>c.charCodeAt(0));
  const api=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  const N=2048,rows=new Float64Array(api.memory.buffer,api.base(),8*N);
  globalThis.TQKernel={
   ready(){return true},
   start(g){
    const n=g.people.length;
    if(n<48||n>N)return null;
    for(let i=0;i<n;i++){
     const a=g.people[i],opponent=1-a.s;
     rows[i]=a.x;rows[i+N]=a.y;rows[i+2*N]=a.r;
     rows[i+3*N]=a.hp>0&&g.sees(opponent,a)?opponent:-1;
     rows[i+4*N]=+(a.k===7||a.k===18||a.k===19);
     rows[i+5*N]=a.id;rows[i+6*N]=a.k;rows[i+7*N]=+!!a.structure
    }
    return this
   },
   move(i,a){rows[i]=a.x;rows[N+i]=a.y},
   choose(g,e,reach,stuck,air){
    for(;;){
     const i=api.choose(g.people.length,e.x,e.y,e.s,e.k,e.focus||0,reach,stuck?0:e.range>65?46:99,+air);
     if(i<0)return null;
     const a=g.people[i];
     if(a.hp>0&&g.sees(e.s,a))return a;
     rows[3*N+i]=-1
    }
   }
  }
 }catch{}
})();
