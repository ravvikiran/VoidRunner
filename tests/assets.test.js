'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const PUBLIC = path.join(__dirname, '..', 'public');
const read = (f) => fs.readFileSync(path.join(PUBLIC, f), 'utf8');
const exists = (urlPath) => fs.existsSync(path.join(PUBLIC, urlPath.replace(/^\//, '')));

const sw = read('sw.js');
const precache = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every service worker precache entry exists', () => {
  for (const url of precache) {
    if (url === '/') continue;
    assert.ok(exists(url), `missing precache asset: ${url}`);
  }
});

test('every script in index.html exists and is precached', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => '/' + m[1]);
  assert.ok(scripts.length > 10);
  for (const s of scripts) {
    assert.ok(exists(s), `missing script: ${s}`);
    assert.ok(precache.includes(s), `script not precached (breaks offline): ${s}`);
  }
});

test('manifest icons exist and are real PNGs', () => {
  const manifest = JSON.parse(read('manifest.json'));
  for (const icon of manifest.icons) {
    assert.ok(exists(icon.src), `missing icon: ${icon.src}`);
    if (icon.type === 'image/png') {
      const size = fs.statSync(path.join(PUBLIC, icon.src)).size;
      assert.ok(size > 1000, `${icon.src} looks like a placeholder (${size} bytes)`);
    }
  }
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'), 'has a maskable icon');
});

test('social image and fonts exist', () => {
  assert.ok(exists('/og-image.png'));
  assert.ok(exists('/fonts/jetbrains-mono-latin-400.woff2'));
  assert.ok(exists('/fonts/jetbrains-mono-latin-700.woff2'));
});
