// Procedural ambient music system using Web Audio API

const Music = {
  ctx: null,
  masterGain: null,
  playing: false,
  nodes: [],
  _interval: null,
  _noteIndex: 0,
  _currentScale: null,

  // Pentatonic scales that sound good together
  scales: {
    ambient: [130.81, 146.83, 164.81, 196.00, 220.00, 261.63, 293.66, 329.63, 392.00, 440.00],
    tension: [130.81, 138.59, 164.81, 185.00, 207.65, 261.63, 277.18, 329.63, 370.00, 415.30],
    triumph: [196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25],
  },

  init() {
    // Will use the same AudioContext as Sound if available
    try {
      this.ctx = Sound.ctx || new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      // Music won't play — non-critical
    }
  },

  setVolume(vol) {
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.1);
    }
  },

  start(mood) {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this._currentScale = this.scales[mood] || this.scales.ambient;

    const vol = Settings ? Settings.get('musicVolume') * Settings.get('masterVolume') : 0.15;
    this.masterGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.3);

    // Drone pad
    this._startDrone();

    // Rhythmic arpeggios
    this._startArpeggio();
  },

  stop() {
    if (!this.playing) return;
    this.playing = false;
    this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);

    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }

    // Clean up oscillators after fade
    setTimeout(() => {
      for (const node of this.nodes) {
        try { node.stop(); } catch (e) {}
      }
      this.nodes = [];
    }, 1000);
  },

  changeMood(mood) {
    this._currentScale = this.scales[mood] || this.scales.ambient;
  },

  _startDrone() {
    if (!this.ctx) return;

    // Low drone with slow filter sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.value = this._currentScale[0] / 2; // Sub-bass
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    filter.Q.value = 2;
    gain.gain.value = 0.15;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    this.nodes.push(osc);

    // Second drone a fifth above
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.value = this._currentScale[0] * 1.5;
    gain2.gain.value = 0.06;
    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start();
    this.nodes.push(osc2);

    // Slow filter LFO
    this._animateFilter(filter);
  },

  _animateFilter(filter) {
    if (!this.playing) return;
    const sweep = () => {
      if (!this.playing) return;
      const now = this.ctx.currentTime;
      filter.frequency.setValueAtTime(150, now);
      filter.frequency.linearRampToValueAtTime(400, now + 4);
      filter.frequency.linearRampToValueAtTime(150, now + 8);
    };
    sweep();
    this._interval = setInterval(sweep, 8000);
  },

  _startArpeggio() {
    if (!this.ctx) return;

    // Play gentle notes every ~800ms
    const playNote = () => {
      if (!this.playing || !this._currentScale) return;

      const scale = this._currentScale;
      const noteIdx = Math.floor(Math.random() * scale.length);
      const freq = scale[noteIdx];

      // Randomly skip notes for variation (30% silence)
      if (Math.random() < 0.3) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = Math.random() > 0.5 ? 'sine' : 'triangle';
      osc.frequency.value = freq * (Math.random() > 0.7 ? 2 : 1);

      filter.type = 'lowpass';
      filter.frequency.value = 1200;

      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.5);
    };

    // Stagger note timing with slight randomness
    const scheduleNext = () => {
      if (!this.playing) return;
      playNote();
      const delay = 600 + Math.random() * 600; // 600-1200ms
      setTimeout(scheduleNext, delay);
    };

    setTimeout(scheduleNext, 500);
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
};
