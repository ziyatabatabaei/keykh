import { NextRequest, NextResponse } from 'next/server';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');
const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();

interface BootstrapTenant {
  slug: string;
  name: string;
  tagline?: string;
  city?: string;
  neighborhood?: string;
  accentOverride?: string;
}

function shortAppName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  return clean.length <= 12 ? clean : `${clean.slice(0, 11).trim()}…`;
}

/**
 * Dynamic per-tenant Web App Manifest (`/api/manifest/[slug]`).
 * Enables installing `slug.keykhalie.ir` or `/business/slug` as an independent mobile/desktop app.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const cleanSlug = (slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');

  let tenant: BootstrapTenant | null = null;
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (res.ok) {
      const data = (await res.json()) as { tenants?: BootstrapTenant[] };
      tenant = (data.tenants ?? []).find((t) => t.slug.toLowerCase() === cleanSlug) ?? null;
    }
  } catch {
    tenant = null;
  }

  const hostHeader = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(':')[0]
    .toLowerCase();
  const onSubdomain = Boolean(cleanSlug && hostHeader === `${cleanSlug}.${ROOT_DOMAIN}`);

  const appTitle = tenant?.name ? `${tenant.name} | رزرو آنلاین نوبت` : 'کی خالیه';
  const shortName = tenant?.name ? shortAppName(tenant.name) : 'کی خالیه';
  const themeColor =
    tenant?.accentOverride && /^#[0-9a-fA-F]{6}$/.test(tenant.accentOverride)
      ? tenant.accentOverride
      : '#0f766e';
  const startUrl = onSubdomain ? '/' : `/business/${cleanSlug}`;

  const manifest = {
    id: startUrl,
    name: appTitle,
    short_name: shortName,
    description: tenant?.tagline
      ? `${tenant.tagline} — رزرو آنلاین نوبت ${tenant.name}`
      : 'اپلیکیشن اختصاصی رزرو آنلاین نوبت',
    start_url: startUrl,
    scope: startUrl,
    display: 'standalone',
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'fa',
    theme_color: themeColor,
    background_color: '#ebeff6',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
}
