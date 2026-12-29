// Network first, cached copy when offline. Order data is never cached here.
var CACHE = 'hakoyatest-orders-v6';
var FILES = ['./', 'index.html', 'firebase-config.js', 'vendor/family-sync.js'];
self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(FILES); }).then(function() { return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(ks) {
    return Promise.all(ks.filter(function(k) { return k.indexOf('hakoyatest-orders-') === 0 && k !== CACHE; }).map(function(k) { return caches.delete(k); }));
  }).then(function() { return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function(r) {
    if (r.ok) { var copy = r.clone(); caches.open(CACHE).then(function(c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function() { return caches.match(e.request, {ignoreSearch: true}); }));
});
