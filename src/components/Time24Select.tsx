import { useMemo } from 'react';
import { toPersianDigits } from '@/src/lib/booking';

interface Time24SelectProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  stepMinutes?: 15 | 30;
  allowEmpty?: boolean;
  emptyLabel?: string;
  className?: string;
}

/**
 * Clean, RTL-friendly 24-hour Persian time selector.
 * Replaces inconsistent browser-native `<input type="time">` (which renders AM/PM English text
 * and oversized clock controls across mobile browsers).
 */
export function Time24Select({
  value,
  onChange,
  ariaLabel,
  stepMinutes = 30,
  allowEmpty = false,
  emptyLabel = 'ندارد',
  className = '',
}: Time24SelectProps) {
  const options = useMemo(() => {
    const set = new Set<string>();
    for (let h = 0; h < 24; h += 1) {
      for (let m = 0; m < 60; m += stepMinutes) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        set.add(`${hh}:${mm}`);
      }
    }
    if (value && /^\d{2}:\d{2}$/.test(value)) {
      set.add(value);
    }
    return Array.from(set).sort();
  }, [stepMinutes, value]);

  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/35 dark:focus:ring-blue-500/35 cursor-pointer ${className}`}
    >
      {allowEmpty && (
        <option value="">{emptyLabel}</option>
      )}
      {options.map((slot) => (
        <option key={slot} value={slot}>
          {toPersianDigits(slot)}
        </option>
      ))}
    </select>
  );
}
