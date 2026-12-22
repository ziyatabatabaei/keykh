import crypto from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'kk_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const FALLBACK_DEV_SECRET = crypto.randomBytes(32).toString('hex');

function getCookieSecret(): string {
  const configured = process.env.AUTH_COOKIE_SECRET || '';
  if (configured.length >= 24) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_COOKIE_SECRET must be set to at least 24 characters in production.');
  }
  return FALLBACK_DEV_SECRET;
}

export interface SessionPayload {
  userId: string;
  role: 'customer' | 'manager' | 'admin';
  tenantId?: string;
  exp: number;
}

export function createSessionToken(input: Omit<SessionPayload, 'exp'>): string {
  const payload: SessionPayload = {
    ...input,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigHex = crypto
    .createHmac('sha256', getCookieSecret())
    .update(payloadB64)
    .digest('hex');
  return `${payloadB64}.${sigHex}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigHex] = parts;
  if (!payloadB64 || !sigHex) return null;

  const expectedSig = crypto
    .createHmac('sha256', getCookieSecret())
    .update(payloadB64)
    .digest('hex');

  const a = Buffer.from(expectedSig, 'utf8');
  const b = Buffer.from(sigHex, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (!parsed.userId || !parsed.role || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.role === 'customer' || parsed.role === 'manager' || parsed.role === 'admin') {
      return {
        userId: String(parsed.userId),
        role: parsed.role,
        tenantId: parsed.tenantId ? String(parsed.tenantId) : undefined,
        exp: Number(parsed.exp),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: NextRequest): SessionPayload | null {
  return verifySessionToken(req.cookies.get(SESSION_COOKIE_NAME)?.value);
}

export function attachSessionCookie(res: NextResponse, payload: Omit<SessionPayload, 'exp'>): void {
  const token = createSessionToken(payload);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
