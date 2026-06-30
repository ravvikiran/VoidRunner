// Keyboard input handling

const Input = {
  keys: {},
  justPressed: {},
  _prevKeys: {},

  init() {
    window.addEventListener('keydown', (e) => {
      // Don't capture keys when typing in input fields
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys[e.code] = true;
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.keys[e.code] = false;
      e.preventDefault();
    });

    // Prevent focus loss issues
    window.addEventListener('blur', () => {
      this.keys = {};
    });
  },

  update() {
    // Detect just-pressed keys (true only on the frame they were first pressed)
    for (const key in this.keys) {
      this.justPressed[key] = this.keys[key] && !this._prevKeys[key];
    }
    this._prevKeys = { ...this.keys };
  },

  isDown(action) {
    switch (action) {
      case 'left':
        return this.keys['ArrowLeft'] || this.keys['KeyA'];
      case 'right':
        return this.keys['ArrowRight'] || this.keys['KeyD'];
      case 'jump':
        return this.keys['Space'] || this.keys['ArrowUp'] || this.keys['KeyW'];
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
        return this.justPressed['Space'] || this.justPressed['ArrowUp'] || this.justPressed['KeyW'];
      case 'pause':
        return this.justPressed['Escape'];
      case 'restart':
        return this.justPressed['KeyR'];
      default:
        return false;
    }
  }
};
