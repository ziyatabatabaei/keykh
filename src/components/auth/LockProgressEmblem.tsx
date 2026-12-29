import { Check, Lock, LockOpen } from 'lucide-react';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';

export interface LockProgressEmblemProps {
  filledCount: number;
  total?: number;
  status?: 'idle' | 'error' | 'success';
  label?: string;
  className?: string;
}

const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Interactive Lock & Progress Ring badge rendered alongside OTP inputs.
 * Reacts GPU-smoothly as digits are entered, unlocks into emerald on success,
 * and pulses in semantic rose on invalid code entry.
 */
export function LockProgressEmblem({
  filledCount,
  total = 5,
  status = 'idle',
  label,
  className = '',
}: LockProgressEmblemProps) {
  const safeTotal = Math.max(1, total);
  const clamped = Math.max(0, Math.min(safeTotal, filledCount));
  const ratio = status === 'success' ? 1 : clamped / safeTotal;
  const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);
  const reduced = prefersReducedMotion();

  const toneRing =
    status === 'success'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : status === 'error'
        ? 'stroke-rose-600 dark:stroke-rose-400'
        : 'stroke-teal-700 dark:stroke-blue-400';

  const toneBg =
    status === 'success'
      ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 border-emerald-300/80 dark:border-emerald-700/70'
      : status === 'error'
        ? 'bg-rose-50 dark:bg-rose-950/45 text-rose-600 dark:text-rose-300 border-rose-300/80 dark:border-rose-700/70'
        : 'bg-slate-50 dark:bg-slate-900 text-teal-700 dark:text-blue-400 border-slate-300/80 dark:border-slate-700/80';

  const statusText =
    label ??
    (status === 'success'
      ? 'کد تایید شد'
      : status === 'error'
        ? 'کد نادرست است'
        : clamped === 0
          ? 'در انتظار ورود کد'
          : clamped === safeTotal
            ? 'آماده تایید'
            : `${clamped} از ${safeTotal} رقم وارد شد`);

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
      role="status"
      aria-live="polite"
      aria-label={statusText}
    >
      <m.div
        animate={
          reduced
            ? { x: 0, scale: 1 }
            : status === 'error'
              ? { x: [0, -5, 5, -3, 3, 0], scale: 1 }
              : status === 'success'
                ? { scale: [0.92, 1.08, 1], x: 0 }
                : { scale: clamped > 0 ? 1.02 : 1, x: 0 }
        }
        transition={status === 'error' ? { duration: 0.36, ease: KK_EASE_OUT } : KK_SPRING_SNAPPY}
        className={`relative w-11 h-11 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors duration-200 ${toneBg}`}
      >
        <svg
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          viewBox="0 0 44 44"
          aria-hidden="true"
        >
          <circle
            cx="22"
            cy="22"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="2.5"
            className="stroke-slate-200/90 dark:stroke-slate-700/80"
          />
          <m.circle
            cx="22"
            cy="22"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="2.75"
            strokeLinecap="round"
            className={toneRing}
            strokeDasharray={RING_CIRCUMFERENCE}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: reduced ? 0 : 0.28, ease: KK_EASE_OUT }}
          />
        </svg>

        <m.span
          key={status === 'success' ? 'unlocked' : 'locked'}
          initial={reduced ? false : { scale: 0.72, opacity: 0, y: status === 'success' ? 2 : -1 }}
          animate={{
            scale: 1,
            opacity: 1,
            y: status === 'success' ? 0 : -ratio * 1.6,
          }}
          transition={KK_SPRING_SNAPPY}
          className="relative z-10 inline-flex items-center justify-center"
          aria-hidden="true"
        >
          {status === 'success' ? (
            <span className="inline-flex items-center justify-center">
              <Check className="w-4 h-4 stroke-[2.75]" />
            </span>
          ) : clamped === safeTotal && status !== 'error' ? (
            <LockOpen className="w-4 h-4" />
          ) : (
            <Lock className="w-4 h-4" />
          )}
        </m.span>
      </m.div>

      <div className="min-w-0 text-right">
        <p className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 leading-4">
          {status === 'success'
            ? 'قفل امنیتی باز شد'
            : status === 'error'
              ? 'کد نامعتبر — دوباره تلاش کنید'
              : clamped === safeTotal
                ? 'در حال بررسی امنیتی...'
                : 'تایید خودکار کد پیامکی'}
        </p>
        <p className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 leading-4 mt-0.5">
          {status === 'success'
            ? 'ورود امن تایید گردید'
            : status === 'error'
              ? 'ارقام واردشده با کد ارسال‌شده هم‌خوانی ندارد'
              : `${clamped.toLocaleString('fa-IR')} از ${safeTotal.toLocaleString('fa-IR')} رقم تکمیل شده`}
        </p>
      </div>
    </div>
  );
}

/**
 * Compact circular SVG progress ring placed inside primary submit buttons while submitting.
 */
export function ButtonProgressRing({ className = '' }: { className?: string }) {
  const reduced = prefersReducedMotion();
  return (
    <svg
      className={`w-4 h-4 shrink-0 ${reduced ? '' : 'animate-spin'} ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="2.75"
      />
      <path
        d="M12 3a9 9 0 0 1 9 9"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
