import { memo } from 'react';
import { MessageSquarePlus, ShieldCheck } from 'lucide-react';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { SMS_CREDIT_PACKS } from '@/src/lib/phase4Helpers';

interface SmsCreditsCardProps {
  creditsBalance?: number;
  totalPurchased?: number;
  onPurchasePack?: (packId: string) => void;
}

export const SmsCreditsCard = memo(function SmsCreditsCard({
  creditsBalance = 100,
  totalPurchased = 100,
  onPurchasePack,
}: SmsCreditsCardProps) {
  const denom = Math.max(100, totalPurchased, creditsBalance);
  const pct = Math.max(0, Math.min(100, Math.round((creditsBalance / denom) * 100)));

  return (
    <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquarePlus className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              اعتبار و بسته‌های پیامک
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              برای یادآوری نوبت، لیست انتظار و کمپین‌های بازگشت مشتری
            </p>
          </div>
        </div>
        <div className="text-left shrink-0">
          <div className="text-lg font-black text-teal-700 dark:text-blue-400 tabular-nums">
            {toPersianDigits(creditsBalance)} پیامک
          </div>
          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
            از کل {toPersianDigits(denom)} اعتبار
          </div>
        </div>
      </div>

      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            pct <= 20
              ? 'bg-rose-500'
              : pct <= 45
                ? 'bg-amber-500'
                : 'bg-teal-600 dark:bg-blue-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
        {SMS_CREDIT_PACKS.map((pack) => (
          <div
            key={pack.id}
            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
          >
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 break-words">
                  {pack.title}
                </span>
                {pack.badge && (
                  <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                    ({pack.badge})
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {toPersianDigits(pack.credits)} اعتبار پیامک · {formatPersianPrice(pack.priceToman)}
              </div>
            </div>
            {onPurchasePack && (
              <button
                type="button"
                onClick={() => onPurchasePack(pack.id)}
                className="min-h-[36px] inline-flex items-center justify-center rounded-xl border border-teal-700/40 dark:border-blue-400/40 bg-teal-50/70 dark:bg-blue-950/30 hover:bg-teal-700 hover:text-white dark:hover:bg-blue-500 dark:hover:text-slate-950 text-teal-800 dark:text-blue-300 px-3.5 py-1.5 text-xs font-bold transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                افزایش اعتبار (پیش‌نمایش)
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
        <span>
          در نسخه پیش‌نمایش، خرید بسته پیامک به‌صورت شبیه‌سازی‌شده ثبت می‌شود و پس از اتصال درگاه و پنل پیامک واقعی روی سرور فعال خواهد شد.
        </span>
      </p>
    </section>
  );
});
