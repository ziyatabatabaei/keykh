import { memo, useState } from 'react';
import { ChevronDown, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FormattedPriceInput, NumericInput } from '@/src/components/ui/ValidatedInputs';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { PAYMENT_AVAILABILITY_OPTIONS } from '@/src/lib/bookingPricing';
import type {
  PaymentAvailabilityMode,
  ResourceServiceOverride,
  ServiceItem,
} from '@/src/types/contracts';

export interface ResourceServiceOverridesEditorProps {
  services: ServiceItem[];
  selectedServiceIds: string[];
  overrides: Record<string, ResourceServiceOverride>;
  onChange: (next: Record<string, ResourceServiceOverride>) => void;
}

export const ResourceServiceOverridesEditor = memo(function ResourceServiceOverridesEditor({
  services,
  selectedServiceIds,
  overrides,
  onChange,
}: ResourceServiceOverridesEditorProps) {
  const [expanded, setExpanded] = useState(false);

  const visibleServices =
    selectedServiceIds.length > 0
      ? services.filter((s) => selectedServiceIds.includes(s.id))
      : services;

  if (visibleServices.length === 0) return null;

  const activeOverrideCount = visibleServices.filter((s) => Boolean(overrides[s.id])).length;

  const updateField = (
    serviceId: string,
    patch: Partial<ResourceServiceOverride>,
  ) => {
    const current = overrides[serviceId] ?? {};
    const merged: ResourceServiceOverride = { ...current, ...patch };
    // Clean undefined keys
    const cleaned: ResourceServiceOverride = {};
    if (typeof merged.price === 'number' && Number.isFinite(merged.price)) {
      cleaned.price = Math.max(0, Math.round(merged.price));
    }
    if (typeof merged.durationMinutes === 'number' && merged.durationMinutes >= 15) {
      cleaned.durationMinutes = Math.min(720, Math.round(merged.durationMinutes));
    }
    if (typeof merged.depositPercent === 'number' && Number.isFinite(merged.depositPercent)) {
      cleaned.depositPercent = Math.max(0, Math.min(100, Math.round(merged.depositPercent)));
    }
    if (merged.allowInPersonPayment && merged.allowInPersonPayment !== 'inherit') {
      cleaned.allowInPersonPayment = merged.allowInPersonPayment;
    }

    const next = { ...overrides };
    if (Object.keys(cleaned).length === 0) {
      delete next[serviceId];
    } else {
      next[serviceId] = cleaned;
    }
    onChange(next);
  };

  const resetServiceOverride = (serviceId: string) => {
    const next = { ...overrides };
    delete next[serviceId];
    onChange(next);
  };

  return (
    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-right cursor-pointer py-1"
      >
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 break-words">
            قیمت و زمان اختصاصی این متخصص برای هر خدمت (اختیاری)
          </span>
          {activeOverrideCount > 0 && (
            <span className="text-[11px] font-semibold text-teal-700 dark:text-blue-300 tabular-nums shrink-0">
              ({toPersianDigits(activeOverrideCount)} مورد تنظیم‌شده)
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-slate-200/70 dark:border-slate-800">
          {visibleServices.map((svc) => {
            const ov = overrides[svc.id];
            return (
              <div key={svc.id} className="py-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {svc.name}{' '}
                    <span className="font-normal text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      (پیش‌فرض: {formatPersianPrice(svc.price)} · {toPersianDigits(svc.durationMinutes)} دقیقه)
                    </span>
                  </div>
                  {ov && (
                    <button
                      type="button"
                      onClick={() => resetServiceOverride(svc.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>بازگشت به پیش‌فرض</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-start">
                  <FormattedPriceInput
                    label="قیمت اختصاصی (تومان)"
                    min={0}
                    allowZeroFreeLabel={false}
                    value={typeof ov?.price === 'number' ? String(ov.price) : ''}
                    onValueChange={(digits) =>
                      updateField(svc.id, {
                        price: digits.trim() === '' ? undefined : parseInt(digits, 10) || 0,
                      })
                    }
                  />
                  <NumericInput
                    label="مدت اختصاصی (دقیقه)"
                    min={15}
                    max={720}
                    value={typeof ov?.durationMinutes === 'number' ? String(ov.durationMinutes) : ''}
                    onValueChange={(val) =>
                      updateField(svc.id, {
                        durationMinutes: val.trim() === '' ? undefined : parseInt(val, 10) || undefined,
                      })
                    }
                    suffix="دقیقه"
                    helperText="خالی = مدت پیش‌فرض خدمت"
                  />
                  <NumericInput
                    label="بیعانه اختصاصی (٪)"
                    min={0}
                    max={100}
                    value={typeof ov?.depositPercent === 'number' ? String(ov.depositPercent) : ''}
                    onValueChange={(val) =>
                      updateField(svc.id, {
                        depositPercent: val.trim() === '' ? undefined : parseInt(val, 10) || 0,
                      })
                    }
                    suffix="٪"
                    helperText="خالی = بیعانه پیش‌فرض"
                  />
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      پرداخت حضوری
                    </label>
                    <SmartSelect
                      value={ov?.allowInPersonPayment ?? 'inherit'}
                      title={`پرداخت حضوری برای ${svc.name}`}
                      onChange={(val) =>
                        updateField(svc.id, {
                          allowInPersonPayment: val as PaymentAvailabilityMode,
                        })
                      }
                      options={PAYMENT_AVAILABILITY_OPTIONS}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
