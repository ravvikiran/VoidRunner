// API calls to backend for save/load

const API = {
  saveQueue: [],
  syncing: false,

  async register(username, email) {
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      throw e;
    }
  },

  async login(username) {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      throw e;
    }
  },

  async getProgress(playerId) {
    try {
      const res = await fetch(`/api/progress/${playerId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      return null;
    }
  },

  async saveProgress(playerId, progress) {
    try {
      const res = await fetch(`/api/progress/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(progress)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      // Queue for later sync
      this.saveQueue.push({ playerId, progress });
      return null;
    }
  },

  async getLeaderboard(levelId) {
    try {
      const res = await fetch(`/api/leaderboard/${levelId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      return [];
    }
  },

  // Sync queued saves
  async syncQueue() {
    if (this.syncing || this.saveQueue.length === 0) return;
    this.syncing = true;
    while (this.saveQueue.length > 0) {
      const item = this.saveQueue[0];
      try {
        await fetch(`/api/progress/${item.playerId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.progress)
        });
        this.saveQueue.shift();
      } catch (e) {
        break;
      }
    }
    this.syncing = false;
  }
};

// Periodic sync attempt
setInterval(() => API.syncQueue(), 10000);
