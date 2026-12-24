/**
 * Dependency-free Jalali (Persian Solar) calendar utilities using native Intl Persian calendar.
 * Produces Iran Saturday-first month grids with ISO YYYY-MM-DD keys for booking and schedule editing.
 */

export interface JalaliDayParts {
  jy: number;
  jm: number;
  jd: number;
  monthName: string;
}

export interface JalaliCalendarCell {
  iso: string;
  dayNumber: number; // 1..31 in Jalali
  inCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  weekdayIndex: number; // 0 = Saturday ... 6 = Friday
}

export const IRAN_WEEKDAY_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

const LATIN_DIGITS_MAP: Record<string, string> = {
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

function parsePersianNumber(raw: string): number {
  const latin = raw.replace(/[۰-۹]/g, (ch) => LATIN_DIGITS_MAP[ch] ?? ch).replace(/[^\d]/g, '');
  const num = parseInt(latin, 10);
  return Number.isFinite(num) ? num : 1;
}

export function dateToIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function getJalaliParts(dt: Date): JalaliDayParts {
  try {
    const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(dt);
    const monthName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'long',
    }).format(dt);
    const jy = parsePersianNumber(parts.find((p) => p.type === 'year')?.value ?? '1405');
    const jm = parsePersianNumber(parts.find((p) => p.type === 'month')?.value ?? '1');
    const jd = parsePersianNumber(parts.find((p) => p.type === 'day')?.value ?? '1');
    return { jy, jm, jd, monthName };
  } catch {
    return {
      jy: dt.getFullYear() - 621,
      jm: dt.getMonth() + 1,
      jd: dt.getDate(),
      monthName: `${dt.getMonth() + 1}`,
    };
  }
}

export function getJalaliMonthLabel(dt: Date): string {
  const { jy, monthName } = getJalaliParts(dt);
  try {
    const yearStr = new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(jy);
    return `${monthName} ${yearStr}`;
  } catch {
    return `${monthName} ${jy}`;
  }
}

/**
 * Returns the first Gregorian Date corresponding to day 1 of the Jalali month offset by `monthOffset` from `anchorDate`.
 */
export function getJalaliMonthStartDate(anchorDate: Date, monthOffset: number): Date {
  const baseParts = getJalaliParts(anchorDate);
  // Step back to day 1 of anchor Jalali month
  let cursor = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - (baseParts.jd - 1),
  );

  if (monthOffset > 0) {
    for (let i = 0; i < monthOffset; i += 1) {
      const curParts = getJalaliParts(cursor);
      // Jump safely into next Jalali month then align to its day 1
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 33 - curParts.jd);
      const nextParts = getJalaliParts(cursor);
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - (nextParts.jd - 1));
    }
  } else if (monthOffset < 0) {
    for (let i = 0; i < Math.abs(monthOffset); i += 1) {
      // Step to last day of previous Jalali month, then back to day 1
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
      const prevParts = getJalaliParts(cursor);
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - (prevParts.jd - 1));
    }
  }

  return cursor;
}

export function buildJalaliMonthGrid(
  anchorDate: Date,
  monthOffset = 0,
): {
  monthLabel: string;
  monthStartIso: string;
  cells: JalaliCalendarCell[];
} {
  const todayIso = dateToIso(new Date());
  const monthStart = getJalaliMonthStartDate(anchorDate, monthOffset);
  const startParts = getJalaliParts(monthStart);
  const targetMonth = startParts.jm;
  const targetYear = startParts.jy;

  // Iran weekday index: 0 = Saturday ... 6 = Friday
  const leadingEmpty = (monthStart.getDay() + 1) % 7;
  const cells: JalaliCalendarCell[] = [];

  for (let i = 0; i < leadingEmpty; i += 1) {
    const dt = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth(),
      monthStart.getDate() - (leadingEmpty - i),
    );
    const iso = dateToIso(dt);
    cells.push({
      iso,
      dayNumber: getJalaliParts(dt).jd,
      inCurrentMonth: false,
      isToday: iso === todayIso,
      isPast: iso < todayIso,
      weekdayIndex: i,
    });
  }

  let dayCursor = new Date(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate());
  for (let safety = 0; safety < 32; safety += 1) {
    const p = getJalaliParts(dayCursor);
    if (p.jm !== targetMonth || p.jy !== targetYear) break;
    const iso = dateToIso(dayCursor);
    cells.push({
      iso,
      dayNumber: p.jd,
      inCurrentMonth: true,
      isToday: iso === todayIso,
      isPast: iso < todayIso,
      weekdayIndex: (dayCursor.getDay() + 1) % 7,
    });
    dayCursor = new Date(dayCursor.getFullYear(), dayCursor.getMonth(), dayCursor.getDate() + 1);
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailing = 7 - remainder;
    for (let i = 0; i < trailing; i += 1) {
      const iso = dateToIso(dayCursor);
      cells.push({
        iso,
        dayNumber: getJalaliParts(dayCursor).jd,
        inCurrentMonth: false,
        isToday: iso === todayIso,
        isPast: iso < todayIso,
        weekdayIndex: (dayCursor.getDay() + 1) % 7,
      });
      dayCursor = new Date(dayCursor.getFullYear(), dayCursor.getMonth(), dayCursor.getDate() + 1);
    }
  }

  return {
    monthLabel: getJalaliMonthLabel(monthStart),
    monthStartIso: dateToIso(monthStart),
    cells,
  };
}
