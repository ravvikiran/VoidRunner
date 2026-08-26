// Achievements System

const Achievements = {
  definitions: [
    // Progression
    { id: 'first_step', name: 'First Steps', desc: 'Complete Level 1', icon: '🏃', check: (p) => p.bestTimes['1'] !== undefined },
    { id: 'ten_down', name: 'Getting Started', desc: 'Complete 10 levels', icon: '🎯', check: (p) => Object.keys(p.bestTimes).length >= 10 },
    { id: 'halfway', name: 'Halfway There', desc: 'Complete 15 levels', icon: '⚡', check: (p) => Object.keys(p.bestTimes).length >= 15 },
    { id: 'almost', name: 'Almost There', desc: 'Complete 25 levels', icon: '🔥', check: (p) => Object.keys(p.bestTimes).length >= 25 },
    { id: 'champion', name: 'Void Champion', desc: 'Complete all 30 levels', icon: '🏆', check: (p) => Object.keys(p.bestTimes).length >= 30 },

    // Speed
    { id: 'speedster', name: 'Speedster', desc: 'Beat any level in under 10s', icon: '💨', check: (p) => Object.values(p.bestTimes).some(t => t < 10) },
    { id: 'lightning', name: 'Lightning Fast', desc: 'Beat any level in under 5s', icon: '⚡', check: (p) => Object.values(p.bestTimes).some(t => t < 5) },
    { id: 'flash', name: 'The Flash', desc: 'Beat 5 levels in under 10s each', icon: '🌟', check: (p) => Object.values(p.bestTimes).filter(t => t < 10).length >= 5 },

    // Collectibles
    { id: 'collector', name: 'Collector', desc: 'Collect all items in any level', icon: '💎', check: (p) => Object.values(p.collectibles).some(c => c.collected === c.total && c.total > 0) },
    { id: 'hoarder', name: 'Hoarder', desc: 'Collect all items in 10 levels', icon: '👑', check: (p) => Object.values(p.collectibles).filter(c => c.collected === c.total && c.total > 0).length >= 10 },
    { id: 'perfectionist', name: 'Perfectionist', desc: 'Collect all items in all 30 levels', icon: '✨', check: (p) => Object.values(p.collectibles).filter(c => c.collected === c.total && c.total > 0).length >= 30 },

    // Deaths
    { id: 'persistent', name: 'Persistent', desc: 'Die 50 times total', icon: '💀', check: (p) => p.totalDeaths >= 50 },
    { id: 'undying', name: 'Undying Will', desc: 'Die 200 times total', icon: '☠️', check: (p) => p.totalDeaths >= 200 },
    { id: 'deathless', name: 'Deathless', desc: 'Complete any level without dying', icon: '🛡️', check: (p, ctx) => ctx && ctx.deaths === 0 && ctx.completed },
    { id: 'flawless', name: 'Flawless Run', desc: 'Complete a level with all collectibles and no deaths', icon: '💯', check: (p, ctx) => ctx && ctx.deaths === 0 && ctx.completed && ctx.allCollected },

    // Milestones
    { id: 'wall_master', name: 'Wall Master', desc: 'Complete Level 2 (wall jumps)', icon: '🧗', check: (p) => p.bestTimes['2'] !== undefined },
    { id: 'survivor', name: 'Survivor', desc: 'Complete a lava level (Level 20+)', icon: '🌋', check: (p) => p.bestTimes['20'] !== undefined || p.bestTimes['25'] !== undefined || p.bestTimes['30'] !== undefined },
    { id: 'marathon', name: 'Marathon Runner', desc: 'Play for 30+ minutes total', icon: '⏰', check: (p) => p.totalPlayTime >= 1800 },
    { id: 'dedicated', name: 'Dedicated', desc: 'Play for 2+ hours total', icon: '🎮', check: (p) => p.totalPlayTime >= 7200 },
  ],

  unlocked: [],
  _lastCheck: null,

  init() {
    this._loadUnlocked();
  },

  _loadUnlocked() {
    try {
      const saved = localStorage.getItem('vr_achievements');
      this.unlocked = saved ? JSON.parse(saved) : [];
    } catch (e) {
      this.unlocked = [];
    }
  },

  _saveUnlocked() {
    try {
      localStorage.setItem('vr_achievements', JSON.stringify(this.unlocked));
    } catch (e) {}
  },

  isUnlocked(id) {
    return this.unlocked.includes(id);
  },

  // Check all achievements against current progress, return newly unlocked ones
  check(progress, context) {
    const newlyUnlocked = [];
    for (const def of this.definitions) {
      if (this.unlocked.includes(def.id)) continue;
      try {
        if (def.check(progress, context)) {
          this.unlocked.push(def.id);
          newlyUnlocked.push(def);
        }
      } catch (e) {}
    }
    if (newlyUnlocked.length > 0) {
      this._saveUnlocked();
    }
    return newlyUnlocked;
  },

  // Get achievement definition by id
  get(id) {
    return this.definitions.find(d => d.id === id);
  },

  // Get total count
  getTotal() {
    return this.definitions.length;
  },

  getUnlockedCount() {
    return this.unlocked.length;
  },

  // Get all definitions with unlock status
  getAll() {
    return this.definitions.map(def => ({
      ...def,
      unlocked: this.unlocked.includes(def.id)
    }));
  }
};
