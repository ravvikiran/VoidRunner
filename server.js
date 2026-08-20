const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'players.json');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ players: {} }, null, 2), 'utf8');
}

// Limit request body size to prevent DoS
app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple in-memory rate limiting (per IP, 60 requests/minute)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60000;
const RATE_LIMIT_MAX = 60;

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return next();
  }

  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many requests. Please wait.' });
  }
  next();
}

app.use('/api', rateLimit);

// Clean up stale rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap) {
    if (now - entry.windowStart > RATE_LIMIT_WINDOW) {
      rateLimitMap.delete(ip);
    }
  }
}, RATE_LIMIT_WINDOW);

// Helper: validate playerId format (prevent path traversal and injection)
function isValidPlayerId(id) {
  return typeof id === 'string' && /^vr_[a-z0-9_]{4,20}$/.test(id);
}

// Helper: sanitize string input
function sanitizeString(str, maxLength = 30) {
  if (typeof str !== 'string') return '';
  return str.trim().substring(0, maxLength);
}

// Helper: read players data
function readData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return { players: {} };
  }
}

// Helper: write players data (atomic write to prevent corruption)
function writeData(data) {
  const tmpFile = DATA_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

// Helper: generate unique ID
function generateId() {
  return 'vr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
}

// Helper: validate email format
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/register
app.post('/api/register', (req, res) => {
  const username = sanitizeString(req.body.username, 20);
  const email = sanitizeString(req.body.email, 60);

  if (!username || username.length === 0) {
    return res.status(400).json({ error: 'Username is required' });
  }
  if (username.length < 2) {
    return res.status(400).json({ error: 'Username must be at least 2 characters' });
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return res.status(400).json({ error: 'Username can only contain letters, numbers, hyphens, and underscores' });
  }
  if (email && email.length > 0 && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  const data = readData();
  const players = data.players;

  // Check duplicate username
  for (const id in players) {
    if (players[id].username.toLowerCase() === username.toLowerCase()) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    if (email && email.length > 0 && players[id].email && players[id].email.toLowerCase() === email.toLowerCase()) {
      return res.status(409).json({ error: 'Email already registered' });
    }
  }

  const playerId = generateId();
  const player = {
    id: playerId,
    username: username,
    email: email || '',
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
  const username = sanitizeString(req.body.username, 60);

  if (!username || username.length === 0) {
    return res.status(400).json({ error: 'Username or email is required' });
  }

  const data = readData();
  const players = data.players;
  const query = username.toLowerCase();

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
  const playerId = req.params.playerId;
  if (!isValidPlayerId(playerId)) {
    return res.status(400).json({ error: 'Invalid player ID' });
  }

  const data = readData();
  const player = data.players[playerId];
  if (!player) {
    return res.status(404).json({ error: 'Player not found' });
  }
  res.json(player.progress);
});

// PUT /api/progress/:playerId
app.put('/api/progress/:playerId', (req, res) => {
  const playerId = req.params.playerId;
  if (!isValidPlayerId(playerId)) {
    return res.status(400).json({ error: 'Invalid player ID' });
  }

  const data = readData();
  const player = data.players[playerId];
  if (!player) {
    return res.status(404).json({ error: 'Player not found' });
  }

  // Validate and sanitize progress data (only allow known fields)
  const progress = req.body;
  const sanitizedProgress = {};

  if (Array.isArray(progress.unlockedLevels)) {
    sanitizedProgress.unlockedLevels = progress.unlockedLevels
      .filter(l => typeof l === 'number' && l >= 1 && l <= 30)
      .slice(0, 30);
  }
  if (progress.bestTimes && typeof progress.bestTimes === 'object' && !Array.isArray(progress.bestTimes)) {
    sanitizedProgress.bestTimes = {};
    for (const [key, val] of Object.entries(progress.bestTimes)) {
      if (/^\d{1,2}$/.test(key) && typeof val === 'number' && val > 0 && val < 3600) {
        sanitizedProgress.bestTimes[key] = val;
      }
    }
  }
  if (progress.collectibles && typeof progress.collectibles === 'object' && !Array.isArray(progress.collectibles)) {
    sanitizedProgress.collectibles = {};
    for (const [key, val] of Object.entries(progress.collectibles)) {
      if (/^\d{1,2}$/.test(key) && val && typeof val.collected === 'number' && typeof val.total === 'number') {
        sanitizedProgress.collectibles[key] = {
          collected: Math.max(0, Math.min(val.collected, 20)),
          total: Math.max(0, Math.min(val.total, 20))
        };
      }
    }
  }
  if (typeof progress.totalDeaths === 'number' && progress.totalDeaths >= 0) {
    sanitizedProgress.totalDeaths = Math.floor(progress.totalDeaths);
  }
  if (typeof progress.totalPlayTime === 'number' && progress.totalPlayTime >= 0) {
    sanitizedProgress.totalPlayTime = progress.totalPlayTime;
  }

  player.progress = { ...player.progress, ...sanitizedProgress };
  writeData(data);

  res.json(player.progress);
});

// GET /api/leaderboard/:levelId
app.get('/api/leaderboard/:levelId', (req, res) => {
  const levelId = req.params.levelId;
  if (!/^\d{1,2}$/.test(levelId) || parseInt(levelId) < 1 || parseInt(levelId) > 30) {
    return res.status(400).json({ error: 'Invalid level ID' });
  }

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

// Graceful shutdown
const server = app.listen(PORT, () => {
  console.log(`Void Runner server running on http://localhost:${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => process.exit(0));
});
