import { memo, RefObject } from 'react';
import { Check, X } from 'lucide-react';
import { SmartMultiSelect, SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FormattedPriceInput, NumericInput } from '@/src/components/ui/ValidatedInputs';
import type { GameDeviceType, PaymentAvailabilityMode } from '@/src/types/contracts';
import {
  type CategoryTerms,
  computeResourcePricing,
} from '@/src/lib/terminology';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { computeDepositBreakdown } from '@/src/lib/bookingPolicy';
import { PAYMENT_AVAILABILITY_OPTIONS } from '@/src/lib/bookingPricing';

export const CAFE_AMENITY_OPTIONS = [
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

export const GAMENET_AMENITY_OPTIONS = [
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

export interface SpaceItemEditorFormProps {
  editorFormRef: RefObject<HTMLFormElement | null>;
  formHighlight: boolean;
  isCafe: boolean;
  editingId: string | null;
  terms: CategoryTerms;
  submitLabel: string;
  amenityChoices: string[];
  showMinOrder: boolean;
  name: string;
  setName: (v: string) => void;
  tableCode: string;
  setTableCode: (v: string) => void;
  seats: string;
  setSeats: (v: string) => void;
  capacity: string;
  setCapacity: (v: string) => void;
  price: string;
  setPrice: (v: string) => void;
  pricingBasis: 'per_table' | 'per_person';
  setPricingBasis: (v: 'per_table' | 'per_person') => void;
  discountPercent: string;
  setDiscountPercent: (v: string) => void;
  durationMinutes: string;
  setDurationMinutes: (v: string) => void;
  minOrderAmount: string;
  setMinOrderAmount: (v: string) => void;
  bookingMode: 'online_and_walkin' | 'online_only';
  setBookingMode: (v: 'online_and_walkin' | 'online_only') => void;
  description: string;
  setDescription: (v: string) => void;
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
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export const SpaceItemEditorForm = memo(function SpaceItemEditorForm({
  editorFormRef,
  formHighlight,
  isCafe,
  editingId,
  terms,
  submitLabel,
  amenityChoices,
  showMinOrder,
  name,
  setName,
  tableCode,
  setTableCode,
  seats,
  setSeats,
  capacity,
  setCapacity,
  price,
  setPrice,
  pricingBasis,
  setPricingBasis,
  discountPercent,
  setDiscountPercent,
  durationMinutes,
  setDurationMinutes,
  minOrderAmount,
  setMinOrderAmount,
  bookingMode,
  setBookingMode,
  description,
  setDescription,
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
  onSubmit,
  onCancel,
}: SpaceItemEditorFormProps) {
  const liveCalc = computeResourcePricing({
    price: Number(price) || 0,
    pricingBasis,
    discountPercent: Number(discountPercent) || 0,
    seats: Number(seats) || 1,
  });

  return (
    <form
      ref={editorFormRef}
      onSubmit={onSubmit}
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
          onClick={onCancel}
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
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono-num text-slate-900 dark:text-slate-100"
          />
        </div>
        <NumericInput
          label={isCafe ? 'تعداد نفرات میز' : 'تعداد نفر / دسته'}
          min={1}
          max={20}
          value={seats}
          onValueChange={(next) => setSeats(next)}
          suffix="نفر"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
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

        <FormattedPriceInput
          label={`قیمت رزرو (${pricingBasis === 'per_person' ? 'هر نفر / تومان' : isCafe ? 'کل میز / تومان' : 'کل دستگاه / تومان'})`}
          value={price}
          onValueChange={(digits) => setPrice(digits)}
          min={0}
        />

        <NumericInput
          label="تخفیف (درصد)"
          min={0}
          max={90}
          value={discountPercent}
          onValueChange={(next) => setDiscountPercent(next)}
          suffix="٪"
        />

        <NumericInput
          label="مدت رزرو (دقیقه)"
          min={15}
          max={720}
          value={durationMinutes}
          onValueChange={(next) => setDurationMinutes(next)}
          suffix="دقیقه"
        />
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {showMinOrder && (
          <FormattedPriceInput
            label="حداقل سفارش (اختیاری / تومان)"
            value={minOrderAmount}
            onValueChange={(digits) => setMinOrderAmount(digits)}
            min={0}
            allowZeroFreeLabel={false}
          />
        )}
        {!isCafe && (
          <NumericInput
            label="تعداد دستگاه مشابه (ظرفیت همزمان)"
            min={1}
            max={50}
            value={capacity}
            onValueChange={(next) => setCapacity(next)}
            suffix="دستگاه"
          />
        )}
        <div className="space-y-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            حالت رزروپذیری
          </label>
          <SmartSelect
            value={bookingMode}
            onChange={(val) => setBookingMode(val as 'online_and_walkin' | 'online_only')}
            title="حالت رزروپذیری"
            options={[
              { value: 'online_and_walkin', label: 'رزرو آنلاین و حضوری' },
              { value: 'online_only', label: 'فقط رزرو آنلاین' },
            ]}
          />
        </div>
        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            توضیحات (اختیاری)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block font-semibold text-slate-700 dark:text-slate-300">
          ویژگی‌ها و امکانات (اختیاری — برای نمایش به مشتری)
        </label>
        <SmartMultiSelect
          values={amenities}
          onChange={(vals) => setAmenities(vals)}
          title="ویژگی‌ها و امکانات"
          emptySummary="انتخاب امکانات یا افزودن مورد جدید..."
          options={Array.from(new Set([...amenityChoices, ...amenities])).map((tag) => ({
            value: tag,
            label: tag,
          }))}
          onCreateOption={(clean) => {
            if (!amenities.includes(clean)) {
              setAmenities((prev) => [...prev, clean]);
            }
            return clean;
          }}
          createButtonLabel="افزودن"
        />
      </div>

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
          <NumericInput
            label="درصد بیعانه (٪)"
            min={0}
            max={100}
            value={depositPercent}
            onValueChange={(next) => setDepositPercent(next)}
            suffix="٪"
            helperText="۰ = بدون بیعانه · ۱۰۰ = پرداخت کامل آنلاین"
          />
          <NumericInput
            label="مهلت لغو رایگان (ساعت قبل)"
            min={0}
            max={168}
            value={freeCancelHours}
            onValueChange={(next) => setFreeCancelHours(next)}
            suffix="ساعت"
            helperText="مثلاً ۱۲ یعنی تا ۱۲ ساعت قبل بدون جریمه"
          />
          <NumericInput
            label="جریمه لغو دیرهنگام / عدم حضور (٪)"
            min={0}
            max={100}
            value={noShowPenaltyPercent}
            onValueChange={(next) => setNoShowPenaltyPercent(next)}
            suffix="٪"
            helperText="درصد کسر از بیعانه یا مبلغ در صورت عدم حضور"
          />
        </div>
        <div className="space-y-1 max-w-sm">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            وضعیت پرداخت حضوری
          </label>
          <SmartSelect
            value={allowInPersonPayment}
            title="وضعیت پرداخت حضوری"
            onChange={(val) => setAllowInPersonPayment(val as PaymentAvailabilityMode)}
            options={PAYMENT_AVAILABILITY_OPTIONS}
          />
          {Number(depositPercent) > 0 && liveCalc.finalTotal > 0 && (
            <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
              به‌دلیل داشتن بیعانه، پرداخت حضوری برای بیعانه قفل است.
            </p>
          )}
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
          onClick={onCancel}
          className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          انصراف
        </button>
      </div>
    </form>
  );
});
