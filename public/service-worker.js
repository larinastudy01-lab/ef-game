// Retirement worker for older EF deployments. No fetch handler, no cache or
// database deletion, no clients.claim() and no forced navigation of active tests.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.registration.unregister()));
