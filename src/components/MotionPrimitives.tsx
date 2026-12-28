import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  KK_EASE_OUT,
  KK_SPRING_MODAL,
  prefersReducedMotion,
} from '@/src/lib/motionTokens';
import { playUiSound, type UiSoundEffect } from '@/src/lib/soundEffects';

export { AnimatePresence, m };

/**
 * Reactive SSR/Node-shim-safe hook tracking whether `html.dark` is active.
 */
export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined' || !document.documentElement?.classList) {
      return false;
    }
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (typeof document === 'undefined' || !document.documentElement?.classList) return;
    const root = document.documentElement;
    const sync = () => {
      setIsDark(root.classList.contains('dark'));
    };
    sync();
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

let scrollChoreographyEngaged = false;
let scrollEngagementInstalled = false;

function ensureScrollEngagementTracked(): void {
  if (
    typeof window === 'undefined' ||
    typeof window.addEventListener !== 'function' ||
    scrollEngagementInstalled
  ) {
    return;
  }
  scrollEngagementInstalled = true;
  const markEngaged = () => {
    scrollChoreographyEngaged = true;
  };
  window.addEventListener('wheel', markEngaged, { passive: true, once: true });
  window.addEventListener('touchmove', markEngaged, { passive: true, once: true });
  window.addEventListener('pointerdown', markEngaged, { passive: true, once: true });
  window.addEventListener('keydown', markEngaged, { passive: true, once: true });
}

/**
 * Root LazyMotion wrapper reducing client bundle size while enabling real
 * AnimatePresence exits and respecting OS prefers-reduced-motion.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  useEffect(() => {
    ensureScrollEngagementTracked();
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

function ScrollJourneyBeamActive({ className = '' }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      data-scroll-journey-beam="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden ${className}`}
    >
      <m.div
        style={{ scaleX, transformOrigin: 'right center' }}
        className="h-full w-full bg-gradient-to-l from-teal-700 via-emerald-500 to-teal-500 dark:from-blue-500 dark:via-sky-400 dark:to-indigo-400 will-change-transform"
      />
    </div>
  );
}

/**
 * GPU-composited RTL page reading / journey progress beam anchored under the sticky Navbar.
 */
export function ScrollJourneyBeam({ className = '' }: { className?: string }) {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !document.documentElement ||
    typeof window.addEventListener !== 'function'
  ) {
    return (
      <div
        aria-hidden="true"
        data-scroll-journey-beam="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden ${className}`}
      />
    );
  }
  return <ScrollJourneyBeamActive className={className} />;
}

export type ScrollChoreographyVariant =
  | 'map-emerge'
  | 'board-glide'
  | 'spotlight-rise'
  | 'showcase-stage'
  | 'faq-unfold'
  | 'cta-lift';

const SCROLL_CHOREOGRAPHY_VARIANTS: Record<
  ScrollChoreographyVariant,
  {
    initial: { opacity: number; x?: number; y?: number; scale?: number };
    visible: { opacity: number; x?: number; y?: number; scale?: number };
    duration: number;
  }
> = {
  'map-emerge': {
    initial: { opacity: 0, y: 20, scale: 0.985 },
    visible: { opacity: 1, y: 0, scale: 1 },
    duration: 0.52,
  },
  'board-glide': {
    initial: { opacity: 0, x: 24, y: 10 },
    visible: { opacity: 1, x: 0, y: 0 },
    duration: 0.54,
  },
  'spotlight-rise': {
    initial: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0 },
    duration: 0.5,
  },
  'showcase-stage': {
    initial: { opacity: 0, scale: 0.968, y: 16 },
    visible: { opacity: 1, scale: 1, y: 0 },
    duration: 0.56,
  },
  'faq-unfold': {
    initial: { opacity: 0, x: -20, y: 10 },
    visible: { opacity: 1, x: 0, y: 0 },
    duration: 0.5,
  },
  'cta-lift': {
    initial: { opacity: 0, y: 26, scale: 0.975 },
    visible: { opacity: 1, y: 0, scale: 1 },
    duration: 0.54,
  },
};

interface ScrollChoreographyProps {
  variant: ScrollChoreographyVariant;
  revealSound?: UiSoundEffect;
  pan?: number;
  className?: string;
  children: ReactNode;
}

export function ScrollChoreography({
  variant,
  revealSound,
  pan = 0,
  className = '',
  children,
}: ScrollChoreographyProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const hasPlayedRef = useRef(false);
  const spec = SCROLL_CHOREOGRAPHY_VARIANTS[variant];
  const canObserve =
    typeof window !== 'undefined' && typeof IntersectionObserver !== 'undefined';
  const [isVisible, setIsVisible] = useState<boolean>(() => !canObserve || prefersReducedMotion());

  useEffect(() => {
    ensureScrollEngagementTracked();
  }, []);

  useEffect(() => {
    if (!canObserve || isVisible) return;
    const node = elRef.current;
    if (!node) return;

    const triggerReveal = () => {
      setIsVisible(true);
      if (hasPlayedRef.current || !revealSound) return;
      hasPlayedRef.current = true;
      if (
        !scrollChoreographyEngaged &&
        typeof window !== 'undefined' &&
        window.scrollY <= 48
      ) {
        return;
      }
      playUiSound(revealSound, { pan });
    };

    const checkVisibleNow = () => {
      if (typeof window === 'undefined') return false;
      const rect = node.getBoundingClientRect();
      return rect.top <= (window.innerHeight || 800) + 100;
    };

    if (prefersReducedMotion() || checkVisibleNow()) {
      triggerReveal();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 800) + 100) {
            triggerReveal();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.01, rootMargin: '100px 0px 100px 0px' },
    );

    observer.observe(node);

    // Safety fallback if rapid programmatic scroll or layout shift puts node at/above fold
    const safetyTimer = window.setTimeout(() => {
      if (checkVisibleNow()) {
        triggerReveal();
        observer.disconnect();
      }
    }, 650);

    return () => {
      window.clearTimeout(safetyTimer);
      observer.disconnect();
    };
  }, [canObserve, isVisible, pan, revealSound]);

  return (
    <m.div
      ref={elRef}
      data-scroll-choreography={variant}
      initial={canObserve && !isVisible ? spec.initial : false}
      animate={isVisible ? spec.visible : spec.initial}
      transition={{ duration: spec.duration, ease: KK_EASE_OUT }}
      className={className}
    >
      {children}
    </m.div>
  );
}

function isFineDesktopPointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !prefersReducedMotion()
  );
}

/**
 * Desktop-only (hover: hover & pointer: fine) GPU 3D micro-tilt + specular glare CSS-var handlers.
 * Zero extra wrapper boxes and zero React re-renders during pointer movement.
 */
export function useDesktopTilt(options?: { maxTiltDeg?: number }) {
  const maxTilt = options?.maxTiltDeg ?? 3.2;

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'touch' || !isFineDesktopPointer()) return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const nx = Math.max(0, Math.min(1, x / rect.width));
      const ny = Math.max(0, Math.min(1, y / rect.height));
      const rx = ((0.5 - ny) * maxTilt * 2).toFixed(2);
      const ry = ((nx - 0.5) * maxTilt * 2).toFixed(2);
      el.style.setProperty('--kk-mx', `${Math.round(x)}px`);
      el.style.setProperty('--kk-my', `${Math.round(y)}px`);
      el.style.setProperty('--kk-rx', `${rx}deg`);
      el.style.setProperty('--kk-ry', `${ry}deg`);
    },
    [maxTilt],
  );

  const onPointerLeave = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    el.style.setProperty('--kk-rx', '0deg');
    el.style.setProperty('--kk-ry', '0deg');
  }, []);

  return useMemo(
    () => ({ onPointerMove, onPointerLeave }),
    [onPointerMove, onPointerLeave],
  );
}

/**
 * Desktop-only (hover: hover & pointer: fine) gentle magnetic pull CSS-var handlers for hero/primary CTAs.
 */
export function useMagneticPull(options?: { strengthPx?: number }) {
  const strength = options?.strengthPx ?? 4.5;

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === 'touch' || !isFineDesktopPointer()) return;
      const el = event.currentTarget;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const relX = (event.clientX - rect.left) / rect.width - 0.5;
      const relY = (event.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--kk-mag-x', `${(relX * strength * 2).toFixed(2)}px`);
      el.style.setProperty('--kk-mag-y', `${(relY * strength * 2).toFixed(2)}px`);
    },
    [strength],
  );

  const onPointerLeave = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    el.style.setProperty('--kk-mag-x', '0px');
    el.style.setProperty('--kk-mag-y', '0px');
  }, []);

  return useMemo(
    () => ({ onPointerMove, onPointerLeave }),
    [onPointerMove, onPointerLeave],
  );
}

interface MotionPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  backdropClassName?: string;
  panelClassName?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  role?: 'dialog' | 'alertdialog';
  /** Desktop vs bottom-sheet adaptive pop */
  variant?: 'modal' | 'drawer-left' | 'drawer-right' | 'sheet';
  openSound?: UiSoundEffect;
  closeSound?: UiSoundEffect;
  /** Visual perimeter glow tone for modal/drawer aura */
  tone?: 'default' | 'danger' | 'success';
  /** Render animated perimeter aura ring and staggered inner reveal (default true) */
  aura?: boolean;
  panelStyle?: React.CSSProperties;
  children: ReactNode;
}

let openPortalScrollLockCount = 0;

function acquirePortalScrollLock(): void {
  if (typeof document === 'undefined') return;
  openPortalScrollLockCount += 1;
  if (openPortalScrollLockCount === 1) {
    document.documentElement?.classList?.add('kk-scroll-locked');
    document.body?.classList?.add('kk-scroll-locked');
  }
}

function releasePortalScrollLock(): void {
  if (typeof document === 'undefined') return;
  openPortalScrollLockCount = Math.max(0, openPortalScrollLockCount - 1);
  if (openPortalScrollLockCount === 0) {
    document.documentElement?.classList?.remove('kk-scroll-locked');
    document.body?.classList?.remove('kk-scroll-locked');
  }
}

export function MotionPortalModal({
  isOpen,
  onClose,
  backdropClassName = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4',
  panelClassName = '',
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  role = 'dialog',
  variant = 'modal',
  openSound = 'open',
  closeSound = 'close',
  tone = 'default',
  aura = true,
  panelStyle,
  children,
}: MotionPortalModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    playUiSound(openSound);
  }, [isOpen, openSound]);

  const hasCustomAura = panelClassName.includes('kk-auth-aura-frame');
  const shouldRenderAura = aura && !hasCustomAura;
  const needsRelative = !/\b(relative|absolute|fixed|sticky)\b/.test(panelClassName);
  const hasOwnScroll = panelClassName.includes('overflow-y-auto') || panelClassName.includes('overflow-auto');

  useEffect(() => {
    if (!isOpen) return;
    acquirePortalScrollLock();
    return () => {
      releasePortalScrollLock();
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  const handleRequestClose = () => {
    playUiSound(closeSound);
    onClose();
  };

  const panelInitial =
    variant === 'drawer-left'
      ? { opacity: 0, x: -32 }
      : variant === 'drawer-right'
        ? { opacity: 0, x: 32 }
        : variant === 'sheet'
          ? { opacity: 0, y: 28, scale: 0.985 }
          : { opacity: 0, y: 14, scale: 0.955 };

  const panelAnimate =
    variant === 'drawer-left' || variant === 'drawer-right'
      ? { opacity: 1, x: 0 }
      : { opacity: 1, y: 0, scale: 1 };

  const panelExit =
    variant === 'drawer-left'
      ? { opacity: 0, x: -24, transition: { duration: 0.16, ease: KK_EASE_OUT } }
      : variant === 'drawer-right'
        ? { opacity: 0, x: 24, transition: { duration: 0.16, ease: KK_EASE_OUT } }
        : variant === 'sheet'
          ? { opacity: 0, y: 22, scale: 0.985, transition: { duration: 0.16, ease: KK_EASE_OUT } }
          : { opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.15, ease: KK_EASE_OUT } };

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <m.div
          key="kk-motion-backdrop"
          data-motion-portal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.18, ease: KK_EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: KK_EASE_OUT } }}
          className={`kk-modal-backdrop overscroll-contain touch-none ${backdropClassName}`}
          role={role}
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          onClick={handleRequestClose}
        >
          <m.div
            key="kk-motion-panel"
            initial={panelInitial}
            animate={{ ...panelAnimate, transition: KK_SPRING_MODAL }}
            exit={panelExit}
            style={panelStyle}
            data-tone={shouldRenderAura ? tone : undefined}
            onClick={(e) => e.stopPropagation()}
            className={`touch-auto ${needsRelative ? 'relative' : ''} ${
              shouldRenderAura ? 'kk-popup-halo kk-popup-inner-stagger' : ''
            } ${shouldRenderAura && !hasOwnScroll ? 'overflow-hidden' : ''} ${panelClassName}`}
          >
            {shouldRenderAura && !hasOwnScroll && (
              <span
                aria-hidden="true"
                data-tone={tone}
                className="kk-popup-aura-ring"
              />
            )}
            {children}
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
