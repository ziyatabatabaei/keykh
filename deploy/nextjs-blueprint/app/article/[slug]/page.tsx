import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface GuideArticleRecord {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  category?: string;
  authorName?: string;
  publishedAt?: string;
  readTime?: string;
  paragraphs?: string[];
  enabled?: boolean;
}

async function loadArticle(slugOrId: string): Promise<GuideArticleRecord | null> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      siteConfig?: { articles?: GuideArticleRecord[] };
    };
    const items = (data.siteConfig?.articles ?? []).filter((a) => a.enabled !== false);
    return items.find((a) => a.slug === slugOrId || a.id === slugOrId) ?? null;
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
  const article = await loadArticle(slug);
  if (!article) {
    return {
      title: 'مقاله پیدا نشد | کی خالیه',
      robots: { index: false, follow: false },
    };
  }
  const canonicalSlug = article.slug || article.id;
  return {
    title: `${article.title} | کی خالیه`,
    description: article.excerpt,
    alternates: { canonical: `/article/${canonicalSlug}` },
    robots: { index: true, follow: true },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: 'article',
      locale: 'fa_IR',
      url: `/article/${canonicalSlug}`,
    },
  };
}

export default async function ArticleDetailSsrPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) {
    notFound();
  }

  const canonicalSlug = article.slug || article.id;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://keykhalie.ir'
  ).replace(/\/+$/, '');

  const schemaJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: article.excerpt,
        author: { '@type': 'Organization', name: article.authorName || 'تحریریه کی خالیه' },
        datePublished: article.publishedAt,
        inLanguage: 'fa-IR',
        mainEntityOfPage: `${siteUrl}/article/${canonicalSlug}`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'صفحه اصلی', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'مقالات', item: `${siteUrl}/articles` },
          {
            '@type': 'ListItem',
            position: 3,
            name: article.title,
            item: `${siteUrl}/article/${canonicalSlug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <script type="application/ld+json">
        {JSON.stringify(schemaJsonLd).replace(/</g, '\\u003c')}
      </script>

      <main className="space-y-6">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <a href="/articles" className="hover:text-teal-700">مقالات</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">{article.title}</span>
        </nav>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="text-xs font-bold text-teal-700">
            {article.category || 'راهنمای کاربردی'}
            {article.readTime ? ` · ${article.readTime}` : ''}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
            {article.title}
          </h1>
          <p className="text-sm font-medium text-slate-600 leading-7 border-b border-slate-200 pb-4">
            {article.excerpt}
          </p>
          <div className="space-y-4 text-sm text-slate-700 leading-8">
            {(article.paragraphs ?? [article.excerpt]).map((p, idx) => (
              <p key={`p-${idx}`}>{p}</p>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
