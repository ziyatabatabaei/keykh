import { useMemo, useState } from 'react';
import { ArrowLeft, BellRing, CalendarDays, CalendarPlus, Check, Copy, RefreshCw, Star, WifiOff } from 'lucide-react';
import { Appointment, AppointmentStatus, KeyKhalieDatabase, User } from '@/src/types/contracts';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta, getPaymentStatusMeta } from '@/src/lib/statusLabels';
import { getQueueAheadCount, validateReviewInput } from '@/src/lib/reviews';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';
import { loadCachedCustomerAppointments } from '@/src/lib/offlineCache';
import { hasFeature } from '@/src/lib/access';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';

interface CustomerPanelViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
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
  onUpdateProfile: (name: string, phone: string) => void;
  onSubmitReview: (payload: {
    appointmentId: string;
    tenantId: string;
    rating: number;
    comment: string;
  }) => boolean;
}

export function CustomerPanelView({
  db,
  currentUser,
  onOpenAuth,
  onOpenTenant,
  onCancelAppointment,
  onRescheduleAppointment,
  onUpdateProfile,
  onSubmitReview,
}: CustomerPanelViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'past'>('all');
  const [nameDraft, setNameDraft] = useState(currentUser?.name ?? '');
  const [phoneDraft, setPhoneDraft] = useState(currentUser?.phone ?? '');
  const [editingProfile, setEditingProfile] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<{ appointmentId: string; tenantId: string; label: string } | null>(null);
  const [ratingDraft, setRatingDraft] = useState(5);
  const [commentDraft, setCommentDraft] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [rescheduleSlot, setRescheduleSlot] = useState<{ startTime: string; endTime: string } | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const isOnline = useOnlineStatus();
  const cachedOffline = useMemo(
    () => (currentUser ? loadCachedCustomerAppointments(currentUser.id) : null),
    [currentUser, isOnline],
  );

  const handleCopyCode = (id: string, code: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedCodeId(id);
        window.setTimeout(() => setCopiedCodeId((prev) => (prev === id ? null : prev)), 1800);
      })
      .catch(() => undefined);
  };

  const myAppointments = useMemo(() => {
    if (!currentUser) return [];
    return db.appointments
      .filter((a) => a.customerId === currentUser.id)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  }, [db.appointments, currentUser]);

  const myWaitlist = useMemo(() => {
    if (!currentUser) return [];
    return (db.waitlist ?? []).filter((w) => w.customerId === currentUser.id);
  }, [db.waitlist, currentUser]);

  const filtered = useMemo(() => {
    return myAppointments.filter((a) => {
      if (filter === 'active') return a.status === 'confirmed' || a.status === 'pending' || a.status === 'pending_payment';
      if (filter === 'past') return a.status === 'completed' || a.status === 'cancelled';
      return true;
    });
  }, [myAppointments, filter]);

  const rescheduleTenant = useMemo(
    () =>
      rescheduleTarget
        ? db.tenants.find((t) => t.id === rescheduleTarget.tenantId)
        : undefined,
    [db.tenants, rescheduleTarget],
  );

  const rescheduleSlots = useMemo(() => {
    if (!rescheduleTarget || !rescheduleTenant) return [];
    return generateAvailableSlots({
      tenant: rescheduleTenant,
      date: rescheduleDate,
      durationMinutes: rescheduleTarget.durationMinutes,
      appointments: db.appointments,
      resources: db.resources,
      resourceId: rescheduleTarget.resourceId,
      serviceId: rescheduleTarget.serviceId,
      excludeAppointmentId: rescheduleTarget.id,
    });
  }, [db.appointments, db.resources, rescheduleDate, rescheduleTarget, rescheduleTenant]);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <CalendarDays className="w-10 h-10 text-teal-600 dark:text-teal-400 mx-auto" strokeWidth={1.5} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            پنل مشتری
          </h1>
          <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
            برای مشاهده نوبت‌های ثبت‌شده، پیگیری وضعیت رزرو و مدیریت حساب کاربری، وارد حساب خود شوید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          ورود یا ثبت‌نام مشتری
        </button>
      </div>
    );
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim().length < 2) return;
    onUpdateProfile(nameDraft.trim(), phoneDraft.trim());
    setEditingProfile(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50">
            نوبت‌های من
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {currentUser.name} · <span className="font-mono-num">{toPersianDigits(currentUser.phone)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNameDraft(currentUser.name);
            setPhoneDraft(currentUser.phone);
            setEditingProfile((v) => !v);
          }}
          className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          {editingProfile ? 'بستن ویرایش حساب' : 'ویرایش اطلاعات حساب'}
        </button>
      </div>

      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 items-end"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              نام و نام خانوادگی
            </label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              شماره موبایل
            </label>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneDraft}
              onChange={(e) => setPhoneDraft(e.target.value)}
              dir="ltr"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 sm:col-span-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-5 text-sm font-semibold cursor-pointer"
          >
            ذخیره تغییرات
          </button>
        </form>
      )}

      {/* Compact 2-Column Mobile KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'کل نوبت‌ها', value: myAppointments.length },
          {
            label: 'نوبت‌های فعال',
            value: myAppointments.filter(
              (a) => a.status === 'confirmed' || a.status === 'pending' || a.status === 'pending_payment',
            ).length,
          },
          {
            label: 'تکمیل‌شده',
            value: myAppointments.filter((a) => a.status === 'completed').length,
          },
          { label: 'لیست انتظار', value: myWaitlist.length },
        ].map((stat) => (
          <div key={stat.label} className="kk-surface rounded-xl p-3.5 sm:p-4 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {stat.label}
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {toPersianDigits(stat.value)}
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
        {(
          [
            { id: 'all', label: 'همه نوبت‌ها' },
            { id: 'active', label: 'فعال و پیش‌رو' },
            { id: 'past', label: 'تکمیل یا لغوشده' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Offline snapshot banner when network is unavailable */}
      {!isOnline && cachedOffline && cachedOffline.items.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            در حال نمایش آخرین نسخه ذخیره‌شده نوبت‌ها و کدهای پیگیری ({toPersianDigits(cachedOffline.items.length)} نوبت).
          </span>
        </div>
      )}

      {/* Appointments list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-16 px-6 text-center space-y-2">
          <div className="text-base font-semibold text-slate-800 dark:text-slate-200">
            نوبتی در این بخش ثبت نشده است
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            از صفحه کسب‌وکارها می‌توانید اولین نوبت خود را رزرو کنید.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile 2-column compact appointment cards */}
          <div className="grid grid-cols-2 gap-2.5 md:hidden">
            {filtered.map((appt) => {
              const tenant = db.tenants.find((t) => t.id === appt.tenantId);
              const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);
              const alreadyReviewed = (db.reviews ?? []).some(
                (r) => r.appointmentId === appt.id,
              );
              const canCancel =
                appt.status === 'confirmed' ||
                appt.status === 'pending' ||
                appt.status === 'pending_payment';
              const canExportCalendar = Boolean(
                tenant && hasFeature(db, tenant, 'offline_calendar') && appt.status !== 'cancelled',
              );

              return (
                <article
                  key={`mob-${appt.id}`}
                  className="kk-surface rounded-xl p-3 flex flex-col justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono-num text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">
                        {appt.trackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
                        aria-label={`کپی کد ${appt.trackingCode}`}
                        className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0 cursor-pointer"
                      >
                        {copiedCodeId === appt.id ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <div className="font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {tenant?.name ?? 'کسب‌وکار'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {appt.serviceName}
                    </div>
                    <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {formatJalaliDate(appt.date)} ·{' '}
                      <span className="font-mono-num">{toPersianDigits(appt.startTime)}</span>
                    </div>
                    <div className={`text-[11px] font-bold ${statusMeta.className}`}>
                      {statusMeta.label}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    {appt.status === 'completed' && !alreadyReviewed && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget({
                            appointmentId: appt.id,
                            tenantId: appt.tenantId,
                            label: `${tenant?.name ?? 'کسب‌وکار'} · ${appt.serviceName}`,
                          });
                          setRatingDraft(5);
                          setCommentDraft('');
                          setReviewError(null);
                        }}
                        className="font-semibold text-amber-600 dark:text-amber-400 cursor-pointer"
                      >
                        ثبت نظر
                      </button>
                    )}
                    {tenant && (
                      <button
                        type="button"
                        onClick={() => onOpenTenant(tenant.slug)}
                        className="font-semibold text-teal-700 dark:text-teal-400 cursor-pointer"
                      >
                        صفحه
                      </button>
                    )}
                    {canExportCalendar && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadAppointmentIcs({
                            appointment: appt,
                            tenant,
                          })
                        }
                        className="font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        تقویم (.ics)
                      </button>
                    )}
                    {canCancel && onRescheduleAppointment && (
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(appt);
                          setRescheduleDate(
                            upcomingDates.some((d) => d.iso === appt.date)
                              ? appt.date
                              : upcomingDates[0]?.iso ?? appt.date,
                          );
                          setRescheduleSlot(null);
                        }}
                        className="font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        تغییر
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => onCancelAppointment(appt.id)}
                        className="font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        لغو
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-5">کد پیگیری</th>
                  <th className="py-3 px-4">کسب‌وکار و خدمت</th>
                  <th className="py-3 px-4">تاریخ و ساعت</th>
                  <th className="py-3 px-4">مبلغ و پرداخت</th>
                  <th className="py-3 px-4">وضعیت</th>
                  <th className="py-3 px-5 text-left">اقدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((appt) => {
                  const tenant = db.tenants.find((t) => t.id === appt.tenantId);
                  const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);
                  const payMeta = getPaymentStatusMeta(appt.paymentStatus);
                  const queueAhead = getQueueAheadCount(db.appointments, appt);
                  const alreadyReviewed = (db.reviews ?? []).some(
                    (r) => r.appointmentId === appt.id,
                  );
                  const canCancel =
                    appt.status === 'confirmed' ||
                    appt.status === 'pending' ||
                    appt.status === 'pending_payment';
                  const canExportCalendar = Boolean(
                    tenant && hasFeature(db, tenant, 'offline_calendar') && appt.status !== 'cancelled',
                  );

                  return (
                    <tr
                      key={appt.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono-num text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{appt.trackingCode}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
                            aria-label={`کپی کد پیگیری ${appt.trackingCode}`}
                            title="کپی کد پیگیری"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-teal-700 dark:text-teal-300 hover:border-teal-600/60 cursor-pointer"
                          >
                            {copiedCodeId === appt.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {tenant?.name ?? 'کسب‌وکار'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {appt.serviceName}
                          {appt.resourceName || appt.staffName
                            ? ` · ${appt.resourceName || appt.staffName}`
                            : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <div className="text-slate-800 dark:text-slate-200">
                          {formatJalaliDate(appt.date)}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                          {toPersianDigits(appt.startTime)} – {toPersianDigits(appt.endTime)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {formatPersianPrice(appt.price)}
                        </div>
                        <div className={`mt-0.5 ${payMeta.className}`}>{payMeta.label}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <div className={`font-semibold ${statusMeta.className}`}>
                          {statusMeta.label}
                        </div>
                        {queueAhead !== null && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {queueAhead === 0
                              ? 'نوبت اول صف این روز'
                              : `${toPersianDigits(queueAhead)} نفر جلوتر در صف`}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          {appt.status === 'completed' && !alreadyReviewed && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewTarget({
                                  appointmentId: appt.id,
                                  tenantId: appt.tenantId,
                                  label: `${tenant?.name ?? 'کسب‌وکار'} · ${appt.serviceName}`,
                                });
                                setRatingDraft(5);
                                setCommentDraft('');
                                setReviewError(null);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>ثبت نظر</span>
                            </button>
                          )}
                          {tenant && (
                            <button
                              type="button"
                              onClick={() => onOpenTenant(tenant.slug)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                            >
                              <span>صفحه</span>
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {canExportCalendar && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadAppointmentIcs({
                                  appointment: appt,
                                  tenant,
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-blue-400 hover:underline cursor-pointer"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              <span>تقویم (.ics)</span>
                            </button>
                          )}
                          {canCancel && onRescheduleAppointment && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTarget(appt);
                                setRescheduleDate(
                                  upcomingDates.some((d) => d.iso === appt.date)
                                    ? appt.date
                                    : upcomingDates[0]?.iso ?? appt.date,
                                );
                                setRescheduleSlot(null);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:underline cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>تغییر زمان</span>
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelAppointment(appt.id)}
                              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              لغو نوبت
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Inline reschedule box */}
      {rescheduleTarget && rescheduleTenant && onRescheduleAppointment && (
        <div className="kk-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                تغییر زمان نوبت {rescheduleTarget.trackingCode} · {rescheduleTenant.name}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {rescheduleTarget.serviceName} ({toPersianDigits(rescheduleTarget.durationMinutes)} دقیقه)
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setRescheduleTarget(null);
                setRescheduleSlot(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              انصراف
            </button>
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
                className={`flex flex-col items-center rounded-xl border px-3 py-1.5 min-w-[70px] shrink-0 text-xs cursor-pointer ${
                  rescheduleDate === d.iso
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px]">{d.weekdayLabel}</span>
                <span className="tabular-nums">{d.shortDateLabel}</span>
              </button>
            ))}
          </div>

          {rescheduleSlots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
              در این روز بازه خالی وجود ندارد. روز دیگری را انتخاب کنید.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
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
                      className={`rounded-lg border py-2 text-xs font-mono-num font-semibold cursor-pointer ${
                        active
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600'
                      }`}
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
              const ok = onRescheduleAppointment({
                appointmentId: rescheduleTarget.id,
                date: rescheduleDate,
                startTime: rescheduleSlot.startTime,
                endTime: rescheduleSlot.endTime,
                resourceId: rescheduleTarget.resourceId,
                resourceName: rescheduleTarget.resourceName,
              });
              if (ok) {
                setRescheduleTarget(null);
                setRescheduleSlot(null);
              }
            }}
            className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-45 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            ثبت زمان جدید نوبت
          </button>
        </div>
      )}

      {/* Inline review submission box */}
      {reviewTarget && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const err = validateReviewInput(ratingDraft, commentDraft);
            if (err) {
              setReviewError(err);
              return;
            }
            const ok = onSubmitReview({
              appointmentId: reviewTarget.appointmentId,
              tenantId: reviewTarget.tenantId,
              rating: ratingDraft,
              comment: commentDraft.trim(),
            });
            if (ok) {
              setReviewTarget(null);
              setCommentDraft('');
              setReviewError(null);
            }
          }}
          className="kk-surface rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
              ثبت امتیاز برای {reviewTarget.label}
            </div>
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              انصراف
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRatingDraft(star)}
                aria-label={`${star} ستاره`}
                className="cursor-pointer p-1"
              >
                <Star
                  className={`w-5 h-5 ${
                    star <= ratingDraft
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            value={commentDraft}
            onChange={(e) => setCommentDraft(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder="تجربه واقعی خود را از این نوبت بنویسید..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100"
          />

          {reviewError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{reviewError}</p>
          )}

          <button
            type="submit"
            className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
          >
            ارسال امتیاز و نظر
          </button>
        </form>
      )}

      {/* Active Waitlist Requests */}
      {myWaitlist.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <BellRing className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>درخواست‌های لیست انتظار من ({toPersianDigits(myWaitlist.length)})</span>
          </div>
          <div className="kk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {myWaitlist.map((item) => {
              const t = db.tenants.find((tn) => tn.id === item.tenantId);
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {t?.name ?? 'کسب‌وکار'} · {item.serviceName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatJalaliDate(item.date)} · ساعت <span className="font-mono-num">{toPersianDigits(item.desiredTime)}</span>
                    </div>
                  </div>
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    در انتظار آزاد شدن ساعت
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
