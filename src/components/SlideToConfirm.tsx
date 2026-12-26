import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { getContrastTextForHex } from '@/src/lib/categoryDecor';
import { playUiSound, triggerHaptic } from '@/src/lib/soundEffects';

interface SlideToConfirmProps {
  label: string;
  confirmedLabel?: string;
  accentHex?: string;
  disabled?: boolean;
  onConfirm: () => void;
  className?: string;
}

/**
 * RTL-native tactile slide-to-confirm control for final booking/payment actions.
 * Drag thumb from right to left (natural RTL gesture). Includes full keyboard
 * support (Enter / Space) so accessibility never depends on dragging alone.
 */
export function SlideToConfirm({
  label,
  confirmedLabel = 'در حال ثبت نهایی...',
  accentHex = '#0f766e',
  disabled = false,
  onConfirm,
  className = '',
}: SlideToConfirmProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number | null>(null);
  const maxTravelRef = useRef<number>(180);
  const lastSlideMilestoneRef = useRef(-1);
  const [dragPx, setDragPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const thumbSize = 44;
  const padding = 4;
  const accentText = getContrastTextForHex(accentHex);

  const commitConfirm = useCallback(() => {
    if (confirmed || disabled) return;
    setConfirmed(true);
    setDragging(false);
    lastSlideMilestoneRef.current = -1;
    playUiSound('booking-confirm', { pan: -0.1, force: true });
    onConfirm();
    window.setTimeout(() => {
      setConfirmed(false);
      setDragPx(0);
    }, 900);
  }, [confirmed, disabled, onConfirm]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || confirmed) return;
    const trackWidth = trackRef.current?.getBoundingClientRect().width ?? 260;
    maxTravelRef.current = Math.max(80, trackWidth - thumbSize - padding * 2);
    startXRef.current = e.clientX;
    lastSlideMilestoneRef.current = 0;
    setDragging(true);
    triggerHaptic('slide-tick', { progressRatio: 0.1, force: true });
    playUiSound('tap', { pan: 0.2, skipHaptic: true });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragging || startXRef.current === null || disabled || confirmed) return;
    // RTL gesture: dragging left produces positive travel distance
    const deltaLeft = startXRef.current - e.clientX;
    const clamped = Math.max(0, Math.min(maxTravelRef.current, deltaLeft));
    setDragPx(clamped);

    const ratio = maxTravelRef.current > 0 ? clamped / maxTravelRef.current : 0;
    const milestones = [0.25, 0.5, 0.72];
    let nextIdx = lastSlideMilestoneRef.current;
    while (nextIdx >= 0 && nextIdx < milestones.length && ratio >= milestones[nextIdx]) {
      playUiSound('slide-tick', { progressRatio: milestones[nextIdx], pan: 0.25 - ratio * 0.5 });
      nextIdx += 1;
    }
    lastSlideMilestoneRef.current = nextIdx;
  };

  const handlePointerEnd = () => {
    if (!dragging) return;
    const ratio = maxTravelRef.current > 0 ? dragPx / maxTravelRef.current : 0;
    startXRef.current = null;
    lastSlideMilestoneRef.current = -1;
    if (ratio >= 0.82) {
      setDragPx(maxTravelRef.current);
      commitConfirm();
    } else {
      if (ratio > 0.12) {
        playUiSound('hold-cancel', { pan: 0.15 });
      }
      setDragging(false);
      setDragPx(0);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || confirmed) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowLeft') {
      e.preventDefault();
      commitConfirm();
    }
  };

  const progress = confirmed
    ? 1
    : maxTravelRef.current > 0
      ? Math.max(0, Math.min(1, dragPx / maxTravelRef.current))
      : 0;

  return (
    <div
      ref={trackRef}
      dir="rtl"
      className={`relative h-[52px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden select-none ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      } ${className}`}
    >
      {/* Progress fill (GPU-only scaleX anchored right for RTL) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 origin-right will-change-transform"
        style={{
          backgroundColor: accentHex,
          opacity: 0.16 + progress * 0.72,
          transform: `scaleX(${Math.max(0.02, progress)})`,
          transition: dragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
        }}
      />

      {/* Centered prompt text */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-14 text-xs sm:text-[13px] font-extrabold transition-opacity duration-150"
        style={{
          color: progress > 0.55 ? accentText : undefined,
          opacity: confirmed ? 1 : Math.max(0.25, 1 - progress * 0.65),
        }}
      >
        <span className={`truncate ${progress <= 0.55 ? 'text-slate-800 dark:text-slate-100' : ''}`}>
          {confirmed ? confirmedLabel : label}
        </span>
      </div>

      {/* Draggable RTL thumb */}
      <button
        type="button"
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        style={{
          right: padding,
          top: padding,
          width: thumbSize,
          height: thumbSize,
          backgroundColor: confirmed ? '#059669' : accentHex,
          color: confirmed ? '#ffffff' : accentText,
          transform: `translate3d(${-dragPx}px, 0, 0)`,
          transition: dragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          touchAction: 'none',
        }}
        className="absolute z-10 rounded-lg shadow-sm inline-flex items-center justify-center cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 will-change-transform"
      >
        {confirmed ? (
          <Check className="w-5 h-5" strokeWidth={2.75} />
        ) : (
          <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
        )}
      </button>
    </div>
  );
}
