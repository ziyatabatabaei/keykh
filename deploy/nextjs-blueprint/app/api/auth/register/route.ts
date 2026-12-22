import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie } from '../../../../lib/session';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');
const INTERNAL_SECRET = process.env.KK_INTERNAL_API_SECRET || '';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'keykhalie.ir').toLowerCase();

function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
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

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
  }
  if (!INTERNAL_SECRET || INTERNAL_SECRET.length < 24) {
    return NextResponse.json({ error: 'Server integration secret missing' }, { status: 500 });
  }

  const payload = await req.text();
  let wpRes: Response;
  try {
    wpRes = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-KK-Internal-Secret': INTERNAL_SECRET,
      },
      body: payload,
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'ارتباط با سرور اصلی برقرار نشد.' }, { status: 502 });
  }

  const data = (await wpRes.json().catch(() => ({}))) as {
    error?: string;
    message?: string;
    user?: {
      id: string;
      role: 'customer' | 'manager' | 'admin';
      tenantId?: string;
    };
    tenant?: unknown;
  };

  if (!wpRes.ok || !data.user) {
    return NextResponse.json(
      { error: data.error || data.message || 'ثبت‌نام ناموفق بود.' },
      { status: wpRes.status || 400 },
    );
  }

  const response = NextResponse.json(
    { user: data.user, tenant: data.tenant ?? null },
    { status: 201 },
  );
  attachSessionCookie(response, {
    userId: String(data.user.id),
    role: data.user.role,
    tenantId: data.user.tenantId,
  });
  return response;
}
