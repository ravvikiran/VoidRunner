# Void Runner — Technical Architecture

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Backend Architecture](#backend-architecture)
4. [Frontend Architecture](#frontend-architecture)
5. [Game Loop & Rendering Pipeline](#game-loop--rendering-pipeline)
6. [Physics System](#physics-system)
7. [Collision Detection](#collision-detection)
8. [State Management](#state-management)
9. [Audio System](#audio-system)
10. [Networking & Data Flow](#networking--data-flow)
11. [Level System](#level-system)
12. [Performance Considerations](#performance-considerations)
13. [Security Notes](#security-notes)
14. [Extension Points](#extension-points)

---

## System Overview

Void Runner uses a client-server architecture with a thin backend and a rich
client-side game engine.

| Layer | Technology | Role |
|-------|-----------|------|
| Server | Node.js + Express | Static file serving, REST API, JSON persistence |
| Client | HTML5 Canvas + Vanilla JS | Game engine, rendering, audio, UI |
| Storage | JSON file (`data/players.json`) | Player accounts and progress |
| Audio | Web Audio API | Procedural sound synthesis |

### Design Principles

- **Zero external frontend dependencies** — no libraries, frameworks, or bundlers
- **Procedural assets** — all visuals and audio generated at runtime
- **Frame-rate independence** — delta-time physics ensures consistent behavior
- **Graceful degradation** — offline queue for saves, guest fallback for auth

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                    Browser Client                     │
│                                                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  UI/HUD  │  │  Auth    │  │   API Client     │  │
│  └────┬─────┘  └────┬─────┘  └────────┬─────────┘  │
│       │              │                  │             │
│  ┌────┴──────────────┴──────────────────┴─────────┐ │
│  │              Game State Manager                  │ │
│  │         (main.js — Game object)                 │ │
│  └──┬─────┬──────┬──────┬──────┬──────┬──────┬───┘ │
│     │     │      │      │      │      │      │      │
│  ┌──┴┐ ┌─┴──┐ ┌─┴──┐ ┌─┴──┐ ┌┴───┐ ┌┴───┐ ┌┴──┐  │
│  │Plr│ │Inp │ │Cam │ │Haz │ │Col │ │Par │ │Snd│  │
│  └───┘ └────┘ └────┘ └────┘ └────┘ └────┘ └───┘  │
│                                                       │
│  ┌───────────────────────────────────────────────┐   │
│  │           HTML5 Canvas (Renderer)              │   │
│  └───────────────────────────────────────────────┘   │
└──────────────────────────┬──────────────────────────┘
                           │ HTTP (fetch)
┌──────────────────────────┴──────────────────────────┐
│                   Express Server                      │
│                                                       │
│  ┌──────────────┐  ┌─────────────┐  ┌───────────┐  │
│  │ Static Files │  │  REST API   │  │  JSON I/O │  │
│  │   (public/)  │  │  (routes)   │  │  (data/)  │  │
│  └──────────────┘  └─────────────┘  └───────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Backend Architecture

### Server (`server.js`)

A single-file Express application with minimal responsibilities:

```
Request Flow:
  Client → Express Router → Handler → JSON File → Response
```

**Middleware Stack:**
1. `express.json()` — parse request bodies
2. `express.static('public/')` — serve game files

**API Routes:**

| Route | Method | Handler Logic |
|-------|--------|---------------|
| `/api/register` | POST | Validate uniqueness, generate ID, write to JSON |
| `/api/login` | POST | Search by username/email, return player object |
| `/api/progress/:id` | GET | Read player progress from JSON |
| `/api/progress/:id` | PUT | Merge progress update, write to JSON |
| `/api/leaderboard/:lvl` | GET | Aggregate best times, sort, return top 10 |

**Data Storage:**

The `data/players.json` file uses a flat object structure keyed by player ID.
Read/write operations are synchronous (acceptable for single-server, low-traffic
use). Each write overwrites the entire file.

**ID Generation:**
```javascript
'vr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 8)
```
Produces IDs like `vr_mr0adfpb_srg57sro` — unique enough for this use case.

---

## Frontend Architecture

### Module Structure

The frontend uses the **global object pattern** — each module is a singleton
object attached to the global scope. Script load order matters (defined in
`index.html`).

**Dependency Graph:**
```
utils.js        ← foundation (no dependencies)
sound.js        ← standalone
particles.js    ← depends on: Utils
levels.js       ← standalone
input.js        ← standalone
camera.js       ← depends on: Utils
collectibles.js ← depends on: Utils, Particles, Sound
hazards.js      ← depends on: Utils
player.js       ← depends on: Utils, Input, Particles, Sound, Hazards
api.js          ← standalone (fetch-based)
auth.js         ← depends on: API
ui.js           ← depends on: Utils, Sound, Auth, Game, API
main.js         ← depends on: ALL (orchestrator)
```

### Module Responsibilities

| Module | Object | Role |
|--------|--------|------|
| utils.js | `Utils` | AABB collision, math helpers, shake, tile conversion |
| sound.js | `Sound` | Web Audio oscillator/noise synthesis |
| particles.js | `Particles` | Particle pool management, spawn, update, render |
| levels.js | `Levels` | Level tile maps and metadata |
| input.js | `Input` | Key state tracking, action mapping |
| camera.js | `Camera` | Viewport offset calculation |
| collectibles.js | `Collectibles` | Pickup state, collision, glow rendering |
| hazards.js | `Hazards` | Mine/laser/platform state and collision |
| player.js | `Player` | Physics integration, wall/ground detection |
| api.js | `API` | HTTP client, offline queue |
| auth.js | `Auth` | Session state, progress CRUD |
| ui.js | `UI` | DOM manipulation for screens and HUD |
| main.js | `Game` | Game loop, state machine, orchestration |

---

## Game Loop & Rendering Pipeline

### Loop Structure

```javascript
loop(timestamp) {
  dt = (timestamp - lastTime) / 1000  // seconds
  dt = min(dt, 0.05)                   // cap to prevent spiral of death

  Input.update()          // detect just-pressed keys
  Game._update(dt)        // physics, collisions, state changes
  Game._render()          // draw everything

  requestAnimationFrame(loop)
}
```

### Update Phase

```
1. Utils.shake.update(dt)          — decay screen shake
2. Player.update(dt, tiles, ...)   — physics, movement, collision
3. Hazards.update(dt)              — laser timing, platform motion, crumble timers
4. Particles.update(dt)            — move/expire particles
5. Collectibles.update(dt, rect)   — pulse animation, pickup check
6. Hazards.checkCollision(rect)    — death check
7. Camera.follow(px, py, dt)       — smooth camera interpolation
8. Input state checks              — pause, restart
```

### Render Phase

```
1. Clear canvas (dark background fill)
2. ctx.save() + apply shake offset
3. Render level tiles (only visible ones)
4. Render hazards (mines, lasers, platforms, spikes)
5. Render collectibles (glow + core + highlight)
6. Render player (stick figure)
7. Render particles
8. Render exit portal
9. ctx.restore()
10. Render HUD (fixed position, no camera offset)
11. Render hints (world-space text)
```

---

## Physics System

### Constants

| Parameter | Value | Description |
|-----------|-------|-------------|
| GRAVITY | 980 px/s² | Downward acceleration |
| MAX_FALL | 600 px/s | Terminal velocity |
| GROUND_ACCEL | 1800 px/s² | Ground acceleration |
| AIR_ACCEL | 1200 px/s² | Air acceleration (reduced) |
| MAX_SPEED | 280 px/s | Horizontal speed cap |
| JUMP_FORCE | -420 px/s | Initial jump velocity |
| WALL_SLIDE_SPEED | 80 px/s | Max wall-slide fall speed |
| WALL_JUMP_X | 300 px/s | Horizontal wall-kick force |
| WALL_JUMP_Y | -400 px/s | Vertical wall-kick force |

### Integration Method

Simple Euler integration with separated X/Y collision resolution:

```
1. Apply horizontal input → vx
2. Apply friction → vx *= (1 - friction * dt)
3. Apply gravity → vy += GRAVITY * dt
4. Wall slide clamp → vy = min(vy, WALL_SLIDE_SPEED)
5. Terminal velocity → vy = min(vy, MAX_FALL)
6. Move X → x += vx * dt → resolve X collisions
7. Move Y → y += vy * dt → resolve Y collisions
```

### Coyote Time & Jump Buffering

```
Coyote Time (0.08s):
  - Resets to COYOTE_DURATION every frame the player is on ground
  - Decrements by dt when airborne
  - Allows jump if coyoteTime > 0

Jump Buffer (0.1s):
  - Set to JUMP_BUFFER_DURATION on jump press
  - Decrements by dt each frame
  - Executes jump when jumpBuffer > 0 AND (coyoteTime > 0 OR onWall)
```

---

## Collision Detection

### Tile-Based AABB

All collision uses axis-aligned bounding box (AABB) tests against the tile grid.

```
Player rect: { x, y, w: 16, h: 28 }
Tile size: 32x32 pixels
```

**Resolution strategy:**
1. Move player on X axis
2. Check overlapping tiles — push player out horizontally
3. Move player on Y axis
4. Check overlapping tiles — push player out vertically

This separates axes to prevent corner-case tunneling.

### Broad Phase

Only tiles overlapping the player's bounding box are checked:

```javascript
startCol = floor(rect.x / TILE_SIZE)
endCol   = floor((rect.x + rect.w - 1) / TILE_SIZE)
startRow = floor(rect.y / TILE_SIZE)
endRow   = floor((rect.y + rect.h - 1) / TILE_SIZE)
```

### Hazard Collision

- **Mines**: Circle-to-rectangle distance check
- **Lasers**: AABB overlap (laser treated as thin rect when active)
- **Spikes**: Shrunk AABB (8px inset) for forgiving feel
- **Moving platforms**: Top-surface overlap detection

---

## State Management

### Game States

```
┌───────┐   login    ┌──────┐   start   ┌─────────┐
│ LOGIN │ ─────────→ │ MENU │ ────────→ │ PLAYING │
└───────┘            └──────┘            └────┬────┘
                       ↑                       │
                       │ quit          die │   │ exit
                       │                   ↓   ↓
                       │              ┌──────┐ ┌──────────┐
                       ├───── quit ── │ DEAD │ │ COMPLETE │
                       │              └──────┘ └──────────┘
                       │                   ↑
                       │        ┌────────┐ │
                       └─ quit ─│ PAUSED │─┘ (restart)
                                └────────┘
```

States: `login`, `menu`, `playing`, `paused`, `dead`, `complete`

### Session State

```
sessionStorage:
  vr_playerId  — current player ID (or 'guest')
  vr_username  — display name

localStorage (guest only):
  vr_guest_progress — serialized progress JSON
```

---

## Audio System

### Architecture

Uses the Web Audio API with an oscillator/buffer source approach:

```
OscillatorNode → GainNode → masterGain → ctx.destination
BufferSource   → GainNode → masterGain → ctx.destination
```

### Sound Types

| Sound | Technique |
|-------|-----------|
| Jump | Sine oscillator, frequency ramp 300→600Hz |
| Wall Jump | Square oscillator, frequency ramp 250→500Hz |
| Land | White noise buffer, quick decay |
| Collect | Dual sine oscillators, stepped frequencies |
| Death | Noise buffer + sawtooth oscillator decay |
| Complete | 4-note ascending sine arpeggio (C5-E5-G5-C6) |
| Click | Short sine ping at 600Hz |

### Browser Autoplay Policy

AudioContext starts in `suspended` state. Resumes on first user interaction
(click or keydown) via event listeners in `main.js`.

---

## Networking & Data Flow

### Save Flow

```
Game Event (level complete / collect / new best time)
  → Auth.recordTime() / Auth.recordCollectibles()
  → Auth.saveProgress()
    ├─ Guest: localStorage.setItem(...)
    └─ Registered: API.saveProgress(playerId, progress)
        ├─ Success: server writes to players.json
        └─ Failure: pushed to API.saveQueue
                      → retried every 10 seconds via setInterval
```

### Offline Resilience

```javascript
// api.js
saveQueue: []  // [{playerId, progress}, ...]

// On save failure: push to queue
// Every 10s: attempt to flush queue (FIFO)
// On sync failure: stop, retry next interval
```

### Data Schema

```json
{
  "players": {
    "<player_id>": {
      "id": "vr_...",
      "username": "string",
      "email": "string",
      "createdAt": "ISO 8601",
      "progress": {
        "unlockedLevels": [1, 2, 3],
        "bestTimes": { "1": 12.4 },
        "collectibles": { "1": { "collected": 5, "total": 5 } },
        "totalDeaths": 47,
        "totalPlayTime": 3600
      }
    }
  }
}
```

---

## Level System

### Tile Map Format

Levels are defined as string arrays parsed into 2D integer grids:

```
0 = empty (air)
1 = solid platform
2 = spike tile
```

### Level Metadata

Each level object contains:

```javascript
{
  tiles: number[][],           // Parsed tile grid
  width: number,               // Grid columns
  height: number,              // Grid rows
  start: { x, y },            // Player spawn (tile coords)
  exit: { x, y },             // Exit portal (tile coords)
  collectibles: [{ x, y }],   // Red dot positions (tile coords)
  hazards: [                   // Dynamic hazards
    { type: 'mine', x, y },
    { type: 'laser', x1, y1, x2, y2, onTime, offTime, offset }
  ],
  movingPlatforms: [{ x, y, w, h, axis, speed, range }],
  crumblingPlatforms: [{ x, y, w }],
  hints: [{ x, y, text }]     // Tutorial text (tile coords)
}
```

### Coordinate Systems

- **Tile coordinates**: Integer grid positions (used in level definitions)
- **Pixel coordinates**: `tile * TILE_SIZE` (used in physics and rendering)
- **Screen coordinates**: `pixel - camera` (used for drawing)

---

## Performance Considerations

### Rendering Optimizations

1. **Viewport culling**: Only tiles visible on screen are rendered
2. **No off-screen draws**: Camera bounds limit tile iteration
3. **Minimal draw calls**: Simple shapes (fillRect, arc, lines)
4. **No image assets**: Eliminates texture loading and memory overhead

### Physics Optimizations

1. **Broad-phase collision**: Only check tiles overlapping player bounds
2. **Delta-time cap**: `min(dt, 0.05)` prevents spiral of death after tab-switch
3. **Early exits**: Hazard collision returns immediately on first hit

### Memory

1. **Particle pool**: Dead particles removed via splice (acceptable for <200 particles)
2. **No allocations in hot path**: Reuse rect objects where possible
3. **Single canvas**: No layered canvases or off-screen buffers

---

## Security Notes

- **No password authentication**: Usernames only (suitable for local/demo use)
- **No input sanitization on stored data**: JSON file only, not rendered as HTML from server
- **Client-side session**: Uses sessionStorage (cleared on tab close)
- **No rate limiting**: Suitable for local play, not public deployment without additions
- **File-based storage**: No concurrent write protection (single process assumed)

### For Production Deployment

Consider adding:
- Password hashing (bcrypt)
- Rate limiting on API endpoints
- Input validation/sanitization
- Database (SQLite/PostgreSQL) instead of JSON file
- HTTPS
- CORS configuration

---

## Extension Points

### Adding New Levels

1. Add a new `_levelN()` method to `Levels` in `levels.js`
2. Add it to the `_buildAllLevels()` array
3. Update level count references in `ui.js` (level grid loop)

### Adding New Hazard Types

1. Define the hazard data structure in your level definition
2. Parse it in `Hazards.init()`
3. Add update logic in `Hazards.update()`
4. Add collision check in `Hazards.checkCollision()`
5. Add rendering in `Hazards.render()`

### Adding New Sound Effects

1. Add a new `_playXxx()` method to `Sound`
2. Add the case to `Sound.play()` switch
3. Call `Sound.play('xxx')` where needed

### Adding Multiplayer

The architecture supports extension to real-time multiplayer:
- Replace JSON storage with a database
- Add WebSocket connection for real-time position sync
- Add player interpolation rendering
- Separate authoritative physics on server

---

## File Size Budget

| Component | Approximate Size |
|-----------|-----------------|
| server.js | ~3 KB |
| All JS (public/js/) | ~35 KB total |
| HTML + CSS | ~4 KB |
| **Total (excluding node_modules)** | **~42 KB** |

The entire game downloads in a single page load with no bundling required.
