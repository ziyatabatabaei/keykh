import type { Metadata } from 'next';
import React from 'react';

const WP_BASE_URL = (process.env.WP_BASE_URL || 'https://kk.keykhalie.ir').replace(/\/+$/, '');

interface PlanRecord {
  id: string;
  name: string;
  tagline?: string;
  monthlyPrice: number;
  maxServices?: number;
  maxGalleryItems?: number;
  maxMonthlyBookings?: number;
  recommended?: boolean;
  isActive?: boolean;
}

export const metadata: Metadata = {
  title: 'تعرفه‌ها و پلن‌های اشتراک | کی خالیه',
  description:
    'مقایسه پلن‌های رایگان، حرفه‌ای و رشد کی خالیه برای مدیریت نوبت‌دهی آنلاین، پیامک یادآوری، درگاه پرداخت و شعب چندگانه.',
  alternates: { canonical: '/plans' },
  robots: { index: true, follow: true },
};

async function loadPlans(): Promise<PlanRecord[]> {
  try {
    const res = await fetch(`${WP_BASE_URL}/wp-json/kk/v1/bootstrap`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { plans?: PlanRecord[] };
    return (data.plans ?? []).filter((p) => p.isActive !== false);
  } catch {
    return [];
  }
}

export default async function PlansSsrPage() {
  const plans = await loadPlans();

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8" dir="rtl">
      <main className="space-y-8">
        <nav aria-label="مسیر صفحه" className="text-xs text-slate-500 flex items-center gap-2">
          <a href="/" className="hover:text-teal-700">صفحه اصلی</a>
          <span>/</span>
          <span className="text-slate-800 font-semibold">تعرفه‌ها و پلن‌ها</span>
        </nav>

        <section className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            تعرفه‌ها و پلن‌های اشتراک کی خالیه
          </h1>
          <p className="text-sm text-slate-600 leading-7">
            شروع رایگان بدون محدودیت زمانی و امکان ارتقا به امکانات حرفه‌ای، پیامک خودکار و مدیریت شعب.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border bg-white p-6 space-y-4 ${
                plan.recommended ? 'border-teal-700 ring-1 ring-teal-700/20' : 'border-slate-200'
              }`}
            >
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900">{plan.name}</h2>
                {plan.tagline && <p className="text-xs text-slate-600 leading-6">{plan.tagline}</p>}
              </div>
              <div className="text-2xl font-black text-teal-700">
                {plan.monthlyPrice === 0
                  ? 'رایگان'
                  : `${plan.monthlyPrice.toLocaleString('fa-IR')} تومان / ماه`}
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 border-t border-slate-100 pt-3">
                {typeof plan.maxServices === 'number' && (
                  <li>سقف خدمات: {plan.maxServices.toLocaleString('fa-IR')} مورد</li>
                )}
                {typeof plan.maxGalleryItems === 'number' && (
                  <li>سقف گالری: {plan.maxGalleryItems.toLocaleString('fa-IR')} تصویر</li>
                )}
                {typeof plan.maxMonthlyBookings === 'number' && (
                  <li>سقف نوبت ماهانه: {plan.maxMonthlyBookings.toLocaleString('fa-IR')} نوبت</li>
                )}
              </ul>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
