# Android Port — Changes Since Original Prompt

Apply these changes to the Android version. They override/supplement the original `ANDROID_PORT_PROMPT.md`.

---

## 1. PHYSICS CONSTANTS (Updated)

Replace the jump values in the original prompt with:

```
JUMP_FORCE = -336.0       (was -420 in original prompt)
JUMP_HOLD_FORCE = -24.0   (was -30)
WALL_JUMP_Y = -320.0      (was -400)
```

All other constants remain the same. This reduces jump height by 20% for tighter, more precise gameplay.

### Resulting Jump Heights
- Tap jump (no hold): ~58px = 1.8 tiles
- Full hold jump (0.2s): ~85px = 2.6 tiles
- Wall jump: ~52px = 1.6 tiles per kick

---

## 2. COLLISION SYSTEM (Major Overhaul)

The original prompt described only tile-based collision. Dynamic platforms now have FULL solid collision from all directions.

### New Collision Resolution Order

```
1. Move X → resolve X against tiles
2. Resolve X against solid dynamic platforms (push out horizontally)
3. Detect wall contact (for wall-slide/jump even at vx=0)
4. Move Y → resolve Y against tiles
5. Resolve Y against solid dynamic platforms (push out vertically, set onGround)
6. Post-collision: trigger crumble, apply conveyor push
```

### Solid Dynamic Platforms (block from ALL sides)
These objects are treated as solid rectangles the player cannot pass through:
- Moving platforms
- Crumbling platforms (until they fall)
- Disappearing platforms (only when visible)
- Locked doors (until opened)

### NOT Solid (surface modifiers only)
- **Conveyor belts** — visual overlay on floor, pushes player horizontally when on ground within x-range. Player cannot walk "inside" them because the floor tiles provide the solidity.

### Dynamic Collision Resolution Logic

```kotlin
// After tile collision on X axis:
fun resolveDynamicCollisionX() {
    val rect = player.getRect()
    for (plat in getSolidPlatforms()) {
        if (!aabb(rect, plat)) continue
        val overlapLeft = (rect.x + rect.w) - plat.x
        val overlapRight = (plat.x + plat.w) - rect.x
        if (overlapLeft < overlapRight) {
            player.x = plat.x - player.w
            if (player.vx > 0) player.onWall = 1
        } else {
            player.x = plat.x + plat.w
            if (player.vx < 0) player.onWall = -1
        }
        player.vx = 0f
    }
}

// After tile collision on Y axis:
fun resolveDynamicCollisionY() {
    val rect = player.getRect()
    for (plat in getSolidPlatforms()) {
        if (!aabb(rect, plat)) continue
        val overlapTop = (rect.y + rect.h) - plat.y
        val overlapBottom = (plat.y + plat.h) - rect.y
        if (overlapTop < overlapBottom) {
            // Landing on top
            player.y = plat.y - player.h
            player.vy = 0f
            player.onGround = true
            // Carry by moving platform
            if (plat.isMovingPlatform) {
                player.x += plat.deltaX
            }
        } else {
            // Hit from below
            player.y = plat.y + plat.h
            player.vy = 0f
        }
    }
}
```

### Conveyor Belt Behavior
- Conveyors are positioned at the same tile row as the floor (visually on top of it)
- They do NOT collide — the floor tiles beneath them are what the player stands on
- Push effect: when player is `onGround` AND player's x-range overlaps conveyor's x-range, apply `conveyor.speed * dt` to player x-position
- This push happens AFTER collision resolution (post-collision step)

---

## 3. LEVEL DESIGN CHANGES

### Level 1: Tutorial
- All collectibles at y:21 (one tile above floor, reachable with a small jump)
- Hints repositioned to not overlap (all at y:21, spread apart at x:4, x:20, x:40)

### Level 2: Wall Jumping (Completely Redesigned)
Map: 44×24, walls form 4 shafts of increasing height.

```
Shaft 1: walls at cols 5 and 9, rows 3-22 (full height)
Shaft 2: walls at cols 14 and 18, rows 7-22
Shaft 3: walls at cols 22 and 26, rows 11-22
Shaft 4: walls at cols 31 and 35, rows 15-22
```

Start: (2, 22), Exit: (41, 1)
Collectibles placed WITHIN each shaft's wall height range:
- (7, 18), (7, 8) — inside shaft 1
- (16, 14), (16, 9) — inside shaft 2
- (25, 16) — inside shaft 3
- (34, 17) — inside shaft 4

Single hint at (6, 21): "Wall-kick: press into wall + JUMP"

### Level 3: Platforms and Collectibles
Map: 56×24 with ascending staircase platforms (3-tile wide):
- Row 20: cols 11-13
- Row 18: cols 19-21
- Row 16: cols 28-30
- Row 14: cols 37-39
- Row 12: cols 49-51

Collectibles placed on/near each platform within jump range.

### Level 4: Mines
- All collectibles at y:20 (just above floor, picked up while jumping over mines)
- Mines at y:22 (on the ground)

### Level 5: Moving Platforms (Consequence Added)
- Solid floor only at start (cols 1-4, row 21) and end (cols 47-50, row 21)
- **SPIKES (tile type 2) across entire bottom** (cols 5-46, row 22)
- Moving platforms ride above the spike pit
- Miss a platform = fall into spikes = death
- Start: (2, 20), Exit: (49, 20)

### Level 6: Lasers
- All collectibles at y:20 (ground level, between laser gates)
- No high collectibles — challenge is timing, not vertical reach

### Level 9: Conveyors
- Conveyors at y:22 (visually on the floor)
- All collectibles at y:20
- Floor tiles remain solid beneath conveyors

### Level 13: Keys & Doors
- Key at y:20 (ground level, not high up)
- All collectibles at y:20

### Level 16: Conveyors + Lasers
- All collectibles at y:20

### Level 19: Multi-key Puzzle
- Both keys at y:20
- All collectibles at y:20

### General Rule for Collectible Placement
- In open-map levels (no platforms): collectibles at y:20 or y:21 (within 2-3 tiles of floor)
- In platform levels: collectibles on or within 2.6 tiles above the nearest platform/surface
- In wall-jump levels: collectibles between the walls at heights the walls reach
- In levels with wind/gravity zones: collectibles placed where the dynamic force makes them reachable

---

## 4. DEATH/RESTART LOGIC (Bug Fix)

### Problem
When player died and pressed restart (button or keyboard), the death popup would sometimes persist or require a second press.

### Root Cause
Race condition: restart cleared the UI, then in the same frame the game loop detected `deathTimer > 0.5` and `currentScreen !== 'death'`, re-showing the popup.

### Correct Logic

```kotlin
when (gameState) {
    DEAD -> {
        particleSystem.update(dt)
        deathTimer += dt
        if (deathTimer > 0.5) {
            // Show death screen ONCE
            if (!deathScreenShown) {
                showDeathScreen()
                deathScreenShown = true
            }
            // Check for restart input
            if (input.jumpPressed || input.restartPressed) {
                restartLevel()  // This sets state to PLAYING and clears UI
                return  // IMPORTANT: stop processing dead state this frame
            }
        }
    }
}
```

Key points:
- Show death screen once using a boolean flag
- On restart input: call restartLevel() then RETURN immediately
- `restartLevel()` handles clearing UI and resetting state
- The `return` prevents any further dead-state logic from executing in the same frame

---

## 5. CONVEYOR BELT CLARIFICATION

Conveyors are NOT physical obstacles. They are:
- **Visual**: Rendered as a dark strip with animated directional arrows ON the floor
- **Functional**: Apply horizontal speed to player when `player.onGround == true` AND player's horizontal position overlaps the conveyor's x-range
- **Not solid**: Player cannot collide with them from the side or below. The floor tiles (type 1) handle solidity.

```kotlin
// Post-collision step (after all collision resolution):
if (player.onGround) {
    for (conveyor in conveyors) {
        if (player.right > conveyor.x && player.left < conveyor.right) {
            player.x += conveyor.speed * dt
        }
    }
}
```

---

## 6. TOUCH MODE ADJUSTMENTS (Recommended)

With the reduced jump height, touch controls need slightly more forgiveness:

```
// Default (keyboard-equivalent)
COYOTE_DURATION = 0.08
JUMP_BUFFER = 0.1
MAX_JUMP_HOLD = 0.2

// Touch mode (toggle in settings)
COYOTE_DURATION_TOUCH = 0.12
JUMP_BUFFER_TOUCH = 0.15
MAX_JUMP_HOLD_TOUCH = 0.15  // Shorter to prevent accidental over-jumping
```

---

## Summary of Critical Differences from Original Prompt

| Aspect | Original Prompt | Updated |
|--------|----------------|---------|
| JUMP_FORCE | -420 | -336 |
| JUMP_HOLD_FORCE | -30 | -24 |
| WALL_JUMP_Y | -400 | -320 |
| Dynamic platform collision | Landing-only check | Full AABB solid from all sides |
| Conveyors | Treated as solid platform | Surface modifier only (not solid) |
| Death restart | Simple state change | State change + return (prevent re-show) |
| Level 2 | Single shaft + scattered platforms | 4 progressive wall-jump shafts |
| Level 3 | Empty map | Ascending staircase platforms |
| Level 5 | Safe floor below platforms | Spike pit below (death on miss) |
| Collectible heights | Many unreachable (y:8-14) | All within jump range of nearest surface |
