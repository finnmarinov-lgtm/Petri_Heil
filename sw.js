// Service Worker: macht das Spiel offline spielbar.
// Der Cache-Name wird von build.js automatisch aus dem Inhalt erzeugt,
// damit installierte Geräte jede neue Fassung bekommen.
const CACHE = 'petri-heil-1d11f246';
const ASSETS = ['./', './index.html', './datenschutz.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './fonts/silkscreen-400-latin.woff2', './fonts/silkscreen-700-latin.woff2', './fonts/vt323-400-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // Supabase-Aufrufe laufen direkt durch

  // Die Seite selbst: online immer frisch holen, offline aus dem Speicher
  // Die Datenschutzseite hat ihren eigenen Platz, sonst läge sie offline anstelle des Spiels
  if (req.mode === 'navigate') {
    const seite = /\/datenschutz(\.html)?$/.test(new URL(req.url).pathname) ? './datenschutz.html' : './index.html';
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(seite, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(seite)));
    return;
  }

  // Alles andere (Icons, Schriften): erst aus dem Speicher, sonst holen und merken
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    return res;
  })));
});
