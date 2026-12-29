import { memo, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Navigation, Radio } from 'lucide-react';
import { computeLiveFreeNowRadar } from '@/src/lib/phase5Helpers';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import type { KeyKhalieDatabase } from '@/src/types/contracts';

interface LiveFreeNowRadarProps {
  db: KeyKhalieDatabase;
  cityFilter?: string;
  categoryId?: string;
  categoryName?: string;
  onOpenTenant: (slug: string) => void;
  onSendOnWay?: (tenantId: string, desiredTime: string, etaMinutes: number) => void;
}

const MOBILE_INITIAL_LIMIT = 3;

export const LiveFreeNowRadar = memo(function LiveFreeNowRadar({
  db,
  cityFilter,
  categoryId,
  categoryName,
  onOpenTenant,
  onSendOnWay,
}: LiveFreeNowRadarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [windowMin, setWindowMin] = useState<30 | 60 | 90>(60);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [showAllMobile, setShowAllMobile] = useState(false);

  const candidates = useMemo(
    () => computeLiveFreeNowRadar(db, windowMin, new Date(), cityFilter, categoryId).slice(0, 6),
    [db, windowMin, cityFilter, categoryId],
  );

  const extraMobileCount = Math.max(0, candidates.length - MOBILE_INITIAL_LIMIT);

  return (
    <section className="kk-surface rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="kk-live-free-radar-body"
        className="w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2.5 text-right cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
            <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[13.5px] sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-5">
              الان چه کسی خالیه؟
            </h2>
            <p className="text-[11px] sm:text-[11.5px] text-slate-600 dark:text-slate-300 leading-4 sm:leading-5 tabular-nums">
              {candidates.length > 0
                ? `${toPersianDigits(candidates.length)} زمان آزاد در ${toPersianDigits(windowMin)} دقیقه آینده${categoryName ? ` · فقط ${categoryName}` : ''}`
                : categoryName
                  ? `برای بررسی زمان‌های آزاد «${categoryName}» باز کنید`
                  : 'برای بررسی نزدیک‌ترین زمان‌های آزاد باز کنید'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 dark:text-blue-400 shrink-0 whitespace-nowrap">
          <span>{isOpen ? 'بستن' : 'مشاهده'}</span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {isOpen && (
        <div
          id="kk-live-free-radar-body"
          className="px-3.5 pb-3.5 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5 sm:space-y-3"
        >
          <div
            className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-0.5 sm:p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-full sm:w-auto"
            role="group"
            aria-label="بازه زمانی آزاد"
          >
            {([30, 60, 90] as const).map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setWindowMin(min)}
                className={`min-h-[30px] sm:min-h-[32px] px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  windowMin === min
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <span className="sm:hidden">تا {toPersianDigits(min)} د</span>
                <span className="hidden sm:inline">تا {toPersianDigits(min)} دقیقه</span>
              </button>
            ))}
          </div>

          {candidates.length === 0 ? (
            <p className="text-[11.5px] sm:text-xs text-slate-500 dark:text-slate-400 py-1.5 sm:py-2 leading-5">
              {categoryName
                ? `در بازه ${toPersianDigits(windowMin)} دقیقه آینده برای «${categoryName}» زمان خالی پیدا نشد؛ بازه را روی ۹۰ دقیقه قرار دهید.`
                : `در بازه ${toPersianDigits(windowMin)} دقیقه آینده زمان خالی پیدا نشد؛ بازه را روی ۹۰ دقیقه قرار دهید.`}
            </p>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {candidates.map((item, idx) => {
                  const key = `${item.tenant.id}-${item.startTime}`;
                  const sent = Boolean(sentIds[key]);
                  const hiddenOnMobile = !showAllMobile && idx >= MOBILE_INITIAL_LIMIT;
                  return (
                    <div
                      key={key}
                      className={`${
                        hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                      } py-2.5 sm:py-3 flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-xs`}
                    >
                      <div className="min-w-0 space-y-0.5 flex-1">
                        <div className="flex items-start justify-between sm:justify-start gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenTenant(item.tenant.slug)}
                            className="text-[13px] sm:text-sm font-bold text-slate-900 dark:text-slate-50 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer text-right leading-5 break-words"
                          >
                            {item.tenant.name}
                          </button>
                          <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            ({item.categoryName} · {item.tenant.city})
                          </span>
                          <span className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums mt-0.5">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span className="font-mono-num">{toPersianDigits(item.startTime)}</span>
                            <span className="text-[10.5px] font-semibold">
                              · {item.minutesAway === 0 ? 'الان' : `${toPersianDigits(item.minutesAway)}د`}
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums leading-4 sm:leading-5">
                          <span className="hidden sm:inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              ساعت <span className="font-mono-num">{toPersianDigits(item.startTime)}</span>
                            </span>
                          </span>
                          <span className="hidden sm:inline">
                            {item.minutesAway === 0
                              ? 'همین الان آزاد'
                              : `${toPersianDigits(item.minutesAway)} دقیقه دیگر`}
                          </span>
                          <span className="sm:hidden text-slate-500 dark:text-slate-400">
                            {item.tenant.city}
                          </span>
                          <span className="sm:hidden text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="break-words">{item.serviceName}</span>
                          {item.price > 0 && (
                            <>
                              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {formatPersianPrice(item.price)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div
                        className={`${
                          onSendOnWay ? 'grid grid-cols-2' : 'flex'
                        } sm:flex sm:items-center gap-1.5 sm:gap-2 shrink-0`}
                      >
                        {onSendOnWay && (
                          <button
                            type="button"
                            disabled={sent}
                            onClick={() => {
                              onSendOnWay(
                                item.tenant.id,
                                item.startTime,
                                Math.max(5, Math.min(90, item.minutesAway || 15)),
                              );
                              setSentIds((prev) => ({ ...prev, [key]: true }));
                            }}
                            className="min-h-[34px] inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          >
                            <Navigation className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                            <span>{sent ? 'اطلاع داده شد' : 'دارم میام!'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenTenant(item.tenant.slug)}
                          className={`${
                            onSendOnWay ? '' : 'w-full sm:w-auto'
                          } min-h-[34px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[11.5px] font-bold cursor-pointer whitespace-nowrap`}
                        >
                          رزرو فوری
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {extraMobileCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllMobile((prev) => !prev)}
                  className="sm:hidden w-full min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700/80 text-[11.5px] font-bold text-teal-700 dark:text-blue-400 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>
                    {showAllMobile
                      ? 'نمایش کمتر'
                      : `نمایش ${toPersianDigits(extraMobileCount)} مورد دیگر`}
                  </span>
                  {showAllMobile ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
});
