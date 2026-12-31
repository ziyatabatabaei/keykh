import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  Archive,
  CalendarPlus,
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
import { ConfirmationBurstEmblem } from '@/src/components/booking/ConfirmationBurstTicket';
import { MultiMapRoutingButtons } from '@/src/components/booking/MultiMapRoutingButtons';
import { LiquidCopyButton } from '@/src/components/ui/LiquidCopyButton';
import { QrCodeSvg } from '@/src/components/ui/QrCodeSvg';
import { m } from '@/src/components/ui/MotionPrimitives';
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
  onOpenCustomerPanel?: () => void;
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
  onOpenCustomerPanel,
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
    playUiSound('flip', { pan: flipped ? 0.22 : -0.22 });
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
          {/* FRONT FACE: Compact Thermal Receipt (click card to flip to QR back face) */}
          <div
            onClick={(e) => {
              if (!isSuccessLike) return;
              const target = e.target as HTMLElement;
              if (target.closest('button, a')) return;
              handleFlipToggle();
            }}
            aria-hidden={flipped && isSuccessLike}
            className={`kk-pass-face kk-pass-face-front relative rounded-t-md bg-white dark:bg-slate-900 border-x border-t border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden ${
              isSuccessLike ? 'cursor-pointer' : ''
            }`}
          >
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

            <div className="p-3.5 space-y-2.5">
              {/* Compact emblem + title + tracking code */}
              <div className="text-center space-y-1.5">
                {receiptState === 'gateway_verifying' ? (
                  <div className="mx-auto w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-spin" />
                  </div>
                ) : receiptState === 'gateway_failed' ? (
                  <div className="mx-auto w-11 h-11 rounded-full bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-500 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  </div>
                ) : (
                  <ConfirmationBurstEmblem accentHex={accentHex} size="sm" />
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

              {/* Compact 2-column summary grid (zero vertical bloat so popup never scrolls) */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11.5px] border-y border-dashed border-slate-300 dark:border-slate-700 py-2.5">
                {tenant && (
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">مجموعه</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate block">
                      {tenant.name}
                    </span>
                  </div>
                )}
                {appointment?.serviceName && (
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">خدمت</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate block">
                      {appointment.serviceName}
                    </span>
                  </div>
                )}
                {appointment?.date && (
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">تاریخ</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                      {formatJalaliDate(appointment.date)}
                    </span>
                  </div>
                )}
                {appointment?.startTime && (
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">ساعت</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 font-mono-num block">
                      {toPersianDigits(appointment.startTime)}
                      {appointment.endTime ? ` – ${toPersianDigits(appointment.endTime)}` : ''}
                    </span>
                  </div>
                )}
                {(appointment?.resourceName || appointment?.staffName) && (
                  <div className="min-w-0 col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">{resourceLabel}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {appointment.resourceName || appointment.staffName}
                    </span>
                  </div>
                )}
                {refId && (
                  <div className="min-w-0 col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-[10.5px] text-slate-500 dark:text-slate-400">مرجع بانکی</span>
                    <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">{refId}</span>
                  </div>
                )}
                {holdRemainingMs > 0 &&
                  (receiptState === 'gateway_failed' || receiptState === 'gateway_verifying') && (
                    <div className="min-w-0 col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 tabular-nums">
                      <span className="text-[10.5px] text-slate-500 dark:text-slate-400">مهلت نگهداری نوبت</span>
                      <span className="font-mono-num font-extrabold text-amber-700 dark:text-amber-300">
                        {formatCountdownMmSs(holdRemainingMs)}
                      </span>
                    </div>
                  )}
                {appointment &&
                  appointment.depositAmount !== undefined &&
                  appointment.depositAmount > 0 &&
                  (appointment.remainingAmount ?? 0) > 0 && (
                    <div className="min-w-0 col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 tabular-nums text-[11px]">
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                        بیعانه: {formatPersianPrice(appointment.depositAmount)}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        باقی: {formatPersianPrice(appointment.remainingAmount ?? 0)}
                      </span>
                    </div>
                  )}
                {appointment?.paymentMethod === 'in_person' && (
                  <div className="min-w-0 col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">روش پرداخت</span>
                    <span className="font-bold text-amber-700 dark:text-amber-300">
                      پرداخت حضوری در محل (تسویه در مجموعه)
                    </span>
                  </div>
                )}
              </div>

              {isSuccessLike && trackingCode && (
                <div className="pt-0.5 text-center">
                  <ReceiptBarcode code={trackingCode} />
                </div>
              )}

              {/* Unmistakable interactive cue telling users clicking the receipt flips it */}
              {isSuccessLike && (
                <button
                  type="button"
                  onClick={handleFlipToggle}
                  style={softThemeBtnStyle}
                  className="kk-press w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed py-2 px-3 text-[11.5px] font-extrabold cursor-pointer hover:opacity-92"
                >
                  <QrCode className="w-3.5 h-3.5 shrink-0" />
                  <span>برای دیدن پشت کارت (کد QR و آدرس) اینجا بزنید</span>
                </button>
              )}

              {/* Compact Primary Actions */}
              <div className="space-y-1.5 pt-0.5">
                {receiptState === 'gateway_verifying' && onConfirmServerVerify && (
                  <button
                    type="button"
                    onClick={onConfirmServerVerify}
                    style={accentBtnStyle}
                    className="kk-press w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold cursor-pointer hover:opacity-92"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>استعلام مجدد از سرور</span>
                  </button>
                )}

                {receiptState === 'gateway_failed' && onRetryPayment && (
                  <button
                    type="button"
                    onClick={onRetryPayment}
                    style={accentBtnStyle}
                    className="kk-press w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold cursor-pointer hover:opacity-92"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>تلاش مجدد برای پرداخت</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  {isSuccessLike && onOpenCustomerPanel ? (
                    <button
                      type="button"
                      onClick={() => {
                        playUiSound('open');
                        onOpenCustomerPanel();
                      }}
                      style={accentBtnStyle}
                      className="kk-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer hover:opacity-92 whitespace-nowrap"
                    >
                      <span>جزئیات کامل در پنل</span>
                    </button>
                  ) : isSuccessLike && offlineCalendarEnabled && appointment && tenant ? (
                    <button
                      type="button"
                      onClick={() => {
                        playUiSound('tap');
                        downloadAppointmentIcs({ appointment, tenant });
                      }}
                      style={accentBtnStyle}
                      className="kk-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer hover:opacity-92 whitespace-nowrap"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>ذخیره در تقویم</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('switch');
                      onArchiveOrClose();
                    }}
                    className="kk-press flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <Archive className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span>{receiptState === 'gateway_failed' ? 'تغییر زمان' : bookAnotherLabel}</span>
                  </button>
                </div>

                {isSuccessLike && (
                  <div className="flex items-center justify-center gap-4 pt-0.5 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={handleReprint}
                      className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      <span>چاپ مجدد</span>
                    </button>
                    {offlineCalendarEnabled && appointment && tenant && onOpenCustomerPanel && (
                      <button
                        type="button"
                        onClick={() => {
                          playUiSound('tap');
                          downloadAppointmentIcs({ appointment, tenant });
                        }}
                        className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3" />
                        <span>ذخیره در تقویم (.ics)</span>
                      </button>
                    )}
                    {smsReminderEnabled && <span>یادآور در پنل ثبت شد</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Serrated thermal receipt bottom edge */}
            <div className="kk-receipt-serrated h-2.5 w-full" aria-hidden="true" />
          </div>

          {/* BACK FACE: Digital Check-in QR Pass (click card to flip back) */}
          {isSuccessLike && (
            <m.div
              transition={KK_SPRING_MODAL}
              onClick={(e) => {
                const target = e.target as HTMLElement;
                if (target.closest('button, a')) return;
                handleFlipToggle();
              }}
              aria-hidden={!flipped}
              className="kk-pass-face kk-pass-face-back absolute inset-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-sm p-3.5 flex flex-col justify-between overflow-hidden cursor-pointer"
            >
              <div className="text-center space-y-2.5 my-auto">
                <div className="space-y-0.5">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                    کارت دیجیتال پذیرش
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    هنگام مراجعه این کد را نشان دهید
                  </p>
                </div>

                <div className="inline-flex p-2 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  <QrCodeSvg
                    value={shareUrl}
                    size={128}
                    label={`کد QR پیگیری ${trackingCode}`}
                  />
                </div>

                {trackingCode && (
                  <div className="text-xs font-mono-num font-black tracking-widest text-slate-800 dark:text-slate-100" dir="ltr">
                    {trackingCode}
                  </div>
                )}

                {tenant?.address && (
                  <div className="flex items-start justify-center gap-1.5 text-[11px] leading-4 text-slate-600 dark:text-slate-300 px-2 line-clamp-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accentHex }} />
                    <span>{tenant.address}</span>
                  </div>
                )}

                <div className="flex flex-col items-center gap-2.5 w-full">
                  <LiquidCopyButton
                    value={shareUrl}
                    label="کپی لینک رسید"
                    copiedLabel="لینک کپی شد"
                    ariaLabel="کپی لینک رسید رزرو"
                    style={softThemeBtnStyle}
                  />
                  {typeof tenant?.lat === 'number' && typeof tenant?.lng === 'number' && (
                    <MultiMapRoutingButtons
                      lat={tenant.lat}
                      lng={tenant.lng}
                      tenantName={tenant.name}
                      variant="grid"
                    />
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleFlipToggle}
                className="kk-press mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>روی کارت بزنید · بازگشت به رسید</span>
              </button>
            </m.div>
          )}
        </div>
      </m.div>
    </div>
  );
}
