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
for (const version of ['v3','v41','v0.2']) {
  const file = asset(version + '/index.html');
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes(version==='v41'?'v4.1':version), 'Missing version on ' + file);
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
asset('v41/THREE-LICENSE.txt');
asset('v41/PEERJS-LICENSE.txt');
for (const file of ['routes-worker.js','peerjs.min.js','authority.js','online.js','host-worker.js']) {
  const source = asset('v41/' + file);
  new vm.Script(fs.readFileSync(source, 'utf8'), {filename: file});
}
for(const name of ['BASIS-LICENSE.txt','pbr/twin.png','pbr/basis_transcoder.js','pbr/basis_transcoder.wasm'])asset('v41/'+name);
for(const part of ['moor','stone','silt'])for(const layer of ['normal','arm','color']){
 const f=asset('v41/pbr/'+part+'-'+layer+'.ktx2');
 assert.equal(fs.readFileSync(f).readUInt32LE(0),0x58544bab);
}
for(const key of ['kernel.js']){
 assert(fs.readFileSync(asset('v41/'+key)).equals(fs.readFileSync(asset('v3/'+key))),key+' breaks compatibility');
}
const menu=fs.readFileSync(asset('v41/index.html'),'utf8');
assert.match(menu, /id="online"/);
assert.match(menu, /id="lens"/);
const {War, arts, branches, maps, teams, mapPics, paths, openings, recruits} = require('../dist/v41/war.js');
assert.equal(teams.length, 3);
assert.equal(paths.length, 3);
assert.equal(openings.length, 15);
for(let f=0;f<3;f++)for(let k of recruits)assert(arts[f*100+k]?.name);

assert.equal(maps.length, 8);
assert.equal(recruits.length,9);
assert.equal(recruits.filter(k=>k!==0).length,8);
assert.equal(Object.keys(branches).length, 27);
for (let m = 0; m < maps.length; m++) {
  asset('v41/art/region-'+m+'.webp');
  const game = new War(m%3, 1, () => {}, 32032, m);
  for (let i = 0; i < 100; i++) game.tick(0);
  assert.equal(game.frame, 100);
  assert(game.sides[0].harvest > 0);
}
for (const file of mapPics) asset('v41/' + file);
console.log('OK: v4.1, v3.3 and v0.2, ' + seen.size + ' site files, 8 maps, 27 active skills, 27 research nodes, 3 paths and 15 openings.');
