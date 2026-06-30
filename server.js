const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'players.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper: read players data
function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return { players: {} };
  }
}

// Helper: write players data
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// Helper: generate unique ID
function generateId() {
  return 'vr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 8);
}

// POST /api/register
app.post('/api/register', (req, res) => {
  const { username, email } = req.body;
  if (!username || username.trim().length === 0) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const data = readData();
  const players = data.players;

  // Check duplicate username
  for (const id in players) {
    if (players[id].username.toLowerCase() === username.trim().toLowerCase()) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    if (email && email.trim().length > 0 && players[id].email && players[id].email.toLowerCase() === email.trim().toLowerCase()) {
      return res.status(409).json({ error: 'Email already registered' });
    }
  }

  const playerId = generateId();
  const player = {
    id: playerId,
    username: username.trim(),
    email: email ? email.trim() : '',
    createdAt: new Date().toISOString(),
    progress: {
      unlockedLevels: [1],
      bestTimes: {},
      collectibles: {},
      totalDeaths: 0,
      totalPlayTime: 0
    }
  };

  players[playerId] = player;
  writeData(data);

  res.status(201).json(player);
});

// POST /api/login
app.post('/api/login', (req, res) => {
  const { username } = req.body;
  if (!username || username.trim().length === 0) {
    return res.status(400).json({ error: 'Username or email is required' });
  }

  const data = readData();
  const players = data.players;
  const query = username.trim().toLowerCase();

  for (const id in players) {
    if (players[id].username.toLowerCase() === query || 
        (players[id].email && players[id].email.toLowerCase() === query)) {
      return res.json(players[id]);
    }
  }

  res.status(404).json({ error: 'Player not found' });
});

// GET /api/progress/:playerId
app.get('/api/progress/:playerId', (req, res) => {
  const data = readData();
  const player = data.players[req.params.playerId];
  if (!player) {
    return res.status(404).json({ error: 'Player not found' });
  }
  res.json(player.progress);
});

// PUT /api/progress/:playerId
app.put('/api/progress/:playerId', (req, res) => {
  const data = readData();
  const player = data.players[req.params.playerId];
  if (!player) {
    return res.status(404).json({ error: 'Player not found' });
  }

  const progress = req.body;
  player.progress = { ...player.progress, ...progress };
  writeData(data);

  res.json(player.progress);
});

// GET /api/leaderboard/:levelId
app.get('/api/leaderboard/:levelId', (req, res) => {
  const levelId = req.params.levelId;
  const data = readData();
  const players = data.players;

  const entries = [];
  for (const id in players) {
    const p = players[id];
    if (p.progress.bestTimes && p.progress.bestTimes[levelId] !== undefined) {
      entries.push({
        username: p.username,
        time: p.progress.bestTimes[levelId]
      });
    }
  }

  entries.sort((a, b) => a.time - b.time);
  res.json(entries.slice(0, 10));
});

app.listen(PORT, () => {
  console.log(`Void Runner server running on http://localhost:${PORT}`);
});
