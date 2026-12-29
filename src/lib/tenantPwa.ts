import { Tenant, ThemePresetId } from '@/src/types/contracts';
import { CATEGORY_DECOR_MAP, isValidHexColor } from './categoryDecor';
import { isSafeImageSrc } from '@/src/components/ui/SafeImage';

export interface TenantManifestPayload {
  id: string;
  name: string;
  short_name: string;
  description: string;
  start_url: string;
  scope: string;
  display: 'standalone';
  orientation: 'portrait';
  dir: 'rtl';
  lang: 'fa';
  theme_color: string;
  background_color: string;
  icons: {
    src: string;
    sizes: string;
    type: string;
    purpose: 'any' | 'maskable';
  }[];
}

export function formatShortAppName(rawName: string): string {
  const cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= 12) return cleaned || 'کی خالیه';
  return `${cleaned.slice(0, 11).trim()}…`;
}

export function resolveTenantThemeHex(
  tenant: Pick<Tenant, 'accentOverride' | 'themePresetOverride'>,
  fallbackPreset?: ThemePresetId,
): string {
  if (isValidHexColor(tenant.accentOverride)) {
    return tenant.accentOverride.trim();
  }
  const preset = tenant.themePresetOverride ?? fallbackPreset ?? 'neutral';
  return CATEGORY_DECOR_MAP[preset]?.recommendedHex ?? '#0f766e';
}

export const TENANT_MANIFEST_CACHE_NAME = 'keykhalie-tenant-manifests-v1';

export function sanitizeManifestSlug(rawSlug: string): string {
  return rawSlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getTenantManifestPath(slug: string): string {
  const clean = sanitizeManifestSlug(slug);
  return clean ? `/kk-manifest/${clean}.webmanifest` : '/manifest.webmanifest';
}

export function getAppScopeKey(tenantSlug?: string): string {
  if (!tenantSlug) return 'platform';
  const clean = sanitizeManifestSlug(tenantSlug);
  return clean ? `tenant:${clean}` : 'platform';
}

/**
 * Builds an independent Web App Manifest specifically scoped to a single business
 * (`slug.keykhalie.ir` on wildcard subdomain OR `/business/:slug` on main host)
 * so customers can install that business directly onto Android / iOS / Desktop home screens
 * with an isolated scope that never collides with the main KeyKhalie platform app.
 */
export function buildTenantManifest(options: {
  tenant: Tenant;
  categoryName?: string;
  fallbackPreset?: ThemePresetId;
  origin?: string;
  isDedicatedSubdomain?: boolean;
}): TenantManifestPayload {
  const {
    tenant,
    categoryName,
    fallbackPreset,
    origin = '',
    isDedicatedSubdomain = false,
  } = options;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const toAbs = (path: string) => (cleanOrigin ? `${cleanOrigin}${path}` : path);

  const cleanSlug = sanitizeManifestSlug(tenant.slug) || tenant.slug;
  const startUrl = isDedicatedSubdomain ? '/' : `/business/${cleanSlug}`;
  const isolatedScope = isDedicatedSubdomain ? '/' : `/business/${cleanSlug}`;
  const themeHex = resolveTenantThemeHex(tenant, fallbackPreset);
  const descParts = [
    tenant.tagline?.trim(),
    categoryName ? `رزرو آنلاین نوبت ${categoryName}` : undefined,
    tenant.city ? `${tenant.city}${tenant.neighborhood ? ` · ${tenant.neighborhood}` : ''}` : undefined,
  ].filter(Boolean);

  return {
    id: startUrl,
    name: `${tenant.name} | رزرو آنلاین نوبت`,
    short_name: formatShortAppName(tenant.name),
    description: descParts.join(' — ') || `اپلیکیشن اختصاصی نوبت‌گیری ${tenant.name}`,
    start_url: startUrl,
    scope: isolatedScope,
    display: 'standalone',
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'fa',
    theme_color: themeHex,
    background_color: '#ebeff6',
    icons: [
      {
        src: toAbs('/pwa-192x192.png'),
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: toAbs('/pwa-512x512.png'),
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: toAbs('/pwa-maskable-512x512.png'),
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

/**
 * Persists the tenant manifest into browser Cache Storage & active Service Worker
 * under `/kk-manifest/:slug.webmanifest` so mobile Chrome / WebAPK receives a genuine
 * same-origin HTTP `application/manifest+json` file (instead of an ignored data: URI).
 */
export async function cacheTenantManifestResponse(
  slug: string,
  manifest: TenantManifestPayload,
): Promise<string> {
  const manifestPath = getTenantManifestPath(slug);
  if (typeof window === 'undefined' || !manifestPath.startsWith('/kk-manifest/')) {
    return manifestPath;
  }

  const jsonBody = JSON.stringify(manifest);

  if ('caches' in window) {
    try {
      const cache = await window.caches.open(TENANT_MANIFEST_CACHE_NAME);
      await cache.put(
        manifestPath,
        new Response(jsonBody, {
          status: 200,
          headers: {
            'Content-Type': 'application/manifest+json; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        }),
      );
    } catch {
      // Ignore cache quota or private-mode restrictions
    }
  }

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    try {
      navigator.serviceWorker.controller.postMessage({
        type: 'KK_CACHE_TENANT_MANIFEST',
        manifestPath,
        manifestJson: jsonBody,
      });
    } catch {
      // Non-fatal
    }
  }

  return manifestPath;
}

/**
 * Dynamically binds `<link rel="manifest">`, `theme-color`, `apple-mobile-web-app-title`,
 * and `apple-touch-icon` to the active business profile so installing the PWA creates a
 * standalone app icon & launch route dedicated strictly to this business.
 * Returns a cleanup callback restoring global KeyKhalie manifest metadata on leave.
 */
export function applyTenantPwaHead(options: {
  tenant: Tenant;
  categoryName?: string;
  fallbackPreset?: ThemePresetId;
}): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => undefined;
  }

  const host = window.location.hostname.toLowerCase();
  const isDedicatedSubdomain = host.startsWith(`${options.tenant.slug.toLowerCase()}.`);

  const manifest = buildTenantManifest({
    tenant: options.tenant,
    categoryName: options.categoryName,
    fallbackPreset: options.fallbackPreset,
    origin: window.location.origin,
    isDedicatedSubdomain,
  });

  const manifestPath = getTenantManifestPath(options.tenant.slug);
  void cacheTenantManifestResponse(options.tenant.slug, manifest);

  const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const prevManifestHref = manifestLink?.getAttribute('href') ?? '/manifest.webmanifest';
  if (manifestLink) {
    manifestLink.setAttribute('href', manifestPath);
  }

  const appleTitleMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-title"]',
  );
  const prevAppleTitle = appleTitleMeta?.getAttribute('content') ?? 'کی خالیه';
  if (appleTitleMeta) {
    appleTitleMeta.setAttribute('content', manifest.short_name);
  }

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const prevThemeColor = themeMeta?.getAttribute('content') ?? '#0f766e';
  if (themeMeta) {
    themeMeta.setAttribute('content', manifest.theme_color);
  }

  const appleIconLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  const prevAppleIcon = appleIconLink?.getAttribute('href') ?? '/apple-touch-icon.png';
  if (
    appleIconLink &&
    options.tenant.logoImage &&
    isSafeImageSrc(options.tenant.logoImage)
  ) {
    appleIconLink.setAttribute('href', options.tenant.logoImage);
  }

  return () => {
    if (manifestLink) manifestLink.setAttribute('href', prevManifestHref);
    if (appleTitleMeta) appleTitleMeta.setAttribute('content', prevAppleTitle);
    if (themeMeta) themeMeta.setAttribute('content', prevThemeColor);
    if (appleIconLink) appleIconLink.setAttribute('href', prevAppleIcon);
  };
}
