// Minimal service worker: makes the app installable, caches nothing.
// No fetch handler on purpose: streams and deploys go straight to the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
