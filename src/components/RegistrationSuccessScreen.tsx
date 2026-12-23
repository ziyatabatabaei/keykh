import { ArrowLeft } from 'lucide-react';

interface RegistrationSuccessScreenProps {
  title: string;
  subtitle: string;
  hint: string;
  buttonLabel: string;
  onContinue: () => void;
}

/**
 * Shared animated registration completion view reusing the existing GPU-only `kk-check-path` animation.
 */
export function RegistrationSuccessScreen({
  title,
  subtitle,
  hint,
  buttonLabel,
  onContinue,
}: RegistrationSuccessScreenProps) {
  return (
    <div className="py-6 px-2 text-center space-y-5">
      <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-emerald-500/15 animate-ping"
          style={{ animationDuration: '2s' }}
        />
        <span className="relative w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-500 dark:border-emerald-400 flex items-center justify-center shadow-sm">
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
        </span>
      </div>

      <div className="space-y-2 max-w-sm mx-auto">
        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50">
          {title}
        </h2>
        <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300">
          {subtitle}
        </p>
        <p className="text-xs leading-6 text-teal-800 dark:text-blue-300 bg-teal-50/70 dark:bg-blue-950/40 rounded-xl px-3.5 py-2.5">
          {hint}
        </p>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="w-full max-w-xs mx-auto min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <span>{buttonLabel}</span>
        <ArrowLeft className="w-4 h-4" />
      </button>
    </div>
  );
}
