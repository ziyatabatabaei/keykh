import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DateScheduleOverride, WorkingDay } from '@/src/types/contracts';
import { buildJalaliMonthGrid, IRAN_WEEKDAY_SHORT } from '@/src/lib/jalaliCalendar';
import { getIranDayIndex, toPersianDigits } from '@/src/lib/booking';

export interface CalendarDayAvailability {
  open: number;
  total: number;
  closed?: boolean;
}

interface PersianCalendarPickerProps {
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  workingDays?: WorkingDay[];
  holidayDates?: string[];
  dateOverrides?: Record<string, DateScheduleOverride>;
  dayAvailability?: Record<string, CalendarDayAvailability>;
  accentHex?: string;
  accentTextHex?: string;
  allowPastDates?: boolean;
  maxMonthOffset?: number;
  minMonthOffset?: number;
}

export function PersianCalendarPicker({
  selectedDate,
  onSelectDate,
  workingDays,
  holidayDates,
  dateOverrides,
  dayAvailability,
  accentHex = '#0f766e',
  accentTextHex = '#ffffff',
  allowPastDates = false,
  maxMonthOffset = 2,
  minMonthOffset = 0,
}: PersianCalendarPickerProps) {
  const [monthOffset, setMonthOffset] = useState(0);
  const anchor = useMemo(() => new Date(), []);
  const grid = useMemo(() => buildJalaliMonthGrid(anchor, monthOffset), [anchor, monthOffset]);

  const isDateClosed = (iso: string): { closed: boolean; hasOverride: boolean } => {
    const ov = dateOverrides?.[iso];
    if (ov) {
      return { closed: !ov.isOpen, hasOverride: true };
    }
    if (holidayDates?.includes(iso)) {
      return { closed: true, hasOverride: false };
    }
    if (workingDays && workingDays.length > 0) {
      const idx = getIranDayIndex(iso);
      const wd = workingDays.find((d) => d.dayIndex === idx);
      if (wd && !wd.isOpen) {
        return { closed: true, hasOverride: false };
      }
    }
    return { closed: false, hasOverride: false };
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-3">
      {/* Month Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={monthOffset <= minMonthOffset}
          onClick={() => setMonthOffset((m) => Math.max(minMonthOffset, m - 1))}
          aria-label="ماه قبل"
          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50">
          {grid.monthLabel}
        </div>

        <button
          type="button"
          disabled={monthOffset >= maxMonthOffset}
          onClick={() => setMonthOffset((m) => Math.min(maxMonthOffset, m + 1))}
          aria-label="ماه بعد"
          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
        {IRAN_WEEKDAY_SHORT.map((label) => (
          <div key={label} className="py-1">
            {label}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {grid.cells.map((cell) => {
          const { closed, hasOverride } = isDateClosed(cell.iso);
          const avail = dayAvailability?.[cell.iso];
          const isSelected = selectedDate === cell.iso;
          const disabled = (!allowPastDates && cell.isPast) || !cell.inCurrentMonth;
          const availRatio = avail && avail.total > 0 ? avail.open / avail.total : null;
          const heatTone =
            !disabled && avail && !closed && !avail.closed
              ? avail.open === 0
                ? 'full'
                : availRatio !== null && availRatio >= 0.45
                  ? 'open'
                  : 'limited'
              : null;
          const titleLabel = closed
            ? 'تعطیل'
            : hasOverride
              ? avail
                ? `ساعت اختصاصی · ${toPersianDigits(avail.open)} بازه خالی`
                : 'دارای برنامه اختصاصی'
              : avail && !disabled
                ? avail.open === 0
                  ? 'تکمیل ظرفیت'
                  : `${toPersianDigits(avail.open)} بازه خالی`
                : undefined;

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(cell.iso)}
              title={titleLabel}
              aria-label={titleLabel ? `${toPersianDigits(cell.dayNumber)} - ${titleLabel}` : undefined}
              style={
                isSelected
                  ? { backgroundColor: accentHex, color: accentTextHex, borderColor: accentHex }
                  : undefined
              }
              className={`relative h-9 rounded-lg border text-xs font-bold tabular-nums transition-colors flex flex-col items-center justify-center ${
                !cell.inCurrentMonth
                  ? 'border-transparent text-slate-300 dark:text-slate-700 cursor-default'
                  : disabled
                    ? 'border-transparent text-slate-300 dark:text-slate-600 cursor-not-allowed'
                    : isSelected
                      ? 'cursor-pointer shadow-xs'
                      : closed
                        ? 'border-rose-200/70 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400 cursor-pointer hover:border-rose-400'
                        : cell.isToday
                          ? 'border-teal-600/60 dark:border-blue-400/60 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 cursor-pointer'
                          : 'border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <span>{toPersianDigits(cell.dayNumber)}</span>
              {!isSelected && cell.inCurrentMonth && !disabled && (heatTone || hasOverride) && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0.5 w-1.5 h-1.5 rounded-full ${
                    hasOverride
                      ? 'bg-amber-500'
                      : heatTone === 'open'
                        ? 'bg-emerald-500'
                        : heatTone === 'limited'
                          ? 'bg-amber-500'
                          : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tiny Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
        {dayAvailability ? (
          <>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>خلوت</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
              <span>در حال پر شدن</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" aria-hidden="true" />
              <span>تعطیل</span>
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" aria-hidden="true" />
              <span>تعطیل</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
              <span>ساعت اختصاصی</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-2 h-2 rounded-full border border-teal-600 dark:border-blue-400"
                aria-hidden="true"
              />
              <span>امروز</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
