/*
 * Music Universe — Service Worker / PWA cache
 * Version: 71
 *
 * Cache strategies:
 *   1) App shell       -> precache during installation
 *   2) Same-origin UI  -> stale-while-revalidate (fast cached response + refresh)
 *   3) Page navigation -> network-first, then cached page / index.html offline fallback
 *   4) YouTube artwork -> cache-first, limited to 250 images
 *   5) Fonts / CDN     -> cache-first
 *   6) APIs, Firebase, YouTube player/media -> network only; never cached here
 */

const VERSION = 'v78';
const CACHE_PREFIX = 'mu-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-${VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${VERSION}`;
const IMAGE_CACHE = `${CACHE_PREFIX}images-${VERSION}`;
const FONT_CACHE = `${CACHE_PREFIX}fonts-${VERSION}`;
const CDN_CACHE = `${CACHE_PREFIX}cdn-${VERSION}`;

// Required files for the application shell. These are cached on SW installation.
const APP_SHELL = [
  '/',
  '/index.html',
  '/features.js',
  '/background.js',
  '/stats.js',
  '/plus.js',
  '/extras.js',
  '/music-universe-2026.js',
  '/social-plus.js',
  '/ui-dialogs.js',
  '/playback-nav.js',
  '/legal-i18n.js',
  '/push.js',
  '/chess-engine.js',
  '/chess.js',
  '/smart-playlists.js',
  '/mini-wrapped.js',
  '/quiz.js',
  '/terms.html',
  '/privacy.html',
  '/copyright.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/favicon.ico'
];

// Firebase config is intentionally supplied separately from the main project ZIP.
// When it is deployed beside index.html, it is cached too; if absent, installation continues.
const OPTIONAL_SHELL = ['/firebase-config.js'];

// Small set of libraries needed for the shell to work while offline.
const CDN_LIBRARIES = [
  'https://cdn.jsdelivr.net/npm/dexie@3.2.4/dist/dexie.min.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js'
];

const MAX_IMAGE_ENTRIES = 250;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);

    // Pre-cache core files. A single missing/failed resource must not abort SW installation.
    await Promise.allSettled(APP_SHELL.map(async path => {
      try {
        const response = await fetch(new Request(path, { cache: 'reload', signal: AbortSignal.timeout(10000) }));
        if (isCacheable(response, path === '/' || path.endsWith('.html'))) await shell.put(path, response.clone());
        else console.warn('[SW] Shell resource not cached:', path, response.status);
      } catch (error) {
        console.warn('[SW] Shell resource unavailable:', path, error?.message || error);
      }
    }));

    // This file is optional because it is delivered as a separate configuration file.
    await Promise.allSettled(OPTIONAL_SHELL.map(async path => {
      try {
        const response = await fetch(new Request(path, { cache: 'reload', signal: AbortSignal.timeout(10000) }));
        if (isCacheable(response)) await shell.put(path, response.clone());
      } catch (_) {
        // No Firebase config in the deployment: local/offline music features still work.
      }
    }));

    await precacheCdnLibraries();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Remove only old Music Universe caches; leave unrelated origin caches untouched.
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && ![
        SHELL_CACHE, RUNTIME_CACHE, IMAGE_CACHE, FONT_CACHE, CDN_CACHE
      ].includes(name))
      .map(name => caches.delete(name)));

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never cache API calls, service worker source, or live/auth/media traffic.
  if (url.origin === self.location.origin) {
    if (url.pathname === '/sw.js' || url.pathname.startsWith('/api/')) return;
    if (request.headers.has('authorization') || request.headers.has('range')) return;

    if (request.mode === 'navigate') {
      event.respondWith(networkFirstNavigation(request));
      return;
    }

    event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE, event));
    return;
  }

  // YouTube thumbnail images are the sole cached exception under YouTube hosts.
  // Check them before the live-YouTube exclusion below so img.youtube.com is cacheable too.
  if (url.hostname === 'i.ytimg.com' || url.hostname === 'img.youtube.com') {
    // CORS-mode requests (canvas exports such as Wrapped PNGs) must reach the network: the cache holds opaque
    // no-cors copies of the same URLs, and serving one of those to a CORS request makes the image fail to load.
    if (request.mode === 'cors') return;
    event.respondWith(cacheFirst(request, IMAGE_CACHE, MAX_IMAGE_ENTRIES));
    return;
  }

  // Firebase, Google APIs, ads, and YouTube playback must always use the network.
  if (isLiveOrSensitiveHost(url)) return;

  // Fonts and known static library CDNs: cache-first.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, FONT_CACHE, 80));
    return;
  }

  if (url.hostname === 'cdn.jsdelivr.net' ||
      url.hostname === 'cdnjs.cloudflare.com' ||
      url.hostname === 'www.gstatic.com') {
    event.respondWith(cacheFirst(request, CDN_CACHE, 100));
  }
  // All other external hosts are network-only by design.
});

function isLiveOrSensitiveHost(url) {
  const host = url.hostname.toLowerCase();
  // Google Fonts are static assets and may use the font cache below.
  if (host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com') return false;
  return host.includes('firebaseio.com') ||
    host.includes('firebase.google.com') ||
    host.includes('googleapis.com') ||
    host === 'google.com' || host.endsWith('.google.com') ||
    host.includes('doubleclick.net') ||
    host.includes('googleadservices.com') ||
    host.includes('googlevideo.com') ||
    host === 'youtube.com' || host.endsWith('.youtube.com');
}

function isCacheable(response, allowHtml = false) {
  if (!response || !response.ok || response.status !== 200) return false;
  const control = response.headers.get('Cache-Control') || '';
  const contentType = response.headers.get('Content-Type') || '';
  // A Vercel SPA fallback can return index.html with HTTP 200 for a missing .js/.json file.
  // Allow HTML only for known document/navigation requests, never for script/style/image assets.
  const isHtml = /^text\/html(?:;|$)/i.test(contentType.trim());
  return !/no-store|private/i.test(control) && (allowHtml || !isHtml);
}

async function precacheCdnLibraries() {
  const cache = await caches.open(CDN_CACHE);
  await Promise.allSettled(CDN_LIBRARIES.map(async url => {
    if (await cache.match(url)) return;
    try {
      const response = await fetch(url, { mode: 'cors', cache: 'reload', signal: AbortSignal.timeout(8000) });
      if (isCacheable(response) || response.type === 'opaque') {
        await cache.put(url, response.clone());
      }
    } catch (error) {
      console.warn('[SW] CDN library not cached:', url, error?.message || error);
    }
  }));
}

// Cache-first: return saved content immediately; fetch and store only on cache miss.
async function cacheFirst(request, cacheName, maxEntries = 100) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (isCacheable(response) || response.type === 'opaque') {
      await cache.put(request, response.clone());
      await trimCache(cache, maxEntries);
    }
    return response;
  } catch (_) {
    return new Response('', { status: 503, statusText: 'Offline and not cached' });
  }
}

// Stale-while-revalidate: show the cached file immediately and refresh it in the background.
async function staleWhileRevalidate(request, cacheName, event) {
  const cachePromise = caches.open(cacheName);
  const refresh = cachePromise.then(async cache => {
    const response = await fetch(request);
    if (isCacheable(response)) {
      await cache.put(request, response.clone());
      await trimCache(cache, 200);
    }
    return response;
  }).catch(() => null);

  // Register background work synchronously while the fetch event is still extendable.
  if (event && typeof event.waitUntil === 'function') {
    try { event.waitUntil(refresh.catch(() => {})); } catch (_) {}
  }

  const cache = await cachePromise;
  const cached = await cache.match(request);
  if (cached) return cached;

  return (await refresh) || new Response('', {
    status: 503,
    statusText: 'Offline and not cached'
  });
}

// Network-first for page navigation: try the latest page, then use offline copies.
async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (isCacheable(response, true)) {
      await cache.put(request, response.clone());
      // Keep the SPA entry point available as a universal offline fallback.
      if (new URL(request.url).pathname === '/') {
        await cache.put('/index.html', response.clone());
      }
    }
    return response;
  } catch (_) {
    const path = new URL(request.url).pathname;
    const legalAlias = ({ '/terms': '/terms.html', '/privacy': '/privacy.html', '/copyright': '/copyright.html' })[path];
    return (await cache.match(request)) ||
      (legalAlias ? await cache.match(legalAlias) : null) ||
      (await cache.match('/index.html')) ||
      new Response('<!doctype html><title>Offline</title><h1>Offline</h1><p>Music Universe is unavailable until a connection returns.</p>', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
  }
}

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map(key => cache.delete(key)));
}

// The app can pre-cache a short set of thumbnails after it starts.
self.addEventListener('message', event => {
  const data = event.data || {};

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    event.waitUntil((async () => {
      const cache = await caches.open(IMAGE_CACHE);
      const safeUrls = data.urls.filter(value => {
        try {
          const url = new URL(value, self.location.origin);
          return url.protocol === 'https:' &&
            (url.hostname === 'i.ytimg.com' || url.hostname === 'img.youtube.com');
        } catch (_) {
          return false;
        }
      });

      await Promise.allSettled(safeUrls.map(async url => {
        if (await cache.match(url)) return;
        try {
          const response = await fetch(url, { mode: 'no-cors' });
          if (response.ok || response.type === 'opaque') await cache.put(url, response);
        } catch (_) {
          // Thumbnail pre-cache is optional; normal browsing can retry later.
        }
      }));
      await trimCache(cache, MAX_IMAGE_ENTRIES);
    })());
  }
});

/* ── Web Push (api/push.js): yeni mesaj / dostluq istəyi / şahmat / dostun dinləməsi ──
   Tətbiq açıq və fokusdadırsa bildiriş göstərilmir (səhifənin özündə artıq görünür).
   Mesaj bildirişində "Cavab ver" düyməsi var: Android-də düymənin içində mətn yazılır (type:'text'),
   mətn /api/push (action:'reply') ilə göndərilir; token (rt) serverdə imzalanıb, Firebase sessiyası lazım deyil.
   Mətn sahəsini dəstəkləməyən brauzerdə düymə söhbəti açır. */
self.addEventListener('push', event => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch (_) { try { p = { body: event.data.text() }; } catch (__) { p = {}; } }
  const title = String(p.title || 'Music Universe').slice(0, 80);
  const body = String(p.body || '').slice(0, 160);
  const rt = p.rt && typeof p.rt === 'object' && typeof p.rt.f === 'string' && typeof p.rt.t === 'string' && typeof p.rt.s === 'string' && typeof p.rt.e === 'number'
    ? { f: p.rt.f.slice(0, 128), t: p.rt.t.slice(0, 128), e: p.rt.e, s: p.rt.s.slice(0, 100) } : null;
  const actions = rt && Array.isArray(p.actions)
    ? p.actions.filter(a => a && a.action === 'reply').slice(0, 1).map(a => ({ action: 'reply', type: 'text', title: String(a.title || 'Reply').slice(0, 30), placeholder: String(a.placeholder || '').slice(0, 60) }))
    : [];
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (p.force !== true && wins.some(c => c.focused && c.visibilityState === 'visible')) return;      // force: yoxlama bildirişi tətbiq açıq olsa da göstərilir
    const opts = {
      body, tag: p.tag || 'mu', renotify: true,
      icon: '/icon-192.png', badge: '/icon-192.png',
      data: { url: typeof p.url === 'string' && p.url.startsWith('/') ? p.url : '/', uid: p.uid || '', kind: p.kind || '', rt, sent: String(p.sentText || '').slice(0, 60), title }
    };
    if (actions.length) opts.actions = actions;
    await self.registration.showNotification(title, opts);
  })());
});

self.addEventListener('notificationclick', event => {
  const n = event.notification, d = n.data || {};
  // Bildirişin içindən cavab: mətn varsa serverə göndər, yoxsa aşağıda söhbəti aç
  if (event.action === 'reply' && d.rt && typeof event.reply === 'string' && event.reply.trim()) {
    event.waitUntil((async () => {
      let ok = false;
      try {
        const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reply', rt: d.rt, text: event.reply.trim().slice(0, 500) }) });
        ok = r.ok;
      } catch (_) { ok = false; }
      if (ok) {
        // Android bildirişi "göndərilir" vəziyyətində saxlayır: eyni tag ilə təsdiq göstərib qısa müddətdən sonra bağlayırıq
        try {
          await self.registration.showNotification(d.title || 'Music Universe', { body: d.sent || '✓', tag: n.tag, silent: true, icon: '/icon-192.png', badge: '/icon-192.png', data: d });
          await new Promise(r => setTimeout(r, 2500));
          (await self.registration.getNotifications({ tag: n.tag })).forEach(x => x.close());
        } catch (_) {}
      } else {
        n.close();
        await self.clients.openWindow(d.url || '/');         // göndərmək alınmadı: söhbəti aç ki, istifadəçi əl ilə yaza bilsin
      }
    })());
    return;
  }
  n.close();
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if ('focus' in c) {
        await c.focus();
        if (d.kind === 'listen' && 'navigate' in c && d.url) { try { await c.navigate(d.url); return; } catch (_) { /* aşağıdakı mesaja düşür */ } }
        try { c.postMessage({ type: 'mu-open', url: d.url, uid: d.uid, kind: d.kind }); } catch (_) {}
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(d.url || '/');
  })());
});
