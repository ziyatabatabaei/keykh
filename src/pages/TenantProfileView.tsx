import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Globe,
  MapPin,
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
  ServiceItem,
  User,
} from '@/src/types/contracts';
import { CATEGORY_THEMES } from '@/src/lib/themes';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getPlanUsage, hasFeature } from '@/src/lib/access';
import { getTenantBookingResources, getTenantRatingSummary } from '@/src/lib/reviews';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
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
  isValidHexColor,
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
}

export function TenantProfileView({
  db,
  tenantSlug,
  currentUser,
  onBack,
  onRequireAuth,
  onCreateAppointment,
  onJoinWaitlist,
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

  const upcomingDates = useMemo(() => getUpcomingDates(10), []);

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
  const customHex = isValidHexColor(tenant.accentOverride) ? tenant.accentOverride.trim() : undefined;
  const customTextHex = customHex ? getContrastTextForHex(customHex) : undefined;
  const accentBtnStyle = customHex
    ? { backgroundColor: customHex, color: customTextHex, borderColor: customHex }
    : undefined;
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

  const selectedService = services.find((s) => s.id === selectedServiceId) ?? services[0];
  const bookingResources = getTenantBookingResources(db, tenant, category);
  const selectedResource = specialistPickerEnabled
    ? bookingResources.find((r) => r.id === selectedResourceId)
    : undefined;
  const ratingSummary = getTenantRatingSummary(db.reviews, tenant.id);
  const isSelectedDateHoliday = Boolean(tenant.holidayDates?.includes(selectedDate));
  const isLiveBackend = isWordPressApiEnabled();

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

  const handleContinueBooking = () => {
    setPaymentError('');
    if (!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot) {
      return;
    }
    if (!currentUser) {
      onRequireAuth('برای ثبت نهایی نوبت لازم است وارد حساب کاربری خود شوید یا ثبت‌نام کنید.');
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
    <div className={`bg-gradient-to-b ${themeTokens.surfaceTint} to-transparent`}>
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
            <Globe className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span className="font-mono-num" dir="ltr">
              /business/{tenant.slug} · {tenant.slug}.keykhalie.ir
            </span>
          </div>
        </div>

        {/* Cover & business identity */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 kk-photo-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 aspect-[16/10] lg:aspect-auto lg:min-h-[340px]">
            <SafeImage
              src={tenant.coverImage}
              alt={tenant.name}
              className="w-full h-full object-cover"
              grayscaleHover
              fallbackLabel={tenant.name}
            />
          </div>

          <div className="kk-box-glow relative overflow-hidden lg:col-span-5 flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7">
            <CategoryAmbientBackdrop presetId={presetId} accentColor={customHex} />
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {tenant.logoImage && isSafeImageSrc(tenant.logoImage) ? (
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
                      <img
                        src={tenant.logoImage}
                        alt={`لوگو ${tenant.name}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-extrabold shrink-0 ${
                        customHex ? '' : `text-white dark:text-slate-950 ${themeTokens.accentBg}`
                      }`}
                      style={accentBtnStyle}
                    >
                      {tenant.logoText}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold flex items-center gap-1.5 ${
                        customHex ? '' : themeTokens.accentText
                      }`}
                      style={customHex ? { color: customHex } : undefined}
                    >
                      <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{category?.name ?? 'کسب‌وکار'}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {tenant.city} · {tenant.neighborhood}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {qrPosterEnabled && (
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      aria-label="نمایش کد QR صفحه"
                      className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                      <span>QR</span>
                    </button>
                  )}
                  <PWAInstallButton
                    variant="compact"
                    tenantSlug={tenant.slug}
                    appName={tenant.name}
                    accentColor={customHex}
                    tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                    alwaysVisible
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

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50">
                  {tenant.name}
                </h1>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {tenant.tagline}
                </p>
              </div>

              {tenant.visibleSections.showDescription && (
                <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
                  {tenant.description}
                </p>
              )}

              <div className="lg:hidden pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('kk-booking-panel');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`kk-btn-sweep relative w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition-opacity hover:opacity-95 cursor-pointer ${
                    customHex ? '' : `text-white dark:text-slate-950 ${themeTokens.accentBg} ${themeTokens.accentBgHover}`
                  }`}
                  style={accentBtnStyle}
                >
                  <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                  <span>مشاهده ساعت‌های آزاد و رزرو سریع</span>
                </button>
              </div>
            </div>

            {/* Direct contact info (feature gated) */}
            {tenant.visibleSections.showContact && showDirectContact ? (
              <div className="relative z-10 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="leading-6">{tenant.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-mono-num">{toPersianDigits(tenant.phone)}</span>
                  {tenant.instagram && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">@{tenant.instagram}</span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {tenant.phone && (
                    <a
                      href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                      className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/35 dark:border-teal-400/45 bg-teal-50 dark:bg-teal-950/45 px-3 py-2 text-xs font-bold text-teal-800 dark:text-teal-200 hover:border-teal-700/70 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>تماس مستقیم</span>
                    </a>
                  )}
                  {typeof tenant.lat === 'number' && typeof tenant.lng === 'number' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${tenant.lat},${tenant.lng}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700/60 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 shrink-0" />
                      <span>مسیریابی</span>
                    </a>
                  )}
                </div>
              </div>
            ) : !showDirectContact ? (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                <span>نمایش مستقیم اطلاعات تماس در پلن فعلی غیرفعال است.</span>
              </div>
            ) : null}
          </div>
        </section>

        {!tenant.isActive && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-center gap-3 text-sm text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>این کسب‌وکار در حال حاضر توسط مدیریت پلتفرم غیرفعال شده و امکان ثبت نوبت جدید وجود ندارد.</span>
          </div>
        )}

        {/* Main 2-column content: Services & Booking Wizard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column (in RTL: right column) — Services + Gallery + Working Hours */}
          <div className="lg:col-span-7 space-y-10">
            {/* Services list */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CategoryHeadingBadge presetId={presetId} accentColor={customHex} glyphIndex={0} />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    لیست {category?.serviceLabel ?? 'خدمات'}
                  </h2>
                </div>
                {!showPrices && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    نمایش قیمت در پلن فعلی غیرفعال است
                  </span>
                )}
              </div>

              {services.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  هنوز خدمتی برای این کسب‌وکار تعریف نشده است.
                </div>
              ) : (
                <div className="kk-box-glow relative overflow-hidden divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <CategoryBoxCornerDecor presetId={presetId} accentColor={customHex} glyphIndex={2} />
                  {services.map((service) => {
                    const selected = selectedService?.id === service.id;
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
                        className={`w-full text-right p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                          selected
                            ? `${themeTokens.accentSoft}`
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              selected
                                ? customHex
                                  ? 'border-transparent'
                                  : `border-transparent ${themeTokens.accentBg} text-white dark:text-slate-950`
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300'
                            }`}
                            style={
                              selected && customHex
                                ? accentBtnStyle
                                : !selected && customHex
                                  ? { color: customHex, borderColor: `${customHex}33`, backgroundColor: `${customHex}12` }
                                  : undefined
                            }
                          >
                            <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                          </span>
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-base font-bold text-slate-900 dark:text-slate-50">
                                {service.name}
                              </span>
                              {selected && (
                                <span
                                  className={`text-xs font-semibold ${customHex ? '' : themeTokens.accentText}`}
                                  style={customHex ? { color: customHex } : undefined}
                                >
                                  انتخاب شده
                                </span>
                              )}
                            </div>
                            <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                              {service.description}
                            </p>
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-0.5 tabular-nums">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{toPersianDigits(service.durationMinutes)} دقیقه</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          {showPrices ? (
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                              {formatPersianPrice(service.price)}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400 whitespace-nowrap">
                              استعلام در محل
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Portfolio / Gallery (feature gated) */}
            {tenant.visibleSections.showGallery && showGalleryFeature && gallery.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <CategoryHeadingBadge presetId={presetId} accentColor={customHex} glyphIndex={1} />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    نمونه‌کارها و گالری تصاویر
                  </h2>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {gallery.map((item) => (
                    <figure
                      key={item.id}
                      className="kk-photo-card kk-box-glow rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.title}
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
            )}

            {/* Working Hours */}
            {tenant.visibleSections.showHours && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <CategoryHeadingBadge presetId={presetId} accentColor={customHex} glyphIndex={2} />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    ساعات کاری هفتگی
                  </h2>
                </div>
                <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  <CategoryBoxCornerDecor presetId={presetId} accentColor={customHex} glyphIndex={1} />
                  {tenant.workingDays.map((day) => (
                    <div
                      key={day.dayIndex}
                      className="flex items-center justify-between px-5 py-3 text-sm"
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
            )}

            {/* Verified Customer Reviews */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CategoryHeadingBadge presetId={presetId} accentColor={customHex} glyphIndex={0} />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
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

              {tenantReviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-xs text-slate-500 dark:text-slate-400">
                  هنوز نظری ثبت نشده است. پس از تکمیل نوبت می‌توانید از پنل مشتری امتیاز خود را ثبت کنید.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {tenantReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="kk-surface kk-box-glow rounded-2xl p-4 space-y-2"
                    >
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
          </div>

          {/* Booking Sticky Panel */}
          <aside id="kk-booking-panel" className="lg:col-span-5 lg:sticky lg:top-24 scroll-mt-24">
            <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <CategoryBoxCornerDecor presetId={presetId} accentColor={customHex} glyphIndex={0} />
              {confirmedAppointment ? (
                <div className="space-y-5 text-center py-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      نوبت شما ثبت شد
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
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-700/10 dark:bg-teal-400/15 px-2 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 cursor-pointer"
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
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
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
                    ثبت نوبت دیگر
                  </button>
                </div>
              ) : paymentStep && selectedService && selectedSlot ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-slate-50">
                    <CreditCard className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    <h2 className="text-lg font-bold">
                      {isLiveBackend ? 'پرداخت آنلاین نوبت' : 'پیش‌پرداخت آنلاین (شبیه‌ساز پیش‌نمایش)'}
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
                      <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">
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
                      {category?.bookingVerb ?? 'رزرو آنلاین نوبت'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedService
                        ? `${selectedService.name} · ${toPersianDigits(selectedService.durationMinutes)} دقیقه`
                        : 'ابتدا یک خدمت را انتخاب کنید'}
                    </p>
                  </div>

                  {!usage.canAcceptBooking && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs leading-6 text-amber-800 dark:text-amber-200">
                      ظرفیت نوبت ماهانه این کسب‌وکار در پلن فعلی تکمیل شده است.
                    </div>
                  )}

                  {/* Date picker */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <CalendarDays className="w-4 h-4 text-slate-400" />
                      <span>انتخاب روز</span>
                    </div>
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
                            }}
                            className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 min-w-[70px] transition-colors shrink-0 cursor-pointer ${
                              active
                                ? customHex
                                  ? ''
                                  : 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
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
                  </div>

                  {/* Specialist / Resource Picker (feature-gated) */}
                  {specialistPickerEnabled && bookingResources.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <UserRound className="w-4 h-4 text-slate-400" />
                        <span>انتخاب متخصص / منبع رزرو (اختیاری)</span>
                      </div>
                      <select
                        value={selectedResourceId}
                        onChange={(e) => {
                          setSelectedResourceId(e.target.value);
                          setSelectedSlot(null);
                          setWaitlistSlotTime(null);
                        }}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none cursor-pointer"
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
                  )}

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
                                    ? customHex
                                      ? 'cursor-pointer'
                                      : 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950 cursor-pointer'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600 dark:hover:border-teal-400 cursor-pointer'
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
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                    />
                  </div>

                  {/* Action CTA */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot}
                      onClick={handleContinueBooking}
                      className={`kk-btn-sweep relative w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-95 ${
                        customHex
                          ? ''
                          : `text-white dark:text-slate-950 ${themeTokens.accentBg} ${themeTokens.accentBgHover}`
                      }`}
                      style={accentBtnStyle}
                    >
                      <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                      <span>
                        {!currentUser
                          ? 'ورود و ثبت نهایی نوبت'
                          : onlinePaymentEnabled && selectedService && selectedService.price > 0
                            ? `ادامه و پرداخت (${formatPersianPrice(selectedService.price)})`
                            : 'ثبت نهایی نوبت'}
                      </span>
                    </button>

                    <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                      {!currentUser
                        ? 'مشاهده پروفایل آزاد است؛ برای ثبت نوبت باید وارد حساب شوید.'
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

      {/* Mobile sticky quick-book card floating cleanly above MobileBottomTabBar */}
      {tenant.isActive && selectedService && !confirmedAppointment && (
        <div
          className="lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none"
          style={{ bottom: 'calc(5.1rem + env(safe-area-inset-bottom))' }}
        >
          <div className="pointer-events-auto max-w-lg mx-auto rounded-2xl border border-slate-300/90 dark:border-slate-700/90 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-lg px-3.5 py-2.5 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.28)] dark:shadow-[0_14px_32px_-10px_rgba(0,0,0,0.7)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50 truncate">
                {selectedService.name}
              </div>
              <div
                className={`text-xs font-extrabold tabular-nums ${
                  customHex ? '' : 'text-teal-700 dark:text-teal-300'
                }`}
                style={customHex ? { color: customHex } : undefined}
              >
                {showPrices ? formatPersianPrice(selectedService.price) : 'استعلام در محل'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('kk-booking-panel');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`min-h-[42px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap ${
                customHex
                  ? ''
                  : `text-white dark:text-slate-950 ${themeTokens.accentBg} ${themeTokens.accentBgHover}`
              }`}
              style={accentBtnStyle}
            >
              <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
              <span>{selectedSlot ? 'ثبت نهایی نوبت' : 'انتخاب ساعت'}</span>
            </button>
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
                <QrCode className="w-4 h-4 text-teal-700 dark:text-blue-400" />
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
              isFeatureEnabled={qrPosterEnabled}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}
