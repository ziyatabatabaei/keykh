import { AppointmentStatus } from '@/src/types/contracts';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';

interface InkStampBadgeProps {
  status: AppointmentStatus;
  label?: string;
  compact?: boolean;
  className?: string;
}

const STAMP_STYLE: Record<
  AppointmentStatus,
  { text: string; tone: string; rotate: number }
> = {
  confirmed: {
    text: 'تایید شد',
    tone: 'border-emerald-700/75 dark:border-emerald-400/80 text-emerald-800 dark:text-emerald-300 bg-emerald-50/75 dark:bg-emerald-950/35',
    rotate: -5,
  },
  completed: {
    text: 'تکمیل شد',
    tone: 'border-teal-700/75 dark:border-blue-400/80 text-teal-800 dark:text-blue-300 bg-teal-50/75 dark:bg-blue-950/35',
    rotate: -4,
  },
  cancelled: {
    text: 'لغو شد',
    tone: 'border-rose-700/75 dark:border-rose-400/80 text-rose-700 dark:text-rose-300 bg-rose-50/75 dark:bg-rose-950/35',
    rotate: 6,
  },
  no_show: {
    text: 'عدم حضور',
    tone: 'border-amber-700/75 dark:border-amber-400/80 text-amber-800 dark:text-amber-300 bg-amber-50/75 dark:bg-amber-950/35',
    rotate: 5,
  },
  pending: {
    text: 'در انتظار',
    tone: 'border-slate-500/70 dark:border-slate-400/70 text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/50',
    rotate: -2,
  },
  pending_payment: {
    text: 'در انتظار پرداخت',
    tone: 'border-amber-700/70 dark:border-amber-400/75 text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/35',
    rotate: -2,
  },
};

/**
 * Tactile Ink Stamp badge that slams lightly onto booking records whenever
 * status updates (GPU-only scale + rotate + opacity). Respects reduced motion.
 */
export function InkStampBadge({
  status,
  label,
  compact = false,
  className = '',
}: InkStampBadgeProps) {
  const meta = STAMP_STYLE[status] ?? STAMP_STYLE.pending;
  const reduced = prefersReducedMotion();

  return (
    <m.span
      key={status}
      initial={
        reduced
          ? false
          : { scale: 1.48, rotate: meta.rotate * 2.1, opacity: 0.2 }
      }
      animate={{ scale: 1, rotate: meta.rotate, opacity: 1 }}
      transition={KK_SPRING_SNAPPY}
      className={`inline-flex items-center justify-center rounded-md border-[1.5px] border-dashed font-black tracking-tight whitespace-nowrap select-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] will-change-transform ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${meta.tone} ${className}`}
    >
      {label ?? meta.text}
    </m.span>
  );
}
