import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

interface SmoothAutoScrollerProps {
  children: ReactNode;
  ariaLabel: string;
  speedPxPerSec?: number;
  className?: string;
  trackClassName?: string;
}

/**
 * Silky 60–120fps seamless infinite horizontal marquee powered purely by GPU-composited
 * CSS `translate3d` (no JS scrollLeft jitter, no speed/pause toolbar clutter).
 * Falls back gracefully to native manual horizontal scrolling under `prefers-reduced-motion`.
 */
export function SmoothAutoScroller({
  children,
  ariaLabel,
  speedPxPerSec = 34,
  className = '',
  trackClassName = '',
}: SmoothAutoScrollerProps) {
  const trackHalfRef = useRef<HTMLDivElement | null>(null);
  const [durationSec, setDurationSec] = useState(38);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const el = trackHalfRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 40) {
        const safeSpeed = Math.max(12, speedPxPerSec);
        const computed = Math.max(18, Math.min(90, width / safeSpeed));
        setDurationSec(Number(computed.toFixed(2)));
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [speedPxPerSec, children]);

  const marqueeStyle = {
    '--kk-marquee-duration': `${durationSec}s`,
  } as CSSProperties;

  if (prefersReducedMotion) {
    return (
      <div
        role="region"
        aria-label={ariaLabel}
        className={`overflow-x-auto pb-2 kk-no-scrollbar ${className}`}
      >
        <div className={`flex gap-4 w-max ${trackClassName}`}>{children}</div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      dir="ltr"
      className={`relative overflow-hidden py-1 kk-marquee-mask ${className}`}
    >
      <div className={`kk-marquee-track ${trackClassName}`} style={marqueeStyle}>
        <div
          ref={trackHalfRef}
          dir="rtl"
          className="flex gap-4 shrink-0 pr-4 items-stretch"
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          dir="rtl"
          className="flex gap-4 shrink-0 pr-4 items-stretch"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
