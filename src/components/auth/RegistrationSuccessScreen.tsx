import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_MODAL, KK_SPRING_SNAPPY } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

interface RegistrationSuccessScreenProps {
  title: string;
  subtitle: string;
  hint: string;
  buttonLabel: string;
  onContinue: () => void;
}

/**
 * Shared animated registration completion view with radial shockwave rings,
 * GPU-only `kk-check-path` SVG draw, and perforated ticket-style summary.
 */
export function RegistrationSuccessScreen({
  title,
  subtitle,
  hint,
  buttonLabel,
  onContinue,
}: RegistrationSuccessScreenProps) {
  useEffect(() => {
    playUiSound('lock-in', { pan: 0.1 });
  }, []);

  return (
    <m.div
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: KK_SPRING_MODAL }}
      className="py-5 px-2 text-center space-y-5"
    >
      <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
        <m.span
          aria-hidden="true"
          initial={{ scale: 0.6, opacity: 0.6 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{ duration: 0.85, ease: KK_EASE_OUT }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-500/50 dark:border-emerald-400/50"
        />
        <m.span
          aria-hidden="true"
          initial={{ scale: 0.72, opacity: 0.45 }}
          animate={{ scale: 1.48, opacity: 0 }}
          transition={{ duration: 0.65, delay: 0.1, ease: KK_EASE_OUT }}
          className="pointer-events-none absolute inset-0 rounded-full bg-emerald-500/18 dark:bg-emerald-400/18"
        />
        <m.span
          initial={{ scale: 0.72, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, transition: KK_SPRING_SNAPPY }}
          className="relative w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-400 flex items-center justify-center shadow-sm"
        >
          <svg
            viewBox="0 0 52 52"
            className="w-10 h-10 text-emerald-600 dark:text-emerald-400"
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

      <div className="space-y-2 max-w-sm mx-auto">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50">
          {title}
        </h2>
        <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300">
          {subtitle}
        </p>
        <div className="pt-2 mt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
          <p className="text-xs leading-6 text-teal-800 dark:text-blue-300 bg-teal-50/70 dark:bg-blue-950/40 rounded-xl px-3.5 py-2.5">
            {hint}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          playUiSound('tap');
          onContinue();
        }}
        className="kk-btn-sweep kk-tactile w-full max-w-xs mx-auto min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <span>{buttonLabel}</span>
        <ArrowLeft className="w-4 h-4" />
      </button>
    </m.div>
  );
}
