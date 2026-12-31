import { CSSProperties, lazy, memo, RefObject, Suspense, useEffect, useRef } from 'react';
import {
  BellRing,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  List,
} from 'lucide-react';
import { CategoryActionIcon } from '@/src/components/home/CategoryAmbientDecor';
import { GravityDropError } from '@/src/components/ui/GravityDropError';
import { LiveHorizonScrubber, classifySlotPeriod, type HorizonPeriod } from '@/src/components/booking/LiveHorizonScrubber';
import { MobileBookingLab, type BookingStepKey } from '@/src/components/booking/MobileBookingLab';
import { PersianCalendarPicker, type CalendarDayAvailability } from '@/src/components/booking/PersianCalendarPicker';
import { StatefulButton, type StatefulButtonPhase } from '@/src/components/ui/StatefulButton';
import { BookingIntakeFormCard } from '@/src/components/booking/BookingIntakeFormCard';
import { SmartSlotAlternativesBox } from '@/src/components/booking/SmartSlotAlternativesBox';
import { WaitlistSlotPromptCard } from '@/src/components/booking/WaitlistSlotPromptCard';
import { getPlanUsage } from '@/src/lib/access';
import { formatJalaliDate, formatPersianPrice, generateAvailableSlots, getUpcomingDates, toPersianDigits } from '@/src/lib/booking';
import { computeDepositBreakdown } from '@/src/lib/bookingPolicy';
import { BookingFlowOrderToggle } from '@/src/components/booking/BookingFlowOrderToggle';
import { formatServicePriceSummary, resolveEffectiveServiceTerms } from '@/src/lib/bookingPricing';
import { hexToRgba } from '@/src/lib/categoryDecor';
import { getCategoryTerms } from '@/src/lib/terminology';
import type { Appointment, BookingFlowOrder, BookingResource, KeyKhalieDatabase, SeatingZone, ServiceItem, Tenant, ThemePresetId, User } from '@/src/types/contracts';

const CafeFloorPlanPicker = lazy(() =>
  import('@/src/components/booking/CafeFloorPlanPicker').then((m) => ({
    default: m.CafeFloorPlanPicker,
  })),
);
const Vertical2DSelector = lazy(() =>
  import('@/src/components/booking/Vertical2DSelector').then((m) => ({
    default: m.Vertical2DSelector,
  })),
);

interface TenantBookingWizardSectionProps {
  db: KeyKhalieDatabase;
  tenant: Tenant;
  currentUser: User | null;
  presetId: ThemePresetId;
  terms: ReturnType<typeof getCategoryTerms>;
  usage: ReturnType<typeof getPlanUsage>;
  resolvedAccentHex: string;
  resolvedAccentTextHex: string;
  accentBtnStyle: CSSProperties;
  softThemeBtnStyle: CSSProperties;
  showPrices: boolean;
  onlinePaymentEnabled: boolean;
  waitlistEnabled: boolean;
  services: ServiceItem[];
  selectedService: ServiceItem | null;
  setSelectedServiceId: (id: string) => void;
  selectedResource: BookingResource | null | undefined;
  selectedResourceId: string;
  setSelectedResourceId: (id: string) => void;
  serviceFilteredResources: BookingResource[];
  activeCafeTables: BookingResource[];
  indoorCafeTables: BookingResource[];
  outdoorCafeTables: BookingResource[];
  activeGameStations: BookingResource[];
  showCafeZones: boolean;
  showCafeFloorPlanInServices: boolean;
  showGameNetStations: boolean;
  canSwitchZonesMobile: boolean;
  controlledZoneMobile: 'all' | SeatingZone;
  setSelectedSeatingZone: (z: 'all' | SeatingZone) => void;
  hasMobileServices: boolean;
  hasMobileSpaceMap: boolean;
  spaceSelectionLabel: string;
  activeStepHint: string;
  mobileStepKey: BookingStepKey;
  setMobileStepKey: (key: BookingStepKey) => void;
  selectedDate: string;
  setSelectedDate: (iso: string) => void;
  selectedDateOverride?: { note?: string };
  isSelectedDateHoliday: boolean;
  upcomingDates: ReturnType<typeof getUpcomingDates>;
  calendarDayAvailability?: Record<string, CalendarDayAvailability>;
  showCalendarView: boolean;
  setShowCalendarView: (show: boolean) => void;
  availableSlots: ReturnType<typeof generateAvailableSlots>;
  firstAvailableSlot: { startTime: string; endTime: string } | null;
  selectedSlot: { startTime: string; endTime: string } | null;
  setSelectedSlot: (slot: { startTime: string; endTime: string } | null) => void;
  horizonPeriod: HorizonPeriod;
  setHorizonPeriod: (p: HorizonPeriod) => void;
  waitlistSlotTime: string | null;
  setWaitlistSlotTime: (t: string | null) => void;
  effectiveBookingDuration: number;
  effectiveBookingPrice: number;
  onlineChargeAmount: number;
  depositBreakdown: ReturnType<typeof computeDepositBreakdown>;
  bookingCtaStatus: StatefulButtonPhase;
  paymentStep: boolean;
  setPaymentStep: (v: boolean) => void;
  setPaymentError: (msg: string) => void;
  setHoldExpiresAt: (v: number | null) => void;
  setConfirmedAppointment: (appt: Appointment | null) => void;
  mobileExtrasExpanded: boolean;
  setMobileExtrasExpanded: (updater: (v: boolean) => boolean) => void;
  note: string;
  setNote: (val: string) => void;
  promoInput: string;
  setPromoInput: (val: string) => void;
  promoError: string;
  setPromoError: (msg: string) => void;
  promoErrorSeq: number;
  droppedPromoChars: string[];
  promoMobileInputRef: RefObject<HTMLInputElement | null>;
  appliedPromo: { code: string } | null;
  appliedPromoDeduction: number;
  setAppliedPromo: (p: null) => void;
  handleApplyPromo: () => void;
  handleContinueBooking: () => void;
  onRequireAuth: (message: string) => void;
  onJoinWaitlist: (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    desiredTime: string;
  }) => boolean;
  setMobileBookingSlot: (el: HTMLDivElement | null) => void;
  intakeState?: { answers: Record<string, string>; onChange: (next: Record<string, string>) => void; missingIds: string[] };
  onPickAlternativeSlot?: (alt: { date: string; startTime: string; endTime: string; resourceId?: string }) => void;
  paymentMethodNode?: import('react').ReactNode;
  bookingCtaLabel?: string;
  allBookingResources?: BookingResource[];
  bookingFlowOrder?: BookingFlowOrder;
  onChangeBookingFlowOrder?: (next: BookingFlowOrder) => void;
}

export const TenantBookingWizardSection = memo(function TenantBookingWizardSection(
  props: TenantBookingWizardSectionProps,
) {
  const {
    db, tenant, currentUser, presetId, terms, usage,
    resolvedAccentHex, resolvedAccentTextHex, accentBtnStyle, softThemeBtnStyle,
    showPrices, onlinePaymentEnabled, waitlistEnabled,
    services, selectedService, setSelectedServiceId,
    selectedResource, selectedResourceId, setSelectedResourceId, serviceFilteredResources,
    activeCafeTables, indoorCafeTables, outdoorCafeTables, activeGameStations,
    showCafeZones, showCafeFloorPlanInServices, showGameNetStations,
    canSwitchZonesMobile, controlledZoneMobile, setSelectedSeatingZone,
    hasMobileServices, hasMobileSpaceMap, spaceSelectionLabel, activeStepHint,
    mobileStepKey, setMobileStepKey,
    selectedDate, setSelectedDate, selectedDateOverride, isSelectedDateHoliday,
    upcomingDates, calendarDayAvailability, showCalendarView, setShowCalendarView,
    availableSlots, firstAvailableSlot, selectedSlot, setSelectedSlot,
    horizonPeriod, setHorizonPeriod, waitlistSlotTime, setWaitlistSlotTime,
    effectiveBookingDuration, effectiveBookingPrice, onlineChargeAmount, depositBreakdown,
    bookingCtaStatus, paymentStep, setPaymentStep, setPaymentError, setHoldExpiresAt, setConfirmedAppointment,
    mobileExtrasExpanded, setMobileExtrasExpanded,
    note, setNote, promoInput, setPromoInput, promoError, setPromoError, promoErrorSeq, droppedPromoChars,
    promoMobileInputRef, appliedPromo, appliedPromoDeduction, setAppliedPromo,
    handleApplyPromo, handleContinueBooking, onRequireAuth, onJoinWaitlist, setMobileBookingSlot,
    intakeState, onPickAlternativeSlot, paymentMethodNode, bookingCtaLabel,
    allBookingResources, bookingFlowOrder = 'service_first', onChangeBookingFlowOrder,
  } = props;
  const fullResources = allBookingResources ?? serviceFilteredResources;
  const canToggleFlow = Boolean(
    hasMobileServices && hasMobileSpaceMap && !showCafeZones && !showCafeFloorPlanInServices && !showGameNetStations && onChangeBookingFlowOrder && fullResources.length > 0,
  );
  const isResourceFirst = canToggleFlow && bookingFlowOrder === 'resource_first';
  const displayedServices = isResourceFirst && selectedResource?.serviceIds?.length
    ? services.filter((s) => selectedResource.serviceIds!.includes(s.id))
    : services;

  const waitlistBannerRef = useRef<HTMLDivElement | null>(null);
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
      setWaitlistSlotTime(null);
    }
  };

  return (
    <div className="space-y-3">
      {canToggleFlow && onChangeBookingFlowOrder && (
        <div className="kk-surface rounded-2xl px-3.5 pt-3 pb-0.5">
          <BookingFlowOrderToggle
            value={bookingFlowOrder}
            onChange={(next) => {
              onChangeBookingFlowOrder(next);
              setMobileStepKey(next === 'resource_first' ? 'space' : 'service');
            }}
            serviceLabel={terms.serviceLabel}
            resourceLabel="متخصص"
          />
        </div>
      )}
    <MobileBookingLab
      activeStepKey={mobileStepKey}
      onStepKeyChange={setMobileStepKey}
      accentHex={resolvedAccentHex}
      accentBtnStyle={accentBtnStyle}
      softThemeBtnStyle={softThemeBtnStyle}
      hasServicesStep={hasMobileServices}
      hasSpaceMapStep={hasMobileSpaceMap}
      spaceFirst={isResourceFirst}
      serviceStepLabel={`انتخاب ${terms.serviceLabel}`}
      spaceStepLabel={spaceSelectionLabel}
      serviceDone={Boolean(selectedService)}
      spaceDone={Boolean(selectedResource)}
      dateDone={Boolean(selectedDate)}
      timeDone={Boolean(selectedSlot)}
      selectionHint={activeStepHint}
      paymentActive={paymentStep}
      confirmed={false}
      onBackFromPayment={() => {
        setPaymentStep(false);
        setPaymentError('');
        setHoldExpiresAt(null);
      }}
      renderServices={() => {
        const isGrid = displayedServices.length >= 4;
        return (
          <div
            className={
              isGrid
                ? 'grid grid-cols-2 gap-1.5 items-stretch'
                : 'flex-1 flex flex-col gap-2 min-h-full'
            }
          >
            <div className={isGrid ? 'contents' : 'flex flex-col gap-2'}>
              {displayedServices.map((service) => {
                const isPicked = selectedService?.id === service.id;
                const priceLabel = showPrices
                  ? isResourceFirst && selectedResource
                    ? formatPersianPrice(resolveEffectiveServiceTerms(tenant, service, selectedResource).price)
                    : formatServicePriceSummary(service, fullResources)
                  : 'استعلام';
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => {
                      setSelectedServiceId(service.id);
                      setSelectedSlot(null);
                      setWaitlistSlotTime(null);
                      setConfirmedAppointment(null);
                      setPaymentStep(false);
                    }}
                    style={
                      isPicked
                        ? {
                            borderColor: resolvedAccentHex,
                            backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                          }
                        : undefined
                    }
                    className={`kk-press w-full rounded-xl border text-right transition-colors cursor-pointer ${
                      isGrid ? 'p-2' : 'px-3 py-2.5'
                    } ${
                      isPicked
                        ? 'shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isGrid ? (
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span
                            className="w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0"
                            style={isPicked ? accentBtnStyle : softThemeBtnStyle}
                          >
                            {isPicked ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <CategoryActionIcon presetId={presetId} className="w-3 h-3" />
                            )}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {toPersianDigits(service.durationMinutes)} د
                          </span>
                        </div>
                        <div className="text-[11.5px] font-extrabold text-slate-900 dark:text-slate-50 leading-4 break-words min-h-[2rem]">
                          {service.name}
                        </div>
                        <div
                          className="text-[11px] font-black tabular-nums break-words"
                          style={{ color: resolvedAccentHex }}
                        >
                          {priceLabel}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span
                            className="w-6 h-6 mt-0.5 rounded-full border inline-flex items-center justify-center shrink-0"
                            style={isPicked ? accentBtnStyle : softThemeBtnStyle}
                          >
                            {isPicked ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50 leading-snug break-words">
                              {service.name}
                            </div>
                            {service.description && (
                              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-4 break-words">
                                {service.description}
                              </p>
                            )}
                            <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                              {toPersianDigits(service.durationMinutes)} دقیقه
                            </div>
                          </div>
                        </div>
                        <div
                          className="text-xs font-black tabular-nums whitespace-nowrap shrink-0 pt-0.5"
                          style={{ color: resolvedAccentHex }}
                        >
                          {priceLabel}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {!isGrid && selectedService && (
              <div className="mt-auto pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-200 break-words leading-snug">
                  انتخاب‌شده: {selectedService.name}
                </span>
                <span
                  className="font-bold shrink-0 whitespace-nowrap"
                  style={{ color: resolvedAccentHex }}
                >
                  آماده مرحله بعد
                </span>
              </div>
            )}
          </div>
        );
      }}
      renderSpaceMap={() => {
        if (showCafeZones || showCafeFloorPlanInServices) {
          return (
            <div className="space-y-2.5">
              {canSwitchZonesMobile && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeatingZone('all');
                      setSelectedSlot(null);
                    }}
                    style={controlledZoneMobile === 'all' ? accentBtnStyle : undefined}
                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                      controlledZoneMobile === 'all'
                        ? ''
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    همه ({toPersianDigits(activeCafeTables.length)})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeatingZone('indoor');
                      setSelectedSlot(null);
                    }}
                    style={controlledZoneMobile === 'indoor' ? accentBtnStyle : undefined}
                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                      controlledZoneMobile === 'indoor'
                        ? ''
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    بسته ({toPersianDigits(indoorCafeTables.length)})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeatingZone('outdoor');
                      setSelectedSlot(null);
                    }}
                    style={controlledZoneMobile === 'outdoor' ? accentBtnStyle : undefined}
                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                      controlledZoneMobile === 'outdoor'
                        ? ''
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    باز ({toPersianDigits(outdoorCafeTables.length)})
                  </button>
                </div>
              )}
              <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                <CafeFloorPlanPicker
                  tenant={tenant}
                  resources={activeCafeTables}
                  appointments={db.appointments}
                  selectedDate={selectedDate}
                  selectedSlot={selectedSlot}
                  durationMinutes={effectiveBookingDuration}
                  selectedResourceId={selectedResourceId}
                  onSelectResource={(id) => {
                    setSelectedResourceId(id);
                    setSelectedSlot(null);
                    setWaitlistSlotTime(null);
                    setConfirmedAppointment(null);
                    setPaymentStep(false);
                  }}
                  accentHex={resolvedAccentHex}
                  accentTextHex={resolvedAccentTextHex}
                  showPrices={showPrices}
                  zoneFilterControlled={controlledZoneMobile}
                  onZoneFilterChange={(z) => {
                    setSelectedSeatingZone(z);
                    setSelectedSlot(null);
                  }}
                  hideHeading
                  embedded
                />
              </Suspense>
            </div>
          );
        }
        if (showGameNetStations) {
          return (
            <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
              <Vertical2DSelector
                vertical="gamenet"
                presetId={presetId}
                tenant={tenant}
                resources={activeGameStations}
                appointments={db.appointments}
                users={db.users}
                selectedDate={selectedDate}
                selectedSlot={selectedSlot}
                durationMinutes={effectiveBookingDuration}
                selectedResourceId={selectedResourceId}
                onSelectResource={(id) => {
                  setSelectedResourceId(id);
                  setSelectedSlot(null);
                  setWaitlistSlotTime(null);
                  setConfirmedAppointment(null);
                  setPaymentStep(false);
                }}
                accentHex={resolvedAccentHex}
                accentTextHex={resolvedAccentTextHex}
                showPrices={showPrices}
                hideHeading
                embedded
              />
            </Suspense>
          );
        }
        return (
          <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
            <Vertical2DSelector
              vertical={terms.vertical}
              presetId={presetId}
              tenant={tenant}
              resources={isResourceFirst ? fullResources : serviceFilteredResources}
              appointments={db.appointments}
              users={db.users}
              selectedDate={selectedDate}
              selectedSlot={selectedSlot}
              durationMinutes={effectiveBookingDuration}
              selectedResourceId={selectedResourceId}
              onSelectResource={(id) => {
                setSelectedResourceId(id);
                setSelectedSlot(null);
                setWaitlistSlotTime(null);
                setConfirmedAppointment(null);
                setPaymentStep(false);
              }}
              accentHex={resolvedAccentHex}
              accentTextHex={resolvedAccentTextHex}
              showPrices={showPrices}
              hideHeading
              embedded
            />
          </Suspense>
        );
      }}
      renderDateStep={() => (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5 text-[11.5px] font-bold">
            <button
              type="button"
              onClick={() => setShowCalendarView(false)}
              style={!showCalendarView ? accentBtnStyle : undefined}
              className={`min-h-[30px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 cursor-pointer transition-colors ${
                !showCalendarView ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>روزهای نزدیک</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCalendarView(true)}
              style={showCalendarView ? accentBtnStyle : undefined}
              className={`min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 cursor-pointer transition-colors ${
                showCalendarView ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>تقویم ماهانه</span>
            </button>
          </div>

          {showCalendarView ? (
            <PersianCalendarPicker
              selectedDate={selectedDate}
              onSelectDate={(iso) => {
                setSelectedDate(iso);
                setSelectedSlot(null);
                setWaitlistSlotTime(null);
              }}
              workingDays={tenant.workingDays}
              holidayDates={tenant.holidayDates}
              dateOverrides={tenant.dateOverrides}
              dayAvailability={calendarDayAvailability}
              accentHex={resolvedAccentHex}
              accentTextHex={resolvedAccentTextHex}
              maxMonthOffset={Math.max(1, Math.ceil((tenant.bookingWindowDays ?? 35) / 30))}
            />
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {upcomingDates.slice(0, 12).map((d) => {
                const active = selectedDate === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d.iso);
                      setSelectedSlot(null);
                      setWaitlistSlotTime(null);
                    }}
                    style={active ? accentBtnStyle : undefined}
                    className={`flex flex-col items-center justify-center rounded-xl border py-1.5 px-1 transition-colors cursor-pointer ${
                      active
                        ? 'shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-[var(--kk-tenant-accent)]'
                    }`}
                  >
                    <span className="text-[10px] font-medium opacity-85">
                      {d.weekdayLabel}
                    </span>
                    <span className="text-[11px] font-black mt-0.5 tabular-nums whitespace-nowrap">
                      {d.shortDateLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedDateOverride?.note && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 rounded-lg px-2.5 py-1.5">
              یادداشت این روز: {selectedDateOverride.note}
            </p>
          )}
        </div>
      )}
      renderTimeStep={() => (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
            {selectedService && <span className="break-words">{selectedService.name}</span>}
            {selectedResource && (
              <>
                <span className="opacity-40">·</span>
                <span className="break-words">{selectedResource.name}</span>
              </>
            )}
            <span className="opacity-40">·</span>
            <span className="whitespace-nowrap">{formatJalaliDate(selectedDate)}</span>
          </div>

          {!usage.canAcceptBooking && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs leading-5 text-amber-800 dark:text-amber-200">
              {terms.monthlyQuotaLabel}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>ساعت‌های آزاد</span>
              <span
                className="text-[11px] font-bold tabular-nums"
                style={{ color: resolvedAccentHex }}
              >
                {toPersianDigits(availableSlots.filter((s) => s.available).length)} بازه خالی
              </span>
            </div>

            {usage.canAcceptBooking && !selectedSlot && firstAvailableSlot && (
              <button
                type="button"
                onClick={() => {
                  setWaitlistSlotTime(null);
                  setSelectedSlot({
                    startTime: firstAvailableSlot.startTime,
                    endTime: firstAvailableSlot.endTime,
                  });
                }}
                style={{
                  borderColor: hexToRgba(resolvedAccentHex, 0.35),
                  backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                  color: resolvedAccentHex,
                }}
                className="w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer transition-opacity hover:opacity-90"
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
              onSelectPeriod={setHorizonPeriod}
              accentHex={resolvedAccentHex}
              layoutIdPrefix="kk-horizon-mobile"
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
                    <span>ساعت‌های پر قابل لمس هستند؛ برای عضویت در لیست انتظار رویشان بزنید.</span>
                  </p>
                )}
                <div className="grid grid-cols-4 gap-1.5">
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
                              setSelectedSlot(null);
                              setWaitlistSlotTime(slot.startTime);
                              return;
                            }
                            setWaitlistSlotTime(null);
                            setSelectedSlot({ startTime: slot.startTime, endTime: slot.endTime });
                          }}
                          style={slot.available && isSelected ? accentBtnStyle : undefined}
                          className={`rounded-lg border py-2 px-1 text-[11.5px] font-mono-num font-bold transition-colors ${
                            !slot.available
                              ? !waitlistEnabled
                                ? 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through cursor-not-allowed opacity-60'
                                : isWaitlistPicked
                                  ? 'border-amber-500 ring-2 ring-amber-400/40 bg-amber-100 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 cursor-pointer'
                                  : 'border-dashed border-amber-400/80 dark:border-amber-600/70 bg-amber-50/70 dark:bg-amber-950/25 text-amber-900 dark:text-amber-300 cursor-pointer'
                              : isSelected
                                ? 'shadow-xs cursor-pointer'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 hover:border-[var(--kk-tenant-accent)] cursor-pointer'
                          }`}
                        >
                          <div>{toPersianDigits(slot.startTime)}</div>
                          {!slot.available && waitlistEnabled && (
                            <div className="text-[9.5px] font-sans font-bold mt-0.5 leading-none">{isWaitlistPicked ? 'انتخاب شد' : 'انتظار'}</div>
                          )}
                          {slot.available && remainingCap > 1 && (
                            <div className="text-[9.5px] font-sans opacity-80 mt-0.5 tabular-nums">{toPersianDigits(remainingCap)} ظرف</div>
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
                service={selectedService ?? null}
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

          {selectedService && (selectedService.intakeFields?.length ?? 0) > 0 && intakeState && (
            <BookingIntakeFormCard fields={selectedService.intakeFields!} answers={intakeState.answers} onChange={intakeState.onChange} missingIds={intakeState.missingIds} />
          )}

          <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMobileExtrasExpanded((v) => !v)}
              className="w-full py-1.5 flex items-center justify-between text-[11.5px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <span>
                {appliedPromo
                  ? `کد تخفیف فعال: ${appliedPromo.code}`
                  : 'یادداشت یا کد تخفیف (اختیاری)'}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${mobileExtrasExpanded ? 'rotate-180' : ''}`}
              />
            </button>

            {mobileExtrasExpanded && (
              <div className="kk-tab-panel-enter space-y-2.5 pt-1.5">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                />
                {showPrices && effectiveBookingPrice > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <input
                          ref={promoMobileInputRef}
                          type="text"
                          dir="ltr"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value);
                            setPromoError('');
                          }}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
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
                        onClick={handleApplyPromo}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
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
                          onClick={() => {
                            setAppliedPromo(null);
                            setPromoInput('');
                          }}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      renderFinalFooterAction={() => (
        <div className="space-y-2 w-full">
          {paymentMethodNode}
          {waitlistEnabled && waitlistSlotTime && !selectedSlot && selectedService ? (
            <button type="button" onClick={() => { if (!currentUser) { onRequireAuth('برای ثبت‌نام در لیست انتظار وارد حساب کاربری شوید.'); return; } if (onJoinWaitlist({ tenantId: tenant.id, service: selectedService, date: selectedDate, desiredTime: waitlistSlotTime })) setWaitlistSlotTime(null); }} className="w-full min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words leading-snug">عضویت در لیست انتظار ساعت {toPersianDigits(waitlistSlotTime)}</span>
            </button>
          ) : (
            <StatefulButton type="button" status={bookingCtaStatus} successLabel="ثبت شد" playSound={false} disabled={!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot} onClick={handleContinueBooking} style={accentBtnStyle} icon={<CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />} className="kk-btn-sweep relative w-full min-h-[40px] rounded-xl border px-3 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">
              <span className="break-words leading-snug">
                {!currentUser ? terms.loginSubmitLabel : bookingCtaLabel ?? (onlinePaymentEnabled && effectiveBookingPrice > 0 ? (depositBreakdown.hasDeposit ? `پرداخت بیعانه (${formatPersianPrice(onlineChargeAmount)})` : `ادامه و پرداخت (${formatPersianPrice(effectiveBookingPrice)})`) : terms.submitLabel)}
              </span>
            </StatefulButton>
          )}
        </div>
      )}
      renderPaymentOrConfirmed={() => (
        <div ref={setMobileBookingSlot} id="kk-booking-panel" className="scroll-mt-20" />
      )}
    />
    </div>
  );
});
