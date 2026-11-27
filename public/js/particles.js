// Particle effects system

const Particles = {
  particles: [],

  spawn(x, y, type) {
    switch (type) {
      case 'jump':
        this._spawnDust(x, y);
        break;
      case 'wallslide':
        this._spawnSparks(x, y);
        break;
      case 'collect':
        this._spawnSparkle(x, y);
        break;
      case 'death':
        this._spawnDeath(x, y);
        break;
      case 'land':
        this._spawnLandDust(x, y);
        break;
      case 'trail':
        this._spawnTrail(x, y);
        break;
    }
  },

  _spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x, y,
        vx: Utils.randomRange(-40, 40),
        vy: Utils.randomRange(-60, -20),
        life: 0.4,
        maxLife: 0.4,
        size: Utils.randomRange(2, 4),
        color: 'rgba(200, 200, 200,',
        type: 'circle'
      });
    }
  },

  _spawnLandDust(x, y) {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x, y,
        vx: Utils.randomRange(-80, 80),
        vy: Utils.randomRange(-30, -10),
        life: 0.3,
        maxLife: 0.3,
        size: Utils.randomRange(2, 5),
        color: 'rgba(180, 180, 180,',
        type: 'circle'
      });
    }
  },

  _spawnTrail(x, y) {
    this.particles.push({
      x, y,
      vx: 0,
      vy: 0,
      life: 0.22,
      maxLife: 0.22,
      size: 5,
      alpha: 0.35,
      color: 'rgba(0, 229, 255,',
      type: 'circle'
    });
  },
  _spawnSparks(x, y) {
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x, y,
        vx: Utils.randomRange(-30, 30),
        vy: Utils.randomRange(-50, -20),
        life: 0.25,
        maxLife: 0.25,
        size: Utils.randomRange(1, 3),
        color: 'rgba(0, 229, 255,',
        type: 'circle'
      });
    }
  },

  _spawnSparkle(x, y) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 / 12) * i;
      const speed = Utils.randomRange(80, 160);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5,
        maxLife: 0.5,
        size: Utils.randomRange(2, 5),
        color: 'rgba(255, 60, 60,',
        type: 'circle'
      });
    }
  },

  _spawnDeath(x, y) {
    // Limb fragments
    for (let i = 0; i < 8; i++) {
      const angle = Utils.randomRange(0, Math.PI * 2);
      const speed = Utils.randomRange(100, 250);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 100,
        life: 1.0,
        maxLife: 1.0,
        size: Utils.randomRange(3, 8),
        color: 'rgba(200, 240, 255,',
        type: 'line',
        rotation: Utils.randomRange(0, Math.PI * 2),
        rotSpeed: Utils.randomRange(-10, 10),
        gravity: 400
      });
    }
    // Blood/spark particles
    for (let i = 0; i < 15; i++) {
      const angle = Utils.randomRange(0, Math.PI * 2);
      const speed = Utils.randomRange(50, 200);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        life: 0.6,
        maxLife: 0.6,
        size: Utils.randomRange(1, 4),
        color: 'rgba(0, 229, 255,',
        type: 'circle',
        gravity: 300
      });
    }
  },

  update(dt) {
    // Use write-pointer approach to avoid O(n²) splice-in-loop
    let writeIdx = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) continue;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      if (p.rotation !== undefined) {
        p.rotation += p.rotSpeed * dt;
      }
      this.particles[writeIdx] = p;
      writeIdx++;
    }
    this.particles.length = writeIdx;
  },

  render(ctx, camera) {
    for (const p of this.particles) {
      const alpha = (p.life / p.maxLife) * (p.alpha !== undefined ? p.alpha : 1);
      const screenX = p.x - camera.x;
      const screenY = p.y - camera.y;

      ctx.save();
      if (p.type === 'circle') {
        ctx.fillStyle = p.color + alpha + ')';
        ctx.beginPath();
        ctx.arc(screenX, screenY, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'line') {
        ctx.strokeStyle = p.color + alpha + ')';
        ctx.lineWidth = 2;
        ctx.translate(screenX, screenY);
        ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.lineTo(p.size, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  clear() {
    this.particles = [];
  }
};
