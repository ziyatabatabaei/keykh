import type { Metadata } from 'next';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'درباره کی خالیه | پلتفرم رزرو آنلاین نوبت',
  description:
    'آشنایی با ماموریت، زیرساخت و استانداردهای کی خالیه در ارائه صفحه اختصاصی و نوبت‌دهی هوشمند برای کسب‌وکارهای محلی.',
  alternates: { canonical: '/about' },
  robots: { index: true, follow: true },
};

async function loadAboutConfig(): Promise<{
  aboutTitle?: string;
  aboutSubtitle?: string;
  aboutStory?: string;
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      siteConfig?: { aboutTitle?: string; aboutSubtitle?: string; aboutStory?: string };
    };
    return data.siteConfig ?? {};
  } catch {
    return {};
  }
}

export default async function AboutSsrPage() {
  const cfg = await loadAboutConfig();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <main className="space-y-6">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">درباره ما</span>
        </nav>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {cfg.aboutTitle || 'درباره پلتفرم نوبت‌دهی کی خالیه'}
          </h1>
          <p className="text-sm text-slate-600 leading-7">
            {cfg.aboutSubtitle ||
              'کی خالیه زیرساخت یکپارچه رزرو نوبت، صف زنده حضوری و صفحه اختصاصی با ساب‌دامین برای کسب‌وکارهای خدماتی ایران است.'}
          </p>
          {cfg.aboutStory && (
            <p className="text-sm text-slate-700 leading-8 border-t border-slate-100 pt-4">
              {cfg.aboutStory}
            </p>
          )}
        </article>
      </main>
    </div>
  );
}
