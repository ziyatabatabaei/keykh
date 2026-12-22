import { useEffect, useState } from 'react';
import { Check, Image as ImageIcon, Lock, Scissors, Sparkles } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

/**
 * Mini Scene 01: Business profile assembling itself smoothly (no URLs/usernames)
 */
export function ProfileBuilderMiniScene() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStep(2);
      return;
    }
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % 3);
    }, 1900);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col justify-between overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-500 ${
              step >= 0
                ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 scale-100'
                : 'bg-slate-200 dark:bg-slate-800 scale-90'
            }`}
          >
            {step === 1 ? <Sparkles className="w-3.5 h-3.5" /> : <Scissors className="w-3.5 h-3.5" />}
          </span>
          <div className="space-y-1">
            <div className="h-2 w-20 rounded bg-slate-800 dark:bg-slate-200" />
            <div className="h-1.5 w-14 rounded bg-slate-300 dark:bg-slate-700" />
          </div>
        </div>
        <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-400">
          صفحه اختصاصی
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-11 rounded-lg border flex items-center justify-center transition-all duration-500 ${
              i <= step
                ? 'border-teal-500/50 bg-white dark:bg-slate-900 opacity-100 translate-y-0'
                : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/40 opacity-50 translate-y-1'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Mini Scene 02: Conflict-free live slot matrix showing booked vs open slots
 */
export function SmartSlotMiniScene() {
  const [activeSlot, setActiveSlot] = useState(1);
  const slots = [
    { label: '۱۰:۰۰', locked: true },
    { label: '۱۱:۰۰', locked: false },
    { label: '۱۲:۰۰', locked: false },
    { label: '۱۳:۳۰', locked: true },
    { label: '۱۵:۰۰', locked: false },
    { label: '۱۶:۳۰', locked: false },
  ];
  const openIndices = [1, 2, 4, 5];

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    let cursor = 0;
    const id = window.setInterval(() => {
      cursor = (cursor + 1) % openIndices.length;
      setActiveSlot(openIndices[cursor]);
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>بازه‌های آزاد امروز</span>
        <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold">
          <Check className="w-3 h-3" />
          بدون تداخل
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {slots.map((slot, idx) => {
          const picked = idx === activeSlot;
          return (
            <div
              key={slot.label}
              className={`h-8 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 tabular-nums transition-all duration-400 ${
                slot.locked
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 line-through'
                  : picked
                    ? 'border-teal-700 dark:border-teal-400 bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 scale-[1.03]'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              {slot.locked && <Lock className="w-2.5 h-2.5 shrink-0" />}
              <span>{slot.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Mini Scene 03: Live modular switches demonstrating flexible plan controls
 */
export function ModularSwitchMiniScene() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 3);
    }, 1700);
    return () => window.clearInterval(id);
  }, []);

  const rows = [
    { label: 'گالری نمونه‌کار', on: true },
    { label: 'یادآور پیامکی', on: tick >= 1 },
    { label: 'پرداخت آنلاین', on: tick >= 2 },
  ];

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>امکانات فعال پلن</span>
        <span className="font-bold text-slate-700 dark:text-slate-300 tabular-nums">
          {toPersianDigits(rows.filter((r) => r.on).length)} از {toPersianDigits(rows.length)}
        </span>
      </div>

      <div className="space-y-1.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-2.5 py-1.5"
          >
            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
              {row.label}
            </span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors duration-300 ${
                row.on ? 'bg-teal-700 dark:bg-teal-500 justify-start' : 'bg-slate-300 dark:bg-slate-700 justify-end'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white dark:bg-slate-950 transition-transform duration-300" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Mini Scene 04: Precise weekly/daily calendar coordination showing live synced blocks
 */
export function CalendarCoordinationMiniScene() {
  const [activeDay, setActiveDay] = useState(2);
  const days = ['ش', 'ی', 'د', 'س', 'چ', 'پ'];

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setActiveDay((d) => (d + 1) % days.length);
    }, 1600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>تقویم هفتگی هماهنگ</span>
        <span className="font-semibold text-teal-700 dark:text-teal-400">به‌روزرسانی آنی</span>
      </div>

      <div className="grid grid-cols-6 gap-1">
        {days.map((day, idx) => {
          const isSelected = idx === activeDay;
          return (
            <div
              key={day}
              className={`rounded-lg py-1.5 flex flex-col items-center gap-1 border text-[10px] font-bold transition-all duration-300 ${
                isSelected
                  ? 'bg-teal-700 dark:bg-teal-500 border-teal-700 dark:border-teal-400 text-white dark:text-slate-950 scale-[1.04]'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{day}</span>
              <span
                className={`h-1 w-4 rounded-full ${
                  isSelected ? 'bg-white/80 dark:bg-slate-950/70' : 'bg-teal-600/40 dark:bg-teal-400/40'
                }`}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400 tabular-nums">
        <span>{toPersianDigits(3 + (activeDay % 3))} نوبت تاییدشده</span>
        <span>{toPersianDigits(2)} بازه آزاد</span>
      </div>
    </div>
  );
}

/**
 * Mini Scene 05: Automated SMS confirmation and reminder timeline
 */
export function ReminderFlowMiniScene() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStage(2);
      return;
    }
    const id = window.setInterval(() => {
      setStage((s) => (s + 1) % 3);
    }, 1700);
    return () => window.clearInterval(id);
  }, []);

  const steps = ['تایید آنی رزرو', 'یادآور ۲۴ ساعت قبل', 'یادآور ۲ ساعت قبل'];

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>صف یادآور خودکار</span>
        <span className="font-semibold text-teal-700 dark:text-teal-400">پیامک</span>
      </div>

      <div className="space-y-1.5">
        {steps.map((label, idx) => {
          const active = idx <= stage;
          return (
            <div
              key={label}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1 text-[11px] transition-all duration-300 ${
                active
                  ? 'border-teal-600/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                  : 'border-slate-200/70 dark:border-slate-800/70 bg-transparent text-slate-400 dark:text-slate-600'
              }`}
            >
              <span className="font-medium">{label}</span>
              <Check
                className={`w-3.5 h-3.5 transition-opacity ${
                  active ? 'opacity-100 text-teal-700 dark:text-teal-400' : 'opacity-20'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Mini Scene 06: Minimalist local map search pin visual
 */
export function MapRadarMiniScene() {
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setFocus((f) => (f + 1) % 3);
    }, 1600);
    return () => window.clearInterval(id);
  }, []);

  const pins = [
    { x: '24%', y: '34%', label: '۱٫۲ ک‌م' },
    { x: '62%', y: '28%', label: '۸۰۰ م' },
    { x: '48%', y: '66%', label: '۲٫۱ ک‌م' },
  ];

  return (
    <div
      aria-hidden="true"
      className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 relative overflow-hidden p-3"
    >
      <div
        className="absolute inset-0 opacity-30 dark:opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(100,116,139,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.28) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="relative flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>یافتن نزدیک‌ترین شعبه</span>
        <span className="font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
          {pins[focus].label}
        </span>
      </div>

      {pins.map((p, idx) => {
        const isCurrent = idx === focus;
        return (
          <div
            key={p.label}
            style={{ left: p.x, top: p.y }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white dark:border-slate-900 transition-all duration-300 ${
              isCurrent
                ? 'w-4 h-4 bg-teal-700 dark:bg-teal-400 scale-125 shadow-md'
                : 'w-2.5 h-2.5 bg-slate-400 dark:bg-slate-600'
            }`}
          />
        );
      })}
    </div>
  );
}
