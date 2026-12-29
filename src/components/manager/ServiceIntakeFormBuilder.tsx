import { memo, useState } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { ServiceIntakeField } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface ServiceIntakeFormBuilderProps {
  fields: ServiceIntakeField[];
  onChange: (next: ServiceIntakeField[]) => void;
}

const MAX_INTAKE_FIELDS = 5;

export const ServiceIntakeFormBuilder = memo(function ServiceIntakeFormBuilder({
  fields,
  onChange,
}: ServiceIntakeFormBuilderProps) {
  const [draftLabel, setDraftLabel] = useState('');
  const [draftType, setDraftType] = useState<ServiceIntakeField['type']>('text');
  const [draftRequired, setDraftRequired] = useState(false);
  const [draftOptionsText, setDraftOptionsText] = useState('');
  const [draftPassportKey, setDraftPassportKey] = useState('');

  const handleAddField = () => {
    const cleanLabel = draftLabel.trim().slice(0, 100);
    if (!cleanLabel || fields.length >= MAX_INTAKE_FIELDS) return;

    const cleanOptions =
      draftType === 'select'
        ? draftOptionsText
            .split(/[,،\n]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12)
        : undefined;
    if (draftType === 'select' && (!cleanOptions || cleanOptions.length < 2)) return;

    const cleanPassportKey = draftPassportKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 48);

    const nextField: ServiceIntakeField = {
      id: `if-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: cleanLabel,
      type: draftType,
      required: draftRequired,
      ...(cleanOptions ? { options: cleanOptions } : {}),
      ...(cleanPassportKey ? { passportKey: cleanPassportKey } : {}),
    };

    onChange([...fields, nextField]);
    setDraftLabel('');
    setDraftType('text');
    setDraftRequired(false);
    setDraftOptionsText('');
    setDraftPassportKey('');
  };

  const handleRemove = (id: string) => {
    onChange(fields.filter((f) => f.id !== id));
  };

  const canAddMore = fields.length < MAX_INTAKE_FIELDS;
  const parsedSelectCount = draftOptionsText
    .split(/[,،\n]/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  const isDraftValid =
    Boolean(draftLabel.trim()) && (draftType !== 'select' || parsedSelectCount >= 2);

  return (
    <div className="pt-3 border-t border-dashed border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
          <ClipboardList className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>فرم پرسشنامه پیش از نوبت (متصل به پاسپورت خدمت)</span>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {toPersianDigits(fields.length)} از {toPersianDigits(MAX_INTAKE_FIELDS)} سوال
        </span>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
        سوالاتی مثل حساسیت پوستی، فرمول رنگ قبلی، مدل خودرو یا وضعیت فعلی را تعریف کنید تا مشتری هنگام رزرو پاسخ دهد و مستقیماً در پاسپورت خدمت ذخیره شود.
      </p>

      {fields.length > 0 && (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
          {fields.map((field) => (
            <div key={field.id} className="p-3 flex items-start justify-between gap-3 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100 break-words">
                  {field.label}
                  {field.required && (
                    <span className="text-rose-600 dark:text-rose-400 mr-1">*</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  نوع: {field.type === 'textarea' ? 'متن چندخطی' : field.type === 'select' ? 'انتخاب از گزینه' : 'متن کوتاه'}
                  {field.required ? ' · اجباری' : ' · اختیاری'}
                  {field.passportKey ? ` · کلید پاسپورت: ${field.passportKey}` : ''}
                </div>
                {field.options && field.options.length > 0 && (
                  <div className="text-[11px] text-teal-700 dark:text-blue-400 break-words">
                    گزینه‌ها: {field.options.join('، ')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(field.id)}
                aria-label={`حذف سوال ${field.label}`}
                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {canAddMore && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                عنوان سوال برای مشتری
              </label>
              <input
                type="text"
                maxLength={100}
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                نوع پاسخ
              </label>
              <SmartSelect
                compact
                title="نوع فیلد پرسشنامه"
                value={draftType}
                onChange={(val) => setDraftType(val as ServiceIntakeField['type'])}
                options={[
                  { value: 'text', label: 'متن کوتاه تک‌خطی' },
                  { value: 'textarea', label: 'متن چندخطی توضیحی' },
                  { value: 'select', label: 'انتخاب از چند گزینه' },
                ]}
              />
            </div>
          </div>

          {draftType === 'select' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                گزینه‌ها (با کاما یا خط جدید جدا کنید؛ حداقل ۲ گزینه)
              </label>
              <input
                type="text"
                maxLength={240}
                value={draftOptionsText}
                onChange={(e) => setDraftOptionsText(e.target.value)}
                className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                کلید همگام‌سازی پاسپورت خدمت (اختیاری، انگلیسی)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={48}
                value={draftPassportKey}
                onChange={(e) => setDraftPassportKey(e.target.value)}
                className="w-full min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer pt-4 sm:pt-5">
              <input
                type="checkbox"
                checked={draftRequired}
                onChange={(e) => setDraftRequired(e.target.checked)}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded cursor-pointer"
              />
              <span>پاسخ به این سوال اجباری باشد</span>
            </label>
          </div>

          <button
            type="button"
            disabled={!isDraftValid}
            onClick={handleAddField}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700 dark:border-blue-400 text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/30 disabled:opacity-45 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن سوال به پرسشنامه</span>
          </button>
        </div>
      )}
    </div>
  );
});
