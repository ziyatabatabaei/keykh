import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BellRing,
  Calendar,
  Check,
  Layers,
  Lock,
  MapPin,
  MousePointerClick,
  SlidersHorizontal,
  Store,
  TrendingUp,
} from 'lucide-react';
import { FeatureSceneId, PLATFORM_FEATURE_TABS, PlatformFeatureTab } from '@/src/data/landingContent';
import {
  GENERATED_IMAGES,
  GRAPHICS_3D,
  STREET_ELEVATION_IMAGES,
  STREET_IMAGES,
} from '@/src/data/defaults';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';

interface FeaturesTabShowcaseProps {
  title?: string;
  subtitle?: string;
  tabsOverride?: PlatformFeatureTab[];
}

const SCENE_ICONS: Record<FeatureSceneId, typeof Store> = {
  profile: Store,
  calendar: Calendar,
  smart_slot: Lock,
  analytics: BarChart3,
  reminder: BellRing,
  map_search: MapPin,
  modular: SlidersHorizontal,
};

function ProfileStage() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(2);
      return;
    }
    const id = window.setInterval(() => setStep((s) => (s + 1) % 3), 1650);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
      {/* Mini Subdomain Address Chrome */}
      <div className="shrink-0 px-3.5 py-2 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-rose-400/85" />
          <span className="w-2 h-2 rounded-full bg-amber-400/85" />
          <span className="w-2 h-2 rounded-full bg-emerald-500/85" />
        </div>
        <div
          dir="ltr"
          className="text-[10.5px] font-mono-num font-bold text-teal-700 dark:text-blue-300"
        >
          radin.keykhalie.ir
        </div>
        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">PWA</span>
      </div>

      <div className="flex-1 min-h-0 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5">
        <div className="relative h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0">
          <SafeImage
            src={GENERATED_IMAGES.barber}
            alt="نمونه تصویر کاور صفحه اختصاصی استودیو رادین"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />
          <div className="absolute inset-x-3 bottom-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-teal-400 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                ر
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-white break-words leading-tight">
                  استودیو پیرایش رادین
                </div>
                <div className="text-[10.5px] text-teal-200 leading-tight">
                  آرایشگاه مردانه · جردن
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold text-white/90 shrink-0 whitespace-nowrap">
              برند اختصاصی
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {[
            { name: 'اصلاح مو و استایل', dur: 45, price: '۲۸۰٬۰۰۰' },
            { name: 'فید تخصصی و ریش', dur: 60, price: '۳۵۰٬۰۰۰' },
          ].map((svc, i) => {
            const focused = i === step % 2;
            return (
              <div
                key={svc.name}
                className={`relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[11.5px] transition-[transform,opacity,background-color] duration-400 ${
                  focused
                    ? 'bg-teal-50/90 dark:bg-blue-950/40 border-r-[3px] border-r-teal-700 dark:border-r-blue-400'
                    : 'opacity-70'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {focused && (
                    <MousePointerClick className="w-3.5 h-3.5 text-teal-700 dark:text-blue-300 shrink-0" />
                  )}
                  <span className="font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">{svc.name}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums shrink-0 whitespace-nowrap">
                  <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    {toPersianDigits(svc.dur)}د
                  </span>
                  <span className="text-teal-700 dark:text-blue-300 font-extrabold">
                    {svc.price} ت
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { src: GENERATED_IMAGES.barber, alt: 'فضای داخلی استودیو پیرایش رادین' },
            { src: STREET_IMAGES.barber, alt: 'نمای بیرونی و ویترین پیرایش رادین' },
            { src: STREET_ELEVATION_IMAGES.barber, alt: 'ورودی اختصاصی آرایشگاه مردانه رادین' },
          ].map((photo, i) => (
            <div
              key={photo.src}
              className={`relative h-14 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 transition-opacity duration-500 ${
                i <= step ? 'opacity-100 ring-1 ring-teal-600/30' : 'opacity-45'
              }`}
            >
              <SafeImage src={photo.src} alt={photo.alt} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CalendarStage({ imageUrl }: { imageUrl?: string }) {
  const [dayIdx, setDayIdx] = useState(2);
  const days = [
    { short: 'ش', count: 5, fill: 72 },
    { short: 'ی', count: 4, fill: 58 },
    { short: 'د', count: 7, fill: 92 },
    { short: 'س', count: 6, fill: 80 },
    { short: 'چ', count: 3, fill: 45 },
    { short: 'پ', count: 5, fill: 70 },
  ];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setDayIdx((d) => (d + 1) % days.length), 1700);
    return () => window.clearInterval(id);
  }, []);

  const current = days[dayIdx];

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between">
      <div className="relative h-24 shrink-0 overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 flex items-center justify-between px-4 gap-3 border-b border-slate-200/80 dark:border-slate-700/80">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50">
            تقویم زنده هفتگی
          </div>
          <div className="text-[11px] font-bold text-teal-700 dark:text-blue-300 tabular-nums">
            {toPersianDigits(current.fill)}٪ تکمیل ظرفیت روز
          </div>
        </div>
        <div className="w-28 h-20 rounded-xl overflow-hidden shrink-0 ring-1 ring-slate-900/10 dark:ring-white/10">
          <SafeImage
            src={imageUrl || GRAPHICS_3D.stepCalendar}
            alt="تصویر سه‌بعدی تقویم رزرو و انتخاب ساعت آزاد"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
      <div className="p-4 flex-1 min-h-0 flex flex-col justify-between gap-2.5">
      <div className="grid grid-cols-6 gap-2">
        {days.map((d, i) => {
          const active = i === dayIdx;
          return (
            <div
              key={d.short}
              className={`rounded-xl py-2 flex flex-col items-center gap-0.5 text-xs font-bold transition-all duration-300 ${
                active
                  ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 scale-105 shadow-sm'
                  : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200'
              }`}
            >
              <span>{d.short}</span>
              <span className="text-[10px] opacity-85 tabular-nums">{toPersianDigits(d.count)}</span>
            </div>
          );
        })}
      </div>

      {/* Animated Visual Timeline Bars */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100">تکمیل ظرفیت روز</span>
          <span className="text-teal-700 dark:text-blue-300 font-black tabular-nums">
            {toPersianDigits(current.fill)}٪
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            style={{ width: `${current.fill}%` }}
            className="h-full rounded-full bg-teal-700 dark:bg-blue-400 transition-all duration-500"
          />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { time: '۱۰:۰۰', state: 'تاییدشده', busy: true },
            { time: '۱۱:۳۰', state: 'آزاد', busy: false },
            { time: '۱۶:۰۰', state: 'تاییدشده', busy: true },
          ].map((block) => (
            <div
              key={block.time}
              className={`rounded-xl px-2.5 py-2.5 text-center text-[11px] ${
                block.busy
                  ? 'bg-slate-100/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 font-bold'
              }`}
            >
              <div className="font-mono-num font-bold">{block.time}</div>
              <div className="text-[10px] mt-0.5">{block.state}</div>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}

function SmartSlotStage({ imageUrl }: { imageUrl?: string }) {
  const [picked, setPicked] = useState(1);
  const slots = [
    { label: '۰۹:۳۰', locked: true },
    { label: '۱۰:۳۰', locked: false },
    { label: '۱۱:۳۰', locked: false },
    { label: '۱۳:۰۰', locked: true },
    { label: '۱۵:۰۰', locked: false },
    { label: '۱۶:۳۰', locked: true },
    { label: '۱۷:۳۰', locked: false },
    { label: '۱۹:۰۰', locked: false },
  ];
  const openIdx = [1, 2, 4, 6, 7];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let c = 0;
    const id = window.setInterval(() => {
      c = (c + 1) % openIdx.length;
      setPicked(openIdx[c]);
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between">
      <div className="h-24 shrink-0 bg-[#EBEFF6] dark:bg-slate-800 px-4 flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-700/80">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            قفل ضدتداخل و بیعانه
          </div>
          <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            ساعت {slots[picked].label} · تداخل ۰٪
          </div>
        </div>
        <div className="w-28 h-20 rounded-xl overflow-hidden shrink-0 ring-1 ring-slate-900/10 dark:ring-white/10">
          <SafeImage
            src={imageUrl || GRAPHICS_3D.lockDeposit}
            alt="تصویر سه‌بعدی قفل ضدتداخل و بیعانه آنلاین"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="p-4 flex-1 min-h-0 flex flex-col justify-center">
        <div className="grid grid-cols-4 gap-2.5">
        {slots.map((s, idx) => {
          const active = idx === picked;
          return (
            <div
              key={s.label}
              className={`relative h-14 rounded-xl text-xs font-bold tabular-nums flex flex-col items-center justify-center transition-all duration-300 ${
                s.locked
                  ? 'bg-slate-100/70 dark:bg-slate-800/35 text-slate-400 dark:text-slate-500'
                  : active
                    ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950 scale-105 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
              }`}
            >
              <span className={s.locked ? 'line-through' : ''}>{s.label}</span>
              <span className="text-[9.5px] font-medium flex items-center gap-0.5 mt-0.5">
                {s.locked ? (
                  <>
                    <Lock className="w-2.5 h-2.5" /> پر
                  </>
                ) : active ? (
                  <>
                    <Check className="w-2.5 h-2.5" /> رزرو شد
                  </>
                ) : (
                  'آزاد'
                )}
              </span>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}

function AnalyticsAccountingStage() {
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const barsRef = useRef<HTMLDivElement>(null);

  const data = useMemo(
    () =>
      period === 'week'
        ? {
            revenue: '۱۲٬۴۵۰٬۰۰۰ ت',
            growth: '+۱۸٪',
            paidRatio: 84,
            bars: [
              { label: 'ش', height: 58 },
              { label: 'ی', height: 42 },
              { label: 'د', height: 74 },
              { label: 'س', height: 88 },
              { label: 'چ', height: 64 },
              { label: 'پ', height: 96 },
            ],
          }
        : {
            revenue: '۵۴٬۸۰۰٬۰۰۰ ت',
            growth: '+۲۶٪',
            paidRatio: 91,
            bars: [
              { label: 'ه۱', height: 62 },
              { label: 'ه۲', height: 75 },
              { label: 'ه۳', height: 84 },
              { label: 'ه۴', height: 98 },
            ],
          },
    [period],
  );

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setPeriod((p) => (p === 'week' ? 'month' : 'week'));
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!barsRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    void import('gsap').then(({ default: gsap }) => {
      if (cancelled || !barsRef.current) return;
      ctx = gsap.context(() => {
        const bars = barsRef.current?.querySelectorAll('.kk-chart-bar');
        if (!bars || bars.length === 0) return;
        gsap.fromTo(
          bars,
          { scaleY: 0.2, opacity: 0.45 },
          {
            scaleY: 1,
            opacity: 1,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'opacity',
          },
        );
      }, barsRef);
    });
    return () => {
      cancelled = true;
      if (ctx) ctx.revert();
    };
  }, [period]);

  const arcRadius = 18;
  const arcCirc = 2 * Math.PI * arcRadius;
  const arcOffset = arcCirc * (1 - data.paidRatio / 100);

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 overflow-hidden flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
          <span
            className={`px-2.5 py-1 rounded-md transition-colors ${
              period === 'week'
                ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            هفتگی
          </span>
          <span
            className={`px-2.5 py-1 rounded-md transition-colors ${
              period === 'month'
                ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            ماهانه
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
          <TrendingUp className="w-3.5 h-3.5" />
          {data.growth}
        </span>
      </div>

      <div className="grid grid-cols-12 gap-3 items-center">
        <div className="col-span-7 flex flex-col gap-0.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">تراز درآمد</div>
          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            {data.revenue}
          </div>
        </div>
        <div className="col-span-5 flex items-center justify-end gap-2.5 border-r border-slate-200/80 dark:border-slate-800 pr-3">
          <svg viewBox="0 0 46 46" className="w-11 h-11 -rotate-90 shrink-0" aria-hidden="true">
            <circle cx="23" cy="23" r={arcRadius} fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-200 dark:text-slate-800" />
            <circle
              cx="23"
              cy="23"
              r={arcRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={arcCirc}
              strokeDashoffset={arcOffset}
              className="text-teal-700 dark:text-blue-400 transition-all duration-700"
            />
          </svg>
          <div className="text-center">
            <div className="text-xs font-black tabular-nums text-slate-900 dark:text-slate-50">
              {toPersianDigits(data.paidRatio)}٪
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">تسویه</div>
          </div>
        </div>
      </div>

      <div
        ref={barsRef}
        className="h-32 pt-3 border-t border-slate-200/80 dark:border-slate-800 px-2 pb-1 flex items-end justify-between gap-2.5"
      >
        {data.bars.map((bar, idx) => (
          <div key={bar.label} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
            <div className="w-full flex-1 flex items-end">
              <div
                style={{ height: `${bar.height}%`, transformOrigin: 'bottom center' }}
                className={`kk-chart-bar w-full rounded-t-lg transition-colors duration-300 ${
                  idx === data.bars.length - 1
                    ? 'bg-teal-700 dark:bg-blue-400'
                    : 'bg-teal-600/25 dark:bg-blue-500/35'
                }`}
              />
            </div>
            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {bar.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReminderStage({ imageUrl }: { imageUrl?: string }) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStage(2);
      return;
    }
    const id = window.setInterval(() => setStage((s) => (s + 1) % 3), 1600);
    return () => window.clearInterval(id);
  }, []);

  const steps = [
    { badge: 'آنی', title: 'پیامک کد KK-84A2M' },
    { badge: '۲۴س قبل', title: 'یادآور روز قبل نوبت' },
    { badge: '۲س قبل', title: 'امتیاز وفاداری و آدرس' },
  ];

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-12 items-stretch">
      <div className="col-span-5 bg-[#EBEFF6] dark:bg-slate-800 overflow-hidden flex items-center justify-center p-2 border-l border-slate-200/80 dark:border-slate-700/80">
        <SafeImage
          src={imageUrl || GRAPHICS_3D.loyaltySms}
          alt="تصویر سه‌بعدی پیامک یادآور و باشگاه مشتریان"
          className="w-full h-full object-cover rounded-xl"
        />
      </div>
      <div className="col-span-7 px-4 py-3 flex flex-col justify-center divide-y divide-slate-200/75 dark:divide-slate-800">
        {steps.map((s, idx) => {
          const active = idx <= stage;
          return (
            <div
              key={s.title}
              className={`py-3.5 flex items-center justify-between gap-2 transition-all duration-400 ${
                active ? 'opacity-100 translate-x-0' : 'opacity-40 translate-x-1.5'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <span
                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                    active
                      ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {s.badge}
                </span>
                <div className="text-[11.5px] sm:text-xs font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                  {s.title}
                </div>
              </div>
              <Check
                className={`w-4 h-4 shrink-0 transition-opacity ${
                  active ? 'opacity-100 text-emerald-700 dark:text-emerald-300' : 'opacity-20'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MapDiscoveryStage({ imageUrl }: { imageUrl?: string }) {
  const [focus, setFocus] = useState(0);
  const pins = [
    { x: '26%', y: '34%', name: 'گیم‌نت آرنا', dist: '۸۰۰ متر', img: GENERATED_IMAGES.gamenet },
    { x: '66%', y: '32%', name: 'آرایشگاه رادین', dist: '۱٫۲ کیلومتر', img: GENERATED_IMAGES.barber },
    { x: '48%', y: '68%', name: 'اتوسرویس پارسا', dist: '۲٫۴ کیلومتر', img: GENERATED_IMAGES.mechanic },
  ];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setFocus((f) => (f + 1) % pins.length), 1700);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between">
      <div className="flex-1 min-h-0 bg-slate-100/80 dark:bg-slate-950/75 relative overflow-hidden">
        {/* Stylized Vector Roads SVG */}
        <svg viewBox="0 0 360 180" className="absolute inset-0 w-full h-full opacity-55 dark:opacity-35" aria-hidden="true">
          <path d="M0 52 H360 M0 124 H360 M110 0 V180 M245 0 V180" stroke="currentColor" strokeWidth="6" className="text-slate-300 dark:text-slate-700" fill="none" />
          <path d="M25 160 Q175 75 340 28" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 6" className="text-teal-600 dark:text-blue-400" fill="none" />
        </svg>

        {pins.map((p, idx) => {
          const active = idx === focus;
          return (
            <div
              key={p.name}
              style={{ left: p.x, top: p.y }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            >
              {active && (
                <span className="absolute -inset-3 rounded-full border-2 border-teal-600/45 dark:border-blue-400/50 kk-radar-ring" />
              )}
              <div
                className={`rounded-full overflow-hidden border-2 border-white dark:border-slate-900 transition-all duration-300 shadow-md ${
                  active ? 'w-11 h-11 scale-110 ring-2 ring-teal-500/70' : 'w-8 h-8 opacity-80'
                }`}
              >
                <SafeImage src={p.img} alt={p.name} className="w-full h-full object-cover" />
              </div>
            </div>
          );
        })}

        {/* Floating 3D NFC Stand Card */}
        <div className="absolute bottom-2.5 left-2.5 w-20 h-16 rounded-xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800 shadow-md ring-1 ring-slate-900/10 dark:ring-white/15">
          <SafeImage
            src={imageUrl || GRAPHICS_3D.nfcStand}
            alt="استند رومیزی NFC و کد QR رزرو"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="shrink-0 px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800">
            <SafeImage src={pins[focus].img} alt={pins[focus].name} className="w-full h-full object-cover" />
          </div>
          <span className="font-black text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-blue-300 shrink-0" />
            {pins[focus].name}
          </span>
        </div>
        <span className="text-teal-700 dark:text-blue-300 font-black tabular-nums whitespace-nowrap">
          {pins[focus].dist}
        </span>
      </div>
    </div>
  );
}

function ModularStage({ imageUrl }: { imageUrl?: string }) {
  const [tick, setTick] = useState(1);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 4), 1500);
    return () => window.clearInterval(id);
  }, []);

  const rows = [
    { label: 'وب‌اپ PWA', on: true },
    { label: 'تیکت پشتیبانی', on: tick >= 1 },
    { label: 'یادآور پیامکی', on: tick >= 2 },
    { label: 'پرداخت آنلاین', on: tick >= 3 },
  ];

  return (
    <div className="w-full max-w-lg mx-auto h-[288px] sm:h-[300px] rounded-2xl bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-12 items-stretch">
      <div className="col-span-5 bg-[#EBEFF6] dark:bg-slate-800 overflow-hidden flex items-center justify-center p-2 border-l border-slate-200/80 dark:border-slate-700/80">
        <SafeImage
          src={imageUrl || GRAPHICS_3D.pwaSupport}
          alt="تصویر سه‌بعدی وب‌اپلیکیشن و پشتیبانی تیکتی"
          className="w-full h-full object-cover rounded-xl"
        />
      </div>
      <div className="col-span-7 p-3.5 flex flex-col justify-center divide-y divide-slate-200/75 dark:divide-slate-800">
        {rows.map((row) => (
          <div
            key={row.label}
            className="py-3 flex items-center justify-between gap-2"
          >
            <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
              {row.label}
            </span>
            <span
              className={`w-9 h-5 rounded-full p-0.5 flex items-center shrink-0 transition-colors duration-300 ${
                row.on ? 'bg-teal-700 dark:bg-blue-500 justify-start' : 'bg-slate-300 dark:bg-slate-700 justify-end'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white dark:bg-slate-950 shadow-xs" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function renderStageById(sceneId: FeatureSceneId, imageUrl?: string) {
  switch (sceneId) {
    case 'profile':
      return <ProfileStage />;
    case 'calendar':
      return <CalendarStage imageUrl={imageUrl} />;
    case 'smart_slot':
      return <SmartSlotStage imageUrl={imageUrl} />;
    case 'analytics':
      return <AnalyticsAccountingStage />;
    case 'reminder':
      return <ReminderStage imageUrl={imageUrl} />;
    case 'map_search':
      return <MapDiscoveryStage imageUrl={imageUrl} />;
    case 'modular':
      return <ModularStage imageUrl={imageUrl} />;
  }
}

export function FeaturesTabShowcase({
  title,
  subtitle,
  tabsOverride,
}: FeaturesTabShowcaseProps) {
  const tabs = useMemo(() => {
    const source =
      tabsOverride && tabsOverride.length > 0 ? tabsOverride : PLATFORM_FEATURE_TABS;
    return source.filter((t) => t.enabled);
  }, [tabsOverride]);
  const [activeId, setActiveId] = useState<string>(tabs[0]?.id ?? '');
  const [cycleKey, setCycleKey] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === activeId));
  const activeTab = tabs[activeIndex] ?? tabs[0];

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
    if (!isInView || tabs.length <= 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveId((currentId) => {
        const idx = Math.max(0, tabs.findIndex((t) => t.id === currentId));
        return tabs[(idx + 1) % tabs.length]?.id ?? currentId;
      });
      setCycleKey((k) => k + 1);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isInView, tabs]);

  useEffect(() => {
    if (!isInView || !stageRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    void import('gsap').then(({ default: gsap }) => {
      if (cancelled || !stageRef.current) return;
      ctx = gsap.context(() => {
        if (!stageRef.current) return;
        gsap.fromTo(
          stageRef.current,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.28,
            ease: 'power2.out',
            clearProps: 'opacity',
          },
        );
      }, stageRef);
    });
    return () => {
      cancelled = true;
      if (ctx) ctx.revert();
    };
  }, [activeId, isInView]);

  // Smoothly scroll horizontal tab strip on mobile/tablet so active tab stays centered & visible
  useEffect(() => {
    const listEl = tabListRef.current;
    const btnEl = tabButtonRefs.current[activeId];
    if (
      !listEl ||
      !btnEl ||
      (listEl.scrollWidth || 0) <= (listEl.clientWidth || 0) + 4 ||
      typeof listEl.getBoundingClientRect !== 'function' ||
      typeof btnEl.getBoundingClientRect !== 'function' ||
      typeof listEl.scrollTo !== 'function'
    ) {
      return;
    }

    const listRect = listEl.getBoundingClientRect();
    const btnRect = btnEl.getBoundingClientRect();
    const btnCenterFromListLeft = btnRect.left - listRect.left + btnRect.width / 2;
    const scrollDelta = btnCenterFromListLeft - listRect.width / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    listEl.scrollTo({
      left: listEl.scrollLeft + scrollDelta,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [activeId]);

  if (!activeTab) return null;

  const activeStyle = TOPIC_STYLES.teal;

  return (
    <section ref={sectionRef} id="kk-features-showcase" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
      <div className="flex items-center gap-2.5">
        <Layers className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <h2 className="text-lg sm:text-xl lg:text-[1.45rem] font-extrabold text-slate-900 dark:text-slate-50">
            {title || 'ساده برای مشتری، دقیق برای صاحب کار'}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Unified Single Box containing both the 7-tab selector and the live animated stage */}
      <div className="kk-surface rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Non-interactive auto-cycling showcase guide list inside the unified box */}
        <div
          ref={tabListRef}
          className="lg:col-span-4 flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible kk-scrollbar-none border-b lg:border-b-0 lg:border-l border-slate-200 dark:border-slate-800 divide-x divide-x-reverse lg:divide-x-0 lg:divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 w-full select-none"
          aria-label="فهرست ویژگی‌های نمایش‌داده‌شده"
        >
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab.id;
            const TabIcon = SCENE_ICONS[tab.sceneId];

            return (
              <div
                key={tab.id}
                ref={(node) => {
                  tabButtonRefs.current[tab.id] = node;
                }}
                aria-current={isActive ? 'step' : undefined}
                className={`relative shrink-0 whitespace-nowrap lg:whitespace-normal lg:min-w-0 lg:w-full lg:flex-1 text-right px-4 py-3.5 transition-colors duration-200 flex items-center gap-2 overflow-hidden pointer-events-none ${
                  isActive
                    ? 'bg-teal-50/90 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <TabIcon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  strokeWidth={2}
                />

                <span
                  className={`text-[11px] font-black tabular-nums shrink-0 ${
                    isActive
                      ? 'text-teal-700/85 dark:text-teal-300/90'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {tab.orderLabel}
                </span>

                <span
                  className={`text-xs sm:text-sm font-bold whitespace-nowrap lg:whitespace-normal lg:flex-1 ${
                    isActive ? 'text-teal-900 dark:text-teal-100' : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {tab.title}
                </span>

                {isActive && (
                  <span
                    key={`${tab.id}-${cycleKey}`}
                    aria-hidden="true"
                    className={`kk-tab-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] ${activeStyle.progressBg}`}
                    style={{ animationDuration: '4200ms' }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Fixed-height Explanatory Animation Stage (non-interactive showcase, zero layout jump) */}
        <div className="lg:col-span-8 bg-slate-50/85 dark:bg-slate-950/55 px-3.5 sm:px-8 py-2.5 sm:py-4 flex flex-col justify-between gap-1.5 sm:gap-3 h-[438px] sm:h-[448px] lg:h-[456px] overflow-hidden select-none pointer-events-none">
          <div className="min-h-[28px] sm:min-h-[22px] shrink-0 flex items-center justify-center">
            {activeTab.description && (
              <p className="text-[10.5px] sm:text-xs font-medium text-slate-600 dark:text-slate-300 text-center leading-[1.45] sm:leading-relaxed">
                {activeTab.description}
              </p>
            )}
          </div>
          <div
            ref={stageRef}
            className="w-full flex-1 min-h-0 overflow-hidden flex items-center justify-center"
          >
            {renderStageById(activeTab.sceneId, activeTab.imageUrl)}
          </div>
          <div className="min-h-[38px] sm:min-h-[36px] shrink-0 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-center content-center gap-x-3 sm:gap-x-5 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug">
            {(activeTab.highlights ?? []).slice(0, 3).map((item) => (
              <span key={item} className="inline-flex items-center gap-1 whitespace-nowrap">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
