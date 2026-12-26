import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Gamepad2,
  Home,
  Lock,
  Monitor,
  Plus,
  Trash2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import {
  BookingResource,
  GameDeviceType,
  ResourceKind,
  SeatingZone,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';
import {
  CategoryTerms,
  computeResourcePricing,
  getVerticalResourceConfig,
} from '@/src/lib/terminology';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { computeDepositBreakdown, formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import { ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';

interface SpaceAndStationManagerProps {
  tenant: Tenant;
  resources: BookingResource[];
  services?: ServiceItem[];
  terms: CategoryTerms;
  canUseCafePlanner: boolean;
  canUseGameNetPlanner: boolean;
  onGoToPlans: () => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onSaveResource: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onQuickAddService?: (name: string) => void;
  onDeleteResource?: (resourceId: string) => void;
  onReplaceZoneTables?: (
    tenantId: string,
    zone: 'indoor' | 'outdoor',
    count: number,
    seatsPerTable: number,
  ) => void;
  onRequestConfirm: (state: ConfirmDialogState) => void;
}

const CAFE_AMENITY_OPTIONS = [
  'کنار پنجره',
  'پریز برق',
  'وای‌فای',
  'فضای آرام',
  'فضای گروهی',
  'سیگار آزاد',
  'سایه‌بان',
  'فضای سبز',
  'اتاق خصوصی',
  'نورپردازی شبانه',
];

const GAMENET_AMENITY_OPTIONS = [
  'مانیتور ۲۴۰ هرتز',
  'اینترنت فیبر',
  'هدست حرفه‌ای',
  '۲ دسته اصلی',
  '۴ دسته اصلی',
  'تلویزیون ۶۵ اینچ',
  'اتاق آکوستیک',
  'گیم‌پس آلتیمیت',
  'صندلی ارگونومیک',
];

export const GAME_DEVICE_META: {
  id: GameDeviceType;
  label: string;
  shortLabel: string;
  defaultSeats: number;
  defaultPrice: number;
  prefix: string;
}[] = [
  { id: 'pc', label: 'PC (کامپیوتر گیمینگ)', shortLabel: 'PC', defaultSeats: 1, defaultPrice: 120000, prefix: 'PC' },
  { id: 'ps5', label: 'پلی‌استیشن ۵ (PS5)', shortLabel: 'PS5', defaultSeats: 4, defaultPrice: 400000, prefix: 'PS5' },
  { id: 'ps4', label: 'پلی‌استیشن ۴ (PS4)', shortLabel: 'PS4', defaultSeats: 4, defaultPrice: 280000, prefix: 'PS4' },
  { id: 'xbox_series', label: 'ایکس‌باکس Series X/S', shortLabel: 'Xbox', defaultSeats: 2, defaultPrice: 260000, prefix: 'XBX' },
  { id: 'vr', label: 'واقعیت مجازی / شبیه‌ساز', shortLabel: 'VR', defaultSeats: 1, defaultPrice: 350000, prefix: 'VR' },
  { id: 'other', label: 'سایر کنسول‌ها / میز بازی', shortLabel: 'سایر', defaultSeats: 4, defaultPrice: 200000, prefix: 'ST' },
];

export function SpaceAndStationManager({
  tenant,
  resources,
  services = [],
  terms,
  canUseCafePlanner,
  canUseGameNetPlanner,
  onGoToPlans,
  onUpdateTenantProfile,
  onSaveResource,
  onQuickAddService,
  onDeleteResource,
  onReplaceZoneTables,
  onRequestConfirm,
}: SpaceAndStationManagerProps) {
  const isCafe = terms.isCafeOrRestaurant;
  const isGameNet = terms.isGameNet;
  const verticalConfig = getVerticalResourceConfig(terms.vertical);

  // Quick generator state (Cafe)
  const existingIndoor = useMemo(
    () => resources.filter((r) => r.kind === 'table' || r.zone === 'indoor' || r.zone === 'outdoor').filter((r) => (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === 'indoor'),
    [resources],
  );
  const existingOutdoor = useMemo(
    () => resources.filter((r) => r.zone === 'outdoor'),
    [resources],
  );

  const [indoorGenCount, setIndoorGenCount] = useState(String(existingIndoor.length > 0 ? existingIndoor.length : 4));
  const [indoorGenSeats, setIndoorGenSeats] = useState(String(existingIndoor[0]?.seats ?? 4));
  const [outdoorGenCount, setOutdoorGenCount] = useState(String(existingOutdoor.length > 0 ? existingOutdoor.length : 2));
  const [outdoorGenSeats, setOutdoorGenSeats] = useState(String(existingOutdoor[0]?.seats ?? 2));

  // Add/Edit individual table or station state
  const [activeFormScope, setActiveFormScope] = useState<string | null>(null); // 'indoor' | 'outdoor' | GameDeviceType | 'generic'
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formHighlight, setFormHighlight] = useState(false);
  const editorFormRef = useRef<HTMLFormElement | null>(null);
  const focusFormBelowSticky = () => {
    setFormHighlight(true);
    window.setTimeout(() => {
      scrollElementBelowStickyChrome(editorFormRef.current, { focusInput: true, extraPadding: 18 });
    }, 60);
    window.setTimeout(() => setFormHighlight(false), 1400);
  };
  const [name, setName] = useState('');
  const [tableCode, setTableCode] = useState('');
  const [seats, setSeats] = useState('4');
  const [capacity, setCapacity] = useState('1');
  const [price, setPrice] = useState('150000');
  const [pricingBasis, setPricingBasis] = useState<'per_table' | 'per_person'>('per_table');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [bookingMode, setBookingMode] = useState<'online_and_walkin' | 'online_only'>('online_and_walkin');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [genericKind, setGenericKind] = useState<ResourceKind>(verticalConfig.defaultKind);
  const [useCustomKind, setUseCustomKind] = useState(false);
  const [customKindLabel, setCustomKindLabel] = useState('');
  const [customAmenityDraft, setCustomAmenityDraft] = useState('');
  const [quickServiceDraft, setQuickServiceDraft] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [depositPercent, setDepositPercent] = useState('0');
  const [freeCancelHours, setFreeCancelHours] = useState('0');
  const [noShowPenaltyPercent, setNoShowPenaltyPercent] = useState('0');

  // Batch generator state for GameNet devices
  const [deviceGenCount, setDeviceGenCount] = useState<Record<string, string>>({});

  const resetForm = () => {
    setActiveFormScope(null);
    setEditingId(null);
    setName('');
    setTableCode('');
    setSeats('4');
    setCapacity('1');
    setPrice('150000');
    setPricingBasis('per_table');
    setDiscountPercent('0');
    setDurationMinutes('90');
    setMinOrderAmount('');
    setBookingMode('online_and_walkin');
    setDescription('');
    setAmenities([]);
    setGenericKind(verticalConfig.defaultKind);
    setUseCustomKind(false);
    setCustomKindLabel('');
    setCustomAmenityDraft('');
    setQuickServiceDraft('');
    setSpecialty('');
    setServiceIds([]);
    setDepositPercent('0');
    setFreeCancelHours('0');
    setNoShowPenaltyPercent('0');
  };

  const openEditResource = (res: BookingResource, scope: string) => {
    setActiveFormScope(scope);
    setEditingId(res.id);
    setName(res.name);
    setTableCode(res.tableCode ?? '');
    setSeats(String(res.seats ?? res.capacity ?? 2));
    setCapacity(String(res.capacity ?? 1));
    setPrice(String(res.price ?? 0));
    setPricingBasis(res.pricingBasis === 'per_person' ? 'per_person' : 'per_table');
    setDiscountPercent(String(res.discountPercent ?? 0));
    setDurationMinutes(String(res.durationMinutes ?? (isGameNet ? 120 : 90)));
    setMinOrderAmount(res.minOrderAmount ? String(res.minOrderAmount) : '');
    setBookingMode(res.bookingMode ?? 'online_and_walkin');
    setDescription(res.description ?? '');
    setAmenities(res.amenities ?? []);
    setGenericKind(res.kind);
    setUseCustomKind(Boolean(res.customKindLabel?.trim()));
    setCustomKindLabel(res.customKindLabel ?? '');
    setCustomAmenityDraft('');
    setSpecialty(res.specialty ?? '');
    setServiceIds(res.serviceIds ?? []);
    setDepositPercent(String(res.depositPercent ?? 0));
    setFreeCancelHours(String(res.freeCancelHours ?? 0));
    setNoShowPenaltyPercent(String(res.noShowPenaltyPercent ?? 0));
    focusFormBelowSticky();
  };

  const openNewForCafeZone = (zone: SeatingZone) => {
    const countInZone = zone === 'outdoor' ? existingOutdoor.length : existingIndoor.length;
    setEditingId(null);
    setActiveFormScope(zone);
    setName(`میز ${zone === 'outdoor' ? 'فضای باز' : 'سالن'} ${toPersianDigits(countInZone + 1)}`);
    setTableCode(`${zone === 'outdoor' ? 'O' : 'I'}${countInZone + 1}`);
    setSeats(zone === 'outdoor' ? '2' : '4');
    setCapacity('1');
    setPrice('150000');
    setPricingBasis('per_table');
    setDiscountPercent('0');
    setDurationMinutes('90');
    setMinOrderAmount('');
    setBookingMode('online_and_walkin');
    setDescription('');
    setAmenities(zone === 'outdoor' ? ['فضای سبز'] : ['پریز برق']);
    focusFormBelowSticky();
  };

  const openNewForGameDevice = (device: GameDeviceType) => {
    const meta = GAME_DEVICE_META.find((d) => d.id === device) ?? GAME_DEVICE_META[0];
    const count = resources.filter((r) => r.deviceType === device).length;
    setEditingId(null);
    setActiveFormScope(device);
    setName(`${meta.shortLabel} شماره ${toPersianDigits(count + 1)}`);
    setTableCode(`${meta.prefix}-${count + 1}`);
    setSeats(String(meta.defaultSeats));
    setCapacity(device === 'pc' ? '1' : '1');
    setPrice(String(meta.defaultPrice));
    setPricingBasis(device === 'pc' ? 'per_person' : 'per_table');
    setDiscountPercent('0');
    setDurationMinutes('120');
    setMinOrderAmount('');
    setBookingMode('online_and_walkin');
    setDescription('');
    setAmenities(device === 'pc' ? ['مانیتور ۲۴۰ هرتز'] : ['۲ دسته اصلی']);
    focusFormBelowSticky();
  };

  const toggleAmenity = (tag: string) => {
    setAmenities((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleAddCustomAmenity = () => {
    const clean = customAmenityDraft.trim();
    if (!clean) return;
    setAmenities((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setCustomAmenityDraft('');
  };

  const toggleServiceId = (svcId: string) => {
    setServiceIds((prev) =>
      prev.includes(svcId) ? prev.filter((id) => id !== svcId) : [...prev, svcId],
    );
  };

  const liveCalc = computeResourcePricing({
    price: Number(price) || 0,
    pricingBasis,
    discountPercent: Number(discountPercent) || 0,
    seats: Number(seats) || 1,
  });

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    const seatsNum = Math.max(1, Math.min(20, parseInt(seats, 10) || 1));
    const capNum = Math.max(1, Math.min(50, parseInt(capacity, 10) || 1));
    const priceNum = Math.max(0, parseInt(price, 10) || 0);
    const discNum = Math.max(0, Math.min(90, parseInt(discountPercent, 10) || 0));
    const durNum = Math.max(15, Math.min(720, parseInt(durationMinutes, 10) || 90));
    const minOrderNum = minOrderAmount.trim() ? Math.max(0, parseInt(minOrderAmount, 10) || 0) : undefined;
    const depNum = Math.max(0, Math.min(100, parseInt(depositPercent, 10) || 0));
    const cancelHrsNum = Math.max(0, Math.min(168, parseInt(freeCancelHours, 10) || 0));
    const noShowNum = Math.max(0, Math.min(100, parseInt(noShowPenaltyPercent, 10) || 0));
    const existing = editingId ? resources.find((r) => r.id === editingId) : undefined;

    if (isCafe && (activeFormScope === 'indoor' || activeFormScope === 'outdoor')) {
      onSaveResource(tenant.id, {
        ...(editingId ? { id: editingId } : {}),
        name: name.trim(),
        kind: existing?.kind === 'room' ? 'room' : 'table',
        capacity: 1,
        zone: activeFormScope,
        seats: seatsNum,
        tableCode: tableCode.trim() || undefined,
        price: priceNum,
        pricingBasis,
        discountPercent: discNum,
        durationMinutes: durNum,
        minOrderAmount: minOrderNum,
        bookingMode,
        description: description.trim() || undefined,
        amenities: amenities.length > 0 ? amenities : undefined,
        depositPercent: depNum > 0 ? depNum : undefined,
        freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
        noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
        serviceIds: existing?.serviceIds,
        isActive: existing ? existing.isActive : true,
      });
      resetForm();
      return;
    }

    if (isGameNet && activeFormScope && activeFormScope !== 'generic') {
      const dev = activeFormScope as GameDeviceType;
      onSaveResource(tenant.id, {
        ...(editingId ? { id: editingId } : {}),
        name: name.trim(),
        kind: dev === 'ps5' || dev === 'ps4' || dev === 'vr' ? (existing?.kind ?? 'room') : 'system',
        deviceType: dev,
        capacity: capNum,
        seats: seatsNum,
        tableCode: tableCode.trim() || undefined,
        price: priceNum,
        pricingBasis,
        discountPercent: discNum,
        durationMinutes: durNum,
        bookingMode,
        description: description.trim() || undefined,
        amenities: amenities.length > 0 ? amenities : undefined,
        depositPercent: depNum > 0 ? depNum : undefined,
        freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
        noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
        serviceIds: existing?.serviceIds,
        isActive: existing ? existing.isActive : true,
      });
      resetForm();
      return;
    }

    const priceNumVertical =
      verticalConfig.supportsDedicatedPricing && price.trim() !== ''
        ? Math.max(0, parseInt(price, 10) || 0)
        : existing?.price;

    onSaveResource(tenant.id, {
      ...(editingId ? { id: editingId } : {}),
      name: name.trim(),
      specialty: specialty.trim() || undefined,
      kind: genericKind,
      customKindLabel: useCustomKind && customKindLabel.trim() ? customKindLabel.trim() : undefined,
      capacity: capNum,
      tableCode: tableCode.trim() || undefined,
      ...(verticalConfig.supportsSeats ? { seats: seatsNum } : {}),
      ...(verticalConfig.supportsDedicatedPricing
        ? {
            price: priceNumVertical && priceNumVertical > 0 ? priceNumVertical : undefined,
            pricingBasis,
            discountPercent: discNum > 0 ? discNum : undefined,
            durationMinutes: durNum,
          }
        : {}),
      bookingMode,
      description: description.trim() || undefined,
      amenities: amenities.length > 0 ? amenities : undefined,
      serviceIds: serviceIds.length > 0 ? serviceIds : undefined,
      depositPercent: depNum > 0 ? depNum : undefined,
      freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
      noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
      isActive: existing ? existing.isActive : true,
    });
    resetForm();
  };

  const renderItemEditorForm = (
    submitLabel: string,
    amenityChoices: string[],
    showMinOrder: boolean,
  ) => (
    <form
      ref={editorFormRef}
      onSubmit={handleSaveItem}
      className={`py-4 border-t border-slate-200 dark:border-slate-800 space-y-4 text-xs rounded-xl transition-all duration-300 scroll-mt-36 lg:scroll-mt-24 ${
        formHighlight
          ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70 bg-teal-50/40 dark:bg-blue-950/20 px-3 -mx-3'
          : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {editingId ? terms.editItemLabel : submitLabel}
        </span>
        <button
          type="button"
          onClick={resetForm}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>بستن فرم</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1 sm:col-span-2">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            {isCafe ? 'نام یا عنوان میز' : 'نام دستگاه / ایستگاه'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isCafe ? 'مثلاً میز کنار پنجره ۳' : 'مثلاً PS5 اتاق VIP'}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            کد کوتاه
          </label>
          <input
            type="text"
            value={tableCode}
            onChange={(e) => setTableCode(e.target.value)}
            placeholder={isCafe ? 'مثلاً I1 یا O2' : 'مثلاً PC-01'}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono-num text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            {isCafe ? 'تعداد نفرات میز' : 'تعداد نفر / دسته'}
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Pricing Basis + Price + Discount + Duration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            مبنای قیمت‌گذاری
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setPricingBasis('per_table')}
              className={`min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                pricingBasis === 'per_table'
                  ? 'bg-white dark:bg-slate-950 text-teal-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isCafe ? 'کل میز' : 'کل دستگاه'}
            </button>
            <button
              type="button"
              onClick={() => setPricingBasis('per_person')}
              className={`min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                pricingBasis === 'per_person'
                  ? 'bg-white dark:bg-slate-950 text-teal-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              هر نفر
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            قیمت رزرو ({pricingBasis === 'per_person' ? 'هر نفر / تومان' : isCafe ? 'کل میز / تومان' : 'کل دستگاه / تومان'})
          </label>
          <input
            type="number"
            min={0}
            step={5000}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            تخفیف (درصد)
          </label>
          <input
            type="number"
            min={0}
            max={90}
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            placeholder="مثلاً ۱۰"
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            مدت رزرو (دقیقه)
          </label>
          <input
            type="number"
            min={15}
            max={720}
            step={15}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Live pricing preview line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] py-2 border-y border-dashed border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
        <span>
          پیش‌نمایش مبلغ نهایی برای مشتری (
          {pricingBasis === 'per_person'
            ? `${toPersianDigits(liveCalc.seats)} نفر × ${formatPersianPrice(liveCalc.discountedUnitPrice)}`
            : `قیمت ثابت ${isCafe ? 'کل میز' : 'کل ایستگاه'}`}
          ):
        </span>
        <span className="font-extrabold text-teal-700 dark:text-blue-400 tabular-nums">
          {liveCalc.hasDiscount && (
            <span className="line-through text-slate-500 dark:text-slate-400 font-normal ml-2">
              {formatPersianPrice(liveCalc.baseTotal)}
            </span>
          )}
          {formatPersianPrice(liveCalc.finalTotal)}
          {liveCalc.hasDiscount ? ` (${toPersianDigits(liveCalc.discountPercent)}٪ تخفیف)` : ''}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {showMinOrder && (
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              حداقل سفارش (اختیاری / تومان)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="مثلاً ۲۰۰٬۰۰۰"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
        {!isCafe && (
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              تعداد دستگاه مشابه (ظرفیت همزمان)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            حالت رزروپذیری
          </label>
          <select
            value={bookingMode}
            onChange={(e) => setBookingMode(e.target.value as 'online_and_walkin' | 'online_only')}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          >
            <option value="online_and_walkin">رزرو آنلاین و حضوری</option>
            <option value="online_only">فقط رزرو آنلاین</option>
          </select>
        </div>
        <div className={`space-y-1 ${showMinOrder ? 'sm:col-span-2 lg:col-span-1' : 'sm:col-span-2 lg:col-span-1'}`}>
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            توضیحات (اختیاری)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isCafe ? 'مثلاً نزدیک شومینه، مناسب کار با لپ‌تاپ...' : 'مثلاً مشخصات سیستم یا بازی‌های نصب‌شده...'}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Quick Amenity Tags + Custom Inline Option */}
      <div className="space-y-2">
        <label className="block font-semibold text-slate-700 dark:text-slate-300">
          ویژگی‌ها و امکانات (اختیاری — برای نمایش به مشتری)
        </label>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set([...amenityChoices, ...amenities])).map((tag) => {
            const active = amenities.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleAmenity(tag)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                  active
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 border-teal-700 dark:border-blue-500'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600/60'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={customAmenityDraft}
            onChange={(e) => setCustomAmenityDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomAmenity();
              }
            }}
            placeholder="افزودن ویژگی دلخواه (مثلاً پارکینگ اختصاصی یا موزیک زنده)..."
            className="flex-1 min-w-[190px] min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-[11.5px] text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleAddCustomAmenity}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-teal-700/40 dark:border-blue-400/40 px-3 py-1 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/40 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن مورد جدید</span>
          </button>
        </div>
      </div>

      {/* Deposit & Cancellation / No-Show Policy */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span className="font-bold text-slate-800 dark:text-slate-200 flex-1 min-w-0">
            قوانین بیعانه، لغو و عدم حضور (اختیاری)
          </span>
          {(() => {
            const preview = computeDepositBreakdown(liveCalc.finalTotal, Number(depositPercent) || 0);
            if (!preview.hasDeposit) return null;
            return (
              <span className="text-[11px] font-semibold text-teal-700 dark:text-blue-400 tabular-nums shrink-0 whitespace-nowrap">
                بیعانه آنلاین: {formatPersianPrice(preview.depositAmount)}
                {preview.remainingAmount > 0 ? ` · باقی‌مانده در محل: ${formatPersianPrice(preview.remainingAmount)}` : ' (تسویه کامل)'}
              </span>
            );
          })()}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              درصد بیعانه (٪)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={depositPercent}
              onChange={(e) => setDepositPercent(e.target.value)}
              placeholder="مثلاً 30"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              ۰ = بدون بیعانه · ۱۰۰ = پرداخت کامل آنلاین
            </p>
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              مهلت لغو رایگان (ساعت قبل)
            </label>
            <input
              type="number"
              min={0}
              max={168}
              value={freeCancelHours}
              onChange={(e) => setFreeCancelHours(e.target.value)}
              placeholder="مثلاً 12"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              مثلاً ۱۲ یعنی تا ۱۲ ساعت قبل بدون جریمه
            </p>
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              جریمه لغو دیرهنگام / عدم حضور (٪)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={noShowPenaltyPercent}
              onChange={(e) => setNoShowPenaltyPercent(e.target.value)}
              placeholder="مثلاً 50"
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              درصد کسر از بیعانه یا مبلغ در صورت عدم حضور
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{editingId ? 'ذخیره تغییرات' : submitLabel}</span>
        </button>
        <button
          type="button"
          onClick={resetForm}
          className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          انصراف
        </button>
      </div>
    </form>
  );

  // 1) CAFE & RESTAURANT BUILDER
  if (isCafe) {
    const hasIndoor = tenant.seatingConfig?.hasIndoor ?? true;
    const hasOutdoor = tenant.seatingConfig?.hasOutdoor ?? false;

    const renderCafeZone = (zone: SeatingZone) => {
      const isOutdoor = zone === 'outdoor';
      const enabled = isOutdoor ? hasOutdoor : hasIndoor;
      const zoneTables = isOutdoor ? existingOutdoor : existingIndoor;
      const countVal = isOutdoor ? outdoorGenCount : indoorGenCount;
      const seatsVal = isOutdoor ? outdoorGenSeats : indoorGenSeats;
      const setCount = isOutdoor ? setOutdoorGenCount : setIndoorGenCount;
      const setSeatsGen = isOutdoor ? setOutdoorGenSeats : setIndoorGenSeats;
      const title = isOutdoor ? 'فضای باز (تراس / حیاط)' : 'فضای بسته (سالن داخلی)';
      const helper = isOutdoor
        ? 'تراس، حیاط یا روف‌گاردن را فعال کنید و میزها را با قیمت، تخفیف و تعداد نفر ثبت کنید.'
        : 'سالن اصلی و میزهای سرپوشیده را با ظرفیت، قیمت کل میز یا نفرمحور و توضیحات مدیریت کنید.';

      return (
        <section className="py-5 first:pt-0 last:pb-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <label className="inline-flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) =>
                    onUpdateTenantProfile({
                      ...tenant,
                      seatingConfig: {
                        hasIndoor: isOutdoor ? hasIndoor : e.target.checked,
                        hasOutdoor: isOutdoor ? e.target.checked : hasOutdoor,
                      },
                    })
                  }
                  className="accent-teal-600 w-4 h-4 cursor-pointer"
                />
                {isOutdoor ? (
                  <Trees className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <Home className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                )}
                <span>{title}</span>
                <FieldInfoPopover title={title} description={helper} />
              </label>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                {enabled ? `${toPersianDigits(zoneTables.length)} میز` : 'غیرفعال'}
              </span>
              {enabled && (
                <button
                  type="button"
                  onClick={() => openNewForCafeZone(zone)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز سالن داخلی'}</span>
                </button>
              )}
            </div>
          </div>

          {enabled && (
            <div className="space-y-4">
              {/* Quick batch generator */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end pb-3 border-b border-slate-200/80 dark:border-slate-800">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    ساخت سریع: تعداد میز در {isOutdoor ? 'فضای باز' : 'فضای بسته'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={countVal}
                    onChange={(e) => setCount(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    ظرفیت پیش‌فرض هر میز (نفر)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={seatsVal}
                    onChange={(e) => setSeatsGen(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!onReplaceZoneTables) return;
                    onReplaceZoneTables(
                      tenant.id,
                      zone,
                      Math.max(0, Math.min(30, parseInt(countVal, 10) || 0)),
                      Math.max(1, Math.min(20, parseInt(seatsVal, 10) || 2)),
                    );
                  }}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700 dark:hover:border-blue-400 px-3.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>اعمال چیدمان این فضا</span>
                </button>
              </div>

              {activeFormScope === zone &&
                renderItemEditorForm(
                  isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز فضای بسته',
                  CAFE_AMENITY_OPTIONS,
                  true,
                )}

              {/* Tables list with hairline dividers */}
              {zoneTables.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  هنوز میزی برای این فضا ثبت نشده است. از دکمه «{isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز سالن داخلی'}» یا ساخت سریع بالا استفاده کنید.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {zoneTables.map((tbl) => {
                    const pricing = computeResourcePricing({
                      price: tbl.price,
                      pricingBasis: tbl.pricingBasis,
                      discountPercent: tbl.discountPercent,
                      seats: tbl.seats ?? 2,
                    });
                    return (
                      <div
                        key={tbl.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {tbl.tableCode && (
                              <span className="font-mono-num text-[11px] font-bold text-teal-800 dark:text-blue-300">
                                {tbl.tableCode}
                              </span>
                            )}
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                              {tbl.name}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                              <Users className="w-3 h-3" />
                              {toPersianDigits(tbl.seats ?? 2)} نفره
                            </span>
                            {tbl.durationMinutes && (
                              <>
                                <span className="text-slate-500 dark:text-slate-400">·</span>
                                <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                                  {toPersianDigits(tbl.durationMinutes)} دقیقه
                                </span>
                              </>
                            )}
                            {!tbl.isActive && (
                              <span className="text-rose-600 dark:text-rose-400 font-bold">
                                (غیرفعال)
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                            {tbl.price && tbl.price > 0 ? (
                              <span>
                                {pricing.hasDiscount && (
                                  <span className="line-through text-slate-500 dark:text-slate-400 ml-1.5">
                                    {formatPersianPrice(pricing.unitPrice)}
                                  </span>
                                )}
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {formatPersianPrice(pricing.discountedUnitPrice)}
                                </strong>{' '}
                                {pricing.basis === 'per_person' ? 'به‌ازای هر نفر' : 'برای کل میز'}
                                {pricing.basis === 'per_person' && (
                                  <span className="text-teal-700 dark:text-blue-400 font-bold mr-1.5">
                                    (کل: {formatPersianPrice(pricing.finalTotal)})
                                  </span>
                                )}
                                {pricing.hasDiscount && (
                                  <span className="text-emerald-700 dark:text-emerald-400 font-bold mr-1.5">
                                    {toPersianDigits(pricing.discountPercent)}٪ تخفیف
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400">قیمت رزرو تعیین نشده (رایگان / استعلام در محل)</span>
                            )}
                            {tbl.minOrderAmount && tbl.minOrderAmount > 0 && (
                              <span>حداقل سفارش: {formatPersianPrice(tbl.minOrderAmount)}</span>
                            )}
                          </div>
                          {(tbl.description || (tbl.amenities && tbl.amenities.length > 0)) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {tbl.description}
                              {tbl.description && tbl.amenities?.length ? ' · ' : ''}
                              {tbl.amenities?.join('، ')}
                            </p>
                          )}
                          {(() => {
                            const policyText = formatPolicyShortSummary(tbl);
                            if (!policyText) return null;
                            return (
                              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                {policyText}
                              </p>
                            );
                          })()}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditResource(tbl, zone)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-teal-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>ویرایش</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveResource(tenant.id, { ...tbl, isActive: !tbl.isActive })}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            {tbl.isActive ? 'غیرفعال' : 'فعال'}
                          </button>
                          {onDeleteResource && (
                            <button
                              type="button"
                              aria-label={`حذف ${tbl.name}`}
                              onClick={() =>
                                onRequestConfirm({
                                  title: 'حذف میز',
                                  message: `آیا از حذف «${tbl.name}» مطمئن هستید؟`,
                                  confirmLabel: 'حذف میز',
                                  tone: 'danger',
                                  onConfirm: () => onDeleteResource(tbl.id),
                                })
                              }
                              className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      );
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              مدیریت فضا و میزها
            </h1>
            <FieldInfoPopover
              title="مدیریت فضا و میزها"
              description="ابتدا فضاهای فعال مجموعه را مشخص کنید، سپس میزها را با ظرفیت، مبنای قیمت (کل میز یا هر نفر)، تخفیف و توضیحات ثبت نمایید."
            />
          </div>
        </div>

        {!canUseCafePlanner && (
          <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 text-xs">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  قابلیت چیدمان حرفه‌ای فضای باز/بسته در پلن فعلی غیرفعال است
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-6 kk-prose-justify">
                  با ارتقا به پلن حرفه‌ای یا رشد، تفکیک فضای داخلی/بیرونی، قیمت‌گذاری نفرمحور یا کل میز و انتخاب تعاملی میز روی پروفایل فعال می‌شود.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToPlans}
              className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 px-4 py-2 font-bold cursor-pointer"
            >
              ارتقای پلن
            </button>
          </div>
        )}

        <div className="kk-surface rounded-2xl p-5 sm:p-6 divide-y divide-slate-200 dark:divide-slate-800">
          {renderCafeZone('indoor')}
          {renderCafeZone('outdoor')}
        </div>
      </div>
    );
  }

  // 2) GAMENET STATION & CONSOLE BUILDER
  if (isGameNet) {
    const enabledDevices: GameDeviceType[] = tenant.gameNetConfig?.enabledDevices ?? ['pc', 'ps5'];

    const toggleDevice = (devId: GameDeviceType) => {
      const next = enabledDevices.includes(devId)
        ? enabledDevices.filter((d) => d !== devId)
        : [...enabledDevices, devId];
      onUpdateTenantProfile({
        ...tenant,
        gameNetConfig: {
          enabledDevices: next,
          hasPc: next.includes('pc'),
          hasConsole: next.some((d) => d !== 'pc'),
        },
      });
    };

    const handleBatchGenerateDevice = (devId: GameDeviceType) => {
      const meta = GAME_DEVICE_META.find((d) => d.id === devId);
      if (!meta) return;
      const count = Math.max(1, Math.min(20, parseInt(deviceGenCount[devId] ?? '1', 10) || 1));
      const existingCount = resources.filter((r) => r.deviceType === devId).length;
      for (let i = 1; i <= count; i += 1) {
        onSaveResource(tenant.id, {
          name: `${meta.shortLabel} شماره ${toPersianDigits(existingCount + i)}`,
          tableCode: `${meta.prefix}-${existingCount + i}`,
          kind: devId === 'pc' ? 'system' : 'room',
          deviceType: devId,
          capacity: 1,
          seats: meta.defaultSeats,
          price: meta.defaultPrice,
          pricingBasis: devId === 'pc' ? 'per_person' : 'per_table',
          durationMinutes: 120,
          isActive: true,
        });
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            مدیریت کنسول‌ها، PC و ایستگاه‌های بازی
          </h1>
          <FieldInfoPopover
            title="مدیریت کنسول‌ها و ایستگاه‌ها"
            description="اول مشخص کنید چه کنسول‌هایی یا PC در مجموعه دارید، سپس تعداد، قیمت (کل دستگاه یا هر نفر)، تخفیف و مدت زمان هر کدام را جداگانه تنظیم کنید."
          />
        </div>

        {!canUseGameNetPlanner && (
          <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 text-xs">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  قابلیت مدیریت تفکیکی کنسول و PC در پلن فعلی غیرفعال است
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-6 kk-prose-justify">
                  برای فعال‌سازی مدیریت دسته‌ای دستگاه‌ها و قیمت‌گذاری مجزای هر کنسول، پلن خود را ارتقا دهید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToPlans}
              className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 px-4 py-2 font-bold cursor-pointer"
            >
              ارتقای پلن
            </button>
          </div>
        )}

        {/* Step 1: Device selector checklist */}
        <div className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            ۱. دستگاه‌های موجود در گیم‌نت را انتخاب کنید
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {GAME_DEVICE_META.map((dev) => {
              const checked = enabledDevices.includes(dev.id);
              return (
                <label
                  key={dev.id}
                  className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
                    checked
                      ? 'border-teal-700/60 dark:border-blue-400/60 bg-teal-50/70 dark:bg-blue-950/30 text-teal-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDevice(dev.id)}
                    className="accent-teal-600 w-4 h-4 shrink-0"
                  />
                  {dev.id === 'pc' ? (
                    <Monitor className="w-4 h-4 shrink-0" />
                  ) : (
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{dev.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Step 2: Per-device stations configuration */}
        <div className="kk-surface rounded-2xl p-5 sm:p-6 divide-y divide-slate-200 dark:divide-slate-800">
          {GAME_DEVICE_META.filter((d) => enabledDevices.includes(d.id)).map((dev) => {
            const devStations = resources.filter((r) => r.deviceType === dev.id);
            return (
              <section key={dev.id} className="py-5 first:pt-0 last:pb-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                      {dev.id === 'pc' ? (
                        <Monitor className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                      ) : (
                        <Gamepad2 className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                      )}
                      <span>{dev.label}</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {toPersianDigits(devStations.length)} ایستگاه ثبت‌شده
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={deviceGenCount[dev.id] ?? '1'}
                      onChange={(e) =>
                        setDeviceGenCount((prev) => ({ ...prev, [dev.id]: e.target.value }))
                      }
                      aria-label={`تعداد ${dev.shortLabel} جدید`}
                      className="w-16 min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-center text-xs font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleBatchGenerateDevice(dev.id)}
                      className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer whitespace-nowrap"
                    >
                      افزودن سریع تعدادی
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewForGameDevice(dev.id)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>افزودن {dev.shortLabel} با جزئیات</span>
                    </button>
                  </div>
                </div>

                {activeFormScope === dev.id &&
                  renderItemEditorForm(
                    `افزودن ایستگاه ${dev.shortLabel}`,
                    GAMENET_AMENITY_OPTIONS,
                    false,
                  )}

                {devStations.length > 0 && (
                  <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                    {devStations.map((st) => {
                      const pricing = computeResourcePricing({
                        price: st.price,
                        pricingBasis: st.pricingBasis,
                        discountPercent: st.discountPercent,
                        seats: st.seats ?? 1,
                      });
                      return (
                        <div
                          key={st.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {st.tableCode && (
                                <span className="font-mono-num text-[11px] font-bold text-teal-800 dark:text-blue-300">
                                  {st.tableCode}
                                </span>
                              )}
                              <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                                {st.name}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">·</span>
                              <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                                {toPersianDigits(st.seats ?? 1)} نفر · {toPersianDigits(st.durationMinutes ?? 120)} دقیقه
                              </span>
                            </div>
                            <div className="text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                              {st.price && st.price > 0 ? (
                                <>
                                  <strong className="text-slate-900 dark:text-slate-100">
                                    {formatPersianPrice(pricing.discountedUnitPrice)}
                                  </strong>{' '}
                                  {pricing.basis === 'per_person' ? 'به‌ازای هر نفر/دسته' : 'کل دستگاه'}
                                  {pricing.hasDiscount && (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-bold mr-1.5">
                                      ({toPersianDigits(pricing.discountPercent)}٪ تخفیف)
                                    </span>
                                  )}
                                </>
                              ) : (
                                'قیمت تعیین نشده'
                              )}
                            </div>
                            {(st.description || st.amenities?.length) && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {st.description}
                                {st.description && st.amenities?.length ? ' · ' : ''}
                                {st.amenities?.join('، ')}
                              </p>
                            )}
                            {(() => {
                              const policyText = formatPolicyShortSummary(st);
                              if (!policyText) return null;
                              return (
                                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                  {policyText}
                                </p>
                              );
                            })()}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditResource(st, dev.id)}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-teal-700 dark:text-blue-400 cursor-pointer"
                            >
                              ویرایش
                            </button>
                            <button
                              type="button"
                              onClick={() => onSaveResource(tenant.id, { ...st, isActive: !st.isActive })}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              {st.isActive ? 'غیرفعال' : 'فعال'}
                            </button>
                            {onDeleteResource && (
                              <button
                                type="button"
                                aria-label={`حذف ${st.name}`}
                                onClick={() =>
                                  onRequestConfirm({
                                    title: 'حذف ایستگاه بازی',
                                    message: `آیا از حذف «${st.name}» مطمئن هستید؟`,
                                    confirmLabel: 'حذف',
                                    tone: 'danger',
                                    onConfirm: () => onDeleteResource(st.id),
                                  })
                                }
                                className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // 3) VERTICAL-SPECIALIZED RESOURCE / SPECIALIST / BAY / CLINIC / COURT MANAGER
  const kindLabelMap = new Map(verticalConfig.kindOptions.map((opt) => [opt.value, opt.label]));
  const serviceNameMap = new Map(services.map((s) => [s.id, s.name]));

  const applyQuickPreset = (preset: (typeof verticalConfig.quickPresets)[number]) => {
    const sameKindCount = resources.filter((r) => r.kind === preset.kind).length;
    setEditingId(null);
    setActiveFormScope('generic');
    setName(`${preset.label} ${toPersianDigits(sameKindCount + 1)}`);
    setGenericKind(preset.kind);
    setSpecialty(preset.specialty);
    setTableCode(`${preset.codePrefix}-${sameKindCount + 1}`);
    setCapacity('1');
    setSeats(verticalConfig.supportsSeats ? '4' : '1');
    setAmenities(preset.amenities);
    setServiceIds([]);
    setDescription('');
    setDepositPercent('0');
    setFreeCancelHours('0');
    setNoShowPenaltyPercent('0');
    focusFormBelowSticky();
  };

  const kindFieldLabel =
    verticalConfig.vertical === 'clinic'
      ? 'نوع پزشک یا اتاق'
      : verticalConfig.vertical === 'barber_beauty'
        ? 'نوع متخصص یا کابین'
        : verticalConfig.vertical === 'mechanic'
          ? 'نوع جایگاه یا استادکار'
          : verticalConfig.vertical === 'sports_coworking'
            ? 'نوع فضا یا مربی'
            : 'نوع متخصص یا فضا';

  const unitShortLabel =
    verticalConfig.vertical === 'clinic'
      ? 'پزشک / اتاق'
      : verticalConfig.vertical === 'barber_beauty'
        ? 'متخصص / کابین'
        : verticalConfig.vertical === 'mechanic'
          ? 'جایگاه / استادکار'
          : verticalConfig.vertical === 'sports_coworking'
            ? 'فضا / زمین'
            : 'متخصص / فضا';

  const servicesLinkLabel =
    verticalConfig.vertical === 'clinic'
      ? 'خدمات قابل ارائه توسط این پزشک / اتاق (اختیاری)'
      : verticalConfig.vertical === 'barber_beauty'
        ? 'خدماتی که این متخصص یا کابین ارائه می‌دهد (اختیاری)'
        : verticalConfig.vertical === 'mechanic'
          ? 'سرویس‌های قابل انجام در این جایگاه (اختیاری)'
          : 'خدمات / سرویس‌های قابل ارائه (اختیاری)';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {verticalConfig.managerTitle}
          </h1>
          <FieldInfoPopover
            title={verticalConfig.managerTitle}
            description={verticalConfig.managerSubtitle}
          />
        </div>

        {verticalConfig.quickPresets.length > 0 && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
            {verticalConfig.quickPresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyQuickPreset(preset)}
                className="min-h-[38px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700 dark:hover:border-blue-400 px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                <span className="truncate">افزودن {preset.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        ref={editorFormRef}
        onSubmit={handleSaveItem}
        className={`kk-surface rounded-2xl p-5 sm:p-6 space-y-4 text-xs scroll-mt-36 lg:scroll-mt-24 transition-all duration-300 ${
          formHighlight
            ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70'
            : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {editingId ? `ویرایش ${unitShortLabel} انتخاب‌شده` : verticalConfig.addButtonLabel}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>لغو ویرایش</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1 sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.nameLabel}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={verticalConfig.namePlaceholder}
              onFocus={() => setActiveFormScope('generic')}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                {kindFieldLabel}
              </label>
              <button
                type="button"
                onClick={() => setUseCustomKind((prev) => !prev)}
                className="text-[10.5px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                {useCustomKind ? 'انتخاب از لیست' : '+ نوع دلخواه'}
              </button>
            </div>
            {useCustomKind ? (
              <input
                type="text"
                value={customKindLabel}
                onChange={(e) => setCustomKindLabel(e.target.value)}
                placeholder={
                  verticalConfig.vertical === 'clinic'
                    ? 'مثلاً جراح، روانشناس، اتاق لیزر...'
                    : 'عنوان دلخواه خود را بنویسید...'
                }
                className="w-full min-h-[40px] rounded-xl border border-teal-600/60 dark:border-blue-400/60 bg-white dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
              />
            ) : (
              <select
                value={genericKind}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    setUseCustomKind(true);
                    return;
                  }
                  setGenericKind(val as ResourceKind);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
              >
                {verticalConfig.kindOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                <option value="__custom__">+ افزودن نوع دلخواه (دستی)...</option>
              </select>
            )}
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.codeLabel}
            </label>
            <input
              type="text"
              value={tableCode}
              onChange={(e) => setTableCode(e.target.value)}
              placeholder={verticalConfig.codePlaceholder}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-mono-num text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.specialtyLabel}
            </label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder={verticalConfig.specialtyPlaceholder}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.capacityLabel}
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              {verticalConfig.capacityHelper}
            </p>
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              حالت رزروپذیری
            </label>
            <select
              value={bookingMode}
              onChange={(e) => setBookingMode(e.target.value as 'online_and_walkin' | 'online_only')}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
            >
              <option value="online_and_walkin">رزرو آنلاین و حضوری</option>
              <option value="online_only">فقط رزرو آنلاین</option>
            </select>
          </div>
        </div>

        {verticalConfig.supportsDedicatedPricing && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200">
              قیمت‌گذاری و ظرفیت نفرات فضا (اختیاری)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  {verticalConfig.seatsLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={seats}
                  onChange={(e) => setSeats(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 font-bold tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  مبنای قیمت‌گذاری
                </label>
                <select
                  value={pricingBasis}
                  onChange={(e) => setPricingBasis(e.target.value as 'per_table' | 'per_person')}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
                >
                  <option value="per_table">کل فضا / سانس</option>
                  <option value="per_person">به‌ازای هر نفر</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  تعرفه اختصاصی (تومان)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="۰ = استفاده از قیمت خدمت"
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  مدت پیش‌فرض (دقیقه)
                </label>
                <input
                  type="number"
                  min={15}
                  max={720}
                  step={15}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            توضیحات کوتاه (اختیاری)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={verticalConfig.descriptionPlaceholder}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          />
        </div>

        {(services.length > 0 || onQuickAddService) && (
          <div className="space-y-2">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {servicesLinkLabel}
            </label>
            {services.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {services.map((svc) => {
                  const checked = serviceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleServiceId(svc.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                        checked
                          ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 border-teal-700 dark:border-blue-500'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600/60'
                      }`}
                    >
                      {svc.name}
                    </button>
                  );
                })}
              </div>
            )}
            {onQuickAddService && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={quickServiceDraft}
                  onChange={(e) => setQuickServiceDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = quickServiceDraft.trim();
                      if (clean.length >= 2) {
                        onQuickAddService(clean);
                        setQuickServiceDraft('');
                      }
                    }
                  }}
                  placeholder="افزودن سریع یک خدمت جدید به لیست..."
                  className="flex-1 min-w-[190px] min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-[11.5px] text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = quickServiceDraft.trim();
                    if (clean.length >= 2) {
                      onQuickAddService(clean);
                      setQuickServiceDraft('');
                    }
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-teal-700/40 dark:border-blue-400/40 px-3 py-1 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/40 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>افزودن خدمت جدید</span>
                </button>
              </div>
            )}
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
              اگر موردی انتخاب نکنید، این {unitShortLabel} برای همه خدمات فعال خواهد بود.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            {verticalConfig.amenityLabel}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(new Set([...verticalConfig.amenityPresets, ...amenities])).map((tag) => {
              const active = amenities.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleAmenity(tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 border-teal-700 dark:border-blue-500'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600/60'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={customAmenityDraft}
              onChange={(e) => setCustomAmenityDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomAmenity();
                }
              }}
              placeholder="افزودن امکان یا شرط دلخواه (مثلاً پارکینگ یا ترجمه همزمان)..."
              className="flex-1 min-w-[190px] min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-[11.5px] text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddCustomAmenity}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-teal-700/40 dark:border-blue-400/40 px-3 py-1 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/40 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن مورد جدید</span>
            </button>
          </div>
        </div>

        {/* Stage 1 Deposit & Cancellation / No-Show Policy */}
        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="font-bold text-slate-800 dark:text-slate-200">
            قوانین اختصاصی بیعانه، لغو و عدم حضور (اختیاری)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                درصد بیعانه (٪)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                value={depositPercent}
                onChange={(e) => setDepositPercent(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
              />
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                ۰ یعنی استفاده از تنظیمات خود خدمت.
              </p>
            </div>
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                مهلت لغو رایگان (ساعت قبل)
              </label>
              <input
                type="number"
                min={0}
                max={168}
                value={freeCancelHours}
                onChange={(e) => setFreeCancelHours(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
              />
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                مثلاً ۱۲ ساعت قبل از شروع نوبت.
              </p>
            </div>
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                جریمه عدم حضور (٪)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                value={noShowPenaltyPercent}
                onChange={(e) => setNoShowPenaltyPercent(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 tabular-nums text-slate-900 dark:text-slate-100"
              />
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                درصد کسر در لغو دیرهنگام یا عدم حضور.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            onClick={() => setActiveFormScope('generic')}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 font-bold cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{editingId ? 'ذخیره تغییرات' : verticalConfig.addButtonLabel}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              انصراف
            </button>
          )}
        </div>
      </form>

      <div className="kk-surface rounded-2xl divide-y divide-slate-200 dark:divide-slate-800">
        {resources.length === 0 ? (
          <div className="p-6 text-xs text-slate-500 dark:text-slate-400">
            {verticalConfig.emptyText}
          </div>
        ) : (
          resources.map((res) => {
            const linkedNames = (res.serviceIds ?? [])
              .map((id) => serviceNameMap.get(id))
              .filter(Boolean) as string[];
            const policyText = formatPolicyShortSummary(res);
            return (
              <div key={res.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {res.tableCode && (
                      <span className="font-mono-num text-[11px] font-bold text-teal-800 dark:text-blue-300">
                        {res.tableCode}
                      </span>
                    )}
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {res.name}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({res.customKindLabel || kindLabelMap.get(res.kind) || res.kind})
                    </span>
                    {!res.isActive && (
                      <span className="text-rose-600 dark:text-rose-400 font-bold">(غیرفعال)</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {res.specialty && <span className="font-semibold text-teal-800 dark:text-teal-300">{res.specialty}</span>}
                    <span>ظرفیت همزمان: {toPersianDigits(res.capacity)}</span>
                    {res.seats && res.seats > 1 && <span>ظرفیت نفر: {toPersianDigits(res.seats)}</span>}
                    {res.price && res.price > 0 && (
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {formatPersianPrice(res.price)}
                      </span>
                    )}
                    {res.bookingMode === 'online_only' && (
                      <span className="text-amber-700 dark:text-amber-300">فقط آنلاین</span>
                    )}
                  </div>
                  {linkedNames.length > 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      خدمات مجاز: {linkedNames.join(' · ')}
                    </p>
                  )}
                  {(res.description || (res.amenities && res.amenities.length > 0)) && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {res.description}
                      {res.description && res.amenities?.length ? ' · ' : ''}
                      {res.amenities?.join('، ')}
                    </p>
                  )}
                  {policyText && (
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      {policyText}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditResource(res, 'generic')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-teal-700 dark:text-blue-400 cursor-pointer"
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveResource(tenant.id, { ...res, isActive: !res.isActive })}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {res.isActive ? 'غیرفعال' : 'فعال'}
                  </button>
                  {onDeleteResource && (
                    <button
                      type="button"
                      aria-label={`حذف ${res.name}`}
                      onClick={() =>
                        onRequestConfirm({
                          title: `حذف ${unitShortLabel}`,
                          message: `آیا از حذف «${res.name}» مطمئن هستید؟`,
                          confirmLabel: 'حذف',
                          tone: 'danger',
                          onConfirm: () => onDeleteResource(res.id),
                        })
                      }
                      className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
