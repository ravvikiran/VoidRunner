# Void Runner — User Manual

## Table of Contents

1. [Getting Started](#getting-started)
2. [Account System](#account-system)
3. [Main Menu](#main-menu)
4. [Gameplay](#gameplay)
5. [Controls](#controls)
6. [Game Mechanics](#game-mechanics)
7. [Levels](#levels)
8. [Hazards & Obstacles](#hazards--obstacles)
9. [Scoring & Progress](#scoring--progress)
10. [Leaderboards](#leaderboards)
11. [Troubleshooting](#troubleshooting)

---

## Getting Started

1. Start the server: `npm start`
2. Open http://localhost:3000 in a modern web browser (Chrome, Firefox, Edge, Safari)
3. The game loads immediately — no additional downloads required

### System Requirements

- Any modern web browser with HTML5 Canvas and Web Audio API support
- JavaScript enabled
- Keyboard input (touchscreen not supported)

---

## Account System

### Register

On first visit, you'll see the login/register screen.

1. Enter a **username** (required) — must be unique
2. Enter an **email** (optional) — can be used to log in later
3. Click **Register**

Your progress will be saved to the server automatically.

### Login

If you already have an account:

1. Enter your **username** or **email**
2. Click **Login**

### Guest Mode

Click **Continue as Guest** to play without an account. Progress is saved to your browser's localStorage only and won't persist across browsers or after clearing browser data.

### Session

Your session persists until you close the tab or click Logout. You don't need to log in again while the tab is open.

---

## Main Menu

After logging in, you'll see:

- **Play** — Jump into the highest unlocked level
- **Level Select** — Choose any unlocked level
- **Leaderboard** — View top 10 times per level
- **Logout** — Return to the login screen

---

## Gameplay

### Objective

Navigate your ninja from the start point to the green **EXIT** portal in each level. Along the way:

- Collect red glowing dots for completion percentage
- Avoid hazards (instant death)
- Complete levels as fast as possible for leaderboard rankings

### HUD (Heads-Up Display)

During gameplay, the screen shows:

| Element | Location | Description |
|---------|----------|-------------|
| Level number | Top-left | Current level |
| Collectibles | Top-left | Collected / Total |
| Timer | Top-right | Time elapsed |
| Deaths | Top-right | Deaths this attempt |

### Pausing

Press **ESC** to pause. Options:
- Resume — continue playing
- Restart — restart the current level
- Quit to Menu — return to main menu

### Death & Restart

When you die:
- A brief death animation plays (ragdoll particle burst)
- The screen shakes
- After 0.5 seconds, press **R** or **Space** or click **Restart**

---

## Controls

| Action | Primary | Alternative |
|--------|---------|-------------|
| Move Left | A | ← Arrow |
| Move Right | D | → Arrow |
| Jump | Space | W / ↑ Arrow |
| Pause | ESC | — |
| Restart (when dead) | R | Space / Click |

---

## Game Mechanics

### Movement Physics

- **Acceleration**: Your ninja builds speed gradually, not instantly
- **Friction**: Releasing movement keys decelerates smoothly
- **Air Control**: Reduced but present — you can steer mid-air

### Jumping

- **Tap jump**: Short hop
- **Hold jump**: Higher jump (hold for up to 0.2 seconds)
- **Coyote time**: Brief window (~80ms) to jump after walking off a ledge
- **Jump buffering**: If you press jump slightly before landing, it registers

### Wall Mechanics

- **Wall sliding**: Press toward a wall while falling to slide slowly
- **Wall jumping**: Press jump while wall-sliding to kick off the wall
- Wall jumps launch you away from the wall with upward momentum

### Terminal Velocity

Falling speed is capped — you won't accelerate forever.

---

## Levels

| Level | Theme | Key Mechanic |
|-------|-------|--------------|
| 1 | Tutorial | Basic movement and jumping |
| 2 | Vertical Shafts | Wall jumping |
| 3 | Exploration | Hard-to-reach collectibles |
| 4 | Minefield | Mine avoidance |
| 5 | Over the Void | Moving platforms |
| 6 | Laser Grid | Timed laser sections |
| 7 | Crumble Run | Crumbling platforms + spikes |
| 8 | Updraft | Wind zones (push upward) |
| 9 | Assembly Line | Conveyor belts |
| 10 | Blink | Disappearing platforms |
| 11 | Inverted | Gravity-flip zones |
| 12 | Warp | Teleporters |
| 13 | Lock & Key | Keys unlock doors |
| 14 | Laser Ride | Lasers + moving platforms |
| 15 | Storm | Wind + mines |
| 16 | Treadmill | Conveyors + lasers |
| 17 | Flip Climb | Gravity zones + wall jumping |
| 18 | Phantom Path | Disappearing + mines |
| 19 | Double Lock | Multi-key puzzle |
| 20 | Eruption | Rising lava chase |
| 21 | Gravity Gauntlet | Alternating gravity zones |
| 22 | Portal Maze | Teleporters + keys |
| 23 | Jet Stream | Wind + conveyors |
| 24 | Phase Shift | Disappearing + gravity |
| 25 | Volcano Escape | Lava + teleporters |
| 26 | Full Throttle | Conveyors + lasers + crumbling |
| 27 | Cosmic | Gravity + wind + keys |
| 28 | Ghost Run | Disappearing + teleporters + mines |
| 29 | The Crucible | All mechanics combined |
| 30 | Final Escape | Rising lava + everything |

### Unlocking Levels

- Level 1 is always unlocked
- Completing a level unlocks the next one
- You can replay any unlocked level from Level Select

---

## Hazards & Obstacles

### Mines (Yellow circles)
- Instant death on contact
- Stationary, placed on floors and platforms
- Yellow glow makes them visible

### Lasers (Red beams)
- Vertical or horizontal energy beams
- Cycle on/off at set intervals
- When off, shown as dim dashed lines (safe to pass)
- When on, shown as bright red beams (lethal)

### Moving Platforms (Blue rectangles)
- Move horizontally or vertically on a fixed path
- Stand on them to ride
- Time your jumps to reach the next platform

### Crumbling Platforms (Brown with cracks)
- Begin shaking when you land on them
- Collapse after ~0.6 seconds
- Move quickly — don't linger

### Spikes (Orange triangles)
- Fixed hazards on floors, walls, or ceilings
- Instant death on contact
- Always visible and stationary

### Gravity-Flip Zones (Purple areas)
- Reverse your gravity when inside
- You'll float upward instead of falling
- Walk out the top or sides to return to normal gravity
- Shown as purple-tinted areas with arrow indicators

### Teleporters (Glowing portals)
- Step into one to instantly warp to its paired exit
- Brief cooldown prevents infinite loops
- Color-coded pairs so you know which links where

### Wind Zones (Blue-tinted areas)
- Push you in a direction (up, left, or right)
- Use them to reach high platforms or fight against them
- Shown as areas with flowing line indicators

### Disappearing Platforms (Blinking blue)
- Phase in and out on a timer
- Only solid when visible (shown solid blue)
- When invisible, shown as faint dashed outlines
- Time your jumps to land while they're solid

### Conveyor Belts (Dark strips with arrows)
- Push you left or right while standing on them
- Green arrows = pushing right, orange = pushing left
- Fight against them or ride them strategically

### Keys & Locked Doors
- Collect a colored key to open matching colored doors
- Keys float and pulse — hard to miss
- Doors show a lock icon and block your path until opened

### Rising Lava (Red/orange from below)
- Rises from the bottom of the level at a steady pace
- Touching it = instant death
- Creates urgency — you must climb faster than it rises
- Shown as a glowing gradient with bubbles

---

## Scoring & Progress

### What Gets Saved

- **Unlocked levels**: Which levels you can access
- **Best times**: Your fastest completion per level
- **Collectibles**: How many dots collected per level
- **Total deaths**: Lifetime death counter
- **Total play time**: Cumulative time

### Auto-Save Triggers

Progress saves automatically when you:
- Complete a level
- Pick up a collectible
- Achieve a new best time

### Offline Play

If the server is unreachable:
- The game continues to function
- Saves are queued locally
- Queued saves sync when the connection is restored (checked every 10 seconds)

---

## Leaderboards

- View top 10 fastest times per level
- Only registered players appear (not guests)
- Switch between levels using the numbered buttons
- Times update after each level completion

---

## Troubleshooting

### No sound
- Click anywhere on the page first — browsers require user interaction before playing audio
- Check that your system volume is not muted

### Game feels slow
- Close other browser tabs to free up resources
- Ensure hardware acceleration is enabled in browser settings
- The game targets 60fps with delta-time compensation

### Can't log in
- Usernames are case-insensitive
- If you used an email to register, try logging in with the email instead
- Guest progress is browser-specific — it won't transfer

### Server won't start
- Ensure port 3000 is not in use: `npx kill-port 3000`
- Check Node.js version: `node --version` (need v18+)
- Run `npm install` if you see module errors

### Progress lost
- Guest mode saves to localStorage — clearing browser data removes it
- Registered accounts save to `data/players.json` on the server
- Don't delete `data/players.json` unless you want to reset all players
