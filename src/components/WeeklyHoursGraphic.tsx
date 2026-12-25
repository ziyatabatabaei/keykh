import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import { WorkingDay } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';

interface WeeklyHoursGraphicProps {
  workingDays: WorkingDay[];
  heading?: string;
}

function parseMinutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function jsDayToPersianIndex(jsDay: number): number {
  // JS: 0=Sun..6=Sat -> Persian: 0=Sat,1=Sun,2=Mon,3=Tue,4=Wed,5=Thu,6=Fri
  return (jsDay + 1) % 7;
}

function formatDurationLabel(totalMinutes: number): string {
  if (totalMinutes <= 0) return '—';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0 && m > 0) return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
  if (h > 0) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(m)} دقیقه`;
}

export function WeeklyHoursGraphic({
  workingDays,
  heading = 'ساعات کاری هفتگی',
}: WeeklyHoursGraphicProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const todayIdx = jsDayToPersianIndex(now.getDay());
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const timeline = useMemo(() => {
    let minM = 8 * 60;
    let maxM = 22 * 60;
    for (const d of workingDays) {
      if (!d.isOpen) continue;
      const s = parseMinutes(d.startTime);
      const e = parseMinutes(d.endTime);
      if (s !== null) minM = Math.min(minM, Math.floor(s / 60) * 60);
      if (e !== null) maxM = Math.max(maxM, Math.ceil(e / 60) * 60);
    }
    minM = Math.max(0, minM);
    maxM = Math.min(24 * 60, Math.max(minM + 360, maxM));
    const span = maxM - minM;
    const midM = Math.round((minM + maxM) / 2 / 60) * 60;
    const ticks = [
      { minute: minM, label: `${toPersianDigits(String(minM / 60).padStart(2, '0'))}:۰۰` },
      { minute: midM, label: `${toPersianDigits(String(midM / 60).padStart(2, '0'))}:۰۰` },
      { minute: maxM, label: `${toPersianDigits(String(maxM / 60).padStart(2, '0'))}:۰۰` },
    ];
    return { minM, maxM, span, ticks };
  }, [workingDays]);

  const todayDay = workingDays.find((d) => d.dayIndex === todayIdx);
  const liveStatus = useMemo(() => {
    if (!todayDay || !todayDay.isOpen) {
      return {
        isOpen: false,
        title: 'امروز تعطیل است',
        detail: 'می‌توانید برای روزهای کاری پیش‌رو آنلاین نوبت بگیرید.',
      };
    }
    const s = parseMinutes(todayDay.startTime);
    const e = parseMinutes(todayDay.endTime);
    const bs = parseMinutes(todayDay.breakStart);
    const be = parseMinutes(todayDay.breakEnd);
    if (s === null || e === null || e <= s) {
      return { isOpen: false, title: 'ساعت کاری ثبت نشده', detail: '' };
    }
    if (bs !== null && be !== null && nowMinutes >= bs && nowMinutes < be) {
      return {
        isOpen: false,
        isBreak: true,
        title: 'در حال حاضر استراحت میانی',
        detail: `شروع دوباره از ساعت ${toPersianDigits(todayDay.breakEnd ?? '')}`,
      };
    }
    if (nowMinutes >= s && nowMinutes < e) {
      const rem = e - nowMinutes;
      return {
        isOpen: true,
        title: 'هم‌اکنون باز است',
        detail: `تا ساعت ${toPersianDigits(todayDay.endTime)} (${formatDurationLabel(rem)} باقی‌مانده)`,
      };
    }
    if (nowMinutes < s) {
      return {
        isOpen: false,
        title: 'هنوز شروع نشده',
        detail: `امروز از ساعت ${toPersianDigits(todayDay.startTime)} تا ${toPersianDigits(todayDay.endTime)} باز است`,
      };
    }
    return {
      isOpen: false,
      title: 'ساعت کاری امروز به پایان رسیده',
      detail: `امروز تا ساعت ${toPersianDigits(todayDay.endTime)} فعال بود`,
    };
  }, [todayDay, nowMinutes]);

  const openDaysCount = workingDays.filter((d) => d.isOpen).length;
  const nowPct =
    ((nowMinutes - timeline.minM) / timeline.span) * 100;
  const showNowMarker = nowPct >= 0 && nowPct <= 100;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="kk-section-icon-box" aria-hidden="true">
            <Clock className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {heading}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(openDaysCount)} روز فعال در هفته
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`relative flex h-2.5 w-2.5 shrink-0 ${liveStatus.isOpen ? 'text-emerald-500' : 'isBreak' in liveStatus && liveStatus.isBreak ? 'text-amber-500' : 'text-rose-500'}`}
            aria-hidden="true"
          >
            {liveStatus.isOpen && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-60 motion-reduce:hidden" />
            )}
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-current" />
          </span>
          <span
            className={`font-bold ${
              liveStatus.isOpen
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'isBreak' in liveStatus && liveStatus.isBreak
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {liveStatus.title}
          </span>
        </div>
      </div>

      {/* Single outer .kk-surface container with hairline dividers */}
      <div className="kk-surface overflow-hidden">
        {/* Live status summary strip */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 dark:bg-slate-950/40 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 font-medium">
            {liveStatus.detail || 'برنامه زمانی هفتگی بر اساس ساعت محلی'}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-sm bg-teal-600 dark:bg-teal-400 inline-block" aria-hidden="true" />
              <span>ساعت پذیرش</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-sm bg-amber-400/70 inline-block" aria-hidden="true" />
              <span>استراحت</span>
            </span>
          </div>
        </div>

        {/* Scale header (desktop/tablet) */}
        <div className="hidden sm:grid grid-cols-12 items-center gap-3 px-5 pt-3 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
          <div className="col-span-3">روز هفته</div>
          <div className="col-span-6 flex items-center justify-between" dir="ltr">
            {timeline.ticks.map((t) => (
              <span key={t.minute}>{t.label}</span>
            ))}
          </div>
          <div className="col-span-3 text-left">بازه و مدت</div>
        </div>

        {/* Days list */}
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
          {workingDays.map((day) => {
            const isToday = day.dayIndex === todayIdx;
            const s = parseMinutes(day.startTime);
            const e = parseMinutes(day.endTime);
            const bs = parseMinutes(day.breakStart);
            const be = parseMinutes(day.breakEnd);
            const hasRange = day.isOpen && s !== null && e !== null && e > s;
            const startPct = hasRange ? Math.max(0, ((s - timeline.minM) / timeline.span) * 100) : 0;
            const widthPct = hasRange
              ? Math.max(4, Math.min(100 - startPct, ((e - s) / timeline.span) * 100))
              : 0;
            const hasBreak =
              hasRange && bs !== null && be !== null && be > bs && bs >= s && be <= e;
            const breakStartPct = hasBreak ? ((bs - s) / (e - s)) * 100 : 0;
            const breakWidthPct = hasBreak ? ((be - bs) / (e - s)) * 100 : 0;
            const activeDuration = hasRange
              ? e - s - (hasBreak ? be - bs : 0)
              : 0;

            return (
              <div
                key={day.dayIndex}
                className={`px-4 sm:px-5 py-3.5 transition-colors ${
                  isToday
                    ? 'bg-teal-50/75 dark:bg-teal-950/35'
                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/25'
                }`}
              >
                <div className="grid grid-cols-12 items-center gap-x-3 gap-y-2">
                  {/* Day name */}
                  <div className="col-span-6 sm:col-span-3 flex items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        isToday
                          ? 'text-teal-800 dark:text-teal-300'
                          : day.isOpen
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-500 dark:text-slate-500'
                      }`}
                    >
                      {day.dayName}
                    </span>
                    {isToday && (
                      <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950">
                        امروز
                      </span>
                    )}
                  </div>

                  {/* Time summary on mobile right side / desktop left side */}
                  <div className="col-span-6 sm:col-span-3 sm:order-3 text-left">
                    {hasRange ? (
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-200 tabular-nums" dir="ltr">
                          {toPersianDigits(day.startTime)} – {toPersianDigits(day.endTime)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDurationLabel(activeDuration)}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                        تعطیل
                      </span>
                    )}
                  </div>

                  {/* Animated 24h bar */}
                  <div className="col-span-12 sm:col-span-6 sm:order-2">
                    <div
                      dir="ltr"
                      className="relative h-3 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
                      aria-label={
                        hasRange
                          ? `${day.dayName} از ${day.startTime} تا ${day.endTime}`
                          : `${day.dayName} تعطیل`
                      }
                    >
                      {hasRange && (
                        <div
                          className={`absolute top-0 bottom-0 rounded-full origin-left transition-transform duration-700 ease-out motion-reduce:transition-none ${
                            isToday
                              ? 'bg-gradient-to-r from-teal-700 via-teal-500 to-teal-400 dark:from-teal-500 dark:via-teal-400 dark:to-teal-300 shadow-[0_0_12px_rgba(20,184,166,0.45)]'
                              : 'bg-teal-600/85 dark:bg-teal-500/80'
                          }`}
                          style={{
                            left: `${startPct}%`,
                            width: `${widthPct}%`,
                            transform: 'scaleX(1)',
                          }}
                        >
                          {hasBreak && (
                            <span
                              title={`استراحت: ${day.breakStart} تا ${day.breakEnd}`}
                              className="absolute top-0 bottom-0 bg-amber-300/95 dark:bg-amber-400/90"
                              style={{
                                left: `${breakStartPct}%`,
                                width: `${breakWidthPct}%`,
                              }}
                            />
                          )}
                        </div>
                      )}

                      {isToday && showNowMarker && (
                        <span
                          className="absolute top-0 bottom-0 w-0.5 bg-slate-950 dark:bg-white z-10 shadow-sm"
                          style={{ left: `${nowPct}%` }}
                          title="زمان فعلی"
                        >
                          <span className="absolute -top-0.5 -left-[3px] w-2 h-2 rounded-full bg-slate-950 dark:bg-white" />
                        </span>
                      )}
                    </div>
                    {hasBreak && (
                      <div className="mt-1 text-[10.5px] text-amber-700 dark:text-amber-400 tabular-nums">
                        استراحت میانی: {toPersianDigits(day.breakStart ?? '')} تا {toPersianDigits(day.breakEnd ?? '')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
