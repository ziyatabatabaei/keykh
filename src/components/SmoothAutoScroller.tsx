import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Gauge, Pause, Play } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

interface SmoothAutoScrollerProps {
  children: ReactNode;
  ariaLabel: string;
  speedPxPerSec?: number;
  className?: string;
  trackClassName?: string;
}

const SPEED_MULTIPLIERS = [1, 2, 3] as const;

/**
 * Seamless infinite horizontal auto-scroller with smooth velocity ramping,
 * user-selectable speed boost (1x / 2x / 3x), hover/touch/focus pause,
 * native manual scrolling, prev/next buttons, and `prefers-reduced-motion` safety.
 */
export function SmoothAutoScroller({
  children,
  ariaLabel,
  speedPxPerSec = 36,
  className = '',
  trackClassName = '',
}: SmoothAutoScrollerProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackHalfRef = useRef<HTMLDivElement | null>(null);
  const currentVelocityRef = useRef(0);
  const speedMultiplierRef = useRef<1 | 2 | 3>(1);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 3>(1);
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    speedMultiplierRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) setIsPlaying(false);
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !isPlaying || isPausedByInteraction) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const targetVelocity = speedPxPerSec * speedMultiplierRef.current;
      // Smooth velocity lerp for silky acceleration/deceleration
      currentVelocityRef.current += (targetVelocity - currentVelocityRef.current) * Math.min(1, dt * 6);

      const halfWidth = trackHalfRef.current?.scrollWidth ?? 0;
      if (halfWidth > 24 && el.scrollWidth > el.clientWidth + 8) {
        const isRtl = getComputedStyle(el).direction === 'rtl';
        if (isRtl) {
          // Move smoothly left (negative scrollLeft in modern RTL browsers)
          el.scrollLeft -= currentVelocityRef.current * dt;
          if (Math.abs(el.scrollLeft) >= halfWidth) {
            el.scrollLeft += halfWidth;
          }
        } else {
          el.scrollLeft += currentVelocityRef.current * dt;
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      currentVelocityRef.current = 0;
    };
  }, [isPlaying, isPausedByInteraction, speedPxPerSec]);

  const scrollByAmount = (dir: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    const delta = dir === 'next' ? -step : step;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div
      className={`space-y-3 ${className}`}
      onMouseEnter={() => setIsPausedByInteraction(true)}
      onMouseLeave={() => setIsPausedByInteraction(false)}
      onFocusCapture={() => setIsPausedByInteraction(true)}
      onBlurCapture={() => setIsPausedByInteraction(false)}
      onTouchStart={() => setIsPausedByInteraction(true)}
      onTouchEnd={() => {
        window.setTimeout(() => setIsPausedByInteraction(false), 1800);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Speed boost selector */}
        <div
          className="inline-flex items-center gap-1 rounded-full border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5"
          role="group"
          aria-label="سرعت حرکت خودکار"
        >
          <span className="inline-flex items-center gap-1 px-2 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
            <Gauge className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span className="hidden sm:inline">سرعت:</span>
          </span>
          {SPEED_MULTIPLIERS.map((m) => {
            const active = speedMultiplier === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setSpeedMultiplier(m);
                  if (!isPlaying) setIsPlaying(true);
                }}
                aria-pressed={active}
                className={`min-w-[34px] h-7 rounded-full px-2 text-[11px] font-extrabold font-mono-num transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {toPersianDigits(m)}×
              </button>
            );
          })}
        </div>

        {/* Play/Pause + Manual Prev/Next */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            aria-label={isPlaying ? 'توقف حرکت خودکار' : 'شروع حرکت خودکار'}
            className="w-8 h-8 rounded-full border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 flex items-center justify-center cursor-pointer transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('prev')}
            aria-label="موارد قبلی"
            className="w-8 h-8 rounded-full border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('next')}
            aria-label="موارد بعدی"
            className="w-8 h-8 rounded-full border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Seamless edge fade wrapper */}
      <div className="relative overflow-hidden -mx-1 px-1">
        <div
          ref={scrollRef}
          role="region"
          aria-label={ariaLabel}
          className={`flex overflow-x-auto pb-2 kk-no-scrollbar ${
            prefersReducedMotion ? 'scroll-smooth' : ''
          } ${trackClassName}`}
        >
          <div ref={trackHalfRef} className="flex gap-4 shrink-0 pl-4">
            {children}
          </div>
          <div aria-hidden="true" className="flex gap-4 shrink-0 pl-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
