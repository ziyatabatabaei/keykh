import { NextRequest, NextResponse } from 'next/server';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();
const RESERVED_SUBDOMAINS = new Set(['www', 'kk', 'api', 'admin', 'mail', 'cdn']);

/**
 * Multi-Tenant Wildcard Subdomain Middleware (`username.keykhalie.ir` -> `/business/username`).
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
