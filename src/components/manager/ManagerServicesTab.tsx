import { lazy, memo, Suspense, useRef, useState } from 'react';
import { ChevronDown, Layers, Plus, Trash2 } from 'lucide-react';
import {
  PaymentAvailabilityMode,
  PlanLimits,
  ServiceIntakeField,
  ServiceItem,
  SubscriptionPlan,
} from '@/src/types/contracts';
import { formatLimitValue } from '@/src/lib/access';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { computeDepositBreakdown, formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import {
  PAYMENT_AVAILABILITY_OPTIONS,
  resolveInPersonModeLabel,
} from '@/src/lib/bookingPricing';
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FormattedPriceInput, NumericInput } from '@/src/components/ui/ValidatedInputs';

const ServicePrepAndGoldenHourFields = lazy(() =>
  import('@/src/components/manager/ServicePrepAndGoldenHourFields').then((m) => ({
    default: m.ServicePrepAndGoldenHourFields,
  })),
);

interface ManagerServicesTabProps {
  mode: 'full' | 'spaces-extra';
  tenantId: string;
  tenantServices: ServiceItem[];
  usage: {
    plan?: SubscriptionPlan;
    limits: PlanLimits;
    servicesUsed: number;
    canAddService: boolean;
  };
  terms: {
    itemSingular: string;
    noun: string;
    editItemLabel: string;
    addItemLabel: string;
    isCafeOrRestaurant: boolean;
    isGameNet: boolean;
  };
  servicesTabLabel: string;
  spacesTabLabel: string;
  onGoToPlans: () => void;
  onAddService: (tenantId: string, service: Omit<ServiceItem, 'id' | 'tenantId'>) => void;
  onUpdateService: (service: ServiceItem) => void;
  onDeleteService: (serviceId: string) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const ManagerServicesTab = memo(function ManagerServicesTab({
  mode,
  tenantId,
  tenantServices,
  usage,
  terms,
  servicesTabLabel,
  spacesTabLabel,
  onGoToPlans,
  onAddService,
  onUpdateService,
  onDeleteService,
  setConfirmDialog,
}: ManagerServicesTabProps) {
  const serviceFormRef = useRef<HTMLFormElement | null>(null);
  const [serviceFormHighlight, setServiceFormHighlight] = useState(false);
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcDuration, setSvcDuration] = useState('45');
  const [svcDurationNote, setSvcDurationNote] = useState('');
  const [svcPrice, setSvcPrice] = useState('350000');
  const [svcDepositPercent, setSvcDepositPercent] = useState('0');
  const [svcFreeCancelHours, setSvcFreeCancelHours] = useState('0');
  const [svcNoShowPenaltyPercent, setSvcNoShowPenaltyPercent] = useState('0');
  const [svcPrepNote, setSvcPrepNote] = useState('');
  const [svcIsGoldenHour, setSvcIsGoldenHour] = useState(false);
  const [svcGoldenDiscount, setSvcGoldenDiscount] = useState('20');
  const [svcGoldenStart, setSvcGoldenStart] = useState('12:00');
  const [svcGoldenEnd, setSvcGoldenEnd] = useState('15:00');
  const [svcIntakeFields, setSvcIntakeFields] = useState<ServiceIntakeField[]>([]);
  const [svcAllowInPerson, setSvcAllowInPerson] = useState<PaymentAvailabilityMode>('inherit');
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [showExtraPackages, setShowExtraPackages] = useState(false);

  const resetForm = () => {
    setEditingSvcId(null);
    setSvcName('');
    setSvcDesc('');
    setSvcDuration('45');
    setSvcDurationNote('');
    setSvcPrice('350000');
    setSvcDepositPercent('0');
    setSvcFreeCancelHours('0');
    setSvcNoShowPenaltyPercent('0');
    setSvcPrepNote('');
    setSvcIsGoldenHour(false);
    setSvcGoldenDiscount('20');
    setSvcGoldenStart('12:00');
    setSvcGoldenEnd('15:00');
    setSvcIntakeFields([]);
    setSvcAllowInPerson('inherit');
  };

  const startEditService = (svc: ServiceItem) => {
    setEditingSvcId(svc.id);
    setSvcName(svc.name);
    setSvcDesc(svc.description);
    setSvcDuration(String(svc.durationMinutes));
    setSvcDurationNote(svc.durationNote ?? '');
    setSvcPrice(String(svc.price));
    setSvcDepositPercent(String(svc.depositPercent ?? 0));
    setSvcFreeCancelHours(String(svc.freeCancelHours ?? 0));
    setSvcNoShowPenaltyPercent(String(svc.noShowPenaltyPercent ?? 0));
    setSvcPrepNote(svc.preparationNote ?? '');
    setSvcIsGoldenHour(Boolean(svc.isGoldenHour));
    setSvcGoldenDiscount(String(svc.goldenHourDiscountPercent ?? 20));
    setSvcGoldenStart(svc.goldenHourStartTime ?? '12:00');
    setSvcGoldenEnd(svc.goldenHourEndTime ?? '15:00');
    setSvcIntakeFields(svc.intakeFields ?? []);
    setSvcAllowInPerson(svc.allowInPersonPayment ?? 'inherit');
    setServiceFormHighlight(true);
    window.setTimeout(() => {
      scrollElementBelowStickyChrome(serviceFormRef.current, { focusInput: true, extraPadding: 18 });
    }, 60);
    window.setTimeout(() => setServiceFormHighlight(false), 1400);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    const duration = Math.max(15, Math.min(720, parseInt(svcDuration, 10) || 45));
    const price = Math.max(0, parseInt(svcPrice, 10) || 0);
    const durationNoteClean = svcDurationNote.trim() || undefined;
    const depNum = Math.max(0, Math.min(100, Math.round(parseFloat(svcDepositPercent) || 0)));
    const freeHrsNum = Math.max(0, Math.min(168, Math.round(parseFloat(svcFreeCancelHours) || 0)));
    const penNum = Math.max(0, Math.min(100, Math.round(parseFloat(svcNoShowPenaltyPercent) || 0)));
    const ghDisc = Math.max(1, Math.min(90, Math.round(parseFloat(svcGoldenDiscount) || 20)));
    const policyFields = {
      depositPercent: depNum > 0 ? depNum : undefined,
      freeCancelHours: freeHrsNum > 0 ? freeHrsNum : undefined,
      noShowPenaltyPercent: penNum > 0 ? penNum : undefined,
      preparationNote: svcPrepNote.trim() || undefined,
      isGoldenHour: svcIsGoldenHour || undefined,
      goldenHourDiscountPercent: svcIsGoldenHour ? ghDisc : undefined,
      goldenHourStartTime: svcIsGoldenHour ? svcGoldenStart : undefined,
      goldenHourEndTime: svcIsGoldenHour ? svcGoldenEnd : undefined,
      intakeFields: svcIntakeFields.length > 0 ? svcIntakeFields : undefined,
      allowInPersonPayment: svcAllowInPerson === 'inherit' ? undefined : svcAllowInPerson,
    };

    if (editingSvcId) {
      const existing = tenantServices.find((s) => s.id === editingSvcId);
      if (existing) {
        onUpdateService({
          ...existing,
          name: svcName.trim(),
          description: svcDesc.trim(),
          durationMinutes: duration,
          durationNote: durationNoteClean,
          price,
          ...policyFields,
        });
      }
      resetForm();
    } else {
      if (!usage.canAddService) return;
      onAddService(tenantId, {
        name: svcName.trim(),
        description: svcDesc.trim() || 'خدمت تخصصی با رزرو آنلاین',
        durationMinutes: duration,
        durationNote: durationNoteClean,
        price,
        ...policyFields,
        isActive: true,
      });
      resetForm();
    }
  };

  const renderServicePolicyFields = () => {
    const previewPrice = Math.max(0, parseInt(svcPrice, 10) || 0);
    const previewDep = Math.max(0, Math.min(100, Math.round(parseFloat(svcDepositPercent) || 0)));
    const breakdown = computeDepositBreakdown(previewPrice, previewDep);
    return (
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
          قوانین بیعانه، لغو و عدم حضور (No-Show)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <NumericInput
            label="درصد بیعانه (٪)"
            min={0}
            max={100}
            value={svcDepositPercent}
            onValueChange={(next) => setSvcDepositPercent(next)}
            suffix="٪"
            helperText="۰ یعنی بدون بیعانه؛ ۳۰ یعنی ۳۰٪ آنلاین هنگام رزرو."
          />
          <NumericInput
            label="مهلت لغو رایگان (ساعت قبل)"
            min={0}
            max={168}
            value={svcFreeCancelHours}
            onValueChange={(next) => setSvcFreeCancelHours(next)}
            suffix="ساعت"
            helperText="تا چند ساعت قبل از نوبت، لغو بدون جریمه است."
          />
          <NumericInput
            label="جریمه لغو دیرهنگام / عدم حضور (٪)"
            min={0}
            max={100}
            value={svcNoShowPenaltyPercent}
            onValueChange={(next) => setSvcNoShowPenaltyPercent(next)}
            suffix="٪"
            helperText="درصد کسرشده از بیعانه در صورت لغو دیرهنگام یا عدم حضور."
          />
        </div>
        {breakdown.hasDeposit && previewPrice > 0 && (
          <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 tabular-nums">
            پیش‌نمایش پرداخت: بیعانه آنلاین {formatPersianPrice(breakdown.depositAmount)} · باقی‌مانده در محل{' '}
            {formatPersianPrice(breakdown.remainingAmount)}
          </p>
        )}
        <div className="space-y-1 max-w-sm">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            وضعیت پرداخت حضوری برای این {terms.itemSingular}
          </label>
          <SmartSelect
            value={svcAllowInPerson}
            title="وضعیت پرداخت حضوری خدمت"
            onChange={(val) => setSvcAllowInPerson(val as PaymentAvailabilityMode)}
            options={PAYMENT_AVAILABILITY_OPTIONS}
          />
          {breakdown.hasDeposit && previewPrice > 0 && (
            <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
              به‌دلیل داشتن بیعانه، پرداخت حضوری برای مبلغ بیعانه به‌صورت خودکار غیرفعال می‌شود.
            </p>
          )}
        </div>
        <Suspense fallback={<div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />}>
          <ServicePrepAndGoldenHourFields
            preparationNote={svcPrepNote}
            onPreparationNoteChange={setSvcPrepNote}
            isGoldenHour={svcIsGoldenHour}
            onIsGoldenHourChange={setSvcIsGoldenHour}
            goldenHourDiscountPercent={svcGoldenDiscount}
            onGoldenHourDiscountPercentChange={setSvcGoldenDiscount}
            goldenHourStartTime={svcGoldenStart}
            onGoldenHourStartTimeChange={setSvcGoldenStart}
            goldenHourEndTime={svcGoldenEnd}
            onGoldenHourEndTimeChange={setSvcGoldenEnd}
            intakeFields={svcIntakeFields}
            onIntakeFieldsChange={setSvcIntakeFields}
          />
        </Suspense>
      </div>
    );
  };

  if (mode === 'spaces-extra') {
    return (
      <section className="kk-surface rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExtraPackages((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-50 flex flex-wrap items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              <span>{servicesTabLabel} (اختیاری)</span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {toPersianDigits(tenantServices.length)} مورد
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {terms.isCafeOrRestaurant
                ? 'میزهای تعریف‌شده بالا به‌صورت مستقیم و با نقشه دوبعدی قابل رزرو هستند. اگر پکیج ویژه (مثل تولد یا جلسه گروهی) دارید اینجا ثبت کنید.'
                : 'ایستگاه‌ها و کنسول‌های بالا مستقیم قابل رزرو هستند. پکیج‌های ویژه یا تورنمنت را می‌توانید اینجا تعریف کنید.'}
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform ${
              showExtraPackages ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showExtraPackages && (
          <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>سهمیه ثبت {terms.itemSingular}: {toPersianDigits(usage.servicesUsed)} از {formatLimitValue(usage.limits.maxServices)}</span>
            </div>

            {!usage.canAddService && !editingSvcId && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                <span className="flex-1 min-w-0 leading-6">سقف تعداد {terms.itemSingular} در پلن «{usage.plan?.name}» پر شده است.</span>
                <button
                  type="button"
                  onClick={onGoToPlans}
                  className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-lg bg-amber-700 text-white px-3 py-1.5 font-semibold cursor-pointer"
                >
                  ارتقای پلن
                </button>
              </div>
            )}

            <form
              ref={serviceFormRef}
              onSubmit={handleSaveService}
              className={`space-y-3.5 scroll-mt-36 lg:scroll-mt-24 rounded-xl transition-all duration-300 ${
                serviceFormHighlight
                  ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70 bg-teal-50/40 dark:bg-blue-950/20 p-3 -mx-3'
                  : ''
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {editingSvcId ? terms.editItemLabel : terms.addItemLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    نام {terms.itemSingular}
                  </label>
                  <input
                    type="text"
                    value={svcName}
                    onChange={(e) => setSvcName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    عنوان نمایش‌داده‌شده به مشتری هنگام انتخاب.
                  </p>
                </div>
                <NumericInput
                  label="مدت زمان (دقیقه)"
                  min={15}
                  max={720}
                  value={svcDuration}
                  onValueChange={(next) => setSvcDuration(next)}
                  suffix="دقیقه"
                  helperText="بازه زمانی اشغال‌شده در تقویم نوبت‌دهی."
                />
                <FormattedPriceInput
                  label="قیمت (تومان)"
                  min={0}
                  value={svcPrice}
                  onValueChange={(digits) => setSvcPrice(digits)}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  توضیح کوتاه {terms.itemSingular}
                </label>
                <input
                  type="text"
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              {renderServicePolicyFields()}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={!editingSvcId && !usage.canAddService}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingSvcId ? 'ذخیره ویرایش' : `ثبت ${terms.itemSingular}`}</span>
                </button>
                {editingSvcId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    انصراف
                  </button>
                )}
              </div>
            </form>

            {tenantServices.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {tenantServices.map((svc) => {
                  const policySummary = formatPolicyShortSummary(svc);
                  return (
                    <div
                      key={svc.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {svc.name}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{svc.description}</p>
                        <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {toPersianDigits(svc.durationMinutes)} دقیقه · {formatPersianPrice(svc.price)}
                        </div>
                        {policySummary && (
                          <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                            {policySummary}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditService(svc)}
                          className="kk-press rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: `حذف ${terms.itemSingular}`,
                              message: `آیا از حذف «${svc.name}» مطمئن هستید؟`,
                              confirmLabel: 'حذف',
                              tone: 'danger',
                              onConfirm: () => onDeleteService(svc.id),
                            })
                          }
                          aria-label={`حذف ${terms.itemSingular}`}
                          className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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
  }

  return (
    <div className="space-y-6 kk-tab-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            {servicesTabLabel}
          </h1>
          {(terms.isCafeOrRestaurant || terms.isGameNet) && (
            <FieldInfoPopover
              title={servicesTabLabel}
              description={`برای مدیریت تک‌تک میزها یا کنسول‌ها (قیمت هر نفر یا کل میز و فضاهای باز/بسته) از تب «${spacesTabLabel}» استفاده کنید.`}
            />
          )}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          استفاده‌شده: {toPersianDigits(usage.servicesUsed)} از {formatLimitValue(usage.limits.maxServices)}
        </span>
      </div>

      {!usage.canAddService && !editingSvcId && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <span className="flex-1 min-w-0 leading-6">
            سقف تعداد {terms.itemSingular} در پلن «{usage.plan?.name}» پر شده است. برای افزودن مورد جدید، پلن خود را ارتقا دهید یا یکی از موارد قبلی را حذف کنید.
          </span>
          <button
            type="button"
            onClick={onGoToPlans}
            className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-lg bg-amber-700 text-white px-3.5 py-1.5 font-semibold cursor-pointer"
          >
            ارتقای پلن
          </button>
        </div>
      )}

      <form
        ref={serviceFormRef}
        onSubmit={handleSaveService}
        className={`kk-surface rounded-2xl p-6 space-y-4 scroll-mt-36 lg:scroll-mt-24 transition-all duration-300 ${
          serviceFormHighlight
            ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70'
            : ''
        }`}
      >
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {editingSvcId ? terms.editItemLabel : terms.addItemLabel}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              نام {terms.itemSingular}
            </label>
            <input
              type="text"
              value={svcName}
              onChange={(e) => setSvcName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              در کارت انتخاب مشتری و فاکتور نوبت نمایش داده می‌شود.
            </p>
          </div>
          <NumericInput
            label="مدت زمان انجام (دقیقه)"
            min={15}
            max={720}
            value={svcDuration}
            onValueChange={(next) => setSvcDuration(next)}
            suffix="دقیقه"
            helperText="بین ۱۵ تا ۷۲۰ دقیقه برای رزرو اسلات."
          />
          <FormattedPriceInput
            label="قیمت کل (تومان)"
            min={0}
            value={svcPrice}
            onValueChange={(digits) => setSvcPrice(digits)}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            توضیح کوتاه {terms.itemSingular}
          </label>
          <input
            type="text"
            value={svcDesc}
            onChange={(e) => setSvcDesc(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            توضیح زمان‌بندی (اختیاری)
          </label>
          <input
            type="text"
            value={svcDurationNote}
            onChange={(e) => setSvcDurationNote(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            این یادداشت مستقیماً زیر نام {terms.itemSingular} و در پنل {terms.noun} به مشتری نمایش داده می‌شود.
          </p>
        </div>
        {renderServicePolicyFields()}
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={!editingSvcId && !usage.canAddService}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>{editingSvcId ? 'ذخیره ویرایش' : `ثبت ${terms.itemSingular}`}</span>
          </button>
          {editingSvcId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              انصراف
            </button>
          )}
        </div>
      </form>

      <div className="kk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        {tenantServices.map((svc) => {
          const policySummary = formatPolicyShortSummary(svc);
          return (
            <div
              key={svc.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {svc.name}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{svc.description}</p>
                {svc.durationNote && (
                  <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                    یادداشت زمان‌بندی: {svc.durationNote}
                  </p>
                )}
                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {toPersianDigits(svc.durationMinutes)} دقیقه · {formatPersianPrice(svc.price)}
                </div>
                {svc.isGoldenHour && (svc.goldenHourDiscountPercent ?? 0) > 0 && (
                  <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    ساعت طلایی: {toPersianDigits(svc.goldenHourDiscountPercent ?? 0)}٪ تخفیف (
                    {toPersianDigits(svc.goldenHourStartTime ?? '۱۲:۰۰')} تا{' '}
                    {toPersianDigits(svc.goldenHourEndTime ?? '۱۵:۰۰')})
                  </div>
                )}
                {svc.preparationNote && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 break-words">
                    آمادگی پیش از مراجعه: {svc.preparationNote}
                  </div>
                )}
                {policySummary && (
                  <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                    {policySummary}
                  </div>
                )}
                {svc.allowInPersonPayment && svc.allowInPersonPayment !== 'inherit' && (
                  <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {resolveInPersonModeLabel(svc.allowInPersonPayment)}
                  </div>
                )}
                {(svc.intakeFields?.length ?? 0) > 0 && (
                  <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    پرسشنامه پیش از نوبت: {toPersianDigits(svc.intakeFields?.length ?? 0)} سوال (متصل به پاسپورت خدمت)
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditService(svc)}
                  className="kk-press rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ویرایش
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: `حذف ${terms.itemSingular}`,
                      message: `آیا از حذف «${svc.name}» مطمئن هستید؟`,
                      confirmLabel: 'حذف',
                      tone: 'danger',
                      onConfirm: () => onDeleteService(svc.id),
                    })
                  }
                  aria-label={`حذف ${terms.itemSingular}`}
                  className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
