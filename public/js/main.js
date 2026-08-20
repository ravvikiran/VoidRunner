// Main game loop and initialization

const Game = {
  canvas: null,
  ctx: null,
  state: 'login', // login, menu, playing, paused, dead, complete, leaderboard
  currentLevel: 1,
  levelData: null,
  levelTime: 0,
  deaths: 0,
  lastTime: 0,
  deathTimer: 0,
  _saveTimeout: null,

  init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this._resize();
    window.addEventListener('resize', () => this._resize());

    // Click to init audio context (browser requirement)
    document.addEventListener('click', () => Sound.resume(), { once: true });
    document.addEventListener('keydown', () => Sound.resume(), { once: true });

    Sound.init();
    Input.init();
    Levels.init();
    UI.init();

    // Check existing session
    if (Auth.init()) {
      this.state = 'menu';
      UI.showMainMenu();
    } else {
      UI.showLogin();
    }

    // Start game loop
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  },

  _resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    Camera.init(this.canvas.width, this.canvas.height);
  },

  _loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // Cap dt
    this.lastTime = timestamp;

    Input.update();
    this._update(dt);
    this._render();

    requestAnimationFrame((t) => this._loop(t));
  },

  _update(dt) {
    Utils.shake.update(dt);

    if (this.state === 'playing') {
      this.levelTime += dt;

      Player.update(dt, this.levelData.tiles, this.levelData.width, this.levelData.height);
      Hazards.update(dt);
      Particles.update(dt);

      // Check collectible pickup
      const collected = Collectibles.update(dt, Player.getRect());
      if (collected) {
        Auth.recordCollectibles(this.currentLevel, Collectibles.collected, Collectibles.total);
        // Debounce save to avoid rapid API calls during gameplay
        if (!this._saveTimeout) {
          this._saveTimeout = setTimeout(() => {
            Auth.saveProgress();
            this._saveTimeout = null;
          }, 2000);
        }
      }

      // Check hazard collisions
      if (Player.alive && Hazards.checkCollision(Player.getRect())) {
        Player.die();
        this.deaths++;
        Auth.recordDeath();
        this.state = 'dead';
        this.deathTimer = 0;
      }

      // Check exit
      if (Player.alive && this._checkExit()) {
        this.state = 'complete';
        Sound.play('complete');
        UI.showLevelComplete(this.currentLevel, this.levelTime, Collectibles.collected, Collectibles.total);
      }

      // Camera follow
      Camera.follow(Player.x + Player.w / 2, Player.y + Player.h / 2, dt);

      // Pause
      if (Input.wasPressed('pause')) {
        this.state = 'paused';
        UI.showPause();
      }

      // Quick restart
      if (Input.wasPressed('restart')) {
        this.restartLevel();
      }
    } else if (this.state === 'dead') {
      Particles.update(dt);
      this.deathTimer += dt;
      if (this.deathTimer > 0.5) {
        // Show death screen once
        if (UI.currentScreen !== 'death') {
          UI.showDeath();
        }
        // Check for restart input
        if (Input.wasPressed('restart') || Input.wasPressed('jump')) {
          this.restartLevel();
          return;
        }
      }
    } else if (this.state === 'paused') {
      if (Input.wasPressed('pause')) {
        this.resume();
      }
    } else if (this.state === 'complete') {
      // Allow ESC to go back to menu from complete screen
      if (Input.wasPressed('pause')) {
        this.quitToMenu();
      }
    }
  },

  _render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear
    ctx.fillStyle = '#0a0a1e';
    ctx.fillRect(0, 0, w, h);

    if (this.state === 'playing' || this.state === 'dead' || this.state === 'paused' || this.state === 'complete') {
      ctx.save();
      ctx.translate(Utils.shake.x, Utils.shake.y);

      this._renderLevel(ctx);
      Hazards.render(ctx, Camera);
      Collectibles.render(ctx, Camera);
      if (Player.alive) Player.render(ctx, Camera);
      Particles.render(ctx, Camera);

      // Render exit
      this._renderExit(ctx);

      ctx.restore();

      // HUD
      if (this.state === 'playing') {
        UI.renderHUD(ctx, this.currentLevel, Collectibles.collected, Collectibles.total, this.deaths, this.levelTime);
        UI.renderHints(ctx, Camera, this.levelData.hints);
      }
    }
  },

  _renderLevel(ctx) {
    const tiles = this.levelData.tiles;
    const ts = Utils.TILE_SIZE;

    // Only render visible tiles
    const startCol = Math.max(0, Math.floor(Camera.x / ts));
    const endCol = Math.min(this.levelData.width - 1, Math.ceil((Camera.x + Camera.width) / ts));
    const startRow = Math.max(0, Math.floor(Camera.y / ts));
    const endRow = Math.min(this.levelData.height - 1, Math.ceil((Camera.y + Camera.height) / ts));

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tile = tiles[row][col];
        if (tile === 1) {
          const sx = col * ts - Camera.x;
          const sy = row * ts - Camera.y;

          // Platform fill
          ctx.fillStyle = '#2a2a3e';
          ctx.fillRect(sx, sy, ts, ts);

          // Edge highlights
          ctx.strokeStyle = '#3a3a5e';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, ts - 1, ts - 1);
        }
        // Spike tiles get a subtle background (spikes rendered by Hazards)
      }
    }
  },

  _renderExit(ctx) {
    if (!this.levelData) return;
    const exit = this.levelData.exit;
    const sx = exit.x * Utils.TILE_SIZE - Camera.x;
    const sy = exit.y * Utils.TILE_SIZE - Camera.y;
    const pulse = Math.sin(performance.now() / 300) * 0.3 + 0.7;

    ctx.fillStyle = `rgba(0, 255, 136, ${pulse * 0.3})`;
    ctx.fillRect(sx - 4, sy - 4, Utils.TILE_SIZE + 8, Utils.TILE_SIZE + 8);
    ctx.strokeStyle = `rgba(0, 255, 136, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, Utils.TILE_SIZE, Utils.TILE_SIZE);
    ctx.fillStyle = `rgba(0, 255, 136, ${pulse * 0.8})`;
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', sx + Utils.TILE_SIZE / 2, sy + Utils.TILE_SIZE / 2 + 4);
    ctx.textAlign = 'left';
  },

  _checkExit() {
    const exit = this.levelData.exit;
    const exitRect = {
      x: exit.x * Utils.TILE_SIZE,
      y: exit.y * Utils.TILE_SIZE,
      w: Utils.TILE_SIZE,
      h: Utils.TILE_SIZE
    };
    return Utils.aabb(Player.getRect(), exitRect);
  },

  // Public methods called by UI
  onLoginComplete() {
    this.state = 'menu';
    UI.showMainMenu();
  },

  startLevel(levelNum) {
    this.currentLevel = levelNum;
    this.levelData = Levels.getLevel(levelNum);
    if (!this.levelData) return;

    this.state = 'playing';
    this.levelTime = 0;
    this.deaths = 0;

    // Clear any pending save timeout from previous level
    if (this._saveTimeout) {
      clearTimeout(this._saveTimeout);
      this._saveTimeout = null;
    }

    Player.init(this.levelData.start.x, this.levelData.start.y);
    Collectibles.init(this.levelData);
    Hazards.init(this.levelData);
    Particles.clear();
    Camera.setLevelBounds(this.levelData.width, this.levelData.height);
    Camera.reset(Player.x + Player.w / 2, Player.y + Player.h / 2);
    UI.clear();
  },

  restartLevel() {
    this.startLevel(this.currentLevel);
  },

  resume() {
    this.state = 'playing';
    UI.clear();
  },

  quitToMenu() {
    this.state = 'menu';
    Particles.clear();
    UI.showMainMenu();
  }
};

// Start the game
window.addEventListener('DOMContentLoaded', () => Game.init());
