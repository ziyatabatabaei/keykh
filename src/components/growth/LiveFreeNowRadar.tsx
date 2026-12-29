import { memo, useMemo, useState } from 'react';
import { Clock, Navigation, Radio } from 'lucide-react';
import { computeLiveFreeNowRadar } from '@/src/lib/phase5Helpers';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import type { KeyKhalieDatabase } from '@/src/types/contracts';

interface LiveFreeNowRadarProps {
  db: KeyKhalieDatabase;
  cityFilter?: string;
  onOpenTenant: (slug: string) => void;
  onSendOnWay?: (tenantId: string, desiredTime: string, etaMinutes: number) => void;
}

export const LiveFreeNowRadar = memo(function LiveFreeNowRadar({
  db,
  cityFilter,
  onOpenTenant,
  onSendOnWay,
}: LiveFreeNowRadarProps) {
  const [windowMin, setWindowMin] = useState<30 | 60 | 90>(60);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const candidates = useMemo(
    () => computeLiveFreeNowRadar(db, windowMin, new Date(), cityFilter).slice(0, 6),
    [db, windowMin, cityFilter],
  );

  return (
    <section className="kk-surface rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
              الان چه کسی خالیه؟
            </h2>
            <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
              نزدیک‌ترین زمان‌های خالی قابل رزرو در بازه پیش‌رو
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 self-start sm:self-center shrink-0">
          {([30, 60, 90] as const).map((min) => (
            <button
              key={min}
              type="button"
              onClick={() => setWindowMin(min)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                windowMin === min
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              تا {toPersianDigits(min)} دقیقه
            </button>
          ))}
        </div>
      </div>

      {candidates.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
          در بازه {toPersianDigits(windowMin)} دقیقه آینده زمان خالی پیدا نشد؛ بازه را روی ۹۰ دقیقه قرار دهید یا لیست کسب‌وکارها را ببینید.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {candidates.map((item) => {
            const key = `${item.tenant.id}-${item.startTime}`;
            const sent = Boolean(sentIds[key]);
            return (
              <div
                key={key}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTenant(item.tenant.slug)}
                      className="text-sm font-bold text-slate-900 dark:text-slate-50 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer text-right break-words"
                    >
                      {item.tenant.name}
                    </button>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      ({item.categoryName} · {item.tenant.city})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        ساعت <span className="font-mono-num">{toPersianDigits(item.startTime)}</span>
                      </span>
                    </span>
                    <span>
                      {item.minutesAway === 0
                        ? 'همین الان آزاد'
                        : `${toPersianDigits(item.minutesAway)} دقیقه دیگر`}
                    </span>
                    <span className="break-words">{item.serviceName}</span>
                    {item.price > 0 && <span>{formatPersianPrice(item.price)}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onSendOnWay && (
                    <button
                      type="button"
                      disabled={sent}
                      onClick={() => {
                        onSendOnWay(item.tenant.id, item.startTime, Math.max(5, Math.min(90, item.minutesAway || 15)));
                        setSentIds((prev) => ({ ...prev, [key]: true }));
                      }}
                      className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-1.5 text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>{sent ? 'اطلاع داده شد' : 'دارم میام!'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenTenant(item.tenant.slug)}
                    className="min-h-[34px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1.5 text-[11.5px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    رزرو فوری
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
