/* Service worker: offline shell and cached cover art. */
const VERSION = "v1";
const SHELL_CACHE = `music-shell-${VERSION}`;
const COVER_CACHE = `music-covers-${VERSION}`;

const SHELL_FILES = ["/offline", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_FILES)).catch(() => undefined).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== SHELL_CACHE && key !== COVER_CACHE).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

function isCoverRequest(url) {
  if (url.pathname.startsWith("/covers/") || url.pathname.startsWith("/api/files/covers/")) return true;
  if (url.pathname === "/_next/image") {
    const target = url.searchParams.get("url") || "";
    return target.startsWith("/covers/") || target.startsWith("/api/files/covers/");
  }
  return false;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages: network first, offline shell when the network is down.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        const offline = await cache.match("/offline");
        if (offline) return offline;
        return new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      })
    );
    return;
  }

  // Covers and app icons: cache first, then network.
  if (isCoverRequest(url) || url.pathname.startsWith("/icons/")) {
    const cacheName = isCoverRequest(url) ? COVER_CACHE : SHELL_CACHE;
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh.ok) cache.put(request, fresh.clone()).catch(() => undefined);
          return fresh;
        } catch {
          return new Response("", { status: 504 });
        }
      })()
    );
  }
});
