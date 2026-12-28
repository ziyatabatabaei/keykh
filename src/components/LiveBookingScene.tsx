import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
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
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { toPersianDigits } from '@/src/lib/booking';

interface ShowcaseScenario {
  id: string;
  businessName: string;
  categoryLabel: string;
  serviceName: string;
  duration: string;
  priceLabel: string;
  dayLabel: string;
  slots: { time: string; busy?: boolean }[];
  selectedSlotIndex: number;
  icon: 'scissors' | 'sparkles' | 'gamepad' | 'wrench' | 'coffee';
}

const SCENARIOS: ShowcaseScenario[] = [
  {
    id: 'barber',
    businessName: 'پیرایش رادین',
    categoryLabel: 'آرایشگاه مردانه',
    serviceName: 'اصلاح مو و استایل تخصصی',
    duration: '۴۵ دقیقه',
    priceLabel: '۳۸۰٬۰۰۰ تومان',
    dayLabel: 'سه‌شنبه ۲۴ دی',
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
    serviceName: 'فیشیال تخصصی و پاکسازی',
    duration: '۶۰ دقیقه',
    priceLabel: '۷۲۰٬۰۰۰ تومان',
    dayLabel: 'چهارشنبه ۲۵ دی',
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
    serviceName: 'رزرو اتاق VIP پلی‌استیشن ۵',
    duration: '۹۰ دقیقه',
    priceLabel: '۲۹۰٬۰۰۰ تومان',
    dayLabel: 'امشب',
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
    businessName: 'کافه رست برشته',
    categoryLabel: 'کافه و رستوران',
    serviceName: 'میز دونفره فضای باز',
    duration: '۱۲۰ دقیقه',
    priceLabel: 'رایگان (بیعانه ندارد)',
    dayLabel: 'پنج‌شنبه ۲۶ دی',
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
    categoryLabel: 'تعمیرگاه و مکانیکی',
    serviceName: 'دیاگ تخصصی و تعویض روغن',
    duration: '۶۰ دقیقه',
    priceLabel: '۶۵۰٬۰۰۰ تومان',
    dayLabel: 'شنبه ۲۸ دی',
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
  1: 'انتخاب ساعت آزاد',
  2: 'تایید و ثبت نوبت',
  3: 'نوبت قطعی شد',
};

interface LiveBookingSceneProps {
  compact?: boolean;
}

export function LiveBookingScene({ compact = false }: LiveBookingSceneProps = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const serviceCardRef = useRef<HTMLDivElement>(null);
  const slotBtnRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLDivElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<BookingPhase>(0);
  const [isInView, setIsInView] = useState(true);

  const scenario = SCENARIOS[scenarioIdx];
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
      0: 1550,
      1: 1700,
      2: 1450,
      3: 2400,
    };

    const timer = window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setPhase((prev) => {
        if (prev < 3) return (prev + 1) as BookingPhase;
        setScenarioIdx((s) => (s + 1) % SCENARIOS.length);
        return 0;
      });
    }, durations[phase]);

    return () => window.clearTimeout(timer);
  }, [phase, isInView]);

  useEffect(() => {
    if (compact || !isInView) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = pointerRef.current;
    const container = rootRef.current;
    if (!pointer || !container) return;

    if (prefersReduced) {
      gsap.set(pointer, { opacity: 0 });
      return;
    }

    const movePointerTo = (target: HTMLElement | null, press = false) => {
      if (!target) return;
      const cRect = container.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const x = tRect.left - cRect.left + tRect.width * 0.42;
      const y = tRect.top - cRect.top + tRect.height * 0.56;

      const tl = gsap.timeline();
      tl.to(pointer, {
        x,
        y,
        opacity: 1,
        duration: 0.55,
        ease: 'power3.out',
      });
      if (press) {
        tl.to(pointer, { scale: 0.82, duration: 0.11, ease: 'power2.in' });
        tl.to(pointer, { scale: 1, duration: 0.2, ease: 'back.out(2)' });
      }
    };

    const ctx = gsap.context(() => {
      if (phase === 0) {
        movePointerTo(serviceCardRef.current, true);
      } else if (phase === 1) {
        movePointerTo(slotBtnRef.current, true);
      } else if (phase === 2) {
        movePointerTo(submitBtnRef.current, true);
      } else if (phase === 3) {
        gsap.to(pointer, { opacity: 0, scale: 0.9, duration: 0.25, ease: 'power2.out' });
        if (confirmationRef.current) {
          gsap.fromTo(
            confirmationRef.current,
            { opacity: 0, y: 12, scale: 0.97 },
            { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform' },
          );
        }
      }
    }, rootRef);

    return () => ctx.revert();
  }, [compact, phase, scenarioIdx]);

  if (compact) {
    return (
      <div
        ref={rootRef}
        className="relative w-full select-none pointer-events-none"
        aria-label="پیش‌نمایش نمایشی نحوه رزرو نوبت در کی خالیه"
      >
        <div className="kk-surface relative rounded-2xl overflow-hidden shadow-xs">
          <div className="px-3.5 py-2 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-teal-700/10 dark:bg-blue-500/15 text-teal-700 dark:text-blue-300">
                <CategoryGlyph icon={scenario.icon} className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                {scenario.businessName}
              </span>
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate hidden xs:inline">
                · {scenario.categoryLabel}
              </span>
            </div>
            <span className="text-[10.5px] font-extrabold whitespace-nowrap shrink-0 tabular-nums text-teal-800 dark:text-blue-300">
              {PHASE_LABELS[phase]}
            </span>
          </div>

          <div className="h-[2.5px] w-full bg-slate-200/70 dark:bg-slate-800">
            <div
              className={`h-full ${scenarioStyle.progressBg} origin-right transition-transform duration-500 ease-out`}
              style={{ transform: `scaleX(${(phase + 1) / 4})` }}
            />
          </div>

          <div className="px-3.5 py-3 h-[112px] overflow-hidden flex flex-col justify-between">
            {phase === 3 ? (
              <div className="h-full rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 bg-emerald-50/75 dark:bg-emerald-950/35">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${TOPIC_STYLES.emerald.solidBg}`}
                  >
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                      نوبت شما با موفقیت ثبت شد!
                    </div>
                    <div className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug tabular-nums">
                      {scenario.serviceName} · {scenario.dayLabel} ساعت{' '}
                      {scenario.slots[scenario.selectedSlotIndex].time}
                    </div>
                  </div>
                </div>
                <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0 tabular-nums">
                  کد {toPersianDigits(4829)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 rounded-xl border-r-[3px] border-r-teal-700 dark:border-r-blue-400 bg-slate-50/90 dark:bg-slate-800/55 px-3 py-2 min-w-0">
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
      aria-label="پیش‌نمایش نمایشی نحوه رزرو نوبت در کی خالیه"
    >
      <div className="kk-surface relative rounded-2xl overflow-hidden shadow-[0_20px_50px_-24px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.72)]">
        <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/90 dark:bg-slate-950/75">
          <div className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none" aria-hidden="true">
            {SCENARIOS.map((item, idx) => {
              const active = idx === scenarioIdx;
              return (
                <span
                  key={item.id}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-all shrink-0 ${
                    active
                      ? `${scenarioStyle.solidBg} scale-105 shadow-xs`
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <CategoryGlyph icon={item.icon} className="w-4 h-4" />
                </span>
              );
            })}
          </div>

          <span className="min-w-[104px] text-center text-[11px] font-extrabold whitespace-nowrap shrink-0 tabular-nums text-teal-800 dark:text-blue-300">
            {PHASE_LABELS[phase]}
          </span>
        </div>

        <div className="h-[3px] w-full bg-slate-200/70 dark:bg-slate-800">
          <div
            className={`h-full ${scenarioStyle.progressBg} origin-right transition-transform duration-500 ease-out`}
            style={{ transform: `scaleX(${(phase + 1) / 4})` }}
          />
        </div>

        <div className="p-4 sm:p-5 h-[346px] sm:h-[354px] overflow-hidden flex flex-col justify-between gap-3">
          <div className="h-[52px] shrink-0 flex items-center justify-between gap-3 pb-2 border-b border-slate-200/75 dark:border-slate-800/80">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-teal-700/10 dark:bg-blue-500/15 text-teal-700 dark:text-blue-300">
                <CategoryGlyph icon={scenario.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                  {scenario.businessName}
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                  {scenario.categoryLabel}
                </div>
              </div>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
              ظرفیت امروز باز
            </span>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-between py-0.5">
            {phase === 3 ? (
              <div
                ref={confirmationRef}
                className="h-full rounded-xl p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-3 bg-emerald-50/70 dark:bg-emerald-950/30"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${TOPIC_STYLES.emerald.solidBg}`}>
                  <Check className="w-6 h-6" strokeWidth={2.5} />
                </div>
                <div className="space-y-1 min-w-0 max-w-full">
                  <div className="text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
                    نوبت شما با موفقیت ثبت شد!
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-5 line-clamp-2">
                    {scenario.serviceName} · {scenario.dayLabel} ساعت{' '}
                    <span className="font-bold tabular-nums">
                      {scenario.slots[scenario.selectedSlotIndex].time}
                    </span>
                  </p>
                </div>
                <div className="pt-2.5 border-t border-emerald-700/15 dark:border-emerald-400/20 w-full flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                  <span>پیامک یادآور زمان‌بندی شد</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    کد پیگیری: {toPersianDigits(4829)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col justify-between gap-3">
                <div
                  ref={serviceCardRef}
                  className="h-[72px] shrink-0 rounded-xl border-r-[3px] border-r-teal-700 dark:border-r-blue-400 px-3.5 py-2.5 flex items-center bg-slate-50/90 dark:bg-slate-800/55 transition-colors duration-300"
                >
                  <div className="w-full flex items-center justify-between gap-3 min-w-0">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {scenario.serviceName}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3" />
                          {scenario.duration}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span className="truncate">{scenario.dayLabel}</span>
                        </span>
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-teal-800 dark:text-blue-300 whitespace-nowrap shrink-0 tabular-nums">
                      {scenario.priceLabel}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 shrink-0">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold">زمان‌های خالی</span>
                    <span className="tabular-nums">خط‌خورده: تکمیل</span>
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
                </div>

                <div
                  ref={submitBtnRef}
                  aria-hidden="true"
                  className={`w-full h-11 shrink-0 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 ${
                    phase === 2
                      ? `${scenarioStyle.solidBg} scale-[0.99] shadow-sm`
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                  }`}
                >
                  <span className="truncate">
                    {phase === 2
                      ? 'در حال ثبت نهایی نوبت...'
                      : `ثبت نهایی نوبت · ساعت ${scenario.slots[scenario.selectedSlotIndex].time}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="h-[22px] shrink-0 pt-2 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {([0, 1, 2, 3] as BookingPhase[]).map((s) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    phase === s
                      ? `w-6 ${scenarioStyle.progressBg}`
                      : 'w-2 bg-slate-300 dark:bg-slate-600'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              نمایش خودکار مراحل رزرو
            </span>
          </div>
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
