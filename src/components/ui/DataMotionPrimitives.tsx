import { useEffect, useRef, useState } from 'react';
import { m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, prefersReducedMotion } from '@/src/lib/motionTokens';
import { toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';

interface RollingNumberTickerProps {
  value: number;
  formatter?: (val: number) => string;
  playAudio?: boolean;
  soundPan?: number;
  className?: string;
}

/**
 * Smooth GPU/rAF eased counter with localized Persian formatting and optional tactile tick-roll sound.
 * Degrades immediately to static output under SSR, headless DOM shims, and prefers-reduced-motion.
 */
export function RollingNumberTicker({
  value,
  formatter = (n) => toPersianDigits(Math.round(n)),
  playAudio = false,
  soundPan = 0,
  className = '',
}: RollingNumberTickerProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const prevValueRef = useRef<number>(safeTarget);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const canAnimate =
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function' &&
      typeof IntersectionObserver !== 'undefined' &&
      !prefersReducedMotion();

    if (!canAnimate) {
      prevValueRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const from = hasMountedRef.current ? prevValueRef.current : 0;
    const isInitialZeroStart = !hasMountedRef.current && safeTarget > 0;
    hasMountedRef.current = true;

    if (from === safeTarget) {
      setDisplayValue(safeTarget);
      return;
    }

    const startVal = isInitialZeroStart ? Math.round(safeTarget * 0.6) : from;
    const duration = 520;
    const startTs = performance.now();
    let rafId = 0;
    let ticksFired = 0;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const t = Math.min(1, Math.max(0, elapsed / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (safeTarget - startVal) * eased;
      setDisplayValue(Math.round(next));

      if (playAudio && !isInitialZeroStart && ticksFired < 1 && t > 0.45) {
        ticksFired += 1;
        playUiSound('tick-roll', { pan: soundPan });
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevValueRef.current = safeTarget;
        setDisplayValue(safeTarget);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      prevValueRef.current = safeTarget;
    };
  }, [safeTarget, playAudio, soundPan]);

  return <span className={`tabular-nums ${className}`}>{formatter(displayValue)}</span>;
}

interface AnimatedProgressBarProps {
  percent: number;
  orientation?: 'horizontal' | 'vertical';
  origin?: 'right' | 'left' | 'bottom';
  trackClassName?: string;
  barClassName?: string;
  pan?: number;
  playSoundOnUpdate?: boolean;
  playSoundOnHover?: boolean;
  delay?: number;
  title?: string;
}

/**
 * GPU-composited scaleX / scaleY animated bar for charts, analytics series, and quota meters.
 * Fires pitch-scaled Web Audio feedback matching normalized fill percentage on hover/change.
 */
export function AnimatedProgressBar({
  percent,
  orientation = 'horizontal',
  origin = orientation === 'vertical' ? 'bottom' : 'right',
  trackClassName = 'h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden',
  barClassName = 'bg-teal-700 dark:bg-blue-500 rounded-full',
  pan = 0,
  playSoundOnUpdate = false,
  playSoundOnHover = false,
  delay = 0,
  title,
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const ratio = Math.max(0.03, clamped / 100);
  const prevRatioRef = useRef(ratio);
  const canObserve =
    typeof window !== 'undefined' && typeof IntersectionObserver !== 'undefined';

  useEffect(() => {
    if (!playSoundOnUpdate || prefersReducedMotion()) return;
    if (Math.abs(ratio - prevRatioRef.current) >= 0.04) {
      prevRatioRef.current = ratio;
      playUiSound('progress', { progressRatio: ratio, pan });
    }
  }, [ratio, playSoundOnUpdate, pan]);

  const transformOrigin =
    orientation === 'vertical'
      ? 'bottom center'
      : origin === 'left'
        ? 'left center'
        : 'right center';

  return (
    <div
      title={title}
      onMouseEnter={() => {
        if (!playSoundOnHover || prefersReducedMotion()) return;
        playUiSound('progress', { progressRatio: ratio, pan });
      }}
      className={trackClassName}
    >
      <m.div
        initial={
          canObserve
            ? orientation === 'vertical'
              ? { scaleY: 0.08 }
              : { scaleX: 0.04 }
            : false
        }
        whileInView={
          canObserve
            ? orientation === 'vertical'
              ? { scaleY: ratio }
              : { scaleX: ratio }
            : undefined
        }
        animate={
          !canObserve
            ? orientation === 'vertical'
              ? { scaleY: ratio }
              : { scaleX: ratio }
            : undefined
        }
        viewport={canObserve ? { once: true, amount: 0.1 } : undefined}
        transition={{ duration: 0.56, delay, ease: KK_EASE_OUT }}
        style={{ transformOrigin }}
        className={`w-full h-full will-change-transform ${barClassName}`}
      />
    </div>
  );
}
