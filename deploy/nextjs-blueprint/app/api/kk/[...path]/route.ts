import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '../../../../lib/session';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');
const INTERNAL_SECRET = process.env.KK_INTERNAL_API_SECRET || '';
const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();

const ALLOWED_FIRST_SEGMENTS = new Set([
  'health',
  'bootstrap',
  'plans',
  'categories',
  'feature-catalog',
  'articles',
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
]);

const PRIVATE_GET_SEGMENTS = new Set([
  'appointments',
  'tickets',
  'contact-messages',
]);

function validateRouteSegments(segments: string[]): string | null {
  if (!Array.isArray(segments) || segments.length === 0 || segments.length > 3) {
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
  return segments.join('/');
}

function isSameOriginMutation(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // Non-browser curl/SSR call without Origin header
  try {
    const originHost = new URL(origin).hostname.toLowerCase();
    const requestHost = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
      .split(':')[0]
      .toLowerCase();
    if (originHost === requestHost) return true;
    if (originHost === ROOT_DOMAIN || originHost.endsWith(`.${ROOT_DOMAIN}`)) return true;
    return false;
  } catch {
    return false;
  }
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

  const isPrivateGet = !isMutation && PRIVATE_GET_SEGMENTS.has(segments[0]);
  const isPublicMutation =
    req.method === 'POST' && safePath === 'contact-messages';

  const session = getSessionFromRequest(req);
  if ((isPrivateGet || (isMutation && !isPublicMutation)) && !session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const incomingContentType = req.headers.get('content-type') || '';
  const isMultipart = incomingContentType.toLowerCase().includes('multipart/form-data');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (isMultipart) {
    headers['Content-Type'] = incomingContentType;
  } else if (isMutation) {
    headers['Content-Type'] = 'application/json';
  }

  if (session) {
    if (!INTERNAL_SECRET || INTERNAL_SECRET.length < 24) {
      return NextResponse.json({ error: 'Server integration secret missing' }, { status: 500 });
    }
    headers['X-KK-Internal-Secret'] = INTERNAL_SECRET;
    headers['X-KK-Actor-Id'] = session.userId;
    headers['X-KK-Actor-Role'] = session.role;
  }

  const query = req.nextUrl.search || '';
  const targetUrl = `${WP_BASE_URL}/wp-json/kk/v1/${safePath}${query}`;

  let body: BodyInit | undefined;
  if (isMutation) {
    body = isMultipart ? await req.arrayBuffer() : await req.text();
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
