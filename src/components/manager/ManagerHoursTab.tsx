import { Dispatch, memo, SetStateAction, useState } from 'react';
import { Check } from 'lucide-react';
import { DateScheduleOverride, Tenant, WorkingDay } from '@/src/types/contracts';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { PersianCalendarPicker } from '@/src/components/booking/PersianCalendarPicker';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { Time24Select } from '@/src/components/ui/Time24Select';

interface ManagerHoursTabProps {
  activeTenant: Tenant;
  hoursDraft: WorkingDay[];
  setHoursDraft: Dispatch<SetStateAction<WorkingDay[]>>;
  intervalDraft: number;
  setIntervalDraft: Dispatch<SetStateAction<number>>;
  bufferDraft: number;
  setBufferDraft: Dispatch<SetStateAction<number>>;
  holidaysDraft: string[];
  setHolidaysDraft: Dispatch<SetStateAction<string[]>>;
  dateOverridesDraft: Record<string, DateScheduleOverride>;
  setDateOverridesDraft: Dispatch<SetStateAction<Record<string, DateScheduleOverride>>>;
  bookingWindowDraft: number;
  setBookingWindowDraft: Dispatch<SetStateAction<number>>;
  hoursDirty: boolean;
  setHoursDirty: Dispatch<SetStateAction<boolean>>;
  defaultOverrideDate: string;
  slotIntervalLabel: string;
  bufferLabel: string;
  spacesTabLabel: string;
  onGoToSpaces: () => void;
  onUpdateWorkingDays: (
    tenantId: string,
    days: WorkingDay[],
    slotIntervalMinutes: number,
    options?: {
      bufferMinutes?: number;
      holidayDates?: string[];
      dateOverrides?: Record<string, DateScheduleOverride>;
      bookingWindowDays?: number;
    },
  ) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const ManagerHoursTab = memo(function ManagerHoursTab({
  activeTenant,
  hoursDraft,
  setHoursDraft,
  intervalDraft,
  setIntervalDraft,
  bufferDraft,
  setBufferDraft,
  holidaysDraft,
  setHolidaysDraft,
  dateOverridesDraft,
  setDateOverridesDraft,
  bookingWindowDraft,
  setBookingWindowDraft,
  hoursDirty,
  setHoursDirty,
  defaultOverrideDate,
  slotIntervalLabel,
  bufferLabel,
  spacesTabLabel,
  onGoToSpaces,
  onUpdateWorkingDays,
  setConfirmDialog,
}: ManagerHoursTabProps) {
  const [holidayInput, setHolidayInput] = useState('');
  const [selectedOverrideDate, setSelectedOverrideDate] = useState<string>(defaultOverrideDate);
  const [overrideOpen, setOverrideOpen] = useState(true);
  const [overrideStart, setOverrideStart] = useState('10:00');
  const [overrideEnd, setOverrideEnd] = useState('21:00');
  const [overrideBreakStart, setOverrideBreakStart] = useState('');
  const [overrideBreakEnd, setOverrideBreakEnd] = useState('');
  const [overrideNote, setOverrideNote] = useState('');

  return (
    <div className="space-y-6 kk-tab-panel-enter">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              ساعات کاری، زمان استراحت و تعطیلات
            </h1>
            <FieldInfoPopover
              title="ساعات کاری و تعطیلات"
              description="ساعت شروع، پایان و استراحت هر روز را ویرایش کنید و در پایان روی دکمه «ذخیره ساعات کاری» بزنید."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs w-full">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {slotIntervalLabel}
              </label>
              <SmartSelect
                value={String(intervalDraft)}
                title={slotIntervalLabel}
                onChange={(val) => {
                  setIntervalDraft(Number(val));
                  setHoursDirty(true);
                }}
                options={[
                  { value: '15', label: 'هر ۱۵ دقیقه' },
                  { value: '30', label: 'هر ۳۰ دقیقه' },
                  { value: '45', label: 'هر ۴۵ دقیقه' },
                  { value: '60', label: 'هر ۶۰ دقیقه' },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {bufferLabel}
              </label>
              <SmartSelect
                value={String(bufferDraft)}
                title={bufferLabel}
                onChange={(val) => {
                  setBufferDraft(Number(val));
                  setHoursDirty(true);
                }}
                options={[
                  { value: '0', label: 'بدون فاصله' },
                  { value: '5', label: '۵ دقیقه' },
                  { value: '10', label: '۱۰ دقیقه' },
                  { value: '15', label: '۱۵ دقیقه' },
                  { value: '30', label: '۳۰ دقیقه' },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                بازه باز تقویم
              </label>
              <SmartSelect
                value={String(bookingWindowDraft)}
                title="بازه باز تقویم"
                onChange={(val) => {
                  setBookingWindowDraft(Number(val));
                  setHoursDirty(true);
                }}
                options={[
                  { value: '14', label: '۲ هفته آینده' },
                  { value: '30', label: '۱ ماه آینده' },
                  { value: '45', label: '۴۵ روز آینده' },
                  { value: '60', label: '۲ ماه آینده' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Quick helper bar: copy first open day's hours to all open days */}
        {hoursDraft.some((d) => d.isOpen) && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-5">
              برای تغییر سریع کل هفته، ابتدا ساعت اولین روز باز را تنظیم کنید و سپس روی دکمه روبه‌رو بزنید.
            </span>
            <button
              type="button"
              onClick={() => {
                const template = hoursDraft.find((d) => d.isOpen);
                if (!template) return;
                setHoursDraft((prev) =>
                  prev.map((d) =>
                    d.isOpen
                      ? {
                          ...d,
                          startTime: template.startTime,
                          endTime: template.endTime,
                          breakStart: template.breakStart,
                          breakEnd: template.breakEnd,
                        }
                      : d,
                  ),
                );
                setHoursDirty(true);
              }}
              className="self-start sm:self-center shrink-0 rounded-lg border border-teal-700/40 dark:border-blue-400/40 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-teal-800 dark:text-blue-300 hover:opacity-85 cursor-pointer whitespace-nowrap"
            >
              اعمال ساعت روز اول به کل روزهای باز
            </button>
          </div>
        )}

        <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
          {hoursDraft.map((day, idx) => (
            <div
              key={day.dayIndex}
              className="py-4 space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[140px_1fr] lg:items-center lg:gap-5"
            >
              <div className="flex items-center justify-between lg:justify-start gap-2.5">
                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={day.isOpen}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setHoursDraft((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, isOpen: checked } : d)),
                      );
                      setHoursDirty(true);
                    }}
                    className="accent-teal-600 w-4 h-4 rounded cursor-pointer"
                  />
                  <span>{day.dayName}</span>
                </label>
                {!day.isOpen && (
                  <span className="lg:hidden text-xs font-semibold text-rose-600 dark:text-rose-400">
                    تعطیل
                  </span>
                )}
              </div>

              {day.isOpen ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {/* Primary Working Hours Pair */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      ساعت کاری (از / تا)
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <Time24Select
                        ariaLabel={`شروع کار ${day.dayName}`}
                        value={day.startTime}
                        onChange={(val) => {
                          if (!val) return;
                          setHoursDraft((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, startTime: val } : d)),
                          );
                          setHoursDirty(true);
                        }}
                      />
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        تا
                      </span>
                      <Time24Select
                        ariaLabel={`پایان کار ${day.dayName}`}
                        value={day.endTime}
                        onChange={(val) => {
                          if (!val) return;
                          setHoursDraft((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, endTime: val } : d)),
                          );
                          setHoursDirty(true);
                        }}
                      />
                    </div>
                  </div>

                  {/* Optional Break Hours Pair */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        استراحت (اختیاری)
                      </span>
                      {(day.breakStart || day.breakEnd) && (
                        <button
                          type="button"
                          onClick={() => {
                            setHoursDraft((prev) =>
                              prev.map((d, i) =>
                                i === idx
                                  ? { ...d, breakStart: undefined, breakEnd: undefined }
                                  : d,
                              ),
                            );
                            setHoursDirty(true);
                          }}
                          className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          حذف استراحت
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <Time24Select
                        ariaLabel={`شروع استراحت ${day.dayName}`}
                        value={day.breakStart ?? ''}
                        allowEmpty
                        emptyLabel="ندارد"
                        onChange={(val) => {
                          setHoursDraft((prev) =>
                            prev.map((d, i) =>
                              i === idx ? { ...d, breakStart: val || undefined } : d,
                            ),
                          );
                          setHoursDirty(true);
                        }}
                      />
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        تا
                      </span>
                      <Time24Select
                        ariaLabel={`پایان استراحت ${day.dayName}`}
                        value={day.breakEnd ?? ''}
                        allowEmpty
                        emptyLabel="ندارد"
                        onChange={(val) => {
                          setHoursDraft((prev) =>
                            prev.map((d, i) =>
                              i === idx ? { ...d, breakEnd: val || undefined } : d,
                            ),
                          );
                          setHoursDirty(true);
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="hidden lg:block text-xs font-semibold text-rose-600 dark:text-rose-400">
                  تعطیل
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Holiday dates */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
            روزهای تعطیل اختصاصی (مناسبت یا مرخصی)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={holidayInput}
              onChange={(e) => setHolidayInput(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]"
            />
            <button
              type="button"
              disabled={!holidayInput}
              onClick={() => {
                if (!holidayInput) return;
                if (!holidaysDraft.includes(holidayInput)) {
                  setHolidaysDraft((prev) => [...prev, holidayInput].sort());
                  setHoursDirty(true);
                }
                setHolidayInput('');
              }}
              className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-45 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              افزودن تاریخ تعطیل
            </button>
          </div>
          {holidaysDraft.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {holidaysDraft.map((hDate) => (
                <span
                  key={hDate}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs"
                >
                  <span className="font-mono-num text-slate-800 dark:text-slate-200">
                    {formatJalaliDate(hDate)} ({hDate})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHolidaysDraft((prev) => prev.filter((d) => d !== hDate));
                      setHoursDirty(true);
                    }}
                    aria-label={`حذف تعطیلی ${hDate}`}
                    className="text-rose-600 dark:text-rose-400 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Custom per-date schedule overrides for upcoming weeks & next month */}
        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              برنامه روزهای خاص (هفته‌ها و ماه پیش رو)
            </h3>
            <FieldInfoPopover
              title="برنامه روزهای خاص"
              description="روی هر روز از تقویم شمسی بزنید تا برای همان تاریخ خاص، ساعت کاری متفاوت، استراحت یا تعطیلی موقت تعریف کنید."
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <PersianCalendarPicker
                selectedDate={selectedOverrideDate}
                onSelectDate={(iso) => {
                  setSelectedOverrideDate(iso);
                  const existing = dateOverridesDraft[iso];
                  if (existing) {
                    setOverrideOpen(existing.isOpen);
                    setOverrideStart(existing.startTime ?? '10:00');
                    setOverrideEnd(existing.endTime ?? '21:00');
                    setOverrideBreakStart(existing.breakStart ?? '');
                    setOverrideBreakEnd(existing.breakEnd ?? '');
                    setOverrideNote(existing.note ?? '');
                  } else {
                    setOverrideOpen(true);
                    setOverrideStart('10:00');
                    setOverrideEnd('21:00');
                    setOverrideBreakStart('');
                    setOverrideBreakEnd('');
                    setOverrideNote('');
                  }
                }}
                workingDays={hoursDraft}
                holidayDates={holidaysDraft}
                dateOverrides={dateOverridesDraft}
                maxMonthOffset={2}
              />
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3.5 text-xs">
              <div className="font-bold text-slate-900 dark:text-slate-100">
                تنظیم تاریخ: {selectedOverrideDate ? formatJalaliDate(selectedOverrideDate) : '—'}
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={overrideOpen}
                  onChange={(e) => setOverrideOpen(e.target.checked)}
                  className="accent-teal-600 w-4 h-4"
                />
                <span>در این تاریخ باز و آماده پذیرش هستیم</span>
              </label>

              {overrideOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">شروع</span>
                    <Time24Select
                      ariaLabel="ساعت شروع برنامه خاص"
                      value={overrideStart}
                      onChange={setOverrideStart}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">پایان</span>
                    <Time24Select
                      ariaLabel="ساعت پایان برنامه خاص"
                      value={overrideEnd}
                      onChange={setOverrideEnd}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      شروع استراحت (اختیاری)
                    </span>
                    <Time24Select
                      ariaLabel="شروع استراحت برنامه خاص"
                      value={overrideBreakStart}
                      allowEmpty
                      emptyLabel="ندارد"
                      onChange={setOverrideBreakStart}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      پایان استراحت (اختیاری)
                    </span>
                    <Time24Select
                      ariaLabel="پایان استراحت برنامه خاص"
                      value={overrideBreakEnd}
                      allowEmpty
                      emptyLabel="ندارد"
                      onChange={setOverrideBreakEnd}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">یادداشت برای مشتریان (اختیاری)</span>
                <input
                  type="text"
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={!selectedOverrideDate}
                  onClick={() => {
                    if (!selectedOverrideDate) return;
                    setDateOverridesDraft((prev) => ({
                      ...prev,
                      [selectedOverrideDate]: {
                        isOpen: overrideOpen,
                        startTime: overrideOpen ? overrideStart : undefined,
                        endTime: overrideOpen ? overrideEnd : undefined,
                        breakStart: overrideOpen && overrideBreakStart ? overrideBreakStart : undefined,
                        breakEnd: overrideOpen && overrideBreakEnd ? overrideBreakEnd : undefined,
                        note: overrideNote.trim() || undefined,
                      },
                    }));
                    setHoursDirty(true);
                  }}
                  className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 px-3.5 py-1.5 font-bold cursor-pointer"
                >
                  ثبت برنامه این روز
                </button>
                {dateOverridesDraft[selectedOverrideDate] && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateOverridesDraft((prev) => {
                        const next = { ...prev };
                        delete next[selectedOverrideDate];
                        return next;
                      });
                      setHoursDirty(true);
                    }}
                    className="rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 px-3 py-1.5 font-semibold cursor-pointer"
                  >
                    بازگشت به برنامه هفتگی
                  </button>
                )}
              </div>
            </div>
          </div>

          {Object.keys(dateOverridesDraft).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(dateOverridesDraft)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([iso, ov]) => (
                  <span
                    key={iso}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-1 text-[11px] font-medium text-amber-900 dark:text-amber-200"
                  >
                    <span>
                      {formatJalaliDate(iso)}:{' '}
                      {ov.isOpen
                        ? `${toPersianDigits(ov.startTime ?? '')}–${toPersianDigits(ov.endTime ?? '')}`
                        : 'تعطیل'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDateOverridesDraft((prev) => {
                          const next = { ...prev };
                          delete next[iso];
                          return next;
                        });
                        setHoursDirty(true);
                      }}
                      aria-label={`حذف برنامه خاص ${iso}`}
                      className="text-rose-600 dark:text-rose-400 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
            </div>
          )}
        </div>

        {/* Explicit Save & Reset Bar with ConfirmDialog */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-5">
            {hoursDirty
              ? 'تغییرات ذخیره‌نشده دارید. برای اعمال روی تقویم رزرو، دکمه ذخیره را بزنید.'
              : 'همه ساعات کاری با آخرین نسخه ذخیره شده‌اند.'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {hoursDirty && (
              <button
                type="button"
                onClick={() => {
                  setHoursDraft(activeTenant.workingDays.map((d) => ({ ...d })));
                  setIntervalDraft(activeTenant.slotIntervalMinutes);
                  setBufferDraft(activeTenant.bufferMinutes ?? 0);
                  setHolidaysDraft([...(activeTenant.holidayDates ?? [])]);
                  setDateOverridesDraft({ ...(activeTenant.dateOverrides ?? {}) });
                  setBookingWindowDraft(activeTenant.bookingWindowDays ?? 35);
                  setHoursDirty(false);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                انصراف
              </button>
            )}
            <button
              type="button"
              disabled={!hoursDirty}
              onClick={() => {
                setConfirmDialog({
                  title: 'ذخیره ساعات کاری جدید',
                  message:
                    'آیا از ذخیره ساعات کاری، برنامه روزهای خاص، زمان استراحت و تعطیلات جدید مطمئن هستید؟',
                  confirmLabel: 'ذخیره ساعات کاری',
                  onConfirm: () => {
                    onUpdateWorkingDays(
                      activeTenant.id,
                      hoursDraft,
                      intervalDraft,
                      {
                        bufferMinutes: bufferDraft,
                        holidayDates: holidaysDraft,
                        dateOverrides: dateOverridesDraft,
                        bookingWindowDays: bookingWindowDraft,
                      },
                    );
                    setHoursDirty(false);
                  },
                });
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-45 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              <span>ذخیره ساعات کاری</span>
            </button>
          </div>
        </div>
      </div>

      <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
        <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-6">
          تنظیم فضاهای باز و بسته، تعریف میزها، کنسول‌ها، قیمت‌گذاری و ظرفیت همزمان اکنون در تب مجزای «{spacesTabLabel}» انجام می‌شود.
        </span>
        <button
          type="button"
          onClick={onGoToSpaces}
          className="self-start sm:self-center shrink-0 text-teal-700 dark:text-blue-400 font-bold hover:underline cursor-pointer whitespace-nowrap"
        >
          رفتن به {spacesTabLabel} ←
        </button>
      </div>
    </div>
  );
});
