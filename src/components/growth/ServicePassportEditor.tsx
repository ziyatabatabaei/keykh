import { memo, useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Check, GitBranch } from 'lucide-react';
import { getPassportTemplatesForVertical } from '@/src/lib/phase5Helpers';
import type { ServicePassportEntry } from '@/src/types/contracts';

interface ServicePassportEditorProps {
  tenantId: string;
  isMultiBranch: boolean;
  vertical: string;
  customerPhone: string;
  customerId?: string;
  existingPassport: ServicePassportEntry | null;
  onSavePassport?: (payload: {
    customerPhone: string;
    customerId?: string;
    vertical: string;
    fields: Record<string, string>;
    notes: string;
  }) => void;
}

export const ServicePassportEditor = memo(function ServicePassportEditor({
  isMultiBranch,
  vertical,
  customerPhone,
  customerId,
  existingPassport,
  onSavePassport,
}: ServicePassportEditorProps) {
  const templates = useMemo(() => getPassportTemplatesForVertical(vertical), [vertical]);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFields(existingPassport?.fields ?? {});
    setNotes(existingPassport?.notes ?? '');
    setSaved(false);
  }, [existingPassport, customerPhone]);

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
          <BookOpenCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>پاسپورت خدمت (سابقه تخصصی)</span>
        </div>
        {isMultiBranch && (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-teal-700 dark:text-blue-300">
            <GitBranch className="w-3 h-3 shrink-0" />
            <span>مشترک بین شعب تاییدشده</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {templates.map((tpl) => (
          <div key={tpl.key} className="space-y-1">
            <label
              htmlFor={`passport-${tpl.key}`}
              className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              {tpl.label}
            </label>
            <input
              id={`passport-${tpl.key}`}
              type="text"
              maxLength={180}
              value={fields[tpl.key] ?? ''}
              onChange={(e) => {
                setFields((prev) => ({ ...prev, [tpl.key]: e.target.value }));
                setSaved(false);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        ))}

        <div className="space-y-1">
          <label
            htmlFor="passport-summary-note"
            className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200"
          >
            یادداشت فنی مشترک پاسپورت
          </label>
          <textarea
            id="passport-summary-note"
            rows={2}
            maxLength={400}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setSaved(false);
            }}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {onSavePassport && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSavePassport({
                customerPhone,
                customerId,
                vertical,
                fields,
                notes: notes.trim(),
              });
              setSaved(true);
            }}
            className="min-h-[38px] rounded-xl border border-teal-700/40 dark:border-blue-400/40 bg-teal-50/70 dark:bg-blue-950/30 hover:bg-teal-700 hover:text-white dark:hover:bg-blue-500 dark:hover:text-slate-950 text-teal-800 dark:text-blue-300 px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer"
          >
            ذخیره پاسپورت خدمت
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              ثبت شد
            </span>
          )}
        </div>
      )}
    </div>
  );
});
