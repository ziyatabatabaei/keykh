import { logAppError } from '@/src/lib/logger';

export const GMP_QUOTA_EXCEEDED_EVENT = 'gmp-quota-exceeded';

const QUOTA_ERROR_PATTERNS = [
  'OverQuotaMapError',
  'QuotaExceededError',
  'OVER_QUERY_LIMIT',
  'QuotaExceeded',
];

const MAPS_AUTH_OR_LOAD_PATTERNS = [
  'gm_authFailure',
  'ApiNotActivatedMapError',
  'RefererNotAllowedMapError',
  'InvalidKeyMapError',
  'BillingNotEnabledMapError',
  ...QUOTA_ERROR_PATTERNS,
];

export function extractErrorText(input: unknown): string {
  if (!input) return '';
  if (typeof input === 'string') return input;
  if (input instanceof Error) {
    return `${input.name} ${input.message} ${input.stack ?? ''}`.trim();
  }
  if (typeof input === 'object') {
    const record = input as Record<string, unknown>;
    const parts = [record.name, record.code, record.message, record.reason]
      .filter((v) => v !== undefined && v !== null)
      .map((v) => (v instanceof Error ? `${v.name} ${v.message}` : String(v)));
    if (parts.length > 0) return parts.join(' ');
  }
  return String(input);
}

export function isGoogleMapsQuotaError(input: unknown): boolean {
  const text = extractErrorText(input);
  if (!text) return false;
  return QUOTA_ERROR_PATTERNS.some((pattern) => text.includes(pattern));
}

export function isGoogleMapsError(input: unknown): boolean {
  const text = extractErrorText(input);
  if (!text) return false;
  return MAPS_AUTH_OR_LOAD_PATTERNS.some((pattern) => text.includes(pattern));
}

export function dispatchQuotaExceededEvent(detail?: { source: string; message: string }): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  const event =
    typeof CustomEvent === 'function'
      ? new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT, { detail })
      : ({ type: GMP_QUOTA_EXCEEDED_EVENT, detail } as unknown as Event);
  window.dispatchEvent(event);
}

export function reportGoogleMapsError(
  source: string,
  error?: unknown,
): { isQuota: boolean; message: string } {
  const isQuota = source === 'gm_authFailure' || isGoogleMapsQuotaError(error);
  const rawMessage = extractErrorText(error) || source;

  logAppError(`GoogleMaps:${source}`, error ?? rawMessage, { isQuota });

  if (isQuota) {
    dispatchQuotaExceededEvent({ source, message: rawMessage });
  }

  return {
    isQuota,
    message: isQuota
      ? 'سهمیه نقشه گوگل به پایان رسیده است. می‌توانید از لیست و نقشه جایگزین استفاده کنید.'
      : 'بارگذاری نقشه آنلاین با خطا مواجه شد. می‌توانید دوباره تلاش کنید یا از نقشه جایگزین استفاده کنید.',
  };
}

export function registerGoogleMapsResilienceHandlers(win?: Window): () => void {
  const targetWindow =
    win ?? (typeof window !== 'undefined' ? window : undefined);
  if (!targetWindow) return () => undefined;

  const mapsWin = targetWindow as Window & { gm_authFailure?: () => void };
  const prevAuthFailure = mapsWin.gm_authFailure;

  mapsWin.gm_authFailure = () => {
    reportGoogleMapsError('gm_authFailure');
  };

  const onWindowError = (event: ErrorEvent) => {
    const candidate = event.error ?? event.message;
    if (isGoogleMapsQuotaError(candidate) || isGoogleMapsError(candidate)) {
      reportGoogleMapsError('window.error', candidate);
    }
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (isGoogleMapsQuotaError(event.reason) || isGoogleMapsError(event.reason)) {
      reportGoogleMapsError('unhandledrejection', event.reason);
    }
  };

  targetWindow.addEventListener('error', onWindowError);
  targetWindow.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    targetWindow.removeEventListener('error', onWindowError);
    targetWindow.removeEventListener('unhandledrejection', onUnhandledRejection);
    if (prevAuthFailure) {
      mapsWin.gm_authFailure = prevAuthFailure;
    } else {
      delete mapsWin.gm_authFailure;
    }
  };
}
