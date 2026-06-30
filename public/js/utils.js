// Utility functions for Void Runner

const Utils = {
  TILE_SIZE: 32,

  // AABB collision detection
  aabb(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  },

  // Point inside rectangle
  pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  },

  // Distance between two points
  distance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  },

  // Linear interpolation
  lerp(a, b, t) {
    return a + (b - a) * t;
  },

  // Clamp value between min and max
  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  },

  // Random float between min and max
  randomRange(min, max) {
    return Math.random() * (max - min) + min;
  },

  // Random integer between min and max (inclusive)
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  // Convert tile coords to pixel position
  tileToPixel(tileX, tileY) {
    return { x: tileX * this.TILE_SIZE, y: tileY * this.TILE_SIZE };
  },

  // Convert pixel position to tile coords
  pixelToTile(px, py) {
    return { x: Math.floor(px / this.TILE_SIZE), y: Math.floor(py / this.TILE_SIZE) };
  },

  // Format time in seconds to display string
  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1);
    if (mins > 0) {
      return `${mins}:${secs.padStart(4, '0')}`;
    }
    return `${secs}s`;
  },

  // Ease in-out quad
  easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  },

  // Screen shake helper
  shake: {
    x: 0,
    y: 0,
    intensity: 0,
    duration: 0,
    timer: 0,

    trigger(intensity, duration) {
      this.intensity = intensity;
      this.duration = duration;
      this.timer = duration;
    },

    update(dt) {
      if (this.timer > 0) {
        this.timer -= dt;
        const progress = this.timer / this.duration;
        const currentIntensity = this.intensity * progress;
        this.x = (Math.random() - 0.5) * 2 * currentIntensity;
        this.y = (Math.random() - 0.5) * 2 * currentIntensity;
      } else {
        this.x = 0;
        this.y = 0;
      }
    }
  }
};
