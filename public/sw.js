/* KeyKhalie Lightweight Service Worker (Vite & Next.js compatible)
 * - Caches app shell & static assets (fonts, icons, images, JS/CSS) with strict cache caps
 * - Uses network-first for HTML navigations with guaranteed offline fallback
 * - Never intercepts APIs, Next.js RSC fetches, or caches private /panel/* routes
 */
const CACHE_VERSION = 'keykhalie-v6';
const CACHE_REV = 'r2';
const ACTIVE_CACHE_PREFIX = `${CACHE_VERSION}-${CACHE_REV}`;
const APP_SHELL_CACHE = `${ACTIVE_CACHE_PREFIX}-shell`;
const RUNTIME_CACHE = `${ACTIVE_CACHE_PREFIX}-runtime`;
const TENANT_MANIFEST_CACHE = 'keykhalie-tenant-manifests-v1';

const MAX_RUNTIME_CACHE_ENTRIES = 80;
const MAX_TENANT_MANIFEST_ENTRIES = 30;

const PRECACHE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

function buildFallbackTenantManifest(slug) {
  const cleanSlug = String(slug || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  const startUrl = `/business/${cleanSlug}`;
  const label = cleanSlug.replace(/-/g, ' ');
  return {
    id: startUrl,
    name: `${label} | رزرو آنلاین نوبت`,
    short_name: label.slice(0, 12) || 'کی خالیه',
    description: 'اپلیکیشن اختصاصی نوبت‌گیری کسب‌وکار در کی خالیه',
    start_url: startUrl,
    scope: startUrl,
    display: 'standalone',
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'fa',
    theme_color: '#0f766e',
    background_color: '#ebeff6',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isCacheableResponse(response) {
  if (!response || !response.ok) return false;
  if (response.type && response.type !== 'basic' && response.type !== 'default') {
    return false;
  }
  if (response.redirected) return false;
  const cacheControl =
    response.headers && typeof response.headers.get === 'function'
      ? String(response.headers.get('cache-control') || '').toLowerCase()
      : '';
  if (cacheControl.includes('no-store') || cacheControl.includes('private')) {
    return false;
  }
  return true;
}

function isPrivateNavigationPath(pathname) {
  return (
    pathname === '/panel' ||
    pathname.startsWith('/panel/') ||
    pathname === '/register-business' ||
    pathname.startsWith('/register-business/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/')
  );
}

function buildOfflineFallbackResponse() {
  const html =
    '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>اتصال آفلاین | کی خالیه</title></head><body style="font-family:system-ui,sans-serif;background:#ebeff6;color:#0f172a;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;margin:0;text-align:center"><main style="max-width:400px;background:#fff;border:1px solid rgba(15,23,42,.14);border-radius:16px;padding:24px"><h1 style="font-size:18px;margin:0 0 8px">اتصال اینترنت برقرار نیست</h1><p style="font-size:13px;line-height:1.7;color:#475569;margin:0 0 16px">نسخه آفلاین این صفحه در کش مرورگر پیدا نشد. پس از برقراری اینترنت دوباره تلاش کنید.</p><a href="/" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;font-size:13px;font-weight:700;padding:10px 18px;border-radius:10px">بازگشت به صفحه اصلی</a></main></body></html>';
  return new Response(html, {
    status: 503,
    statusText: 'Offline',
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function trimCacheEntries(cache, maxEntries) {
  if (!cache || typeof cache.keys !== 'function' || maxEntries <= 0) return;
  const keys = await cache.keys();
  while (keys.length > maxEntries) {
    const oldest = keys.shift();
    if (oldest !== undefined) {
      await cache.delete(oldest);
    }
  }
}

async function putInCacheWithLimit(cacheName, key, response, maxEntries) {
  if (!isCacheableResponse(response)) return;
  const copy = response.clone();
  const cache = await caches.open(cacheName);
  await cache.put(key, copy);
  await trimCacheEntries(cache, maxEntries);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          PRECACHE_URLS.map((url) =>
            cache.add(url).catch(() => undefined),
          ),
        ),
      ),
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([APP_SHELL_CACHE, RUNTIME_CACHE, TENANT_MANIFEST_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() =>
        caches
          .open(TENANT_MANIFEST_CACHE)
          .then((cache) => trimCacheEntries(cache, MAX_TENANT_MANIFEST_ENTRIES))
          .catch(() => undefined),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === 'KK_SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type !== 'KK_CACHE_TENANT_MANIFEST') return;
  const manifestPath = typeof data.manifestPath === 'string' ? data.manifestPath : '';
  const manifestJson = typeof data.manifestJson === 'string' ? data.manifestJson : '';
  if (!/^\/kk-manifest\/[a-z0-9-]+\.webmanifest$/i.test(manifestPath) || !manifestJson) {
    return;
  }
  event.waitUntil(
    caches
      .open(TENANT_MANIFEST_CACHE)
      .then(async (cache) => {
        await cache.put(
          manifestPath,
          new Response(manifestJson, {
            status: 200,
            headers: {
              'Content-Type': 'application/manifest+json; charset=utf-8',
              'Cache-Control': 'public, max-age=300',
            },
          }),
        );
        await trimCacheEntries(cache, MAX_TENANT_MANIFEST_ENTRIES);
      })
      .catch(() => undefined),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const reqHeaders = request.headers;
  const hasHeader = (name, expected) => {
    if (!reqHeaders || typeof reqHeaders.get !== 'function') return false;
    const val = reqHeaders.get(name);
    if (expected === undefined) return Boolean(val);
    return val === expected;
  };

  // Never intercept auth, backend API endpoints, Next.js RSC/data payloads, SW script, or dev modules
  if (
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/wp-json/') ||
    url.pathname.startsWith('/wp-admin') ||
    url.pathname.startsWith('/wp-login') ||
    url.pathname.startsWith('/_next/data/') ||
    url.searchParams.has('_rsc') ||
    hasHeader('rsc', '1') ||
    hasHeader('next-router-prefetch', '1') ||
    hasHeader('x-nextjs-data', '1') ||
    hasHeader('authorization') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@vite/') ||
    url.pathname.startsWith('/@fs/') ||
    url.pathname.startsWith('/src/')
  ) {
    return;
  }

  // Per-business independent manifest endpoint (`/kk-manifest/:slug.webmanifest`)
  const manifestMatch = url.pathname.match(/^\/kk-manifest\/([a-z0-9-]+)\.webmanifest$/i);
  if (manifestMatch) {
    const slug = manifestMatch[1].toLowerCase();
    const cacheKey = `/kk-manifest/${slug}.webmanifest`;
    event.respondWith(
      caches.open(TENANT_MANIFEST_CACHE).then(async (cache) => {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        return new Response(JSON.stringify(buildFallbackTenantManifest(slug)), {
          status: 200,
          headers: {
            'Content-Type': 'application/manifest+json; charset=utf-8',
            'Cache-Control': 'public, max-age=120',
          },
        });
      }),
    );
    return;
  }

  // Navigation requests: network-first with strict route isolation & guaranteed fallback
  if (request.mode === 'navigate') {
    const isPrivateNav = isPrivateNavigationPath(url.pathname);
    const tenantNavMatch = url.pathname.match(/^\/business\/([a-z0-9-]+)\/?$/i);
    event.respondWith(
      (async () => {
        let baseResponse;
        try {
          baseResponse = await fetch(request, { cache: isPrivateNav ? 'no-store' : 'no-cache' });
          if (!isPrivateNav && isCacheableResponse(baseResponse)) {
            const contentType = String(baseResponse.headers.get('content-type') || '').toLowerCase();
            if (contentType.includes('text/html') || contentType === '') {
              if (url.pathname === '/') {
                void putInCacheWithLimit(APP_SHELL_CACHE, '/', baseResponse, 12).catch(
                  () => undefined,
                );
              } else if (!tenantNavMatch && url.pathname !== '/404') {
                void putInCacheWithLimit(RUNTIME_CACHE, request, baseResponse, MAX_RUNTIME_CACHE_ENTRIES).catch(
                  () => undefined,
                );
              }
            }
          }
        } catch {
          baseResponse = isPrivateNav
            ? await caches.match('/')
            : (await caches.match(request)) || (await caches.match('/'));
        }

        if (!baseResponse) {
          return buildOfflineFallbackResponse();
        }

        if (!tenantNavMatch || !baseResponse.ok) {
          return baseResponse;
        }

        const contentType = String(baseResponse.headers.get('content-type') || '').toLowerCase();
        if (contentType && !contentType.includes('text/html')) {
          return baseResponse;
        }

        try {
          const slug = tenantNavMatch[1].toLowerCase();
          const manifestPath = `/kk-manifest/${slug}.webmanifest`;
          const rawHtml = await baseResponse.text();
          let rewritten = rawHtml.replace(
            /(<link[^>]*rel=["']manifest["'][^>]*href=["'])[^"']*(["'][^>]*>)/i,
            `$1${manifestPath}$2`,
          );
          const manifestCache = await caches.open(TENANT_MANIFEST_CACHE);
          const cachedManifestResp = await manifestCache.match(manifestPath);
          if (cachedManifestResp) {
            const meta = await cachedManifestResp.json();
            if (meta && typeof meta.short_name === 'string') {
              const safeTitle = escapeHtmlAttr(meta.short_name);
              rewritten = rewritten.replace(
                /(<meta[^>]*name=["']apple-mobile-web-app-title["'][^>]*content=["'])[^"']*(["'][^>]*>)/i,
                `$1${safeTitle}$2`,
              );
            }
            if (meta && typeof meta.theme_color === 'string' && /^#[0-9a-fA-F]{6}$/.test(meta.theme_color)) {
              rewritten = rewritten.replace(
                /(<meta[^>]*name=["']theme-color["'][^>]*content=["'])[^"']*(["'][^>]*>)/i,
                `$1${meta.theme_color}$2`,
              );
            }
          }
          const headers = new Headers(baseResponse.headers);
          headers.delete('content-length');
          return new Response(rewritten, {
            status: baseResponse.status,
            statusText: baseResponse.statusText,
            headers,
          });
        } catch {
          return baseResponse;
        }
      })(),
    );
    return;
  }

  // JS/CSS bundles: network-first with cached fallback so UI updates show up immediately
  if (/\.(?:js|css)$/i.test(url.pathname) || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          void putInCacheWithLimit(RUNTIME_CACHE, request, response, MAX_RUNTIME_CACHE_ENTRIES).catch(
            () => undefined,
          );
          return response;
        })
        .catch(async () => (await caches.match(request)) || new Response('', { status: 504, statusText: 'Offline' })),
    );
    return;
  }

  // Immutable self-hosted fonts: cache-first with background refresh
  if (url.pathname.startsWith('/fonts/') || /\.woff2$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            void putInCacheWithLimit(RUNTIME_CACHE, request, response, MAX_RUNTIME_CACHE_ENTRIES).catch(
              () => undefined,
            );
            return response;
          })
          .catch(() => cached || new Response('', { status: 504, statusText: 'Offline' }));
        return cached || fetchPromise;
      }),
    );
    return;
  }

  // Images & icons: network-first with cached fallback so visual asset updates apply immediately on deploy
  const isImageAsset =
    url.pathname.startsWith('/images/') ||
    /\.(?:webp|png|jpg|jpeg|svg|ico)$/i.test(url.pathname);

  if (isImageAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          void putInCacheWithLimit(RUNTIME_CACHE, request, response, MAX_RUNTIME_CACHE_ENTRIES).catch(
            () => undefined,
          );
          return response;
        })
        .catch(async () => (await caches.match(request)) || new Response('', { status: 504, statusText: 'Offline' })),
    );
  }
});
