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
    if (this._trapHandler) {
      document.removeEventListener('keydown', this._trapHandler, true);
      this._trapHandler = null;
    }
  },

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  // === Accessibility: make the current overlay a focus-managed dialog ===
  // Idempotent — safe to call even if a screen already set role/aria-label.
  _finalizeScreen(opts) {
    const screen = this.layer.querySelector('.ui-screen');
    if (!screen) return;

    // Dialog semantics (only fill gaps; don't clobber explicit roles)
    if (!screen.getAttribute('role')) screen.setAttribute('role', 'dialog');
    screen.setAttribute('aria-modal', 'true');
    if (!screen.getAttribute('aria-label')) {
      const heading = screen.querySelector('h1, h2');
      if (heading) screen.setAttribute('aria-label', heading.textContent.trim());
    }

    // Focus management: move focus to a sensible control inside the dialog
    const focusSel = (opts && opts.focus) || '.ui-btn.primary, input, .ui-btn, [tabindex="0"]';
    const target = screen.querySelector(focusSel) || screen;
    if (!screen.contains(document.activeElement)) {
      setTimeout(() => { try { target.focus(); } catch (e) {} }, 60);
    }

    // Lightweight focus trap: keep Tab within the dialog
    this._installFocusTrap(screen);
  },

  _installFocusTrap(screen) {
    if (this._trapHandler) {
      document.removeEventListener('keydown', this._trapHandler, true);
    }
    this._trapHandler = (e) => {
      if (e.key !== 'Tab') return;
      if (!screen.isConnected) return;
      const focusables = screen.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [tabindex="0"]'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !screen.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', this._trapHandler, true);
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
        <div id="auth-error" class="error-msg" role="alert" aria-live="assertive"></div>
        <input type="text" id="auth-username" placeholder="Username" autocomplete="off" maxlength="20">
        <input type="email" id="auth-email" placeholder="Email (optional)" autocomplete="off">
        <div class="btn-row">
          <button class="ui-btn primary" id="btn-register">Register</button>
          <button class="ui-btn" id="btn-login">Login</button>
        </div>
        <div class="divider"></div>
        <button class="ui-btn secondary btn-block" id="btn-guest">Continue as Guest</button>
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
    this._finalizeScreen({ focus: '#auth-username' });
  },

  // Give a submit button instant "working" feedback during a network round-trip.
  _setAuthBusy(busy) {
    const ids = ['btn-register', 'btn-login', 'btn-guest'];
    ids.forEach(id => {
      const b = document.getElementById(id);
      if (b) b.disabled = busy;
    });
    const form = document.querySelector('#auth-error')?.closest('.ui-screen');
    if (form) form.classList.toggle('is-busy', busy);
  },

  async _handleRegister() {
    const username = document.getElementById('auth-username').value.trim();
    const email = document.getElementById('auth-email').value.trim();
    const errorEl = document.getElementById('auth-error');
    if (!username) { errorEl.textContent = 'Username is required'; return; }
    errorEl.textContent = '';
    const btn = document.getElementById('btn-register');
    const label = btn ? btn.textContent : '';
    if (btn) btn.textContent = 'Creating…';
    this._setAuthBusy(true);
    try {
      await Auth.register(username, email);
      Sound.play('click');
      Game.onLoginComplete();
    } catch (e) {
      errorEl.textContent = this._authErrorText(e);
      this._setAuthBusy(false);
      if (btn) btn.textContent = label;
    }
  },

  // Turn raw errors into helpful, actionable messages (Area 5: error state)
  _authErrorText(e) {
    const msg = (e && e.message) || '';
    // fetch() rejects with a TypeError when the network is unreachable
    if (e instanceof TypeError || /failed to fetch|networkerror/i.test(msg)) {
      return 'Can\'t reach the server. Check your connection, or continue as Guest.';
    }
    return msg || 'Something went wrong. Try again.';
  },

  async _handleLogin() {
    const username = document.getElementById('auth-username').value.trim();
    const errorEl = document.getElementById('auth-error');
    if (!username) { errorEl.textContent = 'Username is required'; return; }
    errorEl.textContent = '';
    const btn = document.getElementById('btn-login');
    const label = btn ? btn.textContent : '';
    if (btn) btn.textContent = 'Signing in…';
    this._setAuthBusy(true);
    try {
      await Auth.login(username);
      Sound.play('click');
      Game.onLoginComplete();
    } catch (e) {
      errorEl.textContent = this._authErrorText(e);
      this._setAuthBusy(false);
      if (btn) btn.textContent = label;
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
    const achUnlocked = Achievements.getUnlockedCount();
    const achTotal = Achievements.getTotal();
    const collectedTotal = Object.values(progress.collectibles).reduce((s, c) => s + c.collected, 0);
    const nextLevel = this._getNextLevel();

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h1>VOID RUNNER</h1>
        <p class="welcome-msg">Welcome back, ${this._escapeHtml(Auth.username)}</p>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${completion}%"></div></div>
        <p class="meta-line">${levelsCompleted}/30 levels completed (${completion}%)</p>
        <div class="menu-stat-strip" role="list" aria-label="Progress summary">
          <div class="menu-stat" role="listitem"><span class="menu-stat-value" data-count="${levelsCompleted}">0</span><span class="menu-stat-label">Levels</span></div>
          <div class="menu-stat" role="listitem"><span class="menu-stat-value" data-count="${collectedTotal}">0</span><span class="menu-stat-label">Collected</span></div>
          <div class="menu-stat" role="listitem"><span class="menu-stat-value" data-count="${achUnlocked}">0</span><span class="menu-stat-label">of ${achTotal} Trophies</span></div>
          <div class="menu-stat" role="listitem"><span class="menu-stat-value">L${nextLevel}</span><span class="menu-stat-label">Up Next</span></div>
        </div>
        <div class="btn-row">
          <button class="ui-btn primary" id="btn-play">${levelsCompleted > 0 ? 'Continue · L' + nextLevel : 'Play'}</button>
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

    Utils.animateCountsIn(this.layer);

    document.getElementById('btn-play').onclick = () => { Sound.play('click'); Game.startLevel(this._getNextLevel()); };
    document.getElementById('btn-levels').onclick = () => { Sound.play('click'); this.showLevelSelect(); };
    document.getElementById('btn-achievements').onclick = () => { Sound.play('click'); this.showAchievements(); };
    document.getElementById('btn-stats').onclick = () => { Sound.play('click'); this.showStats(); };
    document.getElementById('btn-leaderboard').onclick = () => { Sound.play('click'); this.showLeaderboard(1); };
    document.getElementById('btn-settings').onclick = () => { Sound.play('click'); this.showSettings(); };
    document.getElementById('btn-logout').onclick = () => { Sound.play('click'); Auth.logout(); this.showLogin(); };
    this._finalizeScreen();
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
    let completedCount = 0;
    let perfectCount = 0;
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      const unlocked = progress.unlockedLevels.includes(i);
      const bestTime = progress.bestTimes[String(i)];
      const collectData = progress.collectibles[String(i)];
      const allCollected = collectData && collectData.collected === collectData.total && collectData.total > 0;
      if (bestTime) completedCount++;
      if (allCollected) perfectCount++;
      const cls = unlocked ? (allCollected ? 'perfect' : (bestTime ? 'completed' : '')) : 'locked';
      const collectBadge = unlocked && collectData && collectData.total > 0
        ? `<span class="level-collect ${allCollected ? 'full' : ''}">◆ ${collectData.collected}/${collectData.total}</span>`
        : '';
      const ariaLabel = unlocked
        ? `Level ${i}${bestTime ? ', best ' + Utils.formatTime(bestTime) : ', not yet completed'}${allCollected ? ', all collectibles' : ''}`
        : `Level ${i}, locked`;
      tilesHtml += `
        <div class="level-tile ${cls}" data-level="${i}" role="button" tabindex="${unlocked ? '0' : '-1'}" aria-label="${ariaLabel}"${unlocked ? '' : ' aria-disabled="true"'}>
          <span class="level-num">${unlocked ? i : '🔒'}</span>
          ${bestTime ? `<span class="level-time">${Utils.formatTime(bestTime)}</span>` : ''}
          ${collectBadge}
        </div>
      `;
    }

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Level Select</h2>
        <div class="ls-summary" aria-label="Overall completion">
          ${completedCount === 0
            ? '<span>Pick a level to begin — clear one to unlock the next</span>'
            : `<span><strong>${completedCount}</strong>/30 cleared</span>
               <span class="ls-summary-sep">·</span>
               <span><strong class="ls-perfect">${perfectCount}</strong> perfected</span>`}
        </div>
        <div class="level-grid">${tilesHtml}</div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    document.querySelectorAll('.level-tile:not(.locked)').forEach(tile => {
      const launch = () => {
        Sound.play('click');
        Game.startLevel(parseInt(tile.dataset.level));
      };
      tile.onclick = launch;
      tile.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); }
      };
    });
    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
    this._finalizeScreen({ focus: '.level-tile[tabindex="0"]' });
  },

  // === LEADERBOARD ===
  async showLeaderboard(levelId) {
    this.currentScreen = 'leaderboard';

    let levelBtns = '';
    for (let i = 1; i <= Levels.TOTAL_LEVELS; i++) {
      levelBtns += `<button class="ui-btn${i === levelId ? ' primary' : ' secondary'}" data-lb-level="${i}" aria-label="Level ${i} leaderboard"${i === levelId ? ' aria-current="true"' : ''}>${i}</button>`;
    }

    // 1. Paint the shell + skeleton immediately (no layout shift, instant feel)
    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Leaderboard — Level ${levelId}</h2>
        <div class="lb-level-btns">${levelBtns}</div>
        <div class="leaderboard-list" id="lb-list" aria-live="polite" aria-busy="true">
          ${this._leaderboardSkeleton(5)}
        </div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    const wireNav = () => {
      document.querySelectorAll('[data-lb-level]').forEach(btn => {
        btn.onclick = () => { Sound.play('click'); this.showLeaderboard(parseInt(btn.dataset.lbLevel)); };
      });
      document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
    };
    wireNav();
    this._finalizeScreen({ focus: `[data-lb-level="${levelId}"]` });

    // 2. Fetch, then swap skeleton for real content (or a deliberate state)
    let entries = null;
    try {
      entries = await API.getLeaderboard(levelId);
    } catch (e) {
      entries = null; // network/offline error
    }

    // Guard against the user having navigated away while awaiting
    const list = document.getElementById('lb-list');
    if (!this.currentScreen || this.currentScreen !== 'leaderboard' || !list) return;
    list.setAttribute('aria-busy', 'false');

    if (entries === null) {
      list.classList.remove('leaderboard-list');
      list.innerHTML = this._stateBlock('📡', 'Can\'t reach the leaderboard', 'You may be offline. Your times are saved and will sync when you reconnect.', 'lb-retry');
      const retry = document.getElementById('lb-retry');
      if (retry) retry.onclick = () => { Sound.play('click'); this.showLeaderboard(levelId); };
      return;
    }

    if (entries.length === 0) {
      list.classList.remove('leaderboard-list');
      list.innerHTML = this._stateBlock('🏁', 'No times yet', 'Be the first to set a time on Level ' + levelId + '.', 'lb-play');
      const play = document.getElementById('lb-play');
      if (play && Auth.isLevelUnlocked(levelId)) {
        play.textContent = 'Play Level ' + levelId;
        play.onclick = () => { Sound.play('click'); Game.startLevel(levelId); };
      } else if (play) {
        play.remove();
      }
      return;
    }

    const myName = Auth.username;
    const medals = ['🥇', '🥈', '🥉'];
    let rowsHtml = '';
    entries.forEach((entry, i) => {
      const medal = medals[i] || `#${i + 1}`;
      const isYou = entry.username === myName;
      rowsHtml += `
        <div class="entry${isYou ? ' is-you' : ''}">
          <span class="rank">${medal} ${this._escapeHtml(entry.username)}${isYou ? ' <span class="you-tag">you</span>' : ''}</span>
          <span class="lb-time">${Utils.formatTime(entry.time)}</span>
        </div>
      `;
    });
    list.classList.add('leaderboard-list');
    list.innerHTML = rowsHtml;

    // Motion with meaning: gently flash the player's own row so it's easy to spot
    const youRow = list.querySelector('.entry.is-you');
    if (youRow) Utils.flash(youRow, 'accent');

    // Density: if the player isn't in the visible top-10, show where they stand
    const myRank = entries.findIndex(e => e.username === myName);
    const myBest = Auth.getProgress().bestTimes[String(levelId)];
    if (myRank === -1 && myBest !== undefined) {
      const standing = document.createElement('div');
      standing.className = 'lb-your-standing';
      standing.innerHTML = `Your best: <strong class="lb-time">${Utils.formatTime(myBest)}</strong> — not in top ${entries.length}`;
      list.after(standing);
    }
  },

  // Skeleton rows that match the final entry layout (prevents layout shift)
  _leaderboardSkeleton(n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      s += `
        <div class="entry skeleton-entry" aria-hidden="true">
          <span class="skeleton-bar" style="width:${45 + (i % 3) * 12}%"></span>
          <span class="skeleton-bar skeleton-bar--sm"></span>
        </div>`;
    }
    return s;
  },

  // Reusable deliberate state block (empty / error)
  _stateBlock(icon, title, hint, actionId) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">${icon}</div>
        <p class="empty-state-title">${title}</p>
        <p class="empty-state-hint">${hint}</p>
        <button class="ui-btn primary" id="${actionId}">Retry</button>
      </div>
    `;
  },

  // === ACHIEVEMENTS ===
  showAchievements() {
    this.currentScreen = 'achievements';
    const all = Achievements.getAll();
    const unlocked = Achievements.getUnlockedCount();
    const total = Achievements.getTotal();

    // Density: unlocked first so earned trophies are visible without scrolling
    const sorted = [...all].sort((a, b) => (b.unlocked ? 1 : 0) - (a.unlocked ? 1 : 0));
    const pct = Math.round((unlocked / total) * 100);

    const renderCard = (a) => `
        <div class="achievement-card ${a.unlocked ? 'unlocked' : ''}" role="listitem"
             aria-label="${a.name}. ${a.unlocked ? 'Unlocked' : 'Locked'}. ${a.desc}">
          <div class="achievement-icon" aria-hidden="true">${a.icon}</div>
          <div class="achievement-info">
            <div class="achievement-name">${a.name}</div>
            <div class="achievement-desc">${a.desc}</div>
          </div>
        </div>`;

    this.layer.innerHTML = `
      <div class="ui-screen" role="dialog" aria-label="Achievements">
        <h2>Achievements</h2>
        <p><strong>${unlocked}</strong>/${total} unlocked <span class="text-muted">· ${pct}%</span></p>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        ${unlocked === 0 ? '<p class="meta-line">None unlocked yet — clear levels, chase fast times, and grab collectibles to earn these.</p>' : ''}
        <div class="achievements-grid" id="ach-grid" role="list"></div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    // Perceived performance: render the first rows now, defer the rest (Area 3)
    const grid = document.getElementById('ach-grid');
    const ABOVE_FOLD = 6;
    grid.innerHTML = sorted.slice(0, ABOVE_FOLD).map(renderCard).join('');
    if (sorted.length > ABOVE_FOLD) {
      const rest = sorted.slice(ABOVE_FOLD);
      requestAnimationFrame(() => {
        if (this.currentScreen === 'achievements') {
          grid.insertAdjacentHTML('beforeend', rest.map(renderCard).join(''));
        }
      });
    }

    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
    this._finalizeScreen();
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

    // Empty state for brand-new players (Area 5)
    if (levelsCompleted === 0) {
      this.layer.innerHTML = `
        <div class="ui-screen">
          <h2>Player Stats</h2>
          <p class="welcome-msg">${this._escapeHtml(Auth.username)}</p>
          <div class="empty-state">
            <div class="empty-state-icon" aria-hidden="true">📊</div>
            <p class="empty-state-title">No runs yet</p>
            <p class="empty-state-hint">Clear your first level to start tracking times, collectibles, and trophies.</p>
            <button class="ui-btn primary" id="btn-play-first">Play Level 1</button>
          </div>
          <button class="ui-btn secondary" id="btn-back">Back</button>
        </div>
      `;
      document.getElementById('btn-play-first').onclick = () => { Sound.play('click'); Game.startLevel(1); };
      document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
      this._finalizeScreen();
      return;
    }

    // Inline delta: how much faster the best level is vs the player's average
    const bestVsAvg = bestLevel ? avgTime - bestLevel[1] : 0;
    const bestDelta = bestLevel && avgTime > 0
      ? `<div class="stat-delta up">▲ ${Utils.formatTime(Math.abs(bestVsAvg))} vs avg</div>`
      : '';
    // Inline delta: collectible completion percentage
    const collectPct = totalPossible > 0 ? Math.round((totalCollectibles / totalPossible) * 100) : 0;
    const collectDelta = totalPossible > 0
      ? `<div class="stat-delta ${collectPct === 100 ? 'up' : 'flat'}">${collectPct}% complete</div>`
      : '';
    const achUnlocked = Achievements.getUnlockedCount();
    const achTotal = Achievements.getTotal();
    const achPct = Math.round((achUnlocked / achTotal) * 100);

    this.layer.innerHTML = `
      <div class="ui-screen">
        <h2>Player Stats</h2>
        <p class="welcome-msg">${this._escapeHtml(Auth.username)}</p>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value" data-count="${levelsCompleted}">0</div>
            <div class="stat-label">Levels Beat</div>
            <div class="stat-delta flat">${Math.round((levelsCompleted / 30) * 100)}% of 30</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" data-count="${p.totalDeaths}">0</div>
            <div class="stat-label">Total Deaths</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${totalCollectibles}${totalPossible > 0 ? '/' + totalPossible : ''}</div>
            <div class="stat-label">Collectibles</div>
            ${collectDelta}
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
            ${bestDelta}
          </div>
          <div class="stat-card">
            <div class="stat-value" data-count="${achUnlocked}" data-suffix="/${achTotal}">0/${achTotal}</div>
            <div class="stat-label">Achievements</div>
            <div class="stat-delta flat">${achPct}%</div>
          </div>
        </div>
        <button class="ui-btn secondary" id="btn-back">Back</button>
      </div>
    `;

    Utils.animateCountsIn(this.layer);

    document.getElementById('btn-back').onclick = () => { Sound.play('click'); this.showMainMenu(); };
    this._finalizeScreen();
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

    const toggleRow = (id, label, on) => `
          <div class="setting-row">
            <label id="${id}-label">${label}</label>
            <button class="toggle ${on ? 'active' : ''}" id="${id}" role="switch"
                    aria-checked="${on ? 'true' : 'false'}" aria-labelledby="${id}-label"></button>
          </div>`;

    this.layer.innerHTML = `
      <div class="ui-screen" role="dialog" aria-label="Settings">
        <h2>Settings</h2>
        <div class="settings-group">
          <h3>Audio</h3>
          <div class="setting-row">
            <label for="set-master">Master Volume</label>
            <input type="range" id="set-master" min="0" max="100" value="${Math.round(s.masterVolume * 100)}" aria-label="Master volume percent">
          </div>
          <div class="setting-row">
            <label for="set-music">Music</label>
            <input type="range" id="set-music" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" aria-label="Music volume percent">
          </div>
          <div class="setting-row">
            <label for="set-sfx">SFX</label>
            <input type="range" id="set-sfx" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" aria-label="Sound effects volume percent">
          </div>
        </div>
        <div class="settings-group">
          <h3>Gameplay</h3>
          ${toggleRow('set-shake', 'Screen Shake', s.screenShake)}
          ${toggleRow('set-fps', 'Show FPS', s.showFPS)}
          ${toggleRow('set-particles', 'Particles', s.particles)}
          ${toggleRow('set-speedrun', 'Speedrun Timer', s.speedrunMode)}
        </div>
        <div class="settings-group">
          <h3>Controls</h3>
          <p class="controls-hint controls-hint--flush" id="rebind-help">
            Select a key to change it, then press the new key. <span class="key">Esc</span> cancels.
            Gamepads work automatically: stick or D-pad to move, <span class="key">A</span> to jump,
            <span class="key">Start</span> to pause.
          </p>
          ${Input.ACTIONS.map((a) => `
          <div class="setting-row">
            <label id="bind-${a}-label">${Input.ACTION_LABELS[a]}</label>
            <button class="ui-btn secondary rebind-btn" data-action="${a}" aria-labelledby="bind-${a}-label"
                    aria-describedby="rebind-help">${this._escapeHtml(Input.labelFor(a))}</button>
          </div>`).join('')}
          <div class="setting-row">
            <label>&nbsp;</label>
            <button class="ui-btn secondary" id="btn-reset-keys">Reset Keys</button>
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

    // Toggle buttons (optimistic: flips instantly, keeps aria-checked in sync)
    const toggleHandler = (id, key) => {
      document.getElementById(id).onclick = (e) => {
        const next = !Settings.get(key);
        Settings.set(key, next);
        e.currentTarget.classList.toggle('active', next);
        e.currentTarget.setAttribute('aria-checked', next ? 'true' : 'false');
        Sound.play('click');
      };
    };
    toggleHandler('set-shake', 'screenShake');
    toggleHandler('set-fps', 'showFPS');
    toggleHandler('set-particles', 'particles');
    toggleHandler('set-speedrun', 'speedrunMode');

    // Key rebinding
    const refreshBindLabels = () => {
      this.layer.querySelectorAll('.rebind-btn').forEach((btn) => {
        btn.textContent = Input.labelFor(btn.dataset.action);
        btn.classList.remove('listening');
      });
    };
    this.layer.querySelectorAll('.rebind-btn').forEach((btn) => {
      btn.onclick = () => {
        Sound.play('click');
        refreshBindLabels();
        btn.textContent = 'Press a key...';
        btn.classList.add('listening');
        Input.captureNext((code) => {
          if (code !== 'Escape') Input.rebind(btn.dataset.action, code);
          refreshBindLabels();
          btn.focus();
        });
      };
    });
    document.getElementById('btn-reset-keys').onclick = () => {
      Input.cancelCapture();
      Input.resetBindings();
      refreshBindLabels();
      Sound.play('click');
    };
    document.getElementById('btn-back').onclick = () => { Input.cancelCapture(); Sound.play('click'); this.showMainMenu(); };
    this._finalizeScreen();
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
    this._finalizeScreen();
  },

  // === DEATH SCREEN ===
  showDeath() {
    this.currentScreen = 'death';
    this.layer.innerHTML = `
      <div class="ui-screen ui-screen--compact" role="alertdialog" aria-label="You died">
        <h2 class="text-danger">☠️ Died</h2>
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
      <div class="ui-screen" role="dialog" aria-label="Level ${levelNum} complete">
        <h2>Level ${levelNum} Complete!</h2>
        <div class="star-rating">${starHtml}</div>
        <p>Time: <strong id="lc-time">${Utils.formatTime(time)}</strong> ${newBest ? '<span class="new-best" id="lc-best">New Best!</span>' : ''}</p>
        <p>Collectibles: <span data-count="${collected}" data-suffix="/${total}">0/${total}</span> &nbsp; Deaths: <span data-count="${deaths}">0</span></p>
        <div class="btn-row">
          ${levelNum < Levels.TOTAL_LEVELS ? '<button class="ui-btn primary" id="btn-next">Next Level</button>' : '<p class="champion-banner">🏆 You beat Void Runner! 🏆</p>'}
          <button class="ui-btn" id="btn-restart">Replay</button>
          <button class="ui-btn secondary" id="btn-menu">Menu</button>
        </div>
      </div>
    `;

    // Motion with meaning: count up the tallies; flash + pulse the record badge
    Utils.animateCountsIn(this.layer);
    if (newBest) {
      const timeEl = document.getElementById('lc-time');
      Utils.flash(timeEl, 'gold');
    }

    const nextBtn = document.getElementById('btn-next');
    if (nextBtn) {
      nextBtn.onclick = () => { Sound.play('click'); Game.startLevel(levelNum + 1); };
    }
    document.getElementById('btn-restart').onclick = () => { Sound.play('click'); Game.startLevel(levelNum); };
    document.getElementById('btn-menu').onclick = () => { Sound.play('click'); Game.quitToMenu(); };
    // Focus management + dialog semantics (focus the primary action)
    this._finalizeScreen({ focus: nextBtn ? '#btn-next' : '#btn-restart' });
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

    // Collectibles (danger-red token: #ff5b5b)
    ctx.fillStyle = 'rgba(255, 91, 91, 0.95)';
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
