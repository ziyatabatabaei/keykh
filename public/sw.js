/* KeyKhalie Lightweight Service Worker (Vite & Next.js compatible)
 * - Caches app shell & static assets (fonts, icons, images, JS/CSS) for instant mobile loads
 * - Uses network-first for HTML navigations with cached shell fallback when offline
 * - Never caches private API mutations or /api/auth/* responses
 */
const CACHE_VERSION = 'keykhalie-v6';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const TENANT_MANIFEST_CACHE = 'keykhalie-tenant-manifests-v1';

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

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                !key.startsWith(CACHE_VERSION) && key !== TENANT_MANIFEST_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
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
      .then((cache) =>
        cache.put(
          manifestPath,
          new Response(manifestJson, {
            status: 200,
            headers: {
              'Content-Type': 'application/manifest+json; charset=utf-8',
              'Cache-Control': 'public, max-age=300',
            },
          }),
        ),
      )
      .catch(() => undefined),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept auth, backend API endpoints, or Vite dev-server internal modules
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/wp-json/') ||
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

  // Navigation requests: network-first with cached shell fallback + per-business manifest head binding
  if (request.mode === 'navigate') {
    const tenantNavMatch = url.pathname.match(/^\/business\/([a-z0-9-]+)\/?$/i);
    event.respondWith(
      (async () => {
        let baseResponse;
        try {
          baseResponse = await fetch(request, { cache: 'no-cache' });
          if (baseResponse && baseResponse.ok && !tenantNavMatch) {
            const copy = baseResponse.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put('/', copy)).catch(() => undefined);
          }
        } catch {
          baseResponse = await caches.match('/').then((cached) => cached || caches.match(request));
        }

        if (!baseResponse || !tenantNavMatch) {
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
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // Immutable self-hosted fonts: cache-first with background refresh
  if (url.pathname.startsWith('/fonts/') || /\.woff2$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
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
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request)),
    );
  }
});
