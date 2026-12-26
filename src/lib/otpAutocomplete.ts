import { normalizeDigitsToEnglish } from '@/src/lib/phoneFormat';

/**
 * Extracts clean OTP digits from arbitrary pasted/autofilled SMS text.
 */
export function extractOtpDigitsFromText(raw: string, length = 5): string {
  const english = normalizeDigitsToEnglish(raw ?? '');
  const exactMatch = english.match(new RegExp(`\\b(\\d{${length}})\\b`));
  if (exactMatch?.[1]) {
    return exactMatch[1];
  }
  return english.replace(/\D/g, '').slice(0, length);
}

/**
 * Subscribes to the browser WebOTP API (`navigator.credentials.get({ otp: { transport: ['sms'] } })`)
 * when available (Android Chrome / compatible mobile browsers). Gracefully no-ops elsewhere.
 */
export function subscribeWebOtpAutofill(opts: {
  length?: number;
  onCode: (digits: string) => void;
}): () => void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return () => {};
  }
  const credentials = (
    navigator as Navigator & {
      credentials?: {
        get?: (options: Record<string, unknown>) => Promise<{ code?: string } | null>;
      };
    }
  ).credentials;

  if (!credentials?.get || typeof AbortController === 'undefined') {
    return () => {};
  }

  const controller = new AbortController();
  const codeLength = opts.length ?? 5;

  void credentials
    .get({
      otp: { transport: ['sms'] },
      signal: controller.signal,
    })
    .then((otpCred) => {
      if (controller.signal.aborted || !otpCred?.code) return;
      const digits = extractOtpDigitsFromText(otpCred.code, codeLength);
      if (digits.length > 0) {
        opts.onCode(digits);
      }
    })
    .catch(() => {
      // AbortError / NotAllowedError / unsupported environment — silently ignore
    });

  return () => {
    controller.abort();
  };
}

/**
 * Formats an OTP SMS message with the standardized domain-bound WebOTP footer
 * (`@domain #code`) so mobile OS autofill & WebOTP reliably recognize it.
 */
export function formatWebOtpSmsFooter(code: string, domain = 'keykhalie.ir'): string {
  const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim() || 'keykhalie.ir';
  const cleanCode = extractOtpDigitsFromText(code, 8);
  return `@${cleanDomain} #${cleanCode}`;
}
