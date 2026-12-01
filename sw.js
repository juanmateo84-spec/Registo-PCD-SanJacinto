/* Service worker — permite abrir la app sin internet (con los últimos datos guardados). */
var CACHE = 'pcd-sanjacinto-v4';
var CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var LIBS = /cdn\.jsdelivr\.net|unpkg\.com|cdn\.sheetjs\.com|fonts\.(googleapis|gstatic)\.com/;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // Página propia: primero internet (para tener la versión nueva); sin internet, la guardada.
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(function (r) {
      var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    }));
    return;
  }
  // Librerías (gráficos, mapa, Excel, fuentes): guardadas después de la primera visita.
  if (LIBS.test(url.hostname)) {
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (n) { var cp = n.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); return n; });
    }));
  }
  // Google Sheets, mapas y el registro de preguntas siempre van por internet.
});
