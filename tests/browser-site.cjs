'use strict';
// Optional end-to-end test against a local static server hosting dist/.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8000/');
assert(['localhost','127.0.0.1'].includes(base.hostname));
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base.origin) errors.push(r.url()); });
    for (const [width,height] of [[390,844],[1366,768]]) {
      await p.setViewportSize({width,height});
      await p.goto(new URL('?preview=example#test', base).href);
      await p.waitForURL(new URL('v3/?preview=example#test', base).href);
      await p.waitForSelector('#begin');
      assert.match(await p.title(), /v3/);
      await p.click('#classic', {timeout: 5000});
      await p.waitForURL(new URL('v0.2/?preview=example', base).href);
      await p.waitForSelector('#begin');
      console.log('OK v3 → v0.2, width', width);
    }
    await p.goto(base.href);
    await p.waitForURL(new URL('v3/',base).href);
    await p.waitForSelector('#begin');
    await p.evaluate(() => { low = true; });
    await p.click('#begin');
    await p.click('#start');
    await p.waitForFunction(() => playing && game.frame >= 5 && world && !world.failed, null, {timeout:60000});
    assert.deepEqual(errors, []);
    console.log('OK WebGL game started with local assets');
  } finally {
    await browser.close();
  }
})().catch(err => {console.error(err); process.exitCode = 1;});
