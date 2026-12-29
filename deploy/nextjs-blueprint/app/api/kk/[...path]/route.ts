import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '../../../../lib/session';
import { getClientIp, isSameOriginMutation } from '../../../../lib/requestSecurity';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');
const INTERNAL_SECRET = process.env.KK_INTERNAL_API_SECRET || '';
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB safety ceiling above WordPress 3 MB limit

const ALLOWED_FIRST_SEGMENTS = new Set([
  'health',
  'bootstrap',
  'plans',
  'categories',
  'feature-catalog',
  'articles',
  'article-comments',
  'pages',
  'menus',
  'site-config',
  'tenants',
  'services',
  'resources',
  'gallery',
  'media',
  'appointments',
  'reviews',
  'waitlist',
  'tickets',
  'contact-messages',
  'admin',
]);

const PRIVATE_GET_SEGMENTS = new Set([
  'appointments',
  'tickets',
  'contact-messages',
  'admin',
]);

const PRIVATE_TENANT_GET_SUBROUTES = new Set([
  'growth-snapshot',
  'wallet',
  'waitlist',
  'walk-in-queue',
  'members',
  'health',
]);

const ALLOWED_QUERY_PARAMS = new Set([
  'tenantId',
  'customerId',
  'slug',
  'category',
  'city',
  'date',
  'status',
  'page',
  'per_page',
  'limit',
  'search',
]);

function isAllowedStructuredRoute(segments: string[]): boolean {
  if (segments.length <= 3) {
    return segments[0] !== 'admin';
  }
  if (segments.length === 4) {
    if (
      segments[0] === 'admin' &&
      segments[1] === 'tenants' &&
      (segments[3] === 'branch-governance' || segments[3] === 'audit-logs')
    ) {
      return true;
    }
    if (segments[0] === 'tenants') {
      if (segments[2] === 'members') return true;
      if (segments[2] === 'wallet' && segments[3] === 'adjust') return true;
      if (segments[2] === 'sms-credits' && segments[3] === 'purchase') return true;
      if (segments[2] === 'waitlist' && segments[3] === 'auto-fill') return true;
      if (segments[2] === 'walk-in-queue' && segments[3] === 'public') return true;
    }
    return false;
  }
  if (segments.length === 5) {
    return (
      segments[0] === 'tenants' &&
      segments[2] === 'appointments' &&
      segments[4] === 'check-in'
    );
  }
  return false;
}

function validateRouteSegments(segments: string[]): string | null {
  if (!Array.isArray(segments) || segments.length === 0 || segments.length > 5) {
    return null;
  }
  if (!ALLOWED_FIRST_SEGMENTS.has(segments[0])) {
    return null;
  }
  for (const seg of segments) {
    if (!/^[a-zA-Z0-9_-]+$/.test(seg)) {
      return null;
    }
  }
  if (!isAllowedStructuredRoute(segments)) {
    return null;
  }
  return segments.join('/');
}

function buildSanitizedQuery(req: NextRequest): string {
  const safeParams = new URLSearchParams();
  req.nextUrl.searchParams.forEach((value, key) => {
    if (ALLOWED_QUERY_PARAMS.has(key)) {
      safeParams.append(key, value.slice(0, 200));
    }
  });
  const qs = safeParams.toString();
  return qs ? `?${qs}` : '';
}

async function proxyToWordPress(req: NextRequest, segments: string[]) {
  const safePath = validateRouteSegments(segments);
  if (!safePath) {
    return NextResponse.json({ error: 'Invalid API route' }, { status: 400 });
  }

  const isMutation = req.method !== 'GET' && req.method !== 'HEAD';
  if (isMutation && !isSameOriginMutation(req)) {
    return NextResponse.json({ error: 'Origin mismatch (CSRF blocked)' }, { status: 403 });
  }

  const isPublicWalkInQueue =
    !isMutation &&
    segments.length === 4 &&
    segments[0] === 'tenants' &&
    segments[2] === 'walk-in-queue' &&
    segments[3] === 'public';
  const isPrivateTenantSubroute =
    !isPublicWalkInQueue &&
    segments[0] === 'tenants' &&
    segments.length >= 3 &&
    PRIVATE_TENANT_GET_SUBROUTES.has(segments[2]);
  const isPrivateGet =
    !isMutation && (PRIVATE_GET_SEGMENTS.has(segments[0]) || isPrivateTenantSubroute);
  const isPublicMutation =
    req.method === 'POST' &&
    (safePath === 'contact-messages' || safePath === 'article-comments');

  const session = getSessionFromRequest(req);
  if ((isPrivateGet || (isMutation && !isPublicMutation)) && !session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const incomingContentType = req.headers.get('content-type') || '';
  const isMultipart = incomingContentType.toLowerCase().includes('multipart/form-data');

  if (isMutation) {
    const contentLen = Number(req.headers.get('content-length') || 0);
    if (contentLen > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'حجم درخواست بیش از حد مجاز است.' }, { status: 413 });
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (isMultipart) {
    headers['Content-Type'] = incomingContentType;
  } else if (isMutation) {
    headers['Content-Type'] = 'application/json';
  }

  if (INTERNAL_SECRET && INTERNAL_SECRET.length >= 24) {
    headers['X-KK-Internal-Secret'] = INTERNAL_SECRET;
    headers['X-KK-Client-IP'] = getClientIp(req);
  }

  if (session) {
    if (!INTERNAL_SECRET || INTERNAL_SECRET.length < 24) {
      return NextResponse.json({ error: 'Server integration secret missing' }, { status: 500 });
    }
    headers['X-KK-Actor-Id'] = session.userId;
    headers['X-KK-Actor-Role'] = session.role;
  }

  const query = buildSanitizedQuery(req);
  const targetUrl = `${WP_BASE_URL}/wp-json/kk/v1/${safePath}${query}`;

  let body: BodyInit | undefined;
  if (isMutation) {
    const rawBuf = await req.arrayBuffer();
    if (rawBuf.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'حجم درخواست بیش از حد مجاز است.' }, { status: 413 });
    }
    body = isMultipart ? rawBuf : Buffer.from(rawBuf).toString('utf8');
  }

  let wpRes: Response;
  try {
    wpRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'ارتباط با سرور اصلی برقرار نشد.' }, { status: 502 });
  }

  const text = await wpRes.text();
  return new NextResponse(text, {
    status: wpRes.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxyToWordPress(req, path);
}

export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxyToWordPress(req, path);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxyToWordPress(req, path);
}

export async function PUT(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxyToWordPress(req, path);
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxyToWordPress(req, path);
}
