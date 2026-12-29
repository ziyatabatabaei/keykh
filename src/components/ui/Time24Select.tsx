import { useMemo } from 'react';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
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
 * Clean, RTL-friendly 24-hour Persian time selector built on SmartSelect.
 * Replaces browser-native select controls so 24h slots stay visually unified,
 * searchable, and popup-driven across mobile and desktop.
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
    const items = Array.from(set)
      .sort()
      .map((slot) => ({
        value: slot,
        label: toPersianDigits(slot),
        keywords: slot,
      }));
    if (allowEmpty) {
      return [{ value: '', label: emptyLabel }, ...items];
    }
    return items;
  }, [allowEmpty, emptyLabel, stepMinutes, value]);

  return (
    <SmartSelect
      value={value}
      onChange={onChange}
      options={options}
      title={ariaLabel}
      ariaLabel={ariaLabel}
      searchable
      className={`font-mono-num ${className}`}
    />
  );
}
