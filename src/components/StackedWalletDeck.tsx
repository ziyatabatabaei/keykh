import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Ticket } from 'lucide-react';
import { Appointment, Tenant } from '@/src/types/contracts';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { InkStampBadge } from '@/src/components/InkStampBadge';
import { m } from '@/src/components/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

interface StackedWalletDeckProps {
  appointments: Appointment[];
  tenants: Tenant[];
  onOpenDetail: (appointment: Appointment) => void;
}

/**
 * Interactive Stacked Wallet Deck shown when a customer has 2+ active/upcoming
 * bookings. Cards fan and cycle cleanly with GPU depth transforms.
 */
export function StackedWalletDeck({
  appointments,
  tenants,
  onOpenDetail,
}: StackedWalletDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const count = appointments.length;
  const reduced = prefersReducedMotion();

  if (count < 2) return null;

  const safeActive = ((activeIndex % count) + count) % count;

  const handleNext = () => {
    playUiSound('switch');
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const handlePrev = () => {
    playUiSound('switch');
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  // Render up to 3 layered cards (back to front)
  const visibleLayers = Math.min(3, count);
  const ordered = Array.from({ length: visibleLayers }, (_, i) => {
    const depth = visibleLayers - 1 - i; // 2 (back) -> 1 -> 0 (front)
    const idx = (safeActive + depth) % count;
    return { appt: appointments[idx], depth, idx };
  });

  return (
    <section
      aria-label="کیف نوبت‌های پیش‌رو"
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50">
            کیف نوبت‌های پیش‌رو ({toPersianDigits(count)})
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono-num font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            {toPersianDigits(safeActive + 1)} / {toPersianDigits(count)}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="کارت قبلی"
            className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="کارت بعدی"
            className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative h-[168px] sm:h-[156px] max-w-xl mx-auto sm:mx-0">
        {ordered.map(({ appt, depth }) => {
          const tenant = tenants.find((t) => t.id === appt.tenantId);
          const isFront = depth === 0;
          const yOffset = depth * 10;
          const scale = 1 - depth * 0.045;
          const opacity = depth === 0 ? 1 : depth === 1 ? 0.88 : 0.72;
          const rotate = depth === 0 ? 0 : depth === 1 ? -1.4 : 1.6;

          return (
            <m.div
              key={appt.id}
              layout={!reduced}
              initial={false}
              animate={{
                y: yOffset,
                scale,
                opacity,
                rotate: reduced ? 0 : rotate,
                zIndex: 30 - depth * 10,
              }}
              transition={KK_SPRING_SNAPPY}
              onClick={() => {
                if (isFront) {
                  playUiSound('open');
                  onOpenDetail(appt);
                } else {
                  handleNext();
                }
              }}
              role="button"
              tabIndex={isFront ? 0 : -1}
              onKeyDown={(e) => {
                if (!isFront) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenDetail(appt);
                }
              }}
              aria-label={
                isFront
                  ? `مشاهده بلیت ${tenant?.name ?? ''} در تاریخ ${formatJalaliDate(appt.date)}`
                  : 'رفتن به نوبت بعدی'
              }
              className={`absolute inset-x-0 top-0 rounded-2xl border p-4 transition-shadow cursor-pointer select-none will-change-transform ${
                isFront
                  ? 'border-teal-700/35 dark:border-blue-400/40 bg-gradient-to-l from-white via-white to-teal-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/45 shadow-lg'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/95 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-num font-black text-teal-800 dark:text-blue-300 tracking-wide">
                      #{appt.trackingCode}
                    </span>
                    <InkStampBadge status={appt.status} compact />
                  </div>
                  <div className="text-sm font-extrabold text-slate-950 dark:text-slate-50 truncate">
                    {tenant?.name ?? 'کسب‌وکار'}
                  </div>
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                    {appt.serviceName}
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-extrabold text-teal-700 dark:text-blue-400 underline-offset-4 hover:underline">
                  جزئیات ←
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300/80 dark:border-slate-700/80 flex items-center justify-between gap-2 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <CalendarDays className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" aria-hidden="true" />
                  {formatJalaliDate(appt.date)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" aria-hidden="true" />
                  {toPersianDigits(appt.startTime)}
                </span>
              </div>
            </m.div>
          );
        })}
      </div>
    </section>
  );
}
