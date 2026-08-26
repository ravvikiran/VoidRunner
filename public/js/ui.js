// HUD, menus, level select, login UI — Premium Edition

const UI = {
  layer: null,
  currentScreen: null,
  _toastContainer: null,

  init() {
    this.layer = document.getElementById('ui-layer');
    this._toastContainer = document.getElementById('toast-container');
  },

  clear() {
    this.layer.innerHTML = '';
    this.currentScreen = null;
  },

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  // === TOAST NOTIFICATIONS ===
  toast(message, icon, type) {
    if (!this._toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type || ''}`;
    toast.innerHTML = `<span class="toast-icon">${icon || 'ℹ️'}</span><span>${message}</span>`;
    this._toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  achievementToast(achievement) {
    this.toast(`<strong>${achievement.name}</strong><br><small>${achievement.desc}</small>`, achievement.icon, 'achievement');
  },

  // === LOADING SCREEN ===
  hideLoading() {
    const el = document.getElementById('loading-screen');
    if (el) {
      setTimeout(() => el.classList.add('hidden'), 300);
    }
  },

  // === LOGIN SCREEN ===
  showLogin() {
    this.currentScreen = 'login';
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h1>VOID RUNNER</h1>
        <p class="subtitle">A precision platformer</p>
        <div id="auth-error" class="error-msg"></div>
        <input type="text" id="auth-username" placeholder="Username" autocomplete="off" maxlength="20">
        <input type="email" id="auth-email" placeholder="Email (optional)" autocomplete="off">
        <div class="btn-row">
          <button class="ui-btn primary" id="btn-register">Register</button>
          <button class="ui-btn" id="btn-login">Login</button>
        </div>
        <div class="divider"></div>
        <button class="ui-btn secondary" id="btn-guest" style="width:100%">Continue as Guest</button>
        <div class="controls-hint">
          <span class="key">WASD</span> / <span class="key">Arrows</span> Move
          &nbsp;&nbsp;
          <span class="key">Space</span> Jump
          &nbsp;&nbsp;
          <span class="key">Esc</span> Pause
        </div>
      </div>
    `;

    document.getElementById('btn-register').onclick = () => this._handleRegister();
    document.getElementById('btn-login').onclick = () => this._handleLogin();
    document.getElementById('btn-guest').onclick = () => this._handleGuest();
    document.getElementById('auth-username').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._handleLogin();
    });
    // Focus username field
    setTimeout(() => document.getElementById('auth-username')?.focus(), 100);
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

  // === MAIN MENU ===
  showMainMenu() {
    this.currentScreen = 'menu';
    const progress = Auth.getProgress();
    const levelsCompleted = Object.keys(progress.bestTimes).length;
    const completion = Math.round((levelsCompleted / 30) * 100);

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h1>VOID RUNNER</h1>
        <p class="welcome-msg">Welcome back, ${this._escapeHtml(Auth.username)}</p>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${completion}%"></div></div>
        <p style="font-size:0.75rem;color:var(--text-muted)">${levelsCompleted}/30 levels completed (${completion}%)</p>
        <div class="btn-row">
          <button class="ui-btn primary" id="btn-play">Play</button>
          <button class="ui-btn" id="btn-levels">Levels</button>
        </div>
        <div class="btn-row">
          <button class="ui-btn" id="btn-achievements">Achievements</button>
          <button class="ui-btn" id="btn-stats">Stats</button>
        </div>
        <div class="btn-row">
          <button class="ui-btn" id="btn-leaderboard">Leaderboard</button>
          <button class="ui-btn" id="btn-settings">Settings</button>
        </div>
        <div class="btn-row">
          <button class="ui-btn secondary" id="btn-logout">Logout</button>
        </div>
      </div>
    `;

    document.getElementById('btn-play').onclick = () => { Sound.play('click'); Game.startLevel(this._getNextLevel()); };
    document.getElementById('btn-levels').onclick = () => { Sound.play('click'); this.showLevelSelect(); };
    document.getElementById('btn-achievements').onclick = () => { Sound.play('click'); this.showAchievements(); };
    document.getElementById('btn-stats').onclick = () => { Sound.play('click'); this.showStats(); };
    document.getElementById('btn-leaderboard').onclick = () => { Sound.play('click'); this.showLeaderboard(1); };
    document.getElementById('btn-settings').onclick = () => { Sound.play('click'); this.showSettings(); };
    document.getElementById('btn-logout').onclick = () => { Sound.play('click'); Auth.logout(); this.showLogin(); };
  },

  _getNextLevel() {
    const p = Auth.getProgress();
    const maxUnlocked = Math.max(...p.unlockedLevels);
    return maxUnlocked;
  },

  // === LEVEL SELECT ===
  showLevelSelect() {
    this.currentScreen = 'levelselect';
    const progress = Auth.getProgress();
    let tilesHtml = '';
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      const unlocked = progress.unlockedLevels.includes(i);
      const bestTime = progress.bestTimes[String(i)];
      const collectData = progress.collectibles[String(i)];
      const allCollected = collectData && collectData.collected === collectData.total && collectData.total > 0;
      const cls = unlocked ? (allCollected ? 'perfect' : (bestTime ? 'completed' : '')) : 'locked';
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
        Sound.play('click');
        Game.startLevel(parseInt(tile.dataset.level));
      };
    });
    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
  },

  // === LEADERBOARD ===
  async showLeaderboard(levelId) {
    this.currentScreen = 'leaderboard';
    const entries = await API.getLeaderboard(levelId);

    let entriesHtml = '';
    if (entries.length === 0) {
      entriesHtml = '<p style="padding:20px">No times recorded yet. Be the first!</p>';
    } else {
      entries.forEach((entry, i) => {
        const medals = ['🥇', '🥈', '🥉'];
        const medal = medals[i] || `#${i + 1}`;
        entriesHtml += `
          <div class="entry">
            <span class="rank">${medal} ${this._escapeHtml(entry.username)}</span>
            <span>${Utils.formatTime(entry.time)}</span>
          </div>
        `;
      });
    }

    let levelBtns = '';
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      levelBtns += `<button class="ui-btn${i === levelId ? ' primary' : ' secondary'}" data-lb-level="${i}">${i}</button>`;
    }

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Leaderboard — Level ${levelId}</h2>
        <div class="lb-level-btns">${levelBtns}</div>
        <div class="leaderboard-list">${entriesHtml}</div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.querySelectorAll('[data-lb-level]').forEach(btn => {
      btn.onclick = () => { Sound.play('click'); this.showLeaderboard(parseInt(btn.dataset.lbLevel)); };
    });
    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
  },

  // === ACHIEVEMENTS ===
  showAchievements() {
    this.currentScreen = 'achievements';
    const all = Achievements.getAll();
    const unlocked = Achievements.getUnlockedCount();
    const total = Achievements.getTotal();

    let cardsHtml = '';
    for (const a of all) {
      cardsHtml += `
        <div class="achievement-card ${a.unlocked ? 'unlocked' : ''}">
          <div class="achievement-icon">${a.icon}</div>
          <div class="achievement-info">
            <div class="achievement-name">${a.name}</div>
            <div class="achievement-desc">${a.desc}</div>
          </div>
        </div>
      `;
    }

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Achievements</h2>
        <p>${unlocked}/${total} unlocked</p>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${(unlocked/total)*100}%"></div></div>
        <div class="achievements-grid">${cardsHtml}</div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
  },

  // === STATS ===
  showStats() {
    this.currentScreen = 'stats';
    const p = Auth.getProgress();
    const levelsCompleted = Object.keys(p.bestTimes).length;
    const totalCollectibles = Object.values(p.collectibles).reduce((sum, c) => sum + c.collected, 0);
    const totalPossible = Object.values(p.collectibles).reduce((sum, c) => sum + c.total, 0);
    const avgTime = levelsCompleted > 0
      ? (Object.values(p.bestTimes).reduce((a, b) => a + b, 0) / levelsCompleted)
      : 0;
    const bestLevel = levelsCompleted > 0
      ? Object.entries(p.bestTimes).sort((a, b) => a[1] - b[1])[0]
      : null;

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Player Stats</h2>
        <p class="welcome-msg">${this._escapeHtml(Auth.username)}</p>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${levelsCompleted}</div>
            <div class="stat-label">Levels Beat</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${p.totalDeaths}</div>
            <div class="stat-label">Total Deaths</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${totalCollectibles}${totalPossible > 0 ? '/' + totalPossible : ''}</div>
            <div class="stat-label">Collectibles</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${Utils.formatTime(avgTime)}</div>
            <div class="stat-label">Avg Time</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${this._formatPlayTime(p.totalPlayTime)}</div>
            <div class="stat-label">Play Time</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${bestLevel ? 'L' + bestLevel[0] : '—'}</div>
            <div class="stat-label">Fastest Level</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${bestLevel ? Utils.formatTime(bestLevel[1]) : '—'}</div>
            <div class="stat-label">Best Time</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${Achievements.getUnlockedCount()}/${Achievements.getTotal()}</div>
            <div class="stat-label">Achievements</div>
          </div>
        </div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
  },

  _formatPlayTime(seconds) {
    if (seconds < 60) return Math.floor(seconds) + 's';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm';
    return (seconds / 3600).toFixed(1) + 'h';
  },

  // === SETTINGS ===
  showSettings() {
    this.currentScreen = 'settings';
    const s = Settings.values;

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Settings</h2>
        <div class="settings-group">
          <h3>Audio</h3>
          <div class="setting-row">
            <label>Master Volume</label>
            <input type="range" id="set-master" min="0" max="100" value="${Math.round(s.masterVolume * 100)}">
          </div>
          <div class="setting-row">
            <label>Music</label>
            <input type="range" id="set-music" min="0" max="100" value="${Math.round(s.musicVolume * 100)}">
          </div>
          <div class="setting-row">
            <label>SFX</label>
            <input type="range" id="set-sfx" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}">
          </div>
        </div>
        <div class="settings-group">
          <h3>Gameplay</h3>
          <div class="setting-row">
            <label>Screen Shake</label>
            <button class="toggle ${s.screenShake ? 'active' : ''}" id="set-shake"></button>
          </div>
          <div class="setting-row">
            <label>Show FPS</label>
            <button class="toggle ${s.showFPS ? 'active' : ''}" id="set-fps"></button>
          </div>
          <div class="setting-row">
            <label>Particles</label>
            <button class="toggle ${s.particles ? 'active' : ''}" id="set-particles"></button>
          </div>
          <div class="setting-row">
            <label>Speedrun Timer</label>
            <button class="toggle ${s.speedrunMode ? 'active' : ''}" id="set-speedrun"></button>
          </div>
        </div>
        <div class="settings-group">
          <h3>Controls</h3>
          <div class="controls-hint" style="margin-top:0">
            <span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> or <span class="key">Arrow Keys</span> — Move<br>
            <span class="key">Space</span> / <span class="key">W</span> / <span class="key">Up</span> — Jump (hold for higher)<br>
            <span class="key">Esc</span> — Pause &nbsp; <span class="key">R</span> — Restart<br>
            <strong>Tip:</strong> Press into wall + Jump for wall-kicks
          </div>
        </div>
        <div class="btn-row">
          <button class="ui-btn secondary" id="btn-back">Back</button>
        </div>
      </div>
    `;

    // Volume sliders
    document.getElementById('set-master').oninput = (e) => Settings.set('masterVolume', e.target.value / 100);
    document.getElementById('set-music').oninput = (e) => Settings.set('musicVolume', e.target.value / 100);
    document.getElementById('set-sfx').oninput = (e) => Settings.set('sfxVolume', e.target.value / 100);

    // Toggle buttons
    const toggleHandler = (id, key) => {
      document.getElementById(id).onclick = (e) => {
        Settings.set(key, !Settings.get(key));
        e.currentTarget.classList.toggle('active');
        Sound.play('click');
      };
    };
    toggleHandler('set-shake', 'screenShake');
    toggleHandler('set-fps', 'showFPS');
    toggleHandler('set-particles', 'particles');
    toggleHandler('set-speedrun', 'speedrunMode');

    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
  },

  // === PAUSE SCREEN ===
  showPause() {
    this.currentScreen = 'pause';
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Paused</h2>
        <div class="btn-row">
          <button class="ui-btn primary" id="btn-resume">Resume</button>
        </div>
        <div class="btn-row">
          <button class="ui-btn" id="btn-restart">Restart Level</button>
          <button class="ui-btn secondary" id="btn-quit">Quit to Menu</button>
        </div>
        <div class="btn-row">
          <button class="ui-btn secondary" id="btn-settings">Settings</button>
        </div>
      </div>
    `;
    document.getElementById('btn-resume').onclick = () => { Sound.play('click'); Game.resume(); };
    document.getElementById('btn-restart').onclick = () => { Sound.play('click'); Game.restartLevel(); };
    document.getElementById('btn-quit').onclick = () => { Sound.play('click'); Game.quitToMenu(); };
    document.getElementById('btn-settings').onclick = () => { Sound.play('click'); this.showSettings(); };
  },

  // === DEATH SCREEN ===
  showDeath() {
    this.currentScreen = 'death';
    this.layer.innerHTML = `
      <div class="ui-screen" style="padding: 24px">
        <h2 style="color: var(--danger)">☠️ Died</h2>
        <p>Press <span class="key">R</span> or <span class="key">Space</span> to retry</p>
        <button class="ui-btn primary" id="btn-restart">Restart</button>
      </div>
    `;
    document.getElementById('btn-restart').addEventListener('mousedown', (e) => {
      e.stopPropagation();
      Sound.play('click');
      Game.restartLevel();
    });
    document.getElementById('btn-restart').addEventListener('touchstart', (e) => {
      e.stopPropagation();
      e.preventDefault();
      Sound.play('click');
      Game.restartLevel();
    }, { passive: false });
  },

  // === LEVEL COMPLETE ===
  showLevelComplete(levelNum, time, collected, total, deaths) {
    this.currentScreen = 'complete';
    const newBest = Auth.recordTime(levelNum, time);
    if (levelNum < Levels.TOTAL_LEVELS) Auth.unlockLevel(levelNum + 1);
    Auth.saveProgress();

    // Star rating: 1 star = complete, 2 stars = no deaths or fast, 3 stars = perfect (all collectibles + no deaths)
    let stars = 1;
    if (deaths === 0 || time < 15) stars = 2;
    if (deaths === 0 && collected === total) stars = 3;

    const starHtml = [1, 2, 3].map(i =>
      `<span class="star ${i <= stars ? 'filled' : ''}">⭐</span>`
    ).join('');

    // Check achievements
    const newAchievements = Achievements.check(Auth.getProgress(), {
      deaths,
      completed: true,
      allCollected: collected === total && total > 0,
      time,
      level: levelNum
    });

    // Show achievement toasts after a short delay
    newAchievements.forEach((a, i) => {
      setTimeout(() => this.achievementToast(a), 500 + i * 800);
    });

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Level ${levelNum} Complete!</h2>
        <div class="star-rating">${starHtml}</div>
        <p>Time: <strong>${Utils.formatTime(time)}</strong> ${newBest ? '<span class="new-best">New Best!</span>' : ''}</p>
        <p>Collectibles: ${collected}/${total} &nbsp; Deaths: ${deaths}</p>
        <div class="btn-row">
          ${levelNum < Levels.TOTAL_LEVELS ? '<button class="ui-btn primary" id="btn-next">Next Level</button>' : '<p style="color:var(--gold);font-size:1.2em">🏆 You beat Void Runner! 🏆</p>'}
          <button class="ui-btn" id="btn-restart">Replay</button>
          <button class="ui-btn secondary" id="btn-menu">Menu</button>
        </div>
      </div>
    `;

    if (document.getElementById('btn-next')) {
      document.getElementById('btn-next').onclick = () => { Sound.play('click'); Game.startLevel(levelNum + 1); };
    }
    document.getElementById('btn-restart').onclick = () => { Sound.play('click'); Game.startLevel(levelNum); };
    document.getElementById('btn-menu').onclick = () => { Sound.play('click'); Game.quitToMenu(); };
  },

  // === HUD (Canvas-rendered) ===
  renderHUD(ctx, levelNum, collected, total, deaths, time) {
    ctx.save();
    const w = ctx.canvas.width;

    // Semi-transparent bar at top
    ctx.fillStyle = 'rgba(10, 10, 30, 0.4)';
    ctx.fillRect(0, 0, w, 40);

    ctx.font = '13px "JetBrains Mono", "Courier New", monospace';

    // Level indicator (left)
    ctx.fillStyle = 'rgba(0, 229, 255, 0.9)';
    ctx.fillText(`Level ${levelNum}`, 14, 26);

    // Collectibles
    ctx.fillStyle = 'rgba(255, 60, 60, 0.9)';
    ctx.fillText(`◆ ${collected}/${total}`, 110, 26);

    // Timer (right)
    const timeStr = Utils.formatTime(time);
    ctx.fillStyle = 'rgba(200, 200, 200, 0.8)';
    const timeWidth = ctx.measureText(timeStr).width;
    ctx.fillText(timeStr, w - timeWidth - 14, 26);

    // Deaths
    if (deaths > 0) {
      ctx.fillStyle = 'rgba(255, 100, 100, 0.7)';
      const deathStr = `☠ ${deaths}`;
      const deathWidth = ctx.measureText(deathStr).width;
      ctx.fillText(deathStr, w - timeWidth - deathWidth - 30, 26);
    }

    // FPS counter (if enabled)
    if (Settings.get('showFPS') && Game._fps) {
      ctx.fillStyle = 'rgba(0, 255, 136, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText(`${Game._fps} FPS`, 14, ctx.canvas.height - 10);
    }

    // Speedrun mode large timer
    if (Settings.get('speedrunMode')) {
      ctx.fillStyle = 'rgba(255, 215, 0, 0.9)';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(timeStr, w / 2, 28);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  },

  renderHints(ctx, camera, hints) {
    if (!hints || hints.length === 0) return;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 229, 255, 0.6)';
    ctx.font = '11px "JetBrains Mono", monospace';
    for (const hint of hints) {
      const sx = hint.x * Utils.TILE_SIZE - camera.x;
      const sy = hint.y * Utils.TILE_SIZE - camera.y - 8;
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
