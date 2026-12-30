import { memo, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  KeyKhalieDatabase,
  Tenant,
} from '@/src/types/contracts';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta } from '@/src/lib/statusLabels';
import {
  evaluateCancellationPolicy,
  formatPolicyShortSummary,
} from '@/src/lib/bookingPolicy';
import { hasFeature } from '@/src/lib/access';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { hexToRgba, resolveTenantAccentHex } from '@/src/lib/categoryDecor';
import { sanitizeSafeHref } from '@/src/lib/security';
import { playUiSound } from '@/src/lib/soundEffects';

interface CustomerApptDetailModalProps {
  db: KeyKhalieDatabase;
  editModalAppt: Appointment;
  copiedCodeId: string | null;
  onCopyCode: (id: string, code: string) => void;
  onClose: () => void;
  onOpenTenant: (slug: string) => void;
  onCancelAppointment: (appointmentId: string) => void;
  onRescheduleAppointment?: (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }) => boolean;
  onSendAppointmentMessage?: (appointmentId: string, message: string) => boolean;
  onOpenReview: (target: { appointmentId: string; tenantId: string; label: string }) => void;
  onOpenConfirm: (dialog: ConfirmDialogState) => void;
}

function ModalTenantThumb({
  tenant,
  accentHex,
}: {
  tenant?: Tenant;
  accentHex: string;
}) {
  const imgSrc =
    tenant?.logoImage && isSafeImageSrc(tenant.logoImage)
      ? tenant.logoImage
      : tenant?.coverImage && isSafeImageSrc(tenant.coverImage)
        ? tenant.coverImage
        : '';

  if (imgSrc) {
    return (
      <div className="w-11 h-11 rounded-full shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <SafeImage
          src={imgSrc}
          alt={tenant?.name ?? 'لوگوی کسب‌وکار'}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="w-11 h-11 rounded-full text-xs shrink-0 flex items-center justify-center font-extrabold border"
      style={{
        backgroundColor: hexToRgba(accentHex, 0.14),
        borderColor: hexToRgba(accentHex, 0.35),
        color: accentHex,
      }}
    >
      {(tenant?.logoText || tenant?.name?.slice(0, 2) || 'ک').slice(0, 2)}
    </div>
  );
}

export const CustomerApptDetailModal = memo(function CustomerApptDetailModal({
  db,
  editModalAppt,
  copiedCodeId,
  onCopyCode,
  onClose,
  onOpenTenant,
  onCancelAppointment,
  onRescheduleAppointment,
  onSendAppointmentMessage,
  onOpenReview,
  onOpenConfirm,
}: CustomerApptDetailModalProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);
  const appt = db.appointments.find((a) => a.id === editModalAppt.id) ?? editModalAppt;
  const [custMessageDraft, setCustMessageDraft] = useState('');
  const [showReschedulePicker, setShowReschedulePicker] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState<string>(() =>
    upcomingDates.some((d) => d.iso === appt.date)
      ? appt.date
      : upcomingDates[0]?.iso ?? appt.date,
  );
  const [rescheduleSlot, setRescheduleSlot] = useState<{
    startTime: string;
    endTime: string;
  } | null>(null);

  const rescheduleTenant = useMemo(
    () => db.tenants.find((t) => t.id === appt.tenantId),
    [db.tenants, appt.tenantId],
  );

  const rescheduleSlots = useMemo(() => {
    if (!showReschedulePicker || !rescheduleTenant) return [];
    return generateAvailableSlots({
      tenant: rescheduleTenant,
      date: rescheduleDate,
      durationMinutes: appt.durationMinutes,
      appointments: db.appointments,
      resources: db.resources,
      resourceId: appt.resourceId,
      serviceId: appt.serviceId,
      excludeAppointmentId: appt.id,
    });
  }, [
    appt.durationMinutes,
    appt.id,
    appt.resourceId,
    appt.serviceId,
    db.appointments,
    db.resources,
    rescheduleDate,
    rescheduleTenant,
    showReschedulePicker,
  ]);

  if (typeof document === 'undefined') return null;

  const tenant = rescheduleTenant;
  const cat = tenant ? db.categories.find((c) => c.id === tenant.categoryId) : undefined;
  const accentHex = resolveTenantAccentHex(
    tenant?.accentOverride,
    tenant?.themePresetOverride,
    cat?.themePreset,
  );
  const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);
  const alreadyReviewed = (db.reviews ?? []).some((r) => r.appointmentId === appt.id);
  const canModify =
    appt.status === 'confirmed' ||
    appt.status === 'pending' ||
    appt.status === 'pending_payment';
  const canExportCalendar = Boolean(
    tenant && hasFeature(db, tenant, 'offline_calendar') && appt.status !== 'cancelled',
  );
  const telHref = tenant?.phone
    ? sanitizeSafeHref(`tel:${tenant.phone.replace(/[^+\d]/g, '')}`)
    : '#';

  const apptUpdates = db.notifications
    .filter(
      (n) =>
        n.appointmentId === appt.id &&
        (n.type === 'manager_message' ||
          n.type === 'customer_message' ||
          n.type === 'status_changed' ||
          n.type === 'booking_confirmed'),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const custTemplates = [
    'کمی دیرتر می‌رسم، ممنون می‌شم منتظر بمونید.',
    'آیا امکان جابجایی ساعت هست؟',
    'سوالی درباره جزئیات رزرو دارم.',
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs kk-modal-backdrop"
      onClick={() => {
        playUiSound('close');
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="ویرایش و مدیریت نوبت"
    >
      <div
        className="relative w-full sm:max-w-md max-h-[82dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl kk-modal-pop kk-popup-halo kk-popup-inner-stagger"
        onClick={(e) => e.stopPropagation()}
      >
        <span aria-hidden="true" className="kk-popup-aura-ring" />
        <div className="shrink-0 px-4 sm:px-5 pt-3 sm:pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ModalTenantThumb tenant={tenant} accentHex={accentHex} />
            <div className="min-w-0 space-y-0.5">
              <h2 className="text-sm sm:text-base font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                {tenant?.name ?? 'کسب‌وکار'}
              </h2>
              <p className="text-[11.5px] leading-5 text-slate-600 dark:text-slate-300 break-words">
                {appt.serviceName} ({toPersianDigits(appt.durationMinutes)} دقیقه)
              </p>
              <span className={`text-[11px] font-bold block ${statusMeta.className}`}>
                {statusMeta.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playUiSound('close');
              onClose();
            }}
            aria-label="بستن پنجره"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <div
            className="rounded-xl p-3.5 border flex items-center justify-between gap-3"
            style={{
              backgroundColor: hexToRgba(accentHex, 0.08),
              borderColor: hexToRgba(accentHex, 0.3),
            }}
          >
            <div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">زمان ثبت‌شده</div>
              <div className="text-sm font-black text-slate-900 dark:text-slate-50 mt-0.5">
                {formatJalaliDate(appt.date)} ·{' '}
                <span className="font-mono-num" style={{ color: accentHex }}>
                  {toPersianDigits(appt.startTime)} تا {toPersianDigits(appt.endTime)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCopyCode(appt.id, appt.trackingCode)}
              className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-mono-num font-bold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
            >
              <span>{appt.trackingCode}</span>
              {copiedCodeId === appt.id ? (
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>

          {((appt.depositAmount !== undefined && appt.depositAmount > 0 && (appt.remainingAmount ?? 0) > 0) ||
            formatPolicyShortSummary(appt)) && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              {appt.depositAmount !== undefined &&
                appt.depositAmount > 0 &&
                (appt.remainingAmount ?? 0) > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      بیعانه پرداخت‌شده:{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {formatPersianPrice(appt.depositAmount)}
                      </strong>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      باقی‌مانده در محل:{' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {formatPersianPrice(appt.remainingAmount ?? 0)}
                      </strong>
                    </span>
                  </div>
                )}
              {formatPolicyShortSummary(appt) && (
                <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                  {formatPolicyShortSummary(appt)}
                </div>
              )}
            </div>
          )}

          {(apptUpdates.length > 0 || onSendAppointmentMessage) && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                <MessageSquare className="w-3.5 h-3.5" style={{ color: accentHex }} />
                <span>پیام‌ها و تغییرات این رزرو</span>
              </div>
              {apptUpdates.length > 0 && (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pl-1">
                  {apptUpdates.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl px-3 py-2 text-[11.5px] space-y-0.5 ${
                        item.type === 'manager_message'
                          ? 'bg-teal-50/90 dark:bg-blue-950/35 text-teal-950 dark:text-blue-100'
                          : item.type === 'customer_message'
                            ? 'bg-emerald-50/90 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                            : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] opacity-75">
                        <span className="font-bold">
                          {item.type === 'manager_message'
                            ? 'پیام مدیر کسب‌وکار'
                            : item.type === 'customer_message'
                              ? 'پیام شما'
                              : item.type === 'status_changed'
                                ? 'تغییر وضعیت رزرو'
                                : 'تایید رزرو'}
                        </span>
                        <span className="font-mono-num">
                          {item.createdAt.slice(11, 16) || item.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p className="leading-5">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
              {onSendAppointmentMessage && (
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {custTemplates.map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setCustMessageDraft(tpl)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-1 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = custMessageDraft.trim();
                      if (!clean) return;
                      const ok = onSendAppointmentMessage(appt.id, clean);
                      if (ok) setCustMessageDraft('');
                    }}
                    className="flex items-end gap-2"
                  >
                    <textarea
                      rows={2}
                      value={custMessageDraft}
                      onChange={(e) => setCustMessageDraft(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                    />
                    <button
                      type="submit"
                      disabled={!custMessageDraft.trim()}
                      aria-label="ارسال پیام به مدیر"
                      className="min-h-[40px] px-3 rounded-xl disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed shrink-0 kk-press"
                      style={{ backgroundColor: accentHex }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {canModify && onRescheduleAppointment && (
              <button
                type="button"
                onClick={() => setShowReschedulePicker((v) => !v)}
                className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-teal-600 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" style={{ color: accentHex }} />
                <span>تغییر تاریخ و ساعت</span>
              </button>
            )}

            {canExportCalendar && (
              <button
                type="button"
                onClick={() => downloadAppointmentIcs({ appointment: appt, tenant })}
                className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-teal-600 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" style={{ color: accentHex }} />
                <span>افزودن به تقویم</span>
              </button>
            )}

            {tenant?.phone && (
              <a
                href={telHref}
                className="min-h-[42px] rounded-xl px-3 py-2 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: accentHex }}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>تماس با کسب‌وکار</span>
              </a>
            )}

            {tenant && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTenant(tenant.slug);
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>مشاهده صفحه</span>
              </button>
            )}

            {appt.status === 'completed' && !alreadyReviewed && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReview({
                    appointmentId: appt.id,
                    tenantId: appt.tenantId,
                    label: `${tenant?.name ?? 'کسب‌وکار'} · ${appt.serviceName}`,
                  });
                }}
                className="col-span-2 min-h-[42px] rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Star className="w-4 h-4 fill-amber-500 text-amber-600 dark:text-amber-400" />
                <span>ثبت امتیاز و نظر</span>
              </button>
            )}
          </div>

          {showReschedulePicker && canModify && rescheduleTenant && onRescheduleAppointment && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                انتخاب روز و ساعت جدید:
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {upcomingDates.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      setRescheduleDate(d.iso);
                      setRescheduleSlot(null);
                    }}
                    className={`flex flex-col items-center rounded-xl border px-3 py-1.5 min-w-[66px] shrink-0 text-xs cursor-pointer ${
                      rescheduleDate === d.iso
                        ? 'text-white font-bold border-transparent'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                    style={rescheduleDate === d.iso ? { backgroundColor: accentHex } : undefined}
                  >
                    <span className="text-[10px]">{d.weekdayLabel}</span>
                    <span className="tabular-nums">{d.shortDateLabel}</span>
                  </button>
                ))}
              </div>

              {rescheduleSlots.filter((s) => s.available).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 text-center text-xs text-slate-500 dark:text-slate-400">
                  در این روز ساعت خالی موجود نیست.
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                  {rescheduleSlots
                    .filter((s) => s.available)
                    .map((slot) => {
                      const active = rescheduleSlot?.startTime === slot.startTime;
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() =>
                            setRescheduleSlot({ startTime: slot.startTime, endTime: slot.endTime })
                          }
                          className={`rounded-lg border py-2 text-xs font-mono-num font-bold cursor-pointer ${
                            active
                              ? 'text-white border-transparent'
                              : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                          style={active ? { backgroundColor: accentHex } : undefined}
                        >
                          {toPersianDigits(slot.startTime)}
                        </button>
                      );
                    })}
                </div>
              )}

              <button
                type="button"
                disabled={!rescheduleSlot}
                onClick={() => {
                  if (!rescheduleSlot) return;
                  onOpenConfirm({
                    title: 'تایید تغییر زمان نوبت',
                    message: `زمان نوبت به ${formatJalaliDate(rescheduleDate)} ساعت ${toPersianDigits(rescheduleSlot.startTime)} تغییر کند؟`,
                    confirmLabel: 'ثبت زمان جدید',
                    onConfirm: () => {
                      const ok = onRescheduleAppointment({
                        appointmentId: appt.id,
                        date: rescheduleDate,
                        startTime: rescheduleSlot.startTime,
                        endTime: rescheduleSlot.endTime,
                        resourceId: appt.resourceId,
                        resourceName: appt.resourceName,
                      });
                      if (ok) onClose();
                    },
                  });
                }}
                className="w-full min-h-[42px] rounded-xl disabled:opacity-45 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                style={{ backgroundColor: accentHex }}
              >
                ثبت زمان جدید نوبت
              </button>
            </div>
          )}

          {canModify && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const paidAmt =
                    appt.paymentStatus === 'paid'
                      ? appt.depositAmount && appt.depositAmount > 0
                        ? appt.depositAmount
                        : appt.price
                      : 0;
                  const evalResult = evaluateCancellationPolicy({
                    date: appt.date,
                    startTime: appt.startTime,
                    freeCancelHours: appt.freeCancelHours,
                    noShowPenaltyPercent: appt.noShowPenaltyPercent,
                    paidAmount: paidAmt,
                    price: appt.price,
                  });
                  onOpenConfirm({
                    title: 'لغو نوبت ثبت‌شده',
                    message: `آیا از لغو نوبت «${appt.serviceName}» در ${tenant?.name ?? 'این کسب‌وکار'} مطمئن هستید؟ ${evalResult.summaryText}`,
                    confirmLabel: 'بله، لغو نوبت',
                    tone: 'danger',
                    onConfirm: () => {
                      onCancelAppointment(appt.id);
                      onClose();
                    },
                  });
                }}
                className="w-full min-h-[40px] rounded-xl border border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>لغو این نوبت</span>
              </button>
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-end gap-2">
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
