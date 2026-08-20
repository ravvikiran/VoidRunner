// API calls to backend for save/load

const API = {
  saveQueue: [],
  syncing: false,

  async register(username, email) {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return data;
  },

  async login(username) {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  },

  async getProgress(playerId) {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(playerId)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async saveProgress(playerId, progress) {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(playerId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(progress)
      });
      if (!res.ok) throw new Error('Save failed');
      return await res.json();
    } catch (e) {
      // Queue for later sync
      this.saveQueue.push({ playerId, progress: { ...progress } });
      return null;
    }
  },

  async getLeaderboard(levelId) {
    try {
      const res = await fetch(`/api/leaderboard/${encodeURIComponent(levelId)}`);
      if (!res.ok) return [];
      return await res.json();
    } catch (e) {
      return [];
    }
  },

  // Sync queued saves
  async syncQueue() {
    if (this.syncing || this.saveQueue.length === 0) return;
    this.syncing = true;
    try {
      while (this.saveQueue.length > 0) {
        const item = this.saveQueue[0];
        const res = await fetch(`/api/progress/${encodeURIComponent(item.playerId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.progress)
        });
        if (!res.ok) break;
        this.saveQueue.shift();
      }
    } catch (e) {
      // Will retry on next sync cycle
    }
    this.syncing = false;
  }
};

// Periodic sync attempt
setInterval(() => API.syncQueue(), 10000);
