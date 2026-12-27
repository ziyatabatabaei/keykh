import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import {
  Appointment,
  BookingResource,
  KeyKhalieDatabase,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import { SmartSelect } from '@/src/components/SmartSelectField';
import { PersianCalendarPicker } from '@/src/components/PersianCalendarPicker';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  toPersianDigits,
} from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';

interface UpcomingDateOption {
  iso: string;
  weekdayLabel: string;
  shortDateLabel: string;
}

interface ManagerManualBookingModalProps {
  open: boolean;
  onClose: () => void;
  activeTenant: Tenant;
  db: KeyKhalieDatabase;
  tenantServices: ServiceItem[];
  tenantResources: BookingResource[];
  tenantAppointments: Appointment[];
  upcomingDates: UpcomingDateOption[];
  todayIso: string;
  itemSingularLabel: string;
  onCreateManualAppointment: (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
    staffName?: string;
    note?: string;
    paidOnline: boolean;
    manualCustomer: {
      customerId?: string;
      customerName: string;
      customerPhone: string;
      isManualByManager?: boolean;
    };
  }) => Appointment | null;
}

export function ManagerManualBookingModal({
  open,
  onClose,
  activeTenant,
  db,
  tenantServices,
  tenantResources,
  tenantAppointments,
  upcomingDates,
  todayIso,
  itemSingularLabel,
  onCreateManualAppointment,
}: ManagerManualBookingModalProps) {
  const [manualStep, setManualStep] = useState<1 | 2 | 3 | 4>(1);
  const [manualCustName, setManualCustName] = useState('');
  const [manualCustPhone, setManualCustPhone] = useState('');
  const [manualServiceId, setManualServiceId] = useState(tenantServices[0]?.id ?? '');
  const [manualResourceId, setManualResourceId] = useState(tenantResources[0]?.id ?? '');
  const [manualDate, setManualDate] = useState<string>(upcomingDates[0]?.iso ?? todayIso);
  const [manualSlot, setManualSlot] = useState<{ startTime: string; endTime: string } | null>(null);
  const [manualNote, setManualNote] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [showManualCalendar, setShowManualCalendar] = useState(false);
  const [manualCustSearch, setManualCustSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    setManualStep(1);
    setManualCustName('');
    setManualCustPhone('');
    setManualServiceId(tenantServices[0]?.id ?? '');
    setManualResourceId(tenantResources[0]?.id ?? '');
    setManualDate(upcomingDates[0]?.iso ?? todayIso);
    setManualSlot(null);
    setManualNote('');
    setManualError(null);
    setShowManualCalendar(false);
    setManualCustSearch('');
  }, [open, activeTenant.id]);

  if (!open || typeof document === 'undefined') return null;

  const selectedSvc = tenantServices.find((s) => s.id === manualServiceId) ?? tenantServices[0];
  const selectedRes = tenantResources.find((r) => r.id === manualResourceId) ?? tenantResources[0];
  const effectiveService: ServiceItem = selectedSvc ?? {
    id: `manual-svc-${selectedRes?.id ?? 'default'}`,
    tenantId: activeTenant.id,
    name: selectedRes?.name ?? `رزرو ${activeTenant.name}`,
    description: 'ثبت نوبت دستی توسط مدیر مجموعه',
    durationMinutes: selectedRes?.durationMinutes ?? activeTenant.slotIntervalMinutes ?? 60,
    price: selectedRes?.price ?? 0,
    isActive: true,
  };
  const manualSlots = generateAvailableSlots({
    tenant: activeTenant,
    date: manualDate || todayIso,
    durationMinutes: effectiveService.durationMinutes,
    appointments: db.appointments,
    resources: db.resources,
    resourceId: selectedRes?.id,
    serviceId: selectedSvc?.id,
  }).filter((s) => s.available);

  const knownCustomersMap = new Map<string, { name: string; phone: string }>();
  (db.customerCrm ?? [])
    .filter((c) => c.tenantId === activeTenant.id)
    .forEach((c) => {
      if (c.phone && !knownCustomersMap.has(c.phone)) {
        knownCustomersMap.set(c.phone, { name: c.name || c.phone, phone: c.phone });
      }
    });
  tenantAppointments.forEach((a) => {
    if (a.customerPhone && !knownCustomersMap.has(a.customerPhone)) {
      knownCustomersMap.set(a.customerPhone, { name: a.customerName, phone: a.customerPhone });
    }
  });
  const allKnownCustomers = Array.from(knownCustomersMap.values());
  const normalizedManualQ = manualCustSearch.trim().toLowerCase();
  const filteredKnownCustomers = normalizedManualQ
    ? allKnownCustomers.filter(
        (kc) =>
          kc.name.toLowerCase().includes(normalizedManualQ) ||
          kc.phone.toLowerCase().includes(normalizedManualQ),
      )
    : allKnownCustomers;

  const wizardSteps: { step: 1 | 2 | 3 | 4; label: string }[] = [
    { step: 1, label: 'مشتری' },
    { step: 2, label: itemSingularLabel },
    { step: 3, label: 'زمان' },
    { step: 4, label: 'تایید' },
  ];

  const goNextStep = () => {
    setManualError(null);
    if (manualStep === 1) {
      if (manualCustName.trim().length < 2) {
        setManualError('لطفاً نام مشتری را وارد کنید یا از لیست مشتریان قبلی انتخاب کنید.');
        return;
      }
      if (manualCustPhone.trim().replace(/[^\d]/g, '').length < 10) {
        setManualError('لطفاً شماره موبایل معتبر وارد کنید.');
        return;
      }
      setManualStep(2);
      return;
    }
    if (manualStep === 2) {
      setManualStep(3);
      return;
    }
    if (manualStep === 3) {
      if (!manualSlot) {
        setManualError('لطفاً یکی از ساعت‌های آزاد را انتخاب کنید.');
        return;
      }
      setManualStep(4);
    }
  };

  return createPortal(
    <div
      className="kk-modal-backdrop fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={() => {
        playUiSound('close');
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="ثبت نوبت دستی برای مشتری"
    >
      <div
        className="relative kk-sheet-slide-up sm:kk-modal-pop kk-popup-halo w-full max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <span aria-hidden="true" className="kk-popup-aura-ring" />
        <div className="kk-popup-inner-stagger flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                  ثبت نوبت دستی (مرحله {toPersianDigits(manualStep)} از ۴)
                </h2>
                <FieldInfoPopover
                  title="ثبت نوبت دستی"
                  description="مشتری حضوری یا تلفنی را گام‌به‌گام روی تقویم ثبت کنید."
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پنجره"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Stepper */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {wizardSteps.map((ws) => {
                const done = manualStep > ws.step;
                const active = manualStep === ws.step;
                return (
                  <button
                    key={ws.step}
                    type="button"
                    onClick={() => {
                      if (ws.step <= manualStep) {
                        setManualError(null);
                        setManualStep(ws.step);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 text-center cursor-pointer disabled:cursor-default"
                    disabled={ws.step > manualStep}
                  >
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-transform duration-300 origin-right ${
                          done || active
                            ? 'bg-teal-700 dark:bg-teal-400 scale-x-100'
                            : 'scale-x-0'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-bold flex items-center gap-1 ${
                        active
                          ? 'text-teal-700 dark:text-teal-300'
                          : done
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-500'
                      }`}
                    >
                      {done && <Check className="w-3 h-3" />}
                      <span>{toPersianDigits(ws.step)}. {ws.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 1: Customer */}
          {manualStep === 1 && (
            <div className="space-y-4">
              {allKnownCustomers.length > 0 && (
                <div className="space-y-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span>انتخاب سریع از مشتریان قبلی ({toPersianDigits(allKnownCustomers.length)})</span>
                    {manualCustSearch && (
                      <button
                        type="button"
                        onClick={() => setManualCustSearch('')}
                        className="text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        پاک کردن
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={manualCustSearch}
                      onChange={(e) => setManualCustSearch(e.target.value)}
                      placeholder="جستجوی نام یا موبایل مشتری قبلی..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  {filteredKnownCustomers.length === 0 ? (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 text-center py-1.5">
                      مشتری با این مشخصات یافت نشد؛ اطلاعات را پایین وارد کنید.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto kk-scrollbar-none">
                      {filteredKnownCustomers.map((kc) => (
                        <button
                          key={kc.phone}
                          type="button"
                          onClick={() => {
                            setManualCustName(kc.name);
                            setManualCustPhone(kc.phone);
                            setManualError(null);
                          }}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                            manualCustPhone === kc.phone
                              ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-600'
                          }`}
                        >
                          <span>{kc.name}</span>
                          <span className="font-mono-num text-[10px] opacity-75" dir="ltr">
                            {kc.phone}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    نام مشتری
                  </label>
                  <input
                    type="text"
                    value={manualCustName}
                    onChange={(e) => {
                      setManualCustName(e.target.value);
                      setManualError(null);
                    }}
                    placeholder="مثال: علی رضایی"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    شماره موبایل مشتری
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={manualCustPhone}
                    onChange={(e) => {
                      setManualCustPhone(e.target.value);
                      setManualError(null);
                    }}
                    placeholder="09120000000"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Service & Resource */}
          {manualStep === 2 && (
            <div className="space-y-4">
              {tenantServices.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    انتخاب {itemSingularLabel}
                  </label>
                  <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-52 overflow-y-auto">
                    {tenantServices.map((s) => {
                      const active = selectedSvc?.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setManualServiceId(s.id);
                            setManualSlot(null);
                          }}
                          className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold">{s.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {toPersianDigits(s.durationMinutes)} دقیقه
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-bold tabular-nums">
                              {formatPersianPrice(s.price)}
                            </span>
                            {active && <Check className="w-4 h-4 text-teal-700 dark:text-teal-400" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tenantResources.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    متخصص / میز / فضا (اختیاری)
                  </label>
                  <SmartSelect
                    searchable
                    value={selectedRes?.id ?? ''}
                    title="انتخاب متخصص، میز یا فضا"
                    onChange={(val) => {
                      setManualResourceId(val);
                      setManualSlot(null);
                    }}
                    options={[
                      { value: '', label: 'انتخاب خودکار اولین ظرفیت آزاد' },
                      ...tenantResources.map((r) => ({
                        value: r.id,
                        label: r.name,
                      })),
                    ]}
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 3: Date & Slot */}
          {manualStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    تاریخ نوبت
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowManualCalendar((v) => !v)}
                    className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    {showManualCalendar ? 'بستن تقویم کامل' : 'انتخاب از تقویم شمسی'}
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 kk-no-scrollbar">
                  {upcomingDates.slice(0, 7).map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        setManualDate(d.iso);
                        setManualSlot(null);
                      }}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2 min-w-[68px] shrink-0 text-xs cursor-pointer ${
                        manualDate === d.iso
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950 font-bold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-[10px]">{d.weekdayLabel}</span>
                      <span className="tabular-nums">{d.shortDateLabel}</span>
                    </button>
                  ))}
                </div>
                {showManualCalendar && (
                  <PersianCalendarPicker
                    selectedDate={manualDate}
                    onSelectDate={(iso) => {
                      setManualDate(iso);
                      setManualSlot(null);
                      setShowManualCalendar(false);
                    }}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  ساعت‌های آزاد در {formatJalaliDate(manualDate || todayIso)}
                </label>
                {manualSlots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    ساعت خالی برای این روز موجود نیست.
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto">
                    {manualSlots.map((slot) => {
                      const active = manualSlot?.startTime === slot.startTime;
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() => {
                            setManualSlot({ startTime: slot.startTime, endTime: slot.endTime });
                            setManualError(null);
                          }}
                          className={`rounded-xl border py-2 text-xs font-mono-num font-bold cursor-pointer ${
                            active
                              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                              : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600/60'
                          }`}
                        >
                          {toPersianDigits(slot.startTime)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Summary, Note & Confirm */}
          {manualStep === 4 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">مشتری</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {manualCustName} ({toPersianDigits(manualCustPhone)})
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">{itemSingularLabel}</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {effectiveService.name}
                  </span>
                </div>
                {selectedRes && (
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">متخصص / فضا</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {selectedRes.name}
                    </span>
                  </div>
                )}
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">تاریخ و ساعت</span>
                  <span className="font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                    {formatJalaliDate(manualDate || todayIso)} · {toPersianDigits(manualSlot?.startTime ?? '')} تا {toPersianDigits(manualSlot?.endTime ?? '')}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">مبلغ</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatPersianPrice(effectiveService.price)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  یادداشت پذیرش (اختیاری)
                </label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="توضیح یا درخواست ویژه مشتری..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {manualError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              {manualError}
            </div>
          )}

          {/* Step navigation footer */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            {manualStep > 1 && (
              <button
                type="button"
                onClick={() => {
                  setManualError(null);
                  setManualStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1));
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
                <span>مرحله قبل</span>
              </button>
            )}

            {manualStep < 4 ? (
              <button
                type="button"
                onClick={goNextStep}
                className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>ادامه به مرحله {toPersianDigits(manualStep + 1)}</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!manualSlot) {
                    setManualStep(3);
                    setManualError('لطفاً یکی از ساعت‌های آزاد را انتخاب کنید.');
                    return;
                  }
                  const created = onCreateManualAppointment({
                    tenantId: activeTenant.id,
                    service: effectiveService,
                    date: manualDate || todayIso,
                    startTime: manualSlot.startTime,
                    endTime: manualSlot.endTime,
                    resourceId: selectedRes?.id,
                    resourceName: selectedRes?.name,
                    staffName: selectedRes?.name,
                    note: manualNote.trim() || undefined,
                    paidOnline: false,
                    manualCustomer: {
                      customerName: manualCustName.trim(),
                      customerPhone: manualCustPhone.trim(),
                      isManualByManager: true,
                    },
                  });
                  if (created) {
                    playUiSound('booking-confirm', { force: true });
                    onClose();
                    setManualStep(1);
                  } else {
                    playUiSound('error');
                    setManualError('ثبت نوبت انجام نشد؛ ظرفیت ساعت انتخابی را بررسی کنید.');
                  }
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>تایید و ثبت نهایی نوبت</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
