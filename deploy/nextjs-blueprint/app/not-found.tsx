import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';

export const metadata: Metadata = {
  title: 'صفحه پیدا نشد (۴۰۴) | کی خالیه',
  description: 'صفحه یا نشانی درخواستی در سامانه نوبت‌دهی کی خالیه پیدا نشد.',
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Next.js App Router 404 View (Option 2 — Brand-aligned KeyKhalie design).
 * Automatically rendered with HTTP status 404 for unmatched routes and `notFound()`.
 */
export default function NotFoundPage() {
  return (
    <main
      dir="rtl"
      className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
    >
      <section
        aria-labelledby="kk-next-not-found-title"
        className="rounded-3xl border border-slate-300/60 bg-white p-6 sm:p-10 text-center space-y-6 shadow-sm"
      >
        <div className="mx-auto w-44 sm:w-52 select-none" aria-hidden="true">
          <svg
            viewBox="0 0 220 156"
            className="w-full h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line
              x1="20"
              y1="142"
              x2="200"
              y2="142"
              stroke="#CBD5E1"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="4 6"
            />
            <rect
              x="34"
              y="20"
              width="152"
              height="112"
              rx="18"
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth="2"
            />
            <rect x="64" y="12" width="10" height="16" rx="5" fill="#0F766E" />
            <rect x="146" y="12" width="10" height="16" rx="5" fill="#0F766E" />
            <line x1="48" y1="46" x2="172" y2="46" stroke="#E2E8F0" strokeWidth="1.5" />
            <rect
              x="60"
              y="58"
              width="100"
              height="52"
              rx="12"
              fill="#FFFFFF"
              stroke="#0F766E"
              strokeOpacity="0.65"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <text
              x="110"
              y="93"
              textAnchor="middle"
              fill="#115E59"
              fontWeight="900"
              style={{ fontSize: '28px', letterSpacing: '0.06em' }}
            >
              ۴۰۴
            </text>
            <circle
              cx="166"
              cy="112"
              r="14"
              fill="#FFFFFF"
              stroke="#0F766E"
              strokeWidth="2"
            />
            <path
              d="M166 105V112L171 115"
              stroke="#0F766E"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="space-y-3">
          <p className="text-xs sm:text-sm font-bold text-teal-700">
            خطای ۴۰۴ · مسیر نامعتبر
          </p>
          <h1
            id="kk-next-not-found-title"
            className="text-xl sm:text-3xl font-black text-slate-900 leading-snug"
          >
            این ساعت و این صفحه پیدا نشد!
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-7">
            نشانی واردشده در «کی خالیه» ثبت نشده یا ممکن است جابه‌جا شده باشد. از گزینه‌های زیر برای بازگشت به صفحه اصلی یا مشاهده کسب‌وکارهای فعال استفاده کنید.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 text-sm font-bold whitespace-nowrap"
          >
            بازگشت به صفحه اصلی
          </Link>
          <Link
            href="/businesses"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-slate-50 hover:border-teal-700 text-slate-800 px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            مشاهده کسب‌وکارها
          </Link>
        </div>
      </section>
    </main>
  );
}
