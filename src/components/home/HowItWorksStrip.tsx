import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  Check,
  CheckCircle2,
  Compass,
  MapPin,
  Scissors,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { RoadmapConfig, RoadmapIconName } from '@/src/types/contracts';
import { DEFAULT_ROADMAP_CONFIG } from '@/src/data/landingContent';
import { resolveRoadmapStepImage } from '@/src/data/defaults';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';

interface HowItWorksStripProps {
  title?: string;
  subtitle?: string;
  roadmap?: RoadmapConfig;
  onOutcomeCta?: (target: string) => void;
}

interface StepAccent {
  tintClass: string;
  dotActiveClass: string;
  iconActiveClass: string;
  numActiveClass: string;
  strokeHexLight: string;
  strokeHexDark: string;
}

const STEP_ACCENTS: StepAccent[] = [
  {
    tintClass: 'bg-teal-500/[0.06] dark:bg-teal-400/[0.07]',
    dotActiveClass: 'bg-teal-700 dark:bg-teal-400 ring-teal-600/25 dark:ring-teal-400/25',
    iconActiveClass:
      'border-teal-600/60 dark:border-teal-400/60 bg-teal-50 dark:bg-teal-950/55 text-teal-700 dark:text-teal-300 shadow-[0_12px_28px_-12px_rgba(15,118,110,0.45)]',
    numActiveClass: 'text-teal-700 dark:text-teal-300',
    strokeHexLight: '#0F766E',
    strokeHexDark: '#2DD4BF',
  },
  {
    tintClass: 'bg-blue-500/[0.06] dark:bg-blue-400/[0.08]',
    dotActiveClass: 'bg-blue-600 dark:bg-blue-400 ring-blue-500/25 dark:ring-blue-400/25',
    iconActiveClass:
      'border-blue-600/60 dark:border-blue-400/60 bg-blue-50 dark:bg-blue-950/55 text-blue-700 dark:text-blue-300 shadow-[0_12px_28px_-12px_rgba(37,99,235,0.45)]',
    numActiveClass: 'text-blue-700 dark:text-blue-300',
    strokeHexLight: '#2563EB',
    strokeHexDark: '#60A5FA',
  },
  {
    tintClass: 'bg-indigo-500/[0.055] dark:bg-indigo-400/[0.075]',
    dotActiveClass: 'bg-indigo-600 dark:bg-indigo-400 ring-indigo-500/25 dark:ring-indigo-400/25',
    iconActiveClass:
      'border-indigo-600/60 dark:border-indigo-400/60 bg-indigo-50 dark:bg-indigo-950/55 text-indigo-700 dark:text-indigo-300 shadow-[0_12px_28px_-12px_rgba(79,70,229,0.42)]',
    numActiveClass: 'text-indigo-700 dark:text-indigo-300',
    strokeHexLight: '#4F46E5',
    strokeHexDark: '#818CF8',
  },
  {
    tintClass: 'bg-emerald-500/[0.06] dark:bg-emerald-400/[0.07]',
    dotActiveClass:
      'bg-emerald-600 dark:bg-emerald-400 ring-emerald-500/25 dark:ring-emerald-400/25',
    iconActiveClass:
      'border-emerald-600/60 dark:border-emerald-400/60 bg-emerald-50 dark:bg-emerald-950/55 text-emerald-700 dark:text-emerald-300 shadow-[0_12px_28px_-12px_rgba(5,150,105,0.45)]',
    numActiveClass: 'text-emerald-700 dark:text-emerald-300',
    strokeHexLight: '#059669',
    strokeHexDark: '#34D399',
  },
];

const OUTCOME_TINT_CLASS = 'bg-amber-500/[0.065] dark:bg-amber-400/[0.075]';

function renderRoadmapIcon(name: RoadmapIconName, className = 'w-6 h-6') {
  switch (name) {
    case 'map-pin':
      return <MapPin className={className} strokeWidth={2} />;
    case 'scissors':
      return <Scissors className={className} strokeWidth={2} />;
    case 'calendar-check':
      return <CalendarCheck className={className} strokeWidth={2} />;
    case 'check-circle':
      return <CheckCircle2 className={className} strokeWidth={2} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={2} />;
    case 'bell':
      return <Bell className={className} strokeWidth={2} />;
    case 'star':
      return <Star className={className} strokeWidth={2} />;
    case 'compass':
    default:
      return <Compass className={className} strokeWidth={2} />;
  }
}

/** Hand-drawn style nested loop strokes mimicking frontbaz `fb-idea__visuals` circular scribble. */
const SCRIBBLE_PATHS = [
  'M 110 22 C 164 18, 200 62, 196 112 C 192 162, 152 198, 102 194 C 52 190, 18 148, 26 98 C 34 48, 78 24, 126 30',
  'M 94 28 C 148 22, 190 54, 192 104 C 194 156, 158 190, 110 190 C 60 190, 24 154, 24 108 C 24 58, 66 28, 118 32',
  'M 118 36 C 162 42, 186 78, 180 120 C 174 162, 138 186, 98 180 C 56 174, 34 138, 40 96 C 46 56, 86 34, 132 42',
  'M 98 40 C 144 36, 178 68, 176 114 C 174 158, 140 182, 96 178 C 56 174, 30 138, 36 96 C 42 58, 76 38, 116 40',
];

/**
 * Vertical alternating curved-SVG roadmap inspired by frontbaz.com (`fb-idea__visuals` + `fb-section fb-roadmap`).
 * - Top: Multi-loop circular SVG scribble drawn with scroll progress -> solid checkmark badge pops in center.
 * - Desktop (md+): Alternating Left/Right rows around a smooth sinusoidal dashed S-curve with solid active stroke.
 * - Mobile (< md): RTL vertical curve on the right edge connecting every icon & step cleanly down to the outcome.
 * - Subtle section-wide ambient tint shifts smoothly per active/hovered step.
 * - Fully configurable from Admin Dashboard via `siteConfig.roadmap`.
 */
export function HowItWorksStrip({
  title,
  subtitle,
  roadmap,
  onOutcomeCta,
}: HowItWorksStripProps) {
  const cfg = roadmap ?? DEFAULT_ROADMAP_CONFIG;
  const steps = useMemo(
    () =>
      (cfg.steps && cfg.steps.length > 0 ? cfg.steps : DEFAULT_ROADMAP_CONFIG.steps).filter(
        (s) => s.enabled,
      ),
    [cfg.steps],
  );

  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const scribbleRefs = useRef<(SVGPathElement | null)[]>([]);
  const desktopPathRef = useRef<SVGPathElement>(null);
  const mobileFillRef = useRef<HTMLDivElement>(null);

  const [trackSize, setTrackSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 760,
  });
  const [checkPopped, setCheckPopped] = useState(false);
  const [litCount, setLitCount] = useState(0);
  const [outcomeLit, setOutcomeLit] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | 'outcome' | null>(null);

  const audioArmedRef = useRef(false);
  const prefersReducedRef = useRef(false);
  const prevCheckPoppedRef = useRef(false);
  const prevLitCountRef = useRef(0);
  const prevOutcomeLitRef = useRef(false);

  useEffect(() => {
    prefersReducedRef.current =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const armTimer = window.setTimeout(() => {
      audioArmedRef.current = true;
    }, 240);
    return () => {
      window.clearTimeout(armTimer);
    };
  }, []);

  useEffect(() => {
    prevCheckPoppedRef.current = checkPopped;
  }, [checkPopped]);

  useEffect(() => {
    prevLitCountRef.current = litCount;
  }, [litCount]);

  useEffect(() => {
    prevOutcomeLitRef.current = outcomeLit;
  }, [outcomeLit]);

  // Measure actual roadmap track CSS pixels so SVG coordinates map 1:1 (zero non-scaling-stroke Safari/Chrome distortion)
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;

    const measure = () => {
      if (typeof track.getBoundingClientRect !== 'function') return;
      const rect = track.getBoundingClientRect();
      const nextW = Math.max(320, Math.round(rect.width || 960));
      const nextH = Math.max(360, Math.round(rect.height || 760));
      setTrackSize((prev) =>
        Math.abs(prev.width - nextW) <= 2 && Math.abs(prev.height - nextH) <= 2
          ? prev
          : { width: nextW, height: nextH },
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [steps.length]);

  // Smooth sinusoidal S-curve computed in exact CSS pixels for the desktop alternating steps
  const { desktopPathD, nodePositions } = useMemo(() => {
    const count = Math.max(1, steps.length);
    const totalW = trackSize.width;
    const totalH = trackSize.height;
    const centerX = totalW / 2;
    const waveX = Math.min(40, Math.max(20, totalW * 0.036));
    const curveCtrlX = waveX * 1.45;
    const topPad = Math.round(totalH * 0.09);
    const bottomPad = Math.round(totalH * 0.085);
    const usableH = Math.max(120, totalH - topPad - bottomPad);
    const stepSpacing = count > 1 ? usableH / (count - 1) : 0;

    const pts: { x: number; y: number; normY: number }[] = [];
    for (let i = 0; i < count; i += 1) {
      const x = Math.round(centerX + (i % 2 === 0 ? waveX : -waveX));
      const y = count > 1 ? Math.round(topPad + i * stepSpacing) : Math.round(totalH / 2);
      pts.push({ x, y, normY: y / totalH });
    }

    let d = `M ${centerX} 0 C ${centerX} ${Math.round(topPad * 0.45)}, ${pts[0].x} ${Math.round(topPad * 0.55)}, ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midY = Math.round((prev.y + curr.y) / 2);
      const bendX = Math.round(centerX + (i % 2 === 0 ? curveCtrlX : -curveCtrlX));
      const dy = Math.max(18, Math.round((curr.y - prev.y) * 0.24));
      d += ` C ${bendX} ${midY - dy}, ${bendX} ${midY + dy}, ${curr.x} ${curr.y}`;
    }
    const last = pts[pts.length - 1];
    const endMidY = Math.round((last.y + totalH) / 2);
    d += ` C ${last.x} ${endMidY}, ${centerX} ${endMidY}, ${centerX} ${totalH}`;

    return { desktopPathD: d, nodePositions: pts };
  }, [steps.length, trackSize.height, trackSize.width]);

  useEffect(() => {
    const intro = introRef.current;
    const track = trackRef.current;
    if (!intro || !track || steps.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scribbleEls = scribbleRefs.current.filter(
      (el): el is SVGPathElement => el !== null,
    );
    const desktopPath = desktopPathRef.current;
    const mobileFill = mobileFillRef.current;

    if (prefersReduced) {
      scribbleEls.forEach((el) => {
        const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 0;
        if (len > 0) {
          el.style.strokeDasharray = `${len}`;
          el.style.strokeDashoffset = '0';
        }
      });
      if (desktopPath) {
        const len = typeof desktopPath.getTotalLength === 'function' ? desktopPath.getTotalLength() : 0;
        if (len > 0) {
          desktopPath.style.strokeDasharray = `${len}`;
          desktopPath.style.strokeDashoffset = '0';
        }
      }
      if (mobileFill) {
        mobileFill.style.transform = 'scaleY(1)';
      }
      setCheckPopped(true);
      setLitCount(steps.length);
      setOutcomeLit(true);
      return;
    }

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    let cleanupListeners: (() => void) | null = null;

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !introRef.current || !trackRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          // 1) Intro scribble ring draw + center checkmark pop
          scribbleEls.forEach((el) => {
            const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 0;
            if (len > 0) {
              gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
            }
          });

          const introTl = gsap.timeline({
            scrollTrigger: {
              trigger: intro,
              start: 'top 84%',
              end: 'bottom 45%',
              scrub: 0.65,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const popped = self.progress >= 0.72;
                setCheckPopped((prev) => (prev === popped ? prev : popped));
              },
            },
          });

          scribbleEls.forEach((el, idx) => {
            introTl.to(
              el,
              { strokeDashoffset: 0, duration: 0.55, ease: 'none' },
              idx * 0.14,
            );
          });

          // 2) Vertical progress reveal (1:1 pixel SVG S-curve on md+, GPU scaleY bar on mobile)
          const desktopLen =
            desktopPath && typeof desktopPath.getTotalLength === 'function'
              ? desktopPath.getTotalLength()
              : 0;
          if (desktopPath && desktopLen > 0) {
            gsap.set(desktopPath, {
              strokeDasharray: desktopLen,
              strokeDashoffset: desktopLen,
            });
          }
          if (mobileFill) {
            gsap.set(mobileFill, { scaleY: 0, transformOrigin: 'top center' });
          }

          const pathTl = gsap.timeline({
            scrollTrigger: {
              trigger: track,
              start: 'top 76%',
              end: 'bottom 58%',
              scrub: 0.65,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                const reached = nodePositions.filter((pt) => p >= pt.normY).length;
                setLitCount((prev) => (prev === reached ? prev : reached));
                const isEnd = p >= 0.94;
                setOutcomeLit((prev) => (prev === isEnd ? prev : isEnd));
              },
            },
          });

          if (desktopPath && desktopLen > 0) {
            pathTl.to(desktopPath, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
          }
          if (mobileFill) {
            pathTl.to(mobileFill, { scaleY: 1, ease: 'none', duration: 1 }, 0);
          }
        }, sectionRef);

        // Refresh ScrollTrigger when our own section or track geometry/fonts settle (avoid global document.body thrashing)
        let refreshRaf = 0;
        const scheduleRefresh = () => {
          if (refreshRaf) return;
          refreshRaf = window.requestAnimationFrame(() => {
            refreshRaf = 0;
            ScrollTrigger.refresh();
          });
        };

        const sectionEl = sectionRef.current;
        const scopedRo =
          typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleRefresh) : null;
        if (scopedRo) {
          if (sectionEl) scopedRo.observe(sectionEl);
          scopedRo.observe(track);
        }
        window.addEventListener('load', scheduleRefresh);
        if (typeof document !== 'undefined' && document.fonts?.ready) {
          void document.fonts.ready.then(() => {
            if (!cancelled) scheduleRefresh();
          });
        }
        const refreshTimer = window.setTimeout(scheduleRefresh, 260);

        cleanupListeners = () => {
          window.clearTimeout(refreshTimer);
          if (refreshRaf) window.cancelAnimationFrame(refreshRaf);
          window.removeEventListener('load', scheduleRefresh);
          scopedRo?.disconnect();
        };
      },
    );

    return () => {
      cancelled = true;
      cleanupListeners?.();
      ctx?.revert();
    };
  }, [steps.length, desktopPathD, nodePositions]);

  // Subtle ambient background tint reacting smoothly to hover or scroll position
  const activeTintClass = useMemo(() => {
    if (hoveredIdx === 'outcome') return OUTCOME_TINT_CLASS;
    if (typeof hoveredIdx === 'number') {
      return STEP_ACCENTS[hoveredIdx % STEP_ACCENTS.length].tintClass;
    }
    if (outcomeLit) return OUTCOME_TINT_CLASS;
    if (litCount > 0) {
      return STEP_ACCENTS[(litCount - 1) % STEP_ACCENTS.length].tintClass;
    }
    return 'bg-transparent';
  }, [hoveredIdx, litCount, outcomeLit]);

  const ctaLabel = cfg.outcomeCtaLabel || DEFAULT_ROADMAP_CONFIG.outcomeCtaLabel || 'مشاهده کسب‌وکارها و رزرو نوبت';
  const ctaTarget = cfg.outcomeCtaTarget || DEFAULT_ROADMAP_CONFIG.outcomeCtaTarget || 'businesses';

  if (steps.length === 0) return null;

  return (
    <section
      id="kk-how-it-works"
      ref={sectionRef}
      className="relative overflow-x-clip py-7 sm:py-12 lg:py-16"
    >
      {/* Subtle full-bleed ambient tint wash transitioning softly per active/hovered step */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-colors duration-700 ease-out ${activeTintClass}`}
      />
      {/* Top & bottom soft edge fade so section blends seamlessly into the page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-12 sm:h-20 bg-gradient-to-b from-[#F4F6F9] dark:from-[#080C16] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 sm:h-20 bg-gradient-to-t from-[#F4F6F9] dark:from-[#080C16] to-transparent"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Intro visual block (`fb-idea__visuals` style): headline + scribble circle -> checkmark */}
        <div
          ref={introRef}
          className="flex flex-col items-center text-center gap-3 pb-2"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-700/25 dark:border-blue-400/30 bg-white/80 dark:bg-slate-900/80 px-3.5 py-1 text-[11px] font-bold text-teal-800 dark:text-blue-300">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-700 dark:bg-blue-400" />
            <span>{cfg.eyebrow}</span>
          </span>

          <h2 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-black text-slate-900 dark:text-slate-50 leading-tight max-w-3xl text-balance">
            {title || 'در ۴ قدم ساده، نوبتت رو آنلاین ثبت کن'}
          </h2>

          {subtitle && (
            <p className="text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300 max-w-3xl text-pretty">
              {subtitle}
            </p>
          )}

          {/* Circular scribble draw-on + center checkmark pop */}
          <div className="relative mt-2.5 w-24 h-24 sm:w-40 sm:h-40 flex items-center justify-center kk-roadmap-scribble">
            <svg
              viewBox="0 0 220 220"
              fill="none"
              aria-hidden="true"
              className="w-full h-full overflow-visible"
            >
              {SCRIBBLE_PATHS.map((d, idx) => (
                <path
                  key={idx}
                  ref={(el) => {
                    scribbleRefs.current[idx] = el;
                  }}
                  d={d}
                  strokeWidth={idx % 2 === 0 ? '3.4' : '2.1'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={
                    idx % 2 === 0
                      ? 'stroke-teal-700/85 dark:stroke-blue-400/90'
                      : 'stroke-teal-600/50 dark:stroke-blue-300/55'
                  }
                />
              ))}
            </svg>

            {/* Solid checkmark circle popping into the center as scribble completes */}
            <div
              className={`absolute inset-0 m-auto w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-[0_14px_30px_-8px_rgba(15,118,110,0.6)] dark:shadow-[0_14px_30px_-8px_rgba(59,130,246,0.55)] flex items-center justify-center transition-all duration-500 ${
                checkPopped
                  ? 'scale-100 opacity-100'
                  : 'scale-50 opacity-0'
              }`}
              aria-hidden="true"
            >
              <Check className="w-5 h-5 sm:w-8 sm:h-8" strokeWidth={3} />
            </div>
          </div>

          {/* Vertical connector stub linking intro checkmark straight into the roadmap curve */}
          <div
            aria-hidden="true"
            className={`w-0.5 h-4 sm:h-9 transition-colors duration-500 ${
              checkPopped
                ? 'bg-teal-700/75 dark:bg-blue-400/80'
                : 'bg-slate-300/80 dark:bg-slate-700'
            }`}
          />
        </div>

        {/* Roadmap Curved Path + Alternating Steps (`fb-section fb-roadmap`) */}
        <div ref={trackRef} className="relative pt-2 pb-4">
          {/* Desktop (md+) centered smooth 1:1 pixel S-curve SVG (zero Chrome/Safari non-scaling-stroke distortion) */}
          <svg
            viewBox={`0 0 ${trackSize.width} ${trackSize.height}`}
            fill="none"
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0 w-full h-full"
          >
            <path
              d={desktopPathD}
              strokeWidth="2.5"
              strokeDasharray="8 9"
              className="stroke-slate-300 dark:stroke-slate-700"
            />
            <path
              ref={desktopPathRef}
              d={desktopPathD}
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{ willChange: 'stroke-dashoffset' }}
              className="stroke-teal-700 dark:stroke-blue-400"
            />
          </svg>

          {/* Desktop glowing dot nodes anchored directly along the S-curve */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0"
          >
            {nodePositions.map((pt, idx) => {
              const isLit = idx < litCount || hoveredIdx === idx;
              const accent = STEP_ACCENTS[idx % STEP_ACCENTS.length];
              return (
                <span
                  key={steps[idx]?.id ?? idx}
                  style={{
                    left: `${pt.x}px`,
                    top: `${pt.y}px`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                    isLit
                      ? `${accent.dotActiveClass} ring-4 scale-110`
                      : 'bg-slate-300 dark:bg-slate-700 ring-0 scale-100'
                  }`}
                />
              );
            })}
          </div>

          {/* Mobile (< md) RTL vertical progress track along the right side (GPU scaleY for all browsers) */}
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute top-0 bottom-0 right-[24px] w-[3px] flex justify-center"
          >
            <div className="w-[2px] h-full border-r-2 border-dashed border-slate-300 dark:border-slate-700" />
            <div
              ref={mobileFillRef}
              style={{ willChange: 'transform' }}
              className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] rounded-full bg-teal-700 dark:bg-blue-400 origin-top"
            />
          </div>

          {/* Alternating Step Rows */}
          <div className="relative z-10 space-y-6 md:space-y-14 py-3 md:py-8">
            {steps.map((step, idx) => {
              const isLit = idx < litCount;
              const isHovered = hoveredIdx === idx;
              const highlighted = isLit || isHovered;
              const accent = STEP_ACCENTS[idx % STEP_ACCENTS.length];
              // Alternate Right/Left cleanly on desktop (in RTL grid, col-1 is RIGHT, col-2 is LEFT)
              const textOnRight = idx % 2 === 0;

              return (
                <article
                  key={step.id}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={() => {
                    if (audioArmedRef.current && !prefersReducedRef.current) {
                      playUiSound(idx === 0 ? 'scribble-tick' : 'pentatonic', {
                        stepIndex: idx,
                        pan: textOnRight ? 0.36 : -0.36,
                      });
                    }
                  }}
                  tabIndex={0}
                  className="group relative flex flex-row items-center gap-3.5 md:grid md:grid-cols-2 md:gap-32 outline-none pr-11 md:pr-0 cursor-pointer"
                >
                  {/* Mobile dot node centered cleanly on right track */}
                  <span
                    aria-hidden="true"
                    className={`md:hidden absolute right-[25.5px] top-1/2 -translate-y-1/2 translate-x-1/2 w-3 h-3 rounded-full transition-all duration-300 ${
                      highlighted
                        ? `${accent.dotActiveClass} ring-4`
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />

                  {/* Text block (kept well clear of the central progress path) */}
                  <div
                    className={`flex-1 min-w-0 order-2 md:order-none flex flex-col transition-transform duration-300 ${
                      textOnRight
                        ? 'md:col-start-1 md:row-start-1 md:items-end md:text-right'
                        : 'md:col-start-2 md:row-start-1 md:items-start md:text-right'
                    } ${highlighted ? 'md:translate-y-0' : 'md:translate-y-1'}`}
                  >
                    <div className="space-y-1 md:space-y-1.5 w-full">
                      <div className="flex items-center gap-2 md:hidden">
                        <span
                          className={`text-xs font-black tabular-nums ${
                            highlighted ? accent.numActiveClass : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {toPersianDigits(step.stepNumber)}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          {renderRoadmapIcon(step.iconName, 'w-3.5 h-3.5')}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base md:text-lg font-extrabold text-slate-900 dark:text-slate-50 break-words leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[11.5px] sm:text-xs md:text-sm leading-6 text-slate-600 dark:text-slate-300 md:kk-prose-justify">
                        {step.description}
                      </p>
                    </div>
                  </div>

                  {/* Compact 3D thumbnail on mobile, spacious 4:3 3D visual card on desktop */}
                  <div
                    className={`order-1 md:order-none shrink-0 flex ${
                      textOnRight
                        ? 'md:col-start-2 md:row-start-1 md:justify-start'
                        : 'md:col-start-1 md:row-start-1 md:justify-end'
                    }`}
                  >
                    {(() => {
                      const photo = resolveRoadmapStepImage(step);
                      return (
                        <div
                          className={`relative w-20 h-20 sm:w-24 sm:h-24 md:w-full md:h-auto md:max-w-[300px] md:aspect-[4/3] rounded-2xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 ring-1 ring-slate-900/10 dark:ring-white/12 transition-all duration-500 ${
                            highlighted
                              ? 'shadow-[0_18px_38px_-16px_rgba(15,23,42,0.38)] md:scale-[1.02]'
                              : 'shadow-xs opacity-92'
                          }`}
                        >
                          <SafeImage
                            src={photo.src}
                            alt={photo.alt}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="hidden md:block absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent"
                          />
                          <div className="hidden md:flex absolute inset-x-3 bottom-3 items-end justify-between gap-2">
                            <span className="w-9 h-9 rounded-xl bg-slate-950/45 backdrop-blur-md text-white inline-flex items-center justify-center shrink-0">
                              {renderRoadmapIcon(step.iconName, 'w-4 h-4')}
                            </span>
                            <span
                              className={`text-3xl font-black leading-none tracking-tight drop-shadow-sm transition-colors duration-300 ${
                                highlighted ? 'text-teal-300' : 'text-white/90'
                              }`}
                            >
                              {toPersianDigits(step.stepNumber)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Final Outcome Trophy Block directly connected to the end of the curve */}
        <div
          onMouseEnter={() => setHoveredIdx('outcome')}
          onMouseLeave={() => setHoveredIdx(null)}
          className="relative z-10 flex flex-col items-center text-center pt-1 pb-2 gap-3.5"
        >
          <div
            className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
              outcomeLit || hoveredIdx === 'outcome'
                ? 'border-amber-500/80 dark:border-amber-400/80 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 shadow-[0_14px_34px_-10px_rgba(217,119,6,0.45)] scale-105'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 scale-100'
            }`}
          >
            <Trophy className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={2} />
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border transition-colors duration-300 ${
              outcomeLit || hoveredIdx === 'outcome'
                ? 'border-emerald-600/35 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{cfg.outcomeBadge}</span>
          </span>

          <h3 className="text-xl sm:text-2xl lg:text-[1.7rem] font-black text-slate-900 dark:text-slate-50 max-w-3xl text-balance">
            {cfg.outcomeTitle}
          </h3>

          <p className="text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300 max-w-3xl text-pretty">
            {cfg.outcomeSubtitle}
          </p>

          {onOutcomeCta && (
            <button
              type="button"
              onClick={() => {
                playUiSound('tap');
                onOutcomeCta(ctaTarget);
              }}
              className="mt-1 kk-btn-sweep kk-tactile inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-6 py-3 text-sm font-bold shadow-sm cursor-pointer"
            >
              <span>{ctaLabel}</span>
              <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
