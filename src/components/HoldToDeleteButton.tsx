import { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { playUiSound, triggerHaptic } from '@/src/lib/soundEffects';
import { prefersReducedMotion } from '@/src/lib/motionTokens';

interface HoldToDeleteButtonProps {
  label: string;
  holdHint?: string;
  holdDurationMs?: number;
  disabled?: boolean;
  onComplete: () => void;
  className?: string;
}

/**
 * Tactile destructive confirmation button requiring a brief press-and-hold
 * (~850ms) so managers and customers cannot accidentally delete records.
 * Supports pointer touch/mouse hold as well as keyboard Enter/Space hold.
 */
export function HoldToDeleteButton({
  label,
  holdHint = 'برای حذف نگه دارید',
  holdDurationMs = 850,
  disabled = false,
  onComplete,
  className = '',
}: HoldToDeleteButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startAtRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const lastMilestoneRef = useRef(-1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stopLoop = useCallback((resetVisual: boolean) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startAtRef.current = null;
    lastMilestoneRef.current = -1;
    setHolding(false);
    if (resetVisual && !completedRef.current) {
      setProgress(0);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const startHold = useCallback(() => {
    if (disabled || completedRef.current) return;

    if (prefersReducedMotion()) {
      completedRef.current = true;
      setCompleted(true);
      setProgress(1);
      playUiSound('delete', { force: true });
      onCompleteRef.current();
      return;
    }

    stopLoop(false);
    setHolding(true);
    setProgress(0);
    lastMilestoneRef.current = 0;
    startAtRef.current = performance.now();
    playUiSound('hold-tick', { progressRatio: 0.08 });

    const milestones = [0.2, 0.4, 0.6, 0.78, 0.92];

    const step = (now: number) => {
      if (startAtRef.current === null || completedRef.current) return;
      const elapsed = now - startAtRef.current;
      const ratio = Math.min(1, elapsed / Math.max(250, holdDurationMs));
      setProgress(ratio);

      let nextIdx = lastMilestoneRef.current;
      while (nextIdx < milestones.length && ratio >= milestones[nextIdx]) {
        playUiSound('hold-tick', { progressRatio: milestones[nextIdx] });
        nextIdx += 1;
      }
      lastMilestoneRef.current = nextIdx;

      if (ratio >= 1) {
        completedRef.current = true;
        setCompleted(true);
        setHolding(false);
        rafRef.current = null;
        playUiSound('delete', { force: true });
        onCompleteRef.current();
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [disabled, holdDurationMs, stopLoop]);

  const cancelHold = useCallback(() => {
    if (completedRef.current) return;
    if (startAtRef.current !== null) {
      playUiSound('hold-cancel');
    }
    stopLoop(true);
  }, [stopLoop]);

  const activeText = completed
    ? 'انجام شد'
    : holding
      ? `${Math.round(progress * 100).toLocaleString('fa-IR')}٪ — رها نکنید`
      : label;

  return (
    <div className="flex-1 min-w-0 space-y-1">
      <button
        type="button"
        disabled={disabled || completed}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          triggerHaptic('hold-tick', { progressRatio: 0.08, force: true });
          e.currentTarget.setPointerCapture?.(e.pointerId);
          startHold();
        }}
        onPointerUp={cancelHold}
        onPointerCancel={cancelHold}
        onPointerLeave={cancelHold}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            startHold();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            cancelHold();
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={`${label} — ${holdHint}`}
        className={`relative w-full min-h-[42px] overflow-hidden rounded-xl border border-rose-600/80 dark:border-rose-500/80 bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-200 px-3.5 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 select-none touch-none transition-transform duration-150 cursor-pointer disabled:opacity-60 ${
          holding ? 'scale-[0.98]' : 'hover:bg-rose-100/80 dark:hover:bg-rose-950/70'
        } ${className}`}
      >
        <span
          aria-hidden="true"
          style={{
            transform: `scaleX(${progress})`,
            transformOrigin: 'right center',
          }}
          className="absolute inset-0 bg-rose-600 dark:bg-rose-500 pointer-events-none transition-none"
        />
        <span
          className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-100 ${
            progress > 0.45 ? 'text-white' : ''
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{activeText}</span>
        </span>
      </button>
      <p className="text-[10.5px] font-medium text-center text-rose-700/90 dark:text-rose-300/90 leading-4">
        {holdHint}
      </p>
    </div>
  );
}
