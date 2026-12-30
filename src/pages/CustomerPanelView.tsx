import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Heart,
  IdCard,
  MessageSquare,
  Pencil,
  Phone,
  RefreshCw,
  Send,
  Star,
  Trash2,
  UserRound,
  Wallet,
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
import { evaluateCancellationPolicy, formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import { getQueueAheadCount, validateReviewInput } from '@/src/lib/reviews';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';
import { loadCachedCustomerAppointments } from '@/src/lib/offlineCache';
import { hasFeature } from '@/src/lib/access';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { StackedWalletDeck } from '@/src/components/customer/StackedWalletDeck';
import { hexToRgba, resolveTenantAccentHex } from '@/src/lib/categoryDecor';
import { sanitizeSafeHref } from '@/src/lib/security';
import { playUiSound } from '@/src/lib/soundEffects';
import { usePanelSwipe } from '@/src/hooks/usePanelSwipe';
import { getWaitlistRemainingMinutes } from '@/src/lib/phase4Helpers';

const CustomerProfileTab = lazy(() =>
  import('@/src/components/customer/CustomerProfileTab').then((m) => ({ default: m.CustomerProfileTab })),
);
const CustomerFavoritesTab = lazy(() =>
  import('@/src/components/customer/CustomerFavoritesTab').then((m) => ({ default: m.CustomerFavoritesTab })),
);
const CustomerWalletAndRepeatCard = lazy(() =>
  import('@/src/components/customer/CustomerWalletAndRepeatCard').then((m) => ({
    default: m.CustomerWalletAndRepeatCard,
  })),
);
const CustomerServicePassportCard = lazy(() =>
  import('@/src/components/customer/CustomerServicePassportCard').then((m) => ({
    default: m.CustomerServicePassportCard,
  })),
);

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
    size === 'sm' ? 'w-9 h-9 rounded-full text-xs' : size === 'lg' ? 'w-12 h-12 rounded-full text-sm' : 'w-11 h-11 rounded-full text-xs';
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
  requestedSection?: {
    section: 'appointments' | 'wallet' | 'passport' | 'favorites' | 'profile';
    appointmentId?: string;
    tenantSlug?: string;
    nonce: number;
  } | null;
  onClearFocus?: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenTenant: (slug: string) => void;
  onCancelAppointment: (appointmentId: string) => void;
  onLeaveWaitlist?: (waitlistId: string) => void;
  onRescheduleAppointment?: (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }) => boolean;
  onUpdateProfile: (patch: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
    bio?: string;
    birthDate?: string;
    avatarImage?: string;
  }) => void;
  onToggleFavoriteTenant?: (tenantId: string) => void;
  onSubmitReview: (payload: {
    appointmentId: string;
    tenantId: string;
    rating: number;
    comment: string;
  }) => boolean;
  onSendAppointmentMessage?: (appointmentId: string, message: string) => boolean;
  onMarkNotificationsRead?: (filter: {
    role: 'manager' | 'customer';
    tenantId?: string;
    userId?: string;
    phone?: string;
    appointmentId?: string;
  }) => void;
  onRepeatBooking?: (payload: {
    tenantSlug: string;
    serviceId?: string;
    resourceId?: string;
  }) => void;
}

export const CustomerPanelView = memo(function CustomerPanelView({
  db,
  currentUser,
  requestedSection,
  onClearFocus,
  onOpenAuth,
  onOpenTenant,
  onCancelAppointment,
  onLeaveWaitlist,
  onRescheduleAppointment,
  onUpdateProfile,
  onToggleFavoriteTenant,
  onSubmitReview,
  onSendAppointmentMessage,
  onMarkNotificationsRead,
  onRepeatBooking,
}: CustomerPanelViewProps) {
  const [activeTab, setActiveTab] = useState<'appointments' | 'wallet' | 'passport' | 'favorites' | 'profile'>('appointments');
  const [passportSubTab, setPassportSubTab] = useState<'passport' | 'waitlist'>('passport');
  const [filter, setFilter] = useState<'all' | 'active' | 'unread' | 'past'>('all');
  const [focusTenantSlug, setFocusTenantSlug] = useState<string | null>(null);
  const [highlightedApptId, setHighlightedApptId] = useState<string | null>(null);
  const [custMessageDraft, setCustMessageDraft] = useState('');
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

  const scrollToFocusedAppointments = (targetApptId?: string) => {
    window.setTimeout(() => {
      const isDesktop =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(min-width: 768px)').matches;
      const primaryId = targetApptId
        ? isDesktop
          ? `kk-cust-appt-desk-${targetApptId}`
          : `kk-cust-appt-${targetApptId}`
        : null;
      const fallbackId = targetApptId
        ? isDesktop
          ? `kk-cust-appt-${targetApptId}`
          : `kk-cust-appt-desk-${targetApptId}`
        : null;
      const primaryEl = primaryId ? document.getElementById(primaryId) : null;
      const fallbackEl = fallbackId ? document.getElementById(fallbackId) : null;
      const cardEl =
        primaryEl && primaryEl.offsetParent !== null
          ? primaryEl
          : fallbackEl && fallbackEl.offsetParent !== null
            ? fallbackEl
            : null;
      const anchorEl =
        cardEl ??
        document.getElementById('kk-focused-tenant-banner') ??
        document.getElementById('kk-customer-appointments');
      if (anchorEl) {
        anchorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);
  };

  useEffect(() => {
    if (!requestedSection) return;
    setActiveTab(requestedSection.section);
    if (requestedSection.tenantSlug) {
      setFocusTenantSlug(requestedSection.tenantSlug);
      setActiveTab('appointments');
      setFilter('all');
    } else if (requestedSection.section !== 'appointments') {
      setFocusTenantSlug(null);
    }
    if (requestedSection.appointmentId) {
      const needle = requestedSection.appointmentId.trim().toLowerCase();
      const targetAppt = db.appointments.find(
        (a) =>
          a.id.toLowerCase() === needle ||
          a.trackingCode.toLowerCase() === needle,
      );
      if (targetAppt) {
        const targetTenant = db.tenants.find((t) => t.id === targetAppt.tenantId);
        if (!requestedSection.tenantSlug && targetTenant?.slug) {
          setFocusTenantSlug(targetTenant.slug);
        }
        setHighlightedApptId(targetAppt.id);
        setActiveTab('appointments');
        setFilter('all');
        setEditModalAppt(targetAppt);
        setRescheduleTarget(targetAppt);
        setRescheduleDate(
          upcomingDates.some((d) => d.iso === targetAppt.date)
            ? targetAppt.date
            : upcomingDates[0]?.iso ?? targetAppt.date,
        );
        setRescheduleSlot(null);
        setShowReschedulePicker(false);
        setCustMessageDraft('');
        if (currentUser) {
          onMarkNotificationsRead?.({
            role: 'customer',
            userId: currentUser.id,
            phone: currentUser.phone,
            appointmentId: targetAppt.id,
          });
        }
        scrollToFocusedAppointments(targetAppt.id);
        return;
      }
    }
    if (requestedSection.section === 'appointments') {
      setFilter('all');
      if (requestedSection.tenantSlug) {
        scrollToFocusedAppointments();
        return;
      }
    }
    window.setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }, 40);
  }, [requestedSection]);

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
    if (currentUser) {
      onMarkNotificationsRead?.({
        role: 'customer',
        userId: currentUser.id,
        phone: currentUser.phone,
        appointmentId: appt.id,
      });
    }
  };

  const closeEditModal = () => {
    const keepApptId = highlightedApptId ?? editModalAppt?.id;
    const hasFocus = Boolean(focusTenantSlug || highlightedApptId);
    setEditModalAppt(null);
    setRescheduleTarget(null);
    setRescheduleSlot(null);
    setShowReschedulePicker(false);
    if (hasFocus) {
      scrollToFocusedAppointments(keepApptId);
    }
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

  const favoriteIds = useMemo(
    () => new Set(currentUser?.favoriteTenantIds ?? []),
    [currentUser?.favoriteTenantIds],
  );

  const quickAccessTenants = useMemo(() => {
    if (!currentUser) return [];
    const seen = new Set<string>();
    const list: { tenant: Tenant; isFavorite: boolean }[] = [];
    for (const id of currentUser.favoriteTenantIds ?? []) {
      const t = db.tenants.find((item) => item.id === id && item.isActive);
      if (t && !seen.has(t.id)) {
        seen.add(t.id);
        list.push({ tenant: t, isFavorite: true });
      }
    }
    for (const appt of myAppointments) {
      if (seen.has(appt.tenantId)) continue;
      const t = db.tenants.find((item) => item.id === appt.tenantId && item.isActive);
      if (t) {
        seen.add(t.id);
        list.push({ tenant: t, isFavorite: false });
      }
      if (list.length >= 8) break;
    }
    return list;
  }, [currentUser, db.tenants, myAppointments]);

  const customerUnreadAlerts = useMemo(() => {
    if (!currentUser) return [];
    return db.notifications
      .filter(
        (n) =>
          n.recipientRole === 'customer' &&
          n.isRead === false &&
          (n.recipientUserId === currentUser.id ||
            (Boolean(currentUser.phone) && n.recipientPhone === currentUser.phone)),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db.notifications, currentUser]);

  const unreadApptIds = useMemo(
    () => new Set(customerUnreadAlerts.map((n) => n.appointmentId)),
    [customerUnreadAlerts],
  );

  const focusTenantObj = useMemo(
    () =>
      focusTenantSlug
        ? db.tenants.find((t) => t.slug === focusTenantSlug) ?? null
        : null,
    [db.tenants, focusTenantSlug],
  );

  const filtered = useMemo(() => {
    return myAppointments.filter((a) => {
      if (focusTenantObj && a.tenantId !== focusTenantObj.id) return false;
      if (filter === 'active') return a.status === 'confirmed' || a.status === 'pending' || a.status === 'pending_payment';
      if (filter === 'unread') return unreadApptIds.has(a.id);
      if (filter === 'past') return a.status === 'completed' || a.status === 'cancelled';
      return true;
    });
  }, [myAppointments, filter, unreadApptIds, focusTenantObj]);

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

  const userAvatarSrc = currentUser.avatarImage && isSafeImageSrc(currentUser.avatarImage) ? currentUser.avatarImage : '';

  const switchCustomerTab = (next: 'appointments' | 'wallet' | 'passport' | 'favorites' | 'profile') => {
    setActiveTab(next);
    if (typeof window !== 'undefined' && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const customerMenuItems = useMemo(() => {
    const base = [
      {
        id: 'appointments' as const,
        label: 'نوبت‌های من',
        icon: CalendarDays,
        badge: customerUnreadAlerts.length > 0 ? customerUnreadAlerts.length : undefined,
      },
      {
        id: 'wallet' as const,
        label: 'کیف پول',
        icon: Wallet,
        badge: undefined,
      },
      {
        id: 'passport' as const,
        label: 'پاسپورت و انتظار',
        icon: IdCard,
        badge: (() => {
          const notified = myWaitlist.filter((w) => w.status === 'notified').length;
          return notified > 0 ? notified : undefined;
        })(),
      },
      {
        id: 'favorites' as const,
        label: 'محبوب‌ها',
        icon: Heart,
        badge: undefined,
      },
      {
        id: 'profile' as const,
        label: 'پروفایل',
        icon: UserRound,
        badge: undefined,
      },
    ];
    const LEGACY_SHORT_LABELS: Record<string, string> = {
      'نوبت‌ها و رزروهای من': 'نوبت‌های من',
      'علاقه‌مندی‌ها و دسترسی سریع': 'محبوب‌ها',
      'پروفایل شخصی من': 'پروفایل',
      'پروفایل شخصی': 'پروفایل',
    };
    const cfgItems = db.siteConfig?.panelMenus?.customer?.items;
    if (!cfgItems || cfgItems.length === 0) return base;
    const cfgMap = new Map(cfgItems.map((i) => [i.id, i]));
    const visible = base
      .filter((item) => cfgMap.get(item.id)?.visible !== false)
      .map((item) => {
        const cfg = cfgMap.get(item.id);
        const rawLabel = cfg?.label?.trim();
        const label = rawLabel ? LEGACY_SHORT_LABELS[rawLabel] ?? rawLabel : item.label;
        return cfg ? { ...item, label, _order: cfg.order } : { ...item, _order: 99 };
      })
      .sort((a, b) => a._order - b._order);
    return visible.length > 0 ? visible : base;
  }, [customerUnreadAlerts.length, db.siteConfig?.panelMenus?.customer?.items, myWaitlist]);

  const customerTabIds = useMemo(
    () => customerMenuItems.map((m) => m.id),
    [customerMenuItems],
  );
  const { swipeHandlers, swipeContainerStyle } = usePanelSwipe({
    parentTabs: customerTabIds,
    activeParentTab: activeTab,
    onChangeParentTab: switchCustomerTab,
    activeSubTabs: activeTab === 'appointments' ? (['all', 'active', 'unread', 'past'] as const) : undefined,
    activeSubTab: activeTab === 'appointments' ? filter : undefined,
    onChangeSubTab: activeTab === 'appointments' ? setFilter : undefined,
    disabled: Boolean(editModalAppt || reviewTarget || confirmDialog),
  });

  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-9 space-y-6"
      {...swipeHandlers}
    >
      {/* Unified sticky mobile / inline desktop tab switcher (opaque + z-40 so wallet cards never overlap) */}
      <div
        data-sticky-panel-nav="true"
        className="sticky top-16 sm:top-[72px] lg:static z-40 -mx-4 sm:-mx-6 lg:mx-0 px-4 sm:px-6 lg:px-0 py-2 lg:py-0 bg-[var(--kk-bg-light)] dark:bg-[var(--kk-bg-dark)] lg:bg-transparent lg:dark:bg-transparent border-b border-slate-300/70 dark:border-slate-700/80 lg:border-b-0 overflow-x-clip shadow-xs lg:shadow-none"
      >
        <div
          data-swipe-ignore="true"
          role="tablist"
          aria-label="بخش‌های پنل مشتری"
          className="flex w-full lg:w-fit items-center gap-1 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-x-auto kk-scrollbar-none"
        >
          {customerMenuItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchCustomerTab(item.id)}
                className={`flex-auto lg:flex-initial min-h-[40px] px-2.5 sm:px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black font-mono-num inline-flex items-center justify-center kk-badge-pop">
                    {toPersianDigits(item.badge)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {/* Subtle mobile-only swipe progress dots (strictly hidden on desktop) */}
        <div className="block lg:hidden pt-1.5 pb-0.5" aria-hidden="true">
          <div className="flex items-center justify-center gap-1">
            {customerTabIds.map((id) => (
              <span
                key={id}
                className={`h-1 rounded-full transition-all duration-200 ${
                  activeTab === id
                    ? 'w-4 bg-teal-700 dark:bg-blue-400'
                    : 'w-1 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-clip">
      <div style={swipeContainerStyle} className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3.5 min-w-0">
          {userAvatarSrc ? (
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
              <SafeImage
                src={userAvatarSrc}
                alt={currentUser.name}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-teal-700/12 dark:bg-blue-500/15 border border-teal-700/30 dark:border-blue-400/35 text-teal-800 dark:text-blue-300 flex items-center justify-center text-lg font-extrabold shrink-0">
              {currentUser.name.trim().slice(0, 1) || 'ک'}
            </div>
          )}
          <div className="space-y-0.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
              {activeTab === 'profile'
                ? 'پروفایل شخصی من'
                : activeTab === 'favorites'
                  ? 'کسب‌وکارهای محبوب من'
                  : activeTab === 'wallet'
                    ? 'کیف پول و رزرو سریع'
                    : activeTab === 'passport'
                      ? 'پاسپورت خدمت و لیست انتظار'
                      : 'نوبت‌های من'}
            </h1>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 break-words">
              {currentUser.name} · <span className="font-mono-num">{toPersianDigits(currentUser.phone)}</span>
              {currentUser.city ? ` · ${currentUser.city}` : ''}
              {currentUser.email ? ` · ${currentUser.email}` : ''}
            </p>
          </div>
        </div>
        {activeTab !== 'profile' && (
          <button
            type="button"
            onClick={() => switchCustomerTab('profile')}
            className="self-start sm:self-center rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <UserRound className="w-3.5 h-3.5" />
            <span>ویرایش پروفایل شخصی</span>
          </button>
        )}
      </div>

      {activeTab === 'appointments' && customerUnreadAlerts.length > 0 && (
        <section
          aria-label="پیام‌ها و تغییرات جدید نوبت‌ها"
          className="rounded-2xl border border-rose-300/80 dark:border-rose-800/70 bg-rose-50/85 dark:bg-rose-950/35 p-4 space-y-2.5 kk-heading-enter"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 kk-badge-pop">
                <BellRing className="w-4 h-4" />
              </span>
              <h2 className="text-xs sm:text-sm font-extrabold text-rose-950 dark:text-rose-100">
                {toPersianDigits(customerUnreadAlerts.length)} به‌روزرسانی یا پیام جدید درباره نوبت‌های شما
              </h2>
            </div>
            {onMarkNotificationsRead && (
              <button
                type="button"
                onClick={() =>
                  onMarkNotificationsRead({
                    role: 'customer',
                    userId: currentUser.id,
                    phone: currentUser.phone,
                  })
                }
                className="min-h-[32px] rounded-lg border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-slate-900/70 px-2.5 py-1 text-[11px] font-bold text-rose-800 dark:text-rose-200 cursor-pointer"
              >
                همه خوانده شد
              </button>
            )}
          </div>
          <div className="divide-y divide-rose-200/70 dark:divide-rose-900/60">
            {customerUnreadAlerts.slice(0, 3).map((alert) => {
              const targetAppt = db.appointments.find((a) => a.id === alert.appointmentId);
              return (
                <div
                  key={alert.id}
                  className="py-2 first:pt-0.5 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <p className="text-rose-900 dark:text-rose-100 leading-5 flex-1 min-w-[200px]">
                    <span className="font-bold ml-1.5">
                      {alert.type === 'manager_message' ? 'پیام مدیر:' : 'تغییر وضعیت:'}
                    </span>
                    {alert.message}
                  </p>
                  {targetAppt && (
                    <button
                      type="button"
                      onClick={() => openEditModal(targetAppt)}
                      className="min-h-[30px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer shrink-0 kk-press"
                    >
                      مشاهده
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'profile' && (
        <Suspense
          fallback={
            <div className="kk-surface rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              در حال بارگذاری اطلاعات حساب...
            </div>
          }
        >
          <CustomerProfileTab
            currentUser={currentUser}
            onUpdateProfile={onUpdateProfile}
          />
        </Suspense>
      )}

      {/* Quick-Book Favorite & Recent Businesses Tab */}
      {activeTab === 'favorites' && (
        <Suspense
          fallback={
            <div className="kk-surface rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              در حال بارگذاری فهرست محبوب‌ها...
            </div>
          }
        >
          <CustomerFavoritesTab
            quickAccessTenants={quickAccessTenants}
            categories={db.categories}
            favoriteIds={favoriteIds}
            onOpenTenant={onOpenTenant}
            onToggleFavoriteTenant={onToggleFavoriteTenant}
          />
        </Suspense>
      )}

      {/* Wallet & Repeat Booking Tab */}
      {activeTab === 'wallet' && (
        <div className="space-y-4 kk-tab-panel-enter">
          <Suspense fallback={<div className="kk-surface rounded-2xl h-32 animate-pulse" />}>
            <CustomerWalletAndRepeatCard
              db={db}
              currentUser={currentUser}
              onRepeatBooking={(payload) => {
                if (onRepeatBooking) {
                  onRepeatBooking(payload);
                } else {
                  onOpenTenant(payload.tenantSlug);
                }
              }}
            />
          </Suspense>
        </div>
      )}

      {/* Service Passport & Waitlist Requests Tab */}
      {activeTab === 'passport' && (
        <div className="space-y-4 kk-tab-panel-enter">
          <div
            role="tablist"
            aria-label="زیربخش‌های پاسپورت خدمات و لیست انتظار"
            className="kk-surface rounded-2xl p-1.5 inline-flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={passportSubTab === 'passport'}
              onClick={() => setPassportSubTab('passport')}
              className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                passportSubTab === 'passport'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              سوابق و پاسپورت خدمات
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={passportSubTab === 'waitlist'}
              onClick={() => setPassportSubTab('waitlist')}
              className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                passportSubTab === 'waitlist'
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>لیست انتظار من</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold font-mono-num ${
                  passportSubTab === 'waitlist'
                    ? 'bg-slate-950/25 text-white'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {toPersianDigits(myWaitlist.length)}
              </span>
            </button>
          </div>

          {passportSubTab === 'passport' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-32 animate-pulse" />}>
              <CustomerServicePassportCard db={db} currentUser={currentUser} />
            </Suspense>
          )}

          {passportSubTab === 'waitlist' && (
            <section aria-label="درخواست‌های لیست انتظار من" className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                <BellRing className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>درخواست‌های لیست انتظار من ({toPersianDigits(myWaitlist.length)})</span>
              </div>
              {myWaitlist.length === 0 ? (
                <div className="kk-surface rounded-2xl p-6 text-center text-xs leading-6 text-slate-600 dark:text-slate-400">
                  در حال حاضر در لیست انتظار هیچ کسب‌وکاری ثبت نشده‌اید. هرگاه نوبت‌های یک بازه پر باشد، می‌توانید از صفحه همان مجموعه درخواست اطلاع‌رسانی ثبت کنید.
                </div>
              ) : (
                <div className="kk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                  {myWaitlist.map((item) => {
                    const t = db.tenants.find((tn) => tn.id === item.tenantId);
                    const remainingMin = item.status === 'notified' ? getWaitlistRemainingMinutes(item.offerExpiresAt) : null;
                    return (
                      <div
                        key={item.id}
                        className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-900 dark:text-slate-100 break-words">
                            {t?.name ?? 'کسب‌وکار'} · {item.serviceName}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400">
                            {formatJalaliDate(item.date)} · ساعت <span className="font-mono-num">{toPersianDigits(item.desiredTime)}</span>
                          </div>
                          {item.status === 'notified' && remainingMin !== null && remainingMin > 0 && (
                            <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              مهلت رزرو سریع: {toPersianDigits(remainingMin)} دقیقه دیگر
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.status === 'notified' ? (
                            <>
                              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                نوبت خالی شد!
                              </span>
                              {t && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onRepeatBooking) {
                                      onRepeatBooking({ tenantSlug: t.slug, serviceId: item.serviceId });
                                    } else {
                                      onOpenTenant(t.slug);
                                    }
                                  }}
                                  className="rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 font-bold cursor-pointer whitespace-nowrap"
                                >
                                  رزرو سریع
                                </button>
                              )}
                            </>
                          ) : item.status === 'expired' ? (
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              مهلت به پایان رسید
                            </span>
                          ) : item.status === 'booked' ? (
                            <span className="font-semibold text-teal-700 dark:text-blue-300">
                              رزرو شده
                            </span>
                          ) : (
                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                              در انتظار آزاد شدن ساعت
                            </span>
                          )}
                          {onLeaveWaitlist && (item.status === 'waiting' || item.status === 'notified') && (
                            <button
                              type="button"
                              onClick={() => onLeaveWaitlist(item.id)}
                              className="rounded-lg border border-rose-300/80 dark:border-rose-800 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/35 cursor-pointer whitespace-nowrap"
                            >
                              {item.status === 'notified' ? 'واگذاری به نفر بعدی' : 'انصراف از لیست'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
      <div className="space-y-5 kk-tab-panel-enter">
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
          {
            label: 'لیست انتظار',
            value: myWaitlist.length,
            onClick: () => switchCustomerTab('passport'),
          },
        ].map((stat) =>
          stat.onClick ? (
            <button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              className="kk-surface rounded-xl p-3.5 sm:p-4 space-y-1 text-right hover:border-teal-600/50 dark:hover:border-blue-400/50 transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                {stat.label}
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(stat.value)}
              </div>
            </button>
          ) : (
            <div key={stat.label} className="kk-surface rounded-xl p-3.5 sm:p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {stat.label}
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(stat.value)}
              </div>
            </div>
          ),
        )}
      </div>

      {/* Stacked Wallet Deck for 2+ active/upcoming bookings */}
      {(() => {
        const upcomingActive = myAppointments.filter(
          (a) =>
            a.status === 'confirmed' ||
            a.status === 'pending' ||
            a.status === 'pending_payment',
        );
        return upcomingActive.length >= 2 ? (
          <StackedWalletDeck
            appointments={upcomingActive}
            tenants={db.tenants}
            onOpenDetail={openEditModal}
          />
        ) : null;
      })()}

      {/* Filter tabs */}
      <div
        id="kk-customer-appointments"
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 scroll-mt-36 lg:scroll-mt-24 max-w-full"
      >
        {(
          [
            { id: 'all', label: 'همه نوبت‌ها' },
            { id: 'active', label: 'فعال و پیش‌رو' },
            { id: 'unread', label: 'پیام‌دار / جدید' },
            { id: 'past', label: 'تکمیل یا لغوشده' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            {tab.id === 'unread' && unreadApptIds.size > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black font-mono-num inline-flex items-center justify-center kk-badge-pop">
                {toPersianDigits(unreadApptIds.size)}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Focused tenant deep-link banner */}
      {focusTenantObj && (
        <div
          id="kk-focused-tenant-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-600/35 dark:border-blue-400/35 bg-teal-50/75 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs scroll-mt-44 lg:scroll-mt-24"
        >
          <span className="font-bold text-slate-800 dark:text-slate-100">
            نمایش نوبت‌های <span className="text-teal-800 dark:text-blue-300">{focusTenantObj.name}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              playUiSound('switch');
              setFocusTenantSlug(null);
              setHighlightedApptId(null);
              onClearFocus?.();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <X className="w-3 h-3" />
            <span>نمایش همه نوبت‌ها</span>
          </button>
        </div>
      )}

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
          <div className="grid grid-cols-2 gap-2.5 md:hidden kk-stagger">
            {filtered.map((appt) => {
              const tenant = db.tenants.find((t) => t.id === appt.tenantId);
              const cat = tenant ? db.categories.find((c) => c.id === tenant.categoryId) : undefined;
              const accentHex = resolveTenantAccentHex(
                tenant?.accentOverride,
                tenant?.themePresetOverride,
                cat?.themePreset,
              );
              const statusMeta = getAppointmentStatusMeta(appt.status as AppointmentStatus);
              const hasUnread = unreadApptIds.has(appt.id);

              return (
                <article
                  key={`mob-${appt.id}`}
                  id={`kk-cust-appt-${appt.id}`}
                  className={`kk-surface rounded-xl overflow-hidden flex flex-col justify-between text-xs relative scroll-mt-44 lg:scroll-mt-28 ${
                    highlightedApptId === appt.id ? 'ring-2 ring-teal-600 dark:ring-blue-400' : ''
                  }`}
                  style={{ borderTopWidth: '3px', borderTopColor: accentHex }}
                >
                  {hasUnread && (
                    <span className="absolute top-2 left-11 inline-flex items-center rounded-md bg-rose-600 text-white px-1.5 py-0.5 text-[9px] font-extrabold kk-badge-pop">
                      جدید
                    </span>
                  )}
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
                      <div className="font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                        {tenant?.name ?? 'کسب‌وکار'}
                      </div>
                      <div className="text-[11px] leading-4 text-slate-500 dark:text-slate-400 break-words">
                        {appt.serviceName}
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-100/80 dark:bg-slate-800/70 px-2 py-1.5 text-center">
                      <div className="text-[11px] font-black leading-4 text-slate-900 dark:text-slate-50 break-words">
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
                    <span className={`text-[10px] font-bold leading-4 break-words ${statusMeta.className}`}>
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
          <div className="hidden md:grid grid-cols-1 lg:grid-cols-2 gap-4 kk-stagger">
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
              const hasUnread = unreadApptIds.has(appt.id);
              const canExportCalendar = Boolean(
                tenant && hasFeature(db, tenant, 'offline_calendar') && appt.status !== 'cancelled',
              );

              return (
                <article
                  key={appt.id}
                  id={`kk-cust-appt-desk-${appt.id}`}
                  className={`kk-surface rounded-2xl overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5 scroll-mt-44 lg:scroll-mt-28 ${
                    highlightedApptId === appt.id ? 'ring-2 ring-teal-600 dark:ring-blue-400' : ''
                  }`}
                  style={{ borderRightWidth: '4px', borderRightColor: accentHex }}
                >
                  <div className="p-4 sm:p-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <TenantThumb tenant={tenant} accentHex={accentHex} size="lg" />
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="text-base font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                            {tenant?.name ?? 'کسب‌وکار'}
                          </h3>
                          {hasUnread && (
                            <span className="inline-flex items-center rounded-md bg-rose-600 text-white px-2 py-0.5 text-[10px] font-extrabold shrink-0 kk-badge-pop">
                              پیام جدید
                            </span>
                          )}
                        </div>
                        <div className="text-xs leading-5 text-slate-600 dark:text-slate-300 break-words">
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
                        {appt.depositAmount !== undefined &&
                          appt.depositAmount > 0 &&
                          (appt.remainingAmount ?? 0) > 0 && (
                            <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300 tabular-nums">
                              بیعانه: {formatPersianPrice(appt.depositAmount)} · باقی‌مانده در محل:{' '}
                              {formatPersianPrice(appt.remainingAmount ?? 0)}
                            </div>
                          )}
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
      </div>
      )}
      </div>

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
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs kk-modal-backdrop"
            onClick={() => {
              playUiSound('close');
              closeEditModal();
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
                  <TenantThumb tenant={tenant} accentHex={accentHex} size="md" />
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
                    closeEditModal();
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
                  onClick={() => handleCopyCode(appt.id, appt.trackingCode)}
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

              {(appt.depositAmount !== undefined && appt.depositAmount > 0 && (appt.remainingAmount ?? 0) > 0) ||
              formatPolicyShortSummary(appt) ? (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                  {appt.depositAmount !== undefined &&
                    appt.depositAmount > 0 &&
                    (appt.remainingAmount ?? 0) > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                        <span className="text-slate-600 dark:text-slate-300">
                          بیعانه پرداخت‌شده: <strong className="text-emerald-700 dark:text-emerald-400">{formatPersianPrice(appt.depositAmount)}</strong>
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          باقی‌مانده در محل: <strong className="text-slate-900 dark:text-slate-100">{formatPersianPrice(appt.remainingAmount ?? 0)}</strong>
                        </span>
                      </div>
                    )}
                  {formatPolicyShortSummary(appt) && (
                    <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                      {formatPolicyShortSummary(appt)}
                    </div>
                  )}
                </div>
              ) : null}

              {/* Two-way messages & status history thread */}
              {(() => {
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
                if (apptUpdates.length === 0 && !onSendAppointmentMessage) return null;
                return (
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
                );
              })()}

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
                    <Star className="w-4 h-4 fill-amber-500 text-amber-600 dark:text-amber-400" />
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
                    onClick={() => {
                      const paidAmt =
                        appt.paymentStatus === 'paid'
                          ? (appt.depositAmount && appt.depositAmount > 0 ? appt.depositAmount : appt.price)
                          : 0;
                      const evalResult = evaluateCancellationPolicy({
                        date: appt.date,
                        startTime: appt.startTime,
                        freeCancelHours: appt.freeCancelHours,
                        noShowPenaltyPercent: appt.noShowPenaltyPercent,
                        paidAmount: paidAmt,
                        price: appt.price,
                      });
                      setConfirmDialog({
                        title: 'لغو نوبت ثبت‌شده',
                        message: `آیا از لغو نوبت «${appt.serviceName}» در ${tenant?.name ?? 'این کسب‌وکار'} مطمئن هستید؟ ${evalResult.summaryText}`,
                        confirmLabel: 'بله، لغو نوبت',
                        tone: 'danger',
                        onConfirm: () => {
                          onCancelAppointment(appt.id);
                          closeEditModal();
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
                  onClick={closeEditModal}
                  className="min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  بستن
                </button>
              </div>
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
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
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
                      ? 'fill-amber-500 text-amber-600 dark:text-amber-400'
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

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
      </div>
    </div>
  );
});
