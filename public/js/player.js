// Player physics and rendering

const Player = {
  x: 0,
  y: 0,
  w: 16,
  h: 28,
  vx: 0,
  vy: 0,
  alive: true,
  onGround: false,
  onWall: 0, // -1 left, 0 none, 1 right
  wallSliding: false,
  facingDir: 1,

  // Physics constants
  GRAVITY: 980,
  MAX_FALL: 600,
  GROUND_ACCEL: 1800,
  GROUND_FRICTION: 12,
  AIR_ACCEL: 1200,
  AIR_FRICTION: 4,
  MAX_SPEED: 280,
  JUMP_FORCE: -336,
  JUMP_HOLD_FORCE: -24,
  WALL_SLIDE_SPEED: 80,
  WALL_JUMP_X: 300,
  WALL_JUMP_Y: -320,

  // Coyote time / jump buffer
  coyoteTime: 0,
  COYOTE_DURATION: 0.08,
  jumpBuffer: 0,
  JUMP_BUFFER_DURATION: 0.1,
  jumpHeld: false,
  jumpHoldTime: 0,
  MAX_JUMP_HOLD: 0.2,

  // Animation
  animTime: 0,
  scaleX: 1, // squash & stretch
  scaleY: 1,
  trailTimer: 0,
  deathParts: [],

  init(startX, startY) {
    this.x = startX * Utils.TILE_SIZE;
    this.y = startY * Utils.TILE_SIZE;
    this.vx = 0;
    this.vy = 0;
    this.alive = true;
    this.onGround = false;
    this.onWall = 0;
    this.wallSliding = false;
    this.coyoteTime = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
    this.jumpHoldTime = 0;
    this.animTime = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.trailTimer = 0;
    this.deathParts = [];
  },
  // Briefly deform the sprite (decays back to 1). Skipped for reduced-motion users.
  _squash(sx, sy) {
    if (Utils.prefersReducedMotion()) return;
    this.scaleX = sx;
    this.scaleY = sy;
  },

  update(dt, levelTiles, levelWidth, levelHeight) {
    if (!this.alive) return;
    this.animTime += dt;
    const settle = Math.min(1, dt * 14);
    this.scaleX += (1 - this.scaleX) * settle;
    this.scaleY += (1 - this.scaleY) * settle;
    // Speed trail
    this.trailTimer -= dt;
    if (this.trailTimer <= 0 && (Math.abs(this.vx) > 230 || this.vy > 380)) {
      Particles.spawn(this.x + this.w / 2, this.y + this.h / 2, 'trail');
      this.trailTimer = 0.035;
    }

    const moveLeft = Input.isDown('left');
    const moveRight = Input.isDown('right');
    const jumpPressed = Input.wasPressed('jump');
    const jumpHeld = Input.isDown('jump');

    // Horizontal movement
    let accel = this.onGround ? this.GROUND_ACCEL : this.AIR_ACCEL;
    let friction = this.onGround ? this.GROUND_FRICTION : this.AIR_FRICTION;

    if (moveLeft) {
      this.vx -= accel * dt;
      this.facingDir = -1;
    } else if (moveRight) {
      this.vx += accel * dt;
      this.facingDir = 1;
    }

    // Apply friction
    if (!moveLeft && !moveRight) {
      this.vx *= (1 - friction * dt);
      if (Math.abs(this.vx) < 5) this.vx = 0;
    }

    // Clamp horizontal speed
    this.vx = Utils.clamp(this.vx, -this.MAX_SPEED, this.MAX_SPEED);

    // Jump buffering
    if (jumpPressed) {
      this.jumpBuffer = this.JUMP_BUFFER_DURATION;
    }
    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
    }

    // Coyote time
    if (this.onGround) {
      this.coyoteTime = this.COYOTE_DURATION;
    } else {
      this.coyoteTime -= dt;
    }

    // Jump
    if (this.jumpBuffer > 0 && this.coyoteTime > 0) {
      this.vy = this.JUMP_FORCE;
      this.jumpBuffer = 0;
      this.coyoteTime = 0;
      this.jumpHeld = true;
      this.jumpHoldTime = 0;
      this.onGround = false;
      Particles.spawn(this.x + this.w / 2, this.y + this.h, 'jump');
      this._squash(0.82, 1.22);
      Sound.play('jump');
    }
    // Wall jump
    else if (this.jumpBuffer > 0 && this.onWall !== 0) {
      this.vx = -this.onWall * this.WALL_JUMP_X;
      this.vy = this.WALL_JUMP_Y;
      this.jumpBuffer = 0;
      this.jumpHeld = true;
      this.jumpHoldTime = 0;
      this.onWall = 0;
      this.wallSliding = false;
      this._squash(0.85, 1.18);
      Sound.play('walljump');
    }

    // Variable jump height
    if (this.jumpHeld && jumpHeld) {
      this.jumpHoldTime += dt;
      if (this.jumpHoldTime < this.MAX_JUMP_HOLD) {
        this.vy += this.JUMP_HOLD_FORCE;
      }
    }
    if (!jumpHeld) {
      this.jumpHeld = false;
    }

    // Gravity
    const gravMult = Hazards.getGravityMultiplier(this.getRect());
    this.vy += this.GRAVITY * gravMult * dt;

    // Wind force
    const wind = Hazards.getWindForce(this.getRect());
    this.vx += wind.x * dt;
    this.vy += wind.y * dt;

    // Wall sliding
    this.wallSliding = false;
    if (this.onWall !== 0 && !this.onGround && this.vy > 0) {
      const pressingWall = (this.onWall === -1 && moveLeft) || (this.onWall === 1 && moveRight);
      if (pressingWall) {
        this.vy = Math.min(this.vy, this.WALL_SLIDE_SPEED);
        this.wallSliding = true;
        if (Math.random() < 0.3) {
          Particles.spawn(
            this.x + (this.onWall === 1 ? this.w : 0),
            this.y + this.h * 0.5,
            'wallslide'
          );
        }
      }
    }

    // Terminal velocity
    this.vy = Math.min(this.vy, this.MAX_FALL);

    // Moving platform carry (before collision resolution)
    const platBelow = Hazards.getMovingPlatformUnder(this.getRect());
    if (platBelow) {
      this.x += platBelow.x - platBelow.prevX;
      this.y += platBelow.y - platBelow.prevY;
    }

    // Key pickup
    Hazards.checkKeyPickup(this.getRect());

    // Teleporter check
    const teleportDest = Hazards.checkTeleport(this.getRect());
    if (teleportDest) {
      this.x = teleportDest.x;
      this.y = teleportDest.y;
      this.vx *= 0.5;
      this.vy = 0;
      Sound.play('collect');
    }

    // Apply velocity and resolve collisions
    this._moveAndCollide(dt, levelTiles, levelWidth, levelHeight);

    // Post-collision: crumble trigger and conveyor push
    if (this.onGround) {
      Hazards.triggerCrumble(this.getRect());
      const convSpeed = Hazards.getConveyorSpeed(this.getRect());
      if (convSpeed !== 0) this.x += convSpeed * dt;
    }
  },

  _moveAndCollide(dt, tiles, levelW, levelH) {
    const wasOnGround = this.onGround;
    const prevVy = this.vy;

    // Move X
    this.x += this.vx * dt;
    this.onWall = 0;
    this._resolveCollisionX(tiles, levelW, levelH);
    this._resolveDynamicCollisionX();

    // Check wall contact even when not moving (for wall sliding/jumping)
    this._detectWallContact(tiles, levelW, levelH);

    // Move Y
    this.y += this.vy * dt;
    this.onGround = false;
    this._resolveCollisionY(tiles, levelW, levelH);
    this._resolveDynamicCollisionY();

    // Landing particles (only on meaningful landing)
    if (!wasOnGround && this.onGround && prevVy > 100) {
      Particles.spawn(this.x + this.w / 2, this.y + this.h, 'land');
      // Harder landings squash more and give a tiny camera thump
      const impact = Utils.clamp((prevVy - 100) / 500, 0, 1);
      this._squash(1 + 0.25 * impact, 1 - 0.25 * impact);
      if (impact > 0.7) Utils.shake.trigger(2, 0.1);
      Sound.play('land');
    }
  },

  // Get all currently solid dynamic platform rects
  _getSolidPlatforms() {
    const platforms = [];
    for (const mp of Hazards.movingPlatforms) {
      platforms.push({ x: mp.x, y: mp.y, w: mp.w, h: mp.h, isMoving: true, ref: mp });
    }
    for (const cp of Hazards.crumblingPlatforms) {
      if (!cp.fallen) platforms.push({ x: cp.x, y: cp.y, w: cp.w, h: cp.h });
    }
    for (const dp of Hazards.disappearingPlatforms) {
      if (dp.visible) platforms.push({ x: dp.x, y: dp.y, w: dp.w, h: dp.h });
    }
    for (const d of Hazards.doors) {
      if (!d.open) platforms.push({ x: d.x, y: d.y, w: d.w, h: d.h });
    }
    // NOTE: Conveyors are NOT solid — they are floor surface modifiers
    return platforms;
  },

  _resolveDynamicCollisionX() {
    const rect = this.getRect();
    for (const plat of this._getSolidPlatforms()) {
      if (!Utils.aabb(rect, plat)) continue;
      // Push player out horizontally
      const overlapLeft = (rect.x + rect.w) - plat.x;
      const overlapRight = (plat.x + plat.w) - rect.x;
      if (overlapLeft < overlapRight) {
        this.x = plat.x - this.w;
        if (this.vx > 0) this.onWall = 1;
      } else {
        this.x = plat.x + plat.w;
        if (this.vx < 0) this.onWall = -1;
      }
      this.vx = 0;
    }
  },

  _resolveDynamicCollisionY() {
    const rect = this.getRect();
    for (const plat of this._getSolidPlatforms()) {
      if (!Utils.aabb(rect, plat)) continue;
      const overlapTop = (rect.y + rect.h) - plat.y;
      const overlapBottom = (plat.y + plat.h) - rect.y;
      if (overlapTop < overlapBottom) {
        // Landing on top
        this.y = plat.y - this.h;
        this.vy = 0;
        this.onGround = true;
      } else {
        // Hit from below
        this.y = plat.y + plat.h;
        this.vy = 0;
      }
    }
  },

  _resolveCollisionX(tiles, levelW, levelH) {
    const rect = this.getRect();
    const startCol = Math.floor(rect.x / Utils.TILE_SIZE);
    const endCol = Math.floor((rect.x + rect.w - 1) / Utils.TILE_SIZE);
    const startRow = Math.floor(rect.y / Utils.TILE_SIZE);
    const endRow = Math.floor((rect.y + rect.h - 1) / Utils.TILE_SIZE);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (row < 0 || row >= levelH || col < 0 || col >= levelW) continue;
        if (tiles[row][col] === 1) {
          const tileX = col * Utils.TILE_SIZE;
          if (this.vx > 0) {
            this.x = tileX - this.w;
            this.onWall = 1;
          } else if (this.vx < 0) {
            this.x = tileX + Utils.TILE_SIZE;
            this.onWall = -1;
          }
          this.vx = 0;
        }
      }
    }
  },

  // Detect wall contact even when vx is 0 (needed for wall slide/jump)
  _detectWallContact(tiles, levelW, levelH) {
    if (this.onWall !== 0 || this.onGround) return;

    const rect = this.getRect();
    const startRow = Math.floor(rect.y / Utils.TILE_SIZE);
    const endRow = Math.floor((rect.y + rect.h - 1) / Utils.TILE_SIZE);

    // Check left side
    const leftCol = Math.floor((rect.x - 1) / Utils.TILE_SIZE);
    if (leftCol >= 0 && leftCol < levelW) {
      for (let row = startRow; row <= endRow; row++) {
        if (row < 0 || row >= levelH) continue;
        if (tiles[row][leftCol] === 1) {
          this.onWall = -1;
          return;
        }
      }
    }

    // Check right side
    const rightCol = Math.floor((rect.x + rect.w) / Utils.TILE_SIZE);
    if (rightCol >= 0 && rightCol < levelW) {
      for (let row = startRow; row <= endRow; row++) {
        if (row < 0 || row >= levelH) continue;
        if (tiles[row][rightCol] === 1) {
          this.onWall = 1;
          return;
        }
      }
    }
  },

  _resolveCollisionY(tiles, levelW, levelH) {
    const rect = this.getRect();
    const startCol = Math.floor(rect.x / Utils.TILE_SIZE);
    const endCol = Math.floor((rect.x + rect.w - 1) / Utils.TILE_SIZE);
    const startRow = Math.floor(rect.y / Utils.TILE_SIZE);
    const endRow = Math.floor((rect.y + rect.h - 1) / Utils.TILE_SIZE);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (row < 0 || row >= levelH || col < 0 || col >= levelW) continue;
        if (tiles[row][col] === 1) {
          const tileY = row * Utils.TILE_SIZE;
          if (this.vy > 0) {
            this.y = tileY - this.h;
            this.vy = 0;
            this.onGround = true;
          } else if (this.vy < 0) {
            this.y = tileY + Utils.TILE_SIZE;
            this.vy = 0;
          }
        }
      }
    }
  },

  getRect() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  },

  die() {
    if (!this.alive) return;
    this.alive = false;
    Particles.spawn(this.x + this.w / 2, this.y + this.h / 2, 'death');
    Sound.play('death');
    Utils.shake.trigger(8, 0.3);
  },

  render(ctx, camera) {
    if (!this.alive) return;

    const sx = this.x - camera.x;
    const sy = this.y - camera.y;
    const cx = sx + this.w / 2;

    ctx.save();
    // Squash & stretch anchored at the feet
    ctx.translate(cx, sy + this.h);
    ctx.scale(this.scaleX, this.scaleY);
    ctx.translate(-cx, -(sy + this.h));
    // Soft neon glow
    if (Settings.get('particles')) {
      ctx.shadowColor = 'rgba(0, 229, 255, 0.7)';
      ctx.shadowBlur = 8;
    }
    // Stick figure ninja
    ctx.strokeStyle = '#c0f0ff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    // Body lean based on velocity
    const lean = this.vx * 0.01;
    const bobY = this.onGround ? Math.sin(this.animTime * 10) * 1 : 0;

    // Head
    ctx.beginPath();
    ctx.arc(cx + lean * 2, sy + 6 + bobY, 5, 0, Math.PI * 2);
    ctx.stroke();

    // Body
    ctx.beginPath();
    ctx.moveTo(cx + lean * 2, sy + 11 + bobY);
    ctx.lineTo(cx + lean, sy + 20 + bobY);
    ctx.stroke();

    // Arms
    const armSwing = this.onGround ? Math.sin(this.animTime * 12) * 3 : (this.wallSliding ? 5 : 0);
    ctx.beginPath();
    ctx.moveTo(cx - 6 + lean, sy + 13 + bobY - armSwing);
    ctx.lineTo(cx + lean * 2, sy + 14 + bobY);
    ctx.lineTo(cx + 6 + lean, sy + 13 + bobY + armSwing);
    ctx.stroke();

    // Legs
    const legSwing = this.onGround ? Math.sin(this.animTime * 12) * 4 : (this.vy < 0 ? -3 : 3);
    ctx.beginPath();
    ctx.moveTo(cx - 4 + lean + legSwing, sy + this.h + bobY);
    ctx.lineTo(cx + lean, sy + 20 + bobY);
    ctx.lineTo(cx + 4 + lean - legSwing, sy + this.h + bobY);
    ctx.stroke();

    // Wall slide indicator
    if (this.wallSliding) {
      ctx.fillStyle = 'rgba(0, 229, 255, 0.3)';
      ctx.fillRect(sx + (this.onWall === 1 ? this.w - 2 : 0), sy, 2, this.h);
    }
    ctx.restore();
  }
};
