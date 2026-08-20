// Hazards: mines, lasers, moving platforms, crumbling platforms, spikes,
// gravity zones, teleporters, wind zones, disappearing platforms, conveyors, keys/doors, lava

const Hazards = {
  mines: [],
  lasers: [],
  movingPlatforms: [],
  crumblingPlatforms: [],
  spikeTiles: [],
  gravityZones: [],
  teleporters: [],
  windZones: [],
  disappearingPlatforms: [],
  conveyors: [],
  keys: [],
  doors: [],
  lava: null,
  gameTime: 0,

  init(levelData) {
    this.mines = [];
    this.lasers = [];
    this.movingPlatforms = [];
    this.crumblingPlatforms = [];
    this.spikeTiles = [];
    this.gravityZones = [];
    this.teleporters = [];
    this.windZones = [];
    this.disappearingPlatforms = [];
    this.conveyors = [];
    this.keys = [];
    this.doors = [];
    this.lava = null;
    this.gameTime = 0;

    if (levelData.hazards) {
      for (const h of levelData.hazards) {
        if (h.type === 'mine') {
          this.mines.push({
            x: h.x * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
            y: h.y * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
            radius: 8,
            pulseTime: Math.random() * Math.PI * 2
          });
        } else if (h.type === 'laser') {
          this.lasers.push({
            x1: h.x1 * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
            y1: h.y1 * Utils.TILE_SIZE,
            x2: h.x2 * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
            y2: h.y2 * Utils.TILE_SIZE + Utils.TILE_SIZE,
            onTime: h.onTime,
            offTime: h.offTime,
            offset: h.offset || 0,
            active: true
          });
        }
      }
    }

    if (levelData.movingPlatforms) {
      for (const mp of levelData.movingPlatforms) {
        this.movingPlatforms.push({
          x: mp.x * Utils.TILE_SIZE, y: mp.y * Utils.TILE_SIZE,
          w: mp.w * Utils.TILE_SIZE, h: mp.h * Utils.TILE_SIZE,
          startX: mp.x * Utils.TILE_SIZE, startY: mp.y * Utils.TILE_SIZE,
          axis: mp.axis, speed: mp.speed, range: mp.range * Utils.TILE_SIZE,
          direction: 1, prevX: mp.x * Utils.TILE_SIZE, prevY: mp.y * Utils.TILE_SIZE
        });
      }
    }
    if (levelData.crumblingPlatforms) {
      for (const cp of levelData.crumblingPlatforms) {
        this.crumblingPlatforms.push({
          x: cp.x * Utils.TILE_SIZE, y: cp.y * Utils.TILE_SIZE,
          w: cp.w * Utils.TILE_SIZE, h: Utils.TILE_SIZE,
          triggered: false, timer: 0, crumbleTime: 0.6, fallen: false, shakeAmount: 0
        });
      }
    }
    if (levelData.gravityZones) {
      for (const gz of levelData.gravityZones) {
        this.gravityZones.push({
          x: gz.x * Utils.TILE_SIZE, y: gz.y * Utils.TILE_SIZE,
          w: gz.w * Utils.TILE_SIZE, h: gz.h * Utils.TILE_SIZE,
          flip: gz.flip !== undefined ? gz.flip : true
        });
      }
    }
    if (levelData.teleporters) {
      for (const tp of levelData.teleporters) {
        this.teleporters.push({
          x: tp.x * Utils.TILE_SIZE, y: tp.y * Utils.TILE_SIZE,
          w: Utils.TILE_SIZE, h: Utils.TILE_SIZE * 2,
          destX: tp.destX * Utils.TILE_SIZE, destY: tp.destY * Utils.TILE_SIZE,
          cooldown: 0, color: tp.color || '#aa00ff'
        });
      }
    }
    if (levelData.windZones) {
      for (const wz of levelData.windZones) {
        this.windZones.push({
          x: wz.x * Utils.TILE_SIZE, y: wz.y * Utils.TILE_SIZE,
          w: wz.w * Utils.TILE_SIZE, h: wz.h * Utils.TILE_SIZE,
          forceX: wz.forceX || 0, forceY: wz.forceY || 0
        });
      }
    }
    if (levelData.disappearingPlatforms) {
      for (const dp of levelData.disappearingPlatforms) {
        this.disappearingPlatforms.push({
          x: dp.x * Utils.TILE_SIZE, y: dp.y * Utils.TILE_SIZE,
          w: dp.w * Utils.TILE_SIZE, h: Utils.TILE_SIZE,
          onTime: dp.onTime, offTime: dp.offTime, offset: dp.offset || 0,
          visible: true
        });
      }
    }
    if (levelData.conveyors) {
      for (const cv of levelData.conveyors) {
        this.conveyors.push({
          x: cv.x * Utils.TILE_SIZE, y: cv.y * Utils.TILE_SIZE,
          w: cv.w * Utils.TILE_SIZE, h: Utils.TILE_SIZE,
          speed: cv.speed, animOffset: 0
        });
      }
    }
    if (levelData.keys) {
      for (const k of levelData.keys) {
        this.keys.push({
          x: k.x * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
          y: k.y * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
          color: k.color || '#ffdd00', collected: false, id: k.id, pulseTime: 0
        });
      }
    }
    if (levelData.doors) {
      for (const d of levelData.doors) {
        this.doors.push({
          x: d.x * Utils.TILE_SIZE, y: d.y * Utils.TILE_SIZE,
          w: Utils.TILE_SIZE, h: d.h ? d.h * Utils.TILE_SIZE : Utils.TILE_SIZE * 2,
          keyId: d.keyId, open: false, color: d.color || '#ffdd00'
        });
      }
    }
    if (levelData.lava) {
      this.lava = {
        startY: levelData.lava.startY * Utils.TILE_SIZE,
        y: levelData.lava.startY * Utils.TILE_SIZE,
        speed: levelData.lava.speed || 30,
        active: false, delay: levelData.lava.delay || 2
      };
    }
    if (levelData.tiles) {
      for (let y = 0; y < levelData.tiles.length; y++) {
        for (let x = 0; x < levelData.tiles[y].length; x++) {
          if (levelData.tiles[y][x] === 2) {
            this.spikeTiles.push({ x: x * Utils.TILE_SIZE, y: y * Utils.TILE_SIZE, w: Utils.TILE_SIZE, h: Utils.TILE_SIZE });
          }
        }
      }
    }
  },

  update(dt) {
    this.gameTime += dt;
    for (const mine of this.mines) mine.pulseTime += dt * 3;
    for (const laser of this.lasers) {
      const cycle = laser.onTime + laser.offTime;
      laser.active = ((this.gameTime + laser.offset) % cycle) < laser.onTime;
    }
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.x; mp.prevY = mp.y;
      if (mp.axis === 'x') {
        mp.x += mp.speed * mp.direction * dt;
        if (mp.x > mp.startX + mp.range) { mp.direction = -1; mp.x = mp.startX + mp.range; }
        else if (mp.x < mp.startX) { mp.direction = 1; mp.x = mp.startX; }
      } else {
        mp.y += mp.speed * mp.direction * dt;
        if (mp.y > mp.startY + mp.range) { mp.direction = -1; mp.y = mp.startY + mp.range; }
        else if (mp.y < mp.startY) { mp.direction = 1; mp.y = mp.startY; }
      }
    }
    for (const cp of this.crumblingPlatforms) {
      if (cp.triggered && !cp.fallen) {
        cp.timer += dt; cp.shakeAmount = Math.sin(cp.timer * 40) * 2;
        if (cp.timer >= cp.crumbleTime) cp.fallen = true;
      }
    }
    for (const dp of this.disappearingPlatforms) {
      const cycle = dp.onTime + dp.offTime;
      dp.visible = ((this.gameTime + dp.offset) % cycle) < dp.onTime;
    }
    for (const cv of this.conveyors) {
      cv.animOffset += cv.speed * dt;
    }
    for (const tp of this.teleporters) {
      if (tp.cooldown > 0) tp.cooldown -= dt;
    }
    for (const k of this.keys) { if (!k.collected) k.pulseTime += dt * 4; }
    if (this.lava) {
      this.lava.delay -= dt;
      if (this.lava.delay <= 0) { this.lava.active = true; this.lava.y -= this.lava.speed * dt; }
    }
  },

  checkCollision(playerRect) {
    for (const mine of this.mines) {
      if (Utils.distance(playerRect.x + playerRect.w/2, playerRect.y + playerRect.h/2, mine.x, mine.y) < mine.radius + 10) return true;
    }
    for (const laser of this.lasers) {
      if (!laser.active) continue;
      const lr = { x: Math.min(laser.x1,laser.x2)-3, y: Math.min(laser.y1,laser.y2), w: Math.abs(laser.x2-laser.x1)+6, h: Math.abs(laser.y2-laser.y1) };
      if (Utils.aabb(playerRect, lr)) return true;
    }
    for (const spike of this.spikeTiles) {
      if (Utils.aabb(playerRect, { x: spike.x+4, y: spike.y+4, w: spike.w-8, h: spike.h-8 })) return true;
    }
    // Doors block player if closed
    for (const door of this.doors) {
      if (!door.open && Utils.aabb(playerRect, door)) return false; // handled as solid
    }
    // Lava
    if (this.lava && this.lava.active && playerRect.y + playerRect.h > this.lava.y) return true;
    return false;
  },

  // Get gravity multiplier for player position
  getGravityMultiplier(playerRect) {
    for (const gz of this.gravityZones) {
      if (Utils.aabb(playerRect, gz)) return gz.flip ? -1 : 0.3;
    }
    return 1;
  },

  // Get wind force at player position
  getWindForce(playerRect) {
    let fx = 0, fy = 0;
    for (const wz of this.windZones) {
      if (Utils.aabb(playerRect, wz)) { fx += wz.forceX; fy += wz.forceY; }
    }
    return { x: fx, y: fy };
  },

  // Check teleporter collision
  checkTeleport(playerRect) {
    for (const tp of this.teleporters) {
      if (tp.cooldown > 0) continue;
      if (Utils.aabb(playerRect, tp)) {
        tp.cooldown = 1.0;
        // Find matching dest teleporter and set its cooldown
        for (const other of this.teleporters) {
          if (other !== tp && Math.abs(other.x - tp.destX) < 4 && Math.abs(other.y - tp.destY) < 4) other.cooldown = 1.0;
        }
        return { x: tp.destX, y: tp.destY };
      }
    }
    return null;
  },

  // Check key pickup
  checkKeyPickup(playerRect) {
    for (const k of this.keys) {
      if (k.collected) continue;
      if (Utils.distance(playerRect.x+playerRect.w/2, playerRect.y+playerRect.h/2, k.x, k.y) < 18) {
        k.collected = true;
        Sound.play('collect');
        Particles.spawn(k.x, k.y, 'collect');
        // Open matching doors
        for (const d of this.doors) { if (d.keyId === k.id) d.open = true; }
        return true;
      }
    }
    return false;
  },

  // Get conveyor speed if player is on ground within conveyor's x-range and y-range
  getConveyorSpeed(playerRect) {
    for (const cv of this.conveyors) {
      if (playerRect.x + playerRect.w > cv.x && playerRect.x < cv.x + cv.w &&
          playerRect.y + playerRect.h >= cv.y - 2 && playerRect.y + playerRect.h <= cv.y + 8) {
        return cv.speed;
      }
    }
    return 0;
  },

  getMovingPlatformUnder(playerRect) {
    for (const mp of this.movingPlatforms) {
      if (playerRect.x + playerRect.w > mp.x && playerRect.x < mp.x + mp.w &&
          playerRect.y + playerRect.h >= mp.y - 2 && playerRect.y + playerRect.h <= mp.y + 8) return mp;
    }
    return null;
  },

  getDisappearingPlatformUnder(playerRect) {
    for (const dp of this.disappearingPlatforms) {
      if (!dp.visible) continue;
      if (playerRect.x + playerRect.w > dp.x && playerRect.x < dp.x + dp.w &&
          playerRect.y + playerRect.h >= dp.y - 2 && playerRect.y + playerRect.h <= dp.y + 8) return dp;
    }
    return null;
  },

  triggerCrumble(playerRect) {
    for (const cp of this.crumblingPlatforms) {
      if (cp.fallen || cp.triggered) continue;
      if (playerRect.x + playerRect.w > cp.x && playerRect.x < cp.x + cp.w &&
          playerRect.y + playerRect.h >= cp.y - 2 && playerRect.y + playerRect.h <= cp.y + 8) cp.triggered = true;
    }
  },

  // Check if a door blocks at position
  isDoorBlocking(rect) {
    for (const d of this.doors) {
      if (!d.open && Utils.aabb(rect, d)) return true;
    }
    return false;
  },

  render(ctx, camera) {
    // Gravity zones
    for (const gz of this.gravityZones) {
      const sx = gz.x - camera.x, sy = gz.y - camera.y;
      ctx.fillStyle = gz.flip ? 'rgba(150, 0, 255, 0.08)' : 'rgba(0, 200, 150, 0.08)';
      ctx.fillRect(sx, sy, gz.w, gz.h);
      ctx.strokeStyle = gz.flip ? 'rgba(150, 0, 255, 0.3)' : 'rgba(0, 200, 150, 0.3)';
      ctx.setLineDash([4,4]); ctx.strokeRect(sx, sy, gz.w, gz.h); ctx.setLineDash([]);
      // Arrow indicators
      ctx.fillStyle = gz.flip ? 'rgba(150, 0, 255, 0.4)' : 'rgba(0, 200, 150, 0.4)';
      const dir = gz.flip ? -1 : 1;
      for (let i = 0; i < gz.w; i += 40) {
        const ax = sx + i + 20, ay = sy + gz.h/2;
        ctx.beginPath(); ctx.moveTo(ax-5, ay + dir*6); ctx.lineTo(ax, ay - dir*6); ctx.lineTo(ax+5, ay + dir*6); ctx.fill();
      }
    }
    // Wind zones
    for (const wz of this.windZones) {
      const sx = wz.x - camera.x, sy = wz.y - camera.y;
      ctx.fillStyle = 'rgba(100, 200, 255, 0.06)';
      ctx.fillRect(sx, sy, wz.w, wz.h);
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.2)';
      ctx.setLineDash([2,4]); ctx.strokeRect(sx, sy, wz.w, wz.h); ctx.setLineDash([]);
      // Wind lines
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.3)'; ctx.lineWidth = 1;
      const offset = (this.gameTime * 60) % 20;
      for (let y = 0; y < wz.h; y += 20) {
        ctx.beginPath(); ctx.moveTo(sx + offset, sy + y + 10); ctx.lineTo(sx + offset + wz.w * 0.3, sy + y + 10); ctx.stroke();
      }
    }
    // Teleporters
    for (const tp of this.teleporters) {
      const sx = tp.x - camera.x + Utils.TILE_SIZE/2, sy = tp.y - camera.y + Utils.TILE_SIZE;
      const pulse = Math.sin(this.gameTime * 4) * 0.3 + 0.7;
      ctx.strokeStyle = tp.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx, sy + Utils.TILE_SIZE/2, 12, 20*pulse, 0, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, sy + Utils.TILE_SIZE/2, 6, 12*pulse, 0, 0, Math.PI*2); ctx.stroke();
      // Convert hex/rgb color to rgba with 0.2 alpha
      let fillColor;
      if (tp.color.startsWith('#')) {
        const hex = tp.color.substring(1);
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        fillColor = `rgba(${r}, ${g}, ${b}, 0.2)`;
      } else {
        fillColor = tp.color.replace(')', ',0.2)').replace('rgb', 'rgba');
      }
      ctx.fillStyle = fillColor;
      ctx.beginPath(); ctx.ellipse(sx, sy + Utils.TILE_SIZE/2, 12, 20*pulse, 0, 0, Math.PI*2); ctx.fill();
    }
    // Disappearing platforms
    for (const dp of this.disappearingPlatforms) {
      if (!dp.visible) {
        const sx = dp.x - camera.x, sy = dp.y - camera.y;
        ctx.strokeStyle = 'rgba(100, 150, 200, 0.2)'; ctx.setLineDash([3,3]);
        ctx.strokeRect(sx, sy, dp.w, dp.h); ctx.setLineDash([]);
      } else {
        const sx = dp.x - camera.x, sy = dp.y - camera.y;
        ctx.fillStyle = '#4a6a8a'; ctx.fillRect(sx, sy, dp.w, dp.h);
        ctx.strokeStyle = '#6a9aba'; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, dp.w, dp.h);
      }
    }
    // Conveyors
    for (const cv of this.conveyors) {
      const sx = cv.x - camera.x, sy = cv.y - camera.y;
      ctx.fillStyle = '#3a3a50'; ctx.fillRect(sx, sy, cv.w, cv.h);
      ctx.strokeStyle = '#5a5a7a'; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, cv.w, cv.h);
      // Arrow indicators
      ctx.fillStyle = cv.speed > 0 ? 'rgba(0, 200, 100, 0.6)' : 'rgba(200, 100, 0, 0.6)';
      const step = 24, off = (cv.animOffset % step + step) % step;
      for (let i = -step + off; i < cv.w; i += step) {
        const ax = sx + i, ay = sy + cv.h/2;
        const dir = cv.speed > 0 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(ax, ay-3); ctx.lineTo(ax + dir*6, ay); ctx.lineTo(ax, ay+3); ctx.fill();
      }
    }
    // Keys
    for (const k of this.keys) {
      if (k.collected) continue;
      const sx = k.x - camera.x, sy = k.y - camera.y;
      const pulse = Math.sin(k.pulseTime) * 0.2 + 1;
      ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(sx, sy, 6 * pulse, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, sy+4); ctx.lineTo(sx, sy+10); ctx.stroke();
    }
    // Doors
    for (const d of this.doors) {
      if (d.open) continue;
      const sx = d.x - camera.x, sy = d.y - camera.y;
      // Use rgba for door fill with alpha
      ctx.globalAlpha = 0.53;
      ctx.fillStyle = d.color; ctx.fillRect(sx, sy, d.w, d.h);
      ctx.globalAlpha = 1.0;
      ctx.strokeStyle = d.color; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, d.w, d.h);
      ctx.fillStyle = '#fff'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
      ctx.fillText('\u{1F512}', sx + d.w/2, sy + d.h/2 + 4); ctx.textAlign = 'left';
    }

    // Mines
    for (const mine of this.mines) {
      const sx = mine.x - camera.x, sy = mine.y - camera.y;
      const pulse = Math.sin(mine.pulseTime) * 0.2 + 1;
      ctx.fillStyle = 'rgba(255, 200, 0, 0.3)'; ctx.beginPath(); ctx.arc(sx, sy, mine.radius*2*pulse, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(sx, sy, mine.radius, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ff4400'; ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI*2); ctx.fill();
    }
    // Lasers
    for (const laser of this.lasers) {
      const sx1 = laser.x1-camera.x, sy1 = laser.y1-camera.y, sx2 = laser.x2-camera.x, sy2 = laser.y2-camera.y;
      if (laser.active) {
        ctx.strokeStyle = 'rgba(255,0,0,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx1,sy1); ctx.lineTo(sx2,sy2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,0,0,0.3)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(sx1,sy1); ctx.lineTo(sx2,sy2); ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255,0,0,0.15)'; ctx.lineWidth = 2; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(sx1,sy1); ctx.lineTo(sx2,sy2); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // Moving platforms
    for (const mp of this.movingPlatforms) {
      const sx = mp.x-camera.x, sy = mp.y-camera.y;
      ctx.fillStyle = '#5588aa'; ctx.fillRect(sx, sy, mp.w, mp.h);
      ctx.strokeStyle = '#77bbdd'; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, mp.w, mp.h);
    }
    // Crumbling platforms
    for (const cp of this.crumblingPlatforms) {
      if (cp.fallen) continue;
      const sx = cp.x-camera.x + (cp.triggered ? cp.shakeAmount : 0), sy = cp.y-camera.y;
      const alpha = cp.triggered ? (1-cp.timer/cp.crumbleTime) : 1;
      ctx.fillStyle = `rgba(140,100,60,${alpha})`; ctx.fillRect(sx, sy, cp.w, cp.h);
      ctx.strokeStyle = `rgba(80,50,30,${alpha})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx+cp.w*0.3,sy); ctx.lineTo(sx+cp.w*0.5,sy+cp.h);
      ctx.moveTo(sx+cp.w*0.7,sy); ctx.lineTo(sx+cp.w*0.6,sy+cp.h); ctx.stroke();
    }
    // Spikes
    for (const spike of this.spikeTiles) {
      const sx = spike.x-camera.x, sy = spike.y-camera.y;
      ctx.fillStyle = '#ff6600';
      const count = 4, w = spike.w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath(); ctx.moveTo(sx+i*w, sy+spike.h); ctx.lineTo(sx+i*w+w/2, sy+4); ctx.lineTo(sx+(i+1)*w, sy+spike.h); ctx.fill();
      }
    }
    // Lava
    if (this.lava && this.lava.active) {
      const ly = this.lava.y - camera.y;
      const canvasWidth = ctx.canvas.width;
      const canvasHeight = ctx.canvas.height;
      const gradient = ctx.createLinearGradient(0, ly, 0, ly + 100);
      gradient.addColorStop(0, 'rgba(255, 60, 0, 0.9)');
      gradient.addColorStop(0.3, 'rgba(255, 120, 0, 0.7)');
      gradient.addColorStop(1, 'rgba(200, 0, 0, 0.5)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, ly, canvasWidth, canvasHeight - ly);
      // Glow line at top
      ctx.strokeStyle = 'rgba(255, 200, 50, 0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(canvasWidth, ly); ctx.stroke();
      // Bubbles
      for (let i = 0; i < 5; i++) {
        const bx = (Math.sin(this.gameTime * 2 + i * 1.5) * 0.5 + 0.5) * canvasWidth;
        const by = ly + 10 + Math.sin(this.gameTime * 3 + i) * 5;
        ctx.fillStyle = 'rgba(255, 200, 0, 0.5)';
        ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI*2); ctx.fill();
      }
    }
  }
};
