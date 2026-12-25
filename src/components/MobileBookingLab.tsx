import type { CSSProperties, ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  MapPin,
} from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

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
  // Build dynamic ordered steps: Service -> Space/Specialist -> Date -> Time & Confirm
  const rawSteps: Array<Omit<StepMeta, 'num'>> = [];
  if (hasServicesStep) {
    rawSteps.push({
      key: 'service',
      shortLabel: 'خدمت',
      label: serviceStepLabel,
      icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
      done: serviceDone,
    });
  }
  if (hasSpaceMapStep) {
    rawSteps.push({
      key: 'space',
      shortLabel: 'متخصص/فضا',
      label: spaceStepLabel,
      icon: <MapPin className="w-3.5 h-3.5 shrink-0" />,
      done: spaceDone,
    });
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

  const goNext = () => {
    if (!isLast) onStepKeyChange(steps[currentIdx + 1].key);
  };
  const goPrev = () => {
    if (paymentActive && onBackFromPayment) {
      onBackFromPayment();
      return;
    }
    if (!isFirst) onStepKeyChange(steps[currentIdx - 1].key);
  };

  return (
    <div id="kk-mobile-booking-lab" className="scroll-mt-20">
      <div className="kk-surface rounded-2xl overflow-hidden flex flex-col">
        {/* Stable Progress Header */}
        <div className="shrink-0 px-3.5 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                style={softThemeBtnStyle}
              >
                {currentStep.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                  {confirmed
                    ? 'ثبت با موفقیت انجام شد'
                    : paymentActive
                      ? 'تکمیل پرداخت و ثبت نهایی'
                      : `مرحله ${toPersianDigits(currentIdx + 1)} از ${toPersianDigits(steps.length)}`}
                </div>
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                  {confirmed
                    ? 'تایید رزرو'
                    : paymentActive
                      ? 'پرداخت و نهایی‌سازی'
                      : currentStep.label}
                </h2>
              </div>
            </div>

            {selectionHint && !confirmed && !paymentActive ? (
              <span
                className="text-[10.5px] font-bold truncate max-w-[110px] rounded-full px-2 py-0.5 border"
                style={{
                  borderColor: `${accentHex}40`,
                  color: accentHex,
                  backgroundColor: `${accentHex}10`,
                }}
              >
                {selectionHint}
              </span>
            ) : (
              <span
                className="text-[11px] font-black tabular-nums shrink-0"
                style={{ color: accentHex }}
              >
                {toPersianDigits(progressPct)}٪
              </span>
            )}
          </div>

          {/* Segmented Clickable Step Track */}
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
          >
            {steps.map((step, idx) => {
              const isActive = idx === currentIdx;
              const isCompleted = idx < currentIdx || (step.done && !isActive);
              return (
                <button
                  key={step.key}
                  type="button"
                  disabled={confirmed}
                  onClick={() => {
                    if (paymentActive && onBackFromPayment) onBackFromPayment();
                    onStepKeyChange(step.key);
                  }}
                  className="flex flex-col gap-1 text-right cursor-pointer disabled:cursor-default min-w-0"
                >
                  <span className="block h-1.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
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
                    className={`inline-flex items-center gap-0.5 text-[10.5px] font-bold truncate ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : isCompleted
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {isCompleted && !isActive ? (
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : null}
                    <span className="truncate">{step.shortLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fixed-Height Scrollable Body (prevents layout jump between steps) */}
        <div className="h-[390px] overflow-y-auto overscroll-contain p-3.5 kk-scrollbar-none">
          <div
            key={`${confirmed ? 'confirmed' : paymentActive ? 'payment' : currentStep.key}`}
            className="kk-tab-panel-enter"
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
          </div>
        </div>

        {/* Stationary Footer Navigation */}
        {!confirmed && !paymentActive && (
          <div className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={goPrev}
              disabled={isFirst}
              className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>قبلی</span>
            </button>

            {!isLast ? (
              <button
                type="button"
                onClick={goNext}
                style={accentBtnStyle}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border px-4 py-2 text-xs font-extrabold shadow-xs cursor-pointer active:scale-[0.98] transition-transform"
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
