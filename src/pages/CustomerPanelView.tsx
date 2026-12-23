import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Phone,
  RefreshCw,
  Star,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { Appointment, AppointmentStatus, KeyKhalieDatabase, Tenant, User } from '@/src/types/contracts';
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
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { hexToRgba, resolveTenantAccentHex } from '@/src/lib/categoryDecor';
import { sanitizeSafeHref } from '@/src/lib/security';

function TenantThumb({
  tenant,
  accentHex,
  size = 'md',
}: {
  tenant?: Tenant;
  accentHex: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim =
    size === 'sm' ? 'w-9 h-9 rounded-lg text-xs' : size === 'lg' ? 'w-12 h-12 rounded-xl text-sm' : 'w-11 h-11 rounded-xl text-xs';
  const imgSrc = tenant?.logoImage && isSafeImageSrc(tenant.logoImage)
    ? tenant.logoImage
    : tenant?.coverImage && isSafeImageSrc(tenant.coverImage)
      ? tenant.coverImage
      : '';

  if (imgSrc) {
    return (
      <div
        className={`${dim} shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800`}
      >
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
      className={`${dim} shrink-0 flex items-center justify-center font-extrabold border`}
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
  const [editModalAppt, setEditModalAppt] = useState<Appointment | null>(null);
  const [showReschedulePicker, setShowReschedulePicker] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const isOnline = useOnlineStatus();
  const cachedOffline = useMemo(
    () => (currentUser ? loadCachedCustomerAppointments(currentUser.id) : null),
    [currentUser, isOnline],
  );

  const openEditModal = (appt: Appointment) => {
    setEditModalAppt(appt);
    setRescheduleTarget(appt);
    setRescheduleDate(
      upcomingDates.some((d) => d.iso === appt.date)
        ? appt.date
        : upcomingDates[0]?.iso ?? appt.date,
    );
    setRescheduleSlot(null);
    setShowReschedulePicker(false);
  };

  const closeEditModal = () => {
    setEditModalAppt(null);
    setRescheduleTarget(null);
    setRescheduleSlot(null);
    setShowReschedulePicker(false);
  };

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
          {/* Mobile 2-column graphical appointment cards */}
          <div className="grid grid-cols-2 gap-2.5 md:hidden">
            {filtered.map((appt) => {
              const tenant = db.tenants.find((t) => t.id === appt.tenantId);
              const cat = tenant ? db.categories.find((c) => c.id === tenant.categoryId) : undefined;
              const accentHex = resolveTenantAccentHex(
                tenant?.accentOverride,
                tenant?.themePresetOverride,
                cat?.themePreset,
              );
              const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);

              return (
                <article
                  key={`mob-${appt.id}`}
                  className="kk-surface rounded-xl overflow-hidden flex flex-col justify-between text-xs"
                  style={{ borderTopWidth: '3px', borderTopColor: accentHex }}
                >
                  <div className="p-2.5 space-y-2">
                    <div className="flex items-start justify-between gap-1.5">
                      <TenantThumb tenant={tenant} accentHex={accentHex} size="sm" />
                      <button
                        type="button"
                        onClick={() => openEditModal(appt)}
                        aria-label={`ویرایش و جزئیات نوبت ${appt.trackingCode}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <div className="font-extrabold text-slate-900 dark:text-slate-50 truncate">
                        {tenant?.name ?? 'کسب‌وکار'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {appt.serviceName}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-100/80 dark:bg-slate-800/70 px-2 py-1.5 text-center">
                      <div className="text-[11px] font-black text-slate-900 dark:text-slate-50 truncate">
                        {formatJalaliDate(appt.date)}
                      </div>
                      <div
                        className="text-sm font-black font-mono-num tabular-nums mt-0.5"
                        style={{ color: accentHex }}
                      >
                        {toPersianDigits(appt.startTime)}
                      </div>
                    </div>
                  </div>

                  <div className="px-2.5 py-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                    <span className={`text-[10px] font-bold truncate ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
                      aria-label={`کپی کد ${appt.trackingCode}`}
                      className="inline-flex items-center gap-1 text-[10px] font-mono-num text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                    >
                      <span>{appt.trackingCode.slice(-4)}</span>
                      {copiedCodeId === appt.id ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop graphical appointment cards */}
          <div className="hidden md:grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((appt) => {
              const tenant = db.tenants.find((t) => t.id === appt.tenantId);
              const cat = tenant ? db.categories.find((c) => c.id === tenant.categoryId) : undefined;
              const accentHex = resolveTenantAccentHex(
                tenant?.accentOverride,
                tenant?.themePresetOverride,
                cat?.themePreset,
              );
              const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);
              const payMeta = getPaymentStatusMeta(appt.paymentStatus);
              const queueAhead = getQueueAheadCount(db.appointments, appt);
              const canExportCalendar = Boolean(
                tenant && hasFeature(db, tenant, 'offline_calendar') && appt.status !== 'cancelled',
              );

              return (
                <article
                  key={appt.id}
                  className="kk-surface rounded-2xl overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                  style={{ borderRightWidth: '4px', borderRightColor: accentHex }}
                >
                  <div className="p-4 sm:p-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <TenantThumb tenant={tenant} accentHex={accentHex} size="lg" />
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
                          {tenant?.name ?? 'کسب‌وکار'}
                        </h3>
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {appt.serviceName}
                          {appt.resourceName || appt.staffName
                            ? ` · ${appt.resourceName || appt.staffName}`
                            : ''}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs">
                          <span className={`font-bold ${statusMeta.className}`}>
                            {statusMeta.label}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {formatPersianPrice(appt.price)}
                          </span>
                          <span className={payMeta.className}>{payMeta.label}</span>
                        </div>
                        {queueAhead !== null && (
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                            {queueAhead === 0
                              ? 'نوبت اول صف این روز'
                              : `${toPersianDigits(queueAhead)} نفر جلوتر در صف`}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div
                        className="rounded-xl px-3.5 py-2 text-center border min-w-[116px]"
                        style={{
                          backgroundColor: hexToRgba(accentHex, 0.08),
                          borderColor: hexToRgba(accentHex, 0.28),
                        }}
                      >
                        <div className="text-xs font-black text-slate-900 dark:text-slate-50 whitespace-nowrap">
                          {formatJalaliDate(appt.date)}
                        </div>
                        <div
                          className="text-base font-black font-mono-num tabular-nums mt-0.5 whitespace-nowrap"
                          style={{ color: accentHex }}
                        >
                          {toPersianDigits(appt.startTime)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/35 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
                      aria-label={`کپی کد پیگیری ${appt.trackingCode}`}
                      className="inline-flex items-center gap-1.5 text-xs font-mono-num font-bold text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer"
                    >
                      <span>کد: {appt.trackingCode}</span>
                      {copiedCodeId === appt.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      {canExportCalendar && (
                        <button
                          type="button"
                          onClick={() => downloadAppointmentIcs({ appointment: appt, tenant })}
                          title="افزودن به تقویم"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-600 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>تقویم</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(appt)}
                        aria-label={`ویرایش و مدیریت نوبت ${appt.trackingCode}`}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer min-h-[36px]"
                        style={{ backgroundColor: accentHex }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>مدیریت نوبت</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Graphical Appointment Edit / Action Popup Modal */}
      {editModalAppt && typeof document !== 'undefined' && (() => {
        const appt = db.appointments.find((a) => a.id === editModalAppt.id) ?? editModalAppt;
        const tenant = db.tenants.find((t) => t.id === appt.tenantId);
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
        const telHref = tenant?.phone ? sanitizeSafeHref(`tel:${tenant.phone.replace(/[^+\d]/g, '')}`) : '#';

        return createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={closeEditModal}
            role="dialog"
            aria-modal="true"
            aria-label="ویرایش و مدیریت نوبت"
          >
            <div
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <TenantThumb tenant={tenant} accentHex={accentHex} size="lg" />
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {tenant?.name ?? 'کسب‌وکار'}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                      {appt.serviceName} ({toPersianDigits(appt.durationMinutes)} دقیقه)
                    </p>
                    <span className={`text-[11px] font-bold block ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeEditModal}
                  aria-label="بستن پنجره"
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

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
                  onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-mono-num font-bold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
                >
                  <span>{appt.trackingCode}</span>
                  {copiedCodeId === appt.id ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              {/* Action Buttons Grid */}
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
                      closeEditModal();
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
                      closeEditModal();
                      setReviewTarget({
                        appointmentId: appt.id,
                        tenantId: appt.tenantId,
                        label: `${tenant?.name ?? 'کسب‌وکار'} · ${appt.serviceName}`,
                      });
                      setRatingDraft(5);
                      setCommentDraft('');
                      setReviewError(null);
                    }}
                    className="col-span-2 min-h-[42px] rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span>ثبت امتیاز و نظر</span>
                  </button>
                )}
              </div>

              {/* Reschedule picker inside modal */}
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
                      setConfirmDialog({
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
                          if (ok) closeEditModal();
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
                    onClick={() =>
                      setConfirmDialog({
                        title: 'لغو نوبت ثبت‌شده',
                        message: `آیا از لغو نوبت «${appt.serviceName}» در ${tenant?.name ?? 'این کسب‌وکار'} مطمئن هستید؟`,
                        confirmLabel: 'بله، لغو نوبت',
                        tone: 'danger',
                        onConfirm: () => {
                          onCancelAppointment(appt.id);
                          closeEditModal();
                        },
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>لغو این نوبت</span>
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        );
      })()}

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
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
}
