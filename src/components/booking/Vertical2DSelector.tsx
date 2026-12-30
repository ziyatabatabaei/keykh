import { useMemo, useState } from 'react';
import {
  Activity,
  Armchair,
  Check,
  Dumbbell,
  Gamepad2,
  Lock,
  Monitor,
  Scissors,
  Sparkles,
  Stethoscope,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Appointment,
  BookingResource,
  GameDeviceType,
  Tenant,
  User,
} from '@/src/types/contracts';
import {
  countOverlappingBookingsForResource,
  formatPersianPrice,
  timeToMinutes,
  toPersianDigits,
} from '@/src/lib/booking';
import { computeResourcePricing, ResourceVertical } from '@/src/lib/terminology';
import { hexToRgba } from '@/src/lib/categoryDecor';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';

interface Vertical2DSelectorProps {
  vertical: ResourceVertical;
  presetId?: string;
  tenant: Tenant;
  resources: BookingResource[];
  appointments: Appointment[];
  users?: User[];
  selectedDate: string;
  selectedSlot?: { startTime: string; endTime: string } | null;
  durationMinutes: number;
  selectedResourceId: string;
  onSelectResource: (resourceId: string) => void;
  accentHex: string;
  accentTextHex: string;
  showPrices?: boolean;
  hideHeading?: boolean;
  embedded?: boolean;
}

const DEVICE_LABELS: Record<GameDeviceType, string> = {
  pc: 'PC',
  ps5: 'PS5',
  ps4: 'PS4',
  xbox_series: 'Xbox',
  vr: 'VR',
  other: 'سایر',
};

function findMatchingUserAvatar(res: BookingResource, users?: User[]): string | undefined {
  if (!users || users.length === 0) return undefined;
  const normalizedName = res.name.trim().toLowerCase();
  const match = users.find((u) => {
    const uname = u.name.trim().toLowerCase();
    return uname === normalizedName || normalizedName.includes(uname) || uname.includes(normalizedName);
  });
  return match?.avatarImage && isSafeImageSrc(match.avatarImage) ? match.avatarImage : undefined;
}

function getVerticalSectionCopy(vertical: ResourceVertical, presetId?: string) {
  switch (vertical) {
    case 'gamenet':
      return {
        title: 'نقشه دوبعدی کنسول‌ها و سیستم‌های بازی',
        subtitle: 'موقعیت اتاق‌های کنسول و ردیف سیستم‌ها را ببینید و با یک لمس ایستگاه دلخواه را انتخاب کنید.',
        icon: <Gamepad2 className="w-4 h-4 shrink-0" />,
        entranceLabel: 'ورودی پذیرش و گیم‌سنتر',
      };
    case 'barber_beauty':
      return {
        title:
          presetId === 'beauty'
            ? 'نقشه دوبعدی کابین‌ها و استایلیست‌ها'
            : 'نقشه دوبعدی صندلی‌ها و متخصصان اصلاح',
        subtitle: 'هر صندلی یا کابین را همراه با تخصص و وضعیت آزادی ساعت بررسی و انتخاب کنید.',
        icon: presetId === 'beauty' ? <Sparkles className="w-4 h-4 shrink-0" /> : <Scissors className="w-4 h-4 shrink-0" />,
        entranceLabel: 'پیشخوان پذیرش و انتظار مهمانان',
      };
    case 'mechanic':
      return {
        title: 'نقشه دوبعدی جایگاه‌ها و جک‌های سرویس',
        subtitle: 'لاین سرویس، جک هیدرولیک یا ایستگاه دیاگ متناسب با سرویس خودرو خود را انتخاب کنید.',
        icon: <Wrench className="w-4 h-4 shrink-0" />,
        entranceLabel: 'مسیر ورود خودرو به سالن فنی',
      };
    case 'clinic':
      return {
        title: 'پلان دوبعدی پزشکان و اتاق‌های معاینه',
        subtitle: 'پزشک معالج یا اتاق معاینه مورد نظر را با مشاهده تخصص و وضعیت نوبت‌دهی انتخاب کنید.',
        icon: <Stethoscope className="w-4 h-4 shrink-0" />,
        entranceLabel: 'پذیرش مرکزی و سالن انتظار بیماران',
      };
    case 'sports_coworking':
      return {
        title: 'نقشه دوبعدی زمین‌ها، سالن‌ها و مربیان',
        subtitle: 'موقعیت کورت، سالن سرپوشیده یا جلسه مربی اختصاصی را انتخاب کنید تا ساعات آزاد همان فضا نمایش داده شود.',
        icon: <Dumbbell className="w-4 h-4 shrink-0" />,
        entranceLabel: 'رختکن، پذیرش و ورودی مجموعه',
      };
    default:
      return {
        title: 'نمای دوبعدی منابع و ایستگاه‌های رزرو',
        subtitle: 'گزینه دلخواه را انتخاب کنید تا تقویم و ساعات آزاد دقیق برای همان بخش نمایش داده شود.',
        icon: <Activity className="w-4 h-4 shrink-0" />,
        entranceLabel: 'پذیرش مجموعه',
      };
  }
}

function ResourceBlueprintVisual({
  vertical,
  resource,
  occupied,
  selected,
  accentHex,
  avatarSrc,
}: {
  vertical: ResourceVertical;
  resource: BookingResource;
  occupied: boolean;
  selected: boolean;
  accentHex: string;
  avatarSrc?: string;
}) {
  const strokeColor = occupied
    ? '#E11D48'
    : selected
      ? accentHex
      : '#64748B';

  if (vertical === 'gamenet') {
    const isRoomOrConsole =
      resource.kind === 'room' ||
      resource.deviceType === 'ps5' ||
      resource.deviceType === 'ps4' ||
      resource.deviceType === 'xbox_series';

    if (isRoomOrConsole) {
      return (
        <div className="flex items-center justify-center py-2">
          <svg viewBox="0 0 120 56" className="w-28 h-13 overflow-visible" aria-hidden="true">
            {/* Screen / TV bar */}
            <rect
              x="24"
              y="4"
              width="72"
              height="6"
              rx="3"
              fill={selected ? accentHex : occupied ? '#FCA5A5' : '#334155'}
            />
            {/* Lounge sofa top-down */}
            <rect
              x="28"
              y="26"
              width="64"
              height="20"
              rx="6"
              fill={selected ? hexToRgba(accentHex, 0.16) : 'rgba(148,163,184,0.14)'}
              stroke={strokeColor}
              strokeWidth="1.6"
            />
            <rect
              x="34"
              y="39"
              width="52"
              height="9"
              rx="4"
              fill={selected ? hexToRgba(accentHex, 0.25) : 'rgba(148,163,184,0.22)'}
            />
            {/* Seat dividers */}
            <line x1="60" y1="28" x2="60" y2="39" stroke={strokeColor} strokeWidth="1" strokeDasharray="2 2" />
          </svg>
        </div>
      );
    }

    // PC rig row top-down schematic
    const monitors = Math.min(4, Math.max(1, resource.capacity));
    return (
      <div className="flex items-center justify-center py-2">
        <div className="flex items-center justify-center gap-1.5">
          {Array.from({ length: monitors }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <span
                className="w-6 h-2 rounded-sm border transition-colors"
                style={{
                  borderColor: strokeColor,
                  backgroundColor: selected ? hexToRgba(accentHex, 0.28) : undefined,
                }}
              />
              <span
                className="w-5 h-3 rounded-t-md border"
                style={{
                  borderColor: strokeColor,
                  backgroundColor: selected ? accentHex : undefined,
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (vertical === 'mechanic') {
    return (
      <div className="flex items-center justify-center py-1.5">
        <svg viewBox="0 0 116 58" className="w-28 h-14" aria-hidden="true">
          {/* Bay boundary markings */}
          <rect
            x="8"
            y="4"
            width="100"
            height="50"
            rx="6"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeDasharray="5 3"
          />
          {/* Lift arms */}
          <line x1="20" y1="16" x2="96" y2="16" stroke={strokeColor} strokeWidth="1.2" opacity="0.55" />
          <line x1="20" y1="42" x2="96" y2="42" stroke={strokeColor} strokeWidth="1.2" opacity="0.55" />
          {/* Top-down vehicle silhouette */}
          <rect
            x="28"
            y="14"
            width="60"
            height="30"
            rx="9"
            fill={selected ? hexToRgba(accentHex, 0.18) : 'rgba(148,163,184,0.16)'}
            stroke={strokeColor}
            strokeWidth="1.7"
          />
          {/* Windshield & rear glass */}
          <rect x="38" y="18" width="12" height="22" rx="3" fill={strokeColor} opacity="0.3" />
          <rect x="66" y="19" width="10" height="20" rx="3" fill={strokeColor} opacity="0.24" />
        </svg>
      </div>
    );
  }

  if (vertical === 'sports_coworking' && resource.kind !== 'staff') {
    const isPadel = resource.name.includes('پدل') || (resource.tableCode ?? '').startsWith('PAD');
    return (
      <div className="flex items-center justify-center py-1.5">
        <svg viewBox="0 0 120 58" className="w-28 h-14" aria-hidden="true">
          <rect
            x="6"
            y="4"
            width="108"
            height="50"
            rx="6"
            fill={selected ? hexToRgba(accentHex, 0.15) : 'rgba(16,185,129,0.08)'}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
          {/* Center net / court line */}
          <line x1="60" y1="4" x2="60" y2="54" stroke={strokeColor} strokeWidth="1.4" strokeDasharray={isPadel ? '3 2' : undefined} />
          {isPadel ? (
            <>
              <line x1="30" y1="4" x2="30" y2="54" stroke={strokeColor} strokeWidth="0.9" opacity="0.55" />
              <line x1="90" y1="4" x2="90" y2="54" stroke={strokeColor} strokeWidth="0.9" opacity="0.55" />
              <line x1="30" y1="29" x2="90" y2="29" stroke={strokeColor} strokeWidth="0.9" opacity="0.55" />
            </>
          ) : (
            <>
              <circle cx="60" cy="29" r="10" fill="none" stroke={strokeColor} strokeWidth="1.2" opacity="0.7" />
              <rect x="6" y="16" width="14" height="26" fill="none" stroke={strokeColor} strokeWidth="1.1" opacity="0.65" />
              <rect x="100" y="16" width="14" height="26" fill="none" stroke={strokeColor} strokeWidth="1.1" opacity="0.65" />
            </>
          )}
        </svg>
      </div>
    );
  }

  if (vertical === 'barber_beauty' && !avatarSrc) {
    return (
      <div className="flex items-center justify-center py-1.5">
        <svg viewBox="0 0 116 58" className="w-28 h-14" aria-hidden="true">
          {/* Mirror wall line */}
          <rect
            x="22"
            y="4"
            width="72"
            height="6"
            rx="3"
            fill={selected ? accentHex : occupied ? '#FDA4AF' : '#94A3B8'}
            opacity={selected ? 0.95 : 0.7}
          />
          {/* Vanity shelf */}
          <line x1="28" y1="15" x2="88" y2="15" stroke={strokeColor} strokeWidth="1.2" strokeDasharray="3 2" />
          {/* Styling chair top-down */}
          <circle
            cx="58"
            cy="35"
            r="15"
            fill={selected ? hexToRgba(accentHex, 0.16) : 'rgba(148,163,184,0.14)'}
            stroke={strokeColor}
            strokeWidth="1.7"
          />
          {/* Armrests & backrest */}
          <rect x="40" y="29" width="5" height="14" rx="2.5" fill={strokeColor} opacity="0.65" />
          <rect x="71" y="29" width="5" height="14" rx="2.5" fill={strokeColor} opacity="0.65" />
          <rect x="45" y="45" width="26" height="6" rx="3" fill={selected ? accentHex : strokeColor} opacity="0.85" />
        </svg>
      </div>
    );
  }

  if (vertical === 'clinic' && !avatarSrc) {
    return (
      <div className="flex items-center justify-center py-1.5">
        <svg viewBox="0 0 116 58" className="w-28 h-14" aria-hidden="true">
          {/* Room walls */}
          <rect
            x="10"
            y="4"
            width="96"
            height="50"
            rx="6"
            fill={selected ? hexToRgba(accentHex, 0.1) : 'rgba(148,163,184,0.08)'}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
          {/* Doorway notch */}
          <line x1="46" y1="54" x2="70" y2="54" stroke="transparent" strokeWidth="4" />
          <path d="M46 54 A24 24 0 0 1 70 30" fill="none" stroke={strokeColor} strokeWidth="1" strokeDasharray="2 2" opacity="0.55" />
          {/* Exam bed */}
          <rect
            x="22"
            y="14"
            width="42"
            height="20"
            rx="4"
            fill={selected ? hexToRgba(accentHex, 0.2) : 'rgba(148,163,184,0.18)'}
            stroke={strokeColor}
            strokeWidth="1.4"
          />
          <rect x="25" y="17" width="10" height="14" rx="2" fill={strokeColor} opacity="0.35" />
          {/* Consultation desk */}
          <rect
            x="76"
            y="14"
            width="20"
            height="28"
            rx="3"
            fill={selected ? hexToRgba(accentHex, 0.25) : 'rgba(148,163,184,0.22)'}
            stroke={strokeColor}
            strokeWidth="1.2"
          />
          <circle cx="86" cy="28" r="3" fill={selected ? accentHex : strokeColor} opacity="0.7" />
        </svg>
      </div>
    );
  }

  // Barber / Beauty / Clinic / Coach / Room with circular avatar or room schematic
  return (
    <div className="flex items-center justify-center gap-3 py-1">
      {avatarSrc ? (
        <div
          className="w-12 h-12 rounded-full overflow-hidden border-2 shrink-0 bg-slate-100 dark:bg-slate-800"
          style={{ borderColor: selected ? accentHex : undefined }}
        >
          <SafeImage src={avatarSrc} alt={resource.name} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div
          className="w-12 h-12 rounded-full border-2 flex items-center justify-center text-sm font-extrabold shrink-0"
          style={
            selected
              ? { backgroundColor: accentHex, borderColor: accentHex, color: '#FFFFFF' }
              : {
                  backgroundColor: hexToRgba(accentHex, 0.12),
                  borderColor: hexToRgba(accentHex, 0.35),
                  color: accentHex,
                }
          }
        >
          {resource.kind === 'room' ? (
            <Armchair className="w-5 h-5" />
          ) : (
            <span>{resource.name.trim().slice(0, 1) || 'م'}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function Vertical2DSelector({
  vertical,
  presetId,
  tenant,
  resources,
  appointments,
  users,
  selectedDate,
  selectedSlot,
  durationMinutes,
  selectedResourceId,
  onSelectResource,
  accentHex,
  showPrices = true,
  hideHeading = false,
  embedded = false,
}: Vertical2DSelectorProps) {
  const [deviceFilter, setDeviceFilter] = useState<'all' | GameDeviceType>('all');
  const activeResources = useMemo(() => resources.filter((r) => r.isActive), [resources]);
  const copy = getVerticalSectionCopy(vertical, presetId);

  const presentDevices = useMemo(
    () =>
      vertical === 'gamenet'
        ? Array.from(new Set(activeResources.map((s) => (s.deviceType ?? 'other') as GameDeviceType)))
        : [],
    [activeResources, vertical],
  );

  const filteredResources = useMemo(() => {
    if (vertical !== 'gamenet' || deviceFilter === 'all') return activeResources;
    return activeResources.filter((r) => (r.deviceType ?? 'other') === deviceFilter);
  }, [activeResources, deviceFilter, vertical]);

  if (activeResources.length === 0) return null;

  return (
    <div id="kk-vertical-2d-selector" className="space-y-4 scroll-mt-24">
      {(!hideHeading || (vertical === 'gamenet' && presentDevices.length > 1)) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!hideHeading && (
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: hexToRgba(accentHex, 0.1),
                  borderColor: hexToRgba(accentHex, 0.42),
                  color: accentHex,
                }}
              >
                {copy.icon}
              </span>
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                  {copy.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{copy.subtitle}</p>
              </div>
            </div>
          )}

          {vertical === 'gamenet' && presentDevices.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDeviceFilter('all')}
                style={deviceFilter === 'all' ? { backgroundColor: accentHex, color: '#FFFFFF' } : undefined}
                className={`min-h-[34px] px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  deviceFilter === 'all' ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                همه ({toPersianDigits(activeResources.length)})
              </button>
              {presentDevices.map((dev) => (
                <button
                  key={dev}
                  type="button"
                  onClick={() => setDeviceFilter(dev)}
                  style={deviceFilter === dev ? { backgroundColor: accentHex, color: '#FFFFFF' } : undefined}
                  className={`min-h-[34px] px-3 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                    deviceFilter === dev ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {DEVICE_LABELS[dev]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Single cohesive outer 2D floorplan box (or clean borderless inner when embedded) */}
      <div className={embedded ? 'space-y-3.5' : 'kk-surface rounded-2xl p-4 sm:p-5 space-y-4'}>
        {/* Status Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border border-slate-400 bg-white dark:bg-slate-800" aria-hidden="true" />
              <span>آماده رزرو</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accentHex }} aria-hidden="true" />
              <span>انتخاب شما</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" aria-hidden="true" />
              <span>پر در ساعت انتخابی</span>
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {selectedSlot
              ? `وضعیت برای ساعت ${toPersianDigits(selectedSlot.startTime)}`
              : 'برای انتخاب مستقیم لمس کنید'}
          </span>
        </div>

        {/* 2D Architectural Blueprint Grid tailored per business vertical */}
        <div
          className={`rounded-2xl p-3 sm:p-4 border border-dashed ${
            vertical === 'gamenet'
              ? 'border-indigo-400/50 dark:border-indigo-500/40 bg-slate-100/70 dark:bg-slate-950/85 bg-[radial-gradient(rgba(99,102,241,0.18)_1px,transparent_1px)] [background-size:16px_16px]'
              : vertical === 'mechanic'
                ? 'border-amber-500/45 dark:border-amber-500/35 bg-slate-100/60 dark:bg-slate-950/75 bg-[radial-gradient(rgba(100,116,139,0.22)_1px,transparent_1px)] [background-size:18px_18px]'
                : vertical === 'sports_coworking'
                  ? 'border-emerald-500/50 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 bg-[radial-gradient(rgba(16,185,129,0.22)_1px,transparent_1px)] [background-size:16px_16px]'
                  : vertical === 'clinic'
                    ? 'border-sky-400/50 dark:border-sky-500/40 bg-sky-50/35 dark:bg-slate-950/70 bg-[radial-gradient(rgba(14,165,233,0.16)_1px,transparent_1px)] [background-size:16px_16px]'
                    : 'border-slate-300/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 bg-[radial-gradient(rgba(100,116,139,0.18)_1px,transparent_1px)] [background-size:16px_16px]'
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-3">
          {filteredResources.map((res) => {
            const selected = selectedResourceId === res.id;
            const slotStartMin = selectedSlot ? timeToMinutes(selectedSlot.startTime) : null;
            const effectiveDur = res.durationMinutes && res.durationMinutes >= 15 ? res.durationMinutes : durationMinutes;
            const activeDayBookings = appointments.filter(
              (a) =>
                a.tenantId === tenant.id &&
                a.date === selectedDate &&
                a.status !== 'cancelled',
            );
            const overlap =
              slotStartMin !== null
                ? countOverlappingBookingsForResource({
                    bookings: activeDayBookings,
                    resource: res,
                    startMin: slotStartMin,
                    endMin: slotStartMin + effectiveDur,
                    bufferMinutes: Math.max(0, tenant.bufferMinutes ?? 0),
                  })
                : 0;
            const maxCap = Math.max(1, res.capacity || 1);
            const occupied = slotStartMin !== null && overlap >= maxCap;
            const remainingCap = Math.max(0, maxCap - overlap);
            const seats = Math.max(1, res.seats ?? res.capacity ?? 1);
            const pricing =
              typeof res.price === 'number' && res.price > 0
                ? computeResourcePricing({
                    price: res.price,
                    pricingBasis: res.pricingBasis,
                    discountPercent: res.discountPercent,
                    seats,
                  })
                : null;
            const avatarSrc =
              res.kind === 'staff' || vertical === 'clinic' || vertical === 'barber_beauty'
                ? findMatchingUserAvatar(res, users)
                : undefined;

            return (
              <button
                key={res.id}
                type="button"
                disabled={occupied}
                onClick={() => onSelectResource(selected ? '' : res.id)}
                style={
                  selected
                    ? {
                        borderColor: accentHex,
                        backgroundColor: hexToRgba(accentHex, 0.08),
                      }
                    : undefined
                }
                className={`group text-right rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 transition-all min-h-[120px] ${
                  occupied
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 opacity-70 cursor-not-allowed'
                    : selected
                      ? 'shadow-sm cursor-pointer'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                }`}
              >
                {/* Top code + status row */}
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-[11px] font-mono-num font-bold text-slate-500 dark:text-slate-400">
                    {res.tableCode || (vertical === 'gamenet' && res.deviceType ? DEVICE_LABELS[res.deviceType] : 'واحد')}
                  </span>

                  {occupied ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      <Lock className="w-3 h-3" />
                      <span>تکمیل</span>
                    </span>
                  ) : selected ? (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-bold"
                      style={{ color: accentHex }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>انتخاب شده</span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {maxCap > 1 && selectedSlot
                        ? `${toPersianDigits(remainingCap)} ظرفیت آزاد`
                        : 'آزاد برای رزرو'}
                    </span>
                  )}
                </div>

                {/* 2D Schematic Visual */}
                <ResourceBlueprintVisual
                  vertical={vertical}
                  resource={res}
                  occupied={occupied}
                  selected={selected}
                  accentHex={accentHex}
                  avatarSrc={avatarSrc}
                />

                {/* Title, specialty & specs */}
                <div className="space-y-1 text-center sm:text-right">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50 break-words leading-snug">
                    {res.name}
                  </div>
                  {(res.specialty || res.description) && (
                    <p className="text-[11.5px] leading-5 text-slate-600 dark:text-slate-400 break-words">
                      {res.specialty || res.description}
                    </p>
                  )}
                </div>

                {/* Bottom stats row */}
                <div className="pt-2 border-t border-slate-200/75 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 min-w-0 break-words">
                    {seats > 1 || vertical === 'gamenet' || vertical === 'sports_coworking' ? (
                      <>
                        <Users className="w-3 h-3 shrink-0" />
                        <span>{toPersianDigits(seats)} نفر</span>
                      </>
                    ) : res.amenities && res.amenities.length > 0 ? (
                      <span className="break-words">{res.amenities.slice(0, 2).join(' · ')}</span>
                    ) : (
                      <span>رزرو اختصاصی</span>
                    )}
                  </span>

                  {showPrices && pricing && pricing.finalTotal > 0 ? (
                    <span className="font-extrabold whitespace-nowrap" style={{ color: accentHex }}>
                      {formatPersianPrice(pricing.finalTotal)}
                    </span>
                  ) : res.durationMinutes ? (
                    <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {toPersianDigits(res.durationMinutes)} دقیقه
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
          </div>
        </div>

        {/* Architectural entrance / corridor footer anchor */}
        <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {copy.entranceLabel}
        </div>
      </div>
    </div>
  );
}
