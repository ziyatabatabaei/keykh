import { CSSProperties, Fragment, ReactNode, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Globe,
  Info,
  Instagram,
  List,
  MapPin,
  MessageSquareText,
  Navigation,
  Phone,
  QrCode,
  ShieldAlert,
  Lock,
  Star,
  UserRound,
  X,
} from 'lucide-react';
import {
  Appointment,
  KeyKhalieDatabase,
  ProfileSectionKey,
  ServiceItem,
  User,
} from '@/src/types/contracts';
import { normalizeProfileSectionOrder } from '@/src/lib/profileLayout';
import { CATEGORY_THEMES } from '@/src/lib/themes';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getPlanUsage, hasFeature } from '@/src/lib/access';
import { getTenantBookingResources, getTenantRatingSummary, validateReviewInput } from '@/src/lib/reviews';
import { getCategoryTerms } from '@/src/lib/terminology';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { PersianCalendarPicker } from '@/src/components/PersianCalendarPicker';
import { CafeFloorPlanPicker } from '@/src/components/CafeFloorPlanPicker';
import {
  CategoryActionIcon,
  CategoryAmbientBackdrop,
  CategoryBoxCornerDecor,
  CategoryHeadingBadge,
} from '@/src/components/CategoryAmbientDecor';
import { PWAInstallButton } from '@/src/components/PWAInstallButton';
import { TenantQrPosterCard } from '@/src/components/TenantQrPosterCard';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import {
  applyTenantPwaHead,
  buildTenantManifest,
  cacheTenantManifestResponse,
} from '@/src/lib/tenantPwa';
import {
  getContrastTextForHex,
  getSafeHeroPalette,
  hexToRgba,
  normalizeInstagramHandle,
  resolveTenantAccentHex,
} from '@/src/lib/categoryDecor';

interface TenantProfileViewProps {
  db: KeyKhalieDatabase;
  tenantSlug: string;
  currentUser: User | null;
  onBack: () => void;
  onRequireAuth: (message: string) => void;
  onCreateAppointment: (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
    staffName?: string;
    note?: string;
    paidOnline: boolean;
  }) => Appointment | null;
  onJoinWaitlist: (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    desiredTime: string;
  }) => boolean;
  onSubmitReview?: (payload: {
    tenantId: string;
    appointmentId?: string;
    rating: number;
    comment: string;
  }) => boolean;
}

export function TenantProfileView({
  db,
  tenantSlug,
  currentUser,
  onBack,
  onRequireAuth,
  onCreateAppointment,
  onJoinWaitlist,
  onSubmitReview,
}: TenantProfileViewProps) {
  const tenant = useMemo(
    () => db.tenants.find((t) => t.slug === tenantSlug),
    [db.tenants, tenantSlug],
  );
  const category = useMemo(
    () => db.categories.find((c) => c.id === tenant?.categoryId),
    [db.categories, tenant],
  );
  const services = useMemo(
    () =>
      tenant
        ? db.services.filter((s) => s.tenantId === tenant.id && s.isActive)
        : [],
    [db.services, tenant],
  );
  const gallery = useMemo(
    () =>
      tenant
        ? db.gallery.filter((g) => g.tenantId === tenant.id && g.isVisible)
        : [],
    [db.gallery, tenant],
  );
  const tenantReviews = useMemo(
    () =>
      tenant
        ? (db.reviews ?? []).filter((r) => r.tenantId === tenant.id)
        : [],
    [db.reviews, tenant],
  );

  const upcomingDates = useMemo(() => getUpcomingDates(14), []);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [selectedSlot, setSelectedSlot] = useState<{ startTime: string; endTime: string } | null>(
    null,
  );
  const [selectedResourceId, setSelectedResourceId] = useState<string>('');
  const [waitlistSlotTime, setWaitlistSlotTime] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [paymentStep, setPaymentStep] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showAllServicesMobile, setShowAllServicesMobile] = useState(false);
  const [showCalendarView, setShowCalendarView] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const handleCopyTracking = (code: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedTracking(true);
        window.setTimeout(() => setCopiedTracking(false), 1800);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    setSelectedServiceId(services[0]?.id ?? '');
    setSelectedSlot(null);
    setSelectedResourceId('');
    setWaitlistSlotTime(null);
    setPaymentStep(false);
    setPaymentError('');
    setConfirmedAppointment(null);
    setShowAllServicesMobile(false);
  }, [tenantSlug, services.length]);

  useEffect(() => {
    if (!tenant) return;
    return applyTenantPwaHead({
      tenant,
      categoryName: category?.name,
      fallbackPreset: category?.themePreset,
    });
  }, [tenant, category?.name, category?.themePreset]);

  if (!tenant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          صفحه کسب‌وکار پیدا نشد
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          آدرس ساب‌دامین درخواست‌شده در سیستم ثبت نشده است.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-semibold cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به لیست کسب‌وکارها</span>
        </button>
      </div>
    );
  }

  const presetId = tenant.themePresetOverride ?? category?.themePreset ?? 'neutral';
  const themeTokens = CATEGORY_THEMES[presetId] ?? CATEGORY_THEMES.neutral;
  const resolvedAccentHex = resolveTenantAccentHex(
    tenant.accentOverride,
    tenant.themePresetOverride,
    category?.themePreset,
  );
  const resolvedAccentTextHex = getContrastTextForHex(resolvedAccentHex);
  const accentBtnStyle = {
    backgroundColor: resolvedAccentHex,
    color: resolvedAccentTextHex,
    borderColor: resolvedAccentHex,
  };
  const softThemeBtnStyle = {
    backgroundColor: hexToRgba(resolvedAccentHex, 0.1),
    borderColor: hexToRgba(resolvedAccentHex, 0.42),
    color: resolvedAccentHex,
  };
  const heroPalette = getSafeHeroPalette(tenant.heroBgColor, resolvedAccentHex);
  const instagramHandle = normalizeInstagramHandle(tenant.instagram);
  const tenantCssVars = { '--kk-tenant-accent': resolvedAccentHex } as CSSProperties;
  const showPrices = hasFeature(db, tenant, 'show_prices');
  const showGalleryFeature = hasFeature(db, tenant, 'gallery_portfolio');
  const showDirectContact = hasFeature(db, tenant, 'direct_contact');
  const onlinePaymentEnabled = hasFeature(db, tenant, 'online_payment');
  const specialistPickerEnabled = hasFeature(db, tenant, 'specialist_picker');
  const waitlistEnabled = hasFeature(db, tenant, 'waitlist_alert');
  const smsReminderEnabled = hasFeature(db, tenant, 'sms_reminder');
  const qrPosterEnabled = hasFeature(db, tenant, 'qr_poster');
  const offlineCalendarEnabled = hasFeature(db, tenant, 'offline_calendar');
  const removeBranding = hasFeature(db, tenant, 'remove_branding');
  const usage = getPlanUsage(db, tenant);

  const terms = getCategoryTerms(category);
  const selectedService = services.find((s) => s.id === selectedServiceId) ?? services[0];
  const bookingResources = getTenantBookingResources(db, tenant, category);
  const hasFloorPlan = Boolean(
    terms.isCafeOrRestaurant ||
      tenant.seatingConfig?.hasIndoor ||
      tenant.seatingConfig?.hasOutdoor ||
      bookingResources.some((r) => r.zone === 'indoor' || r.zone === 'outdoor'),
  );
  const selectedResource =
    specialistPickerEnabled || hasFloorPlan
      ? bookingResources.find((r) => r.id === selectedResourceId)
      : undefined;
  const ratingSummary = getTenantRatingSummary(db.reviews, tenant.id);
  const selectedDateOverride = tenant.dateOverrides?.[selectedDate];
  const isSelectedDateHoliday = selectedDateOverride
    ? !selectedDateOverride.isOpen
    : Boolean(tenant.holidayDates?.includes(selectedDate));
  const isLiveBackend = isWordPressApiEnabled();
  const eligibleCustomerBookings = currentUser
    ? db.appointments.filter(
        (a) =>
          a.tenantId === tenant.id &&
          a.customerId === currentUser.id &&
          a.status !== 'cancelled',
      )
    : [];
  const canReviewDirectly = Boolean(currentUser && eligibleCustomerBookings.length > 0 && onSubmitReview);

  const availableSlots = selectedService
    ? generateAvailableSlots({
        tenant,
        date: selectedDate,
        durationMinutes: selectedService.durationMinutes,
        appointments: db.appointments,
        resources: db.resources,
        resourceId: selectedResource?.id,
        serviceId: selectedService.id,
      })
    : [];

  const handleDirectReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    if (!currentUser) {
      onRequireAuth(`برای ثبت نظر درباره ${tenant.name} وارد حساب کاربری خود شوید.`);
      return;
    }
    if (!onSubmitReview || eligibleCustomerBookings.length === 0) {
      setReviewError(terms.requireBookingForReview);
      return;
    }
    const err = validateReviewInput(reviewRating, reviewComment);
    if (err) {
      setReviewError(err);
      return;
    }
    const latestBooking = [...eligibleCustomerBookings].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )[0];
    const ok = onSubmitReview({
      tenantId: tenant.id,
      appointmentId: latestBooking?.id,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    if (ok) {
      setReviewComment('');
      setReviewRating(5);
      setReviewSuccess(true);
    }
  };

  const handleContinueBooking = () => {
    setPaymentError('');
    if (!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot) {
      return;
    }
    if (!currentUser) {
      onRequireAuth(`برای ثبت نهایی ${terms.noun} لازم است وارد حساب کاربری خود شوید یا ثبت‌نام کنید.`);
      return;
    }
    if (onlinePaymentEnabled && selectedService.price > 0) {
      setPaymentStep(true);
      return;
    }
    const created = onCreateAppointment({
      tenantId: tenant.id,
      service: selectedService,
      date: selectedDate,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
      resourceId: selectedResource?.id,
      resourceName: selectedResource?.name,
      staffName: selectedResource?.name,
      note: note.trim() || undefined,
      paidOnline: false,
    });
    if (created) {
      setConfirmedAppointment(created);
      setSelectedSlot(null);
      setWaitlistSlotTime(null);
      setNote('');
    }
  };

  const handleSimulatedPayment = (outcome: 'success' | 'fail' | 'cancel') => {
    if (!selectedService || !selectedSlot) return;
    if (outcome === 'cancel') {
      setPaymentStep(false);
      setPaymentError('پرداخت توسط کاربر لغو شد. زمان انتخاب‌شده همچنان آزاد است.');
      return;
    }
    if (outcome === 'fail') {
      setPaymentError('تراکنش پرداخت ناموفق بود. لطفاً دوباره تلاش کنید.');
      return;
    }
    const created = onCreateAppointment({
      tenantId: tenant.id,
      service: selectedService,
      date: selectedDate,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
      resourceId: selectedResource?.id,
      resourceName: selectedResource?.name,
      staffName: selectedResource?.name,
      note: note.trim() || undefined,
      paidOnline: true,
    });
    if (created) {
      setPaymentStep(false);
      setPaymentError('');
      setConfirmedAppointment(created);
      setSelectedSlot(null);
      setWaitlistSlotTime(null);
      setNote('');
    }
  };

  return (
    <div
      style={tenantCssVars}
      className={`bg-gradient-to-b ${themeTokens.surfaceTint} to-transparent`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 lg:pb-10 space-y-8 sm:space-y-10">
        {/* Simulated subdomain address bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به کسب‌وکارها</span>
          </button>

          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300">
            <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: resolvedAccentHex }} />
            <span className="font-mono-num" dir="ltr">
              /business/{tenant.slug} · {tenant.slug}.keykhalie.ir
            </span>
          </div>
        </div>

        {/* Social-Media-Style Cover Banner + Overlapping Logo + Unified Profile Box */}
        <section
          className="kk-surface relative rounded-2xl sm:rounded-3xl overflow-hidden"
          style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
        >
          {/* Mobile-only prominent top bar for QR & Install App buttons above cover image */}
          <div
            className="sm:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-200/80 dark:border-slate-800/80"
            style={
              heroPalette.isCustomBg
                ? {
                    backgroundColor: heroPalette.bgHex,
                    borderColor: heroPalette.dividerColor,
                  }
                : undefined
            }
          >
            <span
              className="text-[11px] font-bold inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
              style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
            >
              <CategoryActionIcon
                presetId={presetId}
                className="w-3.5 h-3.5 shrink-0"
              />
              <span>{category?.name ?? 'صفحه کسب‌وکار'}</span>
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {qrPosterEnabled && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  aria-label="نمایش کد QR صفحه"
                  style={
                    heroPalette.isCustomBg
                      ? {
                          color: heroPalette.headingColor,
                          borderColor: heroPalette.dividerColor,
                          backgroundColor: 'rgba(255,255,255,0.08)',
                        }
                      : undefined
                  }
                  className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    heroPalette.isCustomBg
                      ? 'hover:bg-white/15'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 shrink-0" style={{ color: heroPalette.actionLinkColor }} />
                  <span>کد QR</span>
                </button>
              )}
              <PWAInstallButton
                variant="compact"
                appearance="minimal"
                compactLabelText="نصب اپ"
                tenantSlug={tenant.slug}
                appName={tenant.name}
                accentColor={heroPalette.actionLinkColor}
                tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                alwaysVisible
                className={
                  heroPalette.isCustomBg
                    ? 'min-h-[34px] rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 px-2 py-1.5 gap-1'
                    : 'min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1.5 gap-1'
                }
                onPrepareStandaloneInstall={async () => {
                  const manifest = buildTenantManifest({
                    tenant,
                    categoryName: category?.name,
                    fallbackPreset: category?.themePreset,
                    origin: window.location.origin,
                    isDedicatedSubdomain: window.location.hostname
                      .toLowerCase()
                      .startsWith(`${tenant.slug.toLowerCase()}.`),
                  });
                  await cacheTenantManifestResponse(tenant.slug, manifest);
                }}
              />
            </div>
          </div>

          <div className="relative h-44 sm:h-56 lg:h-64 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <SafeImage
              src={tenant.coverImage}
              alt={`نمای محیط و خدمات ${tenant.name} در ${tenant.city}، ${tenant.neighborhood}`}
              className="w-full h-full object-cover"
              fallbackLabel={tenant.name}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent pointer-events-none" />
          </div>

          <div
            className="relative px-4 sm:px-7 pb-5 sm:pb-6"
            style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
          >
            <CategoryAmbientBackdrop presetId={presetId} accentColor={heroPalette.iconColor} />

            {/* Overlapping Avatar Logo + Single-Line Quick Actions */}
            <div className="relative z-10 flex items-end justify-between gap-2 sm:gap-3 -mt-10 sm:-mt-12 mb-3.5">
              <div
                className="w-[72px] h-[72px] sm:w-24 sm:h-24 rounded-2xl overflow-hidden ring-4 shadow-lg bg-white dark:bg-slate-800 shrink-0"
                style={
                  heroPalette.isCustomBg
                    ? ({ '--tw-ring-color': heroPalette.avatarRingColor } as CSSProperties)
                    : undefined
                }
              >
                {tenant.logoImage && isSafeImageSrc(tenant.logoImage) ? (
                  <img
                    src={tenant.logoImage}
                    alt={`لوگو ${tenant.name}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-2xl sm:text-3xl font-black"
                    style={heroPalette.primaryBtn}
                  >
                    {tenant.logoText}
                  </div>
                )}
              </div>

              <div className="hidden sm:flex items-center justify-end gap-1 pb-1 shrink-0">
                {qrPosterEnabled && (
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    aria-label="نمایش کد QR صفحه"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                    className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      heroPalette.isCustomBg
                        ? 'hover:bg-white/15'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <QrCode className="w-4 h-4 shrink-0" style={{ color: heroPalette.actionLinkColor }} />
                    <span className="hidden sm:inline">کد QR</span>
                    <span className="sm:hidden">QR</span>
                  </button>
                )}
                {qrPosterEnabled && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                    style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
                  />
                )}
                <PWAInstallButton
                  variant="compact"
                  appearance="minimal"
                  tenantSlug={tenant.slug}
                  appName={tenant.name}
                  accentColor={heroPalette.actionLinkColor}
                  tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                  alwaysVisible
                  className={heroPalette.isCustomBg ? 'hover:bg-white/15 px-2' : 'px-2'}
                  onPrepareStandaloneInstall={async () => {
                    const manifest = buildTenantManifest({
                      tenant,
                      categoryName: category?.name,
                      fallbackPreset: category?.themePreset,
                      origin: window.location.origin,
                      isDedicatedSubdomain: window.location.hostname
                        .toLowerCase()
                        .startsWith(`${tenant.slug.toLowerCase()}.`),
                    });
                    await cacheTenantManifestResponse(tenant.slug, manifest);
                  }}
                />
              </div>
            </div>

            {/* Unified Name, Meta, Bio & Actions */}
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2.5 min-w-0 max-w-2xl">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <h1
                    className="text-xl sm:text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  >
                    {tenant.name}
                  </h1>
                  {ratingSummary.count > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold tabular-nums ${
                        heroPalette.isDarkBg ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 text-amber-400" />
                      <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
                      <span
                        className="text-slate-600 dark:text-slate-400 font-medium text-xs"
                        style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                      >
                        ({toPersianDigits(ratingSummary.count)})
                      </span>
                    </span>
                  )}
                </div>

                {/* Clean wrap-safe metadata row with clickable Instagram link */}
                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  <span
                    className="inline-flex items-center gap-1.5 whitespace-nowrap"
                    style={{ color: heroPalette.iconColor }}
                  >
                    <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
                    <span>{category?.name ?? 'کسب‌وکار'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    <span>{tenant.city}، {tenant.neighborhood}</span>
                  </span>
                  {instagramHandle && tenant.visibleSections.showContact && showDirectContact && (
                    <a
                      href={`https://instagram.com/${instagramHandle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono-num whitespace-nowrap hover:underline transition-opacity hover:opacity-85"
                      style={{ color: heroPalette.iconColor }}
                      dir="ltr"
                      aria-label={`صفحه اینستاگرام ${tenant.name}`}
                    >
                      <Instagram className="w-3.5 h-3.5 shrink-0" />
                      <span>@{instagramHandle}</span>
                    </a>
                  )}
                </div>

                <p
                  className="text-sm sm:text-[15px] font-semibold leading-6 text-slate-800 dark:text-slate-100"
                  style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
                >
                  {tenant.tagline}
                </p>

                {tenant.visibleSections.showDescription && (
                  <p
                    className="text-[13px] sm:text-sm leading-6 text-slate-700 dark:text-slate-300"
                    style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                  >
                    {tenant.description}
                  </p>
                )}

                {tenant.visibleSections.showContact && showDirectContact ? (
                  <div
                    className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                    style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0" />
                      <span>{tenant.address}</span>
                    </span>
                    {tenant.phone && (
                      <a
                        href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1.5 font-mono-num whitespace-nowrap hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5 opacity-80 shrink-0" />
                        <span>{toPersianDigits(tenant.phone)}</span>
                      </a>
                    )}
                  </div>
                ) : !showDirectContact ? (
                  <div
                    className="inline-flex items-center gap-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400"
                    style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>نمایش مستقیم اطلاعات تماس در پلن فعلی غیرفعال است.</span>
                  </div>
                ) : null}
              </div>

              {/* Auto-contrast primary & contact actions on hero */}
              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:min-w-[230px]">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('kk-booking-panel');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="kk-btn-sweep relative w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold shadow-sm transition-opacity hover:opacity-92 cursor-pointer"
                  style={heroPalette.primaryBtn}
                >
                  <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                  <span>{terms.quickCta}</span>
                </button>

                {tenant.visibleSections.showContact && showDirectContact && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {tenant.phone && (
                      <a
                        href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                        style={heroPalette.secondaryBtn}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-88 transition-opacity"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>تماس</span>
                      </a>
                    )}
                    {typeof tenant.lat === 'number' && typeof tenant.lng === 'number' && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${tenant.lat},${tenant.lng}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={
                          heroPalette.isCustomBg
                            ? heroPalette.secondaryBtn
                            : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                        }
                        className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-88 transition-opacity ${
                          heroPalette.isCustomBg
                            ? ''
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <Navigation
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: heroPalette.isCustomBg ? heroPalette.secondaryBtn.color : resolvedAccentHex }}
                        />
                        <span>مسیریابی</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {!tenant.isActive && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-center gap-3 text-sm text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>این کسب‌وکار در حال حاضر توسط مدیریت پلتفرم غیرفعال شده و امکان ثبت {terms.noun} جدید وجود ندارد.</span>
          </div>
        )}

        {/* Main 2-column content: Services & Booking Wizard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column (in RTL: right column) — Dynamic sections ordered by manager drag-and-drop builder */}
          <div className="lg:col-span-7 space-y-8 sm:space-y-10">
            {normalizeProfileSectionOrder(tenant.profileSectionOrder).map((secKey: ProfileSectionKey): ReactNode => {
              if (secKey === 'services') {
                const mobileHasMore = services.length > 4;
                return (
                  <div key="services" className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <CategoryHeadingBadge presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={0} />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                        لیست {terms.serviceLabel}
                      </h2>
                    </div>

                    {!showPrices && (
                      <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
                        <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>نمایش قیمت خدمات در پلن فعلی این کسب‌وکار غیرفعال است.</span>
                      </div>
                    )}

                    {services.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        هنوز خدمتی برای این کسب‌وکار تعریف نشده است.
                      </div>
                    ) : (
                      <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={2} />
                        <div className="grid grid-cols-1 sm:grid-cols-2">
                          {services.map((service, idx) => {
                            const selected = selectedService?.id === service.id;
                            const hiddenOnMobile =
                              mobileHasMore && !showAllServicesMobile && idx >= 4 && !selected;
                            return (
                              <button
                                key={service.id}
                                type="button"
                                onClick={() => {
                                  setSelectedServiceId(service.id);
                                  setSelectedSlot(null);
                                  setConfirmedAppointment(null);
                                  setPaymentStep(false);
                                }}
                                style={
                                  selected
                                    ? { backgroundColor: hexToRgba(resolvedAccentHex, 0.08) }
                                    : undefined
                                }
                                className={`text-right p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer border-b border-slate-200 dark:border-slate-800 last:border-b-0 sm:odd:border-l ${
                                  hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                                } ${
                                  selected ? '' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <span
                                    aria-hidden="true"
                                    className="mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors"
                                    style={
                                      selected
                                        ? accentBtnStyle
                                        : {
                                            color: resolvedAccentHex,
                                            borderColor: hexToRgba(resolvedAccentHex, 0.24),
                                            backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                                          }
                                    }
                                  >
                                    <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                                  </span>
                                  <div className="space-y-1 min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[13.5px] sm:text-sm font-bold text-slate-900 dark:text-slate-50 leading-snug">
                                        {service.name}
                                      </span>
                                      {selected && (
                                        <span
                                          className="text-[10.5px] font-bold"
                                          style={{ color: resolvedAccentHex }}
                                        >
                                          انتخاب شده
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11.5px] sm:text-xs leading-5 text-slate-600 dark:text-slate-400 line-clamp-1 sm:line-clamp-2">
                                      {service.description}
                                    </p>
                                    {service.durationNote && (
                                      <p className="text-[11px] leading-5 font-medium text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/35 rounded-md px-2 py-0.5 inline-flex items-start gap-1">
                                        <Info className="w-3 h-3 shrink-0 mt-1" />
                                        <span>{service.durationNote}</span>
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 pr-[42px] pt-1 tabular-nums">
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 whitespace-nowrap">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>{toPersianDigits(service.durationMinutes)} دقیقه</span>
                                  </span>
                                  {showPrices ? (
                                    <span
                                      className="text-xs sm:text-[13px] font-extrabold whitespace-nowrap"
                                      style={selected ? { color: resolvedAccentHex } : undefined}
                                    >
                                      {formatPersianPrice(service.price)}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                                      استعلام در محل
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {mobileHasMore && (
                          <button
                            type="button"
                            onClick={() => setShowAllServicesMobile((v) => !v)}
                            className="sm:hidden w-full py-2.5 px-4 border-t border-slate-200 dark:border-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            style={{ color: resolvedAccentHex }}
                          >
                            <span>
                              {showAllServicesMobile
                                ? 'نمایش خلاصه خدمات'
                                : `مشاهده همه ${toPersianDigits(services.length)} خدمت`}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                showAllServicesMobile ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              if (secKey === 'gallery' && tenant.visibleSections.showGallery && showGalleryFeature && gallery.length > 0) {
                return (
                  <div key="gallery" className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <CategoryHeadingBadge presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={1} />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                        نمونه‌کارها و گالری تصاویر
                      </h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      {gallery.map((item) => (
                        <figure
                          key={item.id}
                          className="kk-photo-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                        >
                          <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                            <SafeImage
                              src={item.imageUrl}
                              alt={`${item.title} — نمونه‌کار ${tenant.name}`}
                              className="w-full h-full object-cover"
                              grayscaleHover
                              fallbackLabel={item.title}
                            />
                          </div>
                          <figcaption className="p-3 sm:p-4 space-y-1">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {item.title}
                            </div>
                            <p className="text-[11px] sm:text-xs leading-5 text-slate-500 dark:text-slate-400 line-clamp-2">
                              {item.caption}
                            </p>
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                );
              }

              if (secKey === 'hours' && tenant.visibleSections.showHours) {
                return (
                  <div key="hours" className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <CategoryHeadingBadge presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={2} />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                        ساعات کاری هفتگی
                      </h2>
                    </div>
                    <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                      <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={1} />
                      {tenant.workingDays.map((day) => (
                        <div
                          key={day.dayIndex}
                          className="flex items-center justify-between px-4 sm:px-5 py-3 text-sm"
                        >
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {day.dayName}
                          </span>
                          {day.isOpen ? (
                            <span className="text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                              {toPersianDigits(day.startTime)} – {toPersianDigits(day.endTime)}
                              {day.breakStart && day.breakEnd
                                ? ` · استراحت ${toPersianDigits(day.breakStart)}–${toPersianDigits(day.breakEnd)}`
                                : ''}
                            </span>
                          ) : (
                            <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                              تعطیل
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              if (secKey === 'reviews') {
                return (
                  <div key="reviews" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <CategoryHeadingBadge presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={0} />
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                          امتیاز و نظرات مشتریان تأییدشده
                        </h2>
                      </div>
                      {ratingSummary.count > 0 && (
                        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                          <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            ({toPersianDigits(ratingSummary.count)} نظر)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Direct review form for logged-in customers with at least 1 booking */}
                    {canReviewDirectly ? (
                      <form
                        onSubmit={handleDirectReviewSubmit}
                        className="kk-surface rounded-2xl p-4 sm:p-5 space-y-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                            <MessageSquareText className="w-4 h-4 shrink-0" style={{ color: resolvedAccentHex }} />
                            <span>تجربه خود را از {tenant.name} بنویسید</span>
                          </div>
                          <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="امتیاز از ۱ تا ۵">
                            {[1, 2, 3, 4, 5].map((starValue) => (
                              <button
                                key={starValue}
                                type="button"
                                onClick={() => setReviewRating(starValue)}
                                aria-label={`امتیاز ${toPersianDigits(starValue)} ستاره`}
                                aria-pressed={reviewRating === starValue}
                                className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                              >
                                <Star
                                  className={`w-5 h-5 ${
                                    starValue <= reviewRating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => {
                            setReviewComment(e.target.value);
                            if (reviewError) setReviewError('');
                            if (reviewSuccess) setReviewSuccess(false);
                          }}
                          maxLength={500}
                          placeholder={`نظر کوتاه خود درباره کیفیت خدمات، زمان‌بندی یا برخورد پرسنل ${tenant.name}...`}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none resize-none"
                        />

                        {reviewError && (
                          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{reviewError}</p>
                        )}
                        {reviewSuccess && (
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            نظر شما با موفقیت ثبت و در همین بخش نمایش داده شد.
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            به‌عنوان مشتری دارای {terms.noun} ثبت‌شده نمایش داده می‌شود.
                          </span>
                          <button
                            type="submit"
                            style={accentBtnStyle}
                            className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold hover:opacity-92 transition-opacity cursor-pointer whitespace-nowrap"
                          >
                            <span>ثبت نظر</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                          <span>
                            {currentUser
                              ? terms.requireBookingForReview
                              : `برای ثبت نظر درباره ${tenant.name} وارد حساب شوید (${terms.noun} قبلی لازم است).`}
                          </span>
                        </span>
                        {!currentUser && (
                          <button
                            type="button"
                            onClick={() =>
                              onRequireAuth(`برای ثبت نظر و امتیازدهی درباره ${tenant.name} وارد حساب شوید.`)
                            }
                            style={softThemeBtnStyle}
                            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            <span>ورود به حساب</span>
                          </button>
                        )}
                      </div>
                    )}

                    {tenantReviews.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-xs text-slate-500 dark:text-slate-400">
                        {terms.afterBookingReviewHint}
                      </div>
                    ) : (
                      <div className="kk-surface rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                        {tenantReviews.map((rev) => (
                          <article key={rev.id} className="p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {rev.customerName}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-amber-500">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                      i < rev.rating ? 'fill-amber-500' : 'opacity-25'
                                    }`}
                                  />
                                ))}
                              </span>
                            </div>
                            <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                              {rev.comment}
                            </p>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return <Fragment key={secKey} />;
            })}
          </div>

          {/* Booking Sticky Panel */}
          <aside id="kk-booking-panel" className="lg:col-span-5 lg:sticky lg:top-24 scroll-mt-24">
            <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={0} />
              {confirmedAppointment ? (
                <div className="space-y-5 text-center py-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      {terms.confirmedTitle}
                    </h2>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">کد پیگیری:</span>
                      <span className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
                        {confirmedAppointment.trackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyTracking(confirmedAppointment.trackingCode)}
                        aria-label="کپی کد پیگیری"
                        style={softThemeBtnStyle}
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer hover:opacity-85"
                      >
                        {copiedTracking ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>کپی</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-right space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">خدمت</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {confirmedAppointment.serviceName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">تاریخ</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatJalaliDate(confirmedAppointment.date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">ساعت</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 font-mono-num">
                        {toPersianDigits(confirmedAppointment.startTime)} – {toPersianDigits(confirmedAppointment.endTime)}
                      </span>
                    </div>
                    {(confirmedAppointment.resourceName || confirmedAppointment.staffName) && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">منبع / متخصص</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {confirmedAppointment.resourceName || confirmedAppointment.staffName}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">وضعیت پرداخت</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {confirmedAppointment.paymentStatus === 'paid'
                          ? isLiveBackend
                            ? 'پرداخت آنلاین موفق'
                            : 'پرداخت آنلاین ثبت‌شده (پیش‌نمایش)'
                          : 'پرداخت در محل'}
                      </span>
                    </div>
                  </div>

                  {smsReminderEnabled && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
                      پیامک تایید و یادآور ۲۴ ساعت قبل در صف اعلان‌های سیستم ثبت شد.
                    </p>
                  )}

                  {offlineCalendarEnabled && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadAppointmentIcs({
                          appointment: confirmedAppointment,
                          tenant,
                        })
                      }
                      style={accentBtnStyle}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs sm:text-sm font-bold transition-opacity hover:opacity-90 cursor-pointer"
                    >
                      <CalendarPlus className="w-4 h-4 shrink-0" />
                      <span>ذخیره آفلاین در تقویم (.ics)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmedAppointment(null)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {terms.bookAnotherLabel}
                  </button>
                </div>
              ) : paymentStep && selectedService && selectedSlot ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-slate-50">
                    <CreditCard className="w-5 h-5 shrink-0" style={{ color: resolvedAccentHex }} />
                    <h2 className="text-lg font-bold">
                      {isLiveBackend ? `پرداخت آنلاین ${terms.noun}` : 'پیش‌پرداخت آنلاین (شبیه‌ساز پیش‌نمایش)'}
                    </h2>
                  </div>

                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                    این کسب‌وکار در پلن خود پیش‌پرداخت آنلاین را فعال دارد.
                    {isLiveBackend
                      ? ' وضعیت پرداخت تراکنش را تایید کنید:'
                      : ' در محیط پیش‌نمایش، یکی از وضعیت‌های زیر را برای شبیه‌سازی نتیجه درگاه انتخاب کنید:'}
                  </p>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">خدمت</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {selectedService.name}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">زمان</span>
                      <span className="font-mono-num text-slate-900 dark:text-slate-100">
                        {toPersianDigits(selectedSlot.startTime)} · {formatJalaliDate(selectedDate)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">
                        مبلغ قابل پرداخت
                      </span>
                      <span className="font-bold tabular-nums" style={{ color: resolvedAccentHex }}>
                        {formatPersianPrice(selectedService.price)}
                      </span>
                    </div>
                  </div>

                  {paymentError && (
                    <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3 text-xs text-rose-700 dark:text-rose-300">
                      {paymentError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => handleSimulatedPayment('success')}
                      className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      شبیه‌سازی پرداخت موفق
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSimulatedPayment('fail')}
                      className="w-full rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      شبیه‌سازی خطا در پرداخت
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSimulatedPayment('cancel')}
                      className="w-full rounded-lg py-2 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      انصراف و بازگشت
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                      {terms.bookingVerb}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedService
                        ? `${selectedService.name} · ${toPersianDigits(selectedService.durationMinutes)} دقیقه`
                        : 'ابتدا یک گزینه را انتخاب کنید'}
                    </p>
                    {selectedService?.durationNote && (
                      <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 pt-0.5">
                        {selectedService.durationNote}
                      </p>
                    )}
                  </div>

                  {!usage.canAcceptBooking && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-6 text-amber-800 dark:text-amber-200">
                      {terms.monthlyQuotaLabel}
                    </div>
                  )}

                  {/* Date picker with quick strip and Jalali monthly calendar view */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-slate-400" />
                        <span>انتخاب روز ({formatJalaliDate(selectedDate)})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCalendarView((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        {showCalendarView ? (
                          <>
                            <List className="w-3.5 h-3.5" />
                            <span>نمای سریع</span>
                          </>
                        ) : (
                          <>
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>تقویم ماهانه</span>
                          </>
                        )}
                      </button>
                    </div>

                    {showCalendarView ? (
                      <PersianCalendarPicker
                        selectedDate={selectedDate}
                        onSelectDate={(iso) => {
                          setSelectedDate(iso);
                          setSelectedSlot(null);
                          setWaitlistSlotTime(null);
                        }}
                        workingDays={tenant.workingDays}
                        holidayDates={tenant.holidayDates}
                        dateOverrides={tenant.dateOverrides}
                        accentHex={resolvedAccentHex}
                        accentTextHex={resolvedAccentTextHex}
                        maxMonthOffset={Math.max(1, Math.ceil((tenant.bookingWindowDays ?? 35) / 30))}
                      />
                    ) : (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {upcomingDates.map((d) => {
                          const active = selectedDate === d.iso;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={() => {
                                setSelectedDate(d.iso);
                                setSelectedSlot(null);
                                setWaitlistSlotTime(null);
                              }}
                              className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 min-w-[70px] transition-colors shrink-0 cursor-pointer ${
                                active
                                  ? ''
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[var(--kk-tenant-accent)]'
                              }`}
                              style={active ? accentBtnStyle : undefined}
                            >
                              <span className="text-[11px] font-medium">{d.weekdayLabel}</span>
                              <span className="text-xs font-bold mt-0.5 tabular-nums whitespace-nowrap">
                                {d.shortDateLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedDateOverride?.note && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 rounded-lg px-2.5 py-1.5">
                        یادداشت این روز: {selectedDateOverride.note}
                      </p>
                    )}
                  </div>

                  {/* Cafe graphical indoor/outdoor seating selector OR regular specialist picker */}
                  {hasFloorPlan && bookingResources.length > 0 && selectedService ? (
                    <CafeFloorPlanPicker
                      tenant={tenant}
                      resources={bookingResources}
                      appointments={db.appointments}
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      durationMinutes={selectedService.durationMinutes}
                      selectedResourceId={selectedResourceId}
                      onSelectResource={(id) => {
                        setSelectedResourceId(id);
                        setWaitlistSlotTime(null);
                      }}
                      accentHex={resolvedAccentHex}
                      accentTextHex={resolvedAccentTextHex}
                    />
                  ) : specialistPickerEnabled && bookingResources.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <UserRound className="w-4 h-4 text-slate-400" />
                        <span>{terms.resourcePickerLabel}</span>
                      </div>
                      <select
                        value={selectedResourceId}
                        onChange={(e) => {
                          setSelectedResourceId(e.target.value);
                          setSelectedSlot(null);
                          setWaitlistSlotTime(null);
                        }}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none cursor-pointer"
                      >
                        <option value="">اولین گزینه آزاد (پیشنهادی)</option>
                        {bookingResources.map((res) => (
                          <option key={res.id} value={res.id}>
                            {res.name}
                            {res.capacity > 1 ? ` (ظرفیت ${toPersianDigits(res.capacity)})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  {/* Slots grid + smart waitlist trigger for full slots */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span>زمان‌های آزاد</span>
                      <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                        {toPersianDigits(availableSlots.filter((s) => s.available).length)} بازه خالی
                      </span>
                    </div>

                    {availableSlots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        {isSelectedDateHoliday
                          ? 'این تاریخ به‌عنوان روز تعطیل اختصاصی کسب‌وکار ثبت شده است.'
                          : 'این روز تعطیل است یا بازه‌ای برای مدت این خدمت باقی نمانده.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pl-1">
                        {availableSlots.map((slot) => {
                          const isSelected = selectedSlot?.startTime === slot.startTime;
                          const isWaitlistPicked = waitlistSlotTime === slot.startTime;
                          const remainingCap = slot.remainingCapacity ?? 0;
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              disabled={!slot.available && !waitlistEnabled}
                              onClick={() => {
                                if (!slot.available) {
                                  if (!waitlistEnabled) return;
                                  setSelectedSlot(null);
                                  setWaitlistSlotTime(slot.startTime);
                                  return;
                                }
                                setWaitlistSlotTime(null);
                                setSelectedSlot({
                                  startTime: slot.startTime,
                                  endTime: slot.endTime,
                                });
                              }}
                              title={
                                !slot.available
                                  ? waitlistEnabled
                                    ? 'ساعت پر است؛ برای ثبت در لیست انتظار کلیک کنید'
                                    : slot.reason || 'این ساعت پر است'
                                  : remainingCap > 1
                                    ? `${toPersianDigits(remainingCap)} ظرفیت آزاد`
                                    : slot.reason
                              }
                              className={`rounded-lg border py-2 px-1 text-xs font-mono-num font-medium transition-colors ${
                                !slot.available
                                  ? !waitlistEnabled
                                    ? 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through cursor-not-allowed opacity-65'
                                    : isWaitlistPicked
                                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/45 text-amber-800 dark:text-amber-300 cursor-pointer'
                                      : 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through hover:border-amber-400/70 cursor-pointer'
                                  : isSelected
                                    ? 'cursor-pointer'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[var(--kk-tenant-accent)] cursor-pointer'
                              }`}
                              style={slot.available && isSelected ? accentBtnStyle : undefined}
                            >
                              <div>{toPersianDigits(slot.startTime)}</div>
                              {slot.available && remainingCap > 1 && (
                                <div className="text-[10px] font-sans opacity-80 mt-0.5 tabular-nums">
                                  {toPersianDigits(remainingCap)} ظرفیت
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {waitlistEnabled && waitlistSlotTime && selectedService && (
                      <div className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 p-3 flex items-center justify-between gap-2 text-xs">
                        <div className="text-amber-900 dark:text-amber-200 leading-5">
                          ساعت <span className="font-mono-num font-bold">{toPersianDigits(waitlistSlotTime)}</span> پر است. اگر خالی شد خبرتان کنیم؟
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) {
                              onRequireAuth('برای ثبت‌نام در لیست انتظار وارد حساب کاربری شوید.');
                              return;
                            }
                            const ok = onJoinWaitlist({
                              tenantId: tenant.id,
                              service: selectedService,
                              date: selectedDate,
                              desiredTime: waitlistSlotTime,
                            });
                            if (ok) setWaitlistSlotTime(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <BellRing className="w-3 h-3" />
                          <span>لیست انتظار</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Optional note */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      یادداشت برای کسب‌وکار (اختیاری)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="مثلاً نام خودرو، ترجیح مدل یا تعداد نفرات..."
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                    />
                  </div>

                  {/* Action CTA */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot}
                      onClick={handleContinueBooking}
                      className="kk-btn-sweep relative w-full inline-flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-92"
                      style={accentBtnStyle}
                    >
                      <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                      <span>
                        {!currentUser
                          ? terms.loginSubmitLabel
                          : onlinePaymentEnabled && selectedService && selectedService.price > 0
                            ? `ادامه و پرداخت (${formatPersianPrice(selectedService.price)})`
                            : terms.submitLabel}
                      </span>
                    </button>

                    <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                      {!currentUser
                        ? terms.loginHint
                        : onlinePaymentEnabled
                          ? isLiveBackend
                            ? 'پرداخت آنلاین قبل از ثبت نهایی انجام می‌شود.'
                            : 'در نسخه پیش‌نمایش، نتیجه درگاه پرداخت به‌صورت شبیه‌سازی‌شده ثبت می‌شود.'
                          : 'پرداخت به‌صورت حضوری در محل کسب‌وکار انجام می‌شود.'}
                    </p>
                  </div>
                </>
              )}
            </div>
          </aside>
        </section>

        {/* Powered by branding (controlled by remove_branding feature flag!) */}
        {!removeBranding && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            قدرت‌گرفته از پلتفرم نوبت‌گیری کی خالیه (keykhalie.ir)
          </div>
        )}
      </div>

      {/* Mobile sticky quick-book card: Row 1 = Service selector + Time button, Row 2 = Price & Duration underneath both */}
      {tenant.isActive && selectedService && !confirmedAppointment && (
        <div
          className="lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none"
          style={{ bottom: 'calc(5.1rem + env(safe-area-inset-bottom))' }}
        >
          <div className="pointer-events-auto max-w-lg mx-auto rounded-2xl border border-slate-300/90 dark:border-slate-700/90 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-lg px-3 py-2.5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.28)] dark:shadow-[0_14px_32px_-10px_rgba(0,0,0,0.7)] space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <select
                  aria-label="انتخاب نوع خدمت"
                  value={selectedService.id}
                  onChange={(e) => {
                    setSelectedServiceId(e.target.value);
                    setSelectedSlot(null);
                    setWaitlistSlotTime(null);
                    setConfirmedAppointment(null);
                    setPaymentStep(false);
                  }}
                  className="w-full min-h-[42px] appearance-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2 pr-3 pl-8 text-xs font-bold text-slate-900 dark:text-slate-50 focus:outline-none focus:border-[var(--kk-tenant-accent)] truncate cursor-pointer"
                >
                  {services.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('kk-booking-panel');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="min-h-[42px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold shadow-sm transition-opacity hover:opacity-92 cursor-pointer whitespace-nowrap"
                style={accentBtnStyle}
              >
                <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
                <span>{selectedSlot ? terms.submitLabel : 'انتخاب ساعت'}</span>
              </button>
            </div>

            <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 px-0.5 text-[11px] tabular-nums">
              <span
                className="font-extrabold"
                style={{ color: resolvedAccentHex }}
              >
                {showPrices ? formatPersianPrice(selectedService.price) : 'استعلام در محل'}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                مدت خدمت: {toPersianDigits(selectedService.durationMinutes)} دقیقه
              </span>
            </div>
          </div>
        </div>
      )}
      {showQrModal && qrPosterEnabled && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setShowQrModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`کد QR صفحه ${tenant.name}`}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
                <QrCode className="w-4 h-4" style={{ color: resolvedAccentHex }} />
                <span>کد QR صفحه رزرو {tenant.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label="بستن"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <TenantQrPosterCard
              tenant={tenant}
              categoryName={category?.name}
              fallbackPreset={category?.themePreset}
              isFeatureEnabled={qrPosterEnabled}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}
