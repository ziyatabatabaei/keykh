import { memo, useState } from 'react';
import { ClockAlert, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { toPersianDigits } from '@/src/lib/booking';

interface LiveDelayCascadeButtonProps {
  tenantId: string;
  date: string;
  fromStartTime: string;
  onShiftDaySchedule: (
    tenantId: string,
    date: string,
    fromStartTime: string,
    delayMinutes: number,
  ) => void;
}

export const LiveDelayCascadeButton = memo(function LiveDelayCascadeButton({
  tenantId,
  date,
  fromStartTime,
  onShiftDaySchedule,
}: LiveDelayCascadeButtonProps) {
  const [open, setOpen] = useState(false);

  const applyDelay = (minutes: number) => {
    onShiftDaySchedule(tenantId, date, fromStartTime, minutes);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/70 dark:bg-amber-950/30 px-3 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 cursor-pointer whitespace-nowrap"
      >
        <ClockAlert className="w-4 h-4 shrink-0" />
        <span>اعلام تاخیر</span>
      </button>

      <MotionPortalModal
        isOpen={open}
        onClose={() => setOpen(false)}
        role="dialog"
        ariaLabelledBy="kk-delay-cascade-title"
        backdropClassName="fixed inset-0 z-[135] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4 text-right"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <h3 id="kk-delay-cascade-title" className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                اعلام تاخیر زنده و جابجایی خودکار
              </h3>
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                تمام نوبت‌های فعال از ساعت{' '}
                <span className="font-mono-num font-bold">{toPersianDigits(fromStartTime)}</span>{' '}
                به بعد جابجا می‌شوند و اعلان زمان جدید برای مشتریان ثبت خواهد شد.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 45].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => applyDelay(min)}
                className="min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer tabular-nums"
              >
                +{toPersianDigits(min)} دقیقه
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            انصراف
          </button>
        </div>
      </MotionPortalModal>
    </>
  );
});
