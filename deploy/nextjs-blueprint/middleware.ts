import { NextRequest, NextResponse } from 'next/server';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();
const RESERVED_SUBDOMAINS = new Set(['www', 'kk', 'api', 'admin', 'mail', 'cdn']);

function resolveCustomDomainSlug(host: string): string | null {
  const raw = process.env.NEXT_PUBLIC_CUSTOM_DOMAIN_MAP;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    const slug = parsed?.[host];
    return typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug) ? slug : null;
  } catch {
    return null;
  }
}

/**
 * Multi-Tenant Wildcard Subdomain & Custom Domain Middleware (`username.keykhalie.ir` or `nobat.brand.ir` -> `/business/username`).
 * Preserves SEO subdirectory URLs (`/about`, `/contact`, `/businesses/:cat`, `/page/:slug`).
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const hostHeader = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(':')[0]
    .toLowerCase();

  const customSlug = hostHeader ? resolveCustomDomainSlug(hostHeader) : null;
  if (customSlug) {
    if (pathname === '/manifest.webmanifest') {
      const manifestUrl = req.nextUrl.clone();
      manifestUrl.pathname = `/api/manifest/${customSlug}`;
      return NextResponse.rewrite(manifestUrl);
    }
    if (pathname === '/' || pathname === '') {
      const rewriteUrl = req.nextUrl.clone();
      rewriteUrl.pathname = `/business/${customSlug}`;
      return NextResponse.rewrite(rewriteUrl);
    }
  }

  if (hostHeader && hostHeader !== ROOT_DOMAIN && hostHeader.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = hostHeader.slice(0, -(ROOT_DOMAIN.length + 1));
    if (sub && !RESERVED_SUBDOMAINS.has(sub) && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(sub)) {
      if (pathname === '/manifest.webmanifest') {
        const manifestUrl = req.nextUrl.clone();
        manifestUrl.pathname = `/api/manifest/${sub}`;
        return NextResponse.rewrite(manifestUrl);
      }
      if (pathname === '/' || pathname === '') {
        const rewriteUrl = req.nextUrl.clone();
        rewriteUrl.pathname = `/business/${sub}`;
        return NextResponse.rewrite(rewriteUrl);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
