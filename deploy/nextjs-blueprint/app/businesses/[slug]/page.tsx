import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  description?: string;
}

interface TenantRecord {
  id: string;
  slug: string;
  name: string;
  categoryId?: string;
  tagline?: string;
  city?: string;
  neighborhood?: string;
  branchLabel?: string;
  isActive?: boolean;
  isVerifiedByAdmin?: boolean;
  customDomain?: string | null;
  customDomainStatus?: string;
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

async function fetchCategoryDirectory(slug: string): Promise<{
  category: CategoryRecord | null;
  tenants: TenantRecord[];
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { category: null, tenants: [] };
    const data = (await res.json()) as {
      categories?: CategoryRecord[];
      tenants?: TenantRecord[];
    };
    const category = (data.categories ?? []).find((c) => c.slug === slug) ?? null;
    if (!category) return { category: null, tenants: [] };
    const tenants = (data.tenants ?? []).filter(
      (t) => t.isActive !== false && t.categoryId === category.id,
    );
    return { category, tenants };
  } catch {
    return { category: null, tenants: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await fetchCategoryDirectory(slug);
  if (!category) {
    return {
      title: 'دسته‌بندی پیدا نشد | کی خالیه',
      robots: { index: false, follow: false },
    };
  }
  const title = `${category.name} — رزرو آنلاین نوبت | کی خالیه`;
  const description =
    category.description ||
    `فهرست کسب‌وکارهای فعال در صنف ${category.name} با امکان مشاهده زمان‌های خالی و رزرو آنلاین در کی خالیه.`;
  return {
    title,
    description,
    alternates: { canonical: `/businesses/${category.slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'fa_IR',
      url: `/businesses/${category.slug}`,
    },
  };
}

export default async function CategoryBusinessesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { category, tenants } = await fetchCategoryDirectory(slug);
  if (!category) {
    notFound();
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://keykhalie.ir'
  ).replace(/\/+$/, '');

  const schemaJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: category.name,
        description: category.description || `فهرست ${category.name} در کی خالیه`,
        url: `${siteUrl}/businesses/${category.slug}`,
        inLanguage: 'fa-IR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: siteUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: category.name,
            item: `${siteUrl}/businesses/${category.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(schemaJsonLd).replace(/</g, '\\u003c')}
      </script>

      <main className="space-y-8">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">{category.name}</span>
        </nav>

        <section className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{category.name}</h1>
          {category.description && (
            <p className="text-sm text-slate-600 max-w-2xl leading-7">{category.description}</p>
          )}
        </section>

        {tenants.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            در حال حاضر کسب‌وکار فعالی در این صنف ثبت نشده است.
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tenants.map((tenant) => {
              const hasActiveDomain =
                tenant.customDomainStatus === 'active' && isValidCustomDomain(tenant.customDomain);
              return (
                <a
                  key={tenant.id}
                  href={`/business/${tenant.slug}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 hover:border-teal-700 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-lg font-bold text-slate-900">{tenant.name}</div>
                    {tenant.isVerifiedByAdmin && (
                      <span className="text-[11px] font-bold text-emerald-700">تاییدشده</span>
                    )}
                  </div>
                  {tenant.tagline && <p className="text-xs text-slate-600">{tenant.tagline}</p>}
                  <div className="text-xs text-teal-700 font-medium">
                    {tenant.city} {tenant.neighborhood ? `· ${tenant.neighborhood}` : ''}
                    {tenant.branchLabel ? ` · ${tenant.branchLabel}` : ''}
                  </div>
                  {hasActiveDomain && (
                    <div className="text-[11px] text-slate-500" dir="ltr">
                      {tenant.customDomain}
                    </div>
                  )}
                </a>
              );
            })}
          </section>
        )}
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
