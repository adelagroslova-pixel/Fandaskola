// Vždy zkusí načíst nejnovější verzi z internetu; bez signálu použije poslední uloženou.
const CACHE = 'fanda-v10';
const FILES = ['./', './index.html', './herni.css', './hra.js', './tema.js', './sync.js', './manifest.webmanifest',
  './cestina-podstatna-jmena.html', './prirodopis-viry-bakterie.html', './prirodopis-bunka.html', './prirodopis-planeta-zeme.html', './matematika-diktat.html', './anglictina.html',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './font-lexend-latin.woff2', './font-lexend-latin-ext.woff2', './font-rubik-latin.woff2', './font-rubik-latin-ext.woff2', './font-pixel.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // maže jen vlastní staré verze (fanda-…), Dančiny cache nechává být
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fanda-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, {cache: 'no-store'}).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
