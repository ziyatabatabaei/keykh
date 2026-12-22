import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Calendar,
  Check,
  Clock,
  Coffee,
  Gamepad2,
  MousePointerClick,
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

export function LiveBookingScene() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const serviceCardRef = useRef<HTMLDivElement>(null);
  const slotBtnRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);
  const toastBadgeRef = useRef<HTMLDivElement>(null);

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<BookingPhase>(0);
  const [isPaused, setIsPaused] = useState(false);

  const scenario = SCENARIOS[scenarioIdx];
  const scenarioStyle = TOPIC_STYLES.teal;

  useEffect(() => {
    if (isPaused) return;

    const durations: Record<BookingPhase, number> = {
      0: 1550,
      1: 1700,
      2: 1450,
      3: 2400,
    };

    const timer = window.setTimeout(() => {
      setPhase((prev) => {
        if (prev < 3) return (prev + 1) as BookingPhase;
        setScenarioIdx((s) => (s + 1) % SCENARIOS.length);
        return 0;
      });
    }, durations[phase]);

    return () => window.clearTimeout(timer);
  }, [phase, isPaused]);

  useEffect(() => {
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
        if (toastBadgeRef.current) {
          gsap.fromTo(
            toastBadgeRef.current,
            { opacity: 0, y: 14, scale: 0.95 },
            { opacity: 1, y: 0, scale: 1, duration: 0.45, delay: 0.12, ease: 'back.out(1.6)', clearProps: 'transform' },
          );
        }
      }
    }, rootRef);

    return () => ctx.revert();
  }, [phase, scenarioIdx]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to('.kk-scene-float-a', {
        y: -6,
        duration: 3.1,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('.kk-scene-float-b', {
        y: 6,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleSelectScenario = (index: number) => {
    setScenarioIdx(index);
    setPhase(0);
  };

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full max-w-[540px] mx-auto lg:mr-auto lg:ml-0 select-none"
      aria-label="پیش‌نمایش زنده نحوه رزرو نوبت در کی خالیه"
    >
      <div
        aria-hidden="true"
        className="absolute -inset-3 sm:-inset-4 rounded-3xl border border-slate-300/80 dark:border-slate-700/80 bg-slate-200/45 dark:bg-slate-900/50 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(100,116,139,0.26) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="kk-surface relative rounded-2xl overflow-hidden shadow-[0_24px_60px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.8)]">
        <div className="px-4 py-3 border-b border-slate-300/75 dark:border-slate-700/80 flex items-center justify-between gap-2 bg-slate-100/80 dark:bg-slate-950/75">
          <div className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none">
            {SCENARIOS.map((item, idx) => {
              const active = idx === scenarioIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectScenario(idx)}
                  aria-label={`نمایش سناریوی ${item.categoryLabel}`}
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all cursor-pointer shrink-0 ${
                    active
                      ? `${scenarioStyle.solidBg} border-transparent scale-105 shadow-sm`
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-600/50'
                  }`}
                >
                  <CategoryGlyph icon={item.icon} className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums ${scenarioStyle.numberBox}`}>
            {PHASE_LABELS[phase]}
          </span>
        </div>

        <div className="h-[3px] w-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full ${scenarioStyle.progressBg} origin-right transition-transform duration-500 ease-out`}
            style={{ transform: `scaleX(${(phase + 1) / 4})` }}
          />
        </div>

        <div className="p-4 sm:p-5 space-y-4 min-h-[300px] sm:min-h-[316px] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${scenarioStyle.iconBox}`}>
                <CategoryGlyph icon={scenario.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                  {scenario.businessName}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {scenario.categoryLabel}
                </div>
              </div>
            </div>
            <div className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${TOPIC_STYLES.emerald.numberBox}`}>
              ظرفیت امروز باز است
            </div>
          </div>

          {phase === 3 ? (
            <div
              ref={confirmationRef}
              className={`flex-1 rounded-xl p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-3 ${TOPIC_STYLES.emerald.softBox}`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${TOPIC_STYLES.emerald.solidBg}`}>
                <Check className="w-6 h-6" strokeWidth={2.5} />
              </div>
              <div className="space-y-1">
                <div className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                  نوبت شما با موفقیت ثبت شد!
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-6">
                  {scenario.serviceName} · {scenario.dayLabel} ساعت{' '}
                  <span className="font-bold tabular-nums">
                    {scenario.slots[scenario.selectedSlotIndex].time}
                  </span>
                </p>
              </div>
              <div className="pt-2 border-t border-slate-300/70 dark:border-slate-700/70 w-full flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-200 tabular-nums">
                <span>پیامک یادآور زمان‌بندی شد</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  کد پیگیری: {toPersianDigits(4829)}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                ref={serviceCardRef}
                className={`rounded-xl border p-3.5 transition-all duration-300 ${
                  phase >= 0
                    ? `${scenarioStyle.cardActive}`
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {scenario.serviceName}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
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
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                    {scenario.priceLabel}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                  <span>زمان‌های خالی</span>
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
                        className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center tabular-nums transition-all duration-300 ${
                          slot.busy
                            ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 line-through'
                            : highlighted
                              ? `${scenarioStyle.solidBg} border-transparent scale-[1.03] shadow-sm`
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {slot.time}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                ref={submitBtnRef}
                type="button"
                onClick={() => setPhase(3)}
                className={`w-full h-11 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer ${
                  phase === 2
                    ? `${scenarioStyle.solidBg} scale-[0.985]`
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950'
                }`}
              >
                <span>
                  {phase === 2
                    ? 'در حال ثبت نهایی نوبت...'
                    : `ثبت نهایی نوبت · ساعت ${scenario.slots[scenario.selectedSlotIndex].time}`}
                </span>
              </button>
            </div>
          )}

          <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              {([0, 1, 2, 3] as BookingPhase[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPhase(s)}
                  aria-label={PHASE_LABELS[s]}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    phase === s
                      ? `w-6 ${scenarioStyle.progressBg}`
                      : 'w-2 bg-slate-300 dark:bg-slate-600'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-slate-600 dark:text-slate-300">
              {isPaused ? 'متوقف شد (روی کارت هستید)' : 'شبیه‌سازی زنده'}
            </span>
          </div>
        </div>
      </div>

      <div
        ref={toastBadgeRef}
        className="kk-scene-float-a kk-surface-elevated hidden sm:flex items-center gap-2.5 absolute -top-5 -right-5 rounded-xl bg-white dark:bg-slate-900 px-3.5 py-2.5"
      >
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TOPIC_STYLES.emerald.iconBox}`}>
          <Check className="w-4 h-4" strokeWidth={2.5} />
        </span>
        <div className="text-right">
          <div className="text-[11px] font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
            رزرو فوری بدون تماس
          </div>
          <div className="text-[10px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
            پیدا کردن نزدیک‌ترین ساعت آزاد
          </div>
        </div>
      </div>

      <div className="kk-scene-float-b kk-surface-elevated hidden sm:flex items-center gap-2.5 absolute -bottom-5 -left-4 rounded-xl bg-white dark:bg-slate-900 px-3.5 py-2.5">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
          <MousePointerClick className="w-3.5 h-3.5" strokeWidth={2.2} />
        </span>
        <div className="text-right">
          <div className="text-[11px] font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap tabular-nums">
            فقط در {toPersianDigits(3)} کلیک ساده
          </div>
          <div className="text-[10px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
            بدون نیاز به معطلی پشت خط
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
