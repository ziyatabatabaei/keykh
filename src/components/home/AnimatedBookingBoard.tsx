import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BookingBoardConfig } from '@/src/types/contracts';
import { DEFAULT_BOOKING_BOARD_CONFIG } from '@/src/data/landingContent';
import { SafeImage } from '@/src/components/ui/SafeImage';

interface AnimatedBookingBoardProps {
  onOpenBusinesses: () => void;
  config?: BookingBoardConfig;
}

const QR_PATTERN = [
  1, 1, 1, 0, 1, 1, 1,
  1, 0, 1, 1, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 1,
  0, 1, 0, 1, 0, 1, 0,
  1, 1, 1, 1, 0, 1, 1,
  1, 0, 1, 0, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 1,
];

function MiniQrVisual() {
  return (
    <div
      aria-hidden="true"
      className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white p-2.5 shadow-sm grid grid-cols-7 grid-rows-7 gap-[2px] shrink-0"
    >
      {QR_PATTERN.map((cell, idx) => (
        <span
          key={idx}
          className={
            cell === 1
              ? 'rounded-[2px] bg-slate-900'
              : 'rounded-[2px] bg-transparent'
          }
        />
      ))}
    </div>
  );
}

/**
 * 3D Perspective Booking Pass showcase.
 * Pure GPU transform/opacity animation (prefers-reduced-motion safe):
 * - Beat 0: Tilted front pass showing vertical photo + available time slots
 * - Beat 1: Shield lock snaps over selected slot (zero double-booking)
 * - Beat 2: Smooth 180deg Y-flip reveals digital ticket back with tracking code & QR pattern
 * Fully configurable via Admin CMS `siteConfig.bookingBoard`.
 */
export function AnimatedBookingBoard({
  onOpenBusinesses,
  config,
}: AnimatedBookingBoardProps) {
  const cfg = config ?? DEFAULT_BOOKING_BOARD_CONFIG;
  const stories = useMemo(() => {
    const source =
      cfg.stories && cfg.stories.length > 0
        ? cfg.stories
        : DEFAULT_BOOKING_BOARD_CONFIG.stories;
    const enabled = source.filter((s) => s.enabled !== false);
    return enabled.length > 0 ? enabled : DEFAULT_BOOKING_BOARD_CONFIG.stories;
  }, [cfg.stories]);

  const sectionRef = useRef<HTMLElement>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [isInView, setIsInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const safeIdx = storyIdx % stories.length;
  const current = stories[safeIdx] ?? stories[0];

  useEffect(() => {
    const prefers =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefers);
    if (prefers) {
      setPhase(2);
    }
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || !isInView) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setPhase((prev) => {
        if (prev === 2) {
          setStoryIdx((s) => (s + 1) % stories.length);
          return 0;
        }
        return (prev + 1) as 0 | 1 | 2;
      });
    }, 1800);

    return () => window.clearInterval(timer);
  }, [isInView, reducedMotion, stories.length]);

  const cardTransform = reducedMotion
    ? 'rotateY(0deg)'
    : phase === 0
      ? 'rotateY(-9deg) rotateX(4deg) translateZ(0px)'
      : phase === 1
        ? 'rotateY(0deg) rotateX(0deg) scale(1.015)'
        : 'rotateY(180deg) rotateX(0deg)';

  const visibleSlots = [
    current.busySlots?.[0] || '۱۶:۰۰',
    current.freeSlotTime,
    current.busySlots?.[1] || '۱۸:۳۰',
  ];

  const highlightIcons = [CalendarCheck, Clock, ShieldCheck];
  const pipelineLabels = [
    'انتخاب زمان آزاد',
    cfg.lockBadgeLabel || 'قفل آنی بدون تداخل',
    cfg.confirmedBadgeLabel || 'نوبت قطعی شد',
  ];

  return (
    <section
      ref={sectionRef}
      id="kk-live-board"
      aria-label="نمایش سه‌بعدی رزرو آنلاین نوبت"
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8"
    >
      <div className="kk-surface rounded-2xl p-5 sm:p-7 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center overflow-hidden">
        {/* Left: 3D Perspective Flipping Booking Ticket Stage */}
        <div className="lg:col-span-7 order-2 lg:order-1 flex flex-col items-center gap-5">
          {/* Compact 3-Beat Status Strip */}
          <div className="w-full max-w-[440px] flex items-center justify-between gap-2 text-[11px] font-bold">
            {pipelineLabels.map((label, idx) => {
              const active = idx === phase;
              const done = idx < phase;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-1.5 transition-colors duration-300 ${
                    active
                      ? 'text-teal-800 dark:text-blue-300'
                      : done
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 transition-colors duration-300 ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : active
                          ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {done ? <Check className="w-3 h-3" strokeWidth={3} /> : idx + 1}
                  </span>
                  <span className="leading-snug">{label}</span>
                </div>
              );
            })}
          </div>

          {/* 3D Perspective Scene Container */}
          <div
            className="relative w-full max-w-[440px] h-[272px] sm:h-[296px]"
            style={{ perspective: '1200px' }}
          >
            {/* Subtle dynamic ambient backdrop glow */}
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${current.accentColor || '#0F766E'}28, transparent 70%)`,
              }}
              className="pointer-events-none absolute -inset-4 rounded-3xl blur-xl transition-opacity duration-700"
            />

            <div
              className="relative w-full h-full transition-transform duration-700 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: cardTransform,
                willChange: 'transform',
              }}
            >
              {/* FRONT FACE: Real Vertical Cover Photo + Glass Slot Picker */}
              <div
                className="absolute inset-0 rounded-3xl overflow-hidden shadow-[0_24px_56px_-18px_rgba(15,23,42,0.45)] bg-slate-900"
                style={{ backfaceVisibility: 'hidden' }}
              >
                <SafeImage
                  src={current.imageUrl}
                  alt={current.imageAlt || current.businessName}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/42 to-slate-950/18"
                />

                {/* Top Category & Day Pill */}
                <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-white/18 backdrop-blur-md text-white text-[11px] font-bold">
                    {current.tag}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-slate-950/55 backdrop-blur-md text-teal-200 text-[11px] font-bold tabular-nums">
                    {current.dayLabel} · {current.duration}
                  </span>
                </div>

                {/* Lock Shield Snap Overlay on Beat 1 */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-center transition-all duration-400 ${
                    phase === 1
                      ? 'opacity-100 scale-100'
                      : 'opacity-0 scale-75 pointer-events-none'
                  }`}
                >
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600/95 backdrop-blur-md text-white px-4 py-2.5 shadow-xl">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm font-black">
                      {cfg.lockBadgeLabel || 'قفل آنی بدون تداخل'}
                    </span>
                  </div>
                </div>

                {/* Bottom Glass Details + Live Slot Strip */}
                <div className="absolute inset-x-4 bottom-4 space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-semibold text-teal-200">
                        {current.businessName}
                      </div>
                      <div className="text-base sm:text-lg font-black text-white leading-tight break-words">
                        {current.serviceName}
                      </div>
                    </div>
                    <span className="text-xs font-black text-white bg-white/18 backdrop-blur-md px-3 py-1.5 rounded-xl tabular-nums shrink-0 whitespace-nowrap">
                      {current.priceLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {visibleSlots.map((slot, idx) => {
                      const isFree = idx === 1;
                      return (
                        <div
                          key={`${current.id}-${slot}-${idx}`}
                          className={`rounded-xl py-2 text-center font-mono-num text-xs font-black tabular-nums transition-all duration-300 ${
                            isFree
                              ? phase >= 1
                                ? 'bg-emerald-500 text-slate-950 scale-[1.04] shadow-lg'
                                : 'bg-white text-slate-950 shadow-md'
                              : 'bg-slate-950/55 text-white/45 line-through'
                          }`}
                        >
                          {slot}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* BACK FACE: Digital Confirmation Ticket + Tracking Code + QR */}
              <div
                className="absolute inset-0 rounded-3xl overflow-hidden shadow-[0_24px_56px_-18px_rgba(15,23,42,0.45)] bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950 text-white p-5 sm:p-6 flex flex-col justify-between"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: reducedMotion ? 'none' : 'rotateY(180deg)',
                  display: reducedMotion ? 'none' : 'flex',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-emerald-300 font-black text-xs sm:text-sm">
                    <span className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <svg
                        viewBox="0 0 28 28"
                        className="w-4 h-4 text-emerald-300"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M6.5 14.5L11.8 19.5L21.5 9.5"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="kk-check-path"
                        />
                      </svg>
                    </span>
                    <span>{cfg.confirmedBadgeLabel || 'نوبت قطعی شد'}</span>
                  </div>
                  <span className="text-[11px] font-bold text-white/70">
                    {current.businessName}
                  </span>
                </div>

                {/* Perforated Ticket Body with QR Matrix */}
                <div className="flex items-center justify-between gap-4 border-y border-dashed border-white/20 py-4 my-2">
                  <div className="space-y-2 min-w-0">
                    <div className="text-[11px] text-teal-200/90 font-semibold">
                      کد پیگیری اختصاصی
                    </div>
                    <div className="font-mono-num text-2xl sm:text-3xl font-black tracking-wider text-white tabular-nums">
                      {current.trackingCode}
                    </div>
                    <div className="text-xs text-white/80 font-medium leading-snug break-words">
                      {current.serviceName}
                    </div>
                  </div>
                  <MiniQrVisual />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-white/85 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Clock className="w-3.5 h-3.5 text-teal-300" />
                    {current.dayLabel} · ساعت {current.freeSlotTime}
                  </span>
                  <span className="font-black text-emerald-300">
                    {current.priceLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Story Dots to jump between verticals */}
          <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="نمونه اصناف رزرو">
            {stories.map((st, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStoryIdx(idx);
                    setPhase(reducedMotion ? 2 : 0);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {st.tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Scannable Editorial Copy */}
        <div className="lg:col-span-5 space-y-5 order-1 lg:order-2">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-blue-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{cfg.eyebrow}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-[1.35] break-words">
              {cfg.title}
            </h2>
            {cfg.subtitle && (
              <p className="text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300">
                {cfg.subtitle}
              </p>
            )}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
            {(cfg.highlights && cfg.highlights.length > 0
              ? cfg.highlights
              : DEFAULT_BOOKING_BOARD_CONFIG.highlights
            ).map((item, idx) => {
              const Icon = highlightIcons[idx % highlightIcons.length];
              return (
                <div key={`${item}-${idx}`} className="py-2.5 flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>{item}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenBusinesses}
            className="kk-btn-sweep kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <span>{cfg.ctaLabel}</span>
            <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
          </button>
        </div>
      </div>
    </section>
  );
}
