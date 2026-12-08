/* Service worker DORA — lot 1, volontairement prudent.
   - Met en cache uniquement des ressources statiques non personnelles (/_next/static, icônes).
   - Ne met JAMAIS en cache /api/* ni les pages HTML (elles dépendent de la session) : aucune fuite de données entre comptes.
   - En cas de panne réseau sur une navigation : page hors ligne générique. */
const VERSION = 'dora-v2';  // v2 : nouvelle identité (palette, icônes, page hors ligne) — purge l'ancien cache
const STATIC = ['/offline.html', '/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(STATIC)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req).catch(() => caches.match('/offline.html'))); return; }
  if (url.pathname.startsWith('/_next/static/') || STATIC.includes(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })));
  }
});
