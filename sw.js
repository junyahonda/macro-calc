const CACHE = 'daily-macros-shell-v4';
const SHELL = ['./', './index.html', './privacy.html', './styles.css', './app.js', './calculator.js', './measurements.js',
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
  const url = new URL(event.request.url);
  // Navigation requests can retain #today or launcher query parameters.
  // Both views use the same cached document, never a distinct offline URL.
  url.hash = '';
  url.search = '';
  if (event.request.method !== 'GET' || !shellURLs.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Prefer the current deployment, with the last complete shell offline.
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url.href, response.clone());
      else return await cache.match(url.href) || response;
      return response;
    } catch {
      return await cache.match(url.href) || Response.error();
    }
  })());
});
