# Void Runner

A fast-paced 2D ninja platformer inspired by "N" — built with HTML5 Canvas, vanilla JavaScript, and Node.js.

![Void Runner](https://img.shields.io/badge/version-1.0.0-cyan) ![Node](https://img.shields.io/badge/node-18%2B-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## Overview

Void Runner is a momentum-based platformer where you navigate a stick-figure ninja through increasingly difficult levels filled with mines, lasers, moving platforms, and crumbling surfaces. Collect red dots, beat your best times, and climb the leaderboard.

## Features

- 30 hand-crafted levels with progressive difficulty
- 7 unique hazard/mechanic types: mines, lasers, gravity-flip zones, teleporters, wind zones, conveyor belts, rising lava
- Additional mechanics: moving platforms, crumbling platforms, disappearing platforms, keys & locked doors
- Momentum-based physics with wall jumping, wall sliding, and ledge mechanics
- Procedurally generated sound effects (no external audio files)
- All visuals rendered programmatically (no image assets)
- Player accounts with progress saving and leaderboards
- Guest mode with localStorage fallback
- Responsive canvas that scales to fit any browser window
- 60fps game loop with frame-rate independent physics

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm (comes with Node.js)

### Installation

```bash
git clone <repository-url>
cd VoidRunner
npm install
```

### Running

```bash
npm start
```

Open http://localhost:3000 in your browser.

### Development Mode

```bash
npm run dev
```

Uses nodemon for automatic server restarts on file changes.

## Controls

| Action | Keys |
|--------|------|
| Move Left | ← / A |
| Move Right | → / D |
| Jump | Space / ↑ / W |
| Pause | ESC |
| Restart Level | R |

**Tips:**
- Hold jump for higher jumps, tap for short hops
- Slide on walls by pressing toward them while falling
- Press jump while wall-sliding to wall-kick
- You have a brief window to jump after walking off a ledge (coyote time)

## Levels

30 levels organized into difficulty tiers:

| Tier | Levels | Mechanics Introduced |
|------|--------|---------------------|
| Tutorial | 1-4 | Movement, jumping, wall-jumping, mines |
| Intermediate | 5-10 | Moving platforms, lasers, crumbling, wind, conveyors, disappearing |
| Advanced | 11-16 | Gravity-flip zones, teleporters, keys/doors, combined hazards |
| Expert | 17-24 | Multi-mechanic combos, rising lava, complex puzzles |
| Master | 25-30 | All mechanics combined, boss-level difficulty, final lava escape |

## Project Structure

```
VoidRunner/
├── server.js              Express backend, API routes, JSON storage
├── package.json
├── data/
│   └── players.json       Player progress database
└── public/
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        ├── main.js        Game loop, initialization
        ├── player.js      Player physics, rendering
        ├── input.js       Keyboard input handling
        ├── levels.js      Level data (10 levels)
        ├── camera.js      Viewport/camera system
        ├── collectibles.js Red dot pickups
        ├── hazards.js     Mines, lasers, platforms, spikes
        ├── particles.js   Particle effects
        ├── sound.js       Web Audio API sound effects
        ├── ui.js          HUD, menus, screens
        ├── auth.js        Login/register, sessions
        ├── api.js         Backend API communication
        └── utils.js       Collision detection, helpers
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/register | Create new player account |
| POST | /api/login | Login with username or email |
| GET | /api/progress/:playerId | Fetch player progress |
| PUT | /api/progress/:playerId | Save/update progress |
| GET | /api/leaderboard/:levelId | Top 10 times for a level |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server listening port |

## License

MIT
