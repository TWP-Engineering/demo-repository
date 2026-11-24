// TWP driver app service worker (registered by
// src/components/service-worker-registration.tsx, production only).
//
// 1. Keeps the driver app (/driverinterface) and the checklist (/checklist)
//    usable with no signal: both pages and the files they need are saved on
//    the phone, refreshed from the network whenever there is one.
// 2. Sends driver app submissions (checklists and the other forms) queued in
//    the outbox via background sync (Android / Chrome only - iPhones send
//    from the open app instead).
//
// Only the public driver pages are cached - never the staff dashboard.

// Bump to drop everything cached by older versions on the next activation.
const CACHE = "twp-driver-app-v1";
const OFFLINE_PAGES = ["/driverinterface", "/checklist"];
const OFFLINE_FILES = [
  "/twp-safari-checklist.pdf",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-icon.png",
  "/driverinterface/icon.png",
  "/driverinterface/apple-icon.png",
  "/twp-fleet-overview-vehicle.png",
  "/twp-checklist-vehicle.png",
  "/log-tyres-icon.png",
];
const PAGE_TIMEOUT_MS = 6000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(OFFLINE_FILES.map((file) => cache.add(file).catch(() => {})));
      for (const page of OFFLINE_PAGES) await cachePageWithAssets(cache, page).catch(() => {});
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

// Saves a page plus the JS/CSS it references, so it can start with no signal
// even if it has never been opened since this worker was installed.
async function cachePageWithAssets(cache, page) {
  const response = await fetch(page, { cache: "no-store" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(page, response);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\s\\)]+/g) || []);
  await Promise.all(
    [...assets].map(async (asset) => {
      if (!(await cache.match(asset))) await cache.add(asset).catch(() => {});
    })
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build output is content-hashed, so a cached copy never goes stale.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate" && OFFLINE_PAGES.includes(url.pathname)) {
    event.respondWith(pageNetworkFirst(request, url.pathname));
    return;
  }
  if (url.pathname === "/_next/image") {
    event.respondWith(imageWithFallback(request, url));
    return;
  }
  if (OFFLINE_FILES.includes(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
  // Anything else - including Next's in-app navigation data requests - goes
  // straight to the network. When those fail offline, Next falls back to a
  // full page load, which pageNetworkFirst serves from the cache.
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

// Fresh page when there's signal (cached for later), saved page when not - or
// when the signal is too weak to answer in time.
async function pageNetworkFirst(request, page) {
  const cache = await caches.open(CACHE);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), PAGE_TIMEOUT_MS)),
    ]);
    if (response.ok) {
      await cache.put(page, response.clone());
      return response;
    }
  } catch {
    // Offline or too slow - fall through to the saved copy.
  }
  const saved = await cache.match(page, { ignoreVary: true });
  return saved || offlineFallback();
}

function offlineFallback() {
  return new Response(
    "<!doctype html><meta name=viewport content='width=device-width'><title>Offline</title>" +
      "<body style='font-family:sans-serif;padding:2rem;text-align:center'>" +
      "<h1>No network</h1><p>This page hasn't been saved on this phone yet. " +
      "Open the driver app once with signal so it can be used offline.</p></body>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  const refresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return hit || (await refresh) || Response.error();
}

// Optimised images: cached once seen; offline and never seen, fall back to the
// original file from public/ (saved at install).
async function imageWithFallback(request, url) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) return hit;
    const original = url.searchParams.get("url");
    return (original && (await cache.match(original))) || Response.error();
  }
}

// ---------------------------------------------------------------------------
// Outbox background sync. Mirrors src/lib/driver-app-outbox.ts (same
// IndexedDB database/store and record format) - keep both in sync.

const DB_NAME = "twp-driver-app";
const STORE = "checklist-outbox";
const SYNC_TAG = "checklist-outbox";
const OUTBOX_CHANGED = "checklist-outbox-changed";

self.addEventListener("sync", (event) => {
  if (event.tag === SYNC_TAG) event.waitUntil(flushOutbox());
});

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function storeRequest(db, mode, run) {
  return new Promise((resolve, reject) => {
    const request = run(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function flushOutbox() {
  const db = await openDb();
  let changed = false;
  try {
    const records = await storeRequest(db, "readonly", (store) => store.getAll());
    records.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    for (const record of records) {
      if (record.status !== "pending") continue;

      const body = new FormData();
      try {
        for (const [name, value] of record.entries) {
          if (typeof value === "string") body.append(name, value);
          else body.append(name, value, value.name);
        }
      } catch {
        // One unreadable record must not hold up the ones queued behind it.
        continue;
      }
      // Throws when offline; rejecting the sync makes the browser retry later.
      // Records saved before other forms joined the outbox have no endpoint.
      const response = await fetch(record.endpoint || "/api/checklists", { method: "POST", body });

      if (response.ok) {
        await storeRequest(db, "readwrite", (store) => store.delete(record.id));
        changed = true;
      } else if (response.status === 422) {
        const { error } = await response.json().catch(() => ({}));
        await storeRequest(db, "readwrite", (store) =>
          store.put({ ...record, status: "attention", error: error || "It was rejected." })
        );
        changed = true;
      } else {
        throw new Error(`Checklist send failed with ${response.status}; retry later.`);
      }
    }
  } finally {
    db.close();
    if (changed) {
      for (const client of await self.clients.matchAll()) client.postMessage(OUTBOX_CHANGED);
    }
  }
}
