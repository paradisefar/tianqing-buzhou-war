'use strict';
// Inspect each runtime mesh before GPU packing and glTF export.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { Pavilion, names, recruits, builds } = vm.runInNewContext(
  ['war', 'sculpture'].map(file => fs.readFileSync(__dirname + '/../dist/v41/' + file + '.js','utf8')).join('\n') +
  '\n;({Pavilion, names, recruits, builds})'
);

let total = 0, boneLimit = 0;
const triangles = [0, 0, 0, 0, 0];
for (let f=0; f<names.length; f++) for (const k of [...recruits, 4, ...builds]) {
  let previous = Infinity;
  for (let lod=0; lod<5; lod++) {
    const model = Pavilion.make(f,k,lod), label = names[f][k] + ' / LOD ' + lod;
    const {verts, normals, rig, faces, bones} = model;
    assert.equal(model, Pavilion.make(f,k,lod), label);
    assert.equal(model.key, f*100+k);
    assert.equal(model.lod, lod);
    assert.equal(verts.length, rig.length*3);
    assert.equal(normals.length, verts.length);
    assert(verts.every(Number.isFinite), label);
    assert.equal(faces.length%4, 0);
    assert(faces.length > 0 && faces.length < previous, label);
    assert((verts.length <= 65535 || faces.BYTES_PER_ELEMENT===4) && bones.length <= 240, label);
    for (let i=0;i<rig.length;i++) {
      assert(rig[i] < bones.length, label);
      const length = Math.hypot(normals[i*3], normals[i*3+1], normals[i*3+2]);
      assert(Math.abs(length-1) < 0.00001, label);
    }
    for (let i=0;i<faces.length;i+=4) {
      const a=faces[i], b=faces[i+1], c=faces[i+2];
      assert(a!==b && b!==c && a!==c, label);
      assert(a%3===0 && b%3===0 && c%3===0 && Math.max(a,b,c) < verts.length, label);
      assert(Pavilion.paints[f][faces[i+3]], label);
    }
    for (let i=0;i<bones.length;i++) assert(i ? bones[i][0]>=0 && bones[i][0]<i : bones[i][0]===-1, label);
    // Idle, a running step, a swing, an active skill and a fall.
    for (const [walk,swing,cast,fall] of [[0,0,0,0],[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]) {
      const local = [], pose = Pavilion.animate(model, .91, .34, walk, swing, fall, 0, local, cast);
      assert.equal(pose.length,bones.length,label);
      assert.equal(local.length,bones.length,label);
      assert(pose.every(row=>row.length===12 && row.every(Number.isFinite)),label);
      assert(local.every(row=>row.length===6 && row.every(Number.isFinite)),label);
    }
    previous = faces.length;
    boneLimit = Math.max(bones.length, boneLimit);
    triangles[lod] += faces.length/4;
    total++;
  }
}
assert.equal(total, 225);
console.log('OK', total, 'meshes, 5 poses each. Triangles per level:', triangles, 'Max joints:', boneLimit);
