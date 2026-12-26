import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  Archive,
  CalendarPlus,
  ExternalLink,
  Loader2,
  MapPin,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { Appointment, Tenant } from '@/src/types/contracts';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import {
  formatCountdownMmSs,
  getReceiptStateCopy,
  type PaymentReceiptState,
} from '@/src/lib/paymentReceipt';
import { ConfirmationBurstEmblem } from '@/src/components/ConfirmationBurstTicket';
import { LiquidCopyButton } from '@/src/components/LiquidCopyButton';
import { QrCodeSvg } from '@/src/components/QrCodeSvg';
import { m } from '@/src/components/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_MODAL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

interface ReceiptFlipPassProps {
  /** Confirmed or pending appointment record (null allowed during failed/verifying gateway callback) */
  appointment?: Appointment | null;
  tenant?: Tenant;
  receiptState: PaymentReceiptState;
  /** Optional gateway metadata returned from server/callback URL */
  gatewayMeta?: {
    authority?: string;
    refId?: string;
    gatewayName?: string;
    trackingCode?: string;
  };
  /** Remaining slot hold ms (used on gateway_failed or gateway_verifying) */
  holdRemainingMs?: number;
  accentHex?: string;
  accentBtnStyle?: CSSProperties;
  softThemeBtnStyle?: CSSProperties;
  resourceLabel?: string;
  confirmedTitle?: string;
  bookAnotherLabel?: string;
  offlineCalendarEnabled?: boolean;
  smsReminderEnabled?: boolean;
  onRetryPayment?: () => void;
  onConfirmServerVerify?: () => void;
  onArchiveOrClose: () => void;
}

/** Deterministic crisp SVG barcode derived strictly from the tracking code */
function ReceiptBarcode({ code }: { code: string }) {
  const bars = useMemo(() => {
    const seed = (code || 'KEYKHALIE').trim();
    const out: Array<{ x: number; w: number }> = [];
    let cursor = 2;
    for (let i = 0; i < 42; i += 1) {
      const ch = seed.charCodeAt(i % seed.length);
      const val = (ch * 17 + i * 31) % 7;
      const w = val === 0 ? 3 : val <= 2 ? 2 : 1;
      const gap = (ch + i) % 3 === 0 ? 2.5 : 1.5;
      if (cursor + w > 196) break;
      out.push({ x: cursor, w });
      cursor += w + gap;
    }
    return out;
  }, [code]);

  return (
    <svg
      viewBox="0 0 200 32"
      className="w-full max-w-[200px] h-7 mx-auto text-slate-800 dark:text-slate-200"
      aria-hidden="true"
    >
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.w} height={32} fill="currentColor" rx={0.4} />
      ))}
    </svg>
  );
}

/**
 * Decoupled Thermal Printer Rollout + 3D Flippable Digital Pass.
 * Works identically for:
 *  - Immediate booking confirmations & sandbox simulated payments
 *  - Real server payment-gateway redirect callbacks (verifying / verified / failed)
 *  - Reopened receipts from Customer Panel history
 */
export function ReceiptFlipPass({
  appointment,
  tenant,
  receiptState,
  gatewayMeta,
  holdRemainingMs = 0,
  accentHex = '#0f766e',
  accentBtnStyle,
  softThemeBtnStyle,
  resourceLabel = 'متخصص / فضا',
  confirmedTitle,
  bookAnotherLabel = 'رزرو نوبت جدید',
  offlineCalendarEnabled = true,
  smsReminderEnabled = false,
  onRetryPayment,
  onConfirmServerVerify,
  onArchiveOrClose,
}: ReceiptFlipPassProps) {
  const [printCycle, setPrintCycle] = useState(0);
  const [isPrinting, setIsPrinting] = useState(true);
  const [flipped, setFlipped] = useState(false);

  const stateCopy = getReceiptStateCopy(receiptState);
  const trackingCode = appointment?.trackingCode || gatewayMeta?.trackingCode || '';
  const refId = gatewayMeta?.refId || '';
  const shareUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://keykhalie.ir';
    const slug = tenant?.slug ? `/${tenant.slug}` : '';
    return trackingCode
      ? `${base}${slug}?receipt=${encodeURIComponent(trackingCode)}`
      : `${base}${slug}`;
  }, [tenant?.slug, trackingCode]);

  useEffect(() => {
    setFlipped(false);
    setIsPrinting(true);
    const timer = window.setTimeout(() => {
      setIsPrinting(false);
    }, 820);
    return () => window.clearTimeout(timer);
  }, [receiptState, printCycle, trackingCode]);

  const handleReprint = () => {
    playUiSound('switch', { pan: 0.1 });
    setFlipped(false);
    setPrintCycle((c) => c + 1);
  };

  const handleFlipToggle = () => {
    playUiSound('switch', { pan: flipped ? 0.18 : -0.18 });
    setFlipped((f) => !f);
  };

  const isSuccessLike =
    receiptState === 'sandbox_paid' ||
    receiptState === 'gateway_verified' ||
    receiptState === 'pay_at_venue';

  const toneBadgeClass =
    stateCopy.tone === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50'
      : stateCopy.tone === 'amber'
        ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/45'
        : stateCopy.tone === 'rose'
          ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/45'
          : 'text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80';

  return (
    <div className="space-y-3 text-right">
      {/* Sleek recessed thermal printer slot header */}
      <div className="space-y-1.5 px-1">
        <div
          aria-hidden="true"
          className="relative mx-auto h-3.5 w-[92%] rounded-full bg-slate-900 dark:bg-slate-950 border border-slate-700/70 shadow-inner overflow-hidden"
        >
          <div className="absolute inset-x-3 bottom-1 h-[3px] rounded-full bg-slate-700/80 dark:bg-slate-800" />
          {isPrinting && (
            <m.div
              key={`slot-${printCycle}`}
              initial={{ x: '100%' }}
              animate={{ x: '-100%' }}
              transition={{ duration: 0.78, ease: KK_EASE_OUT }}
              className="absolute inset-y-0 w-1/2 rounded-full opacity-80"
              style={{
                background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
              }}
            />
          )}
        </div>
        <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-500 dark:text-slate-400 px-2">
          <span className="inline-flex items-center gap-1.5">
            {receiptState === 'gateway_verifying' ? (
              <Loader2 className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
            ) : isPrinting ? (
              <Printer className="w-3 h-3" style={{ color: accentHex }} />
            ) : null}
            <span>
              {receiptState === 'gateway_verifying'
                ? 'در انتظار استعلام درگاه'
                : isPrinting
                  ? 'در حال چاپ رسید...'
                  : receiptState === 'gateway_failed'
                    ? 'گزارش تراکنش'
                    : 'رسید آماده است'}
            </span>
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${toneBadgeClass}`}>
            {stateCopy.badgeLabel}
          </span>
        </div>
      </div>

      {/* 3D Flip Pass Container emerging smoothly out of the printer slot */}
      <m.div
        key={`${receiptState}-${printCycle}`}
        initial={{ opacity: 0.35, y: -26, clipPath: 'inset(0 0 82% 0)' }}
        animate={{
          opacity: 1,
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          transition: { duration: 0.72, ease: KK_EASE_OUT },
        }}
        className="kk-pass-flip-scene"
      >
        <div
          className={`kk-pass-flip-inner ${flipped && isSuccessLike ? 'is-flipped' : ''}`}
        >
          {/* FRONT FACE: Thermal Receipt */}
          <div className="kk-pass-face relative rounded-t-md bg-white dark:bg-slate-900 border-x border-t border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden">
            {/* Brand top rule */}
            <div
              className="h-1 w-full"
              style={{
                backgroundColor:
                  receiptState === 'gateway_failed'
                    ? '#e11d48'
                    : receiptState === 'gateway_verifying'
                      ? '#f59e0b'
                      : accentHex,
              }}
              aria-hidden="true"
            />

            <div className="p-4 space-y-3">
              {/* Emblem + title */}
              <div className="text-center space-y-2">
                {receiptState === 'gateway_verifying' ? (
                  <div className="mx-auto w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 flex items-center justify-center">
                    <Loader2 className="w-7 h-7 text-amber-600 dark:text-amber-400 animate-spin" />
                  </div>
                ) : receiptState === 'gateway_failed' ? (
                  <div className="mx-auto w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-500 flex items-center justify-center">
                    <AlertTriangle className="w-7 h-7 text-rose-600 dark:text-rose-400" />
                  </div>
                ) : (
                  <ConfirmationBurstEmblem accentHex={accentHex} size="md" />
                )}

                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50">
                    {isSuccessLike && confirmedTitle ? confirmedTitle : stateCopy.headline}
                  </h2>
                  <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                    {stateCopy.helper}
                  </p>
                </div>

                {trackingCode && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">کد پیگیری:</span>
                    <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                      {trackingCode}
                    </span>
                    <LiquidCopyButton
                      value={trackingCode}
                      ariaLabel="کپی کد پیگیری"
                      style={softThemeBtnStyle}
                    />
                  </div>
                )}
              </div>

              {/* Clean hairline-divided receipt details */}
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs border-t border-dashed border-slate-300 dark:border-slate-700 pt-2">
                {tenant && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">مجموعه</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {tenant.name}
                    </span>
                  </div>
                )}
                {appointment?.serviceName && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">خدمت</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {appointment.serviceName}
                    </span>
                  </div>
                )}
                {appointment?.date && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">تاریخ</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatJalaliDate(appointment.date)}
                    </span>
                  </div>
                )}
                {appointment?.startTime && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">ساعت</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 font-mono-num">
                      {toPersianDigits(appointment.startTime)}
                      {appointment.endTime ? ` – ${toPersianDigits(appointment.endTime)}` : ''}
                    </span>
                  </div>
                )}
                {(appointment?.resourceName || appointment?.staffName) && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">{resourceLabel}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {appointment.resourceName || appointment.staffName}
                    </span>
                  </div>
                )}
                {refId && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">شماره مرجع بانکی</span>
                    <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                      {refId}
                    </span>
                  </div>
                )}
                {gatewayMeta?.authority && !refId && (
                  <div className="flex justify-between gap-2 py-1.5">
                    <span className="text-slate-500 dark:text-slate-400">شناسه تراکنش درگاه</span>
                    <span className="font-mono-num text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[160px]" dir="ltr">
                      {gatewayMeta.authority}
                    </span>
                  </div>
                )}
                {appointment &&
                  appointment.depositAmount !== undefined &&
                  appointment.depositAmount > 0 &&
                  (appointment.remainingAmount ?? 0) > 0 && (
                    <>
                      <div className="flex justify-between py-1.5 tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">بیعانه پرداخت‌شده</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {formatPersianPrice(appointment.depositAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">باقی‌مانده در محل</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatPersianPrice(appointment.remainingAmount ?? 0)}
                        </span>
                      </div>
                    </>
                  )}
                {appointment && (appointment.freeCancelHours ?? 0) > 0 && (
                  <div className="flex justify-between py-1.5 tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">لغو رایگان</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      تا {toPersianDigits(appointment.freeCancelHours ?? 0)} ساعت قبل
                    </span>
                  </div>
                )}
                {holdRemainingMs > 0 &&
                  (receiptState === 'gateway_failed' || receiptState === 'gateway_verifying') && (
                    <div className="flex justify-between py-1.5 tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">مهلت نگهداری نوبت</span>
                      <span className="font-mono-num font-extrabold text-amber-700 dark:text-amber-300">
                        {formatCountdownMmSs(holdRemainingMs)}
                      </span>
                    </div>
                  )}
              </div>

              {isSuccessLike && trackingCode && (
                <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 text-center">
                  <ReceiptBarcode code={trackingCode} />
                  <p className="text-[10px] font-mono-num text-slate-400 tracking-widest" dir="ltr">
                    {trackingCode}
                  </p>
                </div>
              )}

              {smsReminderEnabled && isSuccessLike && (
                <p className="text-center text-[10.5px] text-slate-500 dark:text-slate-400 leading-5">
                  پیامک تایید و یادآور نوبت در صف اعلان‌های سیستم ثبت شد.
                </p>
              )}

              {/* Primary Receipt Actions */}
              <div className="space-y-2 pt-1">
                {receiptState === 'gateway_verifying' && onConfirmServerVerify && (
                  <button
                    type="button"
                    onClick={onConfirmServerVerify}
                    style={accentBtnStyle}
                    className="kk-press w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs sm:text-sm font-bold cursor-pointer hover:opacity-92"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>استعلام مجدد از سرور</span>
                  </button>
                )}

                {receiptState === 'gateway_failed' && onRetryPayment && (
                  <button
                    type="button"
                    onClick={onRetryPayment}
                    style={accentBtnStyle}
                    className="kk-press w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs sm:text-sm font-bold cursor-pointer hover:opacity-92"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>تلاش مجدد برای پرداخت</span>
                  </button>
                )}

                {isSuccessLike && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleFlipToggle}
                      style={softThemeBtnStyle}
                      className="kk-press inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer hover:opacity-90"
                    >
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span>پشت کارت (QR)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReprint}
                      className="kk-press inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>چاپ مجدد</span>
                    </button>
                  </div>
                )}

                {isSuccessLike && offlineCalendarEnabled && appointment && tenant && (
                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('tap');
                      downloadAppointmentIcs({ appointment, tenant });
                    }}
                    style={accentBtnStyle}
                    className="kk-press w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs sm:text-sm font-bold transition-opacity hover:opacity-92 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" />
                    <span>ذخیره آفلاین در تقویم (.ics)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playUiSound('switch');
                    onArchiveOrClose();
                  }}
                  className="kk-press w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{receiptState === 'gateway_failed' ? 'بازگشت به انتخاب زمان' : bookAnotherLabel}</span>
                </button>
              </div>
            </div>

            {/* Serrated thermal receipt bottom edge */}
            <div className="kk-receipt-serrated h-3 w-full" aria-hidden="true" />
          </div>

          {/* BACK FACE: Digital Check-in QR Pass */}
          {isSuccessLike && (
            <m.div
              transition={KK_SPRING_MODAL}
              className="kk-pass-face kk-pass-face-back absolute inset-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-sm p-4 flex flex-col justify-between overflow-hidden"
            >
              <div className="text-center space-y-3 my-auto">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                    کارت دیجیتال پذیرش
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    هنگام مراجعه این کد را به پذیرش نشان دهید
                  </p>
                </div>

                <div className="inline-flex p-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  <QrCodeSvg
                    value={shareUrl}
                    size={140}
                    label={`کد QR پیگیری ${trackingCode}`}
                  />
                </div>

                {trackingCode && (
                  <div className="text-xs font-mono-num font-black tracking-widest text-slate-800 dark:text-slate-100" dir="ltr">
                    {trackingCode}
                  </div>
                )}

                {tenant?.address && (
                  <div className="flex items-start justify-center gap-1.5 text-[11px] leading-5 text-slate-600 dark:text-slate-300 px-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accentHex }} />
                    <span>{tenant.address}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <LiquidCopyButton
                    value={shareUrl}
                    label="کپی لینک رسید"
                    copiedLabel="لینک کپی شد"
                    ariaLabel="کپی لینک رسید رزرو"
                    style={softThemeBtnStyle}
                  />
                  {typeof tenant?.lat === 'number' && typeof tenant?.lng === 'number' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${tenant.lat},${tenant.lng}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>مسیریابی</span>
                    </a>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleFlipToggle}
                className="kk-press mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازگشت به روی رسید</span>
              </button>
            </m.div>
          )}
        </div>
      </m.div>
    </div>
  );
}
