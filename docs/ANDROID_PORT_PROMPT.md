# Void Runner — Native Android Port (Complete Specification)

Build "Void Runner" — a 2D ninja platformer game as a native Android app using Kotlin + Canvas/SurfaceView. No external game engines. No image or audio assets — everything rendered and synthesized procedurally.

---

## Project Setup

- **Language:** Kotlin
- **Min SDK:** 24 (Android 7.0)
- **Target SDK:** 34
- **Build system:** Gradle (Kotlin DSL)
- **Orientation:** Locked landscape
- **No external dependencies** beyond standard Android SDK
- **Package name:** com.voidrunner.game

### Project Structure
```
app/src/main/
├── java/com/voidrunner/game/
│   ├── MainActivity.kt
│   ├── GameView.kt          (SurfaceView, game loop)
│   ├── GameThread.kt        (dedicated render/update thread)
│   ├── Player.kt            (physics, rendering)
│   ├── InputManager.kt      (touch controls)
│   ├── Camera.kt            (viewport follow)
│   ├── LevelManager.kt      (level data, tile maps)
│   ├── Levels.kt            (all 30 level definitions)
│   ├── CollectibleManager.kt
│   ├── HazardManager.kt     (mines, lasers, gravity, teleporters, wind, etc.)
│   ├── ParticleSystem.kt
│   ├── SoundEngine.kt       (procedural audio via AudioTrack)
│   ├── UIRenderer.kt        (menus, HUD, screens drawn on canvas)
│   ├── StorageManager.kt    (JSON local save/load)
│   ├── GameState.kt         (state enum + manager)
│   └── Utils.kt             (collision, math helpers)
├── res/
│   ├── layout/activity_main.xml
│   └── values/strings.xml, themes.xml
└── AndroidManifest.xml
```

---

## Core Architecture

### Game Loop (GameThread.kt)
- Dedicated thread using `SurfaceHolder`
- Target 60 FPS using `System.nanoTime()` for delta-time
- Delta-time capped at 50ms (prevents spiral of death on lag)
- Update → Render cycle each frame

```kotlin
val dt = min((now - lastTime) / 1_000_000_000.0, 0.05)
update(dt)
render(canvas)
```

### Game States
```
LOGIN → MENU → PLAYING → PAUSED
                  ↓         ↑
                DEAD    (resume)
                  ↓
              COMPLETE → MENU
```

States: `LOGIN`, `MENU`, `PLAYING`, `PAUSED`, `DEAD`, `COMPLETE`, `LEVEL_SELECT`, `LEADERBOARD`

---

## Player Physics (Player.kt)

### Constants (EXACT values — do not change)
```
GRAVITY = 980.0           // px/s²
MAX_FALL = 600.0          // px/s terminal velocity
GROUND_ACCEL = 1800.0     // px/s²
GROUND_FRICTION = 12.0
AIR_ACCEL = 1200.0        // px/s²
AIR_FRICTION = 4.0
MAX_SPEED = 280.0         // px/s horizontal cap
JUMP_FORCE = -420.0       // px/s (upward)
JUMP_HOLD_FORCE = -30.0   // additional per-frame while held
WALL_SLIDE_SPEED = 80.0   // px/s max fall while wall-sliding
WALL_JUMP_X = 300.0       // px/s horizontal kick
WALL_JUMP_Y = -400.0      // px/s vertical kick
COYOTE_DURATION = 0.08    // seconds
JUMP_BUFFER_DURATION = 0.1 // seconds
MAX_JUMP_HOLD = 0.2       // seconds
PLAYER_WIDTH = 16
PLAYER_HEIGHT = 28
TILE_SIZE = 32
```

### Physics Update Order
1. Read input (left/right/jump)
2. Apply horizontal acceleration based on input
3. Apply friction when no input
4. Clamp horizontal speed to MAX_SPEED
5. Handle jump buffer (set on press, decrement by dt)
6. Handle coyote time (reset on ground, decrement when airborne)
7. Execute jump if buffer > 0 AND coyote > 0
8. Execute wall-jump if buffer > 0 AND touching wall AND not on ground
9. Variable jump height (apply JUMP_HOLD_FORCE while held, up to MAX_JUMP_HOLD)
10. Apply gravity (modified by gravity zones: multiply by -1 for flip zones)
11. Apply wind force from wind zones
12. Wall slide: if touching wall + pressing toward it + falling → clamp vy to WALL_SLIDE_SPEED
13. Clamp vy to MAX_FALL
14. Apply conveyor belt horizontal push
15. Check teleporter collision → warp if triggered
16. Check key pickup
17. Move X → resolve X collisions (set onWall)
18. Detect wall contact (even when vx=0, check 1px adjacent tiles)
19. Move Y → resolve Y collisions (set onGround)
20. Check moving platform landing
21. Check crumbling platform landing (trigger crumble timer)
22. Check disappearing platform landing
23. Check conveyor landing
24. Trigger landing particles if fell fast enough (prevVy > 100)

### Collision Resolution
- Tile-based AABB
- Separate X and Y axis resolution (move X first, resolve, then move Y, resolve)
- Only tile type 1 is solid (type 2 = spike = passable but deadly via hazard check)
- After movement: check `HazardManager.checkCollision(playerRect)` → die if true

### Wall Detection
After X resolution, also check 1px to left and right of player bounds for solid tiles. This allows wall-slide/wall-jump even when horizontal velocity is zero.

### Player Rendering
Stick figure ninja drawn with lines and circles:
- Head: circle at top (radius 5)
- Body: single line from neck to hip
- Arms: V-shape from shoulders, animated swing when running
- Legs: V-shape from hip to feet, animated swing
- Color: light cyan (#C0F0FF)
- Lean based on velocity (vx * 0.01)
- Bob when on ground (sin wave)
- Wall-slide indicator: faint bar on wall side

---

## Touch Controls (InputManager.kt)

### Layout (Landscape)
```
┌─────────────────────────────────────────────┐
│                 Game Area                     │
│                                               │
│                                               │
│                                               │
│  [←] [→]                           [JUMP]   │
│  bottom-left                    bottom-right  │
└─────────────────────────────────────────────┘
```

- Left arrow: circular button, bottom-left corner, 80dp radius
- Right arrow: circular button, next to left, 80dp radius
- Jump: circular button, bottom-right corner, 100dp radius
- All buttons semi-transparent (alpha 0.3), brighten on press (alpha 0.6)
- Pause button: top-right corner, small (40dp)
- Haptic feedback (short vibration 10ms) on: jump, wall-jump, death
- Multi-touch support (move + jump simultaneously)

### Touch Regions
Use `onTouchEvent` with `ACTION_DOWN`, `ACTION_MOVE`, `ACTION_UP`, `ACTION_POINTER_DOWN`, `ACTION_POINTER_UP`. Track multiple pointer IDs.

---

## Hazard System (HazardManager.kt)

### Mine
- Circle, radius 8px, yellow (#FFCC00) with red center
- Pulsing glow animation
- Kill radius: distance < mine.radius + 10 from player center

### Laser
- Vertical/horizontal beam between two points
- Cycles: onTime/offTime with offset
- Active: bright red beam (4px wide + 10px glow)
- Inactive: dim dashed line (safe to pass)
- Kill: AABB overlap with 6px wide laser rect when active

### Moving Platform
- Rectangle, blue (#5588AA) with highlight border
- Moves on axis (x or y) with speed and range
- Bounces at ends
- Player rides it (add platform delta to player pos)

### Crumbling Platform
- Brown (#8C6440) with crack lines
- Triggers on player landing
- Shakes for 0.6s then disappears
- One-time: stays gone until level restart

### Spikes (Tile type 2)
- Orange triangles rendered in tile space
- Hitbox shrunk by 4px on each side (forgiving)
- Instant death

### Gravity-Flip Zone
- Rectangular area, purple tint (rgba 150,0,255,0.08)
- Dashed purple border
- Arrow indicators showing direction
- When player overlaps: gravity multiplier = -1 (flips)
- Player floats upward, ceiling becomes floor

### Teleporter
- Paired portals at specific positions
- Rendered as pulsing ellipses in assigned color
- On player overlap: warp to destination, set 1.0s cooldown on both ends
- Halve horizontal velocity on teleport, zero vertical

### Wind Zone
- Rectangular area, light blue tint
- Flowing line animation
- Applies forceX/forceY to player velocity each frame (force * dt)

### Disappearing Platform
- Cycles visible/invisible on timer (onTime/offTime with offset)
- When visible: solid blue platform, supports player
- When invisible: faint dashed outline, player falls through

### Conveyor Belt
- Dark strip on ground with animated directional arrows
- Pushes player horizontally at conveyor.speed (applied as position offset * dt)
- Player can fight against it

### Key & Door
- Key: floating colored circle with pulsing glow, collected on proximity (18px)
- Door: colored semi-transparent rectangle blocking path
- Collecting a key opens all doors with matching keyId
- Doors disappear (open=true) instantly on key collect

### Rising Lava
- Starts at bottom of level after delay
- Rises at constant speed (pixels/second)
- Rendered as red-orange gradient filling everything below lava.y
- Glowing top edge, animated bubbles
- Kill: player bottom > lava.y

---

## Levels (30 Levels)

### Tile Map Format
- 2D integer array: 0=empty, 1=solid, 2=spike
- Tile size: 32x32 pixels
- Coordinate system: (0,0) is top-left

### Level Data Structure
```kotlin
data class LevelData(
    val tiles: Array<IntArray>,
    val width: Int,
    val height: Int,
    val start: Point,      // tile coordinates
    val exit: Point,       // tile coordinates
    val collectibles: List<Point>,
    val hazards: List<Hazard>,
    val movingPlatforms: List<MovingPlatformDef>,
    val crumblingPlatforms: List<CrumblingPlatformDef>,
    val gravityZones: List<GravityZoneDef>,
    val teleporters: List<TeleporterDef>,
    val windZones: List<WindZoneDef>,
    val disappearingPlatforms: List<DisappearingPlatformDef>,
    val conveyors: List<ConveyorDef>,
    val keys: List<KeyDef>,
    val doors: List<DoorDef>,
    val lava: LavaDef?,
    val hints: List<HintDef>
)
```

### Level Progression

| Level | Width×Height | Mechanics | Theme |
|-------|-------------|-----------|-------|
| 1 | 50×24 | Basic movement | Tutorial |
| 2 | 44×24 | Wall jumping | Vertical climb |
| 3 | 56×24 | Collectibles | Exploration |
| 4 | 50×24 | Mines | Minefield |
| 5 | 52×24 | Moving platforms | Gaps |
| 6 | 52×24 | Lasers | Timing |
| 7 | 50×24 | Crumbling + spikes | Speed |
| 8 | 52×24 | Wind zones | Updraft |
| 9 | 50×24 | Conveyors | Assembly line |
| 10 | 52×24 | Disappearing platforms | Blink |
| 11 | 52×24 | Gravity-flip | Inverted |
| 12 | 50×24 | Teleporters | Warp |
| 13 | 50×24 | Keys + doors | Puzzle |
| 14 | 56×24 | Lasers + moving | Combined |
| 15 | 56×24 | Wind + mines | Storm |
| 16 | 52×24 | Conveyors + lasers | Treadmill |
| 17 | 50×24 | Gravity + wall jump | Flip climb |
| 18 | 56×24 | Disappearing + mines | Phantom |
| 19 | 56×24 | Multi-key puzzle | Double lock |
| 20 | 30×50 | Rising lava | Eruption |
| 21 | 60×24 | Alternating gravity | Gauntlet |
| 22 | 50×24 | Teleporters + keys | Portal maze |
| 23 | 60×24 | Wind + conveyors | Jet stream |
| 24 | 56×24 | Disappearing + gravity | Phase shift |
| 25 | 36×56 | Lava + teleporters | Volcano |
| 26 | 60×24 | Conveyors + lasers + crumbling | Full throttle |
| 27 | 56×24 | Gravity + wind + keys | Cosmic |
| 28 | 60×24 | Disappearing + teleporters + mines | Ghost run |
| 29 | 64×24 | All mechanics | The crucible |
| 30 | 40×64 | Lava + all mechanics | Final escape |

### Level Map Generation
- Levels 1-4, 6-9, 11, 13-19, 21-24, 26-29: Open maps (solid border, empty interior)
- Level 5: Floor only at start/end (gaps bridged by moving platforms)
- Level 7, 10, 18, 28: Floor at start/end, spikes along bottom row
- Level 12, 17, 19, 22, 27: Internal wall columns with door openings
- Level 20, 25, 30: Tall vertical maps with staggered platforms for climbing

For exact tile-by-tile layouts, use the same `_openMap(w, h)` helper approach (solid border, empty interior) with modifications:
- Manually place internal walls where needed for key/door levels
- Place floor segments at start/exit for gap levels
- Generate staggered climbing platforms for lava levels

---

## Particle System (ParticleSystem.kt)

### Particle Types
- **Jump dust**: 6 particles, gray, small, spread outward+up, life 0.4s
- **Land dust**: 8 particles, gray, spread wide+up, life 0.3s
- **Wall slide sparks**: 2 particles, cyan, spread up, life 0.25s
- **Collect sparkle**: 12 particles, red, radial burst, life 0.5s
- **Death fragments**: 8 line particles (limbs) + 15 small dot particles, cyan, fast radial burst with gravity, life 0.6-1.0s

### Particle Properties
```
x, y, vx, vy, life, maxLife, size, color, type (circle/line)
Optional: gravity (applied to vy), rotation, rotSpeed
```

Alpha fades with life/maxLife ratio. Remove when life <= 0.

---

## Sound Engine (SoundEngine.kt)

Use `AudioTrack` in streaming mode with 44100Hz sample rate, mono, 16-bit PCM.

### Sound Effects (procedural synthesis)
| Sound | Method | Duration |
|-------|--------|----------|
| Jump | Sine 300→600Hz ramp | 150ms |
| Wall jump | Square 250→500Hz ramp | 120ms |
| Land | White noise, quick decay | 80ms |
| Collect | Dual sine 800/1000→1200/1500Hz | 200ms |
| Death | Noise burst + sawtooth 100→30Hz | 300ms |
| Complete | 4-note arpeggio C5-E5-G5-C6 sine | 500ms |
| Click | Sine 600Hz ping | 50ms |

Generate samples in a background thread, play via AudioTrack.

---

## UI System (UIRenderer.kt)

All menus rendered directly on Canvas (no Android XML layouts for in-game UI):

### Screens
- **Login/Register**: Username field, Register/Login/Guest buttons
- **Main Menu**: Play, Level Select, Leaderboard, Logout
- **Level Select**: 6×5 grid of level tiles (locked/unlocked/completed)
- **Pause**: Resume, Restart, Quit
- **Death**: "You Died" + Restart button (auto-restart on jump press)
- **Level Complete**: Time, collectibles count, Next/Replay/Menu
- **Leaderboard**: Top 10 per level (local only)

### HUD (during gameplay)
- Top-left: Level number, collectibles count
- Top-right: Timer, death count
- Touch buttons (see InputManager section)

### Visual Style
- Background: dark navy (#0A0A1E)
- Platforms: dark gray (#2A2A3E) with subtle edge highlight (#3A3A5E)
- Player: light cyan (#C0F0FF)
- Collectibles: bright red (#FF3333) with pulsing glow
- Mines: yellow (#FFCC00) with red center
- Lasers: bright red when active, dim dashed when off
- Exit: green pulsing box (#00FF88)
- UI text: Courier New / monospace, light gray
- Buttons: cyan border (#00E5FF) on transparent

---

## Storage (StorageManager.kt)

### Player Data (saved to internal storage as JSON)
```json
{
  "players": {
    "player_id": {
      "id": "vr_...",
      "username": "name",
      "createdAt": "ISO8601",
      "progress": {
        "unlockedLevels": [1, 2, 3],
        "bestTimes": { "1": 12.4, "2": 18.7 },
        "collectibles": { "1": { "collected": 5, "total": 5 } },
        "totalDeaths": 47,
        "totalPlayTime": 3600
      }
    }
  }
}
```

### Storage Location
`context.filesDir / "players.json"`

### Auto-Save Triggers
- Level complete
- Collectible pickup
- New best time

---

## Camera (Camera.kt)

- Smooth follow player center with lerp (smoothing factor 5.0)
- Clamped to level bounds (never shows outside the tile map)
- `follow(playerX, playerY, dt)` → interpolate toward target
- `reset(playerX, playerY)` → snap instantly (on level start)

---

## Additional Android-Specific Requirements

1. **Immersive mode**: Hide system bars during gameplay
2. **Screen wake lock**: Prevent screen timeout during play
3. **Back button**: Acts as pause (same as ESC on web)
4. **Screen scaling**: Render at a virtual resolution, scale to fit device maintaining aspect ratio
5. **Touch mode physics adjustment**: Optional setting — increase coyote time to 0.12s and jump buffer to 0.15s for touch (selectable in settings)
6. **Haptic feedback**: Short vibrate on jump (10ms), wall-jump (15ms), death (50ms)
7. **Settings screen**: Touch sensitivity toggle (Normal/Forgiving), Haptics on/off, Sound on/off
8. **No internet permission needed** — fully offline

---

## Build & Run

```bash
./gradlew assembleDebug
# Output: app/build/outputs/apk/debug/app-debug.apk
```

Install on connected device:
```bash
adb install app/build/outputs/apk/debug/app-debug.apk
```

---

## Summary

This is a 1:1 port of the web game "Void Runner" to native Android. Same physics, same levels, same mechanics, same visual style. The only additions are touch controls, haptic feedback, and Android lifecycle management. No external engines, no asset files — everything drawn with Canvas and synthesized with AudioTrack.
