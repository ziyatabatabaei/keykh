import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  MapPin,
} from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_MODAL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

const bookingStepVariants = {
  enter: (dir: 'fwd' | 'bwd') => ({
    opacity: 0,
    x: dir === 'fwd' ? -32 : 32,
    rotateY: dir === 'fwd' ? 7 : -7,
    scale: 0.965,
  }),
  center: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    transition: KK_SPRING_MODAL,
  },
  exit: (dir: 'fwd' | 'bwd') => ({
    opacity: 0,
    x: dir === 'fwd' ? 24 : -24,
    rotateY: dir === 'fwd' ? -5 : 5,
    scale: 0.975,
    transition: { duration: 0.14, ease: KK_EASE_OUT },
  }),
};

export type BookingStepKey = 'service' | 'space' | 'date' | 'time';

interface StepMeta {
  key: BookingStepKey;
  num: number;
  shortLabel: string;
  label: string;
  icon: ReactNode;
  done: boolean;
}

interface MobileBookingLabProps {
  activeStepKey: BookingStepKey;
  onStepKeyChange: (key: BookingStepKey) => void;
  accentHex: string;
  accentBtnStyle: CSSProperties;
  softThemeBtnStyle: CSSProperties;
  hasServicesStep: boolean;
  hasSpaceMapStep: boolean;
  spaceFirst?: boolean;
  serviceStepLabel: string;
  spaceStepLabel: string;
  serviceDone: boolean;
  spaceDone: boolean;
  dateDone: boolean;
  timeDone: boolean;
  selectionHint?: string;
  paymentActive: boolean;
  confirmed: boolean;
  onBackFromPayment?: () => void;
  renderServices: () => ReactNode;
  renderSpaceMap: () => ReactNode;
  renderDateStep: () => ReactNode;
  renderTimeStep: () => ReactNode;
  renderFinalFooterAction: () => ReactNode;
  renderPaymentOrConfirmed: () => ReactNode;
}

export function MobileBookingLab({
  activeStepKey,
  onStepKeyChange,
  accentHex,
  accentBtnStyle,
  softThemeBtnStyle,
  hasServicesStep,
  hasSpaceMapStep,
  spaceFirst = false,
  serviceStepLabel,
  spaceStepLabel,
  serviceDone,
  spaceDone,
  dateDone,
  timeDone,
  selectionHint,
  paymentActive,
  confirmed,
  onBackFromPayment,
  renderServices,
  renderSpaceMap,
  renderDateStep,
  renderTimeStep,
  renderFinalFooterAction,
  renderPaymentOrConfirmed,
}: MobileBookingLabProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [stepDir, setStepDir] = useState<'fwd' | 'bwd'>('fwd');
  const prevStepPosRef = useRef<number>(0);
  const prevConfirmedRef = useRef<boolean>(confirmed);

  const updateScrollIndicators = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setCanScrollUp(scrollTop > 6);
    setCanScrollDown(scrollHeight - clientHeight - scrollTop > 8);
  }, []);

  // Build dynamic ordered steps: supports both Service -> Specialist and Specialist -> Service
  const rawSteps: Array<Omit<StepMeta, 'num'>> = [];
  const pushServiceStep = () => {
    if (hasServicesStep) {
      rawSteps.push({
        key: 'service',
        shortLabel: 'خدمت',
        label: serviceStepLabel,
        icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
        done: serviceDone,
      });
    }
  };
  const pushSpaceStep = () => {
    if (hasSpaceMapStep) {
      rawSteps.push({
        key: 'space',
        shortLabel: 'متخصص/فضا',
        label: spaceStepLabel,
        icon: <MapPin className="w-3.5 h-3.5 shrink-0" />,
        done: spaceDone,
      });
    }
  };
  if (spaceFirst) {
    pushSpaceStep();
    pushServiceStep();
  } else {
    pushServiceStep();
    pushSpaceStep();
  }
  rawSteps.push({
    key: 'date',
    shortLabel: 'روز',
    label: 'انتخاب روز',
    icon: <CalendarDays className="w-3.5 h-3.5 shrink-0" />,
    done: dateDone,
  });
  rawSteps.push({
    key: 'time',
    shortLabel: 'ساعت',
    label: 'انتخاب ساعت و ثبت',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    done: timeDone,
  });

  const steps: StepMeta[] = rawSteps.map((s, idx) => ({
    ...s,
    num: idx + 1,
  }));

  const foundIdx = steps.findIndex((s) => s.key === activeStepKey);
  const currentIdx = confirmed || paymentActive
    ? steps.length - 1
    : foundIdx >= 0
      ? foundIdx
      : 0;
  const currentStep = steps[currentIdx] ?? steps[0];
  const isFirst = currentIdx === 0;
  const isLast = currentIdx === steps.length - 1;
  const progressPct = Math.round(((currentIdx + 1) / steps.length) * 100);
  const logicalStepPos = confirmed ? steps.length + 1 : paymentActive ? steps.length : currentIdx;

  useEffect(() => {
    if (logicalStepPos !== prevStepPosRef.current) {
      setStepDir(logicalStepPos >= prevStepPosRef.current ? 'fwd' : 'bwd');
      prevStepPosRef.current = logicalStepPos;
    }
  }, [logicalStepPos]);

  useEffect(() => {
    if (confirmed && !prevConfirmedRef.current) {
      playUiSound('success');
    }
    prevConfirmedRef.current = confirmed;
  }, [confirmed]);

  // Reset scroll to top on step change and observe content height changes
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
    const raf = requestAnimationFrame(updateScrollIndicators);
    const timer = window.setTimeout(updateScrollIndicators, 180);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && contentRef.current) {
      ro = new ResizeObserver(updateScrollIndicators);
      ro.observe(contentRef.current);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro?.disconnect();
    };
  }, [currentStep.key, confirmed, paymentActive, updateScrollIndicators]);

  const goNext = () => {
    if (!isLast) {
      const nextIdx = currentIdx + 1;
      playUiSound('progress', {
        progressRatio: (nextIdx + 1) / steps.length,
        pan: -0.22,
      });
      setStepDir('fwd');
      onStepKeyChange(steps[nextIdx].key);
    }
  };
  const goPrev = () => {
    if (paymentActive && onBackFromPayment) {
      playUiSound('switch', { pan: 0.25 });
      setStepDir('bwd');
      onBackFromPayment();
      return;
    }
    if (!isFirst) {
      const prevIdx = currentIdx - 1;
      playUiSound('progress', {
        progressRatio: (prevIdx + 1) / steps.length,
        pan: 0.22,
      });
      setStepDir('bwd');
      onStepKeyChange(steps[prevIdx].key);
    }
  };

  return (
    <div id="kk-mobile-booking-lab" className="scroll-mt-20">
      <div className="kk-surface rounded-2xl overflow-hidden flex flex-col">
        {/* Compact Progress Header */}
        <div className="shrink-0 px-3 pt-2 pb-1.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
                style={softThemeBtnStyle}
              >
                {currentStep.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold text-slate-500 dark:text-slate-400 leading-tight">
                  {confirmed
                    ? 'ثبت با موفقیت انجام شد'
                    : paymentActive
                      ? 'تکمیل پرداخت و ثبت نهایی'
                      : `مرحله ${toPersianDigits(currentIdx + 1)} از ${toPersianDigits(steps.length)}`}
                </div>
                <h2 className="text-[12.5px] font-black text-slate-900 dark:text-slate-50 truncate leading-tight">
                  {confirmed
                    ? 'تایید رزرو'
                    : paymentActive
                      ? 'پرداخت و نهایی‌سازی'
                      : currentStep.label}
                </h2>
              </div>
            </div>

            <span
              className="text-[11px] font-black tabular-nums shrink-0"
              style={{ color: accentHex }}
            >
              {toPersianDigits(progressPct)}٪
            </span>
          </div>

          {selectionHint && !confirmed && !paymentActive && (
            <div
              className="text-[11px] font-bold leading-snug rounded-lg px-2.5 py-1 flex items-center gap-1.5"
              style={{
                color: accentHex,
                backgroundColor: `${accentHex}10`,
              }}
            >
              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="break-words">{selectionHint}</span>
            </div>
          )}

          {/* Segmented Clickable Step Track */}
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
          >
            {steps.map((step, idx) => {
              const isActive = idx === currentIdx;
              const isCompleted = idx < currentIdx;
              return (
                <button
                  key={step.key}
                  type="button"
                  disabled={confirmed}
                  onClick={() => {
                    playUiSound('progress', {
                      progressRatio: (idx + 1) / steps.length,
                      pan: idx >= currentIdx ? -0.2 : 0.2,
                    });
                    setStepDir(idx >= currentIdx ? 'fwd' : 'bwd');
                    if (paymentActive && onBackFromPayment) onBackFromPayment();
                    onStepKeyChange(step.key);
                  }}
                  className="flex flex-col gap-1 text-right cursor-pointer disabled:cursor-default min-w-0"
                >
                  <span className="block h-1 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                    <span
                      className="block h-full rounded-full transition-all duration-300"
                      style={{
                        width: isActive || isCompleted ? '100%' : '0%',
                        backgroundColor: accentHex,
                        opacity: isCompleted && !isActive ? 0.55 : 1,
                      }}
                    />
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold truncate ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : isCompleted
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {isCompleted && !isActive ? (
                      <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : null}
                    <span className="truncate">{step.shortLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fixed-Height Scrollable Body with unmistakable fade + arrow cue when overflowing */}
        <div className="relative">
          {canScrollUp && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-5 z-10 bg-gradient-to-b from-white dark:from-[#0F172A] to-transparent"
            />
          )}

          <div
            ref={scrollRef}
            onScroll={updateScrollIndicators}
            className={`h-[296px] overflow-y-auto overscroll-auto touch-pan-y p-2.5 ${
              canScrollDown ? 'pb-9' : ''
            }`}
          >
            <div ref={contentRef} style={{ perspective: 920 }} className="min-h-full">
              <AnimatePresence mode="wait" custom={stepDir} initial={false}>
                <m.div
                  key={`${confirmed ? 'confirmed' : paymentActive ? 'payment' : currentStep.key}`}
                  custom={stepDir}
                  variants={bookingStepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="min-h-full flex flex-col"
                >
                  {confirmed || paymentActive
                    ? renderPaymentOrConfirmed()
                    : currentStep.key === 'service'
                      ? renderServices()
                      : currentStep.key === 'space'
                        ? renderSpaceMap()
                        : currentStep.key === 'date'
                          ? renderDateStep()
                          : renderTimeStep()}
                </m.div>
              </AnimatePresence>
            </div>
          </div>

          {canScrollDown && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 inset-x-0 h-14 z-10 bg-gradient-to-t from-white via-white/85 dark:from-[#0F172A] dark:via-[#0F172A]/85 to-transparent"
              />
              <button
                type="button"
                onClick={() => {
                  scrollRef.current?.scrollBy({ top: 180, behavior: 'smooth' });
                }}
                aria-label="اسکرول به موارد بیشتر"
                className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[10.5px] font-extrabold shadow-sm backdrop-blur-xs cursor-pointer active:scale-95 transition-transform"
                style={{ color: accentHex }}
              >
                <span>موارد بیشتر</span>
                <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
              </button>
            </>
          )}
        </div>

        {/* Compact Stationary Footer Navigation */}
        {!confirmed && !paymentActive && (
          <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={goPrev}
              disabled={isFirst}
              className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>قبلی</span>
            </button>

            {!isLast ? (
              <button
                type="button"
                onClick={goNext}
                style={accentBtnStyle}
                className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-[11.5px] font-extrabold shadow-xs cursor-pointer active:scale-[0.98] transition-transform"
              >
                <span>مرحله بعد: {steps[currentIdx + 1]?.shortLabel}</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex-1 min-w-0">{renderFinalFooterAction()}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
