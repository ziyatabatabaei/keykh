import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarCheck, Check, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

interface AnimatedBookingBoardProps {
  onOpenBusinesses: () => void;
}

interface DemoStory {
  category: string;
  business: string;
  service: string;
  duration: number;
  price: string;
  slot: string;
  code: string;
  clockPercent: number;
}

const BOOKING_STORIES: DemoStory[] = [
  {
    category: 'آرایشگاه مردانه',
    business: 'استودیو رادین · تهران',
    service: 'اصلاح و فید تخصصی',
    duration: 45,
    price: '۲۸۰٬۰۰۰ تومان',
    slot: '۱۶:۳۰',
    code: 'KK-4829',
    clockPercent: 68,
  },
  {
    category: 'سالن زیبایی',
    business: 'سالن نگار · اصفهان',
    service: 'فیشیال تخصصی پوست',
    duration: 60,
    price: '۶۵۰٬۰۰۰ تومان',
    slot: '۱۱:۰۰',
    code: 'KK-7154',
    clockPercent: 44,
  },
  {
    category: 'گیم‌نت و بازی',
    business: 'آرنا ایکس · تهران',
    service: 'اتاق VIP کنسول',
    duration: 90,
    price: '۳۲۰٬۰۰۰ تومان',
    slot: '۲۰:۳۰',
    code: 'KK-9032',
    clockPercent: 85,
  },
  {
    category: 'کافه و رستوران',
    business: 'کافه برشته · شیراز',
    service: 'میز دونفره تراس',
    duration: 90,
    price: 'رزرو رایگان',
    slot: '۱۹:۰۰',
    code: 'KK-3618',
    clockPercent: 76,
  },
  {
    category: 'تعمیرگاه خودرو',
    business: 'اتوسرویس پارسا · تبریز',
    service: 'سرویس دوره‌ای و دیاگ',
    duration: 60,
    price: '۴۹۰٬۰۰۰ تومان',
    slot: '۰۹:۳۰',
    code: 'KK-5480',
    clockPercent: 32,
  },
];

const PIPELINE_STEPS = [
  { full: 'انتخاب زمان آزاد', short: 'زمان آزاد' },
  { full: 'قفل خودکار ظرفیت', short: 'قفل ظرفیت' },
  { full: 'صدور کد پیگیری', short: 'کد پیگیری' },
];

/**
 * Original KeyKhalie animated booking transformation showcase.
 * Illustrates the 3-beat booking flow (pick open slot -> instant capacity lock -> tracking code)
 * paired with KeyKhalie's own clear messaging.
 */
export function AnimatedBookingBoard({ onOpenBusinesses }: AnimatedBookingBoardProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [isInView, setIsInView] = useState(true);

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
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPhase(2);
      return;
    }
    if (!isInView) return;

    const phaseTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setPhase((prev) => {
        if (prev === 2) {
          setStoryIdx((s) => (s + 1) % BOOKING_STORIES.length);
          return 0;
        }
        return (prev + 1) as 0 | 1 | 2;
      });
    }, 1550);

    return () => window.clearInterval(phaseTimer);
  }, [isInView]);

  const current = BOOKING_STORIES[storyIdx];
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - (phase === 2 ? 1 : current.clockPercent / 100));

  return (
    <section
      ref={sectionRef}
      id="kk-live-board"
      aria-label="فرآیند زنده رزرو آنلاین نوبت"
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8"
    >
      <div className="kk-surface rounded-2xl p-5 sm:p-7 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center overflow-hidden">
        {/* Left / Visual Interactive Transformation Scene */}
        <div className="lg:col-span-7 order-2 lg:order-1">
          <div className="kk-box-sub rounded-2xl p-4 sm:p-6 space-y-4 relative overflow-hidden">
            {/* Step Progress Track */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {PIPELINE_STEPS.map((step, idx) => {
                const isDone = idx < phase;
                const isCurrent = idx === phase;
                return (
                  <div
                    key={step.full}
                    className={`rounded-xl border px-1.5 sm:px-2.5 py-2 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2 text-center sm:text-right transition-all duration-400 ${
                      isCurrent
                        ? 'border-teal-700/70 dark:border-blue-400/70 bg-white dark:bg-slate-900 shadow-sm'
                        : isDone
                          ? 'border-emerald-600/45 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-slate-300/70 dark:border-slate-700/70 opacity-65'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums transition-colors ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                            ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isDone ? <Check className="w-3 h-3" strokeWidth={3} /> : toPersianDigits(idx + 1)}
                    </span>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight whitespace-nowrap sm:hidden">
                      {step.short}
                    </span>
                    <span className="hidden sm:inline text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                      {step.full}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Central Morphing Stage */}
            <div className="rounded-2xl border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Animated SVG Radial Clock Ring / Confirmation Check */}
              <div className="sm:col-span-4 flex flex-col items-center justify-center gap-2 py-2 sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-4">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg viewBox="0 0 68 68" className="w-20 h-20 -rotate-90" aria-hidden="true">
                    <circle
                      cx="34"
                      cy="34"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      className="text-slate-200 dark:text-slate-800"
                    />
                    <circle
                      cx="34"
                      cy="34"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className={`transition-all duration-700 ease-out ${
                        phase === 2
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-teal-700 dark:text-blue-400'
                      }`}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {phase === 2 ? (
                      <svg
                        viewBox="0 0 28 28"
                        className="w-7 h-7 text-emerald-600 dark:text-emerald-400"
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
                    ) : (
                      <span className="font-mono-num text-sm font-black text-slate-900 dark:text-slate-50 tabular-nums">
                        {current.slot}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  key={`${storyIdx}-${phase}`}
                  className="kk-word-enter text-[11px] font-bold text-teal-700 dark:text-blue-300"
                >
                  {phase === 0
                    ? 'بررسی تقویم باز'
                    : phase === 1
                      ? 'قفل بدون تداخل'
                      : 'نوبت قطعی شد'}
                </span>
              </div>

              {/* Dynamic Service + Slot + Code Card */}
              <div className="sm:col-span-8 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      key={current.business}
                      className="kk-word-enter text-[11px] font-semibold text-teal-700 dark:text-blue-300 truncate"
                    >
                      {current.business}
                    </div>
                    <div
                      key={current.service}
                      className="kk-word-enter text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 truncate mt-0.5"
                    >
                      {current.service}
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 tabular-nums shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1">
                    {current.price}
                  </span>
                </div>

                {/* Live Mini Slots Strip */}
                <div className="grid grid-cols-4 gap-1.5">
                  {['۱۵:۰۰', current.slot, '۱۷:۴۵', '۱۹:۱۵'].map((t, i) => {
                    const isPicked = i === 1;
                    const isLocked = i === 0;
                    return (
                      <div
                        key={t}
                        className={`rounded-lg border py-1.5 text-center font-mono-num text-[11px] font-bold transition-all duration-300 ${
                          isLocked
                            ? 'border-slate-200 dark:border-slate-800 text-slate-400 line-through'
                            : isPicked && phase >= 1
                              ? 'border-teal-700 dark:border-blue-400 bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 scale-[1.03] shadow-sm'
                              : isPicked
                                ? 'border-teal-600/60 bg-teal-50/70 dark:bg-blue-950/40 text-teal-800 dark:text-blue-200'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {t}
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Confirmation Output */}
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-all duration-400 ${
                    phase === 2
                      ? 'border-emerald-500/50 bg-emerald-50/75 dark:bg-emerald-950/35'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                    <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                    <span className="font-semibold tabular-nums">
                      مدت: {toPersianDigits(current.duration)} دقیقه
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">کد پیگیری:</span>
                    <span
                      key={current.code}
                      className="kk-word-enter font-mono-num font-black text-teal-800 dark:text-blue-300"
                    >
                      {current.code}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right / KeyKhalie Original Copy */}
        <div className="lg:col-span-5 space-y-5 order-1 lg:order-2">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-blue-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>تجربه رزرو شفاف در کی خالیه</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-[1.35]">
              رزرو نوبت{' '}
              <span
                key={current.category}
                className="kk-word-enter inline-block text-teal-700 dark:text-blue-400"
              >
                {current.category}
              </span>
              <br />
              روشن، سریع و بی‌واسطه
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
            <div className="py-2.5 flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              <span>مشاهده سرویس‌ها، تعرفه شفاف و ساعت‌های آزاد واقعی</span>
            </div>
            <div className="py-2.5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              <span>انتخاب تاریخ و ساعت دلخواه بدون تماس و اتلاف وقت</span>
            </div>
            <div className="py-2.5 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              <span>صدور فوری کد پیگیری اختصاصی و یادآور خودکار</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenBusinesses}
            className="kk-btn-sweep kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <span>انتخاب کسب‌وکار و زمان</span>
            <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
          </button>
        </div>
      </div>
    </section>
  );
}
