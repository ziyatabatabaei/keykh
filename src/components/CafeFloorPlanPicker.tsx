import { useMemo, useState } from 'react';
import {
  Check,
  Coffee,
  Home,
  Lock,
  Maximize2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  Appointment,
  BookingResource,
  SeatingLayoutConfig,
  SeatingZone,
  Tenant,
} from '@/src/types/contracts';
import {
  countOverlappingBookingsForResource,
  formatPersianPrice,
  timeToMinutes,
  toPersianDigits,
} from '@/src/lib/booking';
import { computeResourcePricing } from '@/src/lib/terminology';
import { MotionPortalModal } from '@/src/components/MotionPrimitives';
import { TactileStepper } from '@/src/components/TactileStepper';
import { playUiSound } from '@/src/lib/soundEffects';

interface CafeFloorPlanPickerProps {
  tenant: Tenant;
  resources: BookingResource[];
  appointments: Appointment[];
  selectedDate: string;
  selectedSlot?: { startTime: string; endTime: string } | null;
  durationMinutes: number;
  selectedResourceId: string;
  onSelectResource: (resourceId: string) => void;
  accentHex: string;
  accentTextHex: string;
  showPrices?: boolean;
  zoneFilterControlled?: 'all' | SeatingZone;
  onZoneFilterChange?: (zone: 'all' | SeatingZone) => void;
  hideHeading?: boolean;
  embedded?: boolean;
}

interface FloorTableStatus {
  resource: BookingResource;
  seats: number;
  zone: SeatingZone;
  occupied: boolean;
}

/**
 * Distributes chairs cleanly around all four sides of a 2D tabletop graphic
 * so 2-, 4-, 6-, and 8+ seat tables look truly proportional in the blueprint.
 */
function distributeChairs(seats: number): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  const safe = Math.max(1, Math.min(20, seats));
  if (safe === 1) return { top: 0, bottom: 1, left: 0, right: 0 };
  if (safe === 2) return { top: 1, bottom: 1, left: 0, right: 0 };
  if (safe === 3) return { top: 2, bottom: 1, left: 0, right: 0 };
  if (safe === 4) return { top: 2, bottom: 2, left: 0, right: 0 };
  if (safe === 5) return { top: 2, bottom: 2, left: 1, right: 0 };
  if (safe === 6) return { top: 2, bottom: 2, left: 1, right: 1 };
  const sideTotal = 2;
  const remaining = safe - sideTotal;
  const top = Math.ceil(remaining / 2);
  const bottom = Math.floor(remaining / 2);
  return { top, bottom, left: 1, right: 1 };
}

function TableGraphic({
  item,
  selected,
  accentHex,
  accentTextHex,
  isOutdoor,
  onPick,
}: {
  item: FloorTableStatus;
  selected: boolean;
  accentHex: string;
  accentTextHex: string;
  isOutdoor: boolean;
  onPick: () => void;
}) {
  const { resource, seats, occupied } = item;
  const chairs = distributeChairs(seats);
  const isWide = seats >= 4;
  const isLarge = seats >= 6;

  const chairColorClass = occupied
    ? 'bg-rose-200 dark:bg-rose-900/70 border-rose-300 dark:border-rose-700'
    : selected
      ? 'border-transparent'
      : isOutdoor
        ? 'bg-emerald-200/80 dark:bg-emerald-900/60 border-emerald-400/80 dark:border-emerald-700'
        : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600';

  const chairStyle = selected ? { backgroundColor: accentHex, borderColor: accentHex } : undefined;

  return (
    <button
      type="button"
      disabled={occupied}
      onClick={onPick}
      aria-label={`${resource.name} - ${isOutdoor ? 'فضای باز' : 'فضای بسته'} - ${toPersianDigits(seats)} نفره - ${occupied ? 'رزروشده' : selected ? 'انتخاب شده' : 'آزاد'}`}
      className={`group flex flex-col items-center justify-center p-1.5 rounded-2xl transition-transform ${
        occupied ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]'
      }`}
    >
      {/* Top chairs */}
      {chairs.top > 0 && (
        <div className="flex items-center justify-center gap-1.5 mb-1">
          {Array.from({ length: chairs.top }).map((_, idx) => (
            <span
              key={`t-${idx}`}
              aria-hidden="true"
              style={chairStyle}
              className={`w-4 h-2 rounded-t-full border transition-colors ${chairColorClass}`}
            />
          ))}
        </div>
      )}

      {/* Middle row: optional side chairs + tabletop */}
      <div className="flex items-center justify-center gap-1">
        {chairs.right > 0 && (
          <div className="flex flex-col items-center justify-center gap-1">
            {Array.from({ length: chairs.right }).map((_, idx) => (
              <span
                key={`r-${idx}`}
                aria-hidden="true"
                style={chairStyle}
                className={`w-2 h-4 rounded-r-full border transition-colors ${chairColorClass}`}
              />
            ))}
          </div>
        )}

        {/* Tabletop */}
        <div
          style={
            selected
              ? { backgroundColor: accentHex, borderColor: accentHex, color: accentTextHex }
              : undefined
          }
          className={`relative rounded-xl border-2 px-2.5 py-2 flex flex-col items-center justify-center text-center transition-colors shadow-xs ${
            isLarge
              ? 'min-w-[104px] sm:min-w-[116px]'
              : isWide
                ? 'min-w-[92px] sm:min-w-[104px]'
                : 'min-w-[78px] sm:min-w-[88px]'
          } ${
            occupied
              ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200'
              : selected
                ? 'shadow-md'
                : isOutdoor
                  ? 'border-emerald-500/65 dark:border-emerald-500/60 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 group-hover:border-emerald-700 dark:group-hover:border-emerald-400'
                  : 'border-slate-400/70 dark:border-slate-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 group-hover:border-teal-600 dark:group-hover:border-blue-400'
          }`}
        >
          <div className="flex items-center gap-1 text-[11px] font-black leading-none tabular-nums">
            {occupied ? (
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : selected ? (
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : null}
            <span className="truncate max-w-[82px]">
              {resource.tableCode || resource.name}
            </span>
          </div>
          <div className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold opacity-85 tabular-nums">
            <Users className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            <span>{toPersianDigits(seats)} نفره</span>
          </div>
        </div>

        {chairs.left > 0 && (
          <div className="flex flex-col items-center justify-center gap-1">
            {Array.from({ length: chairs.left }).map((_, idx) => (
              <span
                key={`l-${idx}`}
                aria-hidden="true"
                style={chairStyle}
                className={`w-2 h-4 rounded-l-full border transition-colors ${chairColorClass}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom chairs */}
      {chairs.bottom > 0 && (
        <div className="flex items-center justify-center gap-1.5 mt-1">
          {Array.from({ length: chairs.bottom }).map((_, idx) => (
            <span
              key={`b-${idx}`}
              aria-hidden="true"
              style={chairStyle}
              className={`w-4 h-2 rounded-b-full border transition-colors ${chairColorClass}`}
            />
          ))}
        </div>
      )}
    </button>
  );
}

function ArchitecturalZoneCanvas({
  zone,
  tables,
  selectedResourceId,
  accentHex,
  accentTextHex,
  onSelectResource,
}: {
  zone: SeatingZone;
  tables: FloorTableStatus[];
  selectedResourceId: string;
  accentHex: string;
  accentTextHex: string;
  onSelectResource: (resourceId: string) => void;
}) {
  const isOutdoor = zone === 'outdoor';
  const freeCount = tables.filter((t) => !t.occupied).length;
  const totalSeats = tables.reduce((sum, t) => sum + t.seats, 0);

  return (
    <div
      data-testid={`floor-zone-${zone}`}
      className={`rounded-2xl overflow-hidden flex flex-col ${
        isOutdoor
          ? 'border-2 border-dashed border-emerald-500/65 dark:border-emerald-500/55 bg-emerald-50/55 dark:bg-emerald-950/20'
          : 'border-2 border-slate-300 dark:border-slate-600 bg-slate-50/90 dark:bg-slate-950/75'
      }`}
    >
      {/* Zone Architectural Header */}
      <div
        className={`px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b text-xs ${
          isOutdoor
            ? 'border-emerald-300/70 dark:border-emerald-800/70 bg-emerald-100/70 dark:bg-emerald-950/55 text-emerald-950 dark:text-emerald-100'
            : 'border-slate-300/80 dark:border-slate-700 bg-slate-200/65 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100'
        }`}
      >
        <div className="flex items-center gap-1.5 font-extrabold min-w-0">
          {isOutdoor ? (
            <Trees className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <Home className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{isOutdoor ? 'فضای باز (تراس / حیاط)' : 'فضای بسته (سالن داخلی)'}</span>
        </div>

        <span className="text-[11px] font-semibold opacity-85 tabular-nums shrink-0 whitespace-nowrap">
          {toPersianDigits(tables.length)} میز · {toPersianDigits(totalSeats)} صندلی ·{' '}
          {toPersianDigits(freeCount)} آزاد
        </span>
      </div>

      {/* Subtle architectural floor marker strip */}
      <div
        className={`px-3.5 py-1.5 border-b border-dashed flex items-center justify-between text-[10.5px] font-semibold ${
          isOutdoor
            ? 'border-emerald-300/60 dark:border-emerald-800/60 text-emerald-800/80 dark:text-emerald-300/80'
            : 'border-slate-300/70 dark:border-slate-700/80 text-slate-500 dark:text-slate-400'
        }`}
      >
        <span className="inline-flex items-center gap-1">
          {isOutdoor ? (
            <>
              <Trees className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>محوطه روباز و فضای سبز</span>
            </>
          ) : (
            <>
              <Coffee className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>پیشخوان / بار کافه و سالن اصلی</span>
            </>
          )}
        </span>
        <span>{isOutdoor ? 'ورودی تراس' : 'دیوار پنجره'}</span>
      </div>

      {/* 2D Blueprint Grid with Tables */}
      <div
        className={`p-3.5 sm:p-4 flex-1 ${
          isOutdoor
            ? 'bg-[radial-gradient(rgba(16,185,129,0.22)_1px,transparent_1px)] [background-size:16px_16px]'
            : 'bg-[radial-gradient(rgba(100,116,139,0.22)_1px,transparent_1px)] [background-size:16px_16px]'
        }`}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2.5 gap-y-4 place-items-center">
          {tables.map((item) => (
            <TableGraphic
              key={item.resource.id}
              item={item}
              selected={selectedResourceId === item.resource.id}
              accentHex={accentHex}
              accentTextHex={accentTextHex}
              isOutdoor={isOutdoor}
              onPick={() => {
                if (item.occupied) return;
                onSelectResource(item.resource.id);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CafeFloorPlanPicker({
  tenant,
  resources,
  appointments,
  selectedDate,
  selectedSlot,
  durationMinutes,
  selectedResourceId,
  onSelectResource,
  accentHex,
  accentTextHex,
  showPrices = true,
  zoneFilterControlled,
  onZoneFilterChange,
  hideHeading = false,
  embedded = false,
}: CafeFloorPlanPickerProps) {
  const seatingCfg: SeatingLayoutConfig = tenant.seatingConfig ?? {
    hasIndoor: true,
    hasOutdoor: resources.some((r) => r.zone === 'outdoor'),
  };

  const tableStatuses = useMemo<FloorTableStatus[]>(() => {
    const activeDayBookings = appointments.filter(
      (a) => a.tenantId === tenant.id && a.date === selectedDate && a.status !== 'cancelled',
    );
    const bufferMinutes = Math.max(0, tenant.bufferMinutes ?? 0);

    return resources
      .filter((r) => r.isActive)
      .map((resource) => {
        const zone: SeatingZone = resource.zone === 'outdoor' ? 'outdoor' : 'indoor';
        const seats = Math.max(1, resource.seats ?? (resource.capacity > 1 ? resource.capacity : 2));
        let occupied = false;
        if (selectedSlot) {
          const startMin = timeToMinutes(selectedSlot.startTime);
          const endMin = timeToMinutes(selectedSlot.endTime) || startMin + durationMinutes;
          const used = countOverlappingBookingsForResource({
            bookings: activeDayBookings,
            resource,
            startMin,
            endMin,
            bufferMinutes,
          });
          occupied = used >= Math.max(1, resource.capacity || 1);
        }
        return { resource, seats, zone, occupied };
      });
  }, [appointments, durationMinutes, resources, selectedDate, selectedSlot, tenant.bufferMinutes, tenant.id]);

  const indoorTables = tableStatuses.filter((t) => t.zone === 'indoor');
  const outdoorTables = tableStatuses.filter((t) => t.zone === 'outdoor');

  const showIndoor = seatingCfg.hasIndoor && indoorTables.length > 0;
  const showOutdoor = seatingCfg.hasOutdoor && outdoorTables.length > 0;

  const [mobilePopupOpen, setMobilePopupOpen] = useState(false);
  const [minSeats, setMinSeats] = useState(0);
  const [internalZoneFilter, setInternalZoneFilter] = useState<'all' | SeatingZone>('all');
  const zoneFilter = zoneFilterControlled ?? internalZoneFilter;
  const setZoneFilter = (next: 'all' | SeatingZone) => {
    if (onZoneFilterChange) onZoneFilterChange(next);
    else setInternalZoneFilter(next);
  };

  if (!showIndoor && !showOutdoor) {
    return null;
  }

  const bothZonesVisible = showIndoor && showOutdoor;
  const visibleIndoor = showIndoor && (zoneFilter === 'all' || zoneFilter === 'indoor');
  const visibleOutdoor = showOutdoor && (zoneFilter === 'all' || zoneFilter === 'outdoor');
  const selectedTable = tableStatuses.find((t) => t.resource.id === selectedResourceId);
  const selectedPricing = selectedTable && typeof selectedTable.resource.price === 'number'
    ? computeResourcePricing({
        price: selectedTable.resource.price,
        pricingBasis: selectedTable.resource.pricingBasis,
        discountPercent: selectedTable.resource.discountPercent,
        seats: selectedTable.seats,
      })
    : null;

  const renderSeparatedZones = (insideModal = false) => (
    <div className="space-y-4">
      {/* Status Banner + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm border-2 border-slate-400 bg-white dark:bg-slate-900"
              aria-hidden="true"
            />
            <span>آزاد</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm border-2 border-rose-400 bg-rose-100 dark:bg-rose-950/60"
              aria-hidden="true"
            />
            <span>رزروشده</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: accentHex }}
              aria-hidden="true"
            />
            <span>انتخاب شما</span>
          </span>
        </div>

        <span className="text-[11px] font-medium">
          {selectedSlot
            ? `وضعیت لحظه‌ای ساعت ${toPersianDigits(selectedSlot.startTime)}`
            : 'برای دیدن میزهای پر یا خالی، ساعت را انتخاب کنید'}
        </span>
      </div>

      {/* Zone Filter Tabs + Tactile Seat Capacity Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {bothZonesVisible && !zoneFilterControlled ? (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 w-fit text-xs font-bold">
            {(
              [
                { id: 'all', label: `هر دو فضا (${toPersianDigits(indoorTables.length + outdoorTables.length)})` },
                { id: 'indoor', label: `فضای بسته (${toPersianDigits(indoorTables.length)})` },
                { id: 'outdoor', label: `فضای باز (${toPersianDigits(outdoorTables.length)})` },
              ] as const
            ).map((opt) => {
              const active = zoneFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setZoneFilter(opt.id)}
                  style={active ? { backgroundColor: accentHex, color: accentTextHex } : undefined}
                  className={`min-h-[34px] px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <TactileStepper
          label="ظرفیت میز:"
          value={minSeats}
          min={0}
          max={8}
          unit="نفر"
          onChange={setMinSeats}
        />
      </div>

      {/* Separated 2D Architectural Zones */}
      {(() => {
        const filteredIndoor = minSeats > 0 ? indoorTables.filter((t) => t.seats >= minSeats) : indoorTables;
        const filteredOutdoor = minSeats > 0 ? outdoorTables.filter((t) => t.seats >= minSeats) : outdoorTables;
        const showFilteredIndoor = visibleIndoor && filteredIndoor.length > 0;
        const showFilteredOutdoor = visibleOutdoor && filteredOutdoor.length > 0;

        if (!showFilteredIndoor && !showFilteredOutdoor) {
          return (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-4 py-6 text-center space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                میزی با حداقل {toPersianDigits(minSeats)} نفر ظرفیت در این فضا ثبت نشده است.
              </p>
              <button
                type="button"
                onClick={() => setMinSeats(0)}
                className="text-xs font-extrabold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                نمایش همه میزها
              </button>
            </div>
          );
        }

        return (
          <div
            className={`grid gap-4 ${
              !insideModal && !embedded && showFilteredIndoor && showFilteredOutdoor
                ? 'grid-cols-1 xl:grid-cols-2'
                : 'grid-cols-1'
            }`}
          >
            {showFilteredIndoor && (
              <ArchitecturalZoneCanvas
                zone="indoor"
                tables={filteredIndoor}
                selectedResourceId={selectedResourceId}
                accentHex={accentHex}
                accentTextHex={accentTextHex}
                onSelectResource={onSelectResource}
              />
            )}

            {showFilteredOutdoor && (
              <ArchitecturalZoneCanvas
                zone="outdoor"
                tables={filteredOutdoor}
                selectedResourceId={selectedResourceId}
                accentHex={accentHex}
                accentTextHex={accentTextHex}
                onSelectResource={onSelectResource}
              />
            )}
          </div>
        );
      })()}

      {selectedTable && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="space-y-0.5 flex-1 min-w-0">
            <span className="font-bold text-slate-800 dark:text-slate-100 block">
              انتخاب فعلی: {selectedTable.resource.name} ·{' '}
              {selectedTable.zone === 'outdoor' ? 'فضای باز' : 'فضای بسته'} ·{' '}
              {toPersianDigits(selectedTable.seats)} نفره
            </span>
            {showPrices && selectedPricing && selectedPricing.finalTotal > 0 && (
              <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums block">
                {selectedPricing.basis === 'per_person'
                  ? `${formatPersianPrice(selectedPricing.discountedUnitPrice)} به‌ازای هر نفر × ${toPersianDigits(selectedPricing.seats)} = ${formatPersianPrice(selectedPricing.finalTotal)}`
                  : `کل میز: ${formatPersianPrice(selectedPricing.finalTotal)}`}
                {selectedPricing.hasDiscount && ` (${toPersianDigits(selectedPricing.discountPercent)}٪ تخفیف)`}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectResource('')}
            className="self-start sm:self-center shrink-0 whitespace-nowrap text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
          >
            لغو انتخاب میز
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div id="kk-cafe-seating" className="space-y-3 scroll-mt-24">
      {/* Desktop Inline 2D Graphical Floor Plan */}
      <div
        className={
          embedded
            ? 'hidden md:block space-y-4'
            : 'hidden lg:block kk-surface rounded-2xl p-5 sm:p-6 space-y-4'
        }
      >
        {!hideHeading && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                نقشه دوبعدی میزها (فضای بسته و فضای باز)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                هر دو فضای مجموعه به‌صورت مجزا نمایش داده می‌شوند؛ روی میز دلخواه خود بزنید.
              </p>
            </div>
            {selectedTable && (
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold"
                style={{ backgroundColor: accentHex, color: accentTextHex }}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {selectedTable.resource.name} ({toPersianDigits(selectedTable.seats)} نفره)
                </span>
              </span>
            )}
          </div>
        )}
        {renderSeparatedZones(false)}
      </div>

      {/* Mobile Compact Trigger Card -> Opens Full Popup Modal */}
      <div
        className={
          embedded
            ? 'md:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 flex items-center justify-between gap-3'
            : 'lg:hidden kk-surface rounded-2xl p-4 flex items-center justify-between gap-3'
        }
      >
        <div className="min-w-0 space-y-0.5">
          <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
            انتخاب گرافیکی میز
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {selectedTable
              ? `${selectedTable.resource.name} · ${selectedTable.zone === 'outdoor' ? 'فضای باز' : 'فضای بسته'} (${toPersianDigits(selectedTable.seats)} نفره)`
              : `${showIndoor ? `داخلی (${toPersianDigits(indoorTables.length)})` : ''}${bothZonesVisible ? ' · ' : ''}${showOutdoor ? `فضای باز (${toPersianDigits(outdoorTables.length)})` : ''}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobilePopupOpen(true)}
          style={{ backgroundColor: accentHex, color: accentTextHex }}
          className="min-h-[42px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>{selectedTable ? 'تغییر میز' : 'مشاهده نقشه میزها'}</span>
        </button>
      </div>

      {/* Mobile Popup Modal */}
      <MotionPortalModal
        isOpen={mobilePopupOpen}
        onClose={() => setMobilePopupOpen(false)}
        variant="sheet"
        openSound="drawer-open"
        closeSound="drawer-close"
        ariaLabel="نقشه دوبعدی میزهای کافه و رستوران"
        backdropClassName="kk-modal-backdrop lg:hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4"
        panelClassName="w-full sm:max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
              نقشه میزهای فضای بسته و باز
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              روی هر میز آزاد ضربه بزنید تا انتخاب شود.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobilePopupOpen(false)}
            aria-label="بستن"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {renderSeparatedZones(true)}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-950/70">
          <div className="text-xs min-w-0">
            {selectedTable ? (
              <span className="font-bold text-slate-900 dark:text-slate-100 truncate block">
                {selectedTable.resource.name} ({toPersianDigits(selectedTable.seats)} نفره)
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                میزی انتخاب نشده (انتخاب خودکار)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              playUiSound('tap');
              setMobilePopupOpen(false);
            }}
            style={{ backgroundColor: accentHex, color: accentTextHex }}
            className="min-h-[42px] px-5 rounded-xl text-xs font-bold cursor-pointer shrink-0"
          >
            تایید و ادامه
          </button>
        </div>
      </MotionPortalModal>
    </div>
  );
}
