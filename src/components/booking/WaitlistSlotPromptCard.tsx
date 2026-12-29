import React, { memo } from 'react';
import { BellRing, Clock3 } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

interface WaitlistSlotPromptCardProps {
  slotTime: string;
  onJoinWaitlist: (slotTime: string) => void;
  compact?: boolean;
}

export const WaitlistSlotPromptCard: React.FC<WaitlistSlotPromptCardProps> = memo(
  ({ slotTime, onJoinWaitlist, compact = false }) => {
    const persianTime = toPersianDigits(slotTime);
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-2xl border border-amber-400/70 bg-amber-50/95 dark:border-amber-500/50 dark:bg-amber-950/35 ring-2 ring-amber-400/25 dark:ring-amber-500/20 shadow-sm ${
          compact ? 'p-3 space-y-2.5' : 'p-3.5 sm:p-4 space-y-3'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
            <BellRing className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-100 break-words leading-6">
              ساعت {persianTime} تکمیل شده است
            </p>
            <p className="text-[11px] sm:text-xs font-medium text-amber-900/90 dark:text-amber-200/90 break-words leading-5">
              می‌توانید در لیست انتظار این ساعت ثبت‌نام کنید؛ به‌محض لغو یا خالی‌شدن نوبت، خودکار به شما اطلاع می‌دهیم.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onJoinWaitlist(slotTime)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2.5 text-xs sm:text-sm font-black text-white shadow-sm transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70 cursor-pointer dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="break-words">عضویت در لیست انتظار ساعت {persianTime}</span>
        </button>
      </div>
    );
  }
);

WaitlistSlotPromptCard.displayName = 'WaitlistSlotPromptCard';
export default WaitlistSlotPromptCard;
