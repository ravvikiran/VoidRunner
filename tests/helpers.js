'use strict';
// Loads the browser-global game scripts into an isolated VM context for unit testing.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const JS_DIR = path.join(__dirname, '..', 'public', 'js');

/**
 * Evaluate one or more game scripts and return the requested globals.
 * Scripts declare `const X = {...}` at top level, so we append an export line.
 */
function loadGlobals(files, names, extraContext = {}) {
  const sandbox = { Math, console, ...extraContext };
  vm.createContext(sandbox);
  for (const file of files) {
    const code = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
  }
  const out = {};
  for (const name of names) {
    out[name] = vm.runInContext(name, sandbox);
  }
  return out;
}

module.exports = { loadGlobals };
