import { isValidIranMobile, normalizeDigitsToEnglish } from '@/src/lib/phoneFormat';
import { toPersianDigits } from '@/src/lib/booking';

export interface FieldValidationResult {
  valid: boolean;
  error?: string;
  normalized: string;
}

/**
 * Strips all characters except ASCII digits (after normalizing Persian/Arabic digits).
 * Optionally allows a single decimal point when `allowDecimal` is true.
 */
export function sanitizeNumericInput(
  raw: string,
  opts?: { allowDecimal?: boolean; maxLength?: number },
): string {
  const english = normalizeDigitsToEnglish(raw);
  if (opts?.allowDecimal) {
    let seenDot = false;
    let out = '';
    for (let i = 0; i < english.length; i += 1) {
      const ch = english[i];
      if (ch >= '0' && ch <= '9') {
        out += ch;
      } else if ((ch === '.' || ch === '٫' || ch === '/') && !seenDot) {
        out += out.length === 0 ? '0.' : '.';
        seenDot = true;
      }
    }
    return typeof opts.maxLength === 'number' ? out.slice(0, opts.maxLength) : out;
  }

  const digitsOnly = english.replace(/\D/g, '');
  if (typeof opts?.maxLength === 'number') {
    return digitsOnly.slice(0, opts.maxLength);
  }
  return digitsOnly;
}

/**
 * Formats an integer digit string with 3-digit comma separators (e.g. "150000" -> "۱۵۰,۰۰۰").
 */
export function formatGroupedNumberDisplay(
  rawDigits: string | number,
  usePersianDigits = true,
): string {
  const cleaned = sanitizeNumericInput(String(rawDigits ?? ''));
  if (!cleaned) return '';
  // Remove leading zeroes unless single "0"
  const normalized = cleaned.replace(/^0+(?=\d)/, '');
  const grouped = normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return usePersianDigits ? toPersianDigits(grouped) : grouped;
}

/**
 * Parses a grouped/Persian numeric string into a safe non-negative integer.
 */
export function parseCleanInteger(raw: string | number, fallback = 0): number {
  const cleaned = sanitizeNumericInput(String(raw ?? ''));
  if (!cleaned) return fallback;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Builds a clear Persian human-readable price caption to render directly under price fields.
 */
export function formatPriceFieldCaption(
  amount: number,
  unitLabel = 'تومان',
  allowZeroFreeLabel = true,
): string {
  if (!Number.isFinite(amount) || amount < 0) return '';
  if (amount === 0) {
    return allowZeroFreeLabel ? `رایگان (۰ ${unitLabel})` : `۰ ${unitLabel}`;
  }
  const grouped = toPersianDigits(Math.round(amount).toLocaleString('en-US'));
  if (amount >= 1_000_000_000) {
    const billions = Math.floor(amount / 1_000_000_000);
    const millions = Math.floor((amount % 1_000_000_000) / 1_000_000);
    const approx = millions > 0
      ? `${toPersianDigits(billions)} میلیارد و ${toPersianDigits(millions)} میلیون ${unitLabel}`
      : `${toPersianDigits(billions)} میلیارد ${unitLabel}`;
    return `معادل ${grouped} ${unitLabel} (${approx})`;
  }
  if (amount >= 1_000_000) {
    const millions = Math.floor(amount / 1_000_000);
    const thousands = Math.floor((amount % 1_000_000) / 1_000);
    const approx = thousands > 0
      ? `${toPersianDigits(millions)} میلیون و ${toPersianDigits(thousands)} هزار ${unitLabel}`
      : `${toPersianDigits(millions)} میلیون ${unitLabel}`;
    return `معادل ${grouped} ${unitLabel} (${approx})`;
  }
  return `معادل ${grouped} ${unitLabel}`;
}

export function sanitizeSlugValue(raw: string): string {
  return normalizeDigitsToEnglish(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '');
}

export function sanitizeEmailInput(raw: string): string {
  return normalizeDigitsToEnglish(raw)
    .replace(/\s+/g, '')
    .replace(/[^\x21-\x7E]/g, '');
}

export function sanitizeUrlInput(raw: string): string {
  return normalizeDigitsToEnglish(raw).trim().replace(/\s+/g, '');
}

export function validateStrictEmail(
  raw: string,
  opts?: { required?: boolean },
): FieldValidationResult {
  const normalized = sanitizeEmailInput(raw).toLowerCase();
  if (!normalized) {
    return opts?.required
      ? { valid: false, error: 'وارد کردن نشانی ایمیل الزامی است.', normalized }
      : { valid: true, normalized };
  }
  if (normalized.length > 160) {
    return { valid: false, error: 'نشانی ایمیل نباید بیشتر از ۱۶۰ کاراکتر باشد.', normalized };
  }
  if (normalized.includes('..')) {
    return { valid: false, error: 'فرمت ایمیل معتبر نیست (نقطه تکراری).', normalized };
  }
  const emailRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  if (!emailRegex.test(normalized)) {
    return {
      valid: false,
      error: 'لطفاً یک ایمیل معتبر انگلیسی وارد کنید (مثلاً name@example.com).',
      normalized,
    };
  }
  return { valid: true, normalized };
}

export function validateStrictPhone(
  raw: string,
  opts?: { required?: boolean; allowLandline?: boolean },
): FieldValidationResult {
  const english = normalizeDigitsToEnglish(raw).replace(/[\s()-]/g, '');
  let normalized = english;
  if (normalized.startsWith('+98')) {
    normalized = `0${normalized.slice(3)}`;
  } else if (normalized.startsWith('0098')) {
    normalized = `0${normalized.slice(4)}`;
  }
  normalized = normalized.replace(/\D/g, '').slice(0, 11);

  if (!normalized) {
    return opts?.required
      ? { valid: false, error: 'شماره تماس را وارد کنید.', normalized }
      : { valid: true, normalized };
  }

  if (isValidIranMobile(normalized)) {
    return { valid: true, normalized };
  }

  if (opts?.allowLandline && /^0[1-8]\d{6,9}$/.test(normalized)) {
    return { valid: true, normalized };
  }

  return {
    valid: false,
    error: opts?.allowLandline
      ? 'شماره معتبر نیست (موبایل ۱۱ رقمی با ۰۹ یا تلفن ثابت با کد شهر).'
      : 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).',
    normalized,
  };
}

export function validateStrictUrl(
  raw: string,
  opts?: { required?: boolean; allowRelative?: boolean },
): FieldValidationResult {
  const normalized = sanitizeUrlInput(raw);
  if (!normalized) {
    return opts?.required
      ? { valid: false, error: 'وارد کردن نشانی اینترنتی الزامی است.', normalized }
      : { valid: true, normalized };
  }
  if (/^(javascript|data|vbscript):/i.test(normalized)) {
    return { valid: false, error: 'نشانی واردشده مجاز نیست.', normalized };
  }
  if (opts?.allowRelative && normalized.startsWith('/')) {
    return { valid: true, normalized };
  }
  try {
    const candidate = /^https?:\/\//i.test(normalized) ? normalized : `https://${normalized}`;
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'نشانی سایت معتبر نیست (مثال: https://example.com).', normalized };
    }
    return { valid: true, normalized: /^https?:\/\//i.test(normalized) ? normalized : candidate };
  } catch {
    return { valid: false, error: 'نشانی سایت معتبر نیست (مثال: https://example.com).', normalized };
  }
}

export function validateStrictSlug(
  raw: string,
  opts?: { required?: boolean; minLength?: number },
): FieldValidationResult {
  const normalized = sanitizeSlugValue(raw).replace(/-+$/g, '');
  if (!normalized) {
    return opts?.required
      ? { valid: false, error: 'شناسه انگلیسی (اسلاگ) الزامی است.', normalized }
      : { valid: true, normalized };
  }
  const minLen = opts?.minLength ?? 3;
  if (normalized.length < minLen) {
    return {
      valid: false,
      error: `شناسه انگلیسی باید حداقل ${toPersianDigits(minLen)} کاراکتر (حروف انگلیسی یا عدد) باشد.`,
      normalized,
    };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    return {
      valid: false,
      error: 'فقط حروف کوچک انگلیسی، عدد و خط تیره (-) مجاز است.',
      normalized,
    };
  }
  return { valid: true, normalized };
}

export function validateNumericBounds(
  raw: string | number,
  opts?: {
    required?: boolean;
    min?: number;
    max?: number;
    allowDecimal?: boolean;
    label?: string;
  },
): FieldValidationResult {
  const normalized = sanitizeNumericInput(String(raw ?? ''), {
    allowDecimal: opts?.allowDecimal,
  });
  const fieldLabel = opts?.label || 'این مقدار';
  if (!normalized) {
    return opts?.required
      ? { valid: false, error: `${fieldLabel} نمی‌تواند خالی باشد.`, normalized }
      : { valid: true, normalized };
  }
  const num = opts?.allowDecimal ? Number.parseFloat(normalized) : Number.parseInt(normalized, 10);
  if (!Number.isFinite(num)) {
    return { valid: false, error: `${fieldLabel} باید یک عدد معتبر باشد.`, normalized };
  }
  if (typeof opts?.min === 'number' && num < opts.min) {
    return {
      valid: false,
      error: `${fieldLabel} نمی‌تواند کمتر از ${toPersianDigits(opts.min.toLocaleString('en-US'))} باشد.`,
      normalized,
    };
  }
  if (typeof opts?.max === 'number' && num > opts.max) {
    return {
      valid: false,
      error: `${fieldLabel} نمی‌تواند بیشتر از ${toPersianDigits(opts.max.toLocaleString('en-US'))} باشد.`,
      normalized,
    };
  }
  return { valid: true, normalized };
}
