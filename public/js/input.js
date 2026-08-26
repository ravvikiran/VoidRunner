// Keyboard + Touch input handling

const Input = {
  keys: {},
  justPressed: {},
  _prevKeys: {},
  touchActive: {},
  isMobile: false,

  init() {
    // Detect mobile/touch device
    this.isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth < 768;

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys[e.code] = true;
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys[e.code] = false;
      e.preventDefault();
    });

    window.addEventListener('blur', () => {
      this.keys = {};
      this.touchActive = {};
    });

    // Initialize touch controls
    if (this.isMobile) {
      this._initTouchControls();
    }

    // Also listen for orientation/resize to re-check
    window.addEventListener('resize', () => {
      const wasMobile = this.isMobile;
      this.isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth < 768;
      if (this.isMobile && !wasMobile) this._initTouchControls();
      this._updateTouchVisibility();
    });
  },

  _initTouchControls() {
    const container = document.getElementById('touch-controls');
    if (!container) return;

    this._updateTouchVisibility();

    // Multi-touch support
    const buttons = container.querySelectorAll('.touch-btn');
    buttons.forEach(btn => {
      const action = btn.dataset.action;

      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.touchActive[action] = true;
        btn.classList.add('pressed');
      }, { passive: false });

      btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        this.touchActive[action] = false;
        btn.classList.remove('pressed');
      }, { passive: false });

      btn.addEventListener('touchcancel', (e) => {
        this.touchActive[action] = false;
        btn.classList.remove('pressed');
      });
    });

    // Prevent default touch behaviors on game area
    document.getElementById('gameCanvas').addEventListener('touchstart', (e) => {
      e.preventDefault();
    }, { passive: false });
  },

  _updateTouchVisibility() {
    const container = document.getElementById('touch-controls');
    if (!container) return;
    if (this.isMobile && (Game.state === 'playing' || Game.state === 'dead')) {
      container.classList.remove('hidden');
    } else {
      container.classList.add('hidden');
    }
  },

  showTouchControls() {
    if (this.isMobile) {
      const container = document.getElementById('touch-controls');
      if (container) container.classList.remove('hidden');
    }
  },

  hideTouchControls() {
    const container = document.getElementById('touch-controls');
    if (container) container.classList.add('hidden');
  },

  update() {
    // Merge touch + keyboard state
    for (const key in this.keys) {
      this.justPressed[key] = this.keys[key] && !this._prevKeys[key];
    }
    // Touch just-pressed detection
    for (const action in this.touchActive) {
      const touchKey = '_touch_' + action;
      this.justPressed[touchKey] = this.touchActive[action] && !this._prevKeys[touchKey];
      this.keys[touchKey] = this.touchActive[action];
    }
    this._prevKeys = { ...this.keys };
  },

  isDown(action) {
    switch (action) {
      case 'left':
        return this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touchActive['left'];
      case 'right':
        return this.keys['ArrowRight'] || this.keys['KeyD'] || this.touchActive['right'];
      case 'jump':
        return this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW'] || this.touchActive['jump'];
      case 'pause':
        return this.keys['Escape'];
      case 'restart':
        return this.keys['KeyR'];
      default:
        return false;
    }
  },

  wasPressed(action) {
    switch (action) {
      case 'jump':
        return this.justPressed['Space'] || this.justPressed['ArrowUp'] || this.justPressed['KeyW'] || this.justPressed['_touch_jump'];
      case 'pause':
        return this.justPressed['Escape'];
      case 'restart':
        return this.justPressed['KeyR'];
      default:
        return false;
    }
  }
};
