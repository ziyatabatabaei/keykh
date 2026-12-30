import type { Metadata } from 'next';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface GuideArticleRecord {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  category?: string;
  readTime?: string;
  enabled?: boolean;
}

export const metadata: Metadata = {
  title: 'مجله و راهنمای نوبت‌دهی | کی خالیه',
  description:
    'مقالات آموزشی مدیریت نوبت‌دهی آنلاین، کاهش کنسلی، سئوی محلی و مدیریت صف زنده برای کسب‌وکارهای خدماتی.',
  alternates: { canonical: '/articles' },
  robots: { index: true, follow: true },
};

async function loadArticles(): Promise<GuideArticleRecord[]> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      siteConfig?: { articles?: GuideArticleRecord[] };
    };
    return (data.siteConfig?.articles ?? []).filter((a) => a.enabled !== false);
  } catch {
    return [];
  }
}

export default async function ArticlesIndexPage() {
  const articles = await loadArticles();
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
        name: 'مجله و راهنماهای کی خالیه',
        url: `${siteUrl}/articles`,
        inLanguage: 'fa-IR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'مقالات', item: `${siteUrl}/articles` },
        ],
      },
    ],
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(schemaJsonLd).replace(/</g, '\\u003c')}
      </script>

      <main className="space-y-8">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">مجله و راهنماها</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          مجله و راهنمای رشد کسب‌وکارهای نوبت‌دهی
        </h1>

        {articles.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            هنوز مقاله‌ای منتشر نشده است.
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {articles.map((art) => (
              <a
                key={art.id}
                href={`/article/${art.slug || art.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 hover:border-teal-700 transition-colors"
              >
                <div className="text-xs font-bold text-teal-700">
                  {art.category || 'راهنمای کاربردی'}
                  {art.readTime ? ` · ${art.readTime}` : ''}
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">{art.title}</h2>
                <p className="text-xs text-slate-600 leading-6">{art.excerpt}</p>
              </a>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
