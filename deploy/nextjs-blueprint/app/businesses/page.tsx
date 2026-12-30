import type { Metadata } from 'next';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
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
}

export const metadata: Metadata = {
  title: 'همه کسب‌وکارهای فعال | کی خالیه',
  description:
    'جستجو و مشاهده فهرست کامل کسب‌وکارهای فعال در کی خالیه برای رزرو آنلاین نوبت آرایشگاه، کلینیک، کافه، تعمیرگاه و گیم‌نت.',
  alternates: { canonical: '/businesses' },
  robots: { index: true, follow: true },
};

async function loadDirectory(): Promise<{
  categories: CategoryRecord[];
  tenants: TenantRecord[];
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { categories: [], tenants: [] };
    const data = (await res.json()) as {
      categories?: CategoryRecord[];
      tenants?: TenantRecord[];
    };
    return {
      categories: data.categories ?? [],
      tenants: (data.tenants ?? []).filter((t) => t.isActive !== false),
    };
  } catch {
    return { categories: [], tenants: [] };
  }
}

export default async function AllBusinessesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const query = (sp.q ?? '').trim();
  const { categories, tenants } = await loadDirectory();
  const qLower = query.toLowerCase();
  const filtered = qLower
    ? tenants.filter((t) =>
        [t.name, t.tagline, t.city, t.neighborhood, t.branchLabel]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(qLower)),
      )
    : tenants;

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
        name: 'فهرست کسب‌وکارهای کی خالیه',
        url: `${siteUrl}/businesses`,
        inLanguage: 'fa-IR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'کسب‌وکارها', item: `${siteUrl}/businesses` },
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
          <span className="text-slate-800 font-semibold">همه کسب‌وکارها</span>
        </nav>

        <section className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {query ? `نتایج جستجو برای «${query}»` : 'کسب‌وکارهای فعال در کی خالیه'}
          </h1>
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {categories.map((cat) => (
                <a
                  key={cat.id}
                  href={`/businesses/${cat.slug}`}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-teal-700"
                >
                  {cat.name}
                </a>
              ))}
            </div>
          )}
        </section>

        {filtered.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            کسب‌وکار فعالی مطابق جستجوی شما پیدا نشد.
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((tenant) => (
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
              </a>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
