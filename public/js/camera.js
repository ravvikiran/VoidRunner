// Camera/viewport following the player

const Camera = {
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  targetX: 0,
  targetY: 0,
  smoothing: 5,
  levelWidth: 0,
  levelHeight: 0,

  init(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
  },

  setLevelBounds(levelWidth, levelHeight) {
    this.levelWidth = levelWidth * Utils.TILE_SIZE;
    this.levelHeight = levelHeight * Utils.TILE_SIZE;
  },

  follow(playerX, playerY, dt) {
    this.targetX = playerX - this.width / 2;
    this.targetY = playerY - this.height / 2;

    // Smooth follow
    this.x += (this.targetX - this.x) * this.smoothing * dt;
    this.y += (this.targetY - this.y) * this.smoothing * dt;

    // Clamp to level bounds
    this.x = Utils.clamp(this.x, 0, Math.max(0, this.levelWidth - this.width));
    this.y = Utils.clamp(this.y, 0, Math.max(0, this.levelHeight - this.height));
  },

  reset(playerX, playerY) {
    this.x = playerX - this.width / 2;
    this.y = playerY - this.height / 2;
    this.x = Utils.clamp(this.x, 0, Math.max(0, this.levelWidth - this.width));
    this.y = Utils.clamp(this.y, 0, Math.max(0, this.levelHeight - this.height));
  }
};
