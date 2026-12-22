import type { NextRequest } from 'next/server';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateStore = new Map<string, RateEntry>();

function isAllowedHost(hostname: string, requestHost: string): boolean {
  const host = hostname.toLowerCase();
  if (!host) return false;
  if (requestHost && host === requestHost) return true;
  if (host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`)) return true;
  if (process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1')) {
    return true;
  }
  return false;
}

/**
 * Strict CSRF / Origin verification for state-changing BFF requests.
 */
export function isSameOriginMutation(req: NextRequest): boolean {
  const fetchSite = (req.headers.get('sec-fetch-site') || '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return false;
  }

  const requestHost = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(':')[0]
    .toLowerCase();

  const origin = req.headers.get('origin');
  if (origin) {
    try {
      return isAllowedHost(new URL(origin).hostname, requestHost);
    } catch {
      return false;
    }
  }

  const referer = req.headers.get('referer');
  if (referer) {
    try {
      return isAllowedHost(new URL(referer).hostname, requestHost);
    } catch {
      return false;
    }
  }

  // Block cookie-authenticated browser mutations that omit both Origin and Referer.
  if (req.headers.get('cookie')) {
    return false;
  }

  return true;
}

/**
 * Extract client IP from reverse proxy headers.
 */
export function getClientIp(req: NextRequest): string {
  const realIp = (req.headers.get('x-real-ip') || '').trim();
  if (realIp) return realIp;
  const forwarded = (req.headers.get('x-forwarded-for') || '').split(',')[0]?.trim();
  return forwarded || 'unknown';
}

/**
 * In-memory sliding-window rate limiter for Next.js BFF routes.
 */
export function checkRateLimit(
  bucket: string,
  identifier: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const key = `${bucket}:${identifier.toLowerCase()}`;
  const entry = rateStore.get(key);

  if (!entry || now > entry.resetAt) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxAttempts) {
    return false;
  }

  entry.count += 1;
  return true;
}
