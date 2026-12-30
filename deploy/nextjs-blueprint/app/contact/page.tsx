import type { Metadata } from 'next';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

export const metadata: Metadata = {
  title: 'تماس و پشتیبانی | کی خالیه',
  description:
    'راه‌های ارتباطی، شماره پشتیبانی، ایمیل و پاسخگویی به درخواست‌های همکاری و پشتیبانی کسب‌وکارها در کی خالیه.',
  alternates: { canonical: '/contact' },
  robots: { index: true, follow: true },
};

async function loadContactConfig(): Promise<{
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
  supportHours?: string;
}> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      siteConfig?: {
        contactPhone?: string;
        contactEmail?: string;
        contactAddress?: string;
        supportHours?: string;
      };
    };
    return data.siteConfig ?? {};
  } catch {
    return {};
  }
}

export default async function ContactSsrPage() {
  const cfg = await loadContactConfig();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <main className="space-y-6">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">تماس با ما</span>
        </nav>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            تماس و پشتیبانی کی خالیه
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-700">
            {cfg.contactPhone && (
              <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="text-xs text-slate-500">تلفن پشتیبانی</div>
                <div className="font-bold text-slate-900" dir="ltr">
                  {cfg.contactPhone}
                </div>
              </div>
            )}
            {cfg.contactEmail && (
              <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="text-xs text-slate-500">ایمیل رسمی</div>
                <div className="font-bold text-slate-900" dir="ltr">
                  {cfg.contactEmail}
                </div>
              </div>
            )}
            {cfg.contactAddress && (
              <div className="sm:col-span-2 rounded-xl border border-slate-200 p-4 space-y-1">
                <div className="text-xs text-slate-500">نشانی دفتر</div>
                <div className="font-medium text-slate-900">{cfg.contactAddress}</div>
              </div>
            )}
            {cfg.supportHours && (
              <div className="sm:col-span-2 text-xs text-slate-600">
                ساعات پاسخگویی: {cfg.supportHours}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
