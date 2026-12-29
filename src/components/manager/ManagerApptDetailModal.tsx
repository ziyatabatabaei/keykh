import { lazy, memo, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarPlus, Check, Copy, MessageSquare, Phone, Send, X } from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  NotificationLog,
  Tenant,
} from '@/src/types/contracts';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import { playUiSound } from '@/src/lib/soundEffects';
import { getAppointmentStatusMeta, getPaymentStatusMeta } from '@/src/lib/statusLabels';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { LiveDelayCascadeButton } from '@/src/components/growth/LiveDelayCascadeButton';

const ZeroWaitCheckInCard = lazy(() =>
  import('@/src/components/growth/ZeroWaitCheckInCard').then((m) => ({
    default: m.ZeroWaitCheckInCard,
  })),
);

interface ManagerApptDetailModalProps {
  appt: Appointment;
  activeTenant: Tenant;
  notifications: NotificationLog[];
  terms: {
    noun: string;
    isCafeOrRestaurant: boolean;
    isGameNet: boolean;
  };
  canUseOfflineCalendar: boolean;
  canManageAppointments?: boolean;
  hasReschedule: boolean;
  onClose: () => void;
  onUpdateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  onStartReschedule: (appt: Appointment) => void;
  onOpenCustomerProfile: (phone: string) => void;
  onSendAppointmentMessage?: (appointmentId: string, message: string) => boolean;
  onShiftDaySchedule?: (tenantId: string, date: string, fromStartTime: string, delayMinutes: number) => void;
  phase6Actions?: Phase6ActionsApi;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const ManagerApptDetailModal = memo(function ManagerApptDetailModal({
  appt,
  activeTenant,
  notifications,
  terms,
  canUseOfflineCalendar,
  canManageAppointments = true,
  hasReschedule,
  onClose,
  onUpdateAppointmentStatus,
  onStartReschedule,
  onOpenCustomerProfile,
  onSendAppointmentMessage,
  onShiftDaySchedule,
  phase6Actions,
  setConfirmDialog,
}: ManagerApptDetailModalProps) {
  const [mgrMessageDraft, setMgrMessageDraft] = useState('');
  const [copiedApptCodeId, setCopiedApptCodeId] = useState<string | null>(null);

  if (typeof document === 'undefined') return null;

  const sMeta = getAppointmentStatusMeta(appt.status);
  const pMeta = getPaymentStatusMeta(appt.paymentStatus);
  const unitLabel = terms.isCafeOrRestaurant
    ? 'میز'
    : terms.isGameNet
      ? 'سیستم'
      : 'متخصص / فضا';
  const threadLogs = notifications
    .filter((n) => n.appointmentId === appt.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const quickTemplates = [
    'لطفاً ۱۰ دقیقه زودتر تشریف بیاورید.',
    'رزرو شما تایید شد، منتظر شما هستیم.',
    'برای هماهنگی لطفاً تماس بگیرید.',
  ];

  const handleCopyApptCode = (id: string, code: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedApptCodeId(id);
        window.setTimeout(() => setCopiedApptCodeId((prev) => (prev === id ? null : prev)), 1800);
      })
      .catch(() => undefined);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs kk-modal-backdrop"
      onClick={() => {
        playUiSound('close');
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`جزئیات ${terms.noun} ${appt.customerName}`}
    >
      <div
        className="relative w-full sm:max-w-lg max-h-[82dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl kk-modal-pop kk-popup-halo kk-popup-inner-stagger"
        onClick={(e) => e.stopPropagation()}
      >
        <span aria-hidden="true" className="kk-popup-aura-ring" />
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 pt-3 sm:pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold leading-snug text-slate-950 dark:text-slate-50 break-words">
                {appt.customerName}
              </h2>
              <span className={`text-[11px] font-extrabold ${sMeta.className}`}>
                {sMeta.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => handleCopyApptCode(appt.id, appt.trackingCode)}
                className="inline-flex items-center gap-1 font-mono-num font-bold text-slate-700 dark:text-slate-200 hover:text-teal-700 cursor-pointer"
              >
                <span>{appt.trackingCode}</span>
                {copiedApptCodeId === appt.id ? (
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
              {appt.customerPhone && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`tel:${appt.customerPhone}`}
                    className="font-mono-num text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    {appt.customerPhone}
                  </a>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات"
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* Compact details grid */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-0.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">زمان</div>
              <div className="font-bold text-slate-900 dark:text-slate-100">
                {formatJalaliDate(appt.date)}
              </div>
              <div className="font-mono-num text-[11px] text-teal-700 dark:text-blue-400 font-bold">
                {toPersianDigits(appt.startTime)} – {toPersianDigits(appt.endTime)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-0.5">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">پرداخت</div>
              <div className={`font-bold ${pMeta.className}`}>{pMeta.label}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                {formatPersianPrice(appt.price)}
              </div>
            </div>
            <div className="col-span-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1">
              <div className="font-bold text-slate-900 dark:text-slate-100">
                {appt.serviceName} ({toPersianDigits(appt.durationMinutes)} دقیقه)
              </div>
              {(appt.resourceName || appt.staffName) && (
                <div className="text-[11.5px] font-semibold text-teal-700 dark:text-blue-400">
                  {unitLabel}: {appt.resourceName || appt.staffName}
                </div>
              )}
              {appt.depositAmount !== undefined &&
                appt.depositAmount > 0 &&
                (appt.remainingAmount ?? 0) > 0 && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    بیعانه: {formatPersianPrice(appt.depositAmount)} · مانده در محل:{' '}
                    {formatPersianPrice(appt.remainingAmount ?? 0)}
                  </div>
                )}
              {appt.note && (
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 pt-0.5">
                  یادداشت مشتری: {appt.note}
                </p>
              )}
              {appt.intakeAnswers && Object.keys(appt.intakeAnswers).length > 0 && (
                <div className="pt-2 mt-1.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1">
                  <div className="text-[11px] font-bold text-teal-800 dark:text-blue-300">
                    پاسخ پرسشنامه پیش از نوبت:
                  </div>
                  {Object.entries(appt.intakeAnswers).map(([q, ans]) => (
                    <div key={q} className="text-[11px] text-slate-700 dark:text-slate-200 break-words">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">{q}: </span>
                      <span>{ans}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions bar */}
          <div className="flex flex-wrap items-center gap-2">
            {canManageAppointments && (
              <div className="flex-1 min-w-[140px]">
                <SmartSelect
                  ariaLabel={`تغییر وضعیت ${appt.customerName}`}
                  title={`تغییر وضعیت ${terms.noun}`}
                  value={appt.status}
                  onChange={(val) => {
                    const nextStatus = val as AppointmentStatus;
                    const nextMeta = getAppointmentStatusMeta(nextStatus);
                    setConfirmDialog({
                      title: `تایید تغییر وضعیت ${terms.noun}`,
                      message: `وضعیت ${terms.noun} «${appt.trackingCode}» به «${nextMeta.label}» تغییر کند؟`,
                      confirmLabel: 'ثبت وضعیت جدید',
                      tone: nextStatus === 'cancelled' ? 'danger' : 'default',
                      onConfirm: () => onUpdateAppointmentStatus(appt.id, nextStatus),
                    });
                  }}
                  options={[
                    { value: 'pending', label: 'در انتظار تایید' },
                    { value: 'confirmed', label: 'تایید شده' },
                    { value: 'completed', label: 'تکمیل شده' },
                    { value: 'no_show', label: 'عدم حضور' },
                    { value: 'cancelled', label: 'لغو شده' },
                  ]}
                />
              </div>
            )}
            {hasReschedule &&
              appt.status !== 'cancelled' &&
              appt.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => onStartReschedule(appt)}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-teal-700 dark:text-blue-400 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                >
                  جابجایی ساعت
                </button>
              )}
            {appt.customerPhone && (
              <a
                href={`tel:${appt.customerPhone}`}
                aria-label={`تماس با ${appt.customerName}`}
                className="w-[40px] h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 hover:border-emerald-600"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            {canUseOfflineCalendar && appt.status !== 'cancelled' && (
              <button
                type="button"
                aria-label="افزودن به تقویم گوشی"
                onClick={() =>
                  downloadAppointmentIcs({ appointment: appt, tenant: activeTenant })
                }
                className="w-[40px] h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 hover:border-teal-600 cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenCustomerProfile(appt.customerPhone)}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
            >
              پرونده مشتری
            </button>
            {canManageAppointments &&
              onShiftDaySchedule &&
              (appt.status === 'confirmed' || appt.status === 'pending') && (
                <LiveDelayCascadeButton
                  tenantId={activeTenant.id}
                  date={appt.date}
                  fromStartTime={appt.startTime}
                  onShiftDaySchedule={onShiftDaySchedule}
                />
              )}
          </div>

          {canManageAppointments &&
            phase6Actions &&
            (appt.status === 'confirmed' ||
              appt.status === 'pending' ||
              Boolean(appt.checkedInAt)) && (
              <Suspense fallback={<div className="h-20 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 animate-pulse" />}>
                <ZeroWaitCheckInCard appt={appt} phase6Actions={phase6Actions} />
              </Suspense>
            )}

          {/* Direct message composer */}
          {onSendAppointmentMessage && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                <span>ارسال پیام مستقیم به مشتری</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickTemplates.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setMgrMessageDraft(tpl)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
                  >
                    {tpl}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = mgrMessageDraft.trim();
                  if (!clean) return;
                  const ok = onSendAppointmentMessage(appt.id, clean);
                  if (ok) setMgrMessageDraft('');
                }}
                className="space-y-2"
              >
                <textarea
                  rows={2}
                  value={mgrMessageDraft}
                  onChange={(e) => setMgrMessageDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  disabled={!mgrMessageDraft.trim()}
                  className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-45 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed kk-press"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال پیام به مشتری</span>
                </button>
              </form>
            </div>
          )}

          {/* Chronological message & activity history */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11.5px] font-bold text-slate-600 dark:text-slate-300">
              تاریخچه پیام‌ها و تغییرات ({toPersianDigits(threadLogs.length)})
            </div>
            {threadLogs.length === 0 ? (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                هنوز پیامی برای این {terms.noun} ثبت نشده است.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5 pl-1">
                {threadLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`rounded-xl px-3 py-2 text-[11.5px] space-y-0.5 ${
                      log.type === 'manager_message'
                        ? 'bg-teal-50/90 dark:bg-blue-950/35 text-teal-950 dark:text-blue-100'
                        : log.type === 'customer_message'
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                          : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] opacity-75">
                      <span className="font-bold">
                        {log.type === 'manager_message'
                          ? 'پیام مدیر'
                          : log.type === 'customer_message'
                            ? 'پیام مشتری'
                            : log.type === 'new_booking'
                              ? 'هشدار رزرو جدید'
                              : log.type === 'status_changed'
                                ? 'تغییر وضعیت'
                                : log.type === 'booking_confirmed'
                                  ? 'تایید رزرو'
                                  : 'پیامک'}
                      </span>
                      <span className="font-mono-num">
                        {log.createdAt.slice(11, 16) || log.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="leading-5">{log.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
});
