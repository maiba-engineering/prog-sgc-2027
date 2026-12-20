// Hors ligne : réseau d'abord (pour recevoir les mises à jour du programme), cache en secours.
const CACHE = 'sgc2027-v19';
const FILES = ['./', './index.html', './style.css', './manifest.webmanifest', './js/app.js', './js/plan.js', './js/cues.js', './js/docs.js', './js/md.js', './js/journal.js', './js/charts.js', './js/bilan.js', './js/poids.js', './js/overload.js', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
});
