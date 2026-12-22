import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '../../../../lib/session';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');
const INTERNAL_SECRET = process.env.KK_INTERNAL_API_SECRET || '';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  if (!INTERNAL_SECRET || INTERNAL_SECRET.length < 24) {
    return NextResponse.json({ error: 'Server integration secret missing' }, { status: 500 });
  }

  let wpRes: Response;
  try {
    wpRes = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/auth/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-KK-Internal-Secret': INTERNAL_SECRET,
        'X-KK-Actor-Id': session.userId,
        'X-KK-Actor-Role': session.role,
      },
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: 'ارتباط با سرور اصلی برقرار نشد.' }, { status: 502 });
  }

  if (!wpRes.ok) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const data = (await wpRes.json().catch(() => ({}))) as { user?: unknown };
  return NextResponse.json({ user: data.user ?? null }, { status: 200 });
}
