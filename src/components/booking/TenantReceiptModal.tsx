import { CSSProperties, lazy, memo, Suspense } from 'react';
import { QrCode, X } from 'lucide-react';
import { Appointment, ThemePresetId, Tenant } from '@/src/types/contracts';
import type { PaymentReceiptState } from '@/src/lib/paymentReceipt';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';

const TenantQrPosterCard = lazy(() =>
  import('@/src/components/tenant/TenantQrPosterCard').then((m) => ({
    default: m.TenantQrPosterCard,
  })),
);
const ReceiptFlipPass = lazy(() =>
  import('@/src/components/booking/ReceiptFlipPass').then((m) => ({
    default: m.ReceiptFlipPass,
  })),
);

interface TenantReceiptModalProps {
  tenant: Tenant;
  categoryName?: string;
  fallbackPreset?: ThemePresetId;
  qrPosterEnabled: boolean;
  showQrModal: boolean;
  onCloseQrModal: () => void;
  isReceiptPopupOpen: boolean;
  onCloseReceiptPopup: () => void;
  receiptState: PaymentReceiptState;
  confirmedAppointment: Appointment | null;
  gatewayMeta?: {
    authority?: string;
    refId?: string;
    gatewayName?: string;
    trackingCode?: string;
  };
  holdRemainingMs: number;
  resolvedAccentHex: string;
  accentBtnStyle: CSSProperties;
  softThemeBtnStyle: CSSProperties;
  resourceLabel: string;
  confirmedTitle?: string;
  bookAnotherLabel?: string;
  offlineCalendarEnabled: boolean;
  smsReminderEnabled: boolean;
  onConfirmServerVerify?: () => void;
  onRetryPayment?: () => void;
  onOpenCustomerPanel?: () => void;
}

export const TenantReceiptModal = memo(function TenantReceiptModal({
  tenant,
  categoryName,
  fallbackPreset,
  qrPosterEnabled,
  showQrModal,
  onCloseQrModal,
  isReceiptPopupOpen,
  onCloseReceiptPopup,
  receiptState,
  confirmedAppointment,
  gatewayMeta,
  holdRemainingMs,
  resolvedAccentHex,
  accentBtnStyle,
  softThemeBtnStyle,
  resourceLabel,
  confirmedTitle,
  bookAnotherLabel,
  offlineCalendarEnabled,
  smsReminderEnabled,
  onConfirmServerVerify,
  onRetryPayment,
  onOpenCustomerPanel,
}: TenantReceiptModalProps) {
  return (
    <>
      <MotionPortalModal
        isOpen={showQrModal && qrPosterEnabled}
        onClose={onCloseQrModal}
        ariaLabel={`کد QR صفحه ${tenant.name}`}
        backdropClassName="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-lg rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50 min-w-0">
            <QrCode className="w-4 h-4 shrink-0" style={{ color: resolvedAccentHex }} />
            <span className="break-words leading-snug">کد QR صفحه رزرو {tenant.name}</span>
          </div>
          <button
            type="button"
            onClick={onCloseQrModal}
            aria-label="بستن"
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <Suspense fallback={null}>
          <TenantQrPosterCard
            tenant={tenant}
            categoryName={categoryName}
            fallbackPreset={fallbackPreset}
            isFeatureEnabled={qrPosterEnabled}
            compact
          />
        </Suspense>
      </MotionPortalModal>

      <MotionPortalModal
        isOpen={isReceiptPopupOpen}
        onClose={onCloseReceiptPopup}
        ariaLabel={confirmedTitle || 'نتیجه رزرو'}
        backdropClassName="kk-modal-backdrop fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-slate-950/72 backdrop-blur-xs overscroll-contain touch-none"
        panelClassName={`kk-receipt-aura-frame relative w-full max-w-md max-h-[92dvh] ${
          receiptState === 'gateway_verifying'
            ? 'is-verifying'
            : receiptState === 'gateway_failed'
              ? 'is-failed'
              : 'is-success'
        }`}
      >
        <div className="kk-receipt-aura-inner relative w-full max-h-[calc(92dvh-6px)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 space-y-2 kk-scrollbar-none">
          <div className="kk-receipt-sheen" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {receiptState === 'gateway_verifying'
                ? 'استعلام وضعیت پرداخت'
                : receiptState === 'gateway_failed'
                  ? 'نتیجه تراکنش درگاه'
                  : 'رسید دیجیتال رزرو'}
            </span>
            <button
              type="button"
              onClick={onCloseReceiptPopup}
              aria-label="بستن پنجره رسید"
              className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <Suspense fallback={<div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
            <ReceiptFlipPass
              appointment={confirmedAppointment}
              tenant={tenant}
              receiptState={receiptState}
              gatewayMeta={gatewayMeta}
              holdRemainingMs={holdRemainingMs}
              accentHex={resolvedAccentHex}
              accentBtnStyle={accentBtnStyle}
              softThemeBtnStyle={softThemeBtnStyle}
              resourceLabel={resourceLabel}
              confirmedTitle={confirmedTitle}
              bookAnotherLabel={bookAnotherLabel}
              offlineCalendarEnabled={offlineCalendarEnabled}
              smsReminderEnabled={smsReminderEnabled}
              onConfirmServerVerify={onConfirmServerVerify}
              onRetryPayment={onRetryPayment}
              onOpenCustomerPanel={onOpenCustomerPanel}
              onArchiveOrClose={onCloseReceiptPopup}
            />
          </Suspense>
        </div>
      </MotionPortalModal>
    </>
  );
});
