import { CSSProperties, lazy, memo, RefObject, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  List,
  Radio,
  Repeat,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { Appointment, BookingResource, KeyKhalieDatabase, ServiceItem, Tenant, ThemePresetId, User } from '@/src/types/contracts';
import { formatJalaliDate, formatPersianPrice, toPersianDigits, type TimeSlot } from '@/src/lib/booking';
import { hexToRgba } from '@/src/lib/categoryDecor';
import { PersianCalendarPicker, type CalendarDayAvailability } from '@/src/components/booking/PersianCalendarPicker';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { GravityDropError } from '@/src/components/ui/GravityDropError';
import { CategoryBoxCornerDecor, CategoryActionIcon } from '@/src/components/home/CategoryAmbientDecor';
import { StatefulButton, type StatefulButtonPhase } from '@/src/components/ui/StatefulButton';
import { InkStampBadge } from '@/src/components/ui/InkStampBadge';
import { LiveHorizonScrubber, classifySlotPeriod, type HorizonPeriod } from '@/src/components/booking/LiveHorizonScrubber';
import { BookingIntakeFormCard } from '@/src/components/booking/BookingIntakeFormCard';
import { SmartSlotAlternativesBox } from '@/src/components/booking/SmartSlotAlternativesBox';
import { WaitlistSlotPromptCard } from '@/src/components/booking/WaitlistSlotPromptCard';
import { playUiSound } from '@/src/lib/soundEffects';
import { computeGoldenHourPrice, getLastRepeatableBooking } from '@/src/lib/phase4Helpers';
import { hasFeature } from '@/src/lib/access';

const TenantPaymentGatewayBox = lazy(() =>
  import('@/src/components/booking/TenantPaymentGatewayBox').then((m) => ({
    default: m.TenantPaymentGatewayBox,
  })),
);

const GroupBookingPlannerCard = lazy(() =>
  import('@/src/components/growth/GroupBookingPlannerCard').then((m) => ({
    default: m.GroupBookingPlannerCard,
  })),
);

const BookingWalletCheckoutCard = lazy(() =>
  import('@/src/components/booking/BookingWalletCheckoutCard').then((m) => ({
    default: m.BookingWalletCheckoutCard,
  })),
);

const PublicLiveQueueModal = lazy(() =>
  import('@/src/components/growth/PublicLiveQueueModal').then((m) => ({
    default: m.PublicLiveQueueModal,
  })),
);

interface UpcomingDateOption {
  iso: string;
  weekdayLabel: string;
  shortDateLabel: string;
}

interface TenantBookingSidebarPanelProps {
  db: KeyKhalieDatabase;
  tenant: Tenant;
  presetId: ThemePresetId;
  currentUser: User | null;
  terms: {
    noun: string;
    itemSingular: string;
    bookingVerb: string;
    monthlyQuotaLabel: string;
    resourcePickerLabel: string;
    loginSubmitLabel: string;
    submitLabel: string;
    loginHint: string;
  };
  usageCanAcceptBooking: boolean;
  isMobileViewport: boolean;
  mobileBookingSlot: HTMLDivElement | null;
  desktopBookingAnchorRef: RefObject<HTMLElement | null>;
  bookingFocusPulse: boolean;
  resolvedAccentHex: string;
  resolvedAccentTextHex: string;
  accentBtnStyle: CSSProperties;
  showPrices: boolean;
  onlinePaymentEnabled: boolean;
  isLiveBackend: boolean;
  activeTenantBookings: Appointment[];
  gatewayConfirmedStub: { trackingCode?: string } | null;
  dismissedActiveNotice: boolean;
  onDismissActiveNotice: () => void;
  isReceiptFailedOpen: boolean;
  paymentStep: boolean;
  holdExpiresAt: number | null;
  holdRemainingMs: number;
  holdDurationMs: number;
  paymentError: string;
  onPaymentAction: (outcome: 'success' | 'verifying' | 'fail' | 'cancel') => void;
  selectedService: ServiceItem | null;
  selectedResource: BookingResource | null;
  selectedResourceId: string;
  serviceFilteredResources: BookingResource[];
  showCafeFloorPlanInServices: boolean;
  specialistPickerEnabled: boolean;
  showGameNetStations: boolean;
  activePricing: {
    basis: 'per_person' | 'per_table';
    discountedUnitPrice: number;
    finalTotal: number;
    hasDiscount: boolean;
    discountPercent: number;
    seats: number;
  } | null;
  depositBreakdown: {
    hasDeposit: boolean;
    depositPercent: number;
    depositAmount: number;
    remainingAmount: number;
  };
  baseBookingPrice: number;
  effectiveBookingPrice: number;
  onlineChargeAmount: number;
  effectiveBookingDuration: number;
  activePolicySummary: string;
  activeFreeCancelHours: number;
  activeNoShowPenaltyPercent: number;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  showCalendarView: boolean;
  onToggleCalendarView: () => void;
  upcomingDates: UpcomingDateOption[];
  calendarDayAvailability: Record<string, CalendarDayAvailability>;
  selectedDateOverrideNote?: string;
  isSelectedDateHoliday: boolean;
  onSelectResourceId: (id: string) => void;
  selectedSlot: { startTime: string; endTime: string } | null;
  onSelectSlot: (slot: { startTime: string; endTime: string } | null) => void;
  waitlistEnabled: boolean;
  waitlistSlotTime: string | null;
  onSelectWaitlistSlot: (time: string | null) => void;
  horizonPeriod: HorizonPeriod;
  onSelectHorizonPeriod: (period: HorizonPeriod) => void;
  availableSlots: TimeSlot[];
  firstAvailableSlot: TimeSlot | null;
  note: string;
  onNoteChange: (val: string) => void;
  promoExpanded: boolean;
  onSetPromoExpanded: (expanded: boolean) => void;
  promoInput: string;
  onPromoInputChange: (val: string) => void;
  promoError: string;
  promoErrorSeq: number;
  droppedPromoChars: string[];
  promoDesktopInputRef: RefObject<HTMLInputElement | null>;
  appliedPromo: { kind: 'discount' | 'gift'; code: string; amount: number; label: string } | null;
  appliedPromoDeduction: number;
  onApplyPromo: () => void;
  onClearPromo: () => void;
  bookingCtaStatus: StatefulButtonPhase;
  onContinueBooking: () => void;
  onRequireAuth: (message: string) => void;
  onJoinWaitlist: (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    desiredTime: string;
  }) => boolean;
  onOpenCustomerPanel?: (appointmentId?: string, tenantSlug?: string) => void;
  onRepeatLastBooking?: (serviceId: string, resourceId?: string) => void;
  intakeState?: { answers: Record<string, string>; onChange: (next: Record<string, string>) => void; missingIds: string[] };
  onPickAlternativeSlot?: (alt: { date: string; startTime: string; endTime: string; resourceId?: string }) => void;
  paymentMethodNode?: import('react').ReactNode;
  bookingCtaLabel?: string;
}

export const TenantBookingSidebarPanel = memo(function TenantBookingSidebarPanel({
  db,
  tenant,
  presetId,
  currentUser,
  terms,
  usageCanAcceptBooking,
  isMobileViewport,
  mobileBookingSlot,
  desktopBookingAnchorRef,
  bookingFocusPulse,
  resolvedAccentHex,
  resolvedAccentTextHex,
  accentBtnStyle,
  showPrices,
  onlinePaymentEnabled,
  isLiveBackend,
  activeTenantBookings,
  gatewayConfirmedStub,
  dismissedActiveNotice,
  onDismissActiveNotice,
  isReceiptFailedOpen,
  paymentStep,
  holdExpiresAt,
  holdRemainingMs,
  holdDurationMs,
  paymentError,
  onPaymentAction,
  selectedService,
  selectedResource,
  selectedResourceId,
  serviceFilteredResources,
  showCafeFloorPlanInServices,
  specialistPickerEnabled,
  showGameNetStations,
  activePricing,
  depositBreakdown,
  baseBookingPrice,
  effectiveBookingPrice,
  onlineChargeAmount,
  effectiveBookingDuration,
  activePolicySummary,
  activeFreeCancelHours,
  activeNoShowPenaltyPercent,
  selectedDate,
  onSelectDate,
  showCalendarView,
  onToggleCalendarView,
  upcomingDates,
  calendarDayAvailability,
  selectedDateOverrideNote,
  isSelectedDateHoliday,
  onSelectResourceId,
  selectedSlot,
  onSelectSlot,
  waitlistEnabled,
  waitlistSlotTime,
  onSelectWaitlistSlot,
  horizonPeriod,
  onSelectHorizonPeriod,
  availableSlots,
  firstAvailableSlot,
  note,
  onNoteChange,
  promoExpanded,
  onSetPromoExpanded,
  promoInput,
  onPromoInputChange,
  promoError,
  promoErrorSeq,
  droppedPromoChars,
  promoDesktopInputRef,
  appliedPromo,
  appliedPromoDeduction,
  onApplyPromo,
  onClearPromo,
  bookingCtaStatus,
  onContinueBooking,
  onRequireAuth,
  onJoinWaitlist,
  onOpenCustomerPanel,
  onRepeatLastBooking,
  intakeState,
  onPickAlternativeSlot,
  paymentMethodNode,
  bookingCtaLabel,
}: TenantBookingSidebarPanelProps) {
  const dateScrollerRef = useRef<HTMLDivElement | null>(null);
  const waitlistBannerRef = useRef<HTMLDivElement | null>(null);
  const [liveQueueOpen, setLiveQueueOpen] = useState(false);

  useEffect(() => {
    if (waitlistEnabled && waitlistSlotTime) {
      waitlistBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [waitlistEnabled, waitlistSlotTime]);

  const handleJoinWaitlistSlot = (slotTime: string) => {
    if (!selectedService) return;
    if (!currentUser) {
      onRequireAuth('برای ثبت‌نام در لیست انتظار وارد حساب کاربری شوید.');
      return;
    }
    if (onJoinWaitlist({ tenantId: tenant.id, service: selectedService, date: selectedDate, desiredTime: slotTime })) {
      onSelectWaitlistSlot(null);
    }
  };

  const activeWalkInCount = useMemo(
    () =>
      (db.walkInQueue ?? []).filter(
        (item) =>
          item.tenantId === tenant.id &&
          (item.status === 'waiting' || item.status === 'called'),
      ).length,
    [db.walkInQueue, tenant.id],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('queue') === 'live') {
      setLiveQueueOpen(true);
    }
  }, [tenant.id]);

  const lastTenantBooking = currentUser
    ? getLastRepeatableBooking(db, currentUser.id, tenant.id)
    : null;
  const goldenHourCheck = computeGoldenHourPrice(
    effectiveBookingPrice,
    selectedService,
    selectedSlot?.startTime,
  );

  const latestActiveDesktop = activeTenantBookings[0];
  const showActiveGateDesktop =
    (Boolean(latestActiveDesktop) || Boolean(gatewayConfirmedStub)) &&
    !dismissedActiveNotice &&
    !isReceiptFailedOpen &&
    !isMobileViewport;

  const hasOffersCatalog = Boolean(
    (db.discountCodes?.some((d) => d.tenantId === tenant.id && d.isActive)) ||
      (db.giftCards?.some((g) => g.tenantId === tenant.id && g.status === 'active')),
  );

  const bookingPanelInner = (
    <>
      {showActiveGateDesktop ? (
        <div className="py-2 space-y-4">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-1">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
                {activeTenantBookings.length > 1
                  ? `شما ${toPersianDigits(activeTenantBookings.length)} رزرو فعال در این مجموعه دارید`
                  : 'شما در این مجموعه یک رزرو فعال دارید'}
              </h2>
              {latestActiveDesktop ? (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                    {latestActiveDesktop.serviceName} · {formatJalaliDate(latestActiveDesktop.date)} ·{' '}
                    <span className="whitespace-nowrap">
                      ساعت <span className="font-mono-num font-bold">{toPersianDigits(latestActiveDesktop.startTime)}</span>
                    </span>
                  </p>
                  <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    کد پیگیری: {latestActiveDesktop.trackingCode}
                  </p>
                </>
              ) : (
                <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  کد پیگیری: {gatewayConfirmedStub?.trackingCode || 'ثبت شد'}
                </p>
              )}
            </div>
            <InkStampBadge status={latestActiveDesktop?.status ?? 'confirmed'} compact />
          </div>
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-3">
            <p className="text-xs leading-6 font-medium text-slate-700 dark:text-slate-200">
              آیا می‌خواهید نوبت فعلی را تغییر دهید یا یک رزرو جدید ثبت کنید؟
            </p>
            <div className="flex flex-col gap-2">
              {onOpenCustomerPanel && (
                <button
                  type="button"
                  onClick={() => onOpenCustomerPanel(latestActiveDesktop?.id, tenant.slug)}
                  style={accentBtnStyle}
                  className="w-full min-h-[42px] rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  تغییر یا مشاهده نوبت
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playUiSound('switch');
                  onDismissActiveNotice();
                }}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                رزرو جدید
              </button>
            </div>
          </div>
        </div>
      ) : paymentStep && selectedService && selectedSlot ? (
        <Suspense fallback={<div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
          <TenantPaymentGatewayBox
            holdExpiresAt={holdExpiresAt}
            holdRemainingMs={holdRemainingMs}
            holdDurationMs={holdDurationMs}
            resolvedAccentHex={resolvedAccentHex}
            isLiveBackend={isLiveBackend}
            nounLabel={terms.noun}
            itemSingularLabel={terms.itemSingular}
            selectedResource={selectedResource}
            selectedService={selectedService}
            selectedDate={selectedDate}
            selectedSlotStartTime={selectedSlot.startTime}
            activePricing={activePricing}
            depositBreakdown={depositBreakdown}
            effectiveBookingPrice={effectiveBookingPrice}
            onlineChargeAmount={onlineChargeAmount}
            activeFreeCancelHours={activeFreeCancelHours}
            activeNoShowPenaltyPercent={activeNoShowPenaltyPercent}
            paymentError={paymentError}
            isMobileViewport={isMobileViewport}
            onPaymentAction={onPaymentAction}
          />
        </Suspense>
      ) : (
        <>
          <div className="shrink-0 space-y-1 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                {terms.bookingVerb}
              </h2>
              {tenant.isVerifiedByAdmin && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>کسب‌وکار تاییدشده</span>
                </span>
              )}
            </div>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 break-words">
              {selectedResource && activePricing
                ? `${selectedResource.name} · ${toPersianDigits(effectiveBookingDuration)} دقیقه`
                : selectedService
                  ? `${selectedService.name} · ${toPersianDigits(effectiveBookingDuration)} دقیقه`
                  : 'ابتدا یک گزینه را انتخاب کنید'}
            </p>
            {lastTenantBooking && onRepeatLastBooking && (
              <button
                type="button"
                onClick={() =>
                  onRepeatLastBooking(lastTenantBooking.serviceId, lastTenantBooking.resourceId)
                }
                className="mt-1 w-full inline-flex items-center justify-between gap-2 rounded-lg border border-teal-700/30 dark:border-blue-400/30 bg-teal-50/70 dark:bg-blue-950/30 px-2.5 py-1.5 text-[11.5px] font-bold text-teal-800 dark:text-blue-300 cursor-pointer hover:opacity-90"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 break-words text-right">
                  <Repeat className="w-3.5 h-3.5 shrink-0" />
                  <span>تکرار همین نوبت ({lastTenantBooking.serviceName})</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-extrabold">انتخاب</span>
              </button>
            )}
            {selectedService?.isGoldenHour && (selectedService.goldenHourDiscountPercent ?? 0) > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 pt-0.5 tabular-nums">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  ساعت طلایی: {toPersianDigits(selectedService.goldenHourDiscountPercent ?? 0)}٪ تخفیف (
                  {toPersianDigits(selectedService.goldenHourStartTime ?? '۱۲:۰۰')} تا{' '}
                  {toPersianDigits(selectedService.goldenHourEndTime ?? '۱۵:۰۰')})
                  {goldenHourCheck.isApplied && showPrices
                    ? ` · قیمت نهایی: ${formatPersianPrice(goldenHourCheck.finalPrice)}`
                    : ''}
                </span>
              </div>
            )}
            {selectedService?.preparationNote && (
              <div className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-600 dark:text-slate-300 pt-0.5 break-words">
                <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <span>آمادگی پیش از مراجعه: {selectedService.preparationNote}</span>
              </div>
            )}
            {showPrices && activePricing && activePricing.finalTotal > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                <span className="font-extrabold" style={{ color: resolvedAccentHex }}>
                  {formatPersianPrice(activePricing.finalTotal)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {activePricing.basis === 'per_person'
                    ? `(${formatPersianPrice(activePricing.discountedUnitPrice)} هر نفر × ${toPersianDigits(activePricing.seats)})`
                    : '(کل میز / دستگاه)'}
                </span>
                {activePricing.hasDiscount && (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {toPersianDigits(activePricing.discountPercent)}٪ تخفیف
                  </span>
                )}
              </div>
            )}
            {selectedService?.durationNote && !activePricing && (
              <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 pt-0.5">
                {selectedService.durationNote}
              </p>
            )}
            {activePolicySummary && (
              <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] leading-5 text-slate-600 dark:text-slate-300 space-y-0.5">
                <div className="font-medium text-teal-800 dark:text-teal-300">
                  {activePolicySummary}
                </div>
                {showPrices && depositBreakdown.hasDeposit && effectiveBookingPrice > 0 && (
                  <div className="tabular-nums text-slate-500 dark:text-slate-400">
                    بیعانه آنلاین: {formatPersianPrice(depositBreakdown.depositAmount)} · باقی‌مانده در محل:{' '}
                    {formatPersianPrice(depositBreakdown.remainingAmount)}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:flex-1 lg:overflow-y-auto kk-scrollbar-none min-h-0 py-2.5 space-y-3">
            {!usageCanAcceptBooking && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-6 text-amber-800 dark:text-amber-200">
                {terms.monthlyQuotaLabel}
              </div>
            )}

            {/* Date picker with quick strip and Jalali monthly calendar view */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>انتخاب روز ({formatJalaliDate(selectedDate)})</span>
                </span>
                <button
                  type="button"
                  onClick={onToggleCalendarView}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {showCalendarView ? (
                    <>
                      <List className="w-3.5 h-3.5" />
                      <span>نمای سریع</span>
                    </>
                  ) : (
                    <>
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>تقویم ماهانه</span>
                    </>
                  )}
                </button>
              </div>

              {showCalendarView ? (
                <PersianCalendarPicker
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  workingDays={tenant.workingDays}
                  holidayDates={tenant.holidayDates}
                  dateOverrides={tenant.dateOverrides}
                  dayAvailability={calendarDayAvailability}
                  accentHex={resolvedAccentHex}
                  accentTextHex={resolvedAccentTextHex}
                  maxMonthOffset={Math.max(1, Math.ceil((tenant.bookingWindowDays ?? 35) / 30))}
                />
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="روزهای قبلی"
                    onClick={() => dateScrollerRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
                    className="w-7 h-12 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div
                    ref={dateScrollerRef}
                    className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5 snap-x snap-mandatory scroll-px-1"
                  >
                    {upcomingDates.map((d) => {
                      const active = selectedDate === d.iso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => onSelectDate(d.iso)}
                          className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 min-w-[68px] transition-colors shrink-0 snap-start cursor-pointer ${
                            active
                              ? ''
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[var(--kk-tenant-accent)]'
                          }`}
                          style={active ? accentBtnStyle : undefined}
                        >
                          <span className="text-[11px] font-medium">{d.weekdayLabel}</span>
                          <span className="text-xs font-bold mt-0.5 tabular-nums whitespace-nowrap">
                            {d.shortDateLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    aria-label="روزهای بعدی"
                    onClick={() => dateScrollerRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
                    className="w-7 h-12 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
              {selectedDateOverrideNote && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 rounded-lg px-2.5 py-1.5">
                  یادداشت این روز: {selectedDateOverrideNote}
                </p>
              )}
            </div>

            {/* Selected table summary for cafe/restaurant or resource picker */}
            {showCafeFloorPlanInServices ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                    {selectedResource
                      ? `${selectedResource.name} (${toPersianDigits(selectedResource.seats ?? selectedResource.capacity)} نفره)`
                      : 'میز هنوز انتخاب نشده (انتخاب خودکار)'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedResource
                      ? selectedResource.zone === 'outdoor'
                        ? 'فضای باز (تراس / حیاط)'
                        : 'فضای بسته (سالن داخلی)'
                      : 'برای انتخاب از نقشه دوبعدی به بخش انتخاب میز بروید.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('kk-cafe-spaces-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  style={{ color: resolvedAccentHex }}
                  className="font-bold hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {selectedResource ? 'تغییر میز' : 'نقشه میزها'}
                </button>
              </div>
            ) : (specialistPickerEnabled || showGameNetStations) && serviceFilteredResources.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <UserRound className="w-4 h-4 text-slate-400" />
                  <span>{terms.resourcePickerLabel}</span>
                </div>
                <SmartSelect
                  compact
                  searchable={serviceFilteredResources.length > 5}
                  title={terms.resourcePickerLabel}
                  value={
                    selectedResource && serviceFilteredResources.some((r) => r.id === selectedResource.id)
                      ? selectedResourceId
                      : ''
                  }
                  onChange={onSelectResourceId}
                  options={[
                    { value: '', label: 'اولین گزینه آزاد (پیشنهادی)' },
                    ...serviceFilteredResources.map((res) => ({
                      value: res.id,
                      label: `${res.tableCode ? `[${res.tableCode}] ` : ''}${res.name}`,
                      hint:
                        [
                          res.specialty,
                          res.capacity > 1 ? `ظرفیت ${toPersianDigits(res.capacity)}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || undefined,
                    })),
                  ]}
                />
                {selectedResource &&
                  serviceFilteredResources.some((r) => r.id === selectedResource.id) &&
                  (selectedResource.specialty ||
                    selectedResource.description ||
                    (selectedResource.amenities && selectedResource.amenities.length > 0)) && (
                    <div className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 space-y-0.5 pt-0.5">
                      {selectedResource.specialty && (
                        <div className="font-semibold text-teal-800 dark:text-teal-300">
                          تخصص / کاربری: {selectedResource.specialty}
                        </div>
                      )}
                      {selectedResource.description && <div>{selectedResource.description}</div>}
                      {selectedResource.amenities && selectedResource.amenities.length > 0 && (
                        <div className="text-slate-500 dark:text-slate-400">
                          امکانات: {selectedResource.amenities.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            ) : null}

            {/* Slots grid + smart waitlist trigger */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>زمان‌های آزاد</span>
                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                  {toPersianDigits(availableSlots.filter((s) => s.available).length)} بازه خالی
                </span>
              </div>

              {usageCanAcceptBooking && !selectedSlot && firstAvailableSlot && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectWaitlistSlot(null);
                    onSelectSlot({
                      startTime: firstAvailableSlot.startTime,
                      endTime: firstAvailableSlot.endTime,
                    });
                  }}
                  style={{
                    borderColor: hexToRgba(resolvedAccentHex, 0.35),
                    backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                    color: resolvedAccentHex,
                  }}
                  className="w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>انتخاب سریع نزدیک‌ترین زمان</span>
                  </span>
                  <span className="font-mono-num">
                    {toPersianDigits(firstAvailableSlot.startTime)}
                  </span>
                </button>
              )}

              <LiveHorizonScrubber
                slots={availableSlots}
                activePeriod={horizonPeriod}
                onSelectPeriod={onSelectHorizonPeriod}
                accentHex={resolvedAccentHex}
                layoutIdPrefix="kk-horizon-desktop"
              />

              {availableSlots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  {isSelectedDateHoliday ? 'این تاریخ به‌عنوان روز تعطیل اختصاصی کسب‌وکار ثبت شده است.' : 'این روز تعطیل است یا بازه‌ای برای مدت این خدمت باقی نمانده.'}
                </div>
              ) : (
                <>
                  {waitlistEnabled && availableSlots.some((s) => !s.available) && (
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300 leading-5">
                      <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>ساعت‌های پر قابل کلیک هستند؛ برای لیست انتظار انتخاب کنید.</span>
                    </p>
                  )}
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[152px] overflow-y-auto kk-scrollbar-none">
                    {availableSlots
                      .filter((s) => horizonPeriod === 'all' || classifySlotPeriod(s.startTime) === horizonPeriod)
                      .map((slot) => {
                        const isSelected = selectedSlot?.startTime === slot.startTime;
                        const isWaitlistPicked = waitlistSlotTime === slot.startTime;
                        const remainingCap = slot.remainingCapacity ?? 0;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available && !waitlistEnabled}
                            onClick={() => {
                              if (!slot.available) {
                                if (!waitlistEnabled) return;
                                onSelectSlot(null);
                                onSelectWaitlistSlot(slot.startTime);
                                return;
                              }
                              onSelectWaitlistSlot(null);
                              onSelectSlot({ startTime: slot.startTime, endTime: slot.endTime });
                            }}
                            title={!slot.available ? (waitlistEnabled ? 'ساعت پر است؛ برای ثبت در لیست انتظار کلیک کنید' : slot.reason || 'این ساعت پر است') : remainingCap > 1 ? `${toPersianDigits(remainingCap)} ظرفیت آزاد` : slot.reason}
                            className={`rounded-lg border py-2 px-1 text-xs font-mono-num font-medium transition-colors ${
                              !slot.available
                                ? !waitlistEnabled
                                  ? 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through cursor-not-allowed opacity-65'
                                  : isWaitlistPicked
                                    ? 'border-amber-500 ring-2 ring-amber-400/40 bg-amber-100 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 cursor-pointer'
                                    : 'border-dashed border-amber-400/80 dark:border-amber-600/70 bg-amber-50/70 dark:bg-amber-950/25 text-amber-900 dark:text-amber-300 hover:border-amber-500 cursor-pointer'
                                : isSelected
                                  ? 'cursor-pointer'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[var(--kk-tenant-accent)] cursor-pointer'
                            }`}
                            style={slot.available && isSelected ? accentBtnStyle : undefined}
                          >
                            <div>{toPersianDigits(slot.startTime)}</div>
                            {!slot.available && waitlistEnabled && (
                              <div className="text-[9.5px] font-sans font-bold mt-0.5 leading-none">{isWaitlistPicked ? 'انتخاب شد' : 'انتظار'}</div>
                            )}
                            {slot.available && remainingCap > 1 && (
                              <div className="text-[10px] font-sans opacity-80 mt-0.5 tabular-nums">{toPersianDigits(remainingCap)} ظرفیت</div>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </>
              )}

              {waitlistEnabled && waitlistSlotTime && selectedService && (
                <div ref={waitlistBannerRef} className="scroll-mt-24">
                  <WaitlistSlotPromptCard slotTime={waitlistSlotTime} onJoinWaitlist={handleJoinWaitlistSlot} compact />
                </div>
              )}
              {(waitlistSlotTime || (selectedService && availableSlots.every((s) => !s.available))) && onPickAlternativeSlot && (
                <SmartSlotAlternativesBox
                  tenant={tenant}
                  service={selectedService}
                  selectedDate={selectedDate}
                  targetStartTime={waitlistSlotTime}
                  appointments={db.appointments}
                  resources={db.resources ?? []}
                  selectedResourceId={selectedResourceId}
                  durationMinutes={effectiveBookingDuration}
                  onPickAlternative={onPickAlternativeSlot}
                />
              )}
            </div>

            {selectedService && hasFeature(db, tenant, 'group_adjacent_booking') && (
              <Suspense fallback={null}>
                <GroupBookingPlannerCard db={db} tenantId={tenant.id} date={selectedDate} startTime={selectedSlot?.startTime} durationMinutes={effectiveBookingDuration} unitPrice={effectiveBookingPrice} showPrices={showPrices} note={note} onNoteChange={onNoteChange} />
              </Suspense>
            )}

            {selectedService && (selectedService.intakeFields?.length ?? 0) > 0 && intakeState && (
              <BookingIntakeFormCard fields={selectedService.intakeFields!} answers={intakeState.answers} onChange={intakeState.onChange} missingIds={intakeState.missingIds} />
            )}

            {/* Optional note */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                یادداشت برای کسب‌وکار (اختیاری)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
              />
            </div>

            {/* Promo / Gift card redemption */}
            {showPrices && baseBookingPrice > 0 && hasOffersCatalog && (
              <div className="space-y-1.5">
                {!promoExpanded && !appliedPromo && !promoInput ? (
                  <button
                    type="button"
                    onClick={() => onSetPromoExpanded(true)}
                    className="text-xs font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    کد تخفیف یا گیفت‌کارت دارید؟
                  </button>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                        کد تخفیف یا گیفت‌کارت (اختیاری)
                      </label>
                      {!appliedPromo && (
                        <button
                          type="button"
                          onClick={() => onSetPromoExpanded(false)}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                        >
                          بستن
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <input
                          ref={promoDesktopInputRef}
                          type="text"
                          value={promoInput}
                          onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
                          dir="ltr"
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num uppercase text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                        />
                        <GravityDropError
                          triggerSeq={promoErrorSeq}
                          variant="input"
                          items={droppedPromoChars}
                          align="start"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={onApplyPromo}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--kk-tenant-accent)] cursor-pointer shrink-0"
                      >
                        اعمال
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400">{promoError}</p>
                    )}
                    {appliedPromo && (
                      <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        <span>
                          {appliedPromo.code} اعمال شد ({formatPersianPrice(appliedPromoDeduction)} کسر)
                        </span>
                        <button
                          type="button"
                          onClick={onClearPromo}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Action CTA pinned to viewport bottom */}
          <div className="shrink-0 space-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
            {activeWalkInCount > 0 && (
              <button
                type="button"
                onClick={() => setLiveQueueOpen(true)}
                className="w-full min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 px-3 text-[11.5px] font-bold text-teal-800 dark:text-blue-300 inline-flex items-center justify-center gap-1.5 hover:border-teal-600 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span>
                  مشاهده تابلو صف زنده حضوری ({toPersianDigits(activeWalkInCount)})
                </span>
              </button>
            )}
            <Suspense fallback={null}>
              <BookingWalletCheckoutCard
                db={db}
                tenantId={tenant.id}
                currentUser={currentUser}
                payableAmount={onlineChargeAmount > 0 ? onlineChargeAmount : effectiveBookingPrice}
              />
            </Suspense>
            {paymentMethodNode}
            {waitlistEnabled && waitlistSlotTime && !selectedSlot && selectedService ? (
              <button type="button" onClick={() => handleJoinWaitlistSlot(waitlistSlotTime)} className="w-full rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 text-white py-3 px-3 text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm">
                <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>عضویت در لیست انتظار ساعت {toPersianDigits(waitlistSlotTime)}</span>
              </button>
            ) : (
              <StatefulButton
                type="button"
                status={bookingCtaStatus}
                successLabel="رزرو ثبت شد"
                playSound={false}
                disabled={!tenant.isActive || !usageCanAcceptBooking || !selectedService || !selectedSlot}
                onClick={onContinueBooking}
                icon={<CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />}
                className="kk-btn-sweep relative w-full rounded-xl border py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-92"
                style={accentBtnStyle}
              >
                <span>
                  {!currentUser ? terms.loginSubmitLabel : bookingCtaLabel ?? (onlinePaymentEnabled && effectiveBookingPrice > 0 ? (depositBreakdown.hasDeposit ? `پرداخت بیعانه (${formatPersianPrice(onlineChargeAmount)})` : `ادامه و پرداخت (${formatPersianPrice(effectiveBookingPrice)})`) : terms.submitLabel)}
                </span>
              </StatefulButton>
            )}

            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
              {!currentUser
                ? terms.loginHint
                : onlinePaymentEnabled
                  ? isLiveBackend
                    ? 'پرداخت آنلاین قبل از ثبت نهایی انجام می‌شود.'
                    : 'در نسخه پیش‌نمایش، نتیجه درگاه پرداخت به‌صورت شبیه‌سازی‌شده ثبت می‌شود.'
                  : 'پرداخت به‌صورت حضوری در محل کسب‌وکار انجام می‌شود.'}
            </p>
          </div>
        </>
      )}
      {liveQueueOpen && (
        <Suspense fallback={null}>
          <PublicLiveQueueModal
            isOpen={liveQueueOpen}
            tenant={tenant}
            queueEntries={db.walkInQueue ?? []}
            onClose={() => setLiveQueueOpen(false)}
          />
        </Suspense>
      )}
    </>
  );

  if (isMobileViewport) {
    return mobileBookingSlot
      ? createPortal(
          <div className="relative space-y-2">{bookingPanelInner}</div>,
          mobileBookingSlot,
        )
      : null;
  }

  return (
    <aside
      id="kk-booking-panel"
      ref={desktopBookingAnchorRef}
      className={`lg:col-span-5 lg:sticky lg:top-[76px] scroll-mt-24 rounded-2xl ${bookingFocusPulse ? 'kk-focus-pulse' : ''}`}
    >
      <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:max-h-[calc(100vh-5.25rem)] lg:flex lg:flex-col p-3.5 sm:p-4">
        <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={0} />
        {bookingPanelInner}
      </div>
    </aside>
  );
});
