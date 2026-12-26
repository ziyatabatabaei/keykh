/**
 * Helpers for Iranian mobile numbers: Persian/Arabic digit normalization,
 * grouped display formatting, and lightweight carrier prefix detection.
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigitsToEnglish(input: string): string {
  if (!input) return '';
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx >= 0) {
      out += String(pIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx >= 0) {
      out += String(aIdx);
      continue;
    }
    out += ch;
  }
  return out;
}

export function extractNormalizedIranPhoneInput(raw: string): string {
  const english = normalizeDigitsToEnglish(raw).replace(/\s+/g, '');
  if (english.startsWith('+98')) {
    return `0${english.slice(3).replace(/\D/g, '')}`.slice(0, 11);
  }
  if (english.startsWith('0098')) {
    return `0${english.slice(4).replace(/\D/g, '')}`.slice(0, 11);
  }
  // If user enters email or non-phone login identifier, preserve normalized chars untouched
  if (/[a-z@._-]/i.test(english)) {
    return english;
  }
  return english.replace(/\D/g, '').slice(0, 11);
}

export function isValidIranMobile(phone: string): boolean {
  return /^09\d{9}$/.test(normalizeDigitsToEnglish(phone).trim());
}

export function formatIranMobileDisplay(phone: string, maskMiddle = false): string {
  const digits = normalizeDigitsToEnglish(phone).replace(/\D/g, '');
  if (digits.length !== 11) return phone;
  if (maskMiddle) {
    return `${digits.slice(0, 4)} ••• ${digits.slice(7)}`;
  }
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

export interface IranOperatorBadge {
  name: string;
  tone: 'teal' | 'amber' | 'indigo' | 'emerald';
}

export function detectIranOperator(rawPhone: string): IranOperatorBadge | null {
  const digits = normalizeDigitsToEnglish(rawPhone).replace(/\D/g, '');
  if (!digits.startsWith('09') || digits.length < 4) return null;
  const p3 = digits.slice(0, 3);
  const p4 = digits.slice(0, 4);

  if (p3 === '091' || /^099[0-6]$/.test(p4)) {
    return { name: 'همراه اول', tone: 'teal' };
  }
  if (/^09(30|33|35|36|37|38|39|00|01|02|03|04|05)$/.test(p4)) {
    return { name: 'ایرانسل', tone: 'amber' };
  }
  if (/^092[0-3]$/.test(p4)) {
    return { name: 'رایتل', tone: 'indigo' };
  }
  if (p4 === '0998') {
    return { name: 'شاتل موبایل', tone: 'emerald' };
  }
  if (digits.length === 11) {
    return { name: 'شماره معتبر', tone: 'teal' };
  }
  return null;
}
