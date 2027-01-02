// DudhWala service worker — push notifications only (order & delivery updates).
// No fetch caching, so pages always load fresh from the network.
self.addEventListener('install', function (event) { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {
    data = { title: 'DudhWala', body: event.data ? event.data.text() : '' };
  }
  var title = data.title || 'DudhWala';
  var options = {
    body: data.body || '',
    icon: data.icon || '/cow-milk.jpg',
    badge: data.badge || '/cow-milk.jpg',
    tag: data.tag || 'dudhwala-update',
    data: { url: data.url || '/orders.html' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/orders.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (var i = 0; i < clients.length; i++) {
        if ('focus' in clients[i]) {
          if ('navigate' in clients[i]) clients[i].navigate(url);
          return clients[i].focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
