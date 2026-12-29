import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface CustomPageSectionRecord {
  id?: string;
  heading: string;
  body: string;
}

interface CustomPageRecord {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  metaDescription?: string;
  sections?: CustomPageSectionRecord[];
  isPublished?: boolean;
  updatedAt?: string;
}

const LEGAL_FOOTER_LINKS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: 'terms', label: 'قوانین و مقررات' },
  { slug: 'privacy', label: 'حریم خصوصی' },
  { slug: 'refund-policy', label: 'لغو و بازگشت وجه' },
  { slug: 'collaboration-guide', label: 'راهنمای همکاری' },
];

async function fetchCustomPage(slug: string): Promise<CustomPageRecord | null> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      siteConfig?: { customPages?: CustomPageRecord[] };
    };
    const pages = data.siteConfig?.customPages ?? [];
    const found = pages.find((p) => p.slug === slug && p.isPublished !== false) ?? null;
    return found;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchCustomPage(slug);
  if (!page) {
    return {
      title: 'صفحه پیدا نشد | کی خالیه',
      robots: { index: false, follow: false },
    };
  }
  const title = `${page.title} | کی خالیه`;
  const description = page.metaDescription || page.subtitle || page.title;
  return {
    title,
    description,
    alternates: { canonical: `/page/${page.slug}` },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'fa_IR',
      url: `/page/${page.slug}`,
    },
  };
}

export default async function CustomStaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await fetchCustomPage(slug);
  if (!page) {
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
        '@type': 'WebPage',
        name: page.title,
        description: page.metaDescription || page.subtitle || page.title,
        url: `${siteUrl}/page/${page.slug}`,
        inLanguage: 'fa-IR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: siteUrl },
          {
            '@type': 'ListItem',
            position: 2,
            name: page.title,
            item: `${siteUrl}/page/${page.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(schemaJsonLd).replace(/</g, '\\u003c')}
      </script>

      <main className="space-y-8">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">{page.title}</span>
        </nav>

        <section className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{page.title}</h1>
          {page.subtitle && (
            <p className="text-sm text-slate-600 leading-7">{page.subtitle}</p>
          )}
        </section>

        <article className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {(page.sections ?? []).map((sec, idx) => (
            <section key={sec.id || `sec-${idx}`} className="p-6 space-y-2">
              <h2 className="text-base font-bold text-slate-900">{sec.heading}</h2>
              <p className="text-sm text-slate-700 leading-8 whitespace-pre-line">{sec.body}</p>
            </section>
          ))}
        </article>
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
