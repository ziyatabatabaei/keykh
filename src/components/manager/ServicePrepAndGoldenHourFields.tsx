import { lazy, memo, Suspense, useMemo } from 'react';
import { Clock, FileText, Sparkles } from 'lucide-react';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { toPersianDigits } from '@/src/lib/booking';
import type { ServiceIntakeField } from '@/src/types/contracts';

const ServiceIntakeFormBuilder = lazy(() =>
  import('@/src/components/manager/ServiceIntakeFormBuilder').then((m) => ({
    default: m.ServiceIntakeFormBuilder,
  })),
);

interface ServicePrepAndGoldenHourFieldsProps {
  preparationNote: string;
  onPreparationNoteChange: (val: string) => void;
  isGoldenHour: boolean;
  onIsGoldenHourChange: (val: boolean) => void;
  goldenHourDiscountPercent: string;
  onGoldenHourDiscountPercentChange: (val: string) => void;
  goldenHourStartTime: string;
  onGoldenHourStartTimeChange: (val: string) => void;
  goldenHourEndTime: string;
  onGoldenHourEndTimeChange: (val: string) => void;
  intakeFields?: ServiceIntakeField[];
  onIntakeFieldsChange?: (next: ServiceIntakeField[]) => void;
}

export const ServicePrepAndGoldenHourFields = memo(function ServicePrepAndGoldenHourFields({
  preparationNote,
  onPreparationNoteChange,
  isGoldenHour,
  onIsGoldenHourChange,
  goldenHourDiscountPercent,
  onGoldenHourDiscountPercentChange,
  goldenHourStartTime,
  onGoldenHourStartTimeChange,
  goldenHourEndTime,
  onGoldenHourEndTimeChange,
  intakeFields = [],
  onIntakeFieldsChange,
}: ServicePrepAndGoldenHourFieldsProps) {
  const timeOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [];
    for (let h = 6; h <= 23; h += 1) {
      for (const m of [0, 30]) {
        const hh = String(h).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const value = `${hh}:${mm}`;
        list.push({ value, label: toPersianDigits(value) });
      }
    }
    return list;
  }, []);

  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
      <div className="space-y-1">
        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
          <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>توضیح آمادگی پیش از مراجعه (اختیاری)</span>
        </label>
        <input
          type="text"
          value={preparationNote}
          onChange={(e) => onPreparationNoteChange(e.target.value)}
          maxLength={240}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
        />
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          مثلاً «لطفاً ۱۵ دقیقه زودتر حاضر شوید» یا «همراه داشتن کارت ملی»؛ در پنل رزرو و رسید نمایش داده می‌شود.
        </p>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>ساعت طلایی / تخفیف لحظه آخری</span>
          </span>
          <input
            type="checkbox"
            checked={isGoldenHour}
            onChange={(e) => onIsGoldenHourChange(e.target.checked)}
            className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded cursor-pointer"
          />
        </label>

        {isGoldenHour && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <NumericInput
              label="درصد تخفیف ساعت طلایی (٪)"
              min={1}
              max={90}
              value={goldenHourDiscountPercent}
              onValueChange={(next) => onGoldenHourDiscountPercentChange(next)}
              suffix="٪"
            />
            <div className="space-y-1">
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>از ساعت</span>
              </label>
              <SmartSelect
                compact
                title="شروع ساعت طلایی"
                value={goldenHourStartTime}
                onChange={onGoldenHourStartTimeChange}
                options={timeOptions}
              />
            </div>
            <div className="space-y-1">
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>تا ساعت</span>
              </label>
              <SmartSelect
                compact
                title="پایان ساعت طلایی"
                value={goldenHourEndTime}
                onChange={onGoldenHourEndTimeChange}
                options={timeOptions}
              />
            </div>
          </div>
        )}
      </div>

      {onIntakeFieldsChange && (
        <Suspense fallback={<div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />}>
          <ServiceIntakeFormBuilder
            fields={intakeFields}
            onChange={onIntakeFieldsChange}
          />
        </Suspense>
      )}
    </div>
  );
});
