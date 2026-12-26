import { toPersianDigits } from '@/src/lib/booking';

export type PaymentReceiptState =
  | 'sandbox_paid'
  | 'gateway_verified'
  | 'gateway_verifying'
  | 'gateway_failed'
  | 'pay_at_venue';

export interface GatewayCallbackParams {
  detected: boolean;
  rawStatus: string;
  /**
   * Interpreted hint from URL query parameters.
   * IMPORTANT: In live server mode, NEVER trust URL query parameters alone to
   * grant paid status — always verify server-side (`gateway_verifying`) before
   * flipping to `gateway_verified`.
   */
  hint: 'verified_hint' | 'verifying' | 'failed' | 'cancelled' | 'none';
  trackingCode?: string;
  bookingId?: string;
  authority?: string;
  refId?: string;
  gatewayName?: string;
}

const VALID_TOKEN_RE = /^[A-Za-z0-9_-]{2,80}$/;

function cleanParam(val: string | null): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed || !VALID_TOKEN_RE.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Parses common Iranian payment gateway return URLs (ZarinPal, IDPay, Mellat,
 * and KeyKhalie custom callbacks) without trusting client-side flags as proof of payment.
 */
export function parsePaymentCallbackParams(search: string): GatewayCallbackParams {
  if (!search || !search.includes('=')) {
    return { detected: false, rawStatus: '', hint: 'none' };
  }
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const paymentParam = (params.get('payment') ?? '').trim().toLowerCase();
  const gatewayStatus = (params.get('Status') ?? params.get('status') ?? '').trim().toLowerCase();
  const authority = cleanParam(params.get('Authority') ?? params.get('authority'));
  const refId = cleanParam(params.get('RefID') ?? params.get('refId') ?? params.get('ref'));
  const trackingCode = cleanParam(params.get('code') ?? params.get('trackingCode') ?? params.get('receipt'));
  const bookingId = cleanParam(params.get('booking') ?? params.get('bookingId'));
  const gatewayName = cleanParam(params.get('gateway'));

  const detected = Boolean(
    paymentParam ||
      authority ||
      refId ||
      (gatewayStatus && (gatewayStatus === 'ok' || gatewayStatus === 'nok')),
  );

  if (!detected) {
    return { detected: false, rawStatus: '', hint: 'none' };
  }

  const rawStatus = paymentParam || gatewayStatus;
  let hint: GatewayCallbackParams['hint'] = 'verifying';

  if (
    rawStatus === 'cancel' ||
    rawStatus === 'cancelled' ||
    rawStatus === 'canceled'
  ) {
    hint = 'cancelled';
  } else if (
    rawStatus === 'fail' ||
    rawStatus === 'failed' ||
    rawStatus === 'nok' ||
    rawStatus === 'error'
  ) {
    hint = 'failed';
  } else if (
    rawStatus === 'pending' ||
    rawStatus === 'verifying' ||
    rawStatus === 'callback'
  ) {
    hint = 'verifying';
  } else if (
    rawStatus === 'success' ||
    rawStatus === 'verified' ||
    rawStatus === 'ok'
  ) {
    hint = 'verified_hint';
  }

  return {
    detected: true,
    rawStatus,
    hint,
    trackingCode,
    bookingId,
    authority,
    refId,
    gatewayName,
  };
}

/**
 * Resolves the safe UI receipt state for a booking callback.
 * Live backend callbacks ALWAYS enter `gateway_verifying` until the server confirms RefID.
 */
export function resolveReceiptStateFromCallback(
  callback: GatewayCallbackParams,
  options: { isLiveBackend: boolean; serverVerified?: boolean },
): PaymentReceiptState {
  if (callback.hint === 'failed' || callback.hint === 'cancelled') {
    return 'gateway_failed';
  }
  if (options.serverVerified) {
    return 'gateway_verified';
  }
  if (!options.isLiveBackend && callback.hint === 'verified_hint') {
    return 'sandbox_paid';
  }
  return 'gateway_verifying';
}

/**
 * Removes payment callback query flags from the browser URL so refreshing the
 * receipt screen doesn't re-trigger duplicate gateway verification animations.
 */
export function stripPaymentCallbackParams(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    const keys = [
      'payment',
      'Status',
      'status',
      'Authority',
      'authority',
      'RefID',
      'refId',
      'ref',
      'gateway',
      'receipt',
    ];
    let changed = false;
    keys.forEach((k) => {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        changed = true;
      }
    });
    if (changed) {
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', next);
    }
  } catch {
    // Ignore malformed sandbox URLs
  }
}

export function buildHoldExpiryTimestamp(holdMinutes = 5, nowMs = Date.now()): number {
  return nowMs + Math.max(1, holdMinutes) * 60 * 1000;
}

export function formatCountdownMmSs(remainingMs: number): string {
  const safeSec = Math.max(0, Math.floor(remainingMs / 1000));
  const mm = String(Math.floor(safeSec / 60)).padStart(2, '0');
  const ss = String(safeSec % 60).padStart(2, '0');
  return toPersianDigits(`${mm}:${ss}`);
}

export function getReceiptStateCopy(state: PaymentReceiptState): {
  badgeLabel: string;
  headline: string;
  helper: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
} {
  switch (state) {
    case 'gateway_verified':
      return {
        badgeLabel: 'پرداخت تایید‌شده درگاه',
        headline: 'رزرو و پرداخت شما با موفقیت ثبت شد',
        helper: 'تراکنش توسط سرور و درگاه بانکی تایید شده است.',
        tone: 'emerald',
      };
    case 'sandbox_paid':
      return {
        badgeLabel: 'تست پیش‌نمایش',
        headline: 'رسید آزمایشی رزرو صادر شد',
        helper: 'در نسخه سرور، پس از پرداخت در درگاه بانکی و بازگشت به سایت، همین رسید با تاییدیه واقعی چاپ می‌شود.',
        tone: 'emerald',
      };
    case 'gateway_verifying':
      return {
        badgeLabel: 'در انتظار تایید درگاه',
        headline: 'در حال استعلام نتیجه پرداخت...',
        helper: 'لطفاً چند لحظه شکیبا باشید تا سرور پاسخ نهایی درگاه بانکی را تایید کند. مبلغی از حساب شما کسر نشده یا به‌صورت خودکار بررسی می‌شود.',
        tone: 'amber',
      };
    case 'gateway_failed':
      return {
        badgeLabel: 'پرداخت تکمیل نشد',
        headline: 'تراکنش ناموفق بود یا لغو شد',
        helper: 'اگر مبلغی کسر شده باشد معمولاً ظرف ۷۲ ساعت به حساب شما برمی‌گردد. می‌توانید تا پایان مهلت نگهداری، دوباره اقدام کنید.',
        tone: 'rose',
      };
    case 'pay_at_venue':
    default:
      return {
        badgeLabel: 'پرداخت در محل',
        headline: 'رزرو شما با موفقیت ثبت شد',
        helper: 'تسویه هزینه هنگام مراجعه و به‌صورت حضوری انجام می‌شود.',
        tone: 'slate',
      };
  }
}
