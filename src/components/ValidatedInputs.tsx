import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { toPersianDigits } from '@/src/lib/booking';
import {
  formatGroupedNumberDisplay,
  formatPriceFieldCaption,
  parseCleanInteger,
  sanitizeEmailInput,
  sanitizeNumericInput,
  sanitizeSlugValue,
  validateNumericBounds,
  validateStrictEmail,
  validateStrictPhone,
  validateStrictSlug,
  validateStrictUrl,
} from '@/src/lib/formValidation';
import { extractNormalizedIranPhoneInput } from '@/src/lib/phoneFormat';

/* ────────────────────────────────────────────────────────────────────────── *
 * FormattedPriceInput
 * Renders 3-digit grouped numbers INSIDE the field + clean Persian amount
 * subtitle DIRECTLY UNDER the field, blocking non-digit characters on type/paste.
 * ────────────────────────────────────────────────────────────────────────── */

export interface FormattedPriceInputProps {
  id?: string;
  label?: React.ReactNode;
  value: string | number;
  onValueChange: (digitsString: string, numericValue: number) => void;
  placeholder?: string;
  unitLabel?: string;
  allowZeroFreeLabel?: boolean;
  min?: number;
  max?: number;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  inputClassName?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  showCaption?: boolean;
  compactCaption?: boolean;
  ariaLabel?: string;
}

export function FormattedPriceInput({
  id,
  label,
  value,
  onValueChange,
  placeholder = 'مثلاً ۱۵۰,۰۰۰',
  unitLabel = 'تومان',
  allowZeroFreeLabel = true,
  min = 0,
  max,
  required = false,
  disabled = false,
  helperText,
  inputClassName,
  wrapperClassName,
  labelClassName,
  showCaption = true,
  compactCaption = false,
  ariaLabel,
}: FormattedPriceInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextCaretDigitIdxRef = useRef<number | null>(null);

  const rawStr = value === null || value === undefined ? '' : String(value);
  const cleanDigits = sanitizeNumericInput(rawStr, { maxLength: 12 });
  const numericVal = parseCleanInteger(cleanDigits, 0);
  const formattedInside = formatGroupedNumberDisplay(cleanDigits, true);

  const validation = validateNumericBounds(cleanDigits, {
    required,
    min,
    max,
    label: typeof label === 'string' ? label : 'مبلغ',
  });

  useLayoutEffect(() => {
    const targetDigitsBeforeCaret = nextCaretDigitIdxRef.current;
    if (targetDigitsBeforeCaret === null || !inputRef.current) return;
    nextCaretDigitIdxRef.current = null;
    const displayStr = inputRef.current.value;
    let seen = 0;
    let caretPos = displayStr.length;
    if (targetDigitsBeforeCaret === 0) {
      caretPos = 0;
    } else {
      for (let i = 0; i < displayStr.length; i += 1) {
        if (/[0-9۰-۹٠-٩]/.test(displayStr[i])) {
          seen += 1;
          if (seen === targetDigitsBeforeCaret) {
            caretPos = i + 1;
            break;
          }
        }
      }
    }
    try {
      inputRef.current.setSelectionRange(caretPos, caretPos);
    } catch {
      // Ignore selection error on detached input
    }
  }, [formattedInside]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const selStart = e.target.selectionStart ?? rawVal.length;
    const digitsBeforeCaret = sanitizeNumericInput(rawVal.slice(0, selStart)).length;
    nextCaretDigitIdxRef.current = digitsBeforeCaret;

    let nextDigits = sanitizeNumericInput(rawVal, { maxLength: 12 });
    if (nextDigits.length > 1 && nextDigits.startsWith('0')) {
      nextDigits = nextDigits.replace(/^0+/, '') || '0';
    }
    if (typeof max === 'number' && nextDigits !== '') {
      const parsed = Number.parseInt(nextDigits, 10);
      if (Number.isFinite(parsed) && parsed > max) {
        nextDigits = String(max);
      }
    }
    const nextNum = parseCleanInteger(nextDigits, 0);
    onValueChange(nextDigits, nextNum);
  };

  const hasTypedValue = cleanDigits.length > 0;
  const priceCaption = hasTypedValue
    ? formatPriceFieldCaption(numericVal, unitLabel, allowZeroFreeLabel)
    : allowZeroFreeLabel
      ? `در صورت خالی بودن، ${unitLabel} یا ۰ تومان در نظر گرفته می‌شود.`
      : '';

  return (
    <div className={wrapperClassName ?? 'space-y-1.5'}>
      {label ? (
        <label
          htmlFor={inputId}
          className={
            labelClassName ??
            'block text-xs font-bold text-slate-700 dark:text-slate-300'
          }
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="numeric"
          dir="ltr"
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          aria-invalid={!validation.valid && hasTypedValue}
          value={formattedInside}
          onChange={handleChange}
          placeholder={placeholder}
          className={
            inputClassName ??
            `w-full min-h-[40px] rounded-xl border ${
              !validation.valid && hasTypedValue
                ? 'border-rose-500 dark:border-rose-400 focus:border-rose-600'
                : 'border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-blue-400'
            } bg-white dark:bg-slate-950 pl-14 pr-3 py-2 text-right font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none disabled:opacity-60`
          }
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-500 dark:text-slate-400 select-none"
        >
          {unitLabel}
        </span>
      </div>
      {!validation.valid && (hasTypedValue || required) ? (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 leading-relaxed">
          {validation.error}
        </p>
      ) : showCaption && priceCaption ? (
        <p
          className={`${compactCaption ? 'text-[10.5px]' : 'text-[11px]'} font-semibold ${
            numericVal === 0 && hasTypedValue
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-teal-700 dark:text-blue-300'
          } leading-relaxed`}
        >
          {priceCaption}
        </p>
      ) : null}
      {helperText ? (
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * NumericInput
 * Strict numeric-only replacement for `<input type="number">`.
 * Converts Persian/Arabic digits, blocks junk letters/symbols (`e`, `+`, `-`),
 * and validates min/max bounds cleanly.
 * ────────────────────────────────────────────────────────────────────────── */

export interface NumericInputProps {
  id?: string;
  label?: React.ReactNode;
  value: string | number;
  onValueChange: (digitsString: string, numericValue: number) => void;
  min?: number;
  max?: number;
  maxLength?: number;
  allowDecimal?: boolean;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  suffix?: string;
  helperText?: string;
  inputClassName?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  usePersianDisplay?: boolean;
  clampOnBlur?: boolean;
  ariaLabel?: string;
}

export function NumericInput({
  id,
  label,
  value,
  onValueChange,
  min,
  max,
  maxLength = 9,
  allowDecimal = false,
  required = false,
  disabled = false,
  placeholder,
  suffix,
  helperText,
  inputClassName,
  wrapperClassName,
  labelClassName,
  usePersianDisplay = true,
  clampOnBlur = false,
  ariaLabel,
}: NumericInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [touched, setTouched] = useState(false);

  const rawStr = String(value ?? '');
  const allowsMinusOne = min === -1 && rawStr.trim().startsWith('-');
  const cleanDigits = sanitizeNumericInput(rawStr, {
    allowDecimal,
    maxLength,
  });
  const cleanStr = allowsMinusOne
    ? cleanDigits.length > 0
      ? '-1'
      : '-'
    : cleanDigits;
  const displayStr =
    cleanStr === '-'
      ? '-'
      : usePersianDisplay
        ? toPersianDigits(cleanStr)
        : cleanStr;

  const validation =
    cleanStr === '-1' && min === -1
      ? { valid: true, normalized: '-1' }
      : cleanStr === '-' && min === -1
        ? { valid: false, error: 'برای نامحدود عدد -۱ را کامل وارد کنید.', normalized: '-' }
        : validateNumericBounds(cleanStr, {
            required,
            min,
            max,
            allowDecimal,
            label: typeof label === 'string' ? label : 'مقدار',
          });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (min === -1 && raw.trim().startsWith('-')) {
      const rest = sanitizeNumericInput(raw.slice(raw.indexOf('-') + 1), {
        maxLength: 2,
      });
      if (rest === '') {
        onValueChange('-', -1);
        return;
      }
      onValueChange('-1', -1);
      return;
    }

    let next = sanitizeNumericInput(raw, { allowDecimal, maxLength });
    if (!allowDecimal && next.length > 1 && next.startsWith('0')) {
      next = next.replace(/^0+/, '') || '0';
    }
    if (typeof max === 'number' && next !== '' && next !== '0.') {
      const parsed = allowDecimal ? Number.parseFloat(next) : Number.parseInt(next, 10);
      if (Number.isFinite(parsed) && parsed > max) {
        next = String(max);
      }
    }
    const num = next
      ? allowDecimal
        ? Number.parseFloat(next)
        : Number.parseInt(next, 10)
      : 0;
    onValueChange(next, Number.isFinite(num) ? num : 0);
  };

  const handleBlur = () => {
    setTouched(true);
    if (!clampOnBlur || cleanStr === '') return;
    let parsed = allowDecimal ? Number.parseFloat(cleanStr) : Number.parseInt(cleanStr, 10);
    if (!Number.isFinite(parsed)) return;
    if (typeof min === 'number' && parsed < min) parsed = min;
    if (typeof max === 'number' && parsed > max) parsed = max;
    const finalStr = String(parsed);
    if (finalStr !== cleanStr) {
      onValueChange(finalStr, parsed);
    }
  };

  const showError = !validation.valid && (touched || cleanStr.length > 0);

  return (
    <div className={wrapperClassName ?? 'space-y-1.5'}>
      {label ? (
        <label
          htmlFor={inputId}
          className={
            labelClassName ??
            'block text-xs font-bold text-slate-700 dark:text-slate-300'
          }
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          id={inputId}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          dir="ltr"
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          aria-invalid={showError}
          value={displayStr}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={
            inputClassName ??
            `w-full min-h-[40px] rounded-xl border ${
              showError
                ? 'border-rose-500 dark:border-rose-400 focus:border-rose-600'
                : 'border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-blue-400'
            } bg-white dark:bg-slate-950 ${suffix ? 'pl-12' : 'pl-3'} pr-3 py-2 text-right font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none disabled:opacity-60`
          }
        />
        {suffix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-500 dark:text-slate-400 select-none"
          >
            {suffix}
          </span>
        ) : null}
      </div>
      {showError ? (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 leading-relaxed">
          {validation.error}
        </p>
      ) : helperText ? (
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── *
 * ValidatedInput
 * Strict typed input for `email`, `phone`, `landline`, `url`, `slug`.
 * Prevents junk characters on type/paste and surfaces crisp inline feedback.
 * ────────────────────────────────────────────────────────────────────────── */

export type ValidatedFieldKind = 'email' | 'phone' | 'landline' | 'url' | 'slug';

export interface ValidatedInputProps {
  id?: string;
  kind: ValidatedFieldKind;
  label?: React.ReactNode;
  value: string;
  onChange: (nextValue: string) => void;
  onValidityChange?: (isValid: boolean) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  autoComplete?: string;
  helperText?: string;
  inputClassName?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  ariaLabel?: string;
  forceShowError?: boolean;
}

export function ValidatedInput({
  id,
  kind,
  label,
  value,
  onChange,
  onValidityChange,
  required = false,
  disabled = false,
  placeholder,
  autoComplete,
  helperText,
  inputClassName,
  wrapperClassName,
  labelClassName,
  ariaLabel,
  forceShowError = false,
}: ValidatedInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [touched, setTouched] = useState(false);

  const result = (() => {
    switch (kind) {
      case 'email':
        return validateStrictEmail(value, { required });
      case 'phone':
        return validateStrictPhone(value, { required, allowLandline: false });
      case 'landline':
        return validateStrictPhone(value, { required, allowLandline: true });
      case 'url':
        return validateStrictUrl(value, { required, allowRelative: true });
      case 'slug':
        return validateStrictSlug(value, { required });
    }
  })();

  useEffect(() => {
    onValidityChange?.(result.valid);
  }, [onValidityChange, result.valid]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    let next = raw;
    if (kind === 'email') {
      next = sanitizeEmailInput(raw);
    } else if (kind === 'phone' || kind === 'landline') {
      next = extractNormalizedIranPhoneInput(raw).replace(/\D/g, '').slice(0, 11);
    } else if (kind === 'slug') {
      next = sanitizeSlugValue(raw);
    } else if (kind === 'url') {
      next = raw.replace(/\s+/g, '');
    }
    onChange(next);
  };

  const showError = !result.valid && (touched || forceShowError);
  const inputType = kind === 'email' ? 'email' : kind === 'url' ? 'url' : kind === 'phone' || kind === 'landline' ? 'tel' : 'text';
  const inputMode = kind === 'email' ? 'email' : kind === 'url' ? 'url' : kind === 'phone' || kind === 'landline' ? 'tel' : 'text';
  const defaultAutoComplete =
    autoComplete ??
    (kind === 'email' ? 'email' : kind === 'phone' || kind === 'landline' ? 'tel' : kind === 'url' ? 'url' : 'off');

  const displayValue =
    kind === 'phone' || kind === 'landline' ? toPersianDigits(value) : value;

  return (
    <div className={wrapperClassName ?? 'space-y-1.5'}>
      {label ? (
        <label
          htmlFor={inputId}
          className={
            labelClassName ??
            'block text-xs font-bold text-slate-700 dark:text-slate-300'
          }
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        type={inputType}
        inputMode={inputMode}
        dir="ltr"
        autoComplete={defaultAutoComplete}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-invalid={showError}
        value={displayValue}
        onChange={handleChange}
        onBlur={() => setTouched(true)}
        placeholder={placeholder}
        className={
          inputClassName ??
          `w-full min-h-[40px] rounded-xl border ${
            showError
              ? 'border-rose-500 dark:border-rose-400 focus:border-rose-600'
              : 'border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-blue-400'
          } bg-white dark:bg-slate-950 px-3 py-2 text-left font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none disabled:opacity-60`
        }
      />
      {showError ? (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 leading-relaxed">
          {result.error}
        </p>
      ) : helperText ? (
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
