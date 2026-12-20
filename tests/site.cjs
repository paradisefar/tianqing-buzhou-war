'use strict';
// Preflight for CloudBase and EdgeOne Makers. Nothing is downloaded or built in dist/.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../dist');
const seen = new Set();
function asset(file) {
  const absolute = path.resolve(root, file);
  assert(absolute.startsWith(root + path.sep), 'Outside dist: ' + file);
  const stat = fs.statSync(absolute);
  assert(stat.isFile() && stat.size, 'Missing or empty: ' + file);
  seen.add(absolute);
  return absolute;
}

const index = fs.readFileSync(asset('index.html'), 'utf8');
assert.match(index, /location\.replace\(['"]\.\/v3\//);
for (const version of ['v3','v51','v0.2']) {
  const file = asset(version + '/index.html');
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes(version==='v51'?'v5.1':version), 'Missing version on ' + file);
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = ref.split('?')[0];
    const file = asset(path.join(version, url, url.endsWith('/') ? 'index.html' : ''));
    if (version !== 'v0.2' && url.endsWith('.js')) {
      new vm.Script(fs.readFileSync(file, 'utf8'), {filename: file});
    }
  }
  for (const name of ['title', 'flood', 'field', 'art/bridge', 'art/jade']) {
    asset(version + '/' + name + '.webp');
  }
  for (let i = 0; i < (version !== 'v0.2' ? 37 : 16); i++) {
    const ext = version === 'v0.2' && i >= 12 ? 'svg' : 'webp';
    asset(version + '/art/' + i + '.' + ext);
  }
}
for (const name of ['three.module.min.js', 'three.core.min.js', 'three-LICENSE.txt']) {
  asset('v0.2/lib/' + name);
}
asset('v51/THREE-LICENSE.txt');
asset('v51/studio/studio.css');
const studio=fs.readFileSync(asset('v51/studio/index.html'),'utf8');
for(const page of ['edit','lab','global','history'])assert(studio.includes('id="'+page+'"'));
for(const file of ['studio/ui.js','studio/sim.js','studio/lab.js','trial51.js','rules51.js','endpoint.js']){
 new vm.Script(fs.readFileSync(asset('v51/'+file),'utf8'),{filename:file})
}
asset('v51/PEERJS-LICENSE.txt');
for (const file of ['routes-worker.js','peerjs.min.js','authority.js','online.js','host-worker.js']) {
  const source = asset('v51/' + file);
  new vm.Script(fs.readFileSync(source, 'utf8'), {filename: file});
}
for(const name of ['BASIS-LICENSE.txt','pbr/twin.png','pbr/basis_transcoder.js','pbr/basis_transcoder.wasm'])asset('v51/'+name);
for(const part of ['moor','stone','silt'])for(const layer of ['normal','arm','color']){
 const f=asset('v51/pbr/'+part+'-'+layer+'.ktx2');
 assert.equal(fs.readFileSync(f).readUInt32LE(0),0x58544bab);
}
require(asset('v51/kernel.js'));assert(globalThis.TQKernel?.solve,'missing TQE WASM kernel');
const menu=fs.readFileSync(asset('v51/index.html'),'utf8');
assert.match(menu, /id="online"/);
assert.match(menu, /id="lens"/);
const {War, arts, branches, maps, teams, mapPics, paths, openings, recruits} = require('../dist/v51/war.js');
assert.equal(teams.length, 3);
assert.equal(paths.length, 3);
assert.equal(openings.length, 15);
for(let f=0;f<3;f++)for(let k of recruits)assert(arts[f*100+k]?.name);

assert.equal(maps.length, 8);
assert.equal(recruits.length,9);
assert.equal(recruits.filter(k=>k!==0).length,8);
assert.equal(Object.keys(branches).length, 27);
for (let m = 0; m < maps.length; m++) {
  asset('v51/art/region-'+m+'.webp');
  const game = new War(m%3, 1, () => {}, 32032, m);
  for (let i = 0; i < 100; i++) game.tick(0);
  assert.equal(game.frame, 100);
  assert(game.sides[0].harvest > 0);
}
for (const file of mapPics) asset('v51/' + file);
console.log('OK: v5.1, v3.3 and v0.2, ' + seen.size + ' site files, 8 maps, 27 active skills, 27 research nodes, 3 paths and 15 openings.');
