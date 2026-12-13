/*
 * Service worker for system notifications only (#69). Android Chrome cannot show a notification with
 * `new Notification()` from a page ("Illegal constructor"); it needs a service worker registration.
 * This worker caches nothing and does not touch network requests, so the app always loads fresh.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Clicking a notification brings the app to the front, or opens it if no window is open.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) if ("focus" in w) return w.focus();
      return self.clients.openWindow("/");
    }),
  );
});
