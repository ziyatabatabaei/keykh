import { type ReactNode } from 'react';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_MODAL, KK_SPRING_SNAPPY } from '@/src/lib/motionTokens';

interface ConfirmationBurstEmblemProps {
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Radial shockwave pulse + crisp animated SVG check emblem for successful bookings & signups.
 */
export function ConfirmationBurstEmblem({
  accentHex,
  size = 'lg',
}: ConfirmationBurstEmblemProps) {
  const ringClass =
    size === 'lg' ? 'w-20 h-20' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
  const svgClass =
    size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';

  return (
    <div className={`relative mx-auto ${ringClass} flex items-center justify-center`}>
      {/* Radial shockwave rings (single settle burst, GPU-only transform + opacity) */}
      <m.span
        aria-hidden="true"
        initial={{ scale: 0.6, opacity: 0.6 }}
        animate={{ scale: 1.75, opacity: 0 }}
        transition={{ duration: 0.85, ease: KK_EASE_OUT }}
        className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-500/50 dark:border-emerald-400/50"
        style={accentHex ? { borderColor: `${accentHex}70` } : undefined}
      />
      <m.span
        aria-hidden="true"
        initial={{ scale: 0.72, opacity: 0.45 }}
        animate={{ scale: 1.45, opacity: 0 }}
        transition={{ duration: 0.65, delay: 0.1, ease: KK_EASE_OUT }}
        className="pointer-events-none absolute inset-0 rounded-full bg-emerald-500/18 dark:bg-emerald-400/18"
        style={accentHex ? { backgroundColor: `${accentHex}24` } : undefined}
      />

      <m.span
        initial={{ scale: 0.72, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, transition: KK_SPRING_SNAPPY }}
        className={`relative ${ringClass} rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-400 flex items-center justify-center shadow-sm`}
      >
        <svg
          viewBox="0 0 52 52"
          className={`${svgClass} text-emerald-600 dark:text-emerald-400`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 27l8 8 16-18"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="kk-check-path"
          />
        </svg>
      </m.span>
    </div>
  );
}

interface PerforatedTicketCardProps {
  header: ReactNode;
  body: ReactNode;
  footer?: ReactNode;
  accentHex?: string;
}

/**
 * Minimalist perforated ticket card for verified appointments and account receipts.
 * Uses a single outer frame with a dashed tear seam and edge notches (no nested boxes).
 */
export function PerforatedTicketCard({
  header,
  body,
  footer,
  accentHex,
}: PerforatedTicketCardProps) {
  return (
    <m.div
      initial={{ opacity: 0, y: 14, scale: 0.965 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: KK_SPRING_MODAL }}
      className="relative rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 overflow-hidden shadow-sm text-right"
    >
      {/* Top thin brand stripe */}
      <div
        className="h-1 w-full bg-emerald-600 dark:bg-emerald-400"
        style={accentHex ? { backgroundColor: accentHex } : undefined}
        aria-hidden="true"
      />

      <div className="p-4 text-center">{header}</div>

      {/* Perforated tear seam with left/right semicircular cutouts */}
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 -mr-2 rounded-full border border-slate-200 dark:border-slate-700/80 bg-[var(--kk-bg-light)] dark:bg-slate-950 shrink-0"
        />
        <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 -ml-2 rounded-full border border-slate-200 dark:border-slate-700/80 bg-[var(--kk-bg-light)] dark:bg-slate-950 shrink-0"
        />
      </div>

      <div className="p-4">{body}</div>

      {footer && (
        <div className="px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60">
          {footer}
        </div>
      )}
    </m.div>
  );
}
