import { memo } from 'react';
import { ClipboardList } from 'lucide-react';
import { ServiceIntakeField } from '@/src/types/contracts';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface BookingIntakeFormCardProps {
  fields: ServiceIntakeField[];
  answers: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  missingIds?: string[];
}

export const BookingIntakeFormCard = memo(function BookingIntakeFormCard({
  fields,
  answers,
  onChange,
  missingIds = [],
}: BookingIntakeFormCardProps) {
  if (!fields || fields.length === 0) return null;

  const missingSet = new Set(missingIds);

  const updateAnswer = (fieldId: string, val: string) => {
    onChange({
      ...answers,
      [fieldId]: val,
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/40 p-3.5">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
        <ClipboardList className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
        <span>پرسشنامه پیش از مراجعه (تکمیل خودکار پرونده خدمت)</span>
      </div>

      <div className="space-y-3">
        {fields.map((field) => {
          const val = answers[field.id] ?? '';
          const hasError = missingSet.has(field.id);
          return (
            <div key={field.id} className="space-y-1">
              <label className="block text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 break-words">
                {field.label}
                {field.required ? (
                  <span className="text-rose-600 dark:text-rose-400 mr-1">*</span>
                ) : (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mr-1">(اختیاری)</span>
                )}
              </label>

              {field.type === 'select' && Array.isArray(field.options) && field.options.length > 0 ? (
                <SmartSelect
                  compact
                  title={field.label}
                  ariaLabel={field.label}
                  value={val}
                  onChange={(nextVal) => updateAnswer(field.id, nextVal)}
                  options={[
                    { value: '', label: 'انتخاب کنید...' },
                    ...field.options.map((opt) => ({ value: opt, label: opt })),
                  ]}
                />
              ) : field.type === 'textarea' ? (
                <textarea
                  rows={2}
                  maxLength={320}
                  value={val}
                  onChange={(e) => updateAnswer(field.id, e.target.value)}
                  className={`w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none ${
                    hasError
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700 focus:border-teal-700 dark:focus:border-blue-400'
                  }`}
                />
              ) : (
                <input
                  type="text"
                  maxLength={180}
                  value={val}
                  onChange={(e) => updateAnswer(field.id, e.target.value)}
                  className={`w-full min-h-[38px] rounded-lg border bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none ${
                    hasError
                      ? 'border-rose-500 dark:border-rose-400'
                      : 'border-slate-300 dark:border-slate-700 focus:border-teal-700 dark:focus:border-blue-400'
                  }`}
                />
              )}

              {hasError && (
                <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                  تکمیل این مورد پیش از ثبت نوبت الزامی است.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});
