// Use the same THREE instance as the renderer. Only the KTX loader and its utilities are bundled.
const esbuild=require('esbuild'),fs=require('node:fs');
const src=require.resolve('three/examples/jsm/loaders/KTX2Loader.js');
const symbols=fs.readFileSync(src,'utf8').match(/import\s*\{([^}]+)\}\s*from 'three'/)[1];
esbuild.build({
 stdin:{contents:"export { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'",resolveDir:process.cwd()},
 outfile:'dist/v41/ktx.js',bundle:true,globalName:'TQTextures',format:'iife',minify:true,
 plugins:[{name:'use-existing-three',setup(b){
  b.onResolve({filter:/^three$/},()=>({path:'three',namespace:'global'}));
  b.onLoad({filter:/.*/,namespace:'global'},()=>({contents:'export const {'+symbols+'}=globalThis.THREE'}))
 }}]
}).catch(()=>process.exitCode=1);
