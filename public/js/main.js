// Main game loop and initialization — Premium Edition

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
  _fps: 0,
  _fpsFrames: 0,
  _fpsTime: 0,
  _playTimeAccum: 0,
  hitStop: 0, // seconds of freeze-frame (impact feel)
  _sessionStart: 0,

  init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    // Initialize all systems
    Settings.init();
    this._resize();
    window.addEventListener('resize', () => this._resize());

    // Click/keydown to init audio context (browser requirement)
    const resumeAudio = () => {
      Sound.resume();
      Music.resume();
    };
    document.addEventListener('click', resumeAudio, { once: true });
    document.addEventListener('keydown', resumeAudio, { once: true });
    document.addEventListener('touchstart', resumeAudio, { once: true });

    Sound.init();
    Music.init();
    Input.init();
    Levels.init();
    Achievements.init();
    Background.init(this.canvas.width, this.canvas.height);
    UI.init();

    // Apply saved settings
    if (Sound.masterGain) {
      Sound.masterGain.gain.value = Settings.get('sfxVolume') * Settings.get('masterVolume');
    }

    // Check existing session
    if (Auth.init()) {
      this.state = 'menu';
      UI.showMainMenu();
      Music.start('ambient');
    } else {
      UI.showLogin();
    }

    // Hide loading screen
    UI.hideLoading();

    // Start game loop
    this.lastTime = performance.now();
    this._sessionStart = Date.now();
    requestAnimationFrame((t) => this._loop(t));
  },

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    this.ctx.scale(dpr, dpr);
    Camera.init(window.innerWidth, window.innerHeight);
    Background.init(window.innerWidth, window.innerHeight);
  },

  _loop(timestamp) {
    let dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;
    // Hit-stop: freeze gameplay for a few frames on impact
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      dt = 0;
    }

    // FPS counter
    this._fpsFrames++;
    this._fpsTime += dt;
    if (this._fpsTime >= 1) {
      this._fps = this._fpsFrames;
      this._fpsFrames = 0;
      this._fpsTime = 0;
    }

    Input.update();
    this._update(dt);
    this._render();

    requestAnimationFrame((t) => this._loop(t));
  },

  _update(dt) {
    if (Settings.get('screenShake')) {
      Utils.shake.update(dt);
    } else {
      Utils.shake.x = 0;
      Utils.shake.y = 0;
    }

    Background.update(dt, Camera.x, Camera.y);

    if (this.state === 'playing') {
      this.levelTime += dt;
      this._playTimeAccum += dt;

      // Save playtime every 30 seconds
      if (this._playTimeAccum >= 30) {
        Auth.getProgress().totalPlayTime += this._playTimeAccum;
        this._playTimeAccum = 0;
      }

      Player.update(dt, this.levelData.tiles, this.levelData.width, this.levelData.height);
      Hazards.update(dt);
      if (Settings.get('particles')) Particles.update(dt);

      // Check collectible pickup
      const collected = Collectibles.update(dt, Player.getRect());
      if (collected) {
        Auth.recordCollectibles(this.currentLevel, Collectibles.collected, Collectibles.total);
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
        if (Settings.get('screenShake')) {
          Utils.shake.trigger(8, 0.3);
          if (!Utils.prefersReducedMotion()) this.hitStop = 0.07;
        }
      }

      // Check exit
      if (Player.alive && this._checkExit()) {
        this.state = 'complete';
        Sound.play('complete');
        Music.changeMood('triumph');
        UI.showLevelComplete(this.currentLevel, this.levelTime, Collectibles.collected, Collectibles.total, this.deaths);
        Input.hideTouchControls();
      }

      // Camera follow
      Camera.follow(Player.x + Player.w / 2, Player.y + Player.h / 2, dt);

      // Pause
      if (Input.wasPressed('pause')) {
        this.state = 'paused';
        UI.showPause();
        Input.hideTouchControls();
      }

      // Quick restart
      if (Input.wasPressed('restart')) {
        this.restartLevel();
      }
    } else if (this.state === 'dead') {
      if (Settings.get('particles')) Particles.update(dt);
      this.deathTimer += dt;
      if (this.deathTimer > 0.4) {
        if (UI.currentScreen !== 'death') {
          UI.showDeath();
        }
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
      if (Input.wasPressed('pause')) {
        this.quitToMenu();
      }
    }
  },

  _render() {
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Clear with background
    ctx.clearRect(0, 0, w, h);

    if (this.state === 'playing' || this.state === 'dead' || this.state === 'paused' || this.state === 'complete') {
      // Game background
      Background.render(ctx, w, h, Camera.x, Camera.y);

      ctx.save();
      if (Settings.get('screenShake')) {
        ctx.translate(Utils.shake.x, Utils.shake.y);
      }

      this._renderLevel(ctx);
      Hazards.render(ctx, Camera);
      Collectibles.render(ctx, Camera);
      if (Player.alive) Player.render(ctx, Camera);
      if (Settings.get('particles')) Particles.render(ctx, Camera);
      this._renderExit(ctx);

      ctx.restore();

      // HUD
      if (this.state === 'playing') {
        UI.renderHUD(ctx, this.currentLevel, Collectibles.collected, Collectibles.total, this.deaths, this.levelTime);
        UI.renderHints(ctx, Camera, this.levelData.hints);
      }
    } else {
      // Menu/login states — render animated background
      Background.renderMenu(ctx, w, h);
    }
  },

  _renderLevel(ctx) {
    const tiles = this.levelData.tiles;
    const ts = Utils.TILE_SIZE;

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

          // Tile fill with subtle gradient feel
          ctx.fillStyle = '#1e1e36';
          ctx.fillRect(sx, sy, ts, ts);

          // Edge highlights (top-left = lighter, bottom-right = darker)
          ctx.strokeStyle = 'rgba(60, 60, 100, 0.6)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 0.5, sy + 0.5, ts - 1, ts - 1);

          // Inner highlight (top edge)
          ctx.fillStyle = 'rgba(80, 80, 140, 0.15)';
          ctx.fillRect(sx + 1, sy + 1, ts - 2, 2);
        }
      }
    }
  },

  _renderExit(ctx) {
    if (!this.levelData) return;
    const exit = this.levelData.exit;
    const sx = exit.x * Utils.TILE_SIZE - Camera.x;
    const sy = exit.y * Utils.TILE_SIZE - Camera.y;
    const time = performance.now() / 1000;
    const pulse = Math.sin(time * 3) * 0.3 + 0.7;

    // Outer glow
    const gradient = ctx.createRadialGradient(
      sx + Utils.TILE_SIZE / 2, sy + Utils.TILE_SIZE / 2, 0,
      sx + Utils.TILE_SIZE / 2, sy + Utils.TILE_SIZE / 2, Utils.TILE_SIZE
    );
    gradient.addColorStop(0, `rgba(0, 255, 136, ${pulse * 0.2})`);
    gradient.addColorStop(1, 'rgba(0, 255, 136, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(sx - Utils.TILE_SIZE, sy - Utils.TILE_SIZE, Utils.TILE_SIZE * 3, Utils.TILE_SIZE * 3);

    // Border
    ctx.strokeStyle = `rgba(0, 255, 136, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 2, sy + 2, Utils.TILE_SIZE - 4, Utils.TILE_SIZE - 4);

    // Inner fill
    ctx.fillStyle = `rgba(0, 255, 136, ${pulse * 0.15})`;
    ctx.fillRect(sx + 2, sy + 2, Utils.TILE_SIZE - 4, Utils.TILE_SIZE - 4);

    // Label
    ctx.fillStyle = `rgba(0, 255, 136, ${pulse * 0.9})`;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', sx + Utils.TILE_SIZE / 2, sy + Utils.TILE_SIZE / 2 + 3);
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

  // === Public methods called by UI ===
  onLoginComplete() {
    this.state = 'menu';
    UI.showMainMenu();
    Music.start('ambient');

    // Check achievements on login
    const newAch = Achievements.check(Auth.getProgress());
    newAch.forEach((a, i) => {
      setTimeout(() => UI.achievementToast(a), 500 + i * 800);
    });
  },

  startLevel(levelNum) {
    this.currentLevel = levelNum;
    this.levelData = Levels.getLevel(levelNum);
    if (!this.levelData) return;

    this.state = 'playing';
    this.levelTime = 0;
    this.deaths = 0;

    if (this._saveTimeout) {
      clearTimeout(this._saveTimeout);
      this._saveTimeout = null;
    }

    UI.clear();
    Player.init(this.levelData.start.x, this.levelData.start.y);
    Hazards.init(this.levelData);
    Collectibles.init(this.levelData);
    Particles.clear();
    Camera.setLevelBounds(this.levelData.width, this.levelData.height);
    Camera.reset(Player.x + Player.w / 2, Player.y + Player.h / 2);

    // Music mood based on level
    if (levelNum >= 20) {
      Music.changeMood('tension');
    } else {
      Music.changeMood('ambient');
    }

    // Show touch controls on mobile
    Input.showTouchControls();
  },

  restartLevel() {
    if (!this.levelData) return;
    this.state = 'playing';
    this.levelTime = 0;
    this.deaths = 0;

    UI.clear();
    Player.init(this.levelData.start.x, this.levelData.start.y);
    Hazards.init(this.levelData);
    Collectibles.init(this.levelData);
    Particles.clear();
    Camera.reset(Player.x + Player.w / 2, Player.y + Player.h / 2);
    Input.showTouchControls();
  },

  resume() {
    this.state = 'playing';
    UI.clear();
    Input.showTouchControls();
  },

  quitToMenu() {
    // Save accumulated playtime
    if (this._playTimeAccum > 0) {
      Auth.getProgress().totalPlayTime += this._playTimeAccum;
      this._playTimeAccum = 0;
    }
    Auth.saveProgress();

    this.state = 'menu';
    UI.showMainMenu();
    Input.hideTouchControls();
    Music.changeMood('ambient');
  }
};

// Boot
window.addEventListener('load', () => Game.init());
