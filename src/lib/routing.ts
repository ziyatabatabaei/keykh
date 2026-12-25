import { AppView, KeyKhalieDatabase } from '@/src/types/contracts';
import { FAQ_ENTRIES } from '@/src/data/landingContent';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { resolveArticleSlug } from '@/src/lib/articles';

export interface RouteState {
  view: AppView;
  tenantSlug?: string;
  categorySlug?: string;
  customPageSlug?: string;
  articleSlug?: string;
  articleCategorySlug?: string;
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
  if (head === 'articles') {
    return { view: 'articles', articleCategorySlug: parts[1] ? decodeURIComponent(parts[1]) : undefined };
  }
  if (head === 'article' && second) {
    return { view: 'article', articleSlug: second };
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
    default:
      return '/';
  }
}

export interface ResolvedSeoMetadata {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType: 'website' | 'article' | 'profile';
  ogImage: string;
  ogImageAlt: string;
  canonicalPath: string;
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
      };
    }
  }
  if (state.view === 'businesses' && state.categorySlug) {
    const cat = db.categories.find((c) => c.slug === state.categorySlug);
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
      };
    }
  }
  if (state.view === 'articles') {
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
      };
    }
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
 * Generates Schema.org JSON-LD graph for the active view (Home WebApplication/FAQPage,
 * Tenant LocalBusiness/OfferCatalog/AggregateRating, Directory CollectionPage, About/Contact/WebPage).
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

  if (state.view === 'tenant' && state.tenantSlug) {
    const tenant = db.tenants.find((t) => t.slug === state.tenantSlug);
    if (tenant) {
      const activeServices = db.services.filter((s) => s.tenantId === tenant.id && s.isActive);
      const rating = getTenantRatingSummary(db.reviews, tenant.id);
      const schema: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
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
      };
      if (tenant.phone) {
        schema.telephone = tenant.phone;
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
    const activeTenants = db.tenants.filter((t) => t.isActive).slice(0, 12);
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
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
    const published = (db.siteConfig?.articles ?? []).filter((a) => a.enabled).slice(0, 12);
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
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
        author: {
          '@type': 'Person',
          name: article.authorName || 'تحریریه کی خالیه',
        },
        publisher: {
          '@type': 'Organization',
          name: 'کی خالیه',
          logo: {
            '@type': 'ImageObject',
            url: `${cleanOrigin}/icon.svg`,
          },
        },
      };
    }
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
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'خانه',
              item: `${cleanOrigin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'درباره کی خالیه',
              item: pageUrl,
            },
          ],
        },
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
          logo: `${cleanOrigin}/icon.svg`,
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

  if (state.view === 'contact' || state.view === 'custom-page') {
    const pageType = state.view === 'contact' ? 'ContactPage' : 'WebPage';
    return {
      '@context': 'https://schema.org',
      '@type': pageType,
      name: meta.title,
      description: meta.description,
      url: pageUrl,
      inLanguage: 'fa-IR',
    };
  }

  const activeFaqs = FAQ_ENTRIES.filter((entry) => entry.enabled).slice(0, 10);
  return {
    '@context': 'https://schema.org',
    '@graph': [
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
        logo: `${cleanOrigin}/icon.svg`,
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
