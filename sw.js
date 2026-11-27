var V = 'atelier-velo-v3';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (e) {
  // 'reload' : on ignore la copie gardée par le navigateur (GitHub la garde jusqu'à 10 minutes).
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(FILES.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (!r.ok) throw new Error(u); return c.put(u, r); });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('atelier-velo-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // Seuls les fichiers de l'application sont gardés : jamais les échanges avec Google.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  // Réseau d'abord, en redemandant toujours à GitHub s'il existe une version plus récente.
  // Si le réseau ne répond pas en 4 secondes (ou hors connexion), on sert la copie gardée.
  var net = fetch(e.request.url, { cache: 'no-cache' }).then(function (r) {
    if (r && r.ok) { var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); }
    return r;
  });
  var late = new Promise(function (res) { setTimeout(function () { res(caches.match(e.request, { ignoreSearch: true })); }, 4000); });
  e.waitUntil(net.catch(function () {}));
  e.respondWith(Promise.race([net, late]).then(function (r) { return r || net; }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('./index.html'); });
  }));
});
