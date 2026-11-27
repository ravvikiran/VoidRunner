'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const fs = require('fs');
const path = require('path');

// Isolate storage before the server module reads it.
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-test-'));
process.env.DATA_FILE = path.join(tmpDir, 'players.json');

const app = require('../server');

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const post = (url, body) =>
  fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('health endpoint responds', async () => {
  const res = await fetch(base + '/api/health');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('security headers are set', async () => {
  const res = await fetch(base + '/api/health');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
});

test('register validates and creates players', async () => {
  assert.equal((await post('/api/register', { username: '' })).status, 400);
  assert.equal((await post('/api/register', { username: 'a' })).status, 400);
  assert.equal((await post('/api/register', { username: 'bad name!' })).status, 400);
  assert.equal((await post('/api/register', { username: 'ok_name', email: 'nope' })).status, 400);

  const res = await post('/api/register', { username: 'Ninja_One' });
  assert.equal(res.status, 201);
  const player = await res.json();
  assert.match(player.id, /^vr_/);
  assert.deepEqual(player.progress.unlockedLevels, [1]);

  const dup = await post('/api/register', { username: 'ninja_one' });
  assert.equal(dup.status, 409, 'usernames are case-insensitive unique');
});

test('login finds an existing player and 404s otherwise', async () => {
  await post('/api/register', { username: 'Loginer' });
  assert.equal((await post('/api/login', { username: 'loginer' })).status, 200);
  assert.equal((await post('/api/login', { username: 'ghost_player' })).status, 404);
});

test('progress is sanitized on save', async () => {
  const player = await (await post('/api/register', { username: 'Saver' })).json();
  const res = await fetch(`${base}/api/progress/${player.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      unlockedLevels: [1, 2, 99, 'x'],
      bestTimes: { 1: 12.5, 2: -4, abc: 3 },
      totalDeaths: 7.9,
    }),
  });
  assert.equal(res.status, 200);
  const progress = await res.json();
  assert.deepEqual(progress.unlockedLevels, [1, 2]);
  assert.deepEqual(progress.bestTimes, { 1: 12.5 });
  assert.equal(progress.totalDeaths, 7);
});

test('progress rejects malformed player ids', async () => {
  const res = await fetch(`${base}/api/progress/not-an-id`);
  assert.equal(res.status, 400);
});

test('leaderboard validates level and sorts by time', async () => {
  assert.equal((await fetch(`${base}/api/leaderboard/0`)).status, 400);
  assert.equal((await fetch(`${base}/api/leaderboard/31`)).status, 400);
  const res = await fetch(`${base}/api/leaderboard/1`);
  assert.equal(res.status, 200);
  const rows = await res.json();
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].time <= rows[i].time);
});
