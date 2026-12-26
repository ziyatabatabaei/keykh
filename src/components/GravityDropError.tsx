import { useEffect, useState } from 'react';
import { m } from '@/src/components/MotionPrimitives';
import { prefersReducedMotion } from '@/src/lib/motionTokens';

interface GravityDropErrorProps {
  /** Increment whenever a wrong password, OTP, or promo/gift-card code occurs */
  triggerSeq: number;
  /** Optional alignment along the field width */
  align?: 'start' | 'center' | 'end';
  className?: string;
}

const DROP_PARTICLES = [
  { id: 0, dx: -56, dy: 28, size: 6, delay: 0 },
  { id: 1, dx: -30, dy: 34, size: 5, delay: 0.03 },
  { id: 2, dx: -8, dy: 38, size: 6.5, delay: 0.01 },
  { id: 3, dx: 14, dy: 32, size: 4.5, delay: 0.045 },
  { id: 4, dx: 36, dy: 36, size: 6, delay: 0.02 },
  { id: 5, dx: 58, dy: 26, size: 5, delay: 0.05 },
];

/**
 * Semantic Gravity Drop Error burst reserved strictly for invalid password,
 * invalid OTP, and invalid discount/gift-card codes. Uses GPU-only transforms.
 */
export function GravityDropError({
  triggerSeq,
  align = 'center',
  className = '',
}: GravityDropErrorProps) {
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (triggerSeq <= 0 || prefersReducedMotion()) return;
    setBurstKey(triggerSeq);
    const timer = window.setTimeout(() => {
      setBurstKey((current) => (current === triggerSeq ? 0 : current));
    }, 760);
    return () => window.clearTimeout(timer);
  }, [triggerSeq]);

  if (burstKey === 0) return null;

  const justifyClass =
    align === 'start'
      ? 'justify-start'
      : align === 'end'
        ? 'justify-end'
        : 'justify-center';

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className={`pointer-events-none relative h-0 w-full flex ${justifyClass} overflow-visible ${className}`}
    >
      {DROP_PARTICLES.map((p) => (
        <m.span
          key={p.id}
          initial={{ x: p.dx * 0.3, y: -4, scale: 1, opacity: 0.96 }}
          animate={{
            x: p.dx,
            y: [0, p.dy, p.dy - 9, p.dy + 12],
            scale: [1, 1.05, 0.9, 0.55],
            opacity: [0.95, 0.95, 0.72, 0],
          }}
          transition={{
            duration: 0.68,
            delay: p.delay,
            times: [0, 0.42, 0.68, 1],
            ease: ['easeIn', 'easeOut', 'easeIn'],
          }}
          style={{ width: p.size, height: p.size }}
          className="absolute top-0 rounded-full bg-rose-500 dark:bg-rose-400 shadow-[0_1px_4px_rgba(225,29,72,0.35)]"
        />
      ))}
    </div>
  );
}
