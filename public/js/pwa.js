// Service worker registration + update notice (kept out of index.html so CSP can drop 'unsafe-inline').
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .catch((err) => console.warn('Service worker registration failed:', err));

    // A new worker took over: tell the player (never reload mid-run).
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && typeof UI !== 'undefined' && UI.toast) {
        UI.toast('Update installed. Reload to get the latest version.', '⬇️', 'info');
      }
    });
  });
}
