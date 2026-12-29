import { memo } from 'react';
import { CreditCard } from 'lucide-react';
import { BookingResource, ServiceItem } from '@/src/types/contracts';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatCountdownMmSs } from '@/src/lib/paymentReceipt';
import { SlideToConfirm } from '@/src/components/ui/SlideToConfirm';

interface TenantPaymentGatewayBoxProps {
  holdExpiresAt: number | null;
  holdRemainingMs: number;
  holdDurationMs: number;
  resolvedAccentHex: string;
  isLiveBackend: boolean;
  nounLabel: string;
  itemSingularLabel: string;
  selectedResource: BookingResource | null;
  selectedService: ServiceItem;
  selectedDate: string;
  selectedSlotStartTime: string;
  activePricing: {
    basis: 'per_person' | 'per_table';
    discountedUnitPrice: number;
    seats: number;
  } | null;
  depositBreakdown: {
    hasDeposit: boolean;
    depositPercent: number;
    remainingAmount: number;
  };
  effectiveBookingPrice: number;
  onlineChargeAmount: number;
  activeFreeCancelHours: number;
  activeNoShowPenaltyPercent: number;
  paymentError: string;
  isMobileViewport: boolean;
  onPaymentAction: (outcome: 'success' | 'verifying' | 'fail' | 'cancel') => void;
}

export const TenantPaymentGatewayBox = memo(function TenantPaymentGatewayBox({
  holdExpiresAt,
  holdRemainingMs,
  holdDurationMs,
  resolvedAccentHex,
  isLiveBackend,
  nounLabel,
  itemSingularLabel,
  selectedResource,
  selectedService,
  selectedDate,
  selectedSlotStartTime,
  activePricing,
  depositBreakdown,
  effectiveBookingPrice,
  onlineChargeAmount,
  activeFreeCancelHours,
  activeNoShowPenaltyPercent,
  paymentError,
  isMobileViewport,
  onPaymentAction,
}: TenantPaymentGatewayBoxProps) {
  return (
    <div className="relative space-y-4 lg:overflow-y-auto kk-scrollbar-none min-h-0">
      {/* Subtle Hold Countdown Halo top-edge drain */}
      {holdExpiresAt !== null && (
        <div className="space-y-1">
          <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
            <div
              className="kk-hold-halo-bar h-full rounded-full"
              style={{
                backgroundColor: holdRemainingMs < 60000 ? '#f59e0b' : resolvedAccentHex,
                transform: `scaleX(${Math.max(0.02, Math.min(1, holdRemainingMs / holdDurationMs))})`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            <span>مهلت نگهداری موقت زمان انتخاب‌شده</span>
            <span
              className="font-mono-num"
              style={{ color: holdRemainingMs < 60000 ? '#d97706' : resolvedAccentHex }}
            >
              {formatCountdownMmSs(holdRemainingMs)}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-slate-900 dark:text-slate-50">
        <CreditCard className="w-5 h-5 shrink-0" style={{ color: resolvedAccentHex }} />
        <h2 className="text-lg font-bold">
          {isLiveBackend ? `پرداخت آنلاین ${nounLabel}` : 'پیش‌پرداخت آنلاین (شبیه‌ساز پیش‌نمایش)'}
        </h2>
      </div>

      <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
        این کسب‌وکار در پلن خود پیش‌پرداخت آنلاین را فعال دارد.
        {isLiveBackend
          ? ' پس از پرداخت در درگاه بانکی و بازگشت به سایت، رسید دیجیتال شما به‌صورت خودکار چاپ می‌شود.'
          : ' در محیط پیش‌نمایش، می‌توانید مسیر رفت و برگشت از درگاه را با گزینه‌های زیر تست کنید:'}
      </p>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">{itemSingularLabel}</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {selectedResource ? selectedResource.name : selectedService.name}
          </span>
        </div>
        {activePricing && (
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">مبنای محاسبه</span>
            <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
              {activePricing.basis === 'per_person'
                ? `${formatPersianPrice(activePricing.discountedUnitPrice)} × ${toPersianDigits(activePricing.seats)} نفر`
                : 'کل میز / دستگاه'}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">زمان</span>
          <span className="font-mono-num text-slate-900 dark:text-slate-100">
            {toPersianDigits(selectedSlotStartTime)} · {formatJalaliDate(selectedDate)}
          </span>
        </div>
        <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <span className="text-slate-700 dark:text-slate-300 font-semibold">
            {depositBreakdown.hasDeposit ? 'مبلغ کل' : 'مبلغ قابل پرداخت'}
          </span>
          <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatPersianPrice(effectiveBookingPrice)}
          </span>
        </div>
        {depositBreakdown.hasDeposit && (
          <>
            <div className="flex justify-between tabular-nums">
              <span className="text-slate-700 dark:text-slate-200 font-semibold">
                بیعانه قابل پرداخت آنلاین ({toPersianDigits(depositBreakdown.depositPercent)}٪)
              </span>
              <span className="font-extrabold" style={{ color: resolvedAccentHex }}>
                {formatPersianPrice(onlineChargeAmount)}
              </span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-slate-500 dark:text-slate-400">باقی‌مانده در محل</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {formatPersianPrice(depositBreakdown.remainingAmount)}
              </span>
            </div>
          </>
        )}
        {activeFreeCancelHours > 0 && (
          <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            لغو رایگان تا {toPersianDigits(activeFreeCancelHours)} ساعت قبل
            {activeNoShowPenaltyPercent > 0
              ? ` · جریمه لغو دیرهنگام / عدم حضور: ${toPersianDigits(activeNoShowPenaltyPercent)}٪`
              : ''}
          </div>
        )}
      </div>

      {paymentError && (
        <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3 text-xs text-rose-700 dark:text-rose-300">
          {paymentError}
        </div>
      )}

      <div className="space-y-2.5">
        {isMobileViewport ? (
          <SlideToConfirm
            label={
              isLiveBackend
                ? 'برای انتقال به درگاه بکشید'
                : 'برای پرداخت موفق آزمایشی بکشید'
            }
            confirmedLabel="در حال صدور رسید..."
            accentHex={resolvedAccentHex}
            onConfirm={() => onPaymentAction('success')}
          />
        ) : (
          <button
            type="button"
            onClick={() => onPaymentAction('success')}
            className="kk-press w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {isLiveBackend ? 'ادامه و پرداخت آنلاین' : 'شبیه‌سازی بازگشت موفق از درگاه'}
          </button>
        )}

        {!isLiveBackend && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPaymentAction('verifying')}
              className="kk-press rounded-xl border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 py-2 text-[11px] font-bold transition-colors cursor-pointer"
            >
              تست «در انتظار تایید»
            </button>
            <button
              type="button"
              onClick={() => onPaymentAction('fail')}
              className="kk-press rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 py-2 text-[11px] font-bold transition-colors cursor-pointer"
            >
              تست «ناموفق درگاه»
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onPaymentAction('cancel')}
          className="w-full rounded-lg py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          انصراف و بازگشت
        </button>
      </div>
    </div>
  );
});
