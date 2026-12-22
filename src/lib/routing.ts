import { AppView, KeyKhalieDatabase } from '@/src/types/contracts';

export interface RouteState {
  view: AppView;
  tenantSlug?: string;
  categorySlug?: string;
  customPageSlug?: string;
}

export function sanitizeUrlSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * SEO Post-Name Subdirectory Permalink Parser
 * Maps semantic URL paths (e.g. /about, /businesses/barber, /business/negar, /page/collaboration-guide)
 * to internal AppView & entity parameters.
 */
export function parsePathnameToRoute(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'home' };

  const parts = clean.slice(1).split('/').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });

  const head = parts[0]?.toLowerCase() ?? '';
  const second = parts[1] ? sanitizeUrlSlug(parts[1]) : undefined;

  if (head === 'businesses') {
    return { view: 'businesses', categorySlug: second || undefined };
  }
  if (head === 'business' && second) {
    return { view: 'tenant', tenantSlug: second };
  }
  if (head === 'plans') {
    return { view: 'plans' };
  }
  if (head === 'register-business') {
    return { view: 'register-business' };
  }
  if (head === 'about') {
    return { view: 'about' };
  }
  if (head === 'contact') {
    return { view: 'contact' };
  }
  if (head === 'page' && second) {
    return { view: 'custom-page', customPageSlug: second };
  }
  if (head === 'panel') {
    if (parts[1] === 'customer') return { view: 'customer' };
    if (parts[1] === 'manager') return { view: 'manager' };
    if (parts[1] === 'admin') return { view: 'admin' };
  }

  return { view: 'home' };
}

const RESERVED_SUBDOMAINS = new Set(['www', 'kk', 'api', 'admin', 'mail', 'cdn']);

/**
 * Resolves tenant slug when visiting a wildcard subdomain like `barber.keykhalie.ir`.
 * Falls back cleanly to null on root domain (`keykhalie.ir`), localhost, or reserved hosts.
 */
export function resolveTenantSlugFromHostname(
  hostname: string,
  rootDomain = 'keykhalie.ir',
): string | null {
  const cleanHost = hostname.split(':')[0].trim().toLowerCase();
  const cleanRoot = rootDomain.trim().toLowerCase();
  if (!cleanHost || cleanHost === cleanRoot || !cleanHost.endsWith(`.${cleanRoot}`)) {
    return null;
  }
  const sub = cleanHost.slice(0, -(cleanRoot.length + 1));
  if (!sub || RESERVED_SUBDOMAINS.has(sub)) {
    return null;
  }
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(sub) ? sub : null;
}

/**
 * SEO Post-Name Permalink Builder
 * Generates clean hierarchical subdirectory URLs without query clutter.
 */
export function buildPermalinkPath(state: RouteState): string {
  switch (state.view) {
    case 'home':
      return '/';
    case 'businesses':
      return state.categorySlug && state.categorySlug !== 'all'
        ? `/businesses/${sanitizeUrlSlug(state.categorySlug)}`
        : '/businesses';
    case 'tenant':
      return state.tenantSlug ? `/business/${sanitizeUrlSlug(state.tenantSlug)}` : '/businesses';
    case 'plans':
      return '/plans';
    case 'register-business':
      return '/register-business';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'custom-page':
      return state.customPageSlug ? `/page/${sanitizeUrlSlug(state.customPageSlug)}` : '/';
    case 'customer':
      return '/panel/customer';
    case 'manager':
      return '/panel/manager';
    case 'admin':
      return '/panel/admin';
    default:
      return '/';
  }
}

export function resolveSeoMetadata(
  db: KeyKhalieDatabase,
  state: RouteState,
): { title: string; description: string } {
  const cfg = db.siteConfig;
  if (state.view === 'tenant' && state.tenantSlug) {
    const tenant = db.tenants.find((t) => t.slug === state.tenantSlug);
    if (tenant) {
      const cat = db.categories.find((c) => c.id === tenant.categoryId);
      return {
        title: `${tenant.name} | ${cat?.name ?? 'رزرو نوبت'} در کی خالیه`,
        description: `${tenant.tagline} — ${tenant.city}، ${tenant.neighborhood}. مشاهده خدمات و رزرو آنلاین نوبت.`,
      };
    }
  }
  if (state.view === 'businesses' && state.categorySlug) {
    const cat = db.categories.find((c) => c.slug === state.categorySlug);
    if (cat) {
      return {
        title: `${cat.name} | کسب‌وکارهای کی خالیه`,
        description: cat.description,
      };
    }
  }
  if (state.view === 'custom-page' && state.customPageSlug) {
    const page = cfg?.customPages.find((p) => p.slug === state.customPageSlug);
    if (page) {
      return {
        title: `${page.title} | کی خالیه`,
        description: page.metaDescription || page.subtitle,
      };
    }
  }
  if (state.view === 'customer') {
    return {
      title: 'نوبت‌های من و پنل مشتری | کی خالیه',
      description: 'مشاهده وضعیت نوبت‌های رزروشده، کد پیگیری و ثبت نظر.',
    };
  }
  if (state.view === 'manager') {
    return {
      title: 'پنل مدیریت کسب‌وکار | کی خالیه',
      description: 'مدیریت خدمات، ساعات کاری، ظاهر صفحه اختصاصی، نوبت‌ها و تیکت پشتیبانی.',
    };
  }
  if (state.view === 'admin') {
    return {
      title: 'پنل ادمین کل | کی خالیه',
      description: 'مدیریت پلن‌ها، قابلیت‌ها، کسب‌وکارها، محتوا و صفحات سایت.',
    };
  }

  const meta =
    cfg?.pageMeta[state.view as keyof NonNullable<typeof cfg>['pageMeta']] ??
    cfg?.pageMeta.home;

  return {
    title: meta?.seoTitle || 'کی خالیه | رزرو آنلاین نوبت',
    description:
      meta?.metaDescription ||
      'در کی خالیه خدمات، قیمت و ساعت‌های خالی نزدیک‌ترین کسب‌وکارها را ببینید و آنلاین نوبت خود را قطعی کنید.',
  };
}
