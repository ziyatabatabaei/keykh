import {
  DiscountCode,
  GiftCard,
  LoyaltyConfig,
  SmsAutomationRule,
} from '@/src/types/contracts';

export function createDefaultSmsRules(): SmsAutomationRule[] {
  return [
    {
      id: 'sms-reminder-24h',
      trigger: 'reminder_24h',
      title: 'یادآوری هوشمند ۲۴ ساعت قبل',
      description: 'کاهش تا ۶۵٪ عدم حضور با ارسال یادآور خودکار قبل از شروع نوبت.',
      enabled: true,
      delayDays: 1,
      template: '{name} عزیز، نوبت شما در {business} فردا ساعت {time} ثبت شده است. لینک لغو/تغییر: {link}',
    },
    {
      id: 'sms-post-visit',
      trigger: 'post_visit_review',
      title: 'نظرسنجی و دعوت به ثبت امتیاز',
      description: '۱ روز پس از تکمیل خدمت پیامک تشکر و لینک امتیازدهی ارسال می‌شود.',
      enabled: true,
      delayDays: 1,
      template: 'ممنون از حضور شما در {business}! نظرتان برای ما ارزشمند است: {link}',
    },
    {
      id: 'sms-winback-30d',
      trigger: 'winback_30d',
      title: 'بازگشت مشتریان غیرفعال (۳۰ روز)',
      description: 'برای مشتریانی که بیش از ۳۰ روز مراجعه نداشته‌اند کد تخفیف بازگشت ارسال می‌کند.',
      enabled: false,
      delayDays: 30,
      discountPercent: 15,
      template: '{name} عزیز، دلتنگتان هستیم! با کد {code} روی نوبت بعدی در {business} ۱۵٪ تخفیف بگیرید: {link}',
    },
    {
      id: 'sms-birthday',
      trigger: 'birthday',
      title: 'تبریک تولد با هدیه ویژه',
      description: 'ارسال پیامک خودکار در تاریخ تولد ثبت‌شده در پرونده CRM مشتری.',
      enabled: false,
      discountPercent: 20,
      template: '{name} عزیز تولدت مبارک! هدیه {business} به شما: ۲۰٪ تخفیف با کد {code}',
    },
    {
      id: 'sms-vip-offer',
      trigger: 'vip_offer',
      title: 'پیشنهاد اختصاصی مشتریان VIP',
      description: 'اطلاع‌رسانی اولویت‌دار برای تخفیف‌های فصلی یا ساعت‌های خلوت هفته.',
      enabled: false,
      discountPercent: 10,
      template: '{name} گرامی، به‌عنوان مشتری ویژه {business} تخفیف اختصاصی شما فعال شد: {link}',
    },
  ];
}

export const DEFAULT_LOYALTY_CONFIG: LoyaltyConfig = {
  enabled: false,
  pointsPer10kToman: 1,
  rewardThresholdPoints: 100,
  rewardDiscountPercent: 20,
  rewardTitle: 'تخفیف وفاداری ۲۰ درصدی',
};

export function renderSmsTemplate(
  template: string,
  vars: Record<string, string | number>,
): string {
  return String(template ?? '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`,
  );
}

/**
 * Estimates Persian SMS segment count (UCS-2: 70 chars for 1 segment, 67 chars per multipart segment).
 */
export function estimateSmsSegments(text: string): {
  chars: number;
  segments: number;
  isUnicode: boolean;
} {
  const s = String(text ?? '');
  const isUnicode = /[^\x00-\x7F]/.test(s);
  const chars = s.length;
  if (chars === 0) return { chars: 0, segments: 0, isUnicode };
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;
  const segments = chars <= singleLimit ? 1 : Math.ceil(chars / multiLimit);
  return { chars, segments, isUnicode };
}

export function computeLoyaltyPoints(
  totalSpentToman: number,
  config: LoyaltyConfig,
): { points: number; progressPercent: number; isRewardUnlocked: boolean; remainingPoints: number } {
  const spend = Math.max(0, Number(totalSpentToman) || 0);
  const rate = Math.max(1, Number(config.pointsPer10kToman) || 1);
  const threshold = Math.max(10, Number(config.rewardThresholdPoints) || 100);
  const points = Math.floor((spend / 10_000) * rate);
  const progressPercent = Math.min(100, Math.round((points / threshold) * 100));
  return {
    points,
    progressPercent,
    isRewardUnlocked: points >= threshold,
    remainingPoints: Math.max(0, threshold - points),
  };
}

export function normalizePromoCode(raw: string): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function generateGiftCardCode(prefix = 'GFT'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * chars.length);
    body += chars[idx];
  }
  return `${normalizePromoCode(prefix) || 'GFT'}-${body}`;
}

export interface PromoValidationResult {
  ok: boolean;
  error?: string;
  discountAmount: number;
  finalPrice: number;
  appliedCode?: string;
  label?: string;
}

export function validateDiscountCode(params: {
  rawCode: string;
  orderAmount: number;
  tenantId: string;
  codes: DiscountCode[];
  todayIso: string;
}): PromoValidationResult {
  const { rawCode, orderAmount, tenantId, codes, todayIso } = params;
  const code = normalizePromoCode(rawCode);
  const amount = Math.max(0, Math.round(Number(orderAmount) || 0));
  if (!code) {
    return { ok: false, error: 'لطفاً کد تخفیف را وارد کنید.', discountAmount: 0, finalPrice: amount };
  }
  const found = codes.find((c) => c.tenantId === tenantId && normalizePromoCode(c.code) === code);
  if (!found || !found.isActive) {
    return { ok: false, error: 'این کد تخفیف معتبر یا فعال نیست.', discountAmount: 0, finalPrice: amount };
  }
  if (found.expiresAt && found.expiresAt < todayIso) {
    return { ok: false, error: 'مهلت استفاده از این کد تخفیف به پایان رسیده است.', discountAmount: 0, finalPrice: amount };
  }
  if (found.maxUses && found.usedCount >= found.maxUses) {
    return { ok: false, error: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است.', discountAmount: 0, finalPrice: amount };
  }
  if (found.minOrderAmount && amount < found.minOrderAmount) {
    return {
      ok: false,
      error: `حداقل مبلغ سفارش برای این کد ${found.minOrderAmount.toLocaleString('fa-IR')} تومان است.`,
      discountAmount: 0,
      finalPrice: amount,
    };
  }
  let discount =
    found.type === 'percent'
      ? Math.round((amount * Math.min(100, Math.max(0, found.value))) / 100)
      : Math.max(0, Math.round(found.value));
  if (found.maxDiscountAmount && found.maxDiscountAmount > 0) {
    discount = Math.min(discount, found.maxDiscountAmount);
  }
  discount = Math.min(discount, amount);
  return {
    ok: true,
    discountAmount: discount,
    finalPrice: Math.max(0, amount - discount),
    appliedCode: found.code,
    label: found.type === 'percent' ? `${found.value}٪ تخفیف` : `${found.value.toLocaleString('fa-IR')} تومان تخفیف`,
  };
}

export function validateGiftCard(params: {
  rawCode: string;
  orderAmount: number;
  tenantId: string;
  giftCards: GiftCard[];
  todayIso: string;
}): PromoValidationResult {
  const { rawCode, orderAmount, tenantId, giftCards, todayIso } = params;
  const code = normalizePromoCode(rawCode);
  const amount = Math.max(0, Math.round(Number(orderAmount) || 0));
  if (!code) {
    return { ok: false, error: 'لطفاً کد گیفت‌کارت را وارد کنید.', discountAmount: 0, finalPrice: amount };
  }
  const card = giftCards.find((g) => g.tenantId === tenantId && normalizePromoCode(g.code) === code);
  if (!card) {
    return { ok: false, error: 'گیفت‌کارت با این کد یافت نشد.', discountAmount: 0, finalPrice: amount };
  }
  if (card.expiresAt && card.expiresAt < todayIso) {
    return { ok: false, error: 'اعتبار این گیفت‌کارت منقضی شده است.', discountAmount: 0, finalPrice: amount };
  }
  if (card.status !== 'active' || card.remainingBalance <= 0) {
    return { ok: false, error: 'موجودی این گیفت‌کارت به پایان رسیده است.', discountAmount: 0, finalPrice: amount };
  }
  const deduct = Math.min(amount, Math.round(card.remainingBalance));
  return {
    ok: true,
    discountAmount: deduct,
    finalPrice: Math.max(0, amount - deduct),
    appliedCode: card.code,
    label: `اعتبار گیفت‌کارت (${deduct.toLocaleString('fa-IR')} تومان)`,
  };
}

export function computePackageSavings(originalPrice: number, price: number): {
  savingsAmount: number;
  savingsPercent: number;
} {
  const orig = Math.max(0, Number(originalPrice) || 0);
  const p = Math.max(0, Number(price) || 0);
  const savingsAmount = Math.max(0, orig - p);
  const savingsPercent = orig > 0 ? Math.round((savingsAmount / orig) * 100) : 0;
  return { savingsAmount, savingsPercent };
}
