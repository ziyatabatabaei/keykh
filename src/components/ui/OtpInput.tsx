import { useEffect, useRef, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';
import { normalizeDigitsToEnglish } from '@/src/lib/phoneFormat';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  extractOtpDigitsFromText,
  subscribeWebOtpAutofill,
} from '@/src/lib/otpAutocomplete';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (nextCode: string) => void;
  onComplete?: (code: string) => void;
  status?: 'idle' | 'error' | 'success';
  shakeSeq?: number;
  disabled?: boolean;
  resendSeconds?: number;
  onResend?: () => void;
  enableWebOtp?: boolean;
}

export function OtpInput({
  length = 5,
  value,
  onChange,
  onComplete,
  status = 'idle',
  shakeSeq = 0,
  disabled = false,
  resendSeconds = 60,
  onResend,
  enableWebOtp = true,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const onChangeRef = useRef(onChange);
  const onCompleteRef = useRef(onComplete);
  onChangeRef.current = onChange;
  onCompleteRef.current = onComplete;

  const [countdown, setCountdown] = useState(resendSeconds);
  const [poppedIndex, setPoppedIndex] = useState<number | null>(null);

  const normalizedDigits = normalizeDigitsToEnglish(value).replace(/\D/g, '').slice(0, length);

  useEffect(() => {
    setCountdown(resendSeconds);
  }, [resendSeconds]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => {
      setCountdown((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    const firstEmpty = Math.min(normalizedDigits.length, length - 1);
    const timer = window.setTimeout(() => {
      inputRefs.current[firstEmpty]?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
    // Focus smoothly on mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!enableWebOtp || disabled || status === 'success') return;
    return subscribeWebOtpAutofill({
      length,
      onCode: (digits) => {
        const clean = digits.slice(0, length);
        if (!clean) return;
        playUiSound('key', { stepIndex: clean.length - 1 });
        onChangeRef.current(clean);
        if (clean.length === length) {
          onCompleteRef.current?.(clean);
        }
      },
    });
  }, [disabled, enableWebOtp, length, status]);

  useEffect(() => {
    if (shakeSeq <= 0) return;
    const timer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 90);
    return () => window.clearTimeout(timer);
  }, [shakeSeq]);

  const commitValue = (chars: string[], playSoundAt?: number) => {
    const joined = chars.join('').slice(0, length);
    onChange(joined);
    if (typeof playSoundAt === 'number') {
      playUiSound('key', { stepIndex: playSoundAt });
      setPoppedIndex(playSoundAt);
      window.setTimeout(() => {
        setPoppedIndex((curr) => (curr === playSoundAt ? null : curr));
      }, 220);
    }
    if (joined.length === length && onComplete) {
      onComplete(joined);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    if (disabled) return;
    const cleaned = extractOtpDigitsFromText(raw, length);

    // Multi-digit input (paste or OS SMS autofill)
    if (cleaned.length > 1) {
      const startAt = cleaned.length >= length ? 0 : idx;
      const next = Array.from({ length }, (_, i) => (startAt === 0 ? '' : normalizedDigits[i] ?? ''));
      for (let offset = 0; offset < cleaned.length && startAt + offset < length; offset += 1) {
        next[startAt + offset] = cleaned[offset];
      }
      const nextFocus = Math.min(startAt + cleaned.length - 1, length - 1);
      commitValue(next, nextFocus);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const singleDigits = normalizeDigitsToEnglish(raw).replace(/\D/g, '');
    const digit = singleDigits.slice(-1);
    const next = Array.from({ length }, (_, i) => normalizedDigits[i] ?? '');
    next[idx] = digit;
    commitValue(next, digit ? idx : undefined);

    if (digit && idx < length - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'Backspace') {
      const currChar = normalizedDigits[idx] ?? '';
      if (currChar) {
        const next = Array.from({ length }, (_, i) => normalizedDigits[i] ?? '');
        next[idx] = '';
        commitValue(next);
        e.preventDefault();
        return;
      }
      if (idx > 0) {
        const next = Array.from({ length }, (_, i) => normalizedDigits[i] ?? '');
        next[idx - 1] = '';
        commitValue(next);
        inputRefs.current[idx - 1]?.focus();
        e.preventDefault();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (idx: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const text = extractOtpDigitsFromText(e.clipboardData.getData('text'), length);
    if (!text) return;
    e.preventDefault();
    const startIdx = text.length >= length ? 0 : idx;
    const next = Array.from({ length }, (_, i) => (startIdx === 0 ? '' : normalizedDigits[i] ?? ''));
    for (let offset = 0; offset < text.length && startIdx + offset < length; offset += 1) {
      next[startIdx + offset] = text[offset];
    }
    const focusTarget = Math.min(startIdx + text.length - 1, length - 1);
    commitValue(next, focusTarget);
    inputRefs.current[focusTarget]?.focus();
  };

  const ringRadius = 11;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringRatio = resendSeconds > 0 ? Math.max(0, Math.min(1, countdown / resendSeconds)) : 0;
  const ringDashOffset = ringCircumference * (1 - ringRatio);

  return (
    <div className="space-y-3">
      {/* Segmented OTP Boxes (always LTR flow so 1st -> 5th digits progress naturally) */}
      <div
        key={`otp-row-${shakeSeq}`}
        dir="ltr"
        className={`flex items-center justify-center gap-2 sm:gap-2.5 ${
          status === 'error' ? 'kk-shake' : ''
        }`}
      >
        {Array.from({ length }).map((_, idx) => {
          const char = normalizedDigits[idx] ?? '';
          const isFilled = Boolean(char);
          const isPopped = poppedIndex === idx;

          const stateClasses =
            status === 'error'
              ? 'border-rose-500 dark:border-rose-400 bg-rose-50/70 dark:bg-rose-950/35 text-rose-700 dark:text-rose-200'
              : status === 'success'
                ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-200'
                : isFilled
                  ? 'border-teal-700 dark:border-blue-400 bg-teal-50/60 dark:bg-blue-950/40 text-slate-950 dark:text-white shadow-xs'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';

          return (
            <input
              key={idx}
              ref={(node) => {
                inputRefs.current[idx] = node;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9۰-۹]*"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              enterKeyHint={idx === length - 1 ? 'done' : 'next'}
              maxLength={length}
              disabled={disabled}
              aria-label={`رقم ${toPersianDigits(idx + 1)} کد تایید`}
              value={char ? toPersianDigits(char) : ''}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={(e) => handlePaste(idx, e)}
              className={`w-11 h-12 sm:w-12 sm:h-13 rounded-xl border-2 text-center text-lg sm:text-xl font-black font-mono-num focus:outline-none focus:border-teal-700 dark:focus:border-blue-400 focus:ring-3 focus:ring-teal-600/20 dark:focus:ring-blue-400/25 transition-all duration-150 ${stateClasses} ${
                isPopped ? 'kk-otp-digit-pop' : ''
              }`}
            />
          );
        })}
      </div>

      {/* Resend countdown SVG ring or verified badge */}
      <div className="flex items-center justify-center min-h-[28px]">
        {status === 'success' ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
            <Check className="w-4 h-4" />
            <span>کد تایید شد</span>
          </span>
        ) : countdown > 0 ? (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <svg viewBox="0 0 28 28" className="w-6 h-6 -rotate-90 shrink-0" aria-hidden="true">
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="text-slate-200 dark:text-slate-700"
              />
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="text-teal-700 dark:text-blue-400 transition-all duration-1000 linear"
              />
            </svg>
            <span className="tabular-nums">
              ارسال مجدد کد تا <strong className="font-mono-num text-slate-900 dark:text-slate-100">{toPersianDigits(String(countdown).padStart(2, '0'))}</strong> ثانیه
            </span>
          </div>
        ) : onResend ? (
          <button
            type="button"
            onClick={() => {
              playUiSound('switch');
              setCountdown(resendSeconds);
              onResend();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>ارسال مجدد کد تایید</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
