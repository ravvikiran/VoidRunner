// Hazards: mines, lasers, moving platforms, crumbling platforms, spikes

const Hazards = {
  mines: [],
  lasers: [],
  movingPlatforms: [],
  crumblingPlatforms: [],
  spikeTiles: [],
  gameTime: 0,

  init(levelData) {
    this.mines = [];
    this.lasers = [];
    this.movingPlatforms = [];
    this.crumblingPlatforms = [];
    this.spikeTiles = [];
    this.gameTime = 0;

    // Parse hazards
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

    // Moving platforms
    if (levelData.movingPlatforms) {
      for (const mp of levelData.movingPlatforms) {
        this.movingPlatforms.push({
          x: mp.x * Utils.TILE_SIZE,
          y: mp.y * Utils.TILE_SIZE,
          w: mp.w * Utils.TILE_SIZE,
          h: mp.h * Utils.TILE_SIZE,
          startX: mp.x * Utils.TILE_SIZE,
          startY: mp.y * Utils.TILE_SIZE,
          axis: mp.axis,
          speed: mp.speed,
          range: mp.range * Utils.TILE_SIZE,
          direction: 1,
          prevX: mp.x * Utils.TILE_SIZE,
          prevY: mp.y * Utils.TILE_SIZE
        });
      }
    }

    // Crumbling platforms
    if (levelData.crumblingPlatforms) {
      for (const cp of levelData.crumblingPlatforms) {
        this.crumblingPlatforms.push({
          x: cp.x * Utils.TILE_SIZE,
          y: cp.y * Utils.TILE_SIZE,
          w: cp.w * Utils.TILE_SIZE,
          h: Utils.TILE_SIZE,
          triggered: false,
          timer: 0,
          crumbleTime: 0.6,
          fallen: false,
          shakeAmount: 0
        });
      }
    }

    // Find spike tiles (type 2) from level tiles
    if (levelData.tiles) {
      for (let y = 0; y < levelData.tiles.length; y++) {
        for (let x = 0; x < levelData.tiles[y].length; x++) {
          if (levelData.tiles[y][x] === 2) {
            this.spikeTiles.push({
              x: x * Utils.TILE_SIZE,
              y: y * Utils.TILE_SIZE,
              w: Utils.TILE_SIZE,
              h: Utils.TILE_SIZE
            });
          }
        }
      }
    }
  },

  update(dt) {
    this.gameTime += dt;

    // Update mines pulse
    for (const mine of this.mines) {
      mine.pulseTime += dt * 3;
    }

    // Update lasers
    for (const laser of this.lasers) {
      const cycle = laser.onTime + laser.offTime;
      const t = ((this.gameTime + laser.offset) % cycle);
      laser.active = t < laser.onTime;
    }

    // Update moving platforms
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.x;
      mp.prevY = mp.y;

      if (mp.axis === 'x') {
        mp.x += mp.speed * mp.direction * dt;
        if (mp.x > mp.startX + mp.range || mp.x < mp.startX) {
          mp.direction *= -1;
          mp.x = Utils.clamp(mp.x, mp.startX, mp.startX + mp.range);
        }
      } else {
        mp.y += mp.speed * mp.direction * dt;
        if (mp.y > mp.startY + mp.range) {
          mp.direction = -1;
          mp.y = mp.startY + mp.range;
        } else if (mp.y < mp.startY) {
          mp.direction = 1;
          mp.y = mp.startY;
        }
      }
    }

    // Update crumbling platforms
    for (const cp of this.crumblingPlatforms) {
      if (cp.triggered && !cp.fallen) {
        cp.timer += dt;
        cp.shakeAmount = Math.sin(cp.timer * 40) * 2;
        if (cp.timer >= cp.crumbleTime) {
          cp.fallen = true;
        }
      }
    }
  },

  checkCollision(playerRect) {
    // Check mines
    for (const mine of this.mines) {
      const dist = Utils.distance(
        playerRect.x + playerRect.w / 2,
        playerRect.y + playerRect.h / 2,
        mine.x, mine.y
      );
      if (dist < mine.radius + 10) return true;
    }

    // Check active lasers
    for (const laser of this.lasers) {
      if (!laser.active) continue;
      // Line vs AABB collision (simplified for vertical/horizontal lasers)
      const laserRect = {
        x: Math.min(laser.x1, laser.x2) - 3,
        y: Math.min(laser.y1, laser.y2),
        w: Math.abs(laser.x2 - laser.x1) + 6,
        h: Math.abs(laser.y2 - laser.y1)
      };
      if (Utils.aabb(playerRect, laserRect)) return true;
    }

    // Check spikes
    for (const spike of this.spikeTiles) {
      const spikeHitbox = {
        x: spike.x + 4,
        y: spike.y + 4,
        w: spike.w - 8,
        h: spike.h - 8
      };
      if (Utils.aabb(playerRect, spikeHitbox)) return true;
    }

    return false;
  },

  // Check if player is on a moving platform
  getMovingPlatformUnder(playerRect) {
    for (const mp of this.movingPlatforms) {
      const platRect = { x: mp.x, y: mp.y, w: mp.w, h: mp.h };
      // Check if player is standing on top
      if (playerRect.x + playerRect.w > mp.x &&
          playerRect.x < mp.x + mp.w &&
          playerRect.y + playerRect.h >= mp.y - 2 &&
          playerRect.y + playerRect.h <= mp.y + 8) {
        return mp;
      }
    }
    return null;
  },

  // Trigger crumbling platform
  triggerCrumble(playerRect) {
    for (const cp of this.crumblingPlatforms) {
      if (cp.fallen || cp.triggered) continue;
      if (playerRect.x + playerRect.w > cp.x &&
          playerRect.x < cp.x + cp.w &&
          playerRect.y + playerRect.h >= cp.y - 2 &&
          playerRect.y + playerRect.h <= cp.y + 8) {
        cp.triggered = true;
      }
    }
  },

  render(ctx, camera) {
    // Render mines
    for (const mine of this.mines) {
      const sx = mine.x - camera.x;
      const sy = mine.y - camera.y;
      const pulse = Math.sin(mine.pulseTime) * 0.2 + 1;

      // Glow
      ctx.fillStyle = 'rgba(255, 200, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(sx, sy, mine.radius * 2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.arc(sx, sy, mine.radius, 0, Math.PI * 2);
      ctx.fill();

      // Center dot
      ctx.fillStyle = '#ff4400';
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render lasers
    for (const laser of this.lasers) {
      const sx1 = laser.x1 - camera.x;
      const sy1 = laser.y1 - camera.y;
      const sx2 = laser.x2 - camera.x;
      const sy2 = laser.y2 - camera.y;

      if (laser.active) {
        // Active laser beam
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();

        // Glow
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();
      } else {
        // Inactive - dim line
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.15)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Render moving platforms
    for (const mp of this.movingPlatforms) {
      const sx = mp.x - camera.x;
      const sy = mp.y - camera.y;
      ctx.fillStyle = '#5588aa';
      ctx.fillRect(sx, sy, mp.w, mp.h);
      ctx.strokeStyle = '#77bbdd';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx, sy, mp.w, mp.h);
    }

    // Render crumbling platforms
    for (const cp of this.crumblingPlatforms) {
      if (cp.fallen) continue;
      const sx = cp.x - camera.x + (cp.triggered ? cp.shakeAmount : 0);
      const sy = cp.y - camera.y;
      const alpha = cp.triggered ? (1 - cp.timer / cp.crumbleTime) : 1;
      ctx.fillStyle = `rgba(140, 100, 60, ${alpha})`;
      ctx.fillRect(sx, sy, cp.w, cp.h);
      // Crack lines
      ctx.strokeStyle = `rgba(80, 50, 30, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + cp.w * 0.3, sy);
      ctx.lineTo(sx + cp.w * 0.5, sy + cp.h);
      ctx.moveTo(sx + cp.w * 0.7, sy);
      ctx.lineTo(sx + cp.w * 0.6, sy + cp.h);
      ctx.stroke();
    }

    // Render spikes
    for (const spike of this.spikeTiles) {
      const sx = spike.x - camera.x;
      const sy = spike.y - camera.y;
      ctx.fillStyle = '#ff6600';
      // Draw triangle spikes
      const count = 4;
      const w = spike.w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * w, sy + spike.h);
        ctx.lineTo(sx + i * w + w / 2, sy + 4);
        ctx.lineTo(sx + (i + 1) * w, sy + spike.h);
        ctx.fill();
      }
    }
  }
};
