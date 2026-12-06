const CACHE = 'daily-macros-shell-v2';
const SHELL = ['./', './index.html', './styles.css', './app.js', './calculator.js', './measurements.js',
  './favicon.svg', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const shellURLs = new Set(SHELL.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('daily-macros-shell-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !shellURLs.has(event.request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Prefer the current deployment, with the last complete shell offline.
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      else return await cache.match(event.request) || response;
      return response;
    } catch {
      return await cache.match(event.request) || Response.error();
    }
  })());
});
