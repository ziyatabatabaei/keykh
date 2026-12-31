import { memo } from 'react';
import { Briefcase, UserCheck } from 'lucide-react';
import type { BookingFlowOrder } from '@/src/types/contracts';

export interface BookingFlowOrderToggleProps {
  value: BookingFlowOrder;
  onChange: (next: BookingFlowOrder) => void;
  serviceLabel?: string;
  resourceLabel?: string;
}

export const BookingFlowOrderToggle = memo(function BookingFlowOrderToggle({
  value,
  onChange,
  serviceLabel = 'خدمت',
  resourceLabel = 'متخصص',
}: BookingFlowOrderToggleProps) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800"
      data-swipe-ignore="true"
    >
      <span className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
        ترتیب انتخاب نوبت:
      </span>
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => onChange('service_first')}
          aria-pressed={value === 'service_first'}
          className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2.5 sm:px-3 py-1 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors break-words ${
            value === 'service_first'
              ? 'bg-white dark:bg-slate-950 text-teal-800 dark:text-blue-300 border border-teal-700/30 dark:border-blue-400/40'
              : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 shrink-0" />
          <span>با {serviceLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('resource_first')}
          aria-pressed={value === 'resource_first'}
          className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2.5 sm:px-3 py-1 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors break-words ${
            value === 'resource_first'
              ? 'bg-white dark:bg-slate-950 text-teal-800 dark:text-blue-300 border border-teal-700/30 dark:border-blue-400/40'
              : 'text-slate-600 dark:text-slate-300 border border-transparent hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span>با {resourceLabel}</span>
        </button>
      </div>
    </div>
  );
});
