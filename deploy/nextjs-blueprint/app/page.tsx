import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface BootstrapPreview {
  tenants?: Array<{
    id: string;
    slug: string;
    name: string;
    tagline?: string;
    city?: string;
    neighborhood?: string;
    businessStructure?: 'single' | 'multi_branch';
    branchLabel?: string;
    isVerifiedByAdmin?: boolean;
  }>;
  categories?: Array<{ id: string; slug: string; name: string }>;
}

async function loadSsrBootstrap(): Promise<BootstrapPreview> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return {};
    return (await res.json()) as BootstrapPreview;
  } catch {
    return {};
  }
}

export default async function HomePage() {
  const data = await loadSsrBootstrap();
  const tenants = data.tenants ?? [];
  const categories = data.categories ?? [];
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://keykhalie.ir'
  ).replace(/\/+$/, '');

  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'کی خالیه',
        alternateName: 'KeyKhalie',
        url: siteUrl,
        inLanguage: 'fa-IR',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
      },
      {
        '@type': 'Organization',
        name: 'کی خالیه',
        url: siteUrl,
        logo: `${siteUrl}/icon.svg`,
      },
    ],
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-12 space-y-10" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(homeJsonLd).replace(/</g, '\\u003c')}
      </script>
      <section className="space-y-4">
        <h1 className="text-3xl font-extrabold text-slate-900">
          کی خالیه — رزرو آنلاین نوبت و مدیریت هوشمند صف
        </h1>
        <p className="text-base text-slate-600 max-w-2xl leading-7">
          بخش‌های عمومی از WordPress Headless ({WP_BASE_URL}) با رندر سمت سرور Next.js بارگذاری می‌شوند.
        </p>
      </section>

      {categories.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">صنف‌های فعال</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <a
                key={cat.id}
                href={`/businesses/${cat.slug}`}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-teal-700"
              >
                {cat.name}
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">کسب‌وکارهای فعال</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tenants.map((tenant) => (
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
              <p className="text-xs text-slate-600">{tenant.tagline}</p>
              <div className="text-xs text-teal-700 font-medium">
                {tenant.city} · {tenant.neighborhood}
                {tenant.branchLabel ? ` · ${tenant.branchLabel}` : ''}
              </div>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
