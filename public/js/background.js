// Parallax background and visual effects system

const Background = {
  stars: [],
  nebulae: [],
  gridLines: [],
  _initialized: false,
  _time: 0,

  init(canvasWidth, canvasHeight) {
    this._initialized = true;
    this.stars = [];
    this.nebulae = [];

    // Generate stars
    const starCount = Math.min(150, Math.floor((canvasWidth * canvasHeight) / 8000));
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random() * 0.6 + 0.2,
        twinkleSpeed: Math.random() * 2 + 1,
        twinkleOffset: Math.random() * Math.PI * 2,
        layer: Math.floor(Math.random() * 3), // 0=far, 1=mid, 2=near
      });
    }

    // Generate nebula blobs (soft color washes)
    for (let i = 0; i < 4; i++) {
      this.nebulae.push({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        radius: Math.random() * 200 + 100,
        color: this._randomNebColor(),
        driftX: (Math.random() - 0.5) * 0.3,
        driftY: (Math.random() - 0.5) * 0.2,
      });
    }
  },

  _randomNebColor() {
    const colors = [
      [0, 229, 255],  // cyan
      [100, 0, 255],  // purple
      [0, 255, 136],  // green
      [255, 0, 100],  // magenta
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  },

  update(dt, cameraX, cameraY) {
    this._time += dt;
  },

  render(ctx, w, h, cameraX, cameraY) {
    if (!this._initialized) this.init(w, h);

    // Subtle gradient base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#080818');
    grad.addColorStop(0.5, '#0a0a1e');
    grad.addColorStop(1, '#0c0c24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Nebulae (very subtle background color washes)
    for (const neb of this.nebulae) {
      const px = ((neb.x - cameraX * 0.02 + neb.driftX * this._time * 10) % (w + 400)) - 200;
      const py = ((neb.y - cameraY * 0.02 + neb.driftY * this._time * 10) % (h + 400)) - 200;

      const gradient = ctx.createRadialGradient(px, py, 0, px, py, neb.radius);
      gradient.addColorStop(0, `rgba(${neb.color[0]}, ${neb.color[1]}, ${neb.color[2]}, 0.03)`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(px - neb.radius, py - neb.radius, neb.radius * 2, neb.radius * 2);
    }

    // Stars with parallax layers
    const parallaxFactors = [0.02, 0.05, 0.1]; // far, mid, near

    for (const star of this.stars) {
      const pf = parallaxFactors[star.layer];
      const sx = (star.x - cameraX * pf + w * 2) % w;
      const sy = (star.y - cameraY * pf + h * 2) % h;

      const twinkle = Math.sin(this._time * star.twinkleSpeed + star.twinkleOffset) * 0.3 + 0.7;
      const alpha = star.brightness * twinkle;

      ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle grid overlay (very faint, moves with parallax)
    this._renderGrid(ctx, w, h, cameraX, cameraY);
  },

  _renderGrid(ctx, w, h, cameraX, cameraY) {
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.015)';
    ctx.lineWidth = 1;

    const gridSize = 80;
    const offsetX = -(cameraX * 0.15) % gridSize;
    const offsetY = -(cameraY * 0.15) % gridSize;

    ctx.beginPath();
    for (let x = offsetX; x < w; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = offsetY; y < h; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  },

  // Menu background animation (no camera)
  renderMenu(ctx, w, h) {
    this.render(ctx, w, h, this._time * 20, this._time * 10);

    // Floating geometric shapes
    ctx.save();
    ctx.globalAlpha = 0.03;
    const t = this._time;
    for (let i = 0; i < 5; i++) {
      const x = w * 0.5 + Math.cos(t * 0.3 + i * 1.2) * w * 0.3;
      const y = h * 0.5 + Math.sin(t * 0.4 + i * 0.8) * h * 0.3;
      const size = 50 + i * 20;

      ctx.strokeStyle = i % 2 === 0 ? '#00e5ff' : '#00ff88';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
};
