/* DDS Expo CRM: online-only service worker.
 * No fetch handler is registered, so authenticated pages and API responses
 * are never cached by this worker.
 */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
