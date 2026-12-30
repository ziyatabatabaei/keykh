import { memo, useMemo, useState } from 'react';
import { ArrowLeft, BellRing, CalendarDays, Clock, Store, XCircle } from 'lucide-react';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { getWaitlistRemainingMinutes } from '@/src/lib/phase4Helpers';
import type { KeyKhalieDatabase, User } from '@/src/types/contracts';

interface ManagerPersonalBookingsCardProps {
  db: Pick<KeyKhalieDatabase, 'appointments' | 'tenants' | 'waitlist'>;
  currentUser: User;
  onOpenTenant?: (slug: string) => void;
  onCancelAppointment?: (appointmentId: string) => void;
  onLeaveWaitlist?: (waitlistId: string) => void;
  onOpenCustomerPanel?: () => void;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: {
    label: 'در انتظار تایید',
    cls: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-300/70 dark:border-amber-800/70',
  },
  confirmed: {
    label: 'تاییدشده',
    cls: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300/70 dark:border-emerald-800/70',
  },
  completed: {
    label: 'تکمیل‌شده',
    cls: 'text-teal-800 dark:text-blue-300 bg-teal-50 dark:bg-blue-950/40 border-teal-300/70 dark:border-blue-800/70',
  },
  cancelled: {
    label: 'لغوشده',
    cls: 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-300/70 dark:border-rose-800/70',
  },
};

export const ManagerPersonalBookingsCard = memo(function ManagerPersonalBookingsCard({
  db,
  currentUser,
  onOpenTenant,
  onCancelAppointment,
  onLeaveWaitlist,
  onOpenCustomerPanel,
}: ManagerPersonalBookingsCardProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const tenantMap = useMemo(
    () => new Map(db.tenants.map((t) => [t.id, t])),
    [db.tenants],
  );

  const myAppointments = useMemo(() => {
    const mine = db.appointments.filter((a) => a.customerId === currentUser.id);
    const activeRank = (status: string) =>
      status === 'pending' || status === 'confirmed' ? 0 : 1;
    return mine.sort((a, b) => {
      const rankDiff = activeRank(a.status) - activeRank(b.status);
      if (rankDiff !== 0) return rankDiff;
      const dateCmp = `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`);
      return rankDiff === 0 && activeRank(a.status) === 0 ? -dateCmp : dateCmp;
    });
  }, [currentUser.id, db.appointments]);

  const myWaitlist = useMemo(
    () =>
      (db.waitlist ?? []).filter(
        (w) =>
          w.customerId === currentUser.id &&
          (w.status === 'waiting' || w.status === 'notified'),
      ),
    [currentUser.id, db.waitlist],
  );

  return (
    <section className="kk-surface rounded-2xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
            <span>نوبت‌های شخصی من ({toPersianDigits(myAppointments.length)})</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تمام نوبت‌هایی که با حساب شخصی خودتان از سایر کسب‌وکارها گرفته‌اید اینجا نمایش داده می‌شوند.
          </p>
        </div>
        {onOpenCustomerPanel && (
          <button
            type="button"
            onClick={onOpenCustomerPanel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer shrink-0"
          >
            <span>پنل کامل مشتری (کیف پول و علاقه‌مندی‌ها)</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </button>
        )}
      </div>

      {myAppointments.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <CalendarDays className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
          <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
            هنوز نوبت شخصی ثبت نکرده‌اید
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            هر زمان از کسب‌وکار دیگری نوبت بگیرید، پیگیری و مدیریت آن در همین بخش ظاهر می‌شود.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {myAppointments.map((appt) => {
            const biz = tenantMap.get(appt.tenantId);
            const meta = STATUS_META[appt.status] ?? STATUS_META.confirmed;
            const canCancel =
              Boolean(onCancelAppointment) &&
              (appt.status === 'pending' || appt.status === 'confirmed');
            return (
              <div
                key={appt.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-slate-50 break-words">
                      <Store className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                      <span>{biz?.name ?? 'کسب‌وکار'}</span>
                    </span>
                    <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 break-words">
                    {appt.serviceName}
                    {appt.resourceName ? ` · ${appt.resourceName}` : ''}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {formatJalaliDate(appt.date)} · ساعت {toPersianDigits(appt.startTime)}
                      </span>
                    </span>
                    <span className="font-mono-num">کد پیگیری: {appt.trackingCode}</span>
                    {appt.price > 0 && (
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {formatPersianPrice(appt.price)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {biz && onOpenTenant && (
                    <button
                      type="button"
                      onClick={() => onOpenTenant(biz.slug)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer"
                    >
                      مشاهده مجموعه
                    </button>
                  )}
                  {canCancel && confirmCancelId !== appt.id && (
                    <button
                      type="button"
                      onClick={() => setConfirmCancelId(appt.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300/80 dark:border-rose-800 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/35 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>لغو نوبت</span>
                    </button>
                  )}
                  {canCancel && confirmCancelId === appt.id && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onCancelAppointment?.(appt.id);
                          setConfirmCancelId(null);
                        }}
                        className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        تایید لغو
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(null)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {myWaitlist.length > 0 && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-amber-50/45 dark:bg-amber-950/20 p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 dark:text-amber-200">
            <BellRing className="w-4 h-4 shrink-0" />
            <span>لیست انتظار فعال من ({toPersianDigits(myWaitlist.length)})</span>
          </div>
          <div className="divide-y divide-amber-200/70 dark:divide-amber-900/50">
            {myWaitlist.map((entry) => {
              const biz = tenantMap.get(entry.tenantId);
              const remainingMin =
                entry.status === 'notified'
                  ? getWaitlistRemainingMinutes(entry.offerExpiresAt)
                  : null;
              return (
                <div
                  key={entry.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 text-amber-900 dark:text-amber-200 break-words">
                    <div>
                      <strong>{biz?.name ?? 'کسب‌وکار'}</strong> — {entry.serviceName} ·{' '}
                      {formatJalaliDate(entry.date)} ساعت {toPersianDigits(entry.desiredTime)}
                    </div>
                    {entry.status === 'notified' && (
                      <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        نوبت خالی شد!
                        {remainingMin !== null && remainingMin > 0
                          ? ` مهلت رزرو سریع: ${toPersianDigits(remainingMin)} دقیقه دیگر`
                          : ''}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {biz && onOpenTenant && (
                      <button
                        type="button"
                        onClick={() => onOpenTenant(biz.slug)}
                        className="rounded-lg border border-amber-400/70 dark:border-amber-700 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/30 cursor-pointer"
                      >
                        {entry.status === 'notified' ? 'رزرو سریع' : 'صفحه مجموعه'}
                      </button>
                    )}
                    {onLeaveWaitlist && (
                      <button
                        type="button"
                        onClick={() => onLeaveWaitlist(entry.id)}
                        className="rounded-lg border border-rose-300/80 dark:border-rose-800 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/35 cursor-pointer"
                      >
                        {entry.status === 'notified' ? 'واگذاری به نفر بعدی' : 'انصراف از لیست'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
});
