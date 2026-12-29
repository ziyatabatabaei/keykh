import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { playUiSound } from '@/src/lib/soundEffects';

export type StatefulButtonPhase = 'idle' | 'loading' | 'success' | 'error';

interface StatefulButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  children: ReactNode;
  icon?: ReactNode;
  /** Controlled status override; if omitted, managed automatically from onClick result */
  status?: StatefulButtonPhase;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  resetAfterMs?: number;
  playSound?: boolean;
  /**
   * Optional click handler. Returning `false` triggers brief error shake feedback;
   * returning `true` or resolving a Promise shows brief success confirmation.
   */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void | boolean | Promise<void | boolean>;
}

export function StatefulButton({
  children,
  icon,
  status,
  loadingLabel = 'در حال ثبت...',
  successLabel = 'انجام شد',
  errorLabel = 'تلاش مجدد',
  resetAfterMs = 1400,
  playSound = true,
  onClick,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: StatefulButtonProps) {
  const [internalPhase, setInternalPhase] = useState<StatefulButtonPhase>('idle');
  const [shakeSeq, setShakeSeq] = useState(0);
  const timerRef = useRef<number | null>(null);

  const effectivePhase = status ?? internalPhase;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const scheduleReset = (delay: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setInternalPhase('idle');
      timerRef.current = null;
    }, delay);
  };

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || effectivePhase === 'loading') return;

    if (!onClick) {
      if (playSound) playUiSound('tap');
      return;
    }

    try {
      const result = onClick(e);
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        if (!status) setInternalPhase('loading');
        if (playSound) playUiSound('tap');
        const resolved = await result;
        if (!status) {
          if (resolved === false) {
            setInternalPhase('error');
            setShakeSeq((s) => s + 1);
            if (playSound) playUiSound('error');
            scheduleReset(950);
          } else {
            setInternalPhase('success');
            if (playSound) playUiSound('success');
            scheduleReset(resetAfterMs);
          }
        }
      } else if (result === false) {
        if (!status) {
          setInternalPhase('error');
          setShakeSeq((s) => s + 1);
          scheduleReset(950);
        }
        if (playSound) playUiSound('error');
      } else if (result === true) {
        if (!status) {
          setInternalPhase('success');
          scheduleReset(resetAfterMs);
        }
        if (playSound) playUiSound('success');
      } else if (playSound) {
        playUiSound('tap');
      }
    } catch {
      if (!status) {
        setInternalPhase('error');
        setShakeSeq((s) => s + 1);
        scheduleReset(950);
      }
      if (playSound) playUiSound('error');
    }
  };

  const phaseStyle =
    effectivePhase === 'success'
      ? '!bg-emerald-600 dark:!bg-emerald-500 !text-white dark:!text-slate-950 !border-emerald-500 dark:!border-emerald-400'
      : effectivePhase === 'error'
        ? '!bg-rose-600 dark:!bg-rose-500 !text-white !border-rose-500 kk-shake'
        : '';

  return (
    <button
      key={effectivePhase === 'error' ? `sb-err-${shakeSeq}` : 'sb-main'}
      type={type}
      disabled={disabled || effectivePhase === 'loading'}
      aria-busy={effectivePhase === 'loading'}
      onClick={handleClick}
      className={`kk-stateful-btn relative inline-flex items-center justify-center gap-2 transition-all duration-200 ${className} ${phaseStyle}`}
      {...rest}
    >
      {effectivePhase === 'loading' ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span className="truncate">{loadingLabel}</span>
        </>
      ) : effectivePhase === 'success' ? (
        <>
          <Check className="w-4 h-4 shrink-0 kk-otp-digit-pop" aria-hidden="true" />
          <span className="truncate">{successLabel}</span>
        </>
      ) : effectivePhase === 'error' ? (
        <>
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{errorLabel}</span>
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}
