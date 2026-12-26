import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Smartphone } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/MotionPrimitives';
import { toPersianDigits } from '@/src/lib/booking';
import { KK_EASE_OUT, KK_SPRING_PILL, KK_SPRING_SNAPPY } from '@/src/lib/motionTokens';
import {
  detectIranOperator,
  extractNormalizedIranPhoneInput,
  formatIranMobileDisplay,
  isValidIranMobile,
  normalizeDigitsToEnglish,
} from '@/src/lib/phoneFormat';
import { playUiSound } from '@/src/lib/soundEffects';

interface RhythmicPhoneInputProps {
  id?: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  autoComplete?: string;
  allowEmail?: boolean;
  disabled?: boolean;
}

/**
 * Signature Iranian mobile phone input:
 * - Native `<input>` stays 100% intact for mobile numeric keyboard, autofill & paste.
 * - Directly inside the same single frame (hairline divider, zero nested boxes),
 *   displays a 4-3-4 rhythmic 11-slot digit visualizer with spring character pops,
 *   stereo ascending key tones, and an animated operator lock-in badge.
 */
export function RhythmicPhoneInput({
  id,
  label,
  value,
  onChange,
  placeholder = '09123456789',
  autoComplete = 'tel',
  allowEmail = false,
  disabled = false,
}: RhythmicPhoneInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [focused, setFocused] = useState(false);

  const trimmed = value.trim();
  const isEmailInput = useMemo(() => {
    if (!allowEmail || !trimmed) return false;
    return /[@a-zA-Z]/.test(trimmed);
  }, [allowEmail, trimmed]);

  const digits = useMemo(() => {
    if (isEmailInput) return '';
    return normalizeDigitsToEnglish(value).replace(/\D/g, '').slice(0, 11);
  }, [isEmailInput, value]);

  const operator = useMemo(() => (isEmailInput ? null : detectIranOperator(value)), [isEmailInput, value]);
  const validPhone = useMemo(() => !isEmailInput && isValidIranMobile(value), [isEmailInput, value]);

  const prevDigitsLenRef = useRef<number>(digits.length);
  const prevOperatorNameRef = useRef<string | null>(operator?.name ?? null);
  const prevValidRef = useRef<boolean>(validPhone);

  useEffect(() => {
    const opName = operator?.name ?? null;
    if (opName && opName !== prevOperatorNameRef.current) {
      playUiSound('lock-in', { pan: -0.2 });
    }
    prevOperatorNameRef.current = opName;
  }, [operator]);

  useEffect(() => {
    if (validPhone && !prevValidRef.current) {
      playUiSound('lock-in', { pan: 0.25 });
    }
    prevValidRef.current = validPhone;
  }, [validPhone]);

  useEffect(() => {
    prevDigitsLenRef.current = digits.length;
  }, [digits]);

  const handleInputChange = (raw: string) => {
    const nextVal = extractNormalizedIranPhoneInput(raw);
    const nextLooksEmail = allowEmail && /[@a-zA-Z]/.test(nextVal);
    if (!nextLooksEmail) {
      const nextDigits = normalizeDigitsToEnglish(nextVal).replace(/\D/g, '').slice(0, 11);
      const prevLen = prevDigitsLenRef.current;
      if (nextDigits.length > prevLen) {
        const idx = Math.max(0, nextDigits.length - 1);
        const pan = -0.36 + (Math.min(10, idx) / 10) * 0.72;
        playUiSound('key', { stepIndex: idx, pan });
      } else if (nextDigits.length < prevLen) {
        playUiSound('tap', { pan: -0.15 });
      }
      prevDigitsLenRef.current = nextDigits.length;
    }
    onChange(nextVal);
  };

  const showMatrix = !isEmailInput && (focused || digits.length > 0);
  const slotGroups: Array<{ indices: number[]; key: string }> = [
    { key: 'g1', indices: [0, 1, 2, 3] },
    { key: 'g2', indices: [4, 5, 6] },
    { key: 'g3', indices: [7, 8, 9, 10] },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[20px]">
        <label htmlFor={inputId} className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>

        <AnimatePresence mode="wait">
          {operator ? (
            <m.span
              key={operator.name}
              initial={{ opacity: 0, x: -10, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1, transition: KK_SPRING_PILL }}
              exit={{ opacity: 0, x: 8, scale: 0.92, transition: { duration: 0.14, ease: KK_EASE_OUT } }}
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-600/25 dark:border-blue-400/30 bg-teal-50/85 dark:bg-blue-950/50 px-2 py-0.5 text-[10.5px] font-extrabold text-teal-800 dark:text-blue-200"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  operator.tone === 'amber'
                    ? 'bg-amber-500'
                    : operator.tone === 'indigo'
                      ? 'bg-indigo-500'
                      : operator.tone === 'emerald'
                        ? 'bg-emerald-500'
                        : 'bg-teal-600 dark:bg-blue-400'
                }`}
                aria-hidden="true"
              />
              <span>{operator.name}</span>
            </m.span>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Single cohesive outer shell (zero nested boxes) */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`rounded-xl border bg-white dark:bg-slate-950 transition-all overflow-hidden ${
          validPhone
            ? 'border-emerald-500/75 dark:border-emerald-400/70 ring-2 ring-emerald-500/10'
            : focused
              ? 'border-teal-700 dark:border-blue-400 ring-2 ring-teal-600/15 dark:ring-blue-400/20'
              : 'border-slate-300 dark:border-slate-700'
        }`}
      >
        <div className="relative flex items-center">
          <input
            ref={inputRef}
            id={inputId}
            type={allowEmail ? 'text' : 'tel'}
            inputMode={allowEmail ? undefined : 'tel'}
            autoComplete={autoComplete}
            disabled={disabled}
            value={value}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={placeholder}
            dir="ltr"
            className="w-full bg-transparent pl-9 pr-3.5 py-2.5 text-sm font-bold font-mono-num tracking-wider text-slate-900 dark:text-slate-100 placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <span
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            {validPhone ? (
              <m.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1, transition: KK_SPRING_SNAPPY }}
                className="inline-flex"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </m.span>
            ) : (
              <Smartphone className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            )}
          </span>
        </div>

        {/* Hairline-divided 11-slot rhythmic digit bar inside the exact same frame */}
        <AnimatePresence initial={false}>
          {showMatrix && (
            <m.div
              key="phone-matrix"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto', transition: { duration: 0.18, ease: KK_EASE_OUT } }}
              exit={{ opacity: 0, height: 0, transition: { duration: 0.14, ease: KK_EASE_OUT } }}
              className="overflow-hidden border-t border-slate-200/80 dark:border-slate-800/90 bg-slate-50/70 dark:bg-slate-900/55"
            >
              <div
                dir="ltr"
                aria-hidden="true"
                className="px-2 sm:px-3 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 select-none"
              >
                <div className="flex items-center gap-1 sm:gap-2 font-mono-num text-[11px] sm:text-[12px] font-black">
                  {slotGroups.map((group, gIdx) => (
                    <div key={group.key} className="flex items-center gap-0.5 sm:gap-1">
                      {gIdx > 0 && (
                        <span className="text-slate-300 dark:text-slate-600 text-[10px] mx-0.5">·</span>
                      )}
                      {group.indices.map((slotIdx) => {
                        const ch = digits[slotIdx] ?? '';
                        const isFilled = Boolean(ch);
                        const isNext = focused && slotIdx === digits.length;
                        return (
                          <span
                            key={slotIdx}
                            className={`relative w-[15px] sm:w-[17px] h-[20px] sm:h-[22px] flex items-center justify-center rounded-md transition-colors ${
                              validPhone
                                ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10'
                                : isFilled
                                  ? 'text-teal-800 dark:text-blue-200 bg-teal-600/10 dark:bg-blue-500/15'
                                  : isNext
                                    ? 'text-slate-400 bg-white dark:bg-slate-800 ring-1 ring-teal-600/45 dark:ring-blue-400/50'
                                    : 'text-slate-300 dark:text-slate-600'
                            }`}
                          >
                            <AnimatePresence mode="popLayout" initial={false}>
                              {isFilled ? (
                                <m.span
                                  key={`${slotIdx}-${ch}`}
                                  initial={{ opacity: 0, y: 6, scale: 0.65 }}
                                  animate={{ opacity: 1, y: 0, scale: 1, transition: KK_SPRING_SNAPPY }}
                                  exit={{ opacity: 0, y: -5, scale: 0.7, transition: { duration: 0.1 } }}
                                >
                                  {toPersianDigits(ch)}
                                </m.span>
                              ) : (
                                <m.span
                                  key={`dot-${slotIdx}`}
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: isNext ? 0.85 : 0.45 }}
                                  className="text-[10px]"
                                >
                                  •
                                </m.span>
                              )}
                            </AnimatePresence>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <span className="text-[10px] font-bold tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap" dir="rtl">
                  {validPhone
                    ? 'تکمیل شد'
                    : `${toPersianDigits(digits.length)} از ${toPersianDigits(11)}`}
                </span>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {validPhone && (
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-mono-num text-left" dir="ltr">
          {toPersianDigits(formatIranMobileDisplay(value))}
        </div>
      )}
    </div>
  );
}
