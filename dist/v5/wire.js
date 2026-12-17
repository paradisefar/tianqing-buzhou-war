'use strict';
// Reliable, ordered channel. Each connection owns an independent, fog-filtered
// baseline. Keyframes after reconnect, seat/round changes and at least every 40 messages.
(function(root){
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const columns='wall stride glide channel rooted bind lastD wind carrier anchor follow mark ward ore s k f hp work walking face carrying hit swing wood high boost guard haste structure dir shield stun dot rent powered seen q link cool goal orders rally mine lock'.split(' ');
 const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
 class Stream {
  constructor(){this.n=0;this.round=-1;this.people=new Map();this.headers={}}
  encode(st){
   const key=!st.people||this.round!==st.round||this.n%40===0||st.side!==this.side;
   if(key){this.people.clear();this.headers={}}
   this.round=st.round;this.side=st.side;
   const fields={},out=new Map(),changes=[],coords=[],removed=[];
   for(const k in st)if(k!=='people'){
    // Store immutable baselines even if the simulator updates arrays in place.
    const value=st[k],sig=typeof value==='object'?JSON.stringify(value):value;
    if(key||this.headers[k]!==sig)fields[k]=value;
    this.headers[k]=sig
   }
   for(const u of st.people||[]){
    const id=u.id,prev=this.people.get(id),delta=[id],row=prev||[];
    const x=Math.round(u.x*100),y=Math.round(u.y*100);
    if(!prev||row.x!==x||row.y!==y)coords.push(id,x,y);
    row.x=x;row.y=y;
    for(let j=0;j<columns.length;j++){
     const value=u[columns[j]],sig=typeof value==='object'?JSON.stringify(value):value;
     if(row[j]!==sig){row[j]=sig;delta.push(j,value??null)}
    }
    if(delta.length>1)changes.push(delta);
    out.set(id,row)
   }
   for(const id of this.people.keys())if(!out.has(id))removed.push(id);
   this.people=out;
   // Visible IDs are monotonically allocated, but an old enemy may be revealed again.
   const order=key||removed.length||changes.some(r=>r.length>12)?Array.from(out.keys()):null;
   const meta=encoder.encode(JSON.stringify([key,fields,changes,removed,order,!!st.people]));
   const bytes=new Uint8Array(8+coords.length*4+meta.length);
   const view=new DataView(bytes.buffer);
   view.setUint32(0,++this.n,true);view.setUint32(4,coords.length,true);
   for(let i=0;i<coords.length;i++)view.setInt32(8+i*4,coords[i],true);
   bytes.set(meta,8+coords.length*4);
   return bytes
  }
  decode(bytes){
   if(bytes.byteLength>8000000)throw Error('数据包过大');
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
   const n=view.getUint32(0,true),end=8+4*view.getUint32(4,true);
   if(end>bytes.length||(end-8)%12)throw Error('数据包损坏');
   const [key,fields,changes,removed,order,playing]=JSON.parse(decoder.decode(bytes.subarray(end)),(k,v)=>{
    if(k==='__proto__'||k==='prototype'||k==='constructor')throw Error('非法字段');
    return typeof v==='string'?v.replace(/[<>"'&]/g,''):v
   });
   if(!key&&n!==this.n+1)throw Error('需要同步关键帧');
   if(key){this.people.clear();this.headers={}}
   this.n=n;
   Object.assign(this.headers,fields);
   for(const id of removed)this.people.delete(id);
   for(const patch of changes){
    const id=patch[0],row=this.people.get(id)||{id};
    for(let i=1;i<patch.length;i+=2){
     const j=patch[i];if(!Number.isInteger(j)||!own(columns,j))throw Error('字段越界');
     row[columns[j]]=patch[i+1]
    }
    this.people.set(id,row)
   }
   for(let i=8;i<end;i+=12){
    const a=this.people.get(view.getInt32(i,true));
    a.x=view.getInt32(i+4,true)/100;a.y=view.getInt32(i+8,true)/100
   }
   if(order)this.order=order;
   const result={...this.headers};
   if(playing){
    result.people=this.order.map(id=>this.people.get(id));
    result.sides=result.sides.map(p=>({...p}))
   }
   return result
  }
 }
 root.TQStream=Stream;
 if(typeof module==='object')module.exports=Stream
})(globalThis);
