import { Minus, Plus } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

interface TactileStepperProps {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  onChange: (next: number) => void;
  className?: string;
}

/**
 * Tactile numeric stepper with spring-popping Persian digits for seats,
 * party size, or resource filters.
 */
export function TactileStepper({
  value,
  min = 0,
  max = 12,
  label,
  unit = 'نفر',
  onChange,
  className = '',
}: TactileStepperProps) {
  const reduced = prefersReducedMotion();
  const canDec = value > min;
  const canInc = value < max;

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {label}
        </span>
      )}
      <div
        role="group"
        aria-label={label ?? 'تغییر تعداد'}
        className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 gap-1"
      >
        <button
          type="button"
          disabled={!canDec}
          onClick={() => {
            if (!canDec) return;
            const next = value - 1;
            const ratio = max > min ? (next - min) / (max - min) : 0.5;
            playUiSound('slide-tick', { progressRatio: ratio, pan: 0.12 });
            onChange(next);
          }}
          aria-label="کاهش تعداد"
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <div className="min-w-[54px] h-7 flex items-center justify-center overflow-hidden px-1">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={value}
              initial={reduced ? false : { y: -10, scale: 0.85, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={reduced ? undefined : { y: 10, scale: 0.85, opacity: 0 }}
              transition={KK_SPRING_SNAPPY}
              className="text-xs font-extrabold text-slate-900 dark:text-slate-50 tabular-nums whitespace-nowrap"
            >
              {value === 0 ? 'همه' : `${toPersianDigits(value)}+ ${unit}`}
            </m.span>
          </AnimatePresence>
        </div>

        <button
          type="button"
          disabled={!canInc}
          onClick={() => {
            if (!canInc) return;
            const next = value + 1;
            const ratio = max > min ? (next - min) / (max - min) : 0.5;
            playUiSound('slide-tick', { progressRatio: ratio, pan: -0.12 });
            onChange(next);
          }}
          aria-label="افزایش تعداد"
          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
