'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGlobals } = require('./helpers');

function freshInput() {
  const { Input } = loadGlobals(['input.js'], ['Input']);
  Input.resetBindings();
  return Input;
}
const json = (v) => JSON.stringify(v);

test('default bindings cover every action', () => {
  const Input = freshInput();
  for (const a of Input.ACTIONS) assert.ok(Input.bindings[a].length > 0, a);
});

test('rebind replaces the action keys and steals from other actions', () => {
  const Input = freshInput();
  Input.rebind('restart', 'KeyA'); // KeyA is bound to "left" by default
  assert.equal(json(Input.bindings.restart), json(['KeyA']));
  assert.ok(!Input.bindings.left.includes('KeyA'), 'KeyA removed from left');
  assert.ok(Input.bindings.left.includes('ArrowLeft'), 'left keeps its other key');
});

test('an action is never left without a key', () => {
  const Input = freshInput();
  Input.rebind('jump', 'Escape'); // pause only had Escape
  assert.ok(Input.bindings.pause.length > 0);
});

test('isDown and wasPressed follow bindings', () => {
  const Input = freshInput();
  Input.rebind('jump', 'KeyJ');
  Input.keys.KeyJ = true;
  Input.update();
  assert.equal(Input.isDown('jump'), true);
  assert.equal(Input.wasPressed('jump'), true);
  Input.update();
  assert.equal(Input.wasPressed('jump'), false, 'only true on the first frame');
  assert.equal(Input.isDown('jump'), true);
});

test('touch buttons drive actions', () => {
  const Input = freshInput();
  Input.touchActive.left = true;
  assert.equal(Input.isDown('left'), true);
});

test('key labels are readable', () => {
  const Input = freshInput();
  assert.equal(Input.keyLabel('KeyA'), 'A');
  assert.equal(Input.keyLabel('ArrowLeft'), '←');
  assert.equal(Input.keyLabel('Digit3'), '3');
  assert.equal(Input.keyLabel('Space'), 'Space');
});

test('reset restores defaults', () => {
  const Input = freshInput();
  Input.rebind('left', 'KeyQ');
  Input.resetBindings();
  assert.equal(json(Input.bindings.left), json(['ArrowLeft', 'KeyA']));
});
