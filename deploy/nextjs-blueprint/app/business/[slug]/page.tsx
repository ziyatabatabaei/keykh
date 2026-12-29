import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface TenantBootstrapRecord {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  city?: string;
  neighborhood?: string;
  address?: string;
  phone?: string;
  lat?: number | null;
  lng?: number | null;
  heroBgColor?: string;
  isActive?: boolean;
  isVerifiedByAdmin?: boolean;
  businessStructure?: 'single' | 'multi_branch';
  parentTenantId?: string;
  branchLabel?: string;
  branchLinkStatus?: 'approved' | 'pending' | 'rejected';
  isPrimaryBranch?: boolean;
  customDomain?: string | null;
  customDomainStatus?: string;
  profileSectionOrder?: string[];
  customChannels?: { id: string; platform: string; label: string; url: string }[];
}

interface ServiceBootstrapRecord {
  id: string;
  tenantId: string;
  name: string;
  durationMinutes: number;
  price: number;
}

interface PublicWalkInEntry {
  number: number;
  status: 'waiting' | 'called';
  displayLabel: string;
}

const LEGAL_FOOTER_LINKS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: 'terms', label: 'قوانین و مقررات' },
  { slug: 'privacy', label: 'حریم خصوصی' },
  { slug: 'refund-policy', label: 'لغو و بازگشت وجه' },
  { slug: 'collaboration-guide', label: 'راهنمای همکاری' },
];

function isValidCustomDomain(domain: string | null | undefined): domain is string {
  if (!domain) return false;
  const trimmed = domain.trim().toLowerCase();
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(trimmed);
}

function safeExternalUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function buildMapLinks(tenant: TenantBootstrapRecord): Array<{ id: string; label: string; href: string }> {
  const lat = tenant.lat;
  const lng = tenant.lng;
  if (typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)) {
    const safeLat = Math.max(-90, Math.min(90, Number(lat.toFixed(6))));
    const safeLng = Math.max(-180, Math.min(180, Number(lng.toFixed(6))));
    const label = tenant.name.trim().slice(0, 60);
    return [
      { id: 'neshan', label: 'مسیریابی با نشان', href: `https://neshan.org/maps/routing?destination=${safeLat},${safeLng}` },
      { id: 'balad', label: 'مسیریابی با بلد', href: `https://balad.ir/route?destination=${safeLat},${safeLng}&name=${encodeURIComponent(label)}` },
      { id: 'waze', label: 'مسیریابی با ویز', href: `https://waze.com/ul?ll=${safeLat},${safeLng}&navigate=yes` },
      { id: 'google', label: 'گوگل‌مپ', href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${safeLat},${safeLng}`)}` },
    ];
  }
  const fallbackQuery = [tenant.city, tenant.neighborhood, tenant.address].filter(Boolean).join(' ').trim();
  if (!fallbackQuery) return [];
  return [
    {
      id: 'google',
      label: 'مشاهده در گوگل‌مپ',
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`,
    },
  ];
}

async function fetchPublicWalkInQueue(tenantId: string): Promise<PublicWalkInEntry[]> {
  try {
    const res = await fetch(
      `${WP_BASE_URL}/wp-json/kk/v1/tenants/${encodeURIComponent(tenantId)}/walk-in-queue/public`,
      { next: { revalidate: 30 } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { entries?: PublicWalkInEntry[] };
    return Array.isArray(data.entries) ? data.entries : [];
  } catch {
    return [];
  }
}

async function fetchTenantPageData(slug: string): Promise<{
  tenant: TenantBootstrapRecord | null;
  services: ServiceBootstrapRecord[];
  branchFamily: TenantBootstrapRecord[];
  publicQueue: PublicWalkInEntry[];
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { tenant: null, services: [], branchFamily: [], publicQueue: [] };
    const data = (await res.json()) as {
      tenants?: TenantBootstrapRecord[];
      services?: ServiceBootstrapRecord[];
    };
    const allTenants = data.tenants ?? [];
    const tenant = allTenants.find((t) => t.slug === slug) ?? null;
    const services = tenant
      ? (data.services ?? []).filter((s) => s.tenantId === tenant.id)
      : [];
    let branchFamily: TenantBootstrapRecord[] = [];
    if (tenant && tenant.branchLinkStatus !== 'pending' && tenant.branchLinkStatus !== 'rejected') {
      const rootId = tenant.parentTenantId ? tenant.parentTenantId : tenant.id;
      const family = allTenants
        .filter(
          (t) =>
            t.isActive !== false &&
            (t.id === rootId ||
              (t.parentTenantId === rootId &&
                t.branchLinkStatus !== 'pending' &&
                t.branchLinkStatus !== 'rejected')),
        )
        .sort((a, b) => (a.id === rootId ? -1 : b.id === rootId ? 1 : 0));
      if (family.length >= 2) {
        branchFamily = family;
      }
    }
    const publicQueue = tenant ? await fetchPublicWalkInQueue(tenant.id) : [];
    return { tenant, services, branchFamily, publicQueue };
  } catch {
    return { tenant: null, services: [], branchFamily: [], publicQueue: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { tenant } = await fetchTenantPageData(slug);
  if (!tenant) {
    return {
      title: 'صفحه کسب‌وکار پیدا نشد | کی خالیه',
      robots: { index: false, follow: false },
    };
  }
  const isActive = tenant.isActive !== false;
  const hasActiveDomain =
    tenant.customDomainStatus === 'active' && isValidCustomDomain(tenant.customDomain);
  const canonicalUrl = hasActiveDomain
    ? `https://${tenant.customDomain!.trim().toLowerCase()}`
    : `/business/${tenant.slug}`;
  const title = `${tenant.name} | رزرو آنلاین نوبت در کی خالیه`;
  const description = `${tenant.tagline || ''} — ${tenant.city || ''} ${tenant.neighborhood || ''}`.trim();
  return {
    title,
    description,
    ...(isActive ? { alternates: { canonical: canonicalUrl } } : {}),
    robots: {
      index: isActive,
      follow: isActive,
    },
    openGraph: {
      title,
      description,
      type: 'profile',
      locale: 'fa_IR',
      url: canonicalUrl,
    },
    manifest: `/api/manifest/${tenant.slug}`,
    appleWebApp: {
      capable: true,
      title: tenant.name,
      statusBarStyle: 'default',
    },
  };
}

export default async function BusinessSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { tenant, services, branchFamily, publicQueue } = await fetchTenantPageData(slug);

  if (!tenant) {
    notFound();
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://keykhalie.ir'
  ).replace(/\/+$/, '');

  const hasActiveDomain =
    tenant.customDomainStatus === 'active' && isValidCustomDomain(tenant.customDomain);
  const displayHost = hasActiveDomain
    ? tenant.customDomain!.trim().toLowerCase()
    : `${tenant.slug}.keykhalie.ir`;
  const publicUrl = hasActiveDomain
    ? `https://${displayHost}`
    : `${siteUrl}/business/${tenant.slug}`;

  const mapLinks = buildMapLinks(tenant);
  const safeChannels = (tenant.customChannels ?? [])
    .map((ch) => ({ ...ch, safeHref: safeExternalUrl(ch.url) }))
    .filter((ch): ch is typeof ch & { safeHref: string } => Boolean(ch.safeHref));

  const waitingCount = publicQueue.filter((q) => q.status === 'waiting').length;
  const calledEntry = publicQueue.find((q) => q.status === 'called');

  const parentBranch =
    tenant.parentTenantId && tenant.branchLinkStatus === 'approved'
      ? branchFamily.find((b) => b.id === tenant.parentTenantId)
      : undefined;

  const localBusinessSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: tenant.name,
    description: tenant.description || tenant.tagline || tenant.name,
    url: publicUrl,
    ...(tenant.phone ? { telephone: tenant.phone } : {}),
    ...(typeof tenant.lat === 'number' && typeof tenant.lng === 'number'
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: tenant.lat,
            longitude: tenant.lng,
          },
        }
      : {}),
    ...(safeChannels.length > 0 ? { sameAs: safeChannels.map((c) => c.safeHref) } : {}),
    ...(parentBranch
      ? {
          branchOf: {
            '@type': 'Organization',
            name: parentBranch.name,
            url: `${siteUrl}/business/${parentBranch.slug}`,
          },
        }
      : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: tenant.city || '',
      streetAddress: tenant.address || tenant.neighborhood || '',
      addressCountry: 'IR',
    },
    ...(services.length > 0
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: `خدمات ${tenant.name}`,
            itemListElement: services.slice(0, 12).map((svc) => ({
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: svc.name,
              },
              price: String(svc.price),
              priceCurrency: 'IRR',
            })),
          },
        }
      : {}),
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(localBusinessSchema).replace(/</g, '\\u003c')}
      </script>

      <main className="space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-teal-700 font-semibold" dir="ltr">
              {displayHost}
            </span>
            {tenant.isVerifiedByAdmin && (
              <span className="font-bold text-emerald-700">تاییدشده</span>
            )}
            {tenant.branchLabel && (
              <span className="text-slate-600 font-medium">{tenant.branchLabel}</span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">{tenant.name}</h1>
          {tenant.tagline && <p className="text-sm text-slate-600">{tenant.tagline}</p>}
          {tenant.description && <p className="text-sm text-slate-700 leading-7">{tenant.description}</p>}

          {mapLinks.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {mapLinks.map((lnk) => (
                <a
                  key={lnk.id}
                  href={lnk.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-teal-700 hover:text-teal-800 transition-colors"
                >
                  {lnk.label}
                </a>
              ))}
            </div>
          )}

          {safeChannels.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
              {safeChannels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-teal-700 hover:underline"
                >
                  {ch.label}
                </a>
              ))}
            </div>
          )}
        </section>

        {publicQueue.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">صف حضوری زنده</h2>
              <p className="text-xs text-slate-600 mt-1">
                {waitingCount.toLocaleString('fa-IR')} نفر در انتظار
                {calledEntry ? ` · نوبت فراخوان‌شده: شماره ${calledEntry.number.toLocaleString('fa-IR')}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {publicQueue.slice(0, 6).map((row) => (
                <span
                  key={`${row.status}-${row.number}`}
                  className={`rounded-lg px-2.5 py-1 font-semibold border ${
                    row.status === 'called'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  شماره {row.number.toLocaleString('fa-IR')} ({row.displayLabel})
                </span>
              ))}
            </div>
          </section>
        )}

        {branchFamily.length >= 2 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">سایر شعب این برند</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {branchFamily.map((branch) => {
                const isCurrent = branch.id === tenant.id;
                return (
                  <a
                    key={branch.id}
                    href={`/business/${branch.slug}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`rounded-xl border p-3 text-sm transition-colors ${
                      isCurrent
                        ? 'border-teal-700 bg-teal-50/60 text-teal-900 font-bold'
                        : 'border-slate-200 hover:border-teal-700 text-slate-800'
                    }`}
                  >
                    <div>{branch.branchLabel || branch.name}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {branch.city} {branch.neighborhood ? `· ${branch.neighborhood}` : ''}
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">خدمات و نوبت‌دهی</h2>
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {services.map((svc) => (
              <div key={svc.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-sm text-slate-900">{svc.name}</div>
                  <div className="text-xs text-slate-500">{svc.durationMinutes} دقیقه</div>
                </div>
                <div className="text-sm font-semibold text-teal-700">
                  {svc.price > 0 ? `${svc.price.toLocaleString('fa-IR')} تومان` : 'رایگان'}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
        <a href="/" className="font-semibold text-teal-700 hover:underline">
          بازگشت به صفحه اصلی کی خالیه
        </a>
        <nav aria-label="پیوندهای قانونی" className="flex flex-wrap items-center gap-4">
          {LEGAL_FOOTER_LINKS.map((link) => (
            <a
              key={link.slug}
              href={`/page/${link.slug}`}
              className="hover:text-teal-700 font-medium transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
