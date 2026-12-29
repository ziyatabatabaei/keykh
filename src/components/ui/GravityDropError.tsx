import { useEffect, useMemo, useState } from 'react';
import { m } from '@/src/components/ui/MotionPrimitives';
import { prefersReducedMotion } from '@/src/lib/motionTokens';

export interface GravityDropErrorProps {
  /** Increment whenever a wrong password, OTP, or promo/gift-card code occurs */
  triggerSeq: number;
  /** Visible characters/digits to physically drop (OTP digits or promo code) */
  items?: string[];
  /** For passwords: NEVER pass raw characters — render masked dots instead */
  mask?: boolean;
  /** Number of masked dots to drop when mask=true */
  maskCount?: number;
  /** Matches the source input geometry so glyphs fall straight out of their boxes */
  variant?: 'otp' | 'input' | 'dots';
  /** Optional alignment when not using OTP slot spacing */
  align?: 'start' | 'center' | 'end';
  className?: string;
}

interface DropGlyph {
  id: number;
  glyph: string;
  driftX: number;
  dropY: number;
  rotate: number;
  delay: number;
}

function deterministicOffset(index: number, total: number, seed: number): number {
  const spread = total > 1 ? index - (total - 1) / 2 : 0;
  const jitter = ((index * 17 + seed * 13) % 11) - 5;
  return spread * 6 + jitter * 1.8;
}

/**
 * Semantic Gravity Drop Error: when a password, OTP, or promo/gift-card code
 * is wrong, the actual entered glyphs (or masked dots for passwords) physically
 * fall out of the input and bounce away under gravity so the user can retype.
 * Strictly GPU-only (transform + opacity) and respects prefers-reduced-motion.
 */
export function GravityDropError({
  triggerSeq,
  items,
  mask = false,
  maskCount = 6,
  variant = 'dots',
  align = 'center',
  className = '',
}: GravityDropErrorProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [snapshot, setSnapshot] = useState<string[]>([]);

  useEffect(() => {
    if (triggerSeq <= 0 || prefersReducedMotion()) return;
    const nextSnapshot = mask
      ? Array.from({ length: Math.max(4, Math.min(12, maskCount)) }, () => '•')
      : (items ?? []).slice(0, 12);

    const fallback =
      nextSnapshot.length > 0 ? nextSnapshot : Array.from({ length: 5 }, () => '•');

    setSnapshot(fallback);
    setBurstKey(triggerSeq);
    const timer = window.setTimeout(() => {
      setBurstKey((current) => (current === triggerSeq ? 0 : current));
    }, 920);
    return () => window.clearTimeout(timer);
    // Intentionally snapshot only when triggerSeq advances so clearing the input
    // right afterward does NOT erase the falling glyphs mid-animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerSeq]);

  const glyphs = useMemo<DropGlyph[]>(() => {
    const total = snapshot.length;
    return snapshot.map((glyph, idx) => ({
      id: idx,
      glyph,
      driftX: deterministicOffset(idx, total, burstKey),
      dropY: 56 + ((idx * 19 + burstKey * 7) % 24),
      rotate: (((idx * 23 + burstKey * 11) % 52) - 26) * 1.15,
      delay: Math.min(0.18, idx * 0.028),
    }));
  }, [snapshot, burstKey]);

  if (burstKey === 0 || glyphs.length === 0) return null;

  if (variant === 'otp') {
    return (
      <div
        key={`gd-otp-${burstKey}`}
        dir="ltr"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-center gap-2 sm:gap-2.5 overflow-visible ${className}`}
      >
        {glyphs.map((g) => (
          <div
            key={g.id}
            className="w-11 h-12 sm:w-12 sm:h-13 flex items-center justify-center overflow-visible"
          >
            <m.span
              initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
              animate={{
                x: g.driftX,
                y: [0, g.dropY, g.dropY - 12, g.dropY + 26],
                rotate: [0, g.rotate * 0.6, g.rotate, g.rotate * 1.35],
                scale: [1, 1.04, 0.96, 0.72],
                opacity: [1, 1, 0.85, 0],
              }}
              transition={{
                duration: 0.76,
                delay: g.delay,
                times: [0, 0.44, 0.68, 1],
                ease: ['easeIn', 'easeOut', 'easeIn'],
              }}
              className="text-lg sm:text-xl font-black font-mono-num text-rose-600 dark:text-rose-400 drop-shadow-[0_2px_6px_rgba(225,29,72,0.35)] will-change-transform"
            >
              {g.glyph}
            </m.span>
          </div>
        ))}
      </div>
    );
  }

  const justifyClass =
    align === 'start'
      ? 'justify-start'
      : align === 'end'
        ? 'justify-end'
        : 'justify-center';

  return (
    <div
      key={`gd-in-${burstKey}`}
      dir="ltr"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 inset-x-3.5 z-20 flex items-center ${justifyClass} gap-0.5 overflow-visible ${className}`}
    >
      {glyphs.map((g) => (
        <m.span
          key={g.id}
          initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
          animate={{
            x: g.driftX,
            y: [0, g.dropY * 0.88, g.dropY * 0.72, g.dropY * 1.25],
            rotate: [0, g.rotate * 0.5, g.rotate, g.rotate * 1.3],
            scale: [1, 1.05, 0.95, 0.68],
            opacity: [1, 0.98, 0.78, 0],
          }}
          transition={{
            duration: 0.74,
            delay: g.delay,
            times: [0, 0.44, 0.68, 1],
            ease: ['easeIn', 'easeOut', 'easeIn'],
          }}
          className={
            mask
              ? 'inline-block w-2 h-2 mx-0.5 rounded-full bg-rose-500 dark:bg-rose-400 shadow-[0_1px_4px_rgba(225,29,72,0.4)] will-change-transform'
              : 'inline-block text-xs font-extrabold font-mono-num uppercase text-rose-600 dark:text-rose-400 drop-shadow-[0_1px_4px_rgba(225,29,72,0.3)] will-change-transform'
          }
        >
          {mask ? '' : g.glyph}
        </m.span>
      ))}
    </div>
  );
}
