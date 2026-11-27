'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGlobals } = require('./helpers');

const { Utils } = loadGlobals(['utils.js'], ['Utils']);

test('aabb detects overlap and separation', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(Utils.aabb(a, { x: 5, y: 5, w: 10, h: 10 }), true);
  assert.equal(Utils.aabb(a, { x: 10, y: 0, w: 5, h: 5 }), false, 'touching edges do not overlap');
  assert.equal(Utils.aabb(a, { x: 20, y: 20, w: 5, h: 5 }), false);
});

test('clamp and lerp behave', () => {
  assert.equal(Utils.clamp(5, 0, 3), 3);
  assert.equal(Utils.clamp(-1, 0, 3), 0);
  assert.equal(Utils.lerp(0, 10, 0.5), 5);
});

test('formatTime formats seconds and minutes', () => {
  assert.equal(Utils.formatTime(5.25), '5.3s');
  assert.equal(Utils.formatTime(65.5), '1:05.5');
});

test('tile/pixel conversion round-trips', () => {
  const p = Utils.tileToPixel(3, 2);
  assert.equal(p.x, 96);
  assert.equal(p.y, 64);
  const t = Utils.pixelToTile(p.x + 5, p.y + 5);
  assert.equal(t.x, 3);
  assert.equal(t.y, 2);
});

test('shake decays to zero', () => {
  Utils.shake.trigger(10, 0.2);
  Utils.shake.update(0.3);
  assert.equal(Utils.shake.x, 0);
  assert.equal(Utils.shake.y, 0);
});
