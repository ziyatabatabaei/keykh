import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, Copy } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_SNAPPY } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

interface LiquidCopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  style?: CSSProperties;
  className?: string;
  onCopied?: () => void;
}

/**
 * Tactile copy trigger with liquid droplet ripple and spring icon morph.
 */
export function LiquidCopyButton({
  value,
  label = 'کپی',
  copiedLabel = 'کپی شد',
  ariaLabel = 'کپی در حافظه',
  style,
  className = '',
  onCopied,
}: LiquidCopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    const finish = () => {
      setCopied(true);
      setRippleKey((k) => k + 1);
      playUiSound('copy', { pan: 0.12 });
      onCopied?.();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1900);
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(value)
        .then(finish)
        .catch(() => {
          finish();
        });
      return;
    }
    finish();
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : ariaLabel}
      style={style}
      className={`kk-press relative overflow-hidden inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer select-none ${
        copied
          ? 'border-emerald-500/60 dark:border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
          : ''
      } ${className}`}
    >
      {rippleKey > 0 && copied && (
        <span
          key={rippleKey}
          aria-hidden="true"
          className="kk-liquid-copy-ripple pointer-events-none absolute inset-0 m-auto h-10 w-10 rounded-full bg-emerald-400/35"
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <m.span
            key="copied"
            initial={{ opacity: 0, scale: 0.65, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: KK_SPRING_SNAPPY }}
            exit={{ opacity: 0, scale: 0.7, y: -3, transition: { duration: 0.12, ease: KK_EASE_OUT } }}
            className="relative z-10 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.75} />
            <span>{copiedLabel}</span>
          </m.span>
        ) : (
          <m.span
            key="copy"
            initial={{ opacity: 0, scale: 0.85, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: KK_SPRING_SNAPPY }}
            exit={{ opacity: 0, scale: 0.8, y: -3, transition: { duration: 0.12, ease: KK_EASE_OUT } }}
            className="relative z-10 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </m.span>
        )}
      </AnimatePresence>
    </button>
  );
}
