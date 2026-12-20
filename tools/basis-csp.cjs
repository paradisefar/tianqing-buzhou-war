// Adapt the Emscripten glue shipped with three@0.160.0 for a CSP without eval.
// Only replace JavaScript code generation, leaving the transcoder WASM intact.
const fs=require('node:fs'), path=require('node:path');
const dir=path.resolve(path.dirname(require.resolve('three')),'../examples/jsm/libs/basis');
let s=fs.readFileSync(path.join(dir,'basis_transcoder.js'),'utf8');
function replace(fn,until='}function '){
 const start=s.indexOf('function '+fn.name+'('),end=s.indexOf(until,start);
 if(start<0||end<0) throw Error('Unexpected Basis version');
 s=s.slice(0,start)+fn.toString()+s.slice(end+1)
}
replace(function createNamedFunction(name,body){
 const wrapper=function(){'use strict';return body.apply(this,arguments)};
 return Object.defineProperty(wrapper,'name',{value:makeLegalFunctionName(name)})
});
replace(function craftInvokerFunction(name,types,klass,invoke,target){
 const first=types[1]!==null&&klass!==null?1:2;
 const stack=types.slice(first).some(t=>t.destructorFunction===undefined);
 return createNamedFunction(name,function(...args){
  if(args.length!==types.length-2)throwBindingError(name+' argument count');
  const destructors=stack?[]:null, values=[];
  for(let i=first;i<types.length;i++)values.push(types[i].toWireType(destructors,i===1?this:args[i-2]));
  const result=invoke(target,...values);
  if(stack)runDestructors(destructors);
  else for(let i=first;i<types.length;i++)if(types[i].destructorFunction)types[i].destructorFunction(values[i-first]);
  if(types[0].name!=='void')return types[0].fromWireType(result)
 })
});
replace(function __emval_get_method_caller(n,p){
 const types=__emval_lookupTypes(n,p);
 return __emval_addMethodCaller(function(handle,name,destructors,args){
  const values=[];
  for(let i=1;i<n;i++){values.push(types[i].readValueFromPointer(args));args+=types[i].argPackAdvance}
  const value=handle[name](...values);
  for(let i=1;i<n;i++)if(types[i].deleteObject)types[i].deleteObject(values[i-1]);
  if(!types[0].isVoid)return types[0].toWireType(destructors,value)
 })
});
replace(function craftEmvalAllocator(n){
 return function(ctor,p,args){
  const values=[];
  for(let i=0;i<n;i++){
   const t=requireRegisteredType(Module.HEAP32[(p>>>2)+i],'parameter '+i);
   values.push(t.readValueFromPointer(args));args+=t.argPackAdvance
  }
  return __emval_register(Reflect.construct(ctor,values))
 }
},'}var emval_newers');
s=s.replace('function(){return Function}()("return this")()','self');
fs.writeFileSync('dist/v51/pbr/basis_transcoder.js','/* Tianqing: dynamic Embind code generation replaced with CSP-compatible closures. */\n'+s);
fs.copyFileSync(path.join(dir,'basis_transcoder.wasm'),'dist/v51/pbr/basis_transcoder.wasm');
