'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGlobals } = require('./helpers');

const { Levels } = loadGlobals(['utils.js', 'levels.js'], ['Levels']);
Levels.init();

test('all 30 levels build', () => {
  assert.equal(Levels.levels.length, Levels.TOTAL_LEVELS);
  for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
    assert.ok(Levels.getLevel(i), `level ${i} exists`);
  }
  assert.equal(Levels.getLevel(0), null);
  assert.equal(Levels.getLevel(31), null);
});

for (let n = 1; n <= 30; n++) {
  test(`level ${n} is structurally valid`, () => {
    const lvl = Levels.getLevel(n);
    assert.equal(lvl.tiles.length, lvl.height, 'row count matches height');
    for (const row of lvl.tiles) assert.equal(row.length, lvl.width, 'row width matches');

    const inBounds = (p) => p.x >= 0 && p.x < lvl.width && p.y >= 0 && p.y < lvl.height;
    assert.ok(inBounds(lvl.start), 'start in bounds');
    assert.ok(inBounds(lvl.exit), 'exit in bounds');
    assert.notEqual(lvl.tiles[lvl.start.y][lvl.start.x], 1, 'start is not inside a wall');

    for (const c of lvl.collectibles || []) {
      assert.ok(inBounds(c), `collectible ${c.x},${c.y} in bounds`);
    }
  });
}
