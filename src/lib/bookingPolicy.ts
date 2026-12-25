import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';

export interface DepositBreakdown {
  totalPrice: number;
  depositPercent: number;
  depositAmount: number;
  remainingAmount: number;
  hasDeposit: boolean;
  isFullPrepayment: boolean;
}

export interface CancellationEvaluation {
  canCancelFree: boolean;
  isLateCancel: boolean;
  hoursUntilStart: number;
  freeCancelHours: number;
  penaltyPercent: number;
  penaltyAmount: number;
  refundAmount: number;
  summaryText: string;
}

/**
 * Normalizes optional percentage values cleanly into integer 0..100 range.
 */
export function normalizePolicyPercent(value?: number | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Normalizes optional free cancellation window in hours (0..168).
 */
export function normalizeFreeCancelHours(value?: number | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(168, Math.round(value)));
}

/**
 * Computes transparent deposit vs pay-at-venue remaining amounts.
 */
export function computeDepositBreakdown(
  totalPrice: number,
  depositPercent?: number | null,
): DepositBreakdown {
  const safeTotal = Math.max(0, Math.round(Number.isFinite(totalPrice) ? totalPrice : 0));
  const pct = normalizePolicyPercent(depositPercent);

  if (safeTotal === 0 || pct === 0) {
    return {
      totalPrice: safeTotal,
      depositPercent: pct,
      depositAmount: 0,
      remainingAmount: safeTotal,
      hasDeposit: false,
      isFullPrepayment: false,
    };
  }

  const depositAmount = pct >= 100 ? safeTotal : Math.round((safeTotal * pct) / 100);
  const remainingAmount = Math.max(0, safeTotal - depositAmount);

  return {
    totalPrice: safeTotal,
    depositPercent: pct,
    depositAmount,
    remainingAmount,
    hasDeposit: depositAmount > 0,
    isFullPrepayment: pct >= 100,
  };
}

/**
 * Evaluates whether canceling a booking right now is free or incurs a late-cancel penalty.
 */
export function evaluateCancellationPolicy(input: {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  freeCancelHours?: number | null;
  noShowPenaltyPercent?: number | null;
  paidAmount?: number | null;
  price: number;
  now?: Date;
}): CancellationEvaluation {
  const freeCancelHours = normalizeFreeCancelHours(input.freeCancelHours);
  const penaltyPercent = normalizePolicyPercent(input.noShowPenaltyPercent);
  const safePrice = Math.max(0, Math.round(input.price || 0));
  const paidAmount = Math.max(0, Math.round(input.paidAmount ?? 0));

  const [y, m, d] = input.date.split('-').map((n) => parseInt(n, 10));
  const [hh, mm] = input.startTime.split(':').map((n) => parseInt(n, 10));
  const target = new Date(
    Number.isFinite(y) ? y : 2026,
    Number.isFinite(m) ? m - 1 : 0,
    Number.isFinite(d) ? d : 1,
    Number.isFinite(hh) ? hh : 0,
    Number.isFinite(mm) ? mm : 0,
    0,
    0,
  );
  const now = input.now ?? new Date();
  const hoursUntilStart = (target.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (freeCancelHours === 0 || hoursUntilStart >= freeCancelHours) {
    return {
      canCancelFree: true,
      isLateCancel: false,
      hoursUntilStart,
      freeCancelHours,
      penaltyPercent,
      penaltyAmount: 0,
      refundAmount: paidAmount,
      summaryText:
        freeCancelHours > 0
          ? `لغو در بازه مجاز (تا ${toPersianDigits(freeCancelHours)} ساعت قبل) بدون جریمه است.`
          : 'لغو این رزرو بدون جریمه انجام می‌شود.',
    };
  }

  const baseForPenalty = paidAmount > 0 ? paidAmount : safePrice;
  const penaltyAmount = penaltyPercent > 0 ? Math.round((baseForPenalty * penaltyPercent) / 100) : 0;
  const refundAmount = paidAmount > 0 ? Math.max(0, paidAmount - penaltyAmount) : 0;

  return {
    canCancelFree: penaltyAmount === 0,
    isLateCancel: true,
    hoursUntilStart,
    freeCancelHours,
    penaltyPercent,
    penaltyAmount,
    refundAmount,
    summaryText:
      penaltyAmount > 0
        ? `کمتر از ${toPersianDigits(freeCancelHours)} ساعت تا شروع باقی مانده؛ جریمه لغو دیرهنگام (${toPersianDigits(penaltyPercent)}٪): ${formatPersianPrice(penaltyAmount)}${paidAmount > 0 ? ` · بازگشت وجه: ${formatPersianPrice(refundAmount)}` : ''}`
        : `کمتر از ${toPersianDigits(freeCancelHours)} ساعت تا شروع باقی مانده است (بدون جریمه نقدی).`,
  };
}

/**
 * Formats a concise one-line Persian badge text summarizing deposit & cancel policy.
 */
export function formatPolicyShortSummary(policy: {
  depositPercent?: number | null;
  freeCancelHours?: number | null;
  noShowPenaltyPercent?: number | null;
}): string | null {
  const parts: string[] = [];
  const dep = normalizePolicyPercent(policy.depositPercent);
  const hrs = normalizeFreeCancelHours(policy.freeCancelHours);
  const pen = normalizePolicyPercent(policy.noShowPenaltyPercent);

  if (dep > 0 && dep < 100) {
    parts.push(`بیعانه ${toPersianDigits(dep)}٪`);
  } else if (dep >= 100) {
    parts.push('پیش‌پرداخت کامل');
  }
  if (hrs > 0) {
    parts.push(`لغو رایگان تا ${toPersianDigits(hrs)} ساعت قبل`);
  }
  if (pen > 0) {
    parts.push(`جریمه عدم حضور ${toPersianDigits(pen)}٪`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}
