import { isSafeImageSrc } from './SafeImage';

interface LogotypeProps {
  size?: 'sm' | 'md' | 'hero';
  className?: string;
  brandFirst?: string;
  brandSecond?: string;
  logoImageUrl?: string;
}

/**
 * Bespoke KeyKhalie Persian Logotype ("کی خالیه؟!") with optional CMS customization.
 * Uses minimalist palette: Light = Deep Teal (#0F766E) | Dark = Cobalt Blue (--color-teal-*).
 */
export function Logotype({
  size = 'md',
  className = '',
  brandFirst = 'کی',
  brandSecond = 'خالیه',
  logoImageUrl,
}: LogotypeProps) {
  const sizes = {
    sm: {
      text: 'text-lg',
      mark: 'w-7 h-7 rounded-lg',
      svg: 'w-4 h-4',
      punct: 'text-xl',
      gap: 'gap-2',
    },
    md: {
      text: 'text-base sm:text-xl',
      mark: 'w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl',
      svg: 'w-4 h-4',
      punct: 'text-lg sm:text-2xl',
      gap: 'gap-1.5 sm:gap-2.5',
    },
    hero: {
      text: 'text-3xl sm:text-4xl',
      mark: 'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl',
      svg: 'w-6 h-6',
      punct: 'text-4xl sm:text-5xl',
      gap: 'gap-3',
    },
  }[size];

  const hasCustomLogo = Boolean(logoImageUrl && isSafeImageSrc(logoImageUrl));
  const firstWord = brandFirst.trim() || 'کی';
  const secondWord = brandSecond.trim() || 'خالیه';

  return (
    <span
      className={`inline-flex items-center ${sizes.gap} select-none whitespace-nowrap shrink-0 ${className}`}
      aria-label={`${firstWord} ${secondWord}؟!`}
    >
      {hasCustomLogo ? (
        <span
          className={`${sizes.mark} overflow-hidden border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0`}
        >
          <img
            src={logoImageUrl}
            alt={`${firstWord} ${secondWord}`}
            className="w-full h-full object-cover"
          />
        </span>
      ) : (
        <span
          className={`${sizes.mark} bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0 transition-colors`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={sizes.svg}
            aria-hidden="true"
          >
            <rect x="3.5" y="4.5" width="17" height="16" rx="4" />
            <path d="M8 2.8v3.2M16 2.8v3.2" />
            <path d="M8.5 13l2.2 2.2 4.8-4.8" />
          </svg>
        </span>
      )}

      <span className={`inline-flex items-baseline font-extrabold tracking-tight leading-none ${sizes.text}`}>
        <span className="text-slate-900 dark:text-slate-50">{firstWord}</span>
        <span className="w-1.5" />
        <span className="relative text-slate-900 dark:text-slate-50">
          {secondWord}
          <span
            aria-hidden="true"
            className="absolute -bottom-1 inset-x-0 h-[2.5px] rounded-full bg-teal-700/80 dark:bg-teal-400/90"
          />
        </span>
        <span
          className={`inline-block font-black text-teal-700 dark:text-teal-400 mr-0.5 -rotate-6 origin-bottom ${sizes.punct}`}
        >
          ؟!
        </span>
      </span>
    </span>
  );
}
