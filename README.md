# Void Runner

![Void Runner](public/og-image.png)

A fast-paced 2D ninja platformer inspired by "N", built with HTML5 Canvas, vanilla JavaScript and Node.js. It runs in any modern browser, installs as an app (PWA), and works offline.

![Node](https://img.shields.io/badge/node-18%2B-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- 30 hand-crafted levels in five difficulty tiers
- Mines, lasers, gravity-flip zones, teleporters, wind zones, conveyor belts, rising lava
- Moving, crumbling and disappearing platforms, plus keys and locked doors
- Momentum-based physics: wall jumps, wall slides, coyote time, jump buffering
- Game feel: squash and stretch, speed trail, screen shake, hit-stop on death
- Keyboard, gamepad and touch controls, with remappable keys
- Procedurally generated sound and music (no audio files), all visuals drawn in code
- Player accounts, progress saving and per-level leaderboards, with a guest mode
- Installable and playable offline (service worker)
- Accessibility: reduced-motion support, focus-managed menus, keyboard-operable UI, scalable text

## Quick start

Requires [Node.js](https://nodejs.org/) 18 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000.

For development with auto-restart: `npm run dev`.

## Controls

Keys can be changed in **Settings > Controls**.

| Action        | Keyboard        | Gamepad          |
| ------------- | --------------- | ---------------- |
| Move          | A / D, arrows   | Left stick, D-pad |
| Jump          | Space, W, Up    | A / B, D-pad up  |
| Pause         | Esc             | Start            |
| Restart level | R               | Y, Back          |

Touch devices show on-screen buttons.

Tips: hold jump for a higher jump. Press into a wall while falling to slide, then jump to wall-kick. You get a short grace period to jump after leaving a ledge.

## Levels

| Tier         | Levels | Introduces                                                        |
| ------------ | ------ | ----------------------------------------------------------------- |
| Tutorial     | 1-4    | Movement, jumping, wall-jumping, mines                            |
| Intermediate | 5-10   | Moving platforms, lasers, crumbling, wind, conveyors, disappearing |
| Advanced     | 11-16  | Gravity-flip zones, teleporters, keys and doors                   |
| Expert       | 17-24  | Multi-mechanic combos, rising lava                                |
| Master       | 25-30  | Everything combined, final lava escape                            |

## Project structure

```
server.js            Express server, API, JSON file storage
public/
  index.html
  manifest.json      PWA manifest
  sw.js              Service worker (offline, updates)
  css/style.css      Design tokens and UI styles
  fonts/             Self-hosted JetBrains Mono (SIL OFL)
  icons/, og-image.png   Generated brand assets
  js/                Game code, one global object per file
tests/               Node test runner suites
tools/make-icons.js  Regenerates icons and the social image
docs/                Architecture notes and manuals
```

## Scripts

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm start`            | Run the server                                |
| `npm run dev`          | Run with nodemon                              |
| `npm test`             | Run unit and API tests                        |
| `npm run lint`         | Lint with ESLint                              |
| `npm run format`       | Format with Prettier                          |
| `npm run icons`        | Regenerate PNG icons and `og-image.png`       |
| `npm run check`        | Lint and test (what CI runs)                  |

## API

| Method | Endpoint                  | Description                  |
| ------ | ------------------------- | ---------------------------- |
| POST   | /api/register             | Create a player              |
| POST   | /api/login                | Log in by username or email  |
| GET    | /api/progress/:playerId   | Fetch progress               |
| PUT    | /api/progress/:playerId   | Save progress                |
| GET    | /api/leaderboard/:levelId | Top 20 times for a level     |
| GET    | /api/stats                | Global statistics            |
| GET    | /api/health               | Health check                 |

## Configuration

| Variable  | Default                | Description              |
| --------- | ---------------------- | ------------------------ |
| PORT      | 3000                   | Server port              |
| DATA_FILE | `data/players.json`    | Player data file location |

## License

MIT. JetBrains Mono is licensed under the SIL Open Font License (see `public/fonts/OFL-LICENSE.txt`).
