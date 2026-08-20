// HUD, menus, level select, login UI

const UI = {
  layer: null,
  currentScreen: null,

  init() {
    this.layer = document.getElementById('ui-layer');
  },

  clear() {
    this.layer.innerHTML = '';
    this.currentScreen = null;
  },

  // Escape HTML to prevent XSS
  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  showLogin() {
    this.currentScreen = 'login';
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h1>VOID RUNNER</h1>
        <p>A ninja platformer</p>
        <div id="auth-error" class="error-msg"></div>
        <input type="text" id="auth-username" placeholder="Username" autocomplete="off">
        <input type="email" id="auth-email" placeholder="Email (optional)" autocomplete="off">
        <div>
          <button class="ui-btn" id="btn-register">Register</button>
          <button class="ui-btn" id="btn-login">Login</button>
        </div>
        <div style="margin-top: 15px">
          <button class="ui-btn secondary" id="btn-guest">Continue as Guest</button>
        </div>
        <p style="margin-top: 20px; font-size: 0.8em">Controls: WASD/Arrows + Space</p>
      </div>
    `;

    document.getElementById('btn-register').onclick = () => this._handleRegister();
    document.getElementById('btn-login').onclick = () => this._handleLogin();
    document.getElementById('btn-guest').onclick = () => this._handleGuest();
    document.getElementById('auth-username').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._handleLogin();
    });
  },

  async _handleRegister() {
    const username = document.getElementById('auth-username').value.trim();
    const email = document.getElementById('auth-email').value.trim();
    const errorEl = document.getElementById('auth-error');
    if (!username) { errorEl.textContent = 'Username is required'; return; }
    try {
      await Auth.register(username, email);
      Sound.play('click');
      Game.onLoginComplete();
    } catch (e) {
      errorEl.textContent = e.message;
    }
  },

  async _handleLogin() {
    const username = document.getElementById('auth-username').value.trim();
    const errorEl = document.getElementById('auth-error');
    if (!username) { errorEl.textContent = 'Username is required'; return; }
    try {
      await Auth.login(username);
      Sound.play('click');
      Game.onLoginComplete();
    } catch (e) {
      errorEl.textContent = e.message;
    }
  },

  _handleGuest() {
    Auth.loginAsGuest();
    Sound.play('click');
    Game.onLoginComplete();
  },

  showMainMenu() {
    this.currentScreen = 'menu';
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h1>VOID RUNNER</h1>
        <p class="welcome-msg">Welcome, ${this._escapeHtml(Auth.username)}!</p>
        <div>
          <button class="ui-btn" id="btn-play">Play</button>
          <button class="ui-btn" id="btn-levels">Level Select</button>
        </div>
        <div>
          <button class="ui-btn" id="btn-leaderboard">Leaderboard</button>
          <button class="ui-btn secondary" id="btn-logout">Logout</button>
        </div>
        <p style="margin-top: 20px; font-size: 0.8em; color: #666">
          Controls: WASD/Arrows to move | SPACE to jump<br>
          ESC to pause | R to restart
        </p>
      </div>
    `;

    document.getElementById('btn-play').onclick = () => {
      Sound.play('click');
      Game.startLevel(this._getNextLevel());
    };
    document.getElementById('btn-levels').onclick = () => {
      Sound.play('click');
      this.showLevelSelect();
    };
    document.getElementById('btn-leaderboard').onclick = () => {
      Sound.play('click');
      this.showLeaderboard(1);
    };
    document.getElementById('btn-logout').onclick = () => {
      Sound.play('click');
      Auth.logout();
      this.showLogin();
    };
  },

  _getNextLevel() {
    const p = Auth.getProgress();
    const maxUnlocked = Math.max(...p.unlockedLevels);
    return maxUnlocked;
  },

  showLevelSelect() {
    this.currentScreen = 'levelselect';
    const progress = Auth.getProgress();
    let tilesHtml = '';
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      const unlocked = progress.unlockedLevels.includes(i);
      const bestTime = progress.bestTimes[String(i)];
      const cls = unlocked ? (bestTime ? 'completed' : '') : 'locked';
      tilesHtml += `
        <div class="level-tile ${cls}" data-level="${i}">
          <span class="level-num">${unlocked ? i : '🔒'}</span>
          ${bestTime ? `<span class="level-time">${Utils.formatTime(bestTime)}</span>` : ''}
        </div>
      `;
    }

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Level Select</h2>
        <div class="level-grid">${tilesHtml}</div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.querySelectorAll('.level-tile:not(.locked)').forEach(tile => {
      tile.onclick = () => {
        const level = parseInt(tile.dataset.level);
        Sound.play('click');
        Game.startLevel(level);
      };
    });
    document.getElementById('btn-back').onclick = () => {
      Sound.play('click');
      this.showMainMenu();
    };
  },

  async showLeaderboard(levelId) {
    this.currentScreen = 'leaderboard';
    const entries = await API.getLeaderboard(levelId);

    let entriesHtml = '';
    if (entries.length === 0) {
      entriesHtml = '<p>No times recorded yet.</p>';
    } else {
      entries.forEach((entry, i) => {
        entriesHtml += `
          <div class="entry">
            <span class="rank">#${i + 1} ${entry.username}</span>
            <span>${Utils.formatTime(entry.time)}</span>
          </div>
        `;
      });
    }

    let levelBtns = '';
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      levelBtns += `<button class="ui-btn${i === levelId ? '' : ' secondary'}" data-lb-level="${i}" style="padding:4px 8px;margin:2px;font-size:0.7em">${i}</button>`;
    }

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Leaderboard - Level ${levelId}</h2>
        <div>${levelBtns}</div>
        <div class="leaderboard-list">${entriesHtml}</div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.querySelectorAll('[data-lb-level]').forEach(btn => {
      btn.onclick = () => {
        Sound.play('click');
        this.showLeaderboard(parseInt(btn.dataset.lbLevel));
      };
    });
    document.getElementById('btn-back').onclick = () => {
      Sound.play('click');
      this.showMainMenu();
    };
  },

  showPause() {
    this.currentScreen = 'pause';
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Paused</h2>
        <div>
          <button class="ui-btn" id="btn-resume">Resume</button>
          <button class="ui-btn" id="btn-restart">Restart</button>
          <button class="ui-btn secondary" id="btn-quit">Quit to Menu</button>
        </div>
      </div>
    `;
    document.getElementById('btn-resume').onclick = () => {
      Sound.play('click');
      Game.resume();
    };
    document.getElementById('btn-restart').onclick = () => {
      Sound.play('click');
      Game.restartLevel();
    };
    document.getElementById('btn-quit').onclick = () => {
      Sound.play('click');
      Game.quitToMenu();
    };
  },

  showDeath() {
    this.currentScreen = 'death';
    this.layer.innerHTML = `
      <div class="ui-screen" style="padding: 20px">
        <h2>You Died</h2>
        <p>Press R or SPACE to restart</p>
        <button class="ui-btn" id="btn-restart">Restart</button>
      </div>
    `;
    document.getElementById('btn-restart').addEventListener('mousedown', (e) => {
      e.stopPropagation();
      Sound.play('click');
      Game.restartLevel();
    });
  },

  showLevelComplete(levelNum, time, collected, total) {
    this.currentScreen = 'complete';
    const newBest = Auth.recordTime(levelNum, time);
    // Collectibles already recorded during gameplay in main loop
    if (levelNum < Levels.TOTAL_LEVELS) Auth.unlockLevel(levelNum + 1);
    Auth.saveProgress();

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Level ${levelNum} Complete!</h2>
        <p>Time: ${Utils.formatTime(time)} ${newBest ? '⭐ New Best!' : ''}</p>
        <p>Collectibles: ${collected}/${total}</p>
        <div>
          ${levelNum < Levels.TOTAL_LEVELS ? '<button class="ui-btn" id="btn-next">Next Level</button>' : '<p style="color:#ffd700">🏆 You beat Void Runner! 🏆</p>'}
          <button class="ui-btn" id="btn-restart">Replay</button>
          <button class="ui-btn secondary" id="btn-menu">Menu</button>
        </div>
      </div>
    `;

    if (document.getElementById('btn-next')) {
      document.getElementById('btn-next').onclick = () => {
        Sound.play('click');
        Game.startLevel(levelNum + 1);
      };
    }
    document.getElementById('btn-restart').onclick = () => {
      Sound.play('click');
      Game.startLevel(levelNum);
    };
    document.getElementById('btn-menu').onclick = () => {
      Sound.play('click');
      Game.quitToMenu();
    };
  },

  renderHUD(ctx, levelNum, collected, total, deaths, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(200, 200, 200, 0.8)';
    ctx.font = '14px "Courier New", monospace';

    ctx.fillText(`Level ${levelNum}`, 15, 25);
    ctx.fillText(`💎 ${collected}/${total}`, 15, 45);
    
    const timeStr = Utils.formatTime(time);
    ctx.fillText(`⏱ ${timeStr}`, ctx.canvas.width - 100, 25);
    ctx.fillText(`💀 ${deaths}`, ctx.canvas.width - 100, 45);
    ctx.restore();
  },

  renderHints(ctx, camera, hints) {
    if (!hints || hints.length === 0) return;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 229, 255, 0.7)';
    ctx.font = '12px "Courier New", monospace';
    for (const hint of hints) {
      const sx = hint.x * Utils.TILE_SIZE - camera.x;
      const sy = hint.y * Utils.TILE_SIZE - camera.y;
      // Measure text to avoid clipping on left edge
      const textWidth = ctx.measureText(hint.text).width;
      if (sx - textWidth / 2 < 10) {
        ctx.textAlign = 'left';
        ctx.fillText(hint.text, Math.max(10, sx), sy);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(hint.text, sx, sy);
      }
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }
};
