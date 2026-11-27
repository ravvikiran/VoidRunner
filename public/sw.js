// Void Runner service worker.
// Strategy: precache the app shell, then serve static files stale-while-revalidate so
// players get instant loads AND pick up new versions on the next visit.
const CACHE_VERSION = 'v3';
const CACHE_NAME = `voidrunner-${CACHE_VERSION}`;

const ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/pwa.js',
  '/js/utils.js',
  '/js/sound.js',
  '/js/music.js',
  '/js/particles.js',
  '/js/levels.js',
  '/js/input.js',
  '/js/camera.js',
  '/js/collectibles.js',
  '/js/hazards.js',
  '/js/player.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/achievements.js',
  '/js/settings.js',
  '/js/background.js',
  '/js/ui.js',
  '/js/main.js',
  '/manifest.json',
  '/fonts/jetbrains-mono-latin-400.woff2',
  '/fonts/jetbrains-mono-latin-700.woff2',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('voidrunner-') && k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API: always network, with a JSON error when offline (the game falls back to localStorage).
  if (url.pathname.startsWith('/api')) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(JSON.stringify({ error: 'Offline' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
      )
    );
    return;
  }

  // Static files: stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network); // refresh in background
        return cached;
      }
      const response = await network;
      if (response) return response;
      // Offline navigation fallback
      if (request.mode === 'navigate') return cache.match('/index.html');
      return new Response('', { status: 504 });
    })
  );
});
