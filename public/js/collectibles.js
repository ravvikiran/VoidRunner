// Red dot collectibles logic

const Collectibles = {
  items: [],
  collected: 0,
  total: 0,

  init(levelData) {
    this.items = [];
    this.collected = 0;
    if (levelData.collectibles) {
      this.total = levelData.collectibles.length;
      for (const c of levelData.collectibles) {
        this.items.push({
          x: c.x * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
          y: c.y * Utils.TILE_SIZE + Utils.TILE_SIZE / 2,
          collected: false,
          pulseTime: Math.random() * Math.PI * 2,
          radius: 6
        });
      }
    } else {
      this.total = 0;
    }
  },

  update(dt, playerRect) {
    let anyCollected = false;
    for (const item of this.items) {
      if (item.collected) continue;
      item.pulseTime += dt * 4;

      // Check collision with player
      const dist = Utils.distance(
        playerRect.x + playerRect.w / 2,
        playerRect.y + playerRect.h / 2,
        item.x, item.y
      );
      if (dist < item.radius + 12) {
        item.collected = true;
        this.collected++;
        Particles.spawn(item.x, item.y, 'collect');
        Sound.play('collect');
        anyCollected = true;
      }
    }
    return anyCollected;
  },

  render(ctx, camera) {
    for (const item of this.items) {
      if (item.collected) continue;

      const screenX = item.x - camera.x;
      const screenY = item.y - camera.y;
      const pulse = Math.sin(item.pulseTime) * 0.3 + 1;
      const glowRadius = item.radius * pulse;

      // Glow effect
      const gradient = ctx.createRadialGradient(
        screenX, screenY, 0,
        screenX, screenY, glowRadius * 3
      );
      gradient.addColorStop(0, 'rgba(255, 50, 50, 0.6)');
      gradient.addColorStop(1, 'rgba(255, 50, 50, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(screenX, screenY, glowRadius * 3, 0, Math.PI * 2);
      ctx.fill();

      // Core dot
      ctx.fillStyle = '#ff3333';
      ctx.beginPath();
      ctx.arc(screenX, screenY, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Highlight
      ctx.fillStyle = 'rgba(255, 150, 150, 0.8)';
      ctx.beginPath();
      ctx.arc(screenX - 2, screenY - 2, glowRadius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
