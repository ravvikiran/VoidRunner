// Login/Register and session management

const Auth = {
  playerId: null,
  username: null,
  isGuest: false,
  progress: null,

  init() {
    // Check for existing session
    const sessionId = sessionStorage.getItem('vr_playerId');
    const sessionUser = sessionStorage.getItem('vr_username');
    if (sessionId && sessionUser) {
      this.playerId = sessionId;
      this.username = sessionUser;
      this.isGuest = sessionId === 'guest';
      // Set default progress immediately so game can start without waiting
      this.progress = this.isGuest ? this._getLocalProgress() : this._defaultProgress();
      // Async load will update progress when server responds (non-blocking)
      if (!this.isGuest) {
        this._loadProgress().catch(() => {
          // If load fails, keep default progress — game still works
        });
      }
      return true;
    }
    return false;
  },

  async register(username, email) {
    const player = await API.register(username, email);
    this.playerId = player.id;
    this.username = player.username;
    this.isGuest = false;
    this.progress = player.progress;
    sessionStorage.setItem('vr_playerId', player.id);
    sessionStorage.setItem('vr_username', player.username);
    return player;
  },

  async login(username) {
    const player = await API.login(username);
    this.playerId = player.id;
    this.username = player.username;
    this.isGuest = false;
    this.progress = player.progress;
    sessionStorage.setItem('vr_playerId', player.id);
    sessionStorage.setItem('vr_username', player.username);
    return player;
  },

  loginAsGuest() {
    this.playerId = 'guest';
    this.username = 'Guest';
    this.isGuest = true;
    this.progress = this._getLocalProgress();
    sessionStorage.setItem('vr_playerId', 'guest');
    sessionStorage.setItem('vr_username', 'Guest');
  },

  logout() {
    this.playerId = null;
    this.username = null;
    this.isGuest = false;
    this.progress = null;
    sessionStorage.removeItem('vr_playerId');
    sessionStorage.removeItem('vr_username');
  },

  async saveProgress() {
    if (this.isGuest) {
      localStorage.setItem('vr_guest_progress', JSON.stringify(this.progress));
    } else {
      await API.saveProgress(this.playerId, this.progress);
    }
  },

  async _loadProgress() {
    if (this.isGuest) {
      this.progress = this._getLocalProgress();
    } else {
      const p = await API.getProgress(this.playerId);
      if (p) {
        this.progress = p;
      } else {
        this.progress = this._defaultProgress();
      }
    }
  },

  _getLocalProgress() {
    try {
      const saved = localStorage.getItem('vr_guest_progress');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return this._defaultProgress();
  },

  _defaultProgress() {
    return {
      unlockedLevels: [1],
      bestTimes: {},
      collectibles: {},
      totalDeaths: 0,
      totalPlayTime: 0
    };
  },

  getProgress() {
    if (!this.progress) {
      this.progress = this._defaultProgress();
    }
    return this.progress;
  },

  isLevelUnlocked(level) {
    return this.getProgress().unlockedLevels.includes(level);
  },

  unlockLevel(level) {
    const p = this.getProgress();
    if (!p.unlockedLevels.includes(level)) {
      p.unlockedLevels.push(level);
      p.unlockedLevels.sort((a, b) => a - b);
    }
  },

  recordDeath() {
    this.getProgress().totalDeaths++;
  },

  recordTime(level, time) {
    const p = this.getProgress();
    const key = String(level);
    if (!p.bestTimes[key] || time < p.bestTimes[key]) {
      p.bestTimes[key] = time;
      return true; // New best time
    }
    return false;
  },

  recordCollectibles(level, collected, total) {
    const p = this.getProgress();
    p.collectibles[String(level)] = { collected, total };
  }
};
