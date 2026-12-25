const SHELL_CACHE = 'alisha-shell-v10';
const DATA_CACHE = 'alisha-data-v10';

const APP_SHELL = [
  '/',
  '/salah/',
  '/quran/',
  '/qiraat/',
  '/masail/',
  '/dhikr/',
  '/duas/',
  '/hadith/',
  '/names/',
  '/calendar/',
  '/topics/',
  '/knowledge/',
  '/purity/',
  '/tasks/',
  '/muhasabah/',
  '/sakinah/',
  '/progress/',
  '/settings/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/art/recitation.png',
  '/art/salah.png',
  '/art/tasks.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => ![SHELL_CACHE, DATA_CACHE, 'alisha-quran-audio-v1'].includes(k))
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Offline audio stays cache-first if downloaded
  if (url.hostname === 'everyayah.com' || url.hostname === 'verses.quran.com') {
    event.respondWith(
      caches.open('alisha-quran-audio-v1').then(async (cache) => {
        const hit = await cache.match(req);
        return hit || fetch(req);
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Never cache or HTML-fallback binary APK downloads
  if (url.pathname.startsWith('/downloads/')) return;

  // Offline Qur'an/Tafsir/Hadith JSON: cache-first
  if (url.pathname.startsWith('/data/')) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const fresh = await fetch(req);
        if (fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      })
    );
    return;
  }

  // Pages & static assets: network-first with cache fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (req.mode === 'navigate' || url.pathname.startsWith('/_next/static/'))) {
          const clone = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/')))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/salah/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
