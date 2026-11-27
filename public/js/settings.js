// Settings management with persistence

const Settings = {
  _defaults: {
    masterVolume: 0.3,
    musicVolume: 0.2,
    sfxVolume: 0.5,
    screenShake: true,
    showFPS: false,
    showTimer: true,
    particles: true,
    touchVibration: true,
    speedrunMode: false,
    bindings: null, // custom key bindings, set by the Controls screen
  },

  values: {},

  init() {
    this.values = { ...this._defaults };
    this._load();
  },

  _load() {
    try {
      const saved = localStorage.getItem('vr_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.values = { ...this._defaults, ...parsed };
      }
    } catch (e) {}
  },

  save() {
    try {
      localStorage.setItem('vr_settings', JSON.stringify(this.values));
    } catch (e) {}
    this._applyLive();
  },

  get(key) {
    return this.values[key] !== undefined ? this.values[key] : this._defaults[key];
  },

  set(key, value) {
    this.values[key] = value;
    this.save();
  },

  _applyLive() {
    // Apply volume changes to audio
    if (typeof Sound !== 'undefined' && Sound.masterGain) {
      Sound.masterGain.gain.value = this.values.sfxVolume * this.values.masterVolume;
    }
    if (typeof Music !== 'undefined') {
      Music.setVolume(this.values.musicVolume * this.values.masterVolume);
    }
  },

  reset() {
    this.values = { ...this._defaults };
    this.save();
  }
};
