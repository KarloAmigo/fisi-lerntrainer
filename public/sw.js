// Service Worker: speichert die App im Browser-Cache, damit sie auch offline funktioniert.
// Versionsnummer und Dateiliste (Platzhalter unten) werden beim Bauen (npm run build) automatisch eingetragen.
const CACHE = 'fisi-lerntrainer-__VERSION__';
const PRECACHE = [
  '__PRECACHE__',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.filter((f) => !f.includes('__')))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // Seitenaufrufe: zuerst Netzwerk (für Updates), sonst Cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    );
    return;
  }

  // Dateien (JS, CSS, Bilder): zuerst Cache, sonst Netzwerk und merken
  event.respondWith(
    // ignoreVary: Server senden z. B. "Vary: Origin". Ohne diese Option würde die
    // gespeicherte Datei offline nicht gefunden.
    caches.match(req, { ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
