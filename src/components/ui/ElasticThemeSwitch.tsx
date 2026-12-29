import type { MouseEvent } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';

interface ElasticThemeSwitchProps {
  theme: 'light' | 'dark';
  onToggle: (event?: MouseEvent<HTMLElement>) => void;
  className?: string;
}

/**
 * Elastic Spring Sun/Moon theme switch preserving View Transition theme wave
 * coordinates from the click event. Strictly GPU-only (transform + opacity).
 */
export function ElasticThemeSwitch({
  theme,
  onToggle,
  className = '',
}: ElasticThemeSwitchProps) {
  const isDark = theme === 'dark';
  const reduced = prefersReducedMotion();

  return (
    <m.button
      type="button"
      onClick={(e) => onToggle(e)}
      whileTap={reduced ? undefined : { scale: 0.88 }}
      transition={KK_SPRING_SNAPPY}
      aria-label={isDark ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
      title={isDark ? 'تم روشن' : 'تم تیره'}
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/70 dark:hover:border-blue-400/70 transition-colors cursor-pointer shrink-0 overflow-hidden ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <m.span
            key="sun"
            initial={reduced ? false : { rotate: -70, scale: 0.55, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={reduced ? undefined : { rotate: 70, scale: 0.55, opacity: 0 }}
            transition={KK_SPRING_SNAPPY}
            className="inline-flex items-center justify-center text-amber-400"
            aria-hidden="true"
          >
            <Sun className="w-4 h-4" strokeWidth={2.1} />
          </m.span>
        ) : (
          <m.span
            key="moon"
            initial={reduced ? false : { rotate: 70, scale: 0.55, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={reduced ? undefined : { rotate: -70, scale: 0.55, opacity: 0 }}
            transition={KK_SPRING_SNAPPY}
            className="inline-flex items-center justify-center text-slate-700 dark:text-slate-200"
            aria-hidden="true"
          >
            <Moon className="w-4 h-4" strokeWidth={2.1} />
          </m.span>
        )}
      </AnimatePresence>
    </m.button>
  );
}
