import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Coffee,
  Gamepad2,
  Scissors,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { GENERATED_IMAGES } from '@/src/data/defaults';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { HeroBookingScenarioRecord } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';

interface ShowcaseScenario {
  id: string;
  businessName: string;
  categoryLabel: string;
  serviceName: string;
  duration: string;
  priceLabel: string;
  dayLabel: string;
  image: string;
  imageAlt: string;
  slots: { time: string; busy?: boolean }[];
  selectedSlotIndex: number;
  icon: 'scissors' | 'sparkles' | 'gamepad' | 'wrench' | 'coffee';
}

const SCENARIOS: ShowcaseScenario[] = [
  {
    id: 'barber',
    businessName: 'پیرایش رادین',
    categoryLabel: 'آرایشگاه مردانه',
    serviceName: 'اصلاح مو و استایل',
    duration: '۴۵ دقیقه',
    priceLabel: '۳۸۰٬۰۰۰ تومان',
    dayLabel: 'سه‌شنبه ۲۴ دی',
    image: GENERATED_IMAGES.barber,
    imageAlt: 'فضای داخلی مدرن آرایشگاه مردانه پیرایش رادین',
    slots: [
      { time: '۱۶:۰۰', busy: true },
      { time: '۱۷:۰۰' },
      { time: '۱۷:۴۵' },
      { time: '۱۸:۳۰', busy: true },
    ],
    selectedSlotIndex: 1,
    icon: 'scissors',
  },
  {
    id: 'beauty',
    businessName: 'استودیو نگار',
    categoryLabel: 'سالن زیبایی',
    serviceName: 'فیشیال تخصصی پوست',
    duration: '۶۰ دقیقه',
    priceLabel: '۷۲۰٬۰۰۰ تومان',
    dayLabel: 'چهارشنبه ۲۵ دی',
    image: GENERATED_IMAGES.beauty,
    imageAlt: 'محیط آرام و روشن سالن زیبایی استودیو نگار',
    slots: [
      { time: '۱۰:۳۰' },
      { time: '۱۲:۰۰', busy: true },
      { time: '۱۴:۳۰' },
      { time: '۱۶:۰۰' },
    ],
    selectedSlotIndex: 2,
    icon: 'sparkles',
  },
  {
    id: 'gamenet',
    businessName: 'آرنا ایکس',
    categoryLabel: 'گیم‌نت و بازی',
    serviceName: 'اتاق VIP کنسول',
    duration: '۹۰ دقیقه',
    priceLabel: '۲۹۰٬۰۰۰ تومان',
    dayLabel: 'امشب',
    image: GENERATED_IMAGES.gamenet,
    imageAlt: 'سالن بازی مجهز گیم‌نت آرنا ایکس با نورپردازی حرفه‌ای',
    slots: [
      { time: '۱۹:۰۰', busy: true },
      { time: '۲۰:۳۰' },
      { time: '۲۲:۰۰' },
      { time: '۲۳:۳۰' },
    ],
    selectedSlotIndex: 1,
    icon: 'gamepad',
  },
  {
    id: 'cafe',
    businessName: 'کافه برشته',
    categoryLabel: 'کافه و رستوران',
    serviceName: 'میز دونفره فضای باز',
    duration: '۱۲۰ دقیقه',
    priceLabel: 'رایگان',
    dayLabel: 'پنج‌شنبه ۲۶ دی',
    image: GENERATED_IMAGES.cafe,
    imageAlt: 'فضای دنج و معماری داخلی کافه برشته',
    slots: [
      { time: '۱۸:۰۰', busy: true },
      { time: '۱۹:۳۰', busy: true },
      { time: '۲۰:۰۰' },
      { time: '۲۱:۳۰' },
    ],
    selectedSlotIndex: 2,
    icon: 'coffee',
  },
  {
    id: 'mechanic',
    businessName: 'اتوسرویس تیک',
    categoryLabel: 'تعمیرگاه خودرو',
    serviceName: 'دیاگ و تعویض روغن',
    duration: '۶۰ دقیقه',
    priceLabel: '۶۵۰٬۰۰۰ تومان',
    dayLabel: 'شنبه ۲۸ دی',
    image: GENERATED_IMAGES.mechanic,
    imageAlt: 'کارگاه مرتب و مدرن اتوسرویس تیک',
    slots: [
      { time: '۰۹:۰۰' },
      { time: '۱۰:۳۰', busy: true },
      { time: '۱۳:۳۰' },
      { time: '۱۵:۰۰' },
    ],
    selectedSlotIndex: 0,
    icon: 'wrench',
  },
];

function CategoryGlyph({ icon, className }: { icon: ShowcaseScenario['icon']; className?: string }) {
  switch (icon) {
    case 'scissors':
      return <Scissors className={className} strokeWidth={1.85} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.85} />;
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={1.85} />;
    case 'wrench':
      return <Wrench className={className} strokeWidth={1.85} />;
    case 'coffee':
      return <Coffee className={className} strokeWidth={1.85} />;
  }
}

type BookingPhase = 0 | 1 | 2 | 3;

const PHASE_LABELS: Record<BookingPhase, string> = {
  0: 'انتخاب خدمت',
  1: 'ساعت آزاد',
  2: 'در حال ثبت',
  3: 'ثبت قطعی',
};

interface LiveBookingSceneProps {
  compact?: boolean;
  scenarios?: HeroBookingScenarioRecord[];
}

export function LiveBookingScene({
  compact = false,
  scenarios,
}: LiveBookingSceneProps = {}) {
  const activeScenarios =
    scenarios && scenarios.length > 0
      ? scenarios.filter((s) => s.enabled !== false)
      : SCENARIOS;
  const effectiveScenarios = activeScenarios.length > 0 ? activeScenarios : SCENARIOS;

  const rootRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const serviceCardRef = useRef<HTMLDivElement>(null);
  const slotBtnRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLDivElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<BookingPhase>(0);
  const [isInView, setIsInView] = useState(true);

  const scenario = effectiveScenarios[scenarioIdx % effectiveScenarios.length];
  const scenarioStyle = TOPIC_STYLES.teal;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView(visible);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  useEffect(() => {
    if (!isInView) return;
    const durations: Record<BookingPhase, number> = {
      0: 1650,
      1: 1750,
      2: 1400,
      3: 2400,
    };

    const timer = window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setPhase((prev) => {
        if (prev < 3) return (prev + 1) as BookingPhase;
        setScenarioIdx((s) => (s + 1) % effectiveScenarios.length);
        return 0;
      });
    }, durations[phase]);

    return () => window.clearTimeout(timer);
  }, [phase, isInView, effectiveScenarios.length]);

  useEffect(() => {
    if (compact || !isInView) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = pointerRef.current;
    const container = rootRef.current;
    if (!pointer || !container) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    void import('gsap').then(({ default: gsap }) => {
      if (cancelled || !pointerRef.current || !rootRef.current) return;
      if (prefersReduced) {
        gsap.set(pointerRef.current, { opacity: 0 });
        return;
      }

      const movePointerTo = (target: HTMLElement | null, press = false) => {
        if (!target || !pointerRef.current || !rootRef.current) return;
        const cRect = rootRef.current.getBoundingClientRect();
        const tRect = target.getBoundingClientRect();
        const x = tRect.left - cRect.left + tRect.width * 0.42;
        const y = tRect.top - cRect.top + tRect.height * 0.56;

        const tl = gsap.timeline();
        tl.to(pointerRef.current, {
          x,
          y,
          opacity: 1,
          duration: 0.55,
          ease: 'power3.out',
        });
        if (press) {
          tl.to(pointerRef.current, { scale: 0.82, duration: 0.11, ease: 'power2.in' });
          tl.to(pointerRef.current, { scale: 1, duration: 0.2, ease: 'back.out(2)' });
        }
      };

      ctx = gsap.context(() => {
        if (phase === 0) {
          movePointerTo(serviceCardRef.current, true);
        } else if (phase === 1) {
          movePointerTo(slotBtnRef.current, true);
        } else if (phase === 2) {
          movePointerTo(submitBtnRef.current, true);
        } else if (phase === 3) {
          gsap.to(pointerRef.current, { opacity: 0, scale: 0.9, duration: 0.25, ease: 'power2.out' });
          if (confirmationRef.current) {
            gsap.fromTo(
              confirmationRef.current,
              { opacity: 0, y: 12, scale: 0.97 },
              { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform' },
            );
          }
        }
      }, rootRef);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [compact, isInView, phase, scenarioIdx]);

  if (compact) {
    return (
      <div
        ref={rootRef}
        className="relative w-full select-none pointer-events-none"
        aria-label="پیش‌نمایش تصویری نحوه رزرو نوبت در کی خالیه"
      >
        <div className="kk-surface relative rounded-2xl overflow-hidden shadow-xs">
          <div className="relative h-[138px] w-full overflow-hidden bg-slate-900">
            {SCENARIOS.map((item, idx) => (
              <SafeImage
                key={item.id}
                src={item.image}
                alt={idx === scenarioIdx ? item.imageAlt : ''}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
                  idx === scenarioIdx ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/42 to-slate-950/18" />

            <div className="relative h-full p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {SCENARIOS.map((item, idx) => (
                    <span
                      key={item.id}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === scenarioIdx ? 'w-5 bg-teal-300' : 'w-1.5 bg-white/45'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-bold text-white drop-shadow-sm whitespace-nowrap">
                  {PHASE_LABELS[phase]}
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-white/18 backdrop-blur-md text-white">
                    <CategoryGlyph icon={scenario.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-white leading-tight break-words">
                      {scenario.businessName}
                    </div>
                    <div className="text-[11px] text-teal-200 font-medium leading-tight">
                      {scenario.categoryLabel}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                  امروز باز
                </span>
              </div>
            </div>
          </div>

          <div className="h-[2.5px] w-full bg-slate-200/70 dark:bg-slate-800">
            <div
              className={`h-full ${scenarioStyle.progressBg} origin-right transition-transform duration-500 ease-out`}
              style={{ transform: `scaleX(${(phase + 1) / 4})` }}
            />
          </div>

          <div className="px-3.5 py-3 h-[96px] overflow-hidden flex flex-col justify-between">
            {phase === 3 ? (
              <div className="h-full rounded-xl px-3 py-2 flex items-center justify-between gap-3 bg-emerald-50/80 dark:bg-emerald-950/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${TOPIC_STYLES.emerald.solidBg}`}
                  >
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                      نوبت تایید شد
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums leading-snug">
                      {scenario.dayLabel} · {scenario.slots[scenario.selectedSlotIndex].time}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0 tabular-nums">
                  کد {toPersianDigits(4829)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                    {scenario.serviceName}
                  </span>
                  <span className="text-[11px] font-extrabold text-teal-800 dark:text-blue-300 whitespace-nowrap shrink-0 tabular-nums">
                    {scenario.priceLabel}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {scenario.slots.map((slot, idx) => {
                    const isPicked = idx === scenario.selectedSlotIndex;
                    const highlighted = isPicked && phase >= 1;
                    return (
                      <div
                        key={slot.time}
                        className={`h-8 rounded-lg text-[11px] font-bold flex items-center justify-center tabular-nums transition-all duration-300 ${
                          slot.busy
                            ? 'bg-slate-100/80 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 line-through'
                            : highlighted
                              ? `${scenarioStyle.solidBg} shadow-xs`
                              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {slot.time}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="relative w-full max-w-[520px] mx-auto lg:mr-auto lg:ml-0 select-none pointer-events-none"
      aria-label="پیش‌نمایش تصویری نحوه رزرو نوبت در کی خالیه"
    >
      <div className="kk-surface relative rounded-2xl overflow-hidden shadow-[0_22px_54px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_26px_64px_-24px_rgba(0,0,0,0.75)]">
        <div className="relative h-[228px] sm:h-[244px] w-full overflow-hidden bg-slate-900">
          {SCENARIOS.map((item, idx) => (
            <SafeImage
              key={item.id}
              src={item.image}
              alt={idx === scenarioIdx ? item.imageAlt : ''}
              priority={idx === 0}
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
                idx === scenarioIdx ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/38 to-slate-950/24" />

          <div className="relative h-full p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {SCENARIOS.map((item, idx) => {
                  const active = idx === scenarioIdx;
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 shrink-0 ${
                        active
                          ? 'bg-teal-400 text-slate-950 scale-105 shadow-sm'
                          : 'bg-slate-950/45 text-white/75 backdrop-blur-sm'
                      }`}
                    >
                      <CategoryGlyph icon={item.icon} className="w-4 h-4" />
                    </span>
                  );
                })}
              </div>

              <span className="text-[11px] font-extrabold text-white bg-slate-950/55 backdrop-blur-sm px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 tabular-nums">
                {PHASE_LABELS[phase]}
              </span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-white/18 backdrop-blur-md text-white shadow-sm">
                  <CategoryGlyph icon={scenario.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-black text-white leading-tight drop-shadow-sm">
                    {scenario.businessName}
                  </div>
                  <div className="text-xs text-teal-200 font-semibold leading-snug mt-0.5">
                    {scenario.categoryLabel}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                ظرفیت باز
              </span>
            </div>
          </div>
        </div>

        <div className="h-[3px] w-full bg-slate-200/70 dark:bg-slate-800">
          <div
            className={`h-full ${scenarioStyle.progressBg} origin-right transition-transform duration-500 ease-out`}
            style={{ transform: `scaleX(${(phase + 1) / 4})` }}
          />
        </div>

        <div className="p-4 sm:p-5 h-[196px] overflow-hidden flex flex-col justify-between gap-3">
          {phase === 3 ? (
            <div
              ref={confirmationRef}
              className="h-full rounded-xl p-4 flex flex-col items-center justify-center text-center gap-2.5 bg-emerald-50/75 dark:bg-emerald-950/35"
            >
              <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${TOPIC_STYLES.emerald.solidBg}`}>
                <Check className="w-5 h-5" strokeWidth={2.5} />
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50">
                  نوبت ثبت شد
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 tabular-nums">
                  {scenario.serviceName} · {scenario.dayLabel} ·{' '}
                  {scenario.slots[scenario.selectedSlotIndex].time}
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                کد پیگیری {toPersianDigits(4829)}
              </span>
            </div>
          ) : (
            <div className="h-full flex flex-col justify-between gap-2.5">
              <div
                ref={serviceCardRef}
                className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80 dark:border-slate-800"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                    {scenario.serviceName}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {scenario.duration}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {scenario.dayLabel}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-extrabold text-teal-800 dark:text-blue-300 whitespace-nowrap shrink-0 tabular-nums">
                  {scenario.priceLabel}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {scenario.slots.map((slot, idx) => {
                  const isPicked = idx === scenario.selectedSlotIndex;
                  const highlighted = isPicked && phase >= 1;
                  return (
                    <div
                      key={slot.time}
                      ref={isPicked ? slotBtnRef : undefined}
                      className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center tabular-nums transition-all duration-300 ${
                        slot.busy
                          ? 'bg-slate-100/80 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 line-through'
                          : highlighted
                            ? `${scenarioStyle.solidBg} scale-[1.03] shadow-sm`
                            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {slot.time}
                    </div>
                  );
                })}
              </div>

              <div
                ref={submitBtnRef}
                aria-hidden="true"
                className={`w-full h-10 shrink-0 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
                  phase === 2
                    ? `${scenarioStyle.solidBg} scale-[0.99] shadow-sm`
                    : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                }`}
              >
                <span>
                  {phase === 2
                    ? 'در حال ثبت...'
                    : `رزرو ساعت ${scenario.slots[scenario.selectedSlotIndex].time}`}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        ref={pointerRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 opacity-0 drop-shadow-[0_4px_10px_rgba(15,23,42,0.35)]"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M4.5 3.5L19.5 11.2L12.6 13.4L9.9 20.3L4.5 3.5Z"
            className="fill-slate-900 dark:fill-white stroke-white dark:stroke-slate-950"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
