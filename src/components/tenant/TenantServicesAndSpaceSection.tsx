import { CSSProperties, lazy, memo, Suspense } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Home,
  Info,
  Layers,
  LayoutGrid,
  Trees,
} from 'lucide-react';
import {
  Appointment,
  BookingFlowOrder,
  BookingResource,
  SeatingZone,
  ServiceItem,
  Tenant,
  ThemePresetId,
  User,
} from '@/src/types/contracts';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import {
  formatServicePriceSummary,
  resolveEffectiveServiceTerms,
} from '@/src/lib/bookingPricing';
import { BookingFlowOrderToggle } from '@/src/components/booking/BookingFlowOrderToggle';
import type { CategoryTerms } from '@/src/lib/terminology';
import { hexToRgba } from '@/src/lib/categoryDecor';
import {
  CategoryActionIcon,
  CategoryBoxCornerDecor,
} from '@/src/components/home/CategoryAmbientDecor';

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

export interface TenantServicesAndSpaceSectionProps {
  tenant: Tenant;
  presetId: ThemePresetId;
  terms: CategoryTerms;
  services: ServiceItem[];
  selectedService: ServiceItem | undefined;
  appointments: Appointment[];
  users: User[];
  selectedDate: string;
  selectedSlot: { startTime: string; endTime: string } | null;
  effectiveBookingDuration: number;
  selectedResourceId: string;
  selectedSeatingZone: 'all' | SeatingZone;
  showCafeZones: boolean;
  showCafeFloorPlanInServices: boolean;
  showGameNetStations: boolean;
  specialistPickerEnabled: boolean;
  showPrices: boolean;
  showAllServicesMobile: boolean;
  spaceSelectionLabel: string;
  activeCafeTables: BookingResource[];
  indoorCafeTables: BookingResource[];
  outdoorCafeTables: BookingResource[];
  activeGameStations: BookingResource[];
  serviceFilteredResources: BookingResource[];
  resolvedAccentHex: string;
  resolvedAccentTextHex: string;
  accentBtnStyle: CSSProperties;
  softThemeBtnStyle: CSSProperties;
  onSelectService: (serviceId: string) => void;
  onSelectResource: (resourceId: string) => void;
  onSelectSeatingZone: (zone: 'all' | SeatingZone) => void;
  onToggleShowAllServicesMobile: () => void;
  allBookingResources?: BookingResource[];
  bookingFlowOrder?: BookingFlowOrder;
  onChangeBookingFlowOrder?: (next: BookingFlowOrder) => void;
}

export const TenantServicesAndSpaceSection = memo(function TenantServicesAndSpaceSection({
  tenant,
  presetId,
  terms,
  services,
  selectedService,
  appointments,
  users,
  selectedDate,
  selectedSlot,
  effectiveBookingDuration,
  selectedResourceId,
  selectedSeatingZone,
  showCafeZones,
  showCafeFloorPlanInServices,
  showGameNetStations,
  specialistPickerEnabled,
  showPrices,
  showAllServicesMobile,
  spaceSelectionLabel,
  activeCafeTables,
  indoorCafeTables,
  outdoorCafeTables,
  activeGameStations,
  serviceFilteredResources,
  resolvedAccentHex,
  resolvedAccentTextHex,
  accentBtnStyle,
  softThemeBtnStyle,
  onSelectService,
  onSelectResource,
  onSelectSeatingZone,
  onToggleShowAllServicesMobile,
  allBookingResources,
  bookingFlowOrder = 'service_first',
  onChangeBookingFlowOrder,
}: TenantServicesAndSpaceSectionProps) {
  if (showCafeZones || showCafeFloorPlanInServices) {
    const canSwitchZones =
      indoorCafeTables.length > 0 && outdoorCafeTables.length > 0;
    const controlledZone: 'all' | SeatingZone =
      !canSwitchZones
        ? outdoorCafeTables.length > 0
          ? 'outdoor'
          : 'indoor'
        : selectedSeatingZone;
    return (
      <div key="services" id="kk-cafe-spaces-section" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={softThemeBtnStyle}
            >
              <LayoutGrid className="w-4 h-4" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
              انتخاب فضا و میز
            </h2>
          </div>

          {canSwitchZones && (
            <div
              role="tablist"
              aria-label="انتخاب فضای کافه یا رستوران"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={controlledZone === 'all'}
                onClick={() => onSelectSeatingZone('all')}
                style={controlledZone === 'all' ? accentBtnStyle : undefined}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  controlledZone === 'all'
                    ? 'shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>همه فضاها ({toPersianDigits(activeCafeTables.length)})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={controlledZone === 'indoor'}
                onClick={() => onSelectSeatingZone('indoor')}
                style={controlledZone === 'indoor' ? accentBtnStyle : undefined}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  controlledZone === 'indoor'
                    ? 'shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                <span>فضای بسته ({toPersianDigits(indoorCafeTables.length)})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={controlledZone === 'outdoor'}
                onClick={() => onSelectSeatingZone('outdoor')}
                style={controlledZone === 'outdoor' ? accentBtnStyle : undefined}
                className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  controlledZone === 'outdoor'
                    ? 'shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Trees className="w-3.5 h-3.5 shrink-0" />
                <span>فضای باز ({toPersianDigits(outdoorCafeTables.length)})</span>
              </button>
            </div>
          )}
        </div>

        {!showPrices && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span>نمایش قیمت میزها در پلن فعلی این کسب‌وکار غیرفعال است.</span>
          </div>
        )}

        <div className="kk-surface rounded-2xl overflow-hidden p-4 sm:p-5">
          <Suspense fallback={<div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
            <CafeFloorPlanPicker
              tenant={tenant}
              resources={activeCafeTables}
              appointments={appointments}
              selectedDate={selectedDate}
              selectedSlot={selectedSlot}
              durationMinutes={effectiveBookingDuration}
              selectedResourceId={selectedResourceId}
              onSelectResource={onSelectResource}
              accentHex={resolvedAccentHex}
              accentTextHex={resolvedAccentTextHex}
              showPrices={showPrices}
              zoneFilterControlled={controlledZone}
              onZoneFilterChange={onSelectSeatingZone}
              hideHeading
              embedded
            />
          </Suspense>
        </div>
      </div>
    );
  }

  if (showGameNetStations) {
    return (
      <div key="services" className="space-y-4">
        <Suspense fallback={<div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
          <Vertical2DSelector
            vertical="gamenet"
            presetId={presetId}
            tenant={tenant}
            resources={activeGameStations}
            appointments={appointments}
            users={users}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            durationMinutes={effectiveBookingDuration}
            selectedResourceId={selectedResourceId}
            onSelectResource={onSelectResource}
            accentHex={resolvedAccentHex}
            accentTextHex={resolvedAccentTextHex}
            showPrices={showPrices}
          />
        </Suspense>
      </div>
    );
  }

  const hasIntegrated2D =
    specialistPickerEnabled &&
    !terms.isCafeOrRestaurant &&
    !showGameNetStations &&
    serviceFilteredResources.length > 0;
  const mobileHasMore = services.length > 4;

  if (hasIntegrated2D) {
    return (
      <div key="services" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={softThemeBtnStyle}
            >
              <Layers className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                {terms.serviceLabel} و {spaceSelectionLabel}
              </h2>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                ابتدا خدمت دلخواه را انتخاب کنید و سپس مستقیم از نقشه پایین، متخصص یا جایگاه آزاد را لمس کنید.
              </p>
            </div>
          </div>
        </div>

        {!showPrices && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
            <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span>نمایش قیمت خدمات در پلن فعلی این کسب‌وکار غیرفعال است.</span>
          </div>
        )}

        <div className="kk-surface relative overflow-hidden rounded-2xl p-3.5 sm:p-5 space-y-4">
          <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={2} />

          {onChangeBookingFlowOrder && (allBookingResources?.length ?? serviceFilteredResources.length) > 0 && (
            <div className="relative z-10">
              <BookingFlowOrderToggle
                value={bookingFlowOrder}
                onChange={onChangeBookingFlowOrder}
                serviceLabel={terms.itemSingular}
                resourceLabel={presetId === 'clinic' ? 'پزشک' : presetId === 'mechanic' ? 'استادکار' : 'متخصص'}
              />
            </div>
          )}

          {bookingFlowOrder === 'resource_first' && (allBookingResources?.length ?? 0) > 0 ? (
            <>
              <div className="space-y-2.5 relative z-10">
                <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  ۱. انتخاب مستقیم {presetId === 'clinic' ? 'پزشک / اتاق' : 'متخصص / جایگاه'} روی نقشه دوبعدی
                </div>
                <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                  <Vertical2DSelector
                    vertical={terms.vertical}
                    presetId={presetId}
                    tenant={tenant}
                    resources={allBookingResources ?? serviceFilteredResources}
                    appointments={appointments}
                    users={users}
                    selectedDate={selectedDate}
                    selectedSlot={selectedSlot}
                    durationMinutes={effectiveBookingDuration}
                    selectedResourceId={selectedResourceId}
                    onSelectResource={onSelectResource}
                    accentHex={resolvedAccentHex}
                    accentTextHex={resolvedAccentTextHex}
                    showPrices={showPrices}
                    hideHeading
                    embedded
                  />
                </Suspense>
              </div>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 relative z-10">
                <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  ۲. انتخاب خدمت
                  {selectedResourceId ? ' (متناسب با متخصص انتخاب‌شده)' : ''}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {services
                    .filter((svc) => {
                      const picked = (allBookingResources ?? []).find((r) => r.id === selectedResourceId);
                      if (!picked || !picked.serviceIds || picked.serviceIds.length === 0) return true;
                      return picked.serviceIds.includes(svc.id);
                    })
                    .map((service) => {
                      const selected = selectedService?.id === service.id;
                      const pickedRes = (allBookingResources ?? []).find((r) => r.id === selectedResourceId);
                      const eff = pickedRes
                        ? resolveEffectiveServiceTerms(tenant, service, pickedRes)
                        : null;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => onSelectService(service.id)}
                          style={selected ? { borderColor: resolvedAccentHex, backgroundColor: hexToRgba(resolvedAccentHex, 0.09) } : undefined}
                          className={`text-right rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                            selected ? 'shadow-xs' : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/45 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs sm:text-[13px] font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                              {service.name}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>{toPersianDigits(eff ? eff.durationMinutes : service.durationMinutes)} دقیقه</span>
                              {showPrices && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-bold" style={selected ? { color: resolvedAccentHex } : undefined}>
                                    {eff
                                      ? formatPersianPrice(eff.price)
                                      : formatServicePriceSummary(service, allBookingResources ?? serviceFilteredResources)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <span
                            className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                            style={
                              selected
                                ? { backgroundColor: resolvedAccentHex, borderColor: resolvedAccentHex, color: resolvedAccentTextHex }
                                : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                            }
                          >
                            {selected && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </>
          ) : (
            /* Step 1: Compact Cafe-inspired service selector strip */
            <div className="space-y-2 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  ۱. انتخاب خدمت ({toPersianDigits(services.length)})
                </span>
                {selectedService && (
                  <span
                    className="text-[11px] font-bold leading-snug break-words"
                    style={{ color: resolvedAccentHex }}
                  >
                    {selectedService.name}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {services.map((service, idx) => {
                  const selected = selectedService?.id === service.id;
                  const hiddenOnMobile =
                    mobileHasMore && !showAllServicesMobile && idx >= 4 && !selected;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => onSelectService(service.id)}
                      style={
                        selected
                          ? {
                              borderColor: resolvedAccentHex,
                              backgroundColor: hexToRgba(resolvedAccentHex, 0.09),
                            }
                          : undefined
                      }
                      className={`text-right rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                      } ${
                        selected
                          ? 'shadow-xs'
                          : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/45 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs sm:text-[13px] font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                          {service.name}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{toPersianDigits(service.durationMinutes)} دقیقه</span>
                          {showPrices && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className="font-bold"
                                style={selected ? { color: resolvedAccentHex } : undefined}
                              >
                                {formatServicePriceSummary(service, allBookingResources ?? serviceFilteredResources)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <span
                        className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                        style={
                          selected
                            ? {
                                backgroundColor: resolvedAccentHex,
                                borderColor: resolvedAccentHex,
                                color: resolvedAccentTextHex,
                              }
                            : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                        }
                      >
                        {selected && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {mobileHasMore && (
                <button
                  type="button"
                  onClick={onToggleShowAllServicesMobile}
                  className="sm:hidden w-full pt-1.5 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  style={{ color: resolvedAccentHex }}
                >
                  <span>
                    {showAllServicesMobile
                      ? 'نمایش خلاصه خدمات'
                      : `مشاهده همه ${toPersianDigits(services.length)} خدمت`}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showAllServicesMobile ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
            </div>
          )}

          {/* Hairline divider + Step 2: Embedded 2D floorplan (hidden when resource_first already showed it) */}
          {bookingFlowOrder !== 'resource_first' && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 relative z-10">
              <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                ۲. انتخاب مستقیم روی نقشه دوبعدی
              </div>
              <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                <Vertical2DSelector
                  vertical={terms.vertical}
                  presetId={presetId}
                  tenant={tenant}
                  resources={serviceFilteredResources}
                  appointments={appointments}
                  users={users}
                  selectedDate={selectedDate}
                  selectedSlot={selectedSlot}
                  durationMinutes={effectiveBookingDuration}
                  selectedResourceId={selectedResourceId}
                  onSelectResource={onSelectResource}
                  accentHex={resolvedAccentHex}
                  accentTextHex={resolvedAccentTextHex}
                  showPrices={showPrices}
                  hideHeading
                  embedded
                />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div key="services" className="space-y-3">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
          style={softThemeBtnStyle}
        >
          <Layers className="w-4 h-4" />
        </span>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
          لیست {terms.serviceLabel}
        </h2>
      </div>

      {!showPrices && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>نمایش قیمت خدمات در پلن فعلی این کسب‌وکار غیرفعال است.</span>
        </div>
      )}

      {services.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          هنوز خدمتی برای این کسب‌وکار تعریف نشده است.
        </div>
      ) : (
        <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={2} />
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {services.map((service, idx) => {
              const selected = selectedService?.id === service.id;
              const hiddenOnMobile =
                mobileHasMore && !showAllServicesMobile && idx >= 4 && !selected;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onSelectService(service.id)}
                  style={
                    selected
                      ? { backgroundColor: hexToRgba(resolvedAccentHex, 0.08) }
                      : undefined
                  }
                  className={`text-right p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer border-b border-slate-200 dark:border-slate-800 last:border-b-0 sm:odd:border-l ${
                    hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                  } ${
                    selected ? '' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors"
                      style={
                        selected
                          ? accentBtnStyle
                          : {
                              color: resolvedAccentHex,
                              borderColor: hexToRgba(resolvedAccentHex, 0.24),
                              backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                            }
                      }
                    >
                      <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                    </span>
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13.5px] sm:text-sm font-bold text-slate-900 dark:text-slate-50 leading-snug">
                          {service.name}
                        </span>
                        {selected && (
                          <span
                            className="text-[10.5px] font-bold"
                            style={{ color: resolvedAccentHex }}
                          >
                            انتخاب شده
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] sm:text-xs leading-5 text-slate-600 dark:text-slate-400 break-words">
                        {service.description}
                      </p>
                      {service.durationNote && (
                        <p className="text-[11px] leading-5 font-medium text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/35 rounded-md px-2 py-0.5 inline-flex items-start gap-1">
                          <Info className="w-3 h-3 shrink-0 mt-1" />
                          <span>{service.durationNote}</span>
                        </p>
                      )}
                      {formatPolicyShortSummary(service) && (
                        <p className="text-[11px] leading-4 font-medium text-teal-800 dark:text-teal-300">
                          {formatPolicyShortSummary(service)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pr-[42px] pt-1 tabular-nums">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{toPersianDigits(service.durationMinutes)} دقیقه</span>
                    </span>
                    {showPrices ? (
                      <span
                        className="text-xs sm:text-[13px] font-extrabold whitespace-nowrap"
                        style={selected ? { color: resolvedAccentHex } : undefined}
                      >
                        {formatServicePriceSummary(service, allBookingResources ?? serviceFilteredResources)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        استعلام در محل
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {mobileHasMore && (
            <button
              type="button"
              onClick={onToggleShowAllServicesMobile}
              className="sm:hidden w-full py-2.5 px-4 border-t border-slate-200 dark:border-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
              style={{ color: resolvedAccentHex }}
            >
              <span>
                {showAllServicesMobile
                  ? 'نمایش خلاصه خدمات'
                  : `مشاهده همه ${toPersianDigits(services.length)} خدمت`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showAllServicesMobile ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}
    </div>
  );
});
