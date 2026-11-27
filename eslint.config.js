'use strict';
const js = require('@eslint/js');
const globals = require('globals');

// Each game script declares one top-level global object that other scripts use.
const gameGlobals = Object.fromEntries(
  [
    'Utils', 'Sound', 'Music', 'Particles', 'Levels', 'Input', 'Camera', 'Collectibles',
    'Hazards', 'Player', 'API', 'Auth', 'Achievements', 'Settings', 'Background', 'UI', 'Game',
    'Haptics', 'Gamepad',
  ].map((name) => [name, 'writable'])
);

module.exports = [
  { ignores: ['node_modules/**', 'data/**', 'public/fonts/**'] },
  js.configs.recommended,
  { rules: { 'no-empty': ['error', { allowEmptyCatch: true }] } },
  {
    // Browser game scripts: loaded via <script> tags, so they share globals.
    files: ['public/js/**/*.js', 'public/sw.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.serviceworker, ...gameGlobals },
    },
    rules: {
      // Top-level objects are consumed by other files, so only check locals.
      'no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-redeclare': 'off',
    },
  },
  {
    // Node: server, tests, tooling
    files: ['server.js', 'tests/**/*.js', 'tools/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
    },
  },
];
