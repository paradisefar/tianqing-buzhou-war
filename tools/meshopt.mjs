// Standalone compressed glTF variants for interchange. Gameplay uses the resident shared instance batches.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {NodeIO,Logger} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
fs.mkdirSync('build/optimized',{recursive:true});
let before=0, after=0, count=0;
for (const team of fs.readdirSync('models')) {
 if(!fs.statSync('models/'+team).isDirectory())continue;
 for(const name of fs.readdirSync('models/'+team).filter(n=>n.endsWith('.glb'))){
  const from='models/'+team+'/'+name,to='build/optimized/'+team+'-'+name;
  const doc=await io.read(from), root=doc.getRoot(), clips=root.listAnimations().length;
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));
  await io.write(to,doc);
  const loaded=(await io.read(to)).getRoot();
  assert.equal(loaded.listSkins().length,1);
  assert.equal(loaded.listAnimations().length,clips);
  assert(loaded.listMeshes()[0].listPrimitives().length>0);
  assert(loaded.listExtensionsRequired().some(e=>e.extensionName==='EXT_meshopt_compression'));
  before+=fs.statSync(from).size;after+=fs.statSync(to).size;count++;
 }
}
assert.equal(count,45);
console.log({count,before,after});
