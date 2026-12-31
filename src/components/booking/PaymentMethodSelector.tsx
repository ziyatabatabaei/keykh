import { memo } from 'react';
import { Banknote, CreditCard, Lock } from 'lucide-react';

export interface PaymentMethodSelectorProps {
  value: 'online' | 'in_person';
  onChange: (method: 'online' | 'in_person') => void;
  allowInPerson: boolean;
  lockedByDeposit: boolean;
  price: number;
  reason?: string;
}

export const PaymentMethodSelector = memo(function PaymentMethodSelector({
  value,
  onChange,
  allowInPerson,
  lockedByDeposit,
  price,
  reason,
}: PaymentMethodSelectorProps) {
  if (price <= 0) return null;

  if (lockedByDeposit) {
    return (
      <div className="rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/75 dark:bg-amber-950/30 px-3 py-2 text-[11.5px] leading-5 text-amber-900 dark:text-amber-200 flex items-start gap-2">
        <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span className="break-words">
          {reason || 'برای پرداخت بیعانه فقط پرداخت آنلاین فعال است؛ باقی‌مانده مبلغ در محل تسویه می‌شود.'}
        </span>
      </div>
    );
  }

  if (!allowInPerson) return null;

  return (
    <div className="space-y-1.5">
      <div className="text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
        روش پرداخت
      </div>
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
        <button
          type="button"
          onClick={() => onChange('online')}
          aria-pressed={value === 'online'}
          className={`min-h-[42px] sm:min-h-[38px] rounded-lg px-2 py-1.5 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors break-words ${
            value === 'online'
              ? 'bg-white dark:bg-slate-950 text-teal-800 dark:text-blue-300 border border-teal-700/30 dark:border-blue-400/40'
              : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
          <span>پرداخت آنلاین</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('in_person')}
          aria-pressed={value === 'in_person'}
          className={`min-h-[42px] sm:min-h-[38px] rounded-lg px-2 py-1.5 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors break-words ${
            value === 'in_person'
              ? 'bg-white dark:bg-slate-950 text-teal-800 dark:text-blue-300 border border-teal-700/30 dark:border-blue-400/40'
              : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Banknote className="w-3.5 h-3.5 shrink-0" />
          <span>پرداخت حضوری</span>
        </button>
      </div>
    </div>
  );
});
