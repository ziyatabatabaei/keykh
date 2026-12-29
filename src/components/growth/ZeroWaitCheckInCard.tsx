import { memo, useMemo, useState } from 'react';
import { Clock, Play, ShieldCheck, UserCheck } from 'lucide-react';
import type { Appointment } from '@/src/types/contracts';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import { DEFAULT_ZERO_WAIT_MINUTES } from '@/src/lib/phase6Helpers';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';

interface ZeroWaitCheckInCardProps {
  appt: Appointment;
  phase6Actions: Phase6ActionsApi;
}

export const ZeroWaitCheckInCard = memo(function ZeroWaitCheckInCard({
  appt,
  phase6Actions,
}: ZeroWaitCheckInCardProps) {
  const [thresholdMinutes, setThresholdMinutes] = useState(
    String(appt.zeroWaitThresholdMinutes ?? DEFAULT_ZERO_WAIT_MINUTES),
  );

  const liveWaitMinutes = useMemo(() => {
    if (!appt.checkedInAt) return 0;
    const endMs = appt.serviceStartedAt ? Date.parse(appt.serviceStartedAt) : Date.now();
    const startMs = Date.parse(appt.checkedInAt);
    if (!Number.isFinite(endMs) || !Number.isFinite(startMs) || endMs <= startMs) return 0;
    return Math.round((endMs - startMs) / 60000);
  }, [appt.checkedInAt, appt.serviceStartedAt]);

  const parsedThreshold = Math.max(
    1,
    Math.min(120, Number.parseInt(thresholdMinutes, 10) || DEFAULT_ZERO_WAIT_MINUTES),
  );

  const checkInTimeLabel = appt.checkedInAt ? appt.checkedInAt.slice(11, 16) : '';
  const startTimeLabel = appt.serviceStartedAt ? appt.serviceStartedAt.slice(11, 16) : '';

  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-50">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>ضمانت بدون معطلی (چک‌این QR)</span>
          <FieldInfoPopover
            title="ضمانت بدون معطلی"
            description="زمان ورود مشتری و زمان شروع سرویس ثبت می‌شود. اگر انتظار از سقف دقیقه بیشتر شود، جبران خودکار به کیف پول مشتری واریز می‌گردد."
          />
        </div>
        {typeof appt.compensationAmount === 'number' && appt.compensationAmount > 0 && (
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            جبران ثبت شد: {formatPersianPrice(appt.compensationAmount)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">وضعیت ورود</span>
          <span className="font-bold text-slate-900 dark:text-slate-100 font-mono-num">
            {appt.checkedInAt ? `ساعت ${toPersianDigits(checkInTimeLabel)}` : 'ثبت نشده'}
          </span>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-slate-500 dark:text-slate-400">انتظار ثبت‌شده</span>
          <span
            className={`font-bold font-mono-num inline-flex items-center gap-1 ${
              liveWaitMinutes > parsedThreshold
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            <Clock className="w-3 h-3 shrink-0" />
            {appt.checkedInAt
              ? `${toPersianDigits(appt.waitDelayMinutes ?? liveWaitMinutes)} دقیقه`
              : '—'}
          </span>
        </div>
      </div>

      {!appt.checkedInAt ? (
        <button
          type="button"
          onClick={() => phase6Actions.handleCheckInAppointment(appt.id)}
          className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer kk-press"
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span>ثبت ورود مشتری (QR)</span>
        </button>
      ) : !appt.serviceStartedAt ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-32 shrink-0">
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
              سقف انتظار (دقیقه)
            </label>
            <NumericInput
              value={thresholdMinutes}
              onValueChange={setThresholdMinutes}
              min={1}
              max={120}
              ariaLabel="سقف انتظار مجاز به دقیقه"
              inputClassName="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              phase6Actions.handleStartAppointmentService(appt.id, parsedThreshold)
            }
            className="flex-1 min-w-[150px] min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer kk-press"
          >
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span>شروع سرویس</span>
          </button>
        </div>
      ) : (
        <div className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300">
          سرویس از ساعت{' '}
          <span className="font-mono-num font-bold">{toPersianDigits(startTimeLabel)}</span> آغاز
          شد
          {(appt.waitDelayMinutes ?? 0) > (appt.zeroWaitThresholdMinutes ?? parsedThreshold)
            ? ' و سیاست جبران ضمانت بدون معطلی اعمال شد.'
            : ' (در بازه مجاز بدون معطلی).'}
        </div>
      )}
    </div>
  );
});
