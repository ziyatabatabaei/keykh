import { memo, RefObject } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartMultiSelect, SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FormattedPriceInput, NumericInput } from '@/src/components/ui/ValidatedInputs';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { ResourceQrLinkButton } from '@/src/components/tenant/ResourceQrLinkButton';
import type {
  BookingResource,
  PaymentAvailabilityMode,
  ResourceKind,
  ResourceServiceOverride,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';
import type { getVerticalResourceConfig } from '@/src/lib/terminology';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import {
  PAYMENT_AVAILABILITY_OPTIONS,
  resolveInPersonModeLabel,
} from '@/src/lib/bookingPricing';
import { ResourceServiceOverridesEditor } from '@/src/components/manager/ResourceServiceOverridesEditor';

interface SpaceVerticalResourceSectionProps {
  tenant: Tenant;
  resources: BookingResource[];
  services: ServiceItem[];
  verticalConfig: ReturnType<typeof getVerticalResourceConfig>;
  editorFormRef: RefObject<HTMLFormElement | null>;
  formHighlight: boolean;
  editingId: string | null;
  setActiveFormScope: (v: string | null) => void;
  name: string;
  setName: (v: string) => void;
  tableCode: string;
  setTableCode: (v: string) => void;
  genericKind: ResourceKind;
  setGenericKind: (v: ResourceKind) => void;
  useCustomKind: boolean;
  setUseCustomKind: (v: boolean) => void;
  customKindLabel: string;
  setCustomKindLabel: (v: string) => void;
  specialty: string;
  setSpecialty: (v: string) => void;
  capacity: string;
  setCapacity: (v: string) => void;
  seats: string;
  setSeats: (v: string) => void;
  price: string;
  setPrice: (v: string) => void;
  pricingBasis: 'per_table' | 'per_person';
  setPricingBasis: (v: 'per_table' | 'per_person') => void;
  durationMinutes: string;
  setDurationMinutes: (v: string) => void;
  bookingMode: 'online_and_walkin' | 'online_only';
  setBookingMode: (v: 'online_and_walkin' | 'online_only') => void;
  description: string;
  setDescription: (v: string) => void;
  serviceIds: string[];
  setServiceIds: (v: string[]) => void;
  amenities: string[];
  setAmenities: (v: string[] | ((prev: string[]) => string[])) => void;
  depositPercent: string;
  setDepositPercent: (v: string) => void;
  freeCancelHours: string;
  setFreeCancelHours: (v: string) => void;
  noShowPenaltyPercent: string;
  setNoShowPenaltyPercent: (v: string) => void;
  allowInPersonPayment: PaymentAvailabilityMode;
  setAllowInPersonPayment: (v: PaymentAvailabilityMode) => void;
  serviceOverrides: Record<string, ResourceServiceOverride>;
  setServiceOverrides: (next: Record<string, ResourceServiceOverride>) => void;
  onSaveItem: (e: React.FormEvent) => void;
  onResetForm: () => void;
  onApplyQuickPreset: (preset: ReturnType<typeof getVerticalResourceConfig>['quickPresets'][number]) => void;
  onOpenEditResource: (res: BookingResource, scope: string) => void;
  onQuickAddService?: (name: string) => void;
  onSaveResource: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onDeleteResource?: (resourceId: string) => void;
  onRequestConfirm: (state: ConfirmDialogState) => void;
}

export const SpaceVerticalResourceSection = memo(function SpaceVerticalResourceSection({
  tenant,
  resources,
  services,
  verticalConfig,
  editorFormRef,
  formHighlight,
  editingId,
  setActiveFormScope,
  name,
  setName,
  tableCode,
  setTableCode,
  genericKind,
  setGenericKind,
  useCustomKind,
  setUseCustomKind,
  customKindLabel,
  setCustomKindLabel,
  specialty,
  setSpecialty,
  capacity,
  setCapacity,
  seats,
  setSeats,
  price,
  setPrice,
  pricingBasis,
  setPricingBasis,
  durationMinutes,
  setDurationMinutes,
  bookingMode,
  setBookingMode,
  description,
  setDescription,
  serviceIds,
  setServiceIds,
  amenities,
  setAmenities,
  depositPercent,
  setDepositPercent,
  freeCancelHours,
  setFreeCancelHours,
  noShowPenaltyPercent,
  setNoShowPenaltyPercent,
  allowInPersonPayment,
  setAllowInPersonPayment,
  serviceOverrides,
  setServiceOverrides,
  onSaveItem,
  onResetForm,
  onApplyQuickPreset,
  onOpenEditResource,
  onQuickAddService,
  onSaveResource,
  onDeleteResource,
  onRequestConfirm,
}: SpaceVerticalResourceSectionProps) {
  const kindLabelMap = new Map(verticalConfig.kindOptions.map((opt) => [opt.value, opt.label]));
  const serviceNameMap = new Map(services.map((s) => [s.id, s.name]));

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
                onClick={() => onApplyQuickPreset(preset)}
                className="min-h-[38px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700 dark:hover:border-blue-400 px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                <span className="break-words">افزودن {preset.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        ref={editorFormRef}
        onSubmit={onSaveItem}
        className={`kk-surface rounded-2xl p-5 sm:p-6 space-y-4 text-xs scroll-mt-36 lg:scroll-mt-24 transition-all duration-300 ${
          formHighlight ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {editingId ? `ویرایش ${unitShortLabel} انتخاب‌شده` : verticalConfig.addButtonLabel}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={onResetForm}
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
              onFocus={() => setActiveFormScope('generic')}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {kindFieldLabel}
            </label>
            <SmartSelect
              value={useCustomKind ? '__custom__' : genericKind}
              title={kindFieldLabel}
              onChange={(val) => {
                if (val === '__custom__') {
                  setUseCustomKind(true);
                  return;
                }
                setUseCustomKind(false);
                setCustomKindLabel('');
                setGenericKind(val as ResourceKind);
              }}
              onCreateOption={(label) => {
                setCustomKindLabel(label);
                setUseCustomKind(true);
                return '__custom__';
              }}
              createButtonLabel="ثبت نوع"
              options={[
                ...verticalConfig.kindOptions.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                })),
                ...(useCustomKind && customKindLabel.trim()
                  ? [{ value: '__custom__', label: customKindLabel.trim(), hint: 'نوع سفارشی ثبت‌شده' }]
                  : []),
              ]}
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.codeLabel}
            </label>
            <input
              type="text"
              value={tableCode}
              onChange={(e) => setTableCode(e.target.value)}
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
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                {verticalConfig.capacityLabel}
              </label>
              <FieldInfoPopover
                title={verticalConfig.capacityLabel}
                description={verticalConfig.capacityHelper}
              />
            </div>
            <NumericInput
              min={1}
              max={50}
              value={capacity}
              onValueChange={(next) => setCapacity(next)}
              ariaLabel={verticalConfig.capacityLabel}
              suffix="ظرفیت"
            />
          </div>
          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              حالت رزروپذیری
            </label>
            <SmartSelect
              value={bookingMode}
              title="حالت رزروپذیری"
              onChange={(val) =>
                setBookingMode(val as 'online_and_walkin' | 'online_only')
              }
              options={[
                { value: 'online_and_walkin', label: 'رزرو آنلاین و حضوری' },
                { value: 'online_only', label: 'فقط رزرو آنلاین' },
              ]}
            />
          </div>
        </div>

        {verticalConfig.supportsDedicatedPricing && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200">
              قیمت‌گذاری و ظرفیت نفرات فضا (اختیاری)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
              <NumericInput
                label={verticalConfig.seatsLabel}
                min={1}
                max={20}
                value={seats}
                onValueChange={(next) => setSeats(next)}
                suffix="نفر"
              />
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  مبنای قیمت‌گذاری
                </label>
                <SmartSelect
                  value={pricingBasis}
                  title="مبنای قیمت‌گذاری"
                  onChange={(val) =>
                    setPricingBasis(val as 'per_table' | 'per_person')
                  }
                  options={[
                    { value: 'per_table', label: 'کل فضا / سانس' },
                    { value: 'per_person', label: 'به‌ازای هر نفر' },
                  ]}
                />
              </div>
              <FormattedPriceInput
                label="تعرفه اختصاصی (تومان)"
                value={price}
                onValueChange={(digits) => setPrice(digits)}
                min={0}
              />
              <NumericInput
                label="مدت پیش‌فرض (دقیقه)"
                min={15}
                max={720}
                value={durationMinutes}
                onValueChange={(next) => setDurationMinutes(next)}
                suffix="دقیقه"
              />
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
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(services.length > 0 || onQuickAddService) && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  {servicesLinkLabel}
                </label>
                <FieldInfoPopover
                  title={servicesLinkLabel}
                  description={`اگر موردی انتخاب نکنید، این ${unitShortLabel} برای همه خدمات فعال خواهد بود. همچنین می‌توانید مستقیماً از داخل لیست، خدمت جدید اضافه کنید.`}
                />
              </div>
              <SmartMultiSelect
                values={serviceIds}
                onChange={setServiceIds}
                title={servicesLinkLabel}
                emptySummary={`همه خدمات (${unitShortLabel} آزاد)`}
                options={services.map((svc) => ({
                  value: svc.id,
                  label: svc.name,
                  hint: `${toPersianDigits(svc.durationMinutes)} دقیقه`,
                }))}
                onCreateOption={
                  onQuickAddService
                    ? (clean) => {
                        onQuickAddService(clean);
                      }
                    : undefined
                }
                createButtonLabel="افزودن خدمت"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              {verticalConfig.amenityLabel}
            </label>
            <SmartMultiSelect
              values={amenities}
              onChange={(vals) => setAmenities(vals)}
              title={verticalConfig.amenityLabel}
              emptySummary="انتخاب امکانات یا افزودن شرط دلخواه..."
              options={Array.from(new Set([...verticalConfig.amenityPresets, ...amenities])).map(
                (tag) => ({
                  value: tag,
                  label: tag,
                }),
              )}
              onCreateOption={(clean) => {
                if (!amenities.includes(clean)) {
                  setAmenities((prev) => [...prev, clean]);
                }
                return clean;
              }}
              createButtonLabel="افزودن"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="font-bold text-slate-800 dark:text-slate-200">
            قوانین اختصاصی بیعانه، لغو و عدم حضور (اختیاری)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <NumericInput
              label="درصد بیعانه (٪)"
              min={0}
              max={100}
              value={depositPercent}
              onValueChange={(next) => setDepositPercent(next)}
              suffix="٪"
              helperText="۰ یعنی استفاده از تنظیمات خود خدمت."
            />
            <NumericInput
              label="مهلت لغو رایگان (ساعت قبل)"
              min={0}
              max={168}
              value={freeCancelHours}
              onValueChange={(next) => setFreeCancelHours(next)}
              suffix="ساعت"
              helperText="مثلاً ۱۲ ساعت قبل از شروع نوبت."
            />
            <NumericInput
              label="جریمه عدم حضور (٪)"
              min={0}
              max={100}
              value={noShowPenaltyPercent}
              onValueChange={(next) => setNoShowPenaltyPercent(next)}
              suffix="٪"
              helperText="درصد کسر در لغو دیرهنگام یا عدم حضور."
            />
          </div>
          <div className="space-y-1 max-w-sm">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              وضعیت پرداخت حضوری برای این {unitShortLabel}
            </label>
            <SmartSelect
              value={allowInPersonPayment}
              title={`پرداخت حضوری ${unitShortLabel}`}
              onChange={(val) => setAllowInPersonPayment(val as PaymentAvailabilityMode)}
              options={PAYMENT_AVAILABILITY_OPTIONS}
            />
          </div>
        </div>

        <ResourceServiceOverridesEditor
          services={services}
          selectedServiceIds={serviceIds}
          overrides={serviceOverrides}
          onChange={setServiceOverrides}
        />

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
              onClick={onResetForm}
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
                  {(res.allowInPersonPayment === 'enabled' || res.allowInPersonPayment === 'disabled') && (
                    <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {resolveInPersonModeLabel(res.allowInPersonPayment)}
                    </p>
                  )}
                  {res.serviceOverrides && Object.keys(res.serviceOverrides).length > 0 && (
                    <p className="text-[11px] font-semibold text-teal-800 dark:text-blue-300 tabular-nums">
                      دارای {toPersianDigits(Object.keys(res.serviceOverrides).length)} تعرفه/تنظیم اختصاصی خدمت
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <ResourceQrLinkButton
                    tenantName={tenant.name}
                    tenantSlug={tenant.slug}
                    resourceId={res.id}
                    resourceName={res.name}
                  />
                  <button
                    type="button"
                    onClick={() => onOpenEditResource(res, 'generic')}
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
});
