import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';
import { m } from '@/src/components/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';

interface LiveSearchOrbProps {
  value: string;
  onChange: (next: string) => void;
  resultCount: number;
  placeholder?: string;
  className?: string;
}

/**
 * Tactile Live Search input with expanding focus ring and an animated Persian
 * result count chip so users see match counts instantly as they type.
 */
export function LiveSearchOrb({
  value,
  onChange,
  resultCount,
  placeholder = 'نام مجموعه، خدمت یا محله...',
  className = '',
}: LiveSearchOrbProps) {
  const [focused, setFocused] = useState(false);
  const reduced = prefersReducedMotion();
  const hasQuery = value.trim().length > 0;

  return (
    <div
      className={`relative flex items-center rounded-xl border transition-all duration-200 ${
        focused
          ? 'border-teal-700 dark:border-blue-400 bg-white dark:bg-slate-950 ring-2 ring-teal-600/20 dark:ring-blue-400/20 shadow-sm'
          : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950'
      } ${className}`}
    >
      <m.span
        animate={reduced ? undefined : { scale: focused ? 1.12 : 1 }}
        transition={KK_SPRING_SNAPPY}
        className="pr-3 pl-2 text-teal-700 dark:text-blue-400 pointer-events-none shrink-0"
        aria-hidden="true"
      >
        <Search className="w-4 h-4" />
      </m.span>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
      />

      <div className="flex items-center gap-1 pl-2 shrink-0">
        {(focused || hasQuery) && (
          <m.span
            key={resultCount}
            initial={reduced ? false : { scale: 0.78, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={KK_SPRING_SNAPPY}
            aria-live="polite"
            className="inline-flex items-center rounded-md bg-teal-50 dark:bg-blue-950/60 border border-teal-200 dark:border-blue-800/70 px-1.5 py-0.5 text-[10.5px] font-extrabold text-teal-800 dark:text-blue-300 tabular-nums whitespace-nowrap"
          >
            {toPersianDigits(resultCount)} نتیجه
          </m.span>
        )}

        {hasQuery && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="پاک کردن جستجو"
            className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
