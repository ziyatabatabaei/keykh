import type { Metadata } from 'next';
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
  heroBgColor?: string;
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

async function fetchTenantPageData(slug: string): Promise<{
  tenant: TenantBootstrapRecord | null;
  services: ServiceBootstrapRecord[];
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return { tenant: null, services: [] };
    const data = (await res.json()) as {
      tenants?: TenantBootstrapRecord[];
      services?: ServiceBootstrapRecord[];
    };
    const tenant = (data.tenants ?? []).find((t) => t.slug === slug) ?? null;
    const services = tenant
      ? (data.services ?? []).filter((s) => s.tenantId === tenant.id)
      : [];
    return { tenant, services };
  } catch {
    return { tenant: null, services: [] };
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
  const title = `${tenant.name} | رزرو آنلاین نوبت در کی خالیه`;
  const description = `${tenant.tagline || ''} — ${tenant.city || ''} ${tenant.neighborhood || ''}`.trim();
  return {
    title,
    description,
    alternates: {
      canonical: `/business/${tenant.slug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      type: 'profile',
      locale: 'fa_IR',
      url: `/business/${tenant.slug}`,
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
  const { tenant, services } = await fetchTenantPageData(slug);

  if (!tenant) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3" dir="rtl">
        <h1 className="text-2xl font-bold text-slate-900">کسب‌وکار پیدا نشد</h1>
        <p className="text-sm text-slate-600">آدرس ساب‌دامین یا اسلاگ معتبر نیست.</p>
      </main>
    );
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://keykhalie.ir'
  ).replace(/\/+$/, '');

  const localBusinessSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: tenant.name,
    description: tenant.description || tenant.tagline || tenant.name,
    url: `${siteUrl}/business/${tenant.slug}`,
    ...(tenant.phone ? { telephone: tenant.phone } : {}),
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
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(localBusinessSchema).replace(/</g, '\\u003c')}
      </script>
      <header className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
        <div className="text-xs text-teal-700 font-semibold">{tenant.slug}.keykhalie.ir</div>
        <h1 className="text-2xl font-extrabold text-slate-900">{tenant.name}</h1>
        {tenant.tagline && <p className="text-sm text-slate-600">{tenant.tagline}</p>}
        {tenant.description && <p className="text-sm text-slate-700 leading-7">{tenant.description}</p>}
      </header>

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
  );
}
