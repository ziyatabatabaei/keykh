import { memo, useMemo } from 'react';
import { Clock, Sparkles, UserCheck } from 'lucide-react';
import { Appointment, BookingResource, ServiceItem, Tenant } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { findSmartSlotAlternatives } from '@/src/lib/smartAlternatives';

interface SmartSlotAlternativesBoxProps {
  tenant: Tenant;
  service: ServiceItem | null;
  selectedDate: string;
  targetStartTime?: string | null;
  appointments: Appointment[];
  resources: BookingResource[];
  selectedResourceId?: string;
  durationMinutes?: number;
  onPickAlternative: (payload: {
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
  }) => void;
}

export const SmartSlotAlternativesBox = memo(function SmartSlotAlternativesBox({
  tenant,
  service,
  selectedDate,
  targetStartTime,
  appointments,
  resources,
  selectedResourceId,
  durationMinutes,
  onPickAlternative,
}: SmartSlotAlternativesBoxProps) {
  const result = useMemo(
    () =>
      findSmartSlotAlternatives({
        tenant,
        service,
        selectedDate,
        targetStartTime,
        appointments,
        resources,
        selectedResourceId,
        durationMinutes,
      }),
    [
      tenant,
      service,
      selectedDate,
      targetStartTime,
      appointments,
      resources,
      selectedResourceId,
      durationMinutes,
    ],
  );

  if (result.timeAlternatives.length === 0 && result.specialistAlternatives.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-teal-200 dark:border-blue-800/70 bg-teal-50/60 dark:bg-blue-950/25 p-3 space-y-2.5 text-xs">
      <div className="flex items-center gap-1.5 font-bold text-teal-900 dark:text-blue-200">
        <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
        <span>پیشنهاد هوشمند جایگزین</span>
      </div>

      {result.specialistAlternatives.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <UserCheck className="w-3 h-3 shrink-0" />
            <span>متخصص / فضای آزاد در همین ساعت ({toPersianDigits(targetStartTime ?? '')}):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {result.specialistAlternatives.map((alt) => (
              <button
                key={`alt-res-${alt.resourceId}`}
                type="button"
                onClick={() =>
                  onPickAlternative({
                    date: selectedDate,
                    startTime: alt.startTime,
                    endTime: alt.endTime,
                    resourceId: alt.resourceId,
                  })
                }
                className="rounded-lg border border-teal-300 dark:border-blue-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-700 hover:text-white dark:hover:bg-blue-500 dark:hover:text-slate-950 transition-colors cursor-pointer"
              >
                {alt.resourceName}
              </button>
            ))}
          </div>
        </div>
      )}

      {result.timeAlternatives.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
            <Clock className="w-3 h-3 shrink-0" />
            <span>نزدیک‌ترین زمان‌های خالی بعدی:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {result.timeAlternatives.map((alt) => (
              <button
                key={`alt-time-${alt.date}-${alt.startTime}`}
                type="button"
                onClick={() =>
                  onPickAlternative({
                    date: alt.date,
                    startTime: alt.startTime,
                    endTime: alt.endTime,
                  })
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-blue-400 transition-colors cursor-pointer tabular-nums"
              >
                <span>{alt.dateLabel}</span>
                <span className="mx-1 opacity-60">·</span>
                <span className="font-mono-num">{toPersianDigits(alt.startTime)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
