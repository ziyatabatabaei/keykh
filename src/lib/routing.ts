import { AppView, KeyKhalieDatabase } from '@/src/types/contracts';
import { FAQ_ENTRIES } from '@/src/data/landingContent';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { getArticleCategories, resolveArticleSlug } from '@/src/lib/articles';

export interface RouteState {
  view: AppView;
  tenantSlug?: string;
  categorySlug?: string;
  customPageSlug?: string;
  articleSlug?: string;
  articleCategorySlug?: string;
  requestedPath?: string;
}

export function sanitizeUrlSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeRequestedPath(raw: string): string {
  const cleaned = raw.replace(/[\r\n\t\0]/g, '').replace(/\/+$/, '') || '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

/**
 * SEO Post-Name Subdirectory Permalink Parser
 * Maps valid semantic URL paths (e.g. /about, /businesses/barber, /business/negar, /page/collaboration-guide)
 * to internal AppView & entity parameters, and routes unknown/incomplete/extra-segment paths to 'not-found'.
 */
export function parsePathnameToRoute(pathname: string): RouteState {
  const rawPathname = typeof pathname === 'string' ? pathname.trim() : '/';
  const clean = normalizeRequestedPath(rawPathname || '/');
  if (clean === '/') return { view: 'home' };

  const parts = clean.slice(1).split('/').map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });

  if (parts.some((p) => !p || p.trim() === '')) {
    return { view: 'not-found', requestedPath: clean };
  }

  const head = parts[0].toLowerCase();
  const second = parts[1] ? sanitizeUrlSlug(parts[1]) : undefined;

  if (head === 'businesses') {
    if (parts.length === 1) return { view: 'businesses' };
    if (parts.length === 2 && second) return { view: 'businesses', categorySlug: second };
    return { view: 'not-found', requestedPath: clean };
  }
  if (head === 'business') {
    if (parts.length === 2 && second) return { view: 'tenant', tenantSlug: second };
    return { view: 'not-found', requestedPath: clean };
  }
  if (head === 'plans') {
    return parts.length === 1 ? { view: 'plans' } : { view: 'not-found', requestedPath: clean };
  }
  if (head === 'register-business') {
    return parts.length === 1
      ? { view: 'register-business' }
      : { view: 'not-found', requestedPath: clean };
  }
  if (head === 'about') {
    return parts.length === 1 ? { view: 'about' } : { view: 'not-found', requestedPath: clean };
  }
  if (head === 'contact') {
    return parts.length === 1 ? { view: 'contact' } : { view: 'not-found', requestedPath: clean };
  }
  if (head === 'page') {
    if (parts.length === 2 && second) return { view: 'custom-page', customPageSlug: second };
    return { view: 'not-found', requestedPath: clean };
  }
  if (head === 'articles') {
    if (parts.length === 1) return { view: 'articles' };
    if (parts.length === 2 && parts[1].trim() !== '') {
      return { view: 'articles', articleCategorySlug: parts[1].trim() };
    }
    return { view: 'not-found', requestedPath: clean };
  }
  if (head === 'article') {
    if (parts.length === 2 && second) return { view: 'article', articleSlug: second };
    return { view: 'not-found', requestedPath: clean };
  }
  if (head === 'panel') {
    if (parts.length === 2) {
      const panelSlug = parts[1].toLowerCase();
      if (panelSlug === 'customer') return { view: 'customer' };
      if (panelSlug === 'manager') return { view: 'manager' };
      if (panelSlug === 'admin') return { view: 'admin' };
    }
    return { view: 'not-found', requestedPath: clean };
  }

  return { view: 'not-found', requestedPath: clean };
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
 * Validates an optional custom hostname (e.g. `nobat.brand.ir`) for ByeSite custom-domain binding.
 */
export function validateCustomDomainHostname(raw: string): { valid: boolean; normalized: string; error?: string } {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/\.+$/, '');
  if (!clean) return { valid: true, normalized: '' };
  if (clean.length > 180) {
    return { valid: false, normalized: clean, error: 'نشانی دامنه نباید بیش از ۱۸۰ کاراکتر باشد.' };
  }
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(clean)) {
    return { valid: false, normalized: clean, error: 'فرمت دامنه معتبر نیست (مثال: nobat.mybrand.ir).' };
  }
  if (clean === 'keykhalie.ir' || clean.endsWith('.keykhalie.ir') || clean === 'localhost') {
    return { valid: false, normalized: clean, error: 'لطفاً دامنه مستقل خودتان را وارد کنید (نه زیردامنه کی خالیه).' };
  }
  return { valid: true, normalized: clean };
}

/**
 * Builds an active hostname -> tenant slug lookup map from tenants that have a valid customDomain configured.
 */
export function buildCustomDomainMap(
  tenants: ReadonlyArray<{ slug: string; customDomain?: string; customDomainStatus?: string }>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const t of tenants) {
    if (!t.customDomain || t.customDomainStatus === 'unconfigured') continue;
    const check = validateCustomDomainHostname(t.customDomain);
    if (check.valid && check.normalized && t.slug) {
      map[check.normalized] = t.slug;
    }
  }
  return map;
}

/**
 * Resolves full URL pathname + hostname into RouteState.
 * Wildcard subdomain tenant only applies at root (`/`); unknown subpaths resolve to `not-found`.
 */
export function resolveUrlToRoute(
  pathname: string,
  hostname: string,
  rootDomain = 'keykhalie.ir',
  customDomainMap?: Record<string, string>,
): RouteState {
  const parsed = parsePathnameToRoute(pathname);
  const cleanPath = normalizeRequestedPath(pathname || '/');
  const cleanHost = hostname.split(':')[0].trim().toLowerCase();
  if (cleanPath === '/' && parsed.view === 'home') {
    const customSlug = customDomainMap?.[cleanHost];
    if (customSlug) {
      return { view: 'tenant', tenantSlug: customSlug };
    }
    const subSlug = resolveTenantSlugFromHostname(hostname, rootDomain);
    if (subSlug) {
      return { view: 'tenant', tenantSlug: subSlug };
    }
  }
  return parsed;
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
    case 'articles':
      return state.articleCategorySlug
        ? `/articles/${encodeURIComponent(state.articleCategorySlug)}`
        : '/articles';
    case 'article':
      return state.articleSlug ? `/article/${sanitizeUrlSlug(state.articleSlug)}` : '/articles';
    case 'customer':
      return '/panel/customer';
    case 'manager':
      return '/panel/manager';
    case 'admin':
      return '/panel/admin';
    case 'not-found':
      return state.requestedPath ? normalizeRequestedPath(state.requestedPath) : '/404';
    default:
      return '/';
  }
}

export interface CustomerPanelDeepLink {
  tenantSlug?: string;
  appointmentRef?: string;
}

/**
 * Parses `/panel/customer?tenant=<slug>&appt=<id_or_code>` safely for deep-linking
 * straight to a business's appointments (works locally via History API and on SSR/SMS links).
 */
export function parseCustomerPanelDeepLink(search: string): CustomerPanelDeepLink {
  if (!search || typeof search !== 'string') return {};
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const rawTenant = params.get('tenant')?.trim();
    const rawAppt = params.get('appt')?.trim();
    const tenantSlug = rawTenant ? sanitizeUrlSlug(rawTenant) || undefined : undefined;
    const appointmentRef = rawAppt
      ? rawAppt.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || undefined
      : undefined;
    return { tenantSlug, appointmentRef };
  } catch {
    return {};
  }
}

/**
 * Builds `/panel/customer?tenant=<slug>&appt=<id_or_code>` deep-link URL.
 */
export function buildCustomerPanelDeepLink(link?: CustomerPanelDeepLink): string {
  const params = new URLSearchParams();
  if (link?.tenantSlug) {
    const slug = sanitizeUrlSlug(link.tenantSlug);
    if (slug) params.set('tenant', slug);
  }
  if (link?.appointmentRef) {
    const ref = link.appointmentRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (ref) params.set('appt', ref);
  }
  const qs = params.toString();
  return qs ? `/panel/customer?${qs}` : '/panel/customer';
}

export interface ResolvedSeoMetadata {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType: 'website' | 'article' | 'profile';
  ogImage: string;
  ogImageAlt: string;
  canonicalPath: string;
  omitCanonical?: boolean;
}

function isWebShareableImage(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (trimmed.startsWith('/') && !trimmed.startsWith('//')) || /^https:\/\//i.test(trimmed);
}

export function resolveSeoMetadata(
  db: KeyKhalieDatabase,
  state: RouteState,
): ResolvedSeoMetadata {
  const cfg = db.siteConfig;
  const defaultImage = '/images/hero-studio.webp';
  const defaultImageAlt = 'رزرو آنلاین نوبت و مشاهده ساعت‌های آزاد کسب‌وکارها در کی خالیه';
  const canonicalPath = buildPermalinkPath(state);

  if (state.view === 'tenant' && state.tenantSlug) {
    const tenant = db.tenants.find((t) => t.slug === state.tenantSlug);
    if (tenant) {
      const cat = db.categories.find((c) => c.id === tenant.categoryId);
      const image = isWebShareableImage(tenant.coverImage) ? tenant.coverImage : defaultImage;
      return {
        title: `${tenant.name} | ${cat?.name ?? 'رزرو نوبت'} در کی خالیه`,
        description: `${tenant.tagline} — ${tenant.city}، ${tenant.neighborhood}. مشاهده خدمات و رزرو آنلاین نوبت.`,
        robots: tenant.isActive ? 'index, follow' : 'noindex, nofollow',
        ogType: 'profile',
        ogImage: image,
        ogImageAlt: `نمای محیط و خدمات ${tenant.name} در ${tenant.city}`,
        canonicalPath,
        omitCanonical: !tenant.isActive,
      };
    }
    return {
      title: 'صفحه کسب‌وکار پیدا نشد | کی خالیه',
      description: 'نشانی کسب‌وکار مورد نظر در سامانه کی خالیه ثبت نشده یا غیرفعال است.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
      omitCanonical: true,
    };
  }
  if (state.view === 'businesses' && state.categorySlug && state.categorySlug !== 'all') {
    const cat = db.categories.find((c) => c.slug === state.categorySlug && c.isActive);
    if (cat) {
      return {
        title: `${cat.name} | رزرو آنلاین نوبت در کی خالیه`,
        description: cat.description,
        robots: 'index, follow',
        ogType: 'website',
        ogImage: defaultImage,
        ogImageAlt: `فهرست مراکز فعال ${cat.name} در کی خالیه`,
        canonicalPath,
      };
    }
    return {
      title: 'دسته‌بندی کسب‌وکار پیدا نشد | کی خالیه',
      description: 'دسته‌بندی درخواستی در فهرست صنف‌های فعال کی خالیه پیدا نشد.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
      omitCanonical: true,
    };
  }
  if (state.view === 'custom-page' && state.customPageSlug) {
    const page = cfg?.customPages.find((p) => p.slug === state.customPageSlug);
    if (page) {
      return {
        title: `${page.title} | کی خالیه`,
        description: page.metaDescription || page.subtitle,
        robots: page.isPublished ? 'index, follow' : 'noindex, nofollow',
        ogType: 'article',
        ogImage: defaultImage,
        ogImageAlt: page.title,
        canonicalPath,
        omitCanonical: !page.isPublished,
      };
    }
    return {
      title: 'برگه پیدا نشد | کی خالیه',
      description: 'برگه مورد نظر هنوز منتشر نشده یا نشانی آن در کی خالیه وجود ندارد.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
      omitCanonical: true,
    };
  }
  if (state.view === 'articles') {
    if (state.articleCategorySlug) {
      const publishedInCat = (cfg?.articles ?? []).filter(
        (a) => a.enabled && getArticleCategories(a).includes(state.articleCategorySlug!),
      );
      if (publishedInCat.length === 0) {
        return {
          title: 'دسته‌بندی مقاله پیدا نشد | مجله کی خالیه',
          description: 'مقاله منتشرشده‌ای در این دسته‌بندی در مجله کی خالیه یافت نشد.',
          robots: 'noindex, nofollow',
          ogType: 'website',
          ogImage: defaultImage,
          ogImageAlt: defaultImageAlt,
          canonicalPath,
          omitCanonical: true,
        };
      }
      return {
        title: `${state.articleCategorySlug} | مقالات کی خالیه`,
        description: `مجموعه مقالات و راهنمای کاربردی درباره ${state.articleCategorySlug} در مجله کی خالیه.`,
        robots: 'index, follow',
        ogType: 'website',
        ogImage: defaultImage,
        ogImageAlt: `مقالات ${state.articleCategorySlug} در کی خالیه`,
        canonicalPath,
      };
    }
    return {
      title: 'مقالات و راهنمای رزرو آنلاین | کی خالیه',
      description:
        'مقالات کاربردی درباره مدیریت نوبت، رزرو میز کافه و رستوران، رشد کسب‌وکارهای محلی و تجربه بهتر مشتریان در کی خالیه.',
      robots: 'index, follow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: 'مقالات و راهنمای کاربردی کی خالیه',
      canonicalPath,
    };
  }
  if (state.view === 'article' && state.articleSlug) {
    const article = cfg?.articles.find((a) => resolveArticleSlug(a) === state.articleSlug);
    if (article) {
      const image = isWebShareableImage(article.featuredImage) ? article.featuredImage! : defaultImage;
      return {
        title: `${article.title} | مجله کی خالیه`,
        description: article.excerpt,
        robots: article.enabled ? 'index, follow' : 'noindex, nofollow',
        ogType: 'article',
        ogImage: image,
        ogImageAlt: article.title,
        canonicalPath,
        omitCanonical: !article.enabled,
      };
    }
    return {
      title: 'مقاله پیدا نشد | مجله کی خالیه',
      description: 'مقاله مورد نظر در مجله کی خالیه یافت نشد یا از حالت انتشار خارج شده است.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
      omitCanonical: true,
    };
  }
  if (state.view === 'customer') {
    return {
      title: 'نوبت‌های من و پنل مشتری | کی خالیه',
      description: 'مشاهده وضعیت نوبت‌های رزروشده، کد پیگیری و ثبت نظر.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
    };
  }
  if (state.view === 'manager') {
    return {
      title: 'پنل مدیریت کسب‌وکار | کی خالیه',
      description: 'مدیریت خدمات، ساعات کاری، ظاهر صفحه اختصاصی، نوبت‌ها و تیکت پشتیبانی.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
    };
  }
  if (state.view === 'admin') {
    return {
      title: 'پنل ادمین کل | کی خالیه',
      description: 'مدیریت پلن‌ها، قابلیت‌ها، کسب‌وکارها، محتوا و صفحات سایت.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
    };
  }
  if (state.view === 'not-found') {
    return {
      title: 'صفحه پیدا نشد (۴۰۴) | کی خالیه',
      description: 'صفحه یا نشانی درخواستی در سامانه نوبت‌دهی کی خالیه پیدا نشد.',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: defaultImage,
      ogImageAlt: defaultImageAlt,
      canonicalPath,
      omitCanonical: true,
    };
  }

  const meta =
    cfg?.pageMeta[state.view as keyof NonNullable<typeof cfg>['pageMeta']] ??
    cfg?.pageMeta.home;

  return {
    title: meta?.seoTitle || 'کی خالیه | رزرو آنلاین نوبت آرایشگاه، کافه و خدمات',
    description:
      meta?.metaDescription ||
      'در کی خالیه خدمات، قیمت و ساعت‌های خالی نزدیک‌ترین کسب‌وکارها را ببینید و بدون تماس و معطلی، آنلاین نوبت خود را قطعی کنید.',
    robots: 'index, follow',
    ogType: 'website',
    ogImage: defaultImage,
    ogImageAlt: defaultImageAlt,
    canonicalPath,
  };
}

/**
 * Normalizes canonical origin across wildcard subdomains (`barber.keykhalie.ir` / `www.keykhalie.ir`)
 * so Vite CSR and Next.js SSR `metadataBase` always agree on a single canonical authority (`https://keykhalie.ir`).
 */
export function resolveCanonicalOrigin(
  origin = 'https://keykhalie.ir',
  hostname?: string,
  rootDomain = 'keykhalie.ir',
): string {
  const cleanOrigin = origin.replace(/\/+$/, '') || `https://${rootDomain}`;
  if (!hostname) return cleanOrigin;
  const cleanHost = hostname.split(':')[0].trim().toLowerCase();
  const cleanRoot = rootDomain.trim().toLowerCase();
  const subSlug = resolveTenantSlugFromHostname(cleanHost, cleanRoot);
  if (subSlug || cleanHost === `www.${cleanRoot}`) {
    const protocol = cleanOrigin.startsWith('http://') ? 'http://' : 'https://';
    return `${protocol}${cleanRoot}`;
  }
  return cleanOrigin;
}

/**
 * Resolves the final `<link rel="canonical">` URL or returns `null` for 404/noindex error routes
 * so invalid paths never canonicalize to `/` or unrelated pages.
 */
export function resolveCanonicalUrl(
  seo: ResolvedSeoMetadata,
  opts?: { origin?: string; hostname?: string; rootDomain?: string },
): string | null {
  if (seo.omitCanonical) return null;
  const canonicalOrigin = resolveCanonicalOrigin(
    opts?.origin,
    opts?.hostname,
    opts?.rootDomain,
  );
  return `${canonicalOrigin}${seo.canonicalPath}`;
}

export interface SchemaBreadcrumbNode {
  name: string;
  path: string;
}

const SCHEMA_DAYS_BY_IRAN_INDEX = [
  'https://schema.org/Saturday',
  'https://schema.org/Sunday',
  'https://schema.org/Monday',
  'https://schema.org/Tuesday',
  'https://schema.org/Wednesday',
  'https://schema.org/Thursday',
  'https://schema.org/Friday',
] as const;

export function resolveLocalBusinessSubtype(
  categorySlug?: string,
  preset?: string,
): string {
  const key = (preset || categorySlug || '').toLowerCase();
  if (key.includes('barber')) return 'HairSalon';
  if (key.includes('beauty')) return 'BeautySalon';
  if (key.includes('cafe') || key.includes('restaurant')) return 'CafeOrCoffeeShop';
  if (key.includes('mechanic') || key.includes('auto')) return 'AutoRepair';
  if (key.includes('clinic') || key.includes('medical') || key.includes('dental')) {
    return 'MedicalClinic';
  }
  if (key.includes('gamenet') || key.includes('game')) return 'EntertainmentBusiness';
  if (key.includes('sport') || key.includes('gym') || key.includes('club')) {
    return 'SportsActivityLocation';
  }
  return 'LocalBusiness';
}

export function buildBreadcrumbSchema(
  items: SchemaBreadcrumbNode[],
  origin = 'https://keykhalie.ir',
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith('http')
        ? item.path
        : `${cleanOrigin}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
}

/**
 * Generates Schema.org JSON-LD graph for the active view (Home WebSite/WebApplication/FAQPage,
 * Tenant LocalBusiness/additionalType/openingHoursSpecification/OfferCatalog/AggregateRating,
 * Directory CollectionPage, Article BlogPosting, Plans OfferCatalog, BreadcrumbList).
 */
export function buildStructuredJsonLd(
  db: KeyKhalieDatabase,
  state: RouteState,
  origin = 'https://keykhalie.ir',
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const meta = resolveSeoMetadata(db, state);
  const pageUrl = `${cleanOrigin}${meta.canonicalPath}`;
  const resolveAbsImg = (img: string) =>
    /^https?:\/\//i.test(img) ? img : `${cleanOrigin}${img.startsWith('/') ? img : `/${img}`}`;

  if (state.view === 'not-found' || meta.omitCanonical) {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
    };
  }

  if (state.view === 'tenant' && state.tenantSlug) {
    const tenant = db.tenants.find((t) => t.slug === state.tenantSlug);
    if (tenant) {
      const cat = db.categories.find((c) => c.id === tenant.categoryId);
      const activeServices = db.services.filter((s) => s.tenantId === tenant.id && s.isActive);
      const rating = getTenantRatingSummary(db.reviews, tenant.id);
      const subtype = resolveLocalBusinessSubtype(cat?.slug, cat?.themePreset);
      const breadcrumbs: SchemaBreadcrumbNode[] = [
        { name: 'خانه', path: '/' },
        { name: 'کسب‌وکارها', path: '/businesses' },
        ...(cat ? [{ name: cat.name, path: `/businesses/${sanitizeUrlSlug(cat.slug)}` }] : []),
        { name: tenant.name, path: `/business/${sanitizeUrlSlug(tenant.slug)}` },
      ];
      const openingHours = tenant.workingDays
        .filter((d) => d.isOpen && d.startTime && d.endTime)
        .map((d) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: SCHEMA_DAYS_BY_IRAN_INDEX[d.dayIndex] ?? 'https://schema.org/Saturday',
          opens: d.startTime,
          closes: d.endTime,
        }));
      const paidPrices = activeServices.map((s) => s.price).filter((p) => p > 0);
      const minPrice = paidPrices.length > 0 ? Math.min(...paidPrices) : 0;
      const maxPrice = paidPrices.length > 0 ? Math.max(...paidPrices) : 0;
      const instagramHandle = tenant.instagram
        ?.trim()
        .replace(/^@/, '')
        .replace(/[^a-zA-Z0-9._]/g, '');

      const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        additionalType: `https://schema.org/${subtype}`,
        name: tenant.name,
        description: tenant.description || tenant.tagline,
        url: pageUrl,
        image: resolveAbsImg(meta.ogImage),
        address: {
          '@type': 'PostalAddress',
          addressLocality: tenant.city,
          addressRegion: tenant.province,
          streetAddress: tenant.address,
          addressCountry: 'IR',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: tenant.lat,
          longitude: tenant.lng,
        },
        areaServed: {
          '@type': 'City',
          name: tenant.city,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': pageUrl,
          breadcrumb: buildBreadcrumbSchema(breadcrumbs, cleanOrigin),
        },
      };
      if (tenant.phone) {
        schema.telephone = tenant.phone;
      }
      if (openingHours.length > 0) {
        schema.openingHoursSpecification = openingHours;
      }
      if (maxPrice > 0) {
        schema.priceRange =
          minPrice === maxPrice
            ? `${minPrice.toLocaleString('en-US')} تومان`
            : `${minPrice.toLocaleString('en-US')} - ${maxPrice.toLocaleString('en-US')} تومان`;
      }
      if (instagramHandle) {
        schema.sameAs = [`https://instagram.com/${instagramHandle}`];
      }
      if (rating.count > 0) {
        schema.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: Number(rating.average.toFixed(1)),
          reviewCount: rating.count,
          bestRating: 5,
          worstRating: 1,
        };
      }
      if (activeServices.length > 0) {
        schema.hasOfferCatalog = {
          '@type': 'OfferCatalog',
          name: `خدمات ${tenant.name}`,
          itemListElement: activeServices.slice(0, 12).map((svc) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: svc.name,
              description: svc.description,
            },
            price: String(svc.price),
            priceCurrency: 'IRR',
          })),
        };
      }
      return schema;
    }
  }

  if (state.view === 'businesses') {
    const activeCat = state.categorySlug
      ? db.categories.find((c) => c.slug === state.categorySlug && c.isActive)
      : undefined;
    const activeTenants = db.tenants
      .filter((t) => t.isActive && (!activeCat || t.categoryId === activeCat.id))
      .slice(0, 12);
    const breadcrumbs: SchemaBreadcrumbNode[] = [
      { name: 'خانه', path: '/' },
      { name: 'کسب‌وکارها', path: '/businesses' },
      ...(activeCat ? [{ name: activeCat.name, path: `/businesses/${sanitizeUrlSlug(activeCat.slug)}` }] : []),
    ];
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
      breadcrumb: buildBreadcrumbSchema(breadcrumbs, cleanOrigin),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: activeTenants.map((t, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: t.name,
          url: `${cleanOrigin}/business/${t.slug}`,
        })),
      },
    };
  }

  if (state.view === 'articles') {
    const published = (db.siteConfig?.articles ?? [])
      .filter(
        (a) =>
          a.enabled &&
          (!state.articleCategorySlug || getArticleCategories(a).includes(state.articleCategorySlug)),
      )
      .slice(0, 12);
    const breadcrumbs: SchemaBreadcrumbNode[] = [
      { name: 'خانه', path: '/' },
      { name: 'مقالات', path: '/articles' },
      ...(state.articleCategorySlug
        ? [{ name: state.articleCategorySlug, path: `/articles/${encodeURIComponent(state.articleCategorySlug)}` }]
        : []),
    ];
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
      breadcrumb: buildBreadcrumbSchema(breadcrumbs, cleanOrigin),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: published.map((art, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: art.title,
          url: `${cleanOrigin}/article/${resolveArticleSlug(art)}`,
        })),
      },
    };
  }

  if (state.view === 'article' && state.articleSlug) {
    const article = (db.siteConfig?.articles ?? []).find(
      (a) => resolveArticleSlug(a) === state.articleSlug,
    );
    if (article) {
      const breadcrumbs: SchemaBreadcrumbNode[] = [
        { name: 'خانه', path: '/' },
        { name: 'مقالات', path: '/articles' },
        { name: article.title, path: `/article/${resolveArticleSlug(article)}` },
      ];
      return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: article.title,
        description: article.excerpt,
        image: resolveAbsImg(meta.ogImage),
        url: pageUrl,
        inLanguage: 'fa-IR',
        articleSection: article.category,
        keywords: (article.tags ?? []).join(', '),
        datePublished: article.publishedAt ?? undefined,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': pageUrl,
          breadcrumb: buildBreadcrumbSchema(breadcrumbs, cleanOrigin),
        },
        author: {
          '@type': 'Person',
          name: article.authorName || 'تحریریه کی خالیه',
        },
        publisher: {
          '@type': 'Organization',
          name: 'کی خالیه',
          logo: {
            '@type': 'ImageObject',
            url: `${cleanOrigin}/pwa-512x512.png`,
          },
        },
      };
    }
  }

  if (state.view === 'plans') {
    const activePlans = db.plans
      .filter((p) => p.isActive)
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
    return {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
      breadcrumb: buildBreadcrumbSchema(
        [
          { name: 'خانه', path: '/' },
          { name: 'پلن‌ها و تعرفه‌ها', path: '/plans' },
        ],
        cleanOrigin,
      ),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: activePlans.map((plan, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Offer',
            name: plan.name,
            description: plan.audience,
            price: String(plan.monthlyPrice),
            priceCurrency: 'IRR',
            url: pageUrl,
          },
        })),
      },
    };
  }

  if (state.view === 'about') {
    const activeCities = Array.from(
      new Set(
        db.tenants
          .filter((t) => t.isActive && t.city.trim())
          .map((t) => t.city.trim()),
      ),
    );
    const aboutFaqs = [
      {
        q: 'کی خالیه دقیقاً چه مشکلی را برای مشتریان و اصناف حل می‌کند؟',
        a: 'کی خالیه امکان مشاهده لحظه‌ای ساعت‌های خالی، تعرفه خدمات و رزرو آنلاین میز یا نوبت را بدون تماس تلفنی برای اصنافی مثل آرایشگاه، سالن زیبایی، کافه، رستوران، کلینیک و گیم‌نت فراهم می‌کند.',
      },
      {
        q: 'ثبت کسب‌وکار در کی خالیه چقدر زمان می‌برد؟',
        a: 'مدیر هر مجموعه در کمتر از چند دقیقه می‌تواند صفحه اختصاصی، ساعات کاری، خدمات و چیدمان فضا یا متخصص‌های خود را تعریف کرده و لینک رزرو آنلاین دریافت کند.',
      },
      {
        q: 'آیا اطلاعات مشتریان هر کسب‌وکار محفوظ می‌ماند؟',
        a: 'بله. اطلاعات مشتریان و پرونده‌های CRM با تفکیک نقش‌محور تنها برای مدیر همان مجموعه قابل مشاهده است و گذرواژه‌ها به‌صورت هش‌شده نگهداری می‌شوند.',
      },
      {
        q: 'آیا استفاده از کی خالیه برای مشتریان هزینه‌ای دارد؟',
        a: 'خیر. جستجو روی نقشه، مقایسه قیمت‌ها، مشاهده نظرات واقعی و ثبت نوبت یا رزرو برای مشتریان کاملاً رایگان است.',
      },
    ];
    return {
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbSchema(
          [
            { name: 'خانه', path: '/' },
            { name: 'درباره کی خالیه', path: '/about' },
          ],
          cleanOrigin,
        ),
        {
          '@type': 'AboutPage',
          name: meta.title,
          description: meta.description,
          url: pageUrl,
          inLanguage: 'fa-IR',
          mainEntity: { '@id': `${cleanOrigin}/#organization` },
        },
        {
          '@type': 'Organization',
          '@id': `${cleanOrigin}/#organization`,
          name: 'کی خالیه',
          alternateName: 'KeyKhalie',
          url: cleanOrigin,
          logo: `${cleanOrigin}/pwa-512x512.png`,
          description: meta.description,
          ...(activeCities.length > 0
            ? {
                areaServed: activeCities.map((city) => ({
                  '@type': 'City',
                  name: city,
                })),
              }
            : {}),
        },
        {
          '@type': 'FAQPage',
          mainEntity: aboutFaqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    };
  }

  if (state.view === 'contact' || state.view === 'custom-page' || state.view === 'register-business') {
    const pageType = state.view === 'contact' ? 'ContactPage' : 'WebPage';
    const currentLabel =
      state.view === 'contact'
        ? 'تماس با ما'
        : state.view === 'register-business'
          ? 'ثبت کسب‌وکار'
          : meta.title.split('|')[0]?.trim() || 'برگه';
    return {
      '@context': 'https://schema.org',
      '@type': pageType,
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
      breadcrumb: buildBreadcrumbSchema(
        [
          { name: 'خانه', path: '/' },
          { name: currentLabel, path: meta.canonicalPath },
        ],
        cleanOrigin,
      ),
    };
  }

  const activeFaqs = FAQ_ENTRIES.filter((entry) => entry.enabled).slice(0, 10);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'کی خالیه',
        alternateName: 'KeyKhalie',
        url: `${cleanOrigin}/`,
        inLanguage: 'fa-IR',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${cleanOrigin}/businesses?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'WebApplication',
        name: 'کی خالیه',
        alternateName: 'KeyKhalie',
        url: pageUrl,
        inLanguage: 'fa-IR',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description: meta.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IRR',
        },
      },
      {
        '@type': 'Organization',
        name: 'کی خالیه',
        url: cleanOrigin,
        logo: `${cleanOrigin}/pwa-512x512.png`,
      },
      ...(activeFaqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: activeFaqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };
}

/**
 * Generates dynamic XML Sitemap entries from active categories, tenants, published articles,
 * and published custom pages for SSR / static generation parity.
 */
export function generateSitemapXml(
  db: KeyKhalieDatabase,
  origin = 'https://keykhalie.ir',
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const urls: { loc: string; changefreq: string; priority: string }[] = [
    { loc: `${cleanOrigin}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${cleanOrigin}/businesses`, changefreq: 'daily', priority: '0.9' },
    ...db.categories
      .filter((c) => c.isActive)
      .map((c) => ({
        loc: `${cleanOrigin}/businesses/${sanitizeUrlSlug(c.slug)}`,
        changefreq: 'weekly',
        priority: '0.8',
      })),
    { loc: `${cleanOrigin}/plans`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${cleanOrigin}/register-business`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${cleanOrigin}/articles`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${cleanOrigin}/about`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${cleanOrigin}/contact`, changefreq: 'monthly', priority: '0.7' },
    ...(db.siteConfig?.customPages ?? [])
      .filter((p) => p.isPublished)
      .map((p) => ({
        loc: `${cleanOrigin}/page/${sanitizeUrlSlug(p.slug)}`,
        changefreq: 'monthly',
        priority: '0.6',
      })),
    ...db.tenants
      .filter((t) => t.isActive)
      .map((t) => ({
        loc: `${cleanOrigin}/business/${sanitizeUrlSlug(t.slug)}`,
        changefreq: 'weekly',
        priority: '0.8',
      })),
    ...(db.siteConfig?.articles ?? [])
      .filter((a) => a.enabled)
      .map((a) => ({
        loc: `${cleanOrigin}/article/${resolveArticleSlug(a)}`,
        changefreq: 'monthly',
        priority: '0.7',
      })),
  ];

  const itemsXml = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itemsXml}\n</urlset>\n`;
}

