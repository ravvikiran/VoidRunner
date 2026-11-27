// Keyboard + Gamepad + Touch input handling, with remappable keys
const Input = {
  keys: {},
  justPressed: {},
  _prevKeys: {},
  touchActive: {},
  isMobile: false,

  // Actions the game understands
  ACTIONS: ['left', 'right', 'jump', 'pause', 'restart'],
  ACTION_LABELS: {
    left: 'Move Left',
    right: 'Move Right',
    jump: 'Jump',
    pause: 'Pause',
    restart: 'Restart Level',
  },
  DEFAULT_BINDINGS: {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    jump: ['Space', 'ArrowUp', 'KeyW'],
    pause: ['Escape'],
    restart: ['KeyR'],
  },
  bindings: {},

  // Gamepad state (polled every frame)
  gamepadConnected: false,
  _pad: {},
  _padPrev: {},
  PAD_DEADZONE: 0.35,

  // When set, the next key press is handed to this callback (used by the rebind UI)
  _capture: null,

  init() {
    this.loadBindings();

    // Detect mobile/touch device
    this.isMobile = this._detectMobile();

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (this._capture) {
        e.preventDefault();
        const cb = this._capture;
        this._capture = null;
        cb(e.code);
        return;
      }

      this.keys[e.code] = true;
      // Only swallow keys the game uses, and never browser shortcuts or menu navigation.
      if (this._isBound(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey && this._gameHasFocus()) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys[e.code] = false;
      if (this._isBound(e.code) && this._gameHasFocus()) e.preventDefault();
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.touchActive = {};
    });

    window.addEventListener('gamepadconnected', () => {
      this.gamepadConnected = true;
      if (typeof UI !== 'undefined' && UI.toast) UI.toast('Controller connected', '🎮', 'info');
    });
    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadConnected = false;
      this._pad = {};
    });

    // Initialize touch controls
    if (this.isMobile) {
      this._initTouchControls();
    }
    // Also listen for orientation/resize to re-check
    window.addEventListener('resize', () => {
      const wasMobile = this.isMobile;
      this.isMobile = this._detectMobile();
      if (this.isMobile && !wasMobile) this._initTouchControls();
      this._updateTouchVisibility();
    });
  },

  _detectMobile() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 768;
  },

  // Space/arrows must not scroll or click focused buttons while actually playing.
  // In menus we let the browser handle them so keyboard navigation works.
  _gameHasFocus() {
    return typeof Game !== 'undefined' && (Game.state === 'playing' || Game.state === 'dead');
  },

  // === Key bindings ===
  loadBindings() {
    const saved = typeof Settings !== 'undefined' ? Settings.get('bindings') : null;
    this.bindings = {};
    for (const action of this.ACTIONS) {
      const custom = saved && Array.isArray(saved[action]) && saved[action].length ? saved[action] : null;
      this.bindings[action] = (custom || this.DEFAULT_BINDINGS[action]).slice();
    }
  },

  _isBound(code) {
    for (const action of this.ACTIONS) {
      if (this.bindings[action] && this.bindings[action].includes(code)) return true;
    }
    return false;
  },

  /** Replace an action's keys with a single key; steal it from any other action. */
  rebind(action, code) {
    if (!this.ACTIONS.includes(action)) return;
    for (const other of this.ACTIONS) {
      if (other === action) continue;
      this.bindings[other] = this.bindings[other].filter((c) => c !== code);
      // Never leave an action unbound
      if (this.bindings[other].length === 0) this.bindings[other] = [this.DEFAULT_BINDINGS[other][0]];
    }
    this.bindings[action] = [code];
    this._saveBindings();
  },

  resetBindings() {
    this.bindings = {};
    for (const action of this.ACTIONS) this.bindings[action] = this.DEFAULT_BINDINGS[action].slice();
    this._saveBindings();
  },

  _saveBindings() {
    if (typeof Settings !== 'undefined') Settings.set('bindings', this.bindings);
  },

  /** Listen for the next key press (Esc cancels). */
  captureNext(callback) {
    this._capture = callback;
  },
  cancelCapture() {
    this._capture = null;
  },

  keyLabel(code) {
    const special = {
      ArrowLeft: '←',
      ArrowRight: '→',
      ArrowUp: '↑',
      ArrowDown: '↓',
      Space: 'Space',
      Escape: 'Esc',
      Enter: 'Enter',
      ShiftLeft: 'Shift',
      ShiftRight: 'Shift',
      ControlLeft: 'Ctrl',
      ControlRight: 'Ctrl',
      Tab: 'Tab',
      Backspace: 'Bksp',
    };
    if (special[code]) return special[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    return code;
  },

  /** Keys for an action as a short display string, e.g. "← / A". */
  labelFor(action) {
    return (this.bindings[action] || []).map((c) => this.keyLabel(c)).join(' / ');
  },

  // === Touch ===
  _initTouchControls() {
    const container = document.getElementById('touch-controls');
    if (!container || container.dataset.ready) return;
    container.dataset.ready = '1';
    this._updateTouchVisibility();
    // Multi-touch support
    const buttons = container.querySelectorAll('.touch-btn');
    buttons.forEach((btn) => {
      const action = btn.dataset.action;
      btn.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          this.touchActive[action] = true;
          btn.classList.add('pressed');
          if (typeof Settings !== 'undefined' && Settings.get('touchVibration') && navigator.vibrate) {
            navigator.vibrate(8);
          }
        },
        { passive: false }
      );
      btn.addEventListener(
        'touchend',
        (e) => {
          e.preventDefault();
          this.touchActive[action] = false;
          btn.classList.remove('pressed');
        },
        { passive: false }
      );
      btn.addEventListener('touchcancel', () => {
        this.touchActive[action] = false;
        btn.classList.remove('pressed');
      });
    });
    // Prevent default touch behaviors on game area
    document.getElementById('gameCanvas').addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
      },
      { passive: false }
    );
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

  // === Gamepad ===
  _pollGamepad() {
    this._padPrev = this._pad;
    const pad = {};
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (const p of pads) {
      if (p && p.connected) {
        gp = p;
        break;
      }
    }
    if (gp) {
      this.gamepadConnected = true;
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const ax = gp.axes[0] || 0;
      pad.left = ax < -this.PAD_DEADZONE || b(14);
      pad.right = ax > this.PAD_DEADZONE || b(15);
      // A / Cross, B / Circle, or D-pad up
      pad.jump = b(0) || b(1) || b(12);
      // Start / Options
      pad.pause = b(9);
      // Y / Triangle or Back / Select
      pad.restart = b(3) || b(8);
    }
    this._pad = pad;
  },

  update() {
    this._pollGamepad();

    // Keyboard just-pressed detection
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

  _anyKeyDown(action) {
    const list = this.bindings[action];
    if (!list) return false;
    for (const code of list) if (this.keys[code]) return true;
    return false;
  },
  _anyKeyJustPressed(action) {
    const list = this.bindings[action];
    if (!list) return false;
    for (const code of list) if (this.justPressed[code]) return true;
    return false;
  },

  isDown(action) {
    return !!(this._anyKeyDown(action) || this.touchActive[action] || this._pad[action]);
  },
  wasPressed(action) {
    return !!(
      this._anyKeyJustPressed(action) ||
      this.justPressed['_touch_' + action] ||
      (this._pad[action] && !this._padPrev[action])
    );
  },
};
