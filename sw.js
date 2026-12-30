/* Offline működés: telepítéskor minden fájlt eltesz, utána mindig a telefonról tölt.
   Ha bármelyik fájl változik, emeld meg a VERZIO számát. */
const VERZIO = 'morcos-3';
const FILES = ['./', 'index.html', 'style.css', 'cat.css', 'engine.js', 'cat.js', 'app.js', 'worker.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
addEventListener('install', e => e.waitUntil(caches.open(VERZIO).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('morcos-') && x !== VERZIO).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(caches.open(VERZIO).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
