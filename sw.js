/* ============================================================
   NAYZXY — Service Worker (sw.js)
   Cache app shell statis agar cepat & menampilkan status offline.
   ============================================================ */

const CACHE_NAME = "nayzxy-shell-v1";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./music.html",
  "./book.html",
  "./film.html",
  "./account.html",
  "./search.html",
  "./style.css",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) =>
      cached || fetch(event.request).catch(() => caches.match("./index.html"))
    )
  );
});
