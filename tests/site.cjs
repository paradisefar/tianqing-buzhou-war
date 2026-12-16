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
for (const version of ['v3', 'v0.2']) {
  const file = asset(version + '/index.html');
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes(version), 'Missing version on ' + file);
  for (const [, url] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const file = asset(path.join(version, url, url.endsWith('/') ? 'index.html' : ''));
    if (version === 'v3' && url.endsWith('.js')) {
      new vm.Script(fs.readFileSync(file, 'utf8'), {filename: file});
    }
  }
  for (const name of ['title', 'flood', 'field', 'art/bridge', 'art/jade']) {
    asset(version + '/' + name + '.webp');
  }
  for (let i = 0; i < (version === 'v3' ? 37 : 16); i++) {
    const ext = version === 'v0.2' && i >= 12 ? 'svg' : 'webp';
    asset(version + '/art/' + i + '.' + ext);
  }
}
for (const name of ['three.module.min.js', 'three.core.min.js', 'three-LICENSE.txt']) {
  asset('v0.2/lib/' + name);
}
asset('v3/THREE-LICENSE.txt');
const {War, arts, branches, maps, teams, mapPics} = require('../dist/v3/war.js');
assert.equal(teams.length, 3);
assert.equal(maps.length, 3);
assert.equal(Object.keys(arts).length, 48);
assert.equal(Object.keys(branches).length, 27);
for (let m = 0; m < maps.length; m++) {
  const game = new War(m, 1, () => {}, 32032, m);
  for (let i = 0; i < 100; i++) game.tick(0);
  assert.equal(game.frame, 100);
  assert(game.sides[0].harvest > 0);
}
for (const file of mapPics) asset('v3/' + file);
console.log('OK: v3 and v0.2, ' + seen.size + ' site files, 3 maps, 48 skills and 27 research nodes.');
