import { useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Ticket } from 'lucide-react';
import { Appointment, Tenant } from '@/src/types/contracts';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { InkStampBadge } from '@/src/components/ui/InkStampBadge';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';
import { playUiSound, triggerHaptic } from '@/src/lib/soundEffects';

interface StackedWalletDeckProps {
  appointments: Appointment[];
  tenants: Tenant[];
  onOpenDetail: (appointment: Appointment) => void;
}

/**
 * Interactive Stacked Wallet Deck shown when a customer has 2+ active/upcoming
 * bookings. Supports touch/mouse horizontal swipe on mobile to cycle passes,
 * tapping the front card opens details, and dot indicators track position.
 */
export function StackedWalletDeck({
  appointments,
  tenants,
  onOpenDetail,
}: StackedWalletDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const axisRef = useRef<'none' | 'x' | 'y'>('none');
  const didSwipeRef = useRef(false);

  const count = appointments.length;
  const reduced = prefersReducedMotion();

  if (count < 2) return null;

  const safeActive = ((activeIndex % count) + count) % count;

  const handleNext = () => {
    triggerHaptic('wallet-scroll', { force: true });
    playUiSound('wallet-scroll', { pan: -0.28, stepIndex: (safeActive + 1) % count, skipHaptic: true });
    setActiveIndex((prev) => (prev + 1) % count);
  };

  const handlePrev = () => {
    triggerHaptic('wallet-scroll', { force: true });
    playUiSound('wallet-scroll', { pan: 0.28, stepIndex: (safeActive - 1 + count) % count, skipHaptic: true });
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
      data-swipe-ignore="true"
      className="relative z-10 isolate space-y-3 overflow-x-clip"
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
          const baseRotate = depth === 0 ? 0 : depth === 1 ? -1.4 : 1.6;
          const liveX = isFront ? dragX : 0;
          const liveRotate = isFront && !reduced ? dragX * 0.035 : baseRotate;

          return (
            <m.div
              key={appt.id}
              layout={!reduced && !dragging}
              initial={false}
              animate={{
                x: liveX,
                y: yOffset,
                scale,
                opacity,
                rotate: reduced ? 0 : liveRotate,
                zIndex: 30 - depth * 10,
              }}
              transition={
                dragging && isFront
                  ? { duration: 0 }
                  : KK_SPRING_SNAPPY
              }
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => {
                if (axisRef.current === 'x') e.stopPropagation();
              }}
              onTouchEnd={(e) => {
                if (axisRef.current === 'x') e.stopPropagation();
              }}
              onPointerDown={(e) => {
                if (!isFront) return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                startXRef.current = e.clientX;
                startYRef.current = e.clientY;
                axisRef.current = 'none';
                didSwipeRef.current = false;
                setDragging(true);
                setDragX(0);
              }}
              onPointerMove={(e) => {
                if (!isFront || !dragging) return;
                const dx = e.clientX - startXRef.current;
                const dy = e.clientY - startYRef.current;
                if (axisRef.current === 'none') {
                  if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                    axisRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
                    if (axisRef.current === 'x') {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                    }
                  } else {
                    return;
                  }
                }
                if (axisRef.current !== 'x') return;
                e.stopPropagation();
                didSwipeRef.current = true;
                setDragX(Math.max(-135, Math.min(135, dx * 0.9)));
              }}
              onPointerUp={() => {
                if (!isFront || !dragging) return;
                const dx = dragX;
                const wasHorizontal = axisRef.current === 'x';
                setDragging(false);
                setDragX(0);
                axisRef.current = 'none';
                if (wasHorizontal && Math.abs(dx) >= 48) {
                  if (dx < 0) handleNext();
                  else handlePrev();
                }
              }}
              onPointerCancel={() => {
                if (!isFront) return;
                setDragging(false);
                setDragX(0);
                axisRef.current = 'none';
              }}
              onClick={() => {
                if (didSwipeRef.current) {
                  didSwipeRef.current = false;
                  return;
                }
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
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  handleNext();
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  handlePrev();
                }
              }}
              aria-label={
                isFront
                  ? `مشاهده بلیت ${tenant?.name ?? ''} در تاریخ ${formatJalaliDate(appt.date)}`
                  : 'رفتن به نوبت بعدی'
              }
              className={`absolute inset-x-0 top-0 rounded-2xl border p-4 transition-shadow cursor-grab active:cursor-grabbing select-none touch-pan-y will-change-transform ${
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

      {/* Touch swipe pagination dots + subtle cue */}
      <div className="flex items-center justify-between max-w-xl mx-auto sm:mx-0 pt-1">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="انتخاب نوبت">
          {appointments.slice(0, 6).map((a, idx) => {
            const active = idx === safeActive;
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`نوبت ${toPersianDigits(idx + 1)}`}
                onClick={() => {
                  playUiSound('wallet-scroll', {
                    pan: idx > safeActive ? -0.22 : 0.22,
                    stepIndex: idx,
                  });
                  setActiveIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active
                    ? 'w-5 bg-teal-700 dark:bg-blue-400'
                    : 'w-1.5 bg-slate-300 dark:bg-slate-600'
                }`}
              />
            );
          })}
        </div>
        <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 sm:hidden">
          برای جابه‌جایی کارت‌ها به چپ یا راست بکشید
        </span>
      </div>
    </section>
  );
}
