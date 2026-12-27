import { CSSProperties, Fragment, lazy, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BellRing,
  Briefcase,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  Gamepad2,
  Globe,
  Heart,
  Home,
  Info,
  Instagram,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  MessageSquareText,
  Monitor,
  Navigation,
  Phone,
  QrCode,
  ShieldAlert,
  Lock,
  Star,
  Trees,
  UserRound,
  X,
} from 'lucide-react';
import {
  Appointment,
  GameDeviceType,
  KeyKhalieDatabase,
  ProfileSectionKey,
  SeatingZone,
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
import { computeResourcePricing, getCategoryTerms } from '@/src/lib/terminology';
import { computeDepositBreakdown, formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import { validateDiscountCode, validateGiftCard } from '@/src/lib/marketingAndOffers';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { PersianCalendarPicker, type CalendarDayAvailability } from '@/src/components/PersianCalendarPicker';
import { ShareBloomButton } from '@/src/components/ShareBloomButton';
import { GravityDropError } from '@/src/components/GravityDropError';
import { WeeklyHoursGraphic } from '@/src/components/WeeklyHoursGraphic';
import {
  MobileBookingLab,
  type BookingStepKey,
} from '@/src/components/MobileBookingLab';
import {
  CategoryActionIcon,
  CategoryAmbientBackdrop,
  CategoryBoxCornerDecor,
} from '@/src/components/CategoryAmbientDecor';
import { PWAInstallButton } from '@/src/components/PWAInstallButton';
import { SmartSelect } from '@/src/components/SmartSelectField';
import { StatefulButton, type StatefulButtonPhase } from '@/src/components/StatefulButton';

const CafeFloorPlanPicker = lazy(() =>
  import('@/src/components/CafeFloorPlanPicker').then((m) => ({
    default: m.CafeFloorPlanPicker,
  })),
);
const TenantShareModal = lazy(() =>
  import('@/src/components/TenantShareModal').then((m) => ({
    default: m.TenantShareModal,
  })),
);
const PortfolioLightbox = lazy(() =>
  import('@/src/components/PortfolioLightbox').then((m) => ({
    default: m.PortfolioLightbox,
  })),
);
const GalleryAlbumSlider = lazy(() =>
  import('@/src/components/GalleryAlbumSlider').then((m) => ({
    default: m.GalleryAlbumSlider,
  })),
);
const Vertical2DSelector = lazy(() =>
  import('@/src/components/Vertical2DSelector').then((m) => ({
    default: m.Vertical2DSelector,
  })),
);
const TenantQrPosterCard = lazy(() =>
  import('@/src/components/TenantQrPosterCard').then((m) => ({
    default: m.TenantQrPosterCard,
  })),
);
import { ReceiptFlipPass } from '@/src/components/ReceiptFlipPass';
import { InkStampBadge } from '@/src/components/InkStampBadge';
import {
  LiveHorizonScrubber,
  classifySlotPeriod,
  type HorizonPeriod,
} from '@/src/components/LiveHorizonScrubber';
import { SlideToConfirm } from '@/src/components/SlideToConfirm';
import {
  buildHoldExpiryTimestamp,
  formatCountdownMmSs,
  parsePaymentCallbackParams,
  resolveReceiptStateFromCallback,
  stripPaymentCallbackParams,
  type PaymentReceiptState,
} from '@/src/lib/paymentReceipt';
import { MotionPortalModal, useIsDarkTheme } from '@/src/components/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';
import { BreadcrumbTrail } from '@/src/components/BreadcrumbTrail';
import {
  applyTenantPwaHead,
  buildTenantManifest,
  cacheTenantManifestResponse,
} from '@/src/lib/tenantPwa';
import {
  ensureReadableAccentOnDark,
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
  onGoHome?: () => void;
  onOpenCategory?: (categoryId: string) => void;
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
    overridePrice?: number;
    partySize?: number;
    pricingBasis?: 'per_person' | 'per_table';
    durationMinutes?: number;
    depositPercent?: number;
    depositAmount?: number;
    remainingAmount?: number;
    freeCancelHours?: number;
    noShowPenaltyPercent?: number;
    discountCode?: string;
    discountAmount?: number;
    giftCardCode?: string;
    giftCardAmount?: number;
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
  onToggleFavoriteTenant?: (tenantId: string) => void;
  onOpenCustomerPanel?: (appointmentId?: string, tenantSlug?: string) => void;
  onMobileStickyBookingVisibleChange?: (visible: boolean) => void;
}

export function TenantProfileView({
  db,
  tenantSlug,
  currentUser,
  onBack,
  onGoHome,
  onOpenCategory,
  onRequireAuth,
  onCreateAppointment,
  onJoinWaitlist,
  onSubmitReview,
  onToggleFavoriteTenant,
  onOpenCustomerPanel,
  onMobileStickyBookingVisibleChange,
}: TenantProfileViewProps) {
  const isDarkMode = useIsDarkTheme();
  const [isSmUp, setIsSmUp] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const sync = () => setIsSmUp(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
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
  const portfolioItems = useMemo(
    () => gallery.filter((g) => g.galleryType === 'portfolio'),
    [gallery],
  );
  const envGalleryItems = useMemo(
    () => gallery.filter((g) => g.galleryType !== 'portfolio'),
    [gallery],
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
  const [selectedSeatingZone, setSelectedSeatingZone] = useState<'all' | SeatingZone>('all');
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState<'all' | GameDeviceType>('all');
  const [waitlistSlotTime, setWaitlistSlotTime] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    kind: 'discount' | 'gift';
    code: string;
    amount: number;
    label: string;
  } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [promoErrorSeq, setPromoErrorSeq] = useState(0);
  const [droppedPromoChars, setDroppedPromoChars] = useState<string[]>([]);
  const [promoExpanded, setPromoExpanded] = useState(false);
  const promoMobileInputRef = useRef<HTMLInputElement | null>(null);
  const promoDesktopInputRef = useRef<HTMLInputElement | null>(null);
  const [paymentStep, setPaymentStep] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [receiptState, setReceiptState] = useState<PaymentReceiptState>('pay_at_venue');
  const [gatewayMeta, setGatewayMeta] = useState<{
    authority?: string;
    refId?: string;
    gatewayName?: string;
    trackingCode?: string;
  }>();
  const [gatewayCallbackActive, setGatewayCallbackActive] = useState(false);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [holdRemainingMs, setHoldRemainingMs] = useState<number>(0);
  const [horizonPeriod, setHorizonPeriod] = useState<HorizonPeriod>('all');
  const [dismissedActiveNotice, setDismissedActiveNotice] = useState(false);
  const [recentConfirmedBooking, setRecentConfirmedBooking] = useState<Appointment | null>(null);
  const [recentGatewayConfirmedMeta, setRecentGatewayConfirmedMeta] = useState<{
    tenantId: string;
    trackingCode?: string;
    refId?: string;
  } | null>(null);
  const HOLD_DURATION_MS = 5 * 60 * 1000;

  const prevTenantUserRef = useRef<{ slug: string; userId?: string }>({
    slug: tenantSlug,
    userId: currentUser?.id,
  });
  useEffect(() => {
    const prev = prevTenantUserRef.current;
    const tenantChanged = prev.slug !== tenantSlug;
    const accountSwitchedOrLoggedOut =
      prev.userId !== undefined && prev.userId !== currentUser?.id;
    prevTenantUserRef.current = { slug: tenantSlug, userId: currentUser?.id };
    if (tenantChanged || accountSwitchedOrLoggedOut) {
      setDismissedActiveNotice(false);
      setRecentConfirmedBooking(null);
      setRecentGatewayConfirmedMeta(null);
    }
  }, [tenantSlug, currentUser?.id]);

  const activeTenantBookings = useMemo(() => {
    if (!tenant) return [];
    const matched = currentUser
      ? db.appointments.filter(
          (a) =>
            a.tenantId === tenant.id &&
            a.customerId === currentUser.id &&
            (a.status === 'confirmed' || a.status === 'pending' || a.status === 'pending_payment'),
        )
      : [];
    const sorted = [...matched].sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || ''),
    );
    if (recentConfirmedBooking && recentConfirmedBooking.tenantId === tenant.id) {
      const alreadyIncluded = sorted.some(
        (a) =>
          a.id === recentConfirmedBooking.id ||
          (recentConfirmedBooking.trackingCode &&
            a.trackingCode === recentConfirmedBooking.trackingCode),
      );
      if (!alreadyIncluded) {
        return [recentConfirmedBooking, ...sorted];
      }
    }
    return sorted;
  }, [currentUser, db.appointments, tenant, recentConfirmedBooking]);

  const gatewayConfirmedStub =
    tenant &&
    activeTenantBookings.length === 0 &&
    recentGatewayConfirmedMeta?.tenantId === tenant.id
      ? recentGatewayConfirmedMeta
      : null;

  const isReceiptPopupOpen = Boolean(
    confirmedAppointment ||
      (gatewayCallbackActive &&
        (receiptState === 'gateway_verifying' ||
          receiptState === 'gateway_failed' ||
          receiptState === 'gateway_verified' ||
          receiptState === 'sandbox_paid')),
  );

  const isReceiptSuccessLike =
    receiptState === 'pay_at_venue' ||
    receiptState === 'sandbox_paid' ||
    receiptState === 'gateway_verified';

  const closeReceiptPopup = () => {
    if (isReceiptSuccessLike) {
      if (confirmedAppointment) {
        setRecentConfirmedBooking(confirmedAppointment);
      } else if (tenant && gatewayMeta?.trackingCode) {
        setRecentGatewayConfirmedMeta({
          tenantId: tenant.id,
          trackingCode: gatewayMeta.trackingCode,
          refId: gatewayMeta.refId,
        });
      }
      setDismissedActiveNotice(false);
      setPaymentStep(false);
      setSelectedSlot(null);
      const startStep: BookingStepKey =
        showCafeZones || showCafeFloorPlanInServices || showGameNetStations ? 'space' : 'service';
      setMobileStepKey(startStep);
    } else if (receiptState === 'gateway_verifying') {
      if (confirmedAppointment) {
        setRecentConfirmedBooking(confirmedAppointment);
      }
      setDismissedActiveNotice(false);
      setPaymentStep(false);
    }
    setConfirmedAppointment(null);
    setGatewayCallbackActive(false);
    setGatewayMeta(undefined);
    setPaymentError('');
    setHoldExpiresAt(null);
  };

  useEffect(() => {
    if (!isReceiptPopupOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        closeReceiptPopup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReceiptPopupOpen, receiptState, confirmedAppointment, gatewayMeta, tenant]);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showAllServicesMobile, setShowAllServicesMobile] = useState(false);
  const [showFullMobileHeroInfo, setShowFullMobileHeroInfo] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  const [mobileStepKey, setMobileStepKey] = useState<BookingStepKey>('service');
  const [mobileExtrasExpanded, setMobileExtrasExpanded] = useState(false);
  const [mobileBookingSlot, setMobileBookingSlot] = useState<HTMLDivElement | null>(null);
  const [mobileBookingAnchorNode, setMobileBookingAnchorNode] = useState<HTMLDivElement | null>(null);
  const desktopBookingAnchorRef = useRef<HTMLElement | null>(null);
  const [bookingFocusPulse, setBookingFocusPulse] = useState(false);
  const bookingPulseTimerRef = useRef<number | null>(null);
  const [portfolioLightboxIndex, setPortfolioLightboxIndex] = useState<number | null>(null);
  const portfolioScrollerRef = useRef<HTMLDivElement | null>(null);
  const [isHeroInView, setIsHeroInView] = useState<boolean>(true);
  const [isBookingLabInView, setIsBookingLabInView] = useState<boolean>(false);
  const [showCalendarView, setShowCalendarView] = useState(false);
  const [reviewsExpanded, setReviewsExpanded] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [bookingCtaStatus, setBookingCtaStatus] = useState<StatefulButtonPhase>('idle');
  const bookingCtaTimerRef = useRef<number | null>(null);
  const dateScrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (bookingCtaTimerRef.current !== null) {
        window.clearTimeout(bookingCtaTimerRef.current);
      }
      if (bookingPulseTimerRef.current !== null) {
        window.clearTimeout(bookingPulseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = () => setIsMobileViewport(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Observe Hero & mobile booking stepper so floating quick-book pill only appears outside both
  useEffect(() => {
    if (!isMobileViewport || typeof IntersectionObserver === 'undefined') {
      setIsHeroInView(true);
      setIsBookingLabInView(false);
      return;
    }
    const heroTarget = document.getElementById('kk-tenant-hero');
    const labTarget = mobileBookingAnchorNode;

    const observers: IntersectionObserver[] = [];

    if (heroTarget) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          setIsHeroInView(Boolean(entries[0]?.isIntersecting));
        },
        { threshold: 0.08, rootMargin: '-48px 0px -60px 0px' },
      );
      heroObserver.observe(heroTarget);
      observers.push(heroObserver);
    } else {
      setIsHeroInView(false);
    }

    if (labTarget) {
      const labObserver = new IntersectionObserver(
        (entries) => {
          setIsBookingLabInView(Boolean(entries[0]?.isIntersecting));
        },
        { threshold: 0.08, rootMargin: '-48px 0px -72px 0px' },
      );
      labObserver.observe(labTarget);
      observers.push(labObserver);
    } else {
      setIsBookingLabInView(false);
    }

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, [isMobileViewport, tenantSlug, services.length, mobileBookingAnchorNode]);

  const showMobileStickyQuickBook = Boolean(
    isMobileViewport &&
      tenant?.isActive &&
      services.length > 0 &&
      !confirmedAppointment &&
      !isHeroInView &&
      !isBookingLabInView,
  );

  useEffect(() => {
    onMobileStickyBookingVisibleChange?.(showMobileStickyQuickBook);
    return () => {
      onMobileStickyBookingVisibleChange?.(false);
    };
  }, [showMobileStickyQuickBook, onMobileStickyBookingVisibleChange]);

  // Tick temporary slot hold countdown while user completes payment or returns from gateway
  useEffect(() => {
    const shouldTick =
      holdExpiresAt !== null &&
      (paymentStep || (gatewayCallbackActive && (receiptState === 'gateway_verifying' || receiptState === 'gateway_failed')));
    if (!shouldTick) {
      setHoldRemainingMs(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, holdExpiresAt - Date.now());
      setHoldRemainingMs(rem);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [holdExpiresAt, paymentStep, gatewayCallbackActive, receiptState]);

  // Real availability heat-dots for the monthly Jalali calendar (only computed when calendar is open)
  const calendarDayAvailability = useMemo<Record<string, CalendarDayAvailability> | undefined>(() => {
    if (!showCalendarView || !tenant) return undefined;
    const svc = services.find((s) => s.id === selectedServiceId) ?? services[0];
    if (!svc) return undefined;
    const map: Record<string, CalendarDayAvailability> = {};
    const days = getUpcomingDates(Math.min(42, Math.max(21, tenant.bookingWindowDays ?? 35)));
    days.forEach((d) => {
      const ov = tenant.dateOverrides?.[d.iso];
      const closed = ov ? !ov.isOpen : Boolean(tenant.holidayDates?.includes(d.iso));
      if (closed) {
        map[d.iso] = { open: 0, total: 0, closed: true };
        return;
      }
      const daySlots = generateAvailableSlots({
        tenant,
        date: d.iso,
        durationMinutes: svc.durationMinutes ?? 60,
        appointments: db.appointments,
        resources: db.resources,
        resourceId: selectedResourceId || undefined,
        serviceId: svc.id,
      });
      map[d.iso] = {
        open: daySlots.filter((s) => s.available).length,
        total: daySlots.length,
        closed: false,
      };
    });
    return map;
  }, [showCalendarView, tenant, services, selectedServiceId, selectedResourceId, db.appointments, db.resources]);

  useEffect(() => {
    setHorizonPeriod('all');
  }, [selectedDate, selectedServiceId, selectedResourceId]);

  useEffect(() => {
    setSelectedServiceId(services[0]?.id ?? '');
    setSelectedSlot(null);
    setSelectedResourceId('');
    setWaitlistSlotTime(null);
    setPaymentStep(false);
    setPaymentError('');
    setConfirmedAppointment(null);
    setGatewayCallbackActive(false);
    setGatewayMeta(undefined);
    setHoldExpiresAt(null);
    setHorizonPeriod('all');
    setShowAllServicesMobile(false);

    // Handle returning users redirected back from a payment gateway URL (?payment=...&booking=...&RefID=...)
    if (typeof window !== 'undefined' && tenant) {
      const cb = parsePaymentCallbackParams(window.location.search);
      if (cb.detected) {
        const live = isWordPressApiEnabled();
        const nextState = resolveReceiptStateFromCallback(cb, { isLiveBackend: live });
        const matched = db.appointments.find(
          (a) =>
            a.tenantId === tenant.id &&
            ((cb.trackingCode && a.trackingCode === cb.trackingCode) ||
              (cb.bookingId && a.id === cb.bookingId)),
        );
        setReceiptState(nextState);
        setGatewayMeta({
          authority: cb.authority,
          refId: cb.refId,
          gatewayName: cb.gatewayName,
          trackingCode: cb.trackingCode ?? matched?.trackingCode,
        });
        setConfirmedAppointment(matched ?? null);
        setGatewayCallbackActive(true);
        if (nextState === 'gateway_verified' || nextState === 'sandbox_paid') {
          setDismissedActiveNotice(false);
          if (matched) {
            setRecentConfirmedBooking(matched);
          } else if (cb.trackingCode) {
            setRecentGatewayConfirmedMeta({
              tenantId: tenant.id,
              trackingCode: cb.trackingCode,
              refId: cb.refId,
            });
          }
        } else if (nextState === 'gateway_verifying' && matched) {
          setDismissedActiveNotice(false);
          setRecentConfirmedBooking(matched);
        }
        if (nextState === 'gateway_failed' || nextState === 'gateway_verifying') {
          setHoldExpiresAt(buildHoldExpiryTimestamp(5));
        }
        stripPaymentCallbackParams();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const rawAccentHex = resolveTenantAccentHex(
    tenant.accentOverride,
    tenant.themePresetOverride,
    category?.themePreset,
  );
  const resolvedAccentHex = isDarkMode
    ? ensureReadableAccentOnDark(rawAccentHex)
    : rawAccentHex;
  const resolvedAccentTextHex = getContrastTextForHex(resolvedAccentHex);
  const accentBtnStyle = {
    backgroundColor: resolvedAccentHex,
    color: resolvedAccentTextHex,
    borderColor: resolvedAccentHex,
  };
  const softThemeBtnStyle = {
    backgroundColor: hexToRgba(resolvedAccentHex, isDarkMode ? 0.16 : 0.1),
    borderColor: hexToRgba(resolvedAccentHex, isDarkMode ? 0.48 : 0.42),
    color: resolvedAccentHex,
  };
  const heroPalette = getSafeHeroPalette(tenant.heroBgColor, rawAccentHex, isDarkMode);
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
  const cafePlannerEnabled = hasFeature(db, tenant, 'cafe_seating_planner');
  const gameNetPlannerEnabled = hasFeature(db, tenant, 'gamenet_station_planner');
  const removeBranding = hasFeature(db, tenant, 'remove_branding');
  const usage = getPlanUsage(db, tenant);
  const isFavoriteTenant = Boolean(currentUser?.favoriteTenantIds?.includes(tenant.id));

  const terms = getCategoryTerms(category);
  const selectedService = services.find((s) => s.id === selectedServiceId) ?? services[0];
  const bookingResources = getTenantBookingResources(db, tenant, category);
  const activeCafeTables = terms.isCafeOrRestaurant
    ? bookingResources.filter((r) => r.kind === 'table' || r.zone === 'indoor' || r.zone === 'outdoor')
    : [];
  const indoorCafeTables = activeCafeTables.filter(
    (r) => (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === 'indoor',
  );
  const outdoorCafeTables = activeCafeTables.filter((r) => r.zone === 'outdoor');
  const showCafeZones = Boolean(
    terms.isCafeOrRestaurant &&
      cafePlannerEnabled &&
      (indoorCafeTables.length > 0 || outdoorCafeTables.length > 0),
  );
  const activeGameStations = terms.isGameNet
    ? bookingResources.filter((r) => r.kind === 'system' || Boolean(r.deviceType))
    : [];
  const showGameNetStations = Boolean(
    terms.isGameNet && gameNetPlannerEnabled && activeGameStations.length > 0,
  );
  const hasFloorPlan = Boolean(
    terms.isCafeOrRestaurant ||
      tenant.seatingConfig?.hasIndoor ||
      tenant.seatingConfig?.hasOutdoor ||
      bookingResources.some((r) => r.zone === 'indoor' || r.zone === 'outdoor'),
  );
  const serviceFilteredResources = useMemo(
    () =>
      selectedService
        ? bookingResources.filter(
            (r) =>
              !r.serviceIds ||
              r.serviceIds.length === 0 ||
              r.serviceIds.includes(selectedService.id),
          )
        : bookingResources,
    [bookingResources, selectedService?.id],
  );
  const selectedResource =
    specialistPickerEnabled || hasFloorPlan || showGameNetStations
      ? (!hasFloorPlan && !showGameNetStations
          ? serviceFilteredResources
          : bookingResources
        ).find((r) => r.id === selectedResourceId)
      : undefined;

  const effectiveCafeZone: SeatingZone =
    selectedSeatingZone === 'outdoor' && outdoorCafeTables.length > 0
      ? 'outdoor'
      : indoorCafeTables.length > 0
        ? 'indoor'
        : 'outdoor';
  const showCafeFloorPlanInServices = Boolean(
    hasFloorPlan && (showCafeZones || activeCafeTables.length > 0),
  );

  const spaceSelectionLabel = useMemo(() => {
    if (terms.isCafeOrRestaurant) return 'انتخاب میز و سالن';
    if (showGameNetStations) return 'انتخاب سیستم و کنسول';
    if (presetId === 'clinic') return 'انتخاب پزشک و اتاق';
    if (presetId === 'sports') return 'انتخاب زمین و مربی';
    if (presetId === 'beauty') return 'انتخاب متخصص و کابین';
    if (presetId === 'barber') return 'انتخاب متخصص و صندلی';
    return 'نقشه فضا و جایگاه';
  }, [terms.isCafeOrRestaurant, showGameNetStations, presetId]);

  const triggerBookingFocusPulse = () => {
    setBookingFocusPulse(false);
    window.requestAnimationFrame(() => {
      setBookingFocusPulse(true);
      if (bookingPulseTimerRef.current !== null) {
        window.clearTimeout(bookingPulseTimerRef.current);
      }
      bookingPulseTimerRef.current = window.setTimeout(() => {
        setBookingFocusPulse(false);
      }, 1450);
    });
  };

  const handleQuickBookClick = () => {
    playUiSound('navigate');
    if (isMobileViewport) {
      if (!selectedSlot) {
        const startKey: BookingStepKey =
          showCafeZones || showCafeFloorPlanInServices || showGameNetStations ? 'space' : 'service';
        setMobileStepKey(startKey);
      }
      if (mobileBookingAnchorNode) {
        mobileBookingAnchorNode.scrollIntoView({ behavior: 'smooth', block: 'start' });
        triggerBookingFocusPulse();
        return;
      }
    }
    const target = desktopBookingAnchorRef.current ?? mobileBookingAnchorNode;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      triggerBookingFocusPulse();
    }
  };

  const hasResourceDedicatedPrice = Boolean(
    selectedResource && typeof selectedResource.price === 'number' && selectedResource.price > 0,
  );
  const activePricing = hasResourceDedicatedPrice && selectedResource
    ? computeResourcePricing({
        price: selectedResource.price,
        pricingBasis: selectedResource.pricingBasis,
        discountPercent: selectedResource.discountPercent,
        seats: selectedResource.seats ?? selectedResource.capacity,
      })
    : null;
  const baseBookingPrice = activePricing
    ? activePricing.finalTotal
    : (selectedService?.price ?? 0);
  const appliedPromoDeduction = appliedPromo
    ? Math.min(baseBookingPrice, Math.max(0, appliedPromo.amount))
    : 0;
  const effectiveBookingPrice = Math.max(0, baseBookingPrice - appliedPromoDeduction);
  const effectiveBookingDuration =
    selectedResource?.durationMinutes && selectedResource.durationMinutes >= 15
      ? selectedResource.durationMinutes
      : (selectedService?.durationMinutes ?? 60);

  const resourceHasPolicy = Boolean(
    selectedResource &&
      ((selectedResource.depositPercent ?? 0) > 0 ||
        (selectedResource.freeCancelHours ?? 0) > 0 ||
        (selectedResource.noShowPenaltyPercent ?? 0) > 0),
  );
  const policySource = resourceHasPolicy ? selectedResource : selectedService;
  const activeDepositPercent = policySource?.depositPercent ?? 0;
  const activeFreeCancelHours = policySource?.freeCancelHours ?? 0;
  const activeNoShowPenaltyPercent = policySource?.noShowPenaltyPercent ?? 0;
  const depositBreakdown = computeDepositBreakdown(effectiveBookingPrice, activeDepositPercent);
  const activePolicySummary = formatPolicyShortSummary({
    depositPercent: activeDepositPercent,
    freeCancelHours: activeFreeCancelHours,
    noShowPenaltyPercent: activeNoShowPenaltyPercent,
  });
  const onlineChargeAmount = depositBreakdown.hasDeposit
    ? depositBreakdown.depositAmount
    : effectiveBookingPrice;

  const handleApplyPromo = () => {
    setPromoError('');
    const todayIso = getUpcomingDates(1)[0]?.iso ?? new Date().toISOString().slice(0, 10);
    const dcRes = validateDiscountCode({
      rawCode: promoInput,
      orderAmount: baseBookingPrice,
      tenantId: tenant.id,
      codes: db.discountCodes ?? [],
      todayIso,
    });
    if (dcRes.ok && dcRes.appliedCode) {
      setAppliedPromo({
        kind: 'discount',
        code: dcRes.appliedCode,
        amount: dcRes.discountAmount,
        label: dcRes.label ?? 'کد تخفیف',
      });
      playUiSound('code-valid', { force: true });
      return;
    }
    const gfRes = validateGiftCard({
      rawCode: promoInput,
      orderAmount: baseBookingPrice,
      tenantId: tenant.id,
      giftCards: db.giftCards ?? [],
      todayIso,
    });
    if (gfRes.ok && gfRes.appliedCode) {
      setAppliedPromo({
        kind: 'gift',
        code: gfRes.appliedCode,
        amount: gfRes.discountAmount,
        label: gfRes.label ?? 'گیفت‌کارت',
      });
      playUiSound('code-valid', { force: true });
      return;
    }
    setAppliedPromo(null);
    const badChars = promoInput.trim().slice(0, 12).split('');
    setDroppedPromoChars(badChars);
    setPromoInput('');
    setPromoErrorSeq((s) => s + 1);
    playUiSound('wrong-code', { force: true });
    setPromoError(dcRes.error || gfRes.error || 'کد تخفیف یا گیفت‌کارت معتبر نیست.');
    window.setTimeout(() => {
      if (promoMobileInputRef.current?.offsetParent) {
        promoMobileInputRef.current.focus();
      } else {
        promoDesktopInputRef.current?.focus();
      }
    }, 90);
  };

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
        durationMinutes: effectiveBookingDuration,
        appointments: db.appointments,
        resources: db.resources,
        resourceId: selectedResource?.id,
        serviceId: selectedService.id,
      })
    : [];
  const firstAvailableSlot = availableSlots.find((s) => s.available) ?? null;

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

  const flashBookingCta = (phase: StatefulButtonPhase, delayMs: number) => {
    if (bookingCtaTimerRef.current !== null) {
      window.clearTimeout(bookingCtaTimerRef.current);
    }
    setBookingCtaStatus(phase);
    bookingCtaTimerRef.current = window.setTimeout(() => {
      setBookingCtaStatus('idle');
      bookingCtaTimerRef.current = null;
    }, delayMs);
  };

  const handleContinueBooking = () => {
    setPaymentError('');
    if (!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot) {
      playUiSound('error');
      flashBookingCta('error', 850);
      return;
    }
    if (!currentUser) {
      playUiSound('open');
      onRequireAuth(`برای ثبت نهایی ${terms.noun} لازم است وارد حساب کاربری خود شوید یا ثبت‌نام کنید.`);
      return;
    }
    if (onlinePaymentEnabled && effectiveBookingPrice > 0) {
      playUiSound('switch');
      setHoldExpiresAt(buildHoldExpiryTimestamp(5));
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
      overridePrice: effectiveBookingPrice,
      partySize: selectedResource?.seats ?? undefined,
      pricingBasis: activePricing?.basis,
      durationMinutes: effectiveBookingDuration,
      depositPercent: activeDepositPercent > 0 ? activeDepositPercent : undefined,
      depositAmount: 0,
      remainingAmount: effectiveBookingPrice,
      freeCancelHours: activeFreeCancelHours > 0 ? activeFreeCancelHours : undefined,
      noShowPenaltyPercent: activeNoShowPenaltyPercent > 0 ? activeNoShowPenaltyPercent : undefined,
      discountCode: appliedPromo?.kind === 'discount' ? appliedPromo.code : undefined,
      discountAmount: appliedPromo?.kind === 'discount' ? appliedPromoDeduction : undefined,
      giftCardCode: appliedPromo?.kind === 'gift' ? appliedPromo.code : undefined,
      giftCardAmount: appliedPromo?.kind === 'gift' ? appliedPromoDeduction : undefined,
    });
    if (created) {
      playUiSound('booking-confirm', { force: true });
      flashBookingCta('success', 1200);
      setReceiptState('pay_at_venue');
      setGatewayMeta(undefined);
      setGatewayCallbackActive(false);
      setHoldExpiresAt(null);
      setRecentConfirmedBooking(created);
      setDismissedActiveNotice(false);
      setConfirmedAppointment(created);
      setSelectedSlot(null);
      setWaitlistSlotTime(null);
      setNote('');
      setAppliedPromo(null);
      setPromoInput('');
      setMobileStepKey(
        showCafeZones || showCafeFloorPlanInServices || showGameNetStations ? 'space' : 'service',
      );
    } else {
      playUiSound('error');
      flashBookingCta('error', 900);
    }
  };

  const handleSimulatedPayment = (outcome: 'success' | 'verifying' | 'fail' | 'cancel') => {
    if (!selectedService || !selectedSlot) return;
    if (outcome === 'cancel') {
      playUiSound('close');
      setPaymentStep(false);
      setHoldExpiresAt(null);
      setPaymentError('پرداخت توسط کاربر لغو شد. زمان انتخاب‌شده همچنان آزاد است.');
      return;
    }
    if (outcome === 'fail') {
      playUiSound('error');
      setReceiptState('gateway_failed');
      setGatewayMeta({
        authority: `A00000${Date.now().toString().slice(-6)}`,
        gatewayName: isLiveBackend ? 'درگاه بانکی' : 'شبیه‌ساز درگاه',
      });
      setPaymentError('تراکنش پرداخت ناموفق بود. لطفاً دوباره تلاش کنید.');
      setGatewayCallbackActive(true);
      return;
    }
    if (outcome === 'verifying') {
      playUiSound('switch');
      setReceiptState('gateway_verifying');
      setGatewayMeta({
        authority: `A00000${Date.now().toString().slice(-6)}`,
        gatewayName: 'شبیه‌ساز بازگشت درگاه',
      });
      setConfirmedAppointment(null);
      setGatewayCallbackActive(true);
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
      overridePrice: effectiveBookingPrice,
      partySize: selectedResource?.seats ?? undefined,
      pricingBasis: activePricing?.basis,
      durationMinutes: effectiveBookingDuration,
      depositPercent: activeDepositPercent > 0 ? activeDepositPercent : undefined,
      depositAmount: onlineChargeAmount,
      remainingAmount: Math.max(0, effectiveBookingPrice - onlineChargeAmount),
      freeCancelHours: activeFreeCancelHours > 0 ? activeFreeCancelHours : undefined,
      noShowPenaltyPercent: activeNoShowPenaltyPercent > 0 ? activeNoShowPenaltyPercent : undefined,
      discountCode: appliedPromo?.kind === 'discount' ? appliedPromo.code : undefined,
      discountAmount: appliedPromo?.kind === 'discount' ? appliedPromoDeduction : undefined,
      giftCardCode: appliedPromo?.kind === 'gift' ? appliedPromo.code : undefined,
      giftCardAmount: appliedPromo?.kind === 'gift' ? appliedPromoDeduction : undefined,
    });
    if (created) {
      playUiSound('booking-confirm', { force: true });
      setPaymentStep(false);
      setPaymentError('');
      setHoldExpiresAt(null);
      setGatewayCallbackActive(false);
      setReceiptState(isLiveBackend ? 'gateway_verified' : 'sandbox_paid');
      setGatewayMeta({
        refId: isLiveBackend ? undefined : `TEST-${Date.now().toString().slice(-6)}`,
        trackingCode: created.trackingCode,
      });
      setRecentConfirmedBooking(created);
      setDismissedActiveNotice(false);
      setConfirmedAppointment(created);
      setSelectedSlot(null);
      setWaitlistSlotTime(null);
      setNote('');
      setAppliedPromo(null);
      setPromoInput('');
      setMobileStepKey(
        showCafeZones || showCafeFloorPlanInServices || showGameNetStations ? 'space' : 'service',
      );
    }
  };

  return (
    <div
      style={tenantCssVars}
      className={`bg-gradient-to-b ${themeTokens.surfaceTint} to-transparent`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-48 lg:pb-10 space-y-8 sm:space-y-10">
        <BreadcrumbTrail
          items={[
            { label: 'خانه', href: '/', onClick: onGoHome },
            { label: 'کسب‌وکارها', href: '/businesses', onClick: onBack },
            ...(category
              ? [
                  {
                    label: category.name,
                    href: `/businesses/${encodeURIComponent(category.slug)}`,
                    onClick: onOpenCategory ? () => onOpenCategory(category.id) : onBack,
                  },
                ]
              : []),
            { label: tenant.name },
          ]}
        />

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
          id="kk-tenant-hero"
          className="kk-surface relative rounded-2xl sm:rounded-3xl overflow-hidden"
          style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
        >
          {/* Mobile-only prominent top bar for QR & Install App buttons above cover image */}
          {/* Mobile Compact App-Style Hero */}
          <div className="sm:hidden">
            {/* Compact Cover with floating glass action pills */}
            <div className="relative h-32 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <SafeImage
                src={tenant.coverImage}
                alt={`نمای محیط و خدمات ${tenant.name} در ${tenant.city}، ${tenant.neighborhood}`}
                className="w-full h-full object-cover"
                fallbackLabel={tenant.name}
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-slate-950/35 pointer-events-none" />

              {/* Top overlay bar: Category pill (right) + glass action icons (left) */}
              <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 backdrop-blur-md text-white px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap shrink-0 ring-1 ring-white/15">
                  <CategoryActionIcon presetId={presetId} className="w-3 h-3 shrink-0" />
                  <span>{category?.name ?? 'کسب‌وکار'}</span>
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onToggleFavoriteTenant && (
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteTenant(tenant.id)}
                      aria-label={isFavoriteTenant ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                      className="w-8 h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFavoriteTenant ? 'fill-rose-400 text-rose-400' : ''}`} />
                    </button>
                  )}
                  <ShareBloomButton
                    variant="overlay"
                    url={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/business/${encodeURIComponent(tenant.slug)}`
                        : `https://keykhalie.ir/business/${encodeURIComponent(tenant.slug)}`
                    }
                    title={tenant.name}
                    onOpenFullModal={() => setShowShareModal(true)}
                  />
                  {qrPosterEnabled && (
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      aria-label="نمایش کد QR صفحه"
                      className="w-8 h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <PWAInstallButton
                    variant="compact"
                    appearance="minimal"
                    compactLabelText="اپ"
                    tenantSlug={tenant.slug}
                    appName={tenant.name}
                    accentColor="#ffffff"
                    tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                    alwaysVisible
                    className="h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 px-2.5 gap-1 text-[10.5px] font-bold"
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
            </div>

            {/* Tight App-Style Identity + Expandable Info + One-Row Action Bar */}
            <div
              className="relative px-3.5 pb-3.5 pt-2.5 space-y-2.5"
              style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 -mt-8 relative z-10 rounded-full overflow-hidden ring-[3px] shadow-md bg-white dark:bg-slate-800 shrink-0"
                  style={
                    heroPalette.isCustomBg
                      ? ({ '--tw-ring-color': heroPalette.avatarRingColor } as CSSProperties)
                      : ({ '--tw-ring-color': '#ffffff' } as CSSProperties)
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
                      className="w-full h-full flex items-center justify-center text-lg font-black"
                      style={heroPalette.primaryBtn}
                    >
                      {tenant.logoText}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    {!isSmUp ? (
                      <h1
                        className="text-[17px] font-black text-slate-950 dark:text-slate-50 leading-snug truncate"
                        style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                      >
                        {tenant.name}
                      </h1>
                    ) : (
                      <p
                        className="text-[17px] font-black text-slate-950 dark:text-slate-50 leading-snug truncate"
                        style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                      >
                        {tenant.name}
                      </p>
                    )}
                    {ratingSummary.count > 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums shrink-0 ${
                          heroPalette.isDarkBg ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
                        <span
                          className="text-[10.5px] font-medium opacity-75"
                          style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                        >
                          ({toPersianDigits(ratingSummary.count)})
                        </span>
                      </span>
                    )}
                  </div>
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate mt-0.5"
                    style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                  >
                    <MapPin className="w-3 h-3 shrink-0 opacity-80" />
                    <span className="truncate">{tenant.city}، {tenant.neighborhood}</span>
                  </div>
                </div>
              </div>

              {/* Prominent Instagram pill + expandable details toggle */}
              <div className="flex items-center justify-between gap-2">
                {instagramHandle && tenant.visibleSections.showContact && showDirectContact ? (
                  <a
                    href={`https://instagram.com/${instagramHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    aria-label={`صفحه اینستاگرام ${tenant.name}`}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold max-w-[68%] active:scale-95 transition-transform"
                    style={
                      heroPalette.isCustomBg
                        ? {
                            borderColor: heroPalette.dividerColor,
                            color: heroPalette.headingColor,
                            backgroundColor: heroPalette.isDarkBg ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.05)',
                          }
                        : {
                            borderColor: hexToRgba(resolvedAccentHex, 0.28),
                            color: heroPalette.iconColor,
                            backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                          }
                    }
                  >
                    <Instagram className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-mono-num">@{instagramHandle}</span>
                  </a>
                ) : (
                  <p
                    className="text-xs font-semibold leading-5 text-slate-700 dark:text-slate-200 min-w-0 line-clamp-1"
                    style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
                  >
                    {tenant.tagline}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setShowFullMobileHeroInfo((v) => !v)}
                  aria-expanded={showFullMobileHeroInfo}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                  style={{ color: heroPalette.actionLinkColor }}
                >
                  <span>{showFullMobileHeroInfo ? 'بستن اطلاعات' : 'اطلاعات بیشتر'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      showFullMobileHeroInfo ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Expandable remaining info: Tagline / Description / Address / Phone */}
              {showFullMobileHeroInfo && (
                <div
                  className="kk-tab-panel-enter space-y-2 pt-2.5 border-t text-xs"
                  style={{
                    borderColor: heroPalette.isCustomBg ? heroPalette.dividerColor : undefined,
                    color: heroPalette.isCustomBg ? heroPalette.mutedColor : undefined,
                  }}
                >
                  {tenant.tagline && (
                    <p
                      className="text-[12.5px] font-bold leading-5 text-slate-800 dark:text-slate-100"
                      style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
                    >
                      {tenant.tagline}
                    </p>
                  )}
                  {tenant.visibleSections.showDescription && (
                    <p
                      className="leading-6 text-slate-600 dark:text-slate-300 kk-prose-justify"
                      style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                    >
                      {tenant.description}
                    </p>
                  )}
                  {tenant.visibleSections.showContact && showDirectContact ? (
                    <div
                      className="space-y-1.5 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 pt-0.5"
                      style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                    >
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0 mt-0.5" />
                        <span>{tenant.address}</span>
                      </div>
                      {tenant.phone && (
                        <a
                          href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center gap-1.5 font-mono-num hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 opacity-80 shrink-0" />
                          <span>{toPersianDigits(tenant.phone)}</span>
                        </a>
                      )}
                    </div>
                  ) : !showDirectContact ? (
                    <div className="inline-flex items-center gap-1.5 text-[11px] opacity-80">
                      <Lock className="w-3.5 h-3.5" />
                      <span>نمایش مستقیم اطلاعات تماس در پلن فعلی غیرفعال است.</span>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Single sleek horizontal action bar (CTA + Call + Directions) */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleQuickBookClick}
                  className="kk-btn-sweep relative flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold shadow-sm active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
                  style={heroPalette.primaryBtn}
                >
                  <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
                  <span>{terms.quickCta}</span>
                </button>

                {tenant.visibleSections.showContact && showDirectContact && (
                  <>
                    {tenant.phone && (
                      <a
                        href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                        aria-label="تماس تلفنی"
                        style={heroPalette.secondaryBtn}
                        className="w-[42px] h-[42px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {typeof tenant.lat === 'number' && typeof tenant.lng === 'number' && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${tenant.lat},${tenant.lng}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="مسیریابی روی نقشه"
                        style={
                          heroPalette.isCustomBg
                            ? heroPalette.secondaryBtn
                            : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                        }
                        className={`w-[42px] h-[42px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform ${
                          heroPalette.isCustomBg
                            ? ''
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <Navigation
                          className="w-4 h-4"
                          style={{ color: heroPalette.isCustomBg ? heroPalette.secondaryBtn.color : resolvedAccentHex }}
                        />
                      </a>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Desktop & Tablet Full Editorial Hero */}
          <div className="hidden sm:block">
            <div className="relative h-56 lg:h-64 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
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
              className="relative px-7 pb-6"
              style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
            >
              <CategoryAmbientBackdrop presetId={presetId} accentColor={heroPalette.iconColor} />

              {/* Overlapping Circular Avatar Logo + Single-Line Quick Actions */}
              <div className="relative z-10 flex items-end justify-between gap-3 -mt-12 mb-3.5">
                <div
                  className="w-24 h-24 rounded-full overflow-hidden ring-4 shadow-lg bg-white dark:bg-slate-800 shrink-0"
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
                      className="w-full h-full flex items-center justify-center text-3xl font-black"
                      style={heroPalette.primaryBtn}
                    >
                      {tenant.logoText}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1 pb-1 shrink-0">
                  {onToggleFavoriteTenant && (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteTenant(tenant.id)}
                        aria-label={isFavoriteTenant ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                        style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                        className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          heroPalette.isCustomBg
                            ? 'hover:bg-white/15'
                            : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 shrink-0 ${isFavoriteTenant ? 'fill-rose-500 text-rose-500' : ''}`}
                        />
                        <span>{isFavoriteTenant ? 'ذخیره‌شده' : 'افزودن به محبوب‌ها'}</span>
                      </button>
                      <span
                        aria-hidden="true"
                        className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                        style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
                      />
                    </>
                  )}
                  <ShareBloomButton
                    variant="inline"
                    url={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/business/${encodeURIComponent(tenant.slug)}`
                        : `https://keykhalie.ir/business/${encodeURIComponent(tenant.slug)}`
                    }
                    title={tenant.name}
                    isCustomBg={heroPalette.isCustomBg}
                    headingStyle={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                    iconColor={heroPalette.actionLinkColor}
                    onOpenFullModal={() => setShowShareModal(true)}
                  />
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                    style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
                  />
                  {qrPosterEnabled && (
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      aria-label="نمایش کد QR صفحه"
                      style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                      className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        heroPalette.isCustomBg
                          ? 'hover:bg-white/15'
                          : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <QrCode className="w-4 h-4 shrink-0" style={{ color: heroPalette.actionLinkColor }} />
                      <span>کد QR</span>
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
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {isSmUp ? (
                      <h1
                        className="text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight"
                        style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                      >
                        {tenant.name}
                      </h1>
                    ) : (
                      <p
                        className="text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight"
                        style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                      >
                        {tenant.name}
                      </p>
                    )}
                    {ratingSummary.count > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${
                          heroPalette.isDarkBg ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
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
                    className="text-[15px] font-semibold leading-6 text-slate-800 dark:text-slate-100"
                    style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
                  >
                    {tenant.tagline}
                  </p>

                  {tenant.visibleSections.showDescription && (
                    <p
                      className="text-sm leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify"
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
                    onClick={handleQuickBookClick}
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
                if (isMobileViewport) {
                  const hasMobileSpaceMap = Boolean(
                    showCafeZones ||
                      showCafeFloorPlanInServices ||
                      showGameNetStations ||
                      (specialistPickerEnabled &&
                        !terms.isCafeOrRestaurant &&
                        !showGameNetStations &&
                        serviceFilteredResources.length > 0),
                  );
                  const hasMobileServices =
                    !showCafeZones && !showCafeFloorPlanInServices && !showGameNetStations;
                  const canSwitchZonesMobile =
                    indoorCafeTables.length > 0 && outdoorCafeTables.length > 0;
                  const controlledZoneMobile: 'all' | SeatingZone = !canSwitchZonesMobile
                    ? outdoorCafeTables.length > 0
                      ? 'outdoor'
                      : 'indoor'
                    : selectedSeatingZone;
                  const activeStepHint =
                    mobileStepKey === 'service'
                      ? selectedService?.name
                      : mobileStepKey === 'space'
                        ? selectedResource?.name ?? 'انتخاب آزاد'
                        : mobileStepKey === 'date'
                          ? formatJalaliDate(selectedDate)
                          : selectedSlot
                            ? `ساعت ${toPersianDigits(selectedSlot.startTime)}`
                            : `${toPersianDigits(availableSlots.filter((s) => s.available).length)} خالی`;

                  const latestActiveMob = activeTenantBookings[0];
                  const showActiveGateMob =
                    (Boolean(latestActiveMob) || Boolean(gatewayConfirmedStub)) &&
                    !dismissedActiveNotice &&
                    !(isReceiptPopupOpen && receiptState === 'gateway_failed');
                  if (showActiveGateMob) {
                    return (
                      <div
                        key="services"
                        ref={setMobileBookingAnchorNode}
                        className={`kk-surface rounded-2xl p-4 sm:p-5 space-y-4 scroll-mt-24 ${bookingFocusPulse ? 'kk-focus-pulse' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                              {activeTenantBookings.length > 1
                                ? `شما ${toPersianDigits(activeTenantBookings.length)} رزرو فعال در این مجموعه دارید`
                                : 'شما در این مجموعه یک رزرو فعال دارید'}
                            </div>
                            {latestActiveMob ? (
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                                {latestActiveMob.serviceName} · {formatJalaliDate(latestActiveMob.date)} ·{' '}
                                <span className="whitespace-nowrap">
                                  ساعت <span className="font-mono-num font-bold">{toPersianDigits(latestActiveMob.startTime)}</span>
                                </span>
                              </p>
                            ) : (
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-5 font-mono-num">
                                کد پیگیری: {gatewayConfirmedStub?.trackingCode || 'ثبت شد'}
                              </p>
                            )}
                          </div>
                          <InkStampBadge status={latestActiveMob?.status ?? 'confirmed'} compact />
                        </div>
                        <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-3">
                          <p className="text-xs leading-6 text-slate-700 dark:text-slate-200 font-medium">
                            آیا می‌خواهید نوبت فعلی را تغییر دهید یا یک رزرو جدید ثبت کنید؟
                          </p>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            {onOpenCustomerPanel && (
                              <button
                                type="button"
                                onClick={() => onOpenCustomerPanel(latestActiveMob?.id, tenant.slug)}
                                style={accentBtnStyle}
                                className="flex-1 min-h-[42px] rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                              >
                                تغییر یا مشاهده نوبت
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                playUiSound('switch');
                                setDismissedActiveNotice(true);
                                setMobileStepKey(
                                  showCafeZones || showCafeFloorPlanInServices || showGameNetStations
                                    ? 'space'
                                    : 'service',
                                );
                              }}
                              className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              رزرو جدید
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key="services"
                      ref={setMobileBookingAnchorNode}
                      className={`space-y-3 rounded-2xl scroll-mt-24 ${bookingFocusPulse ? 'kk-focus-pulse' : ''}`}
                    >
                      {(latestActiveMob || gatewayConfirmedStub) &&
                        dismissedActiveNotice &&
                        !isReceiptPopupOpen && (
                          <button
                            type="button"
                            onClick={() => setDismissedActiveNotice(false)}
                            className="text-[11px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            شما یک رزرو فعال در این مجموعه دارید (بازگشت به کارت رزرو فعال)
                          </button>
                        )}
                    <MobileBookingLab
                      activeStepKey={mobileStepKey}
                      onStepKeyChange={setMobileStepKey}
                      accentHex={resolvedAccentHex}
                      accentBtnStyle={accentBtnStyle}
                      softThemeBtnStyle={softThemeBtnStyle}
                      hasServicesStep={hasMobileServices}
                      hasSpaceMapStep={hasMobileSpaceMap}
                      serviceStepLabel={`انتخاب ${terms.serviceLabel}`}
                      spaceStepLabel={spaceSelectionLabel}
                      serviceDone={Boolean(selectedService)}
                      spaceDone={Boolean(selectedResource)}
                      dateDone={Boolean(selectedDate)}
                      timeDone={Boolean(selectedSlot)}
                      selectionHint={activeStepHint}
                      paymentActive={paymentStep}
                      confirmed={false}
                      onBackFromPayment={() => {
                        setPaymentStep(false);
                        setPaymentError('');
                        setHoldExpiresAt(null);
                      }}
                      renderServices={() => {
                        const isGrid = services.length >= 4;
                        return (
                          <div
                            className={
                              isGrid
                                ? 'grid grid-cols-2 gap-1.5'
                                : 'flex-1 flex flex-col gap-2 min-h-full'
                            }
                          >
                            <div className={isGrid ? 'contents' : 'flex flex-col gap-2'}>
                              {services.map((service) => {
                                const isPicked = selectedService?.id === service.id;
                                return (
                                  <button
                                    key={service.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedServiceId(service.id);
                                      setSelectedSlot(null);
                                      setWaitlistSlotTime(null);
                                      setConfirmedAppointment(null);
                                      setPaymentStep(false);
                                    }}
                                    style={
                                      isPicked
                                        ? {
                                            borderColor: resolvedAccentHex,
                                            backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                                          }
                                        : undefined
                                    }
                                    className={`kk-press w-full rounded-xl border text-right transition-colors cursor-pointer ${
                                      isGrid ? 'p-2' : 'px-3 py-2.5'
                                    } ${
                                      isPicked
                                        ? 'shadow-xs'
                                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                                    }`}
                                  >
                                    {isGrid ? (
                                      <div className="space-y-1">
                                        <div className="flex items-start justify-between gap-1.5">
                                          <span
                                            className="w-5 h-5 rounded-full border inline-flex items-center justify-center shrink-0"
                                            style={isPicked ? accentBtnStyle : softThemeBtnStyle}
                                          >
                                            {isPicked ? (
                                              <Check className="w-3 h-3" />
                                            ) : (
                                              <CategoryActionIcon presetId={presetId} className="w-3 h-3" />
                                            )}
                                          </span>
                                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                            {toPersianDigits(service.durationMinutes)} د
                                          </span>
                                        </div>
                                        <div className="text-[11.5px] font-extrabold text-slate-900 dark:text-slate-50 leading-4 line-clamp-2 min-h-[2rem]">
                                          {service.name}
                                        </div>
                                        <div
                                          className="text-[11px] font-black tabular-nums truncate"
                                          style={{ color: resolvedAccentHex }}
                                        >
                                          {showPrices ? formatPersianPrice(service.price) : 'استعلام'}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                          <span
                                            className="w-6 h-6 mt-0.5 rounded-full border inline-flex items-center justify-center shrink-0"
                                            style={isPicked ? accentBtnStyle : softThemeBtnStyle}
                                          >
                                            {isPicked ? (
                                              <Check className="w-3.5 h-3.5" />
                                            ) : (
                                              <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5" />
                                            )}
                                          </span>
                                          <div className="min-w-0 space-y-0.5">
                                            <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                                              {service.name}
                                            </div>
                                            {service.description && (
                                              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-snug">
                                                {service.description}
                                              </p>
                                            )}
                                            <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                              {toPersianDigits(service.durationMinutes)} دقیقه
                                            </div>
                                          </div>
                                        </div>
                                        <div
                                          className="text-xs font-black tabular-nums whitespace-nowrap shrink-0 pt-0.5"
                                          style={{ color: resolvedAccentHex }}
                                        >
                                          {showPrices ? formatPersianPrice(service.price) : 'استعلام'}
                                        </div>
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {!isGrid && selectedService && (
                              <div className="mt-auto pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                                  انتخاب‌شده: {selectedService.name}
                                </span>
                                <span
                                  className="font-bold shrink-0 whitespace-nowrap"
                                  style={{ color: resolvedAccentHex }}
                                >
                                  آماده مرحله بعد
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }}
                      renderSpaceMap={() => {
                        if (showCafeZones || showCafeFloorPlanInServices) {
                          return (
                            <div className="space-y-2.5">
                              {canSwitchZonesMobile && (
                                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSeatingZone('all');
                                      setSelectedSlot(null);
                                    }}
                                    style={controlledZoneMobile === 'all' ? accentBtnStyle : undefined}
                                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                                      controlledZoneMobile === 'all'
                                        ? ''
                                        : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    همه ({toPersianDigits(activeCafeTables.length)})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSeatingZone('indoor');
                                      setSelectedSlot(null);
                                    }}
                                    style={controlledZoneMobile === 'indoor' ? accentBtnStyle : undefined}
                                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                                      controlledZoneMobile === 'indoor'
                                        ? ''
                                        : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    بسته ({toPersianDigits(indoorCafeTables.length)})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSeatingZone('outdoor');
                                      setSelectedSlot(null);
                                    }}
                                    style={controlledZoneMobile === 'outdoor' ? accentBtnStyle : undefined}
                                    className={`flex-1 min-h-[34px] rounded-lg px-2 py-1 cursor-pointer whitespace-nowrap ${
                                      controlledZoneMobile === 'outdoor'
                                        ? ''
                                        : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    باز ({toPersianDigits(outdoorCafeTables.length)})
                                  </button>
                                </div>
                              )}
                              <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                                <CafeFloorPlanPicker
                                  tenant={tenant}
                                  resources={activeCafeTables}
                                  appointments={db.appointments}
                                  selectedDate={selectedDate}
                                  selectedSlot={selectedSlot}
                                  durationMinutes={effectiveBookingDuration}
                                  selectedResourceId={selectedResourceId}
                                  onSelectResource={(id) => {
                                    setSelectedResourceId(id);
                                    setSelectedSlot(null);
                                    setWaitlistSlotTime(null);
                                    setConfirmedAppointment(null);
                                    setPaymentStep(false);
                                  }}
                                  accentHex={resolvedAccentHex}
                                  accentTextHex={resolvedAccentTextHex}
                                  showPrices={showPrices}
                                  zoneFilterControlled={controlledZoneMobile}
                                  onZoneFilterChange={(z) => {
                                    setSelectedSeatingZone(z);
                                    setSelectedSlot(null);
                                  }}
                                  hideHeading
                                  embedded
                                />
                              </Suspense>
                            </div>
                          );
                        }
                        if (showGameNetStations) {
                          return (
                            <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                              <Vertical2DSelector
                                vertical="gamenet"
                                presetId={presetId}
                                tenant={tenant}
                                resources={activeGameStations}
                                appointments={db.appointments}
                                users={db.users}
                                selectedDate={selectedDate}
                                selectedSlot={selectedSlot}
                                durationMinutes={effectiveBookingDuration}
                                selectedResourceId={selectedResourceId}
                                onSelectResource={(id) => {
                                  setSelectedResourceId(id);
                                  setSelectedSlot(null);
                                  setWaitlistSlotTime(null);
                                  setConfirmedAppointment(null);
                                  setPaymentStep(false);
                                }}
                                accentHex={resolvedAccentHex}
                                accentTextHex={resolvedAccentTextHex}
                                showPrices={showPrices}
                                hideHeading
                                embedded
                              />
                            </Suspense>
                          );
                        }
                        return (
                          <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                            <Vertical2DSelector
                              vertical={terms.vertical}
                              presetId={presetId}
                              tenant={tenant}
                              resources={serviceFilteredResources}
                              appointments={db.appointments}
                              users={db.users}
                              selectedDate={selectedDate}
                              selectedSlot={selectedSlot}
                              durationMinutes={effectiveBookingDuration}
                              selectedResourceId={selectedResourceId}
                              onSelectResource={(id) => {
                                setSelectedResourceId(id);
                                setSelectedSlot(null);
                                setWaitlistSlotTime(null);
                                setConfirmedAppointment(null);
                                setPaymentStep(false);
                              }}
                              accentHex={resolvedAccentHex}
                              accentTextHex={resolvedAccentTextHex}
                              showPrices={showPrices}
                              hideHeading
                              embedded
                            />
                          </Suspense>
                        );
                      }}
                      renderDateStep={() => (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5 text-[11.5px] font-bold">
                            <button
                              type="button"
                              onClick={() => setShowCalendarView(false)}
                              style={!showCalendarView ? accentBtnStyle : undefined}
                              className={`min-h-[30px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 cursor-pointer transition-colors ${
                                !showCalendarView ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <List className="w-3.5 h-3.5" />
                              <span>روزهای نزدیک</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowCalendarView(true)}
                              style={showCalendarView ? accentBtnStyle : undefined}
                              className={`min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 cursor-pointer transition-colors ${
                                showCalendarView ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <CalendarDays className="w-3.5 h-3.5" />
                              <span>تقویم ماهانه</span>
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
                              dayAvailability={calendarDayAvailability}
                              accentHex={resolvedAccentHex}
                              accentTextHex={resolvedAccentTextHex}
                              maxMonthOffset={Math.max(1, Math.ceil((tenant.bookingWindowDays ?? 35) / 30))}
                            />
                          ) : (
                            <div className="grid grid-cols-3 gap-1.5">
                              {upcomingDates.slice(0, 12).map((d) => {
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
                                    style={active ? accentBtnStyle : undefined}
                                    className={`flex flex-col items-center justify-center rounded-xl border py-1.5 px-1 transition-colors cursor-pointer ${
                                      active
                                        ? 'shadow-xs'
                                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-[var(--kk-tenant-accent)]'
                                    }`}
                                  >
                                    <span className="text-[10px] font-medium opacity-85">
                                      {d.weekdayLabel}
                                    </span>
                                    <span className="text-[11px] font-black mt-0.5 tabular-nums whitespace-nowrap">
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
                      )}
                      renderTimeStep={() => (
                        <div className="space-y-2">
                          {/* Compact read-only selection summary (no duplicate specialist picker) */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl bg-slate-50 dark:bg-slate-800/45 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                            {selectedService && <span className="truncate">{selectedService.name}</span>}
                            {selectedResource && (
                              <>
                                <span className="opacity-40">·</span>
                                <span className="truncate">{selectedResource.name}</span>
                              </>
                            )}
                            <span className="opacity-40">·</span>
                            <span className="whitespace-nowrap">{formatJalaliDate(selectedDate)}</span>
                          </div>

                          {!usage.canAcceptBooking && (
                            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs leading-5 text-amber-800 dark:text-amber-200">
                              {terms.monthlyQuotaLabel}
                            </div>
                          )}

                          {/* Clean modern time slots grid + live horizon scrubber */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                              <span>ساعت‌های آزاد</span>
                              <span
                                className="text-[11px] font-bold tabular-nums"
                                style={{ color: resolvedAccentHex }}
                              >
                                {toPersianDigits(availableSlots.filter((s) => s.available).length)} بازه خالی
                              </span>
                            </div>

                            {usage.canAcceptBooking && !selectedSlot && firstAvailableSlot && (
                              <button
                                type="button"
                                onClick={() => {
                                  setWaitlistSlotTime(null);
                                  setSelectedSlot({
                                    startTime: firstAvailableSlot.startTime,
                                    endTime: firstAvailableSlot.endTime,
                                  });
                                }}
                                style={{
                                  borderColor: hexToRgba(resolvedAccentHex, 0.35),
                                  backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                                  color: resolvedAccentHex,
                                }}
                                className="w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer transition-opacity hover:opacity-90"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span>انتخاب سریع نزدیک‌ترین زمان</span>
                                </span>
                                <span className="font-mono-num">
                                  {toPersianDigits(firstAvailableSlot.startTime)}
                                </span>
                              </button>
                            )}

                            <LiveHorizonScrubber
                              slots={availableSlots}
                              activePeriod={horizonPeriod}
                              onSelectPeriod={setHorizonPeriod}
                              accentHex={resolvedAccentHex}
                              layoutIdPrefix="kk-horizon-mobile"
                            />

                            {availableSlots.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                                {isSelectedDateHoliday
                                  ? 'این تاریخ به‌عنوان روز تعطیل اختصاصی کسب‌وکار ثبت شده است.'
                                  : 'این روز تعطیل است یا بازه‌ای برای مدت این خدمت باقی نمانده.'}
                              </div>
                            ) : (
                              <div className="grid grid-cols-4 gap-1.5">
                                {availableSlots
                                  .filter(
                                    (s) =>
                                      horizonPeriod === 'all' ||
                                      classifySlotPeriod(s.startTime) === horizonPeriod,
                                  )
                                  .map((slot) => {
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
                                      style={slot.available && isSelected ? accentBtnStyle : undefined}
                                      className={`rounded-lg border py-2 px-1 text-[11.5px] font-mono-num font-bold transition-colors ${
                                        !slot.available
                                          ? !waitlistEnabled
                                            ? 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through cursor-not-allowed opacity-60'
                                            : isWaitlistPicked
                                              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/45 text-amber-800 dark:text-amber-300 cursor-pointer'
                                              : 'border-slate-100 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 line-through cursor-pointer'
                                          : isSelected
                                            ? 'shadow-xs cursor-pointer'
                                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-100 hover:border-[var(--kk-tenant-accent)] cursor-pointer'
                                      }`}
                                    >
                                      <div>{toPersianDigits(slot.startTime)}</div>
                                      {slot.available && remainingCap > 1 && (
                                        <div className="text-[9.5px] font-sans opacity-80 mt-0.5 tabular-nums">
                                          {toPersianDigits(remainingCap)} ظرف
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {waitlistEnabled && waitlistSlotTime && selectedService && (
                              <div className="rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 p-2.5 flex items-center justify-between gap-2 text-xs">
                                <span className="text-amber-900 dark:text-amber-200">
                                  ساعت <strong className="font-mono-num">{toPersianDigits(waitlistSlotTime)}</strong> پر است.
                                </span>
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
                                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1.5 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <BellRing className="w-3 h-3" />
                                  <span>لیست انتظار</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Collapsible optional note & discount code */}
                          <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => setMobileExtrasExpanded((v) => !v)}
                              className="w-full py-1.5 flex items-center justify-between text-[11.5px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              <span>
                                {appliedPromo
                                  ? `کد تخفیف فعال: ${appliedPromo.code}`
                                  : 'یادداشت یا کد تخفیف (اختیاری)'}
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${mobileExtrasExpanded ? 'rotate-180' : ''}`}
                              />
                            </button>

                            {mobileExtrasExpanded && (
                              <div className="kk-tab-panel-enter space-y-2.5 pt-1.5">
                                <input
                                  type="text"
                                  value={note}
                                  onChange={(e) => setNote(e.target.value)}
                                  placeholder="یادداشت برای کسب‌وکار..."
                                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                                />
                                {showPrices && effectiveBookingPrice > 0 && (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5">
                                      <div className="relative flex-1 min-w-0">
                                        <input
                                          ref={promoMobileInputRef}
                                          type="text"
                                          dir="ltr"
                                          value={promoInput}
                                          onChange={(e) => {
                                            setPromoInput(e.target.value);
                                            setPromoError('');
                                          }}
                                          placeholder="کد تخفیف یا کارت هدیه"
                                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                                        />
                                        <GravityDropError
                                          triggerSeq={promoErrorSeq}
                                          variant="input"
                                          items={droppedPromoChars}
                                          align="start"
                                        />
                                      </div>
                                      <button
                                        type="button"
                                        onClick={handleApplyPromo}
                                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
                                      >
                                        اعمال
                                      </button>
                                    </div>
                                    {promoError && (
                                      <p className="text-[11px] text-rose-600 dark:text-rose-400">{promoError}</p>
                                    )}
                                    {appliedPromo && (
                                      <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                                        <span>
                                          {appliedPromo.code} اعمال شد ({formatPersianPrice(appliedPromoDeduction)} کسر)
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAppliedPromo(null);
                                            setPromoInput('');
                                          }}
                                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                                        >
                                          حذف
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      renderFinalFooterAction={() => (
                        <StatefulButton
                          type="button"
                          status={bookingCtaStatus}
                          successLabel="ثبت شد"
                          playSound={false}
                          disabled={!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot}
                          onClick={handleContinueBooking}
                          style={accentBtnStyle}
                          icon={<CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />}
                          className="kk-btn-sweep relative w-full min-h-[40px] rounded-xl border px-3 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <span className="truncate">
                            {!currentUser
                              ? terms.loginSubmitLabel
                              : onlinePaymentEnabled && effectiveBookingPrice > 0
                                ? depositBreakdown.hasDeposit
                                  ? `پرداخت بیعانه (${formatPersianPrice(onlineChargeAmount)})`
                                  : `ادامه و پرداخت (${formatPersianPrice(effectiveBookingPrice)})`
                                : terms.submitLabel}
                          </span>
                        </StatefulButton>
                      )}
                      renderPaymentOrConfirmed={() => (
                        <div ref={setMobileBookingSlot} id="kk-booking-panel" className="scroll-mt-20" />
                      )}
                    />
                    </div>
                  );
                }

                if (showCafeZones || showCafeFloorPlanInServices) {
                  const canSwitchZones =
                    indoorCafeTables.length > 0 && outdoorCafeTables.length > 0;
                  const controlledZone: 'all' | SeatingZone =
                    !canSwitchZones
                      ? outdoorCafeTables.length > 0
                        ? 'outdoor'
                        : 'indoor'
                      : selectedSeatingZone;
                  return (
                    <div key="services" id="kk-cafe-spaces-section" className="space-y-4 scroll-mt-24">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                            style={softThemeBtnStyle}
                          >
                            <LayoutGrid className="w-4 h-4" />
                          </span>
                          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                            انتخاب فضا و میز
                          </h2>
                        </div>

                        {canSwitchZones && (
                          <div
                            role="tablist"
                            aria-label="انتخاب فضای کافه یا رستوران"
                            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold"
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={controlledZone === 'all'}
                              onClick={() => {
                                setSelectedSeatingZone('all');
                                setSelectedSlot(null);
                              }}
                              style={controlledZone === 'all' ? accentBtnStyle : undefined}
                              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                                controlledZone === 'all'
                                  ? 'shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <span>همه فضاها ({toPersianDigits(activeCafeTables.length)})</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={controlledZone === 'indoor'}
                              onClick={() => {
                                setSelectedSeatingZone('indoor');
                                setSelectedSlot(null);
                              }}
                              style={controlledZone === 'indoor' ? accentBtnStyle : undefined}
                              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                                controlledZone === 'indoor'
                                  ? 'shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Home className="w-3.5 h-3.5 shrink-0" />
                              <span>فضای بسته ({toPersianDigits(indoorCafeTables.length)})</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={controlledZone === 'outdoor'}
                              onClick={() => {
                                setSelectedSeatingZone('outdoor');
                                setSelectedSlot(null);
                              }}
                              style={controlledZone === 'outdoor' ? accentBtnStyle : undefined}
                              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                                controlledZone === 'outdoor'
                                  ? 'shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Trees className="w-3.5 h-3.5 shrink-0" />
                              <span>فضای باز ({toPersianDigits(outdoorCafeTables.length)})</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {!showPrices && (
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
                          <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400 dark:text-slate-400" />
                          <span>نمایش قیمت میزها در پلن فعلی این کسب‌وکار غیرفعال است.</span>
                        </div>
                      )}

                      <div className="kk-surface rounded-2xl overflow-hidden p-4 sm:p-5">
                        <Suspense fallback={<div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                          <CafeFloorPlanPicker
                            tenant={tenant}
                            resources={activeCafeTables}
                            appointments={db.appointments}
                            selectedDate={selectedDate}
                            selectedSlot={selectedSlot}
                            durationMinutes={effectiveBookingDuration}
                            selectedResourceId={selectedResourceId}
                            onSelectResource={(id) => {
                              setSelectedResourceId(id);
                              setSelectedSlot(null);
                              setWaitlistSlotTime(null);
                              setConfirmedAppointment(null);
                              setPaymentStep(false);
                            }}
                            accentHex={resolvedAccentHex}
                            accentTextHex={resolvedAccentTextHex}
                            showPrices={showPrices}
                            zoneFilterControlled={controlledZone}
                            onZoneFilterChange={(z) => {
                              setSelectedSeatingZone(z);
                              setSelectedSlot(null);
                            }}
                            hideHeading
                            embedded
                          />
                        </Suspense>
                      </div>
                    </div>
                  );
                }

                if (showGameNetStations) {
                  return (
                    <div key="services" className="space-y-4">
                      <Suspense fallback={<div className="h-52 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                        <Vertical2DSelector
                          vertical="gamenet"
                          presetId={presetId}
                          tenant={tenant}
                          resources={activeGameStations}
                          appointments={db.appointments}
                          users={db.users}
                          selectedDate={selectedDate}
                          selectedSlot={selectedSlot}
                          durationMinutes={effectiveBookingDuration}
                          selectedResourceId={selectedResourceId}
                          onSelectResource={(id) => {
                            setSelectedResourceId(id);
                            setSelectedSlot(null);
                            setWaitlistSlotTime(null);
                            setConfirmedAppointment(null);
                            setPaymentStep(false);
                          }}
                          accentHex={resolvedAccentHex}
                          accentTextHex={resolvedAccentTextHex}
                          showPrices={showPrices}
                        />
                      </Suspense>
                    </div>
                  );
                }

                const hasIntegrated2D =
                  specialistPickerEnabled &&
                  !terms.isCafeOrRestaurant &&
                  !showGameNetStations &&
                  serviceFilteredResources.length > 0;
                const mobileHasMore = services.length > 4;

                if (hasIntegrated2D) {
                  return (
                    <div key="services" className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                            style={softThemeBtnStyle}
                          >
                            <Layers className="w-4 h-4" />
                          </span>
                          <div>
                            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                              {terms.serviceLabel} و {spaceSelectionLabel}
                            </h2>
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                              ابتدا خدمت دلخواه را انتخاب کنید و سپس مستقیم از نقشه پایین، متخصص یا جایگاه آزاد را لمس کنید.
                            </p>
                          </div>
                        </div>
                      </div>

                      {!showPrices && (
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
                          <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400 dark:text-slate-400" />
                          <span>نمایش قیمت خدمات در پلن فعلی این کسب‌وکار غیرفعال است.</span>
                        </div>
                      )}

                      <div className="kk-surface relative overflow-hidden rounded-2xl p-3.5 sm:p-5 space-y-4">
                        <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={2} />

                        {/* Step 1: Compact Cafe-inspired service selector strip */}
                        <div className="space-y-2 relative z-10">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                              ۱. انتخاب خدمت ({toPersianDigits(services.length)})
                            </span>
                            {selectedService && (
                              <span
                                className="text-[11px] font-bold truncate"
                                style={{ color: resolvedAccentHex }}
                              >
                                {selectedService.name}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                                      ? {
                                          borderColor: resolvedAccentHex,
                                          backgroundColor: hexToRgba(resolvedAccentHex, 0.09),
                                        }
                                      : undefined
                                  }
                                  className={`text-right rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                    hiddenOnMobile ? 'hidden sm:flex' : 'flex'
                                  } ${
                                    selected
                                      ? 'shadow-xs'
                                      : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/45 hover:border-slate-300 dark:hover:border-slate-700'
                                  }`}
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 truncate">
                                      {service.name}
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                      <span>{toPersianDigits(service.durationMinutes)} دقیقه</span>
                                      {showPrices && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span
                                            className="font-bold"
                                            style={selected ? { color: resolvedAccentHex } : undefined}
                                          >
                                            {formatPersianPrice(service.price)}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  <span
                                    className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                                    style={
                                      selected
                                        ? {
                                            backgroundColor: resolvedAccentHex,
                                            borderColor: resolvedAccentHex,
                                            color: resolvedAccentTextHex,
                                          }
                                        : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                                    }
                                  >
                                    {selected && <Check className="w-3.5 h-3.5" strokeWidth={2.6} />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {mobileHasMore && (
                            <button
                              type="button"
                              onClick={() => setShowAllServicesMobile((v) => !v)}
                              className="sm:hidden w-full pt-1.5 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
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

                        {/* Hairline divider + Step 2: Embedded 2D floorplan */}
                        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 relative z-10">
                          <div className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                            ۲. انتخاب مستقیم روی نقشه دوبعدی
                          </div>
                          <Suspense fallback={<div className="h-44 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                            <Vertical2DSelector
                              vertical={terms.vertical}
                              presetId={presetId}
                              tenant={tenant}
                              resources={serviceFilteredResources}
                              appointments={db.appointments}
                              users={db.users}
                              selectedDate={selectedDate}
                              selectedSlot={selectedSlot}
                              durationMinutes={effectiveBookingDuration}
                              selectedResourceId={selectedResourceId}
                              onSelectResource={(id) => {
                                setSelectedResourceId(id);
                                setSelectedSlot(null);
                                setWaitlistSlotTime(null);
                                setConfirmedAppointment(null);
                                setPaymentStep(false);
                              }}
                              accentHex={resolvedAccentHex}
                              accentTextHex={resolvedAccentTextHex}
                              showPrices={showPrices}
                              hideHeading
                              embedded
                            />
                          </Suspense>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key="services" className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                        style={softThemeBtnStyle}
                      >
                        <Layers className="w-4 h-4" />
                      </span>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                        لیست {terms.serviceLabel}
                      </h2>
                    </div>

                    {!showPrices && (
                      <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300">
                        <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400 dark:text-slate-400" />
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
                                    {formatPolicyShortSummary(service) && (
                                      <p className="text-[11px] leading-4 font-medium text-teal-800 dark:text-teal-300">
                                        {formatPolicyShortSummary(service)}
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
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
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
                  <div key="gallery" className="space-y-8">
                    {portfolioItems.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                              style={softThemeBtnStyle}
                            >
                              <Briefcase className="w-4 h-4" />
                            </span>
                            <div>
                              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                                نمونه‌کارهای تخصصی
                              </h2>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                نمونه خروجی خدمات واقعی انجام‌شده در {tenant.name}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                              {toPersianDigits(portfolioItems.length)} نمونه‌کار
                            </span>
                            {portfolioItems.length >= 3 && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label="اسکرول به نمونه‌کار قبلی"
                                  onClick={() => {
                                    playUiSound('switch');
                                    portfolioScrollerRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
                                  }}
                                  className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer hover:border-teal-600 transition-colors"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="اسکرول به نمونه‌کار بعدی"
                                  onClick={() => {
                                    playUiSound('switch');
                                    portfolioScrollerRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
                                  }}
                                  className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer hover:border-teal-600 transition-colors"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <div
                          ref={portfolioScrollerRef}
                          data-swipe-ignore="true"
                          className={
                            portfolioItems.length >= 3
                              ? 'flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 kk-scrollbar-none'
                              : 'grid grid-cols-2 gap-3 sm:gap-4'
                          }
                        >
                          {portfolioItems.map((item, idx) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                playUiSound('open');
                                setPortfolioLightboxIndex(idx);
                              }}
                              aria-label={`مشاهده بزرگ نمونه‌کار ${item.title}`}
                              className={`kk-photo-card group text-right rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                                portfolioItems.length >= 3
                                  ? 'snap-start shrink-0 w-[68%] sm:w-[44%]'
                                  : ''
                              }`}
                            >
                              <div className="relative aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                                <SafeImage
                                  src={item.imageUrl}
                                  alt={`${item.title} — نمونه‌کار ${tenant.name}`}
                                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  grayscaleHover
                                  fallbackLabel={item.title}
                                />
                                <span className="absolute bottom-2 left-2 rounded-full bg-slate-950/65 text-white text-[10px] font-bold px-2 py-0.5 backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-opacity">
                                  بزرگ‌نمایی
                                </span>
                              </div>
                              <div className="p-3 sm:p-4 space-y-1">
                                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {item.title}
                                </div>
                                {item.serviceName && (
                                  <div
                                    className="text-[11px] font-semibold truncate"
                                    style={{ color: resolvedAccentHex }}
                                  >
                                    مربوط به: {item.serviceName}
                                  </div>
                                )}
                                <p className="text-[11px] sm:text-xs leading-5 text-slate-500 dark:text-slate-400 line-clamp-2">
                                  {item.caption}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {envGalleryItems.length > 0 && (
                      <Suspense fallback={<div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
                        <GalleryAlbumSlider
                          albums={(db.galleryAlbums ?? []).filter((a) => a.tenantId === tenant.id)}
                          items={envGalleryItems}
                          businessName={tenant.name}
                          heading="گالری فضای مجموعه"
                        />
                      </Suspense>
                    )}
                  </div>
                );
              }

              if (secKey === 'hours' && tenant.visibleSections.showHours) {
                return (
                  <WeeklyHoursGraphic
                    key="hours"
                    workingDays={tenant.workingDays}
                    heading="ساعات کاری هفتگی"
                  />
                );
              }

              if (secKey === 'reviews') {
                const visibleReviews = reviewsExpanded ? tenantReviews : tenantReviews.slice(0, 3);
                const starBuckets = [5, 4, 3, 2, 1].map((stars) => {
                  const count = tenantReviews.filter((r) => Math.round(r.rating) === stars).length;
                  const pct = tenantReviews.length > 0 ? Math.round((count / tenantReviews.length) * 100) : 0;
                  return { stars, count, pct };
                });
                return (
                  <div key="reviews" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                          style={softThemeBtnStyle}
                        >
                          <MessageSquareText className="w-4 h-4" />
                        </span>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                          امتیاز و نظرات مشتریان تأییدشده
                        </h2>
                      </div>
                      {ratingSummary.count > 0 && (
                        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          <Star className="w-4 h-4 fill-amber-500 text-amber-600 dark:text-amber-400" />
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
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5 flex-1 min-w-0">
                          <Info className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                          <span className="min-w-0">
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
                            className="self-start sm:self-center shrink-0 inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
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
                      <div className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                        {/* Rating distribution bar */}
                        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-slate-50/60 dark:bg-slate-950/35">
                          <div className="sm:col-span-4 text-center sm:text-right space-y-1">
                            <div className="text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                              {toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}
                              <span className="text-sm font-medium text-slate-500 dark:text-slate-400 mr-1">/ ۵</span>
                            </div>
                            <div className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i < Math.round(ratingSummary.average) ? 'fill-amber-500' : 'opacity-25'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              بر اساس {toPersianDigits(ratingSummary.count)} تجربه مشتری واقعی
                            </div>
                          </div>
                          <div className="sm:col-span-8 space-y-1.5">
                            {starBuckets.map((b) => (
                              <div key={b.stars} className="flex items-center gap-2 text-[11px] tabular-nums">
                                <span className="w-10 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                                  {toPersianDigits(b.stars)} ستاره
                                </span>
                                <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-amber-400 transition-all"
                                    style={{ width: `${b.pct}%` }}
                                  />
                                </div>
                                <span className="w-6 text-left text-slate-500 dark:text-slate-400">
                                  {toPersianDigits(b.count)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Individual reviews with circular avatars */}
                        {visibleReviews.map((rev) => {
                          const reviewer = db.users.find((u) => u.id === rev.customerId);
                          const reviewerAvatar =
                            reviewer?.avatarImage && isSafeImageSrc(reviewer.avatarImage)
                              ? reviewer.avatarImage
                              : '';
                          const initials = rev.customerName.trim().slice(0, 1) || 'ک';
                          return (
                            <article key={rev.id} className="p-4 sm:p-5 space-y-2">
                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {reviewerAvatar ? (
                                    <img
                                      src={reviewerAvatar}
                                      alt={rev.customerName}
                                      className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                    />
                                  ) : (
                                    <span
                                      aria-hidden="true"
                                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold border shrink-0"
                                      style={softThemeBtnStyle}
                                    >
                                      {initials}
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                      {rev.customerName}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      مشتری تأییدشده
                                    </div>
                                  </div>
                                </div>
                                <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 shrink-0">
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
                              <p className="text-xs leading-6 text-slate-700 dark:text-slate-300 pr-[46px] kk-prose-justify">
                                {rev.comment}
                              </p>
                            </article>
                          );
                        })}

                        {tenantReviews.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setReviewsExpanded((v) => !v)}
                            style={{ color: resolvedAccentHex }}
                            className="w-full py-3 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                          >
                            <span>
                              {reviewsExpanded
                                ? 'بستن نظرات اضافی'
                                : `مشاهده ${toPersianDigits(tenantReviews.length - 3)} نظر بیشتر`}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                reviewsExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              return <Fragment key={secKey} />;
            })}
          </div>

          {/* Booking Sticky Panel (desktop sticky aside; portaled into MobileBookingLab on mobile) */}
          {(() => {
            const latestActiveDesktop = activeTenantBookings[0];
            const showActiveGateDesktop =
              (Boolean(latestActiveDesktop) || Boolean(gatewayConfirmedStub)) &&
              !dismissedActiveNotice &&
              !(isReceiptPopupOpen && receiptState === 'gateway_failed') &&
              !isMobileViewport;
            const bookingPanelInner = (
              <>
              {showActiveGateDesktop ? (
                <div className="py-2 space-y-4">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
                        {activeTenantBookings.length > 1
                          ? `شما ${toPersianDigits(activeTenantBookings.length)} رزرو فعال در این مجموعه دارید`
                          : 'شما در این مجموعه یک رزرو فعال دارید'}
                      </h2>
                      {latestActiveDesktop ? (
                        <>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                            {latestActiveDesktop.serviceName} · {formatJalaliDate(latestActiveDesktop.date)} ·{' '}
                            <span className="whitespace-nowrap">
                              ساعت <span className="font-mono-num font-bold">{toPersianDigits(latestActiveDesktop.startTime)}</span>
                            </span>
                          </p>
                          <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                            کد پیگیری: {latestActiveDesktop.trackingCode}
                          </p>
                        </>
                      ) : (
                        <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                          کد پیگیری: {gatewayConfirmedStub?.trackingCode || 'ثبت شد'}
                        </p>
                      )}
                    </div>
                    <InkStampBadge status={latestActiveDesktop?.status ?? 'confirmed'} compact />
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-3">
                    <p className="text-xs leading-6 font-medium text-slate-700 dark:text-slate-200">
                      آیا می‌خواهید نوبت فعلی را تغییر دهید یا یک رزرو جدید ثبت کنید؟
                    </p>
                    <div className="flex flex-col gap-2">
                      {onOpenCustomerPanel && (
                        <button
                          type="button"
                          onClick={() => onOpenCustomerPanel(latestActiveDesktop?.id, tenant.slug)}
                          style={accentBtnStyle}
                          className="w-full min-h-[42px] rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          تغییر یا مشاهده نوبت
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playUiSound('switch');
                          setDismissedActiveNotice(true);
                        }}
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        رزرو جدید
                      </button>
                    </div>
                  </div>
                </div>
              ) : paymentStep && selectedService && selectedSlot ? (
                <div className="relative space-y-4 lg:overflow-y-auto kk-scrollbar-none min-h-0">
                  {/* Subtle Hold Countdown Halo top-edge drain */}
                  {holdExpiresAt !== null && (
                    <div className="space-y-1">
                      <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
                        <div
                          className="kk-hold-halo-bar h-full rounded-full"
                          style={{
                            backgroundColor: holdRemainingMs < 60000 ? '#f59e0b' : resolvedAccentHex,
                            transform: `scaleX(${Math.max(0.02, Math.min(1, holdRemainingMs / HOLD_DURATION_MS))})`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>مهلت نگهداری موقت زمان انتخاب‌شده</span>
                        <span
                          className="font-mono-num"
                          style={{ color: holdRemainingMs < 60000 ? '#d97706' : resolvedAccentHex }}
                        >
                          {formatCountdownMmSs(holdRemainingMs)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-slate-900 dark:text-slate-50">
                    <CreditCard className="w-5 h-5 shrink-0" style={{ color: resolvedAccentHex }} />
                    <h2 className="text-lg font-bold">
                      {isLiveBackend ? `پرداخت آنلاین ${terms.noun}` : 'پیش‌پرداخت آنلاین (شبیه‌ساز پیش‌نمایش)'}
                    </h2>
                  </div>

                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                    این کسب‌وکار در پلن خود پیش‌پرداخت آنلاین را فعال دارد.
                    {isLiveBackend
                      ? ' پس از پرداخت در درگاه بانکی و بازگشت به سایت، رسید دیجیتال شما به‌صورت خودکار چاپ می‌شود.'
                      : ' در محیط پیش‌نمایش، می‌توانید مسیر رفت و برگشت از درگاه را با گزینه‌های زیر تست کنید:'}
                  </p>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">{terms.itemSingular}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {selectedResource ? selectedResource.name : selectedService.name}
                      </span>
                    </div>
                    {activePricing && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">مبنای محاسبه</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                          {activePricing.basis === 'per_person'
                            ? `${formatPersianPrice(activePricing.discountedUnitPrice)} × ${toPersianDigits(activePricing.seats)} نفر`
                            : 'کل میز / دستگاه'}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">زمان</span>
                      <span className="font-mono-num text-slate-900 dark:text-slate-100">
                        {toPersianDigits(selectedSlot.startTime)} · {formatJalaliDate(selectedDate)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">
                        {depositBreakdown.hasDeposit ? 'مبلغ کل' : 'مبلغ قابل پرداخت'}
                      </span>
                      <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatPersianPrice(effectiveBookingPrice)}
                      </span>
                    </div>
                    {depositBreakdown.hasDeposit && (
                      <>
                        <div className="flex justify-between tabular-nums">
                          <span className="text-slate-700 dark:text-slate-200 font-semibold">
                            بیعانه قابل پرداخت آنلاین ({toPersianDigits(depositBreakdown.depositPercent)}٪)
                          </span>
                          <span className="font-extrabold" style={{ color: resolvedAccentHex }}>
                            {formatPersianPrice(onlineChargeAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">باقی‌مانده در محل</span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {formatPersianPrice(depositBreakdown.remainingAmount)}
                          </span>
                        </div>
                      </>
                    )}
                    {activeFreeCancelHours > 0 && (
                      <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        لغو رایگان تا {toPersianDigits(activeFreeCancelHours)} ساعت قبل
                        {activeNoShowPenaltyPercent > 0
                          ? ` · جریمه لغو دیرهنگام / عدم حضور: ${toPersianDigits(activeNoShowPenaltyPercent)}٪`
                          : ''}
                      </div>
                    )}
                  </div>

                  {paymentError && (
                    <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3 text-xs text-rose-700 dark:text-rose-300">
                      {paymentError}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {isMobileViewport ? (
                      <SlideToConfirm
                        label={
                          isLiveBackend
                            ? 'برای انتقال به درگاه بکشید'
                            : 'برای پرداخت موفق آزمایشی بکشید'
                        }
                        confirmedLabel="در حال صدور رسید..."
                        accentHex={resolvedAccentHex}
                        onConfirm={() => handleSimulatedPayment('success')}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSimulatedPayment('success')}
                        className="kk-press w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                      >
                        {isLiveBackend ? 'ادامه و پرداخت آنلاین' : 'شبیه‌سازی بازگشت موفق از درگاه'}
                      </button>
                    )}

                    {!isLiveBackend && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleSimulatedPayment('verifying')}
                          className="kk-press rounded-xl border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 py-2 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          تست «در انتظار تایید»
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSimulatedPayment('fail')}
                          className="kk-press rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 py-2 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          تست «ناموفق درگاه»
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSimulatedPayment('cancel')}
                      className="w-full rounded-lg py-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      انصراف و بازگشت
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="shrink-0 space-y-1 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                      {terms.bookingVerb}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedResource && activePricing
                        ? `${selectedResource.name} · ${toPersianDigits(effectiveBookingDuration)} دقیقه`
                        : selectedService
                          ? `${selectedService.name} · ${toPersianDigits(effectiveBookingDuration)} دقیقه`
                          : 'ابتدا یک گزینه را انتخاب کنید'}
                    </p>
                    {showPrices && activePricing && activePricing.finalTotal > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
                        <span className="font-extrabold" style={{ color: resolvedAccentHex }}>
                          {formatPersianPrice(activePricing.finalTotal)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {activePricing.basis === 'per_person'
                            ? `(${formatPersianPrice(activePricing.discountedUnitPrice)} هر نفر × ${toPersianDigits(activePricing.seats)})`
                            : '(کل میز / دستگاه)'}
                        </span>
                        {activePricing.hasDiscount && (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">
                            {toPersianDigits(activePricing.discountPercent)}٪ تخفیف
                          </span>
                        )}
                      </div>
                    )}
                    {selectedService?.durationNote && !activePricing && (
                      <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 pt-0.5">
                        {selectedService.durationNote}
                      </p>
                    )}
                    {activePolicySummary && (
                      <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] leading-5 text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div className="font-medium text-teal-800 dark:text-teal-300">
                          {activePolicySummary}
                        </div>
                        {showPrices && depositBreakdown.hasDeposit && effectiveBookingPrice > 0 && (
                          <div className="tabular-nums text-slate-500 dark:text-slate-400">
                            بیعانه آنلاین: {formatPersianPrice(depositBreakdown.depositAmount)} · باقی‌مانده در محل:{' '}
                            {formatPersianPrice(depositBreakdown.remainingAmount)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="lg:flex-1 lg:overflow-y-auto kk-scrollbar-none min-h-0 py-2.5 space-y-3">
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
                        dayAvailability={calendarDayAvailability}
                        accentHex={resolvedAccentHex}
                        accentTextHex={resolvedAccentTextHex}
                        maxMonthOffset={Math.max(1, Math.ceil((tenant.bookingWindowDays ?? 35) / 30))}
                      />
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="روزهای قبلی"
                          onClick={() => dateScrollerRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
                          className="w-7 h-12 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <div
                          ref={dateScrollerRef}
                          className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5 snap-x snap-mandatory scroll-px-1"
                        >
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
                                className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 min-w-[68px] transition-colors shrink-0 snap-start cursor-pointer ${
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
                        <button
                          type="button"
                          aria-label="روزهای بعدی"
                          onClick={() => dateScrollerRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
                          className="w-7 h-12 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    {selectedDateOverride?.note && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 rounded-lg px-2.5 py-1.5">
                        یادداشت این روز: {selectedDateOverride.note}
                      </p>
                    )}
                  </div>

                  {/* Selected table summary for cafe/restaurant (2D floor plan lives in the spaces/services section) */}
                  {showCafeFloorPlanInServices ? (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {selectedResource
                            ? `${selectedResource.name} (${toPersianDigits(selectedResource.seats ?? selectedResource.capacity)} نفره)`
                            : 'میز هنوز انتخاب نشده (انتخاب خودکار)'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {selectedResource
                            ? selectedResource.zone === 'outdoor'
                              ? 'فضای باز (تراس / حیاط)'
                              : 'فضای بسته (سالن داخلی)'
                            : 'برای انتخاب از نقشه دوبعدی به بخش انتخاب میز بروید.'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById('kk-cafe-spaces-section');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        style={{ color: resolvedAccentHex }}
                        className="font-bold hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {selectedResource ? 'تغییر میز' : 'نقشه میزها'}
                      </button>
                    </div>
                  ) : (specialistPickerEnabled || showGameNetStations) && serviceFilteredResources.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <UserRound className="w-4 h-4 text-slate-400" />
                        <span>{terms.resourcePickerLabel}</span>
                      </div>
                      <SmartSelect
                        compact
                        searchable={serviceFilteredResources.length > 5}
                        title={terms.resourcePickerLabel}
                        value={
                          selectedResource && serviceFilteredResources.some((r) => r.id === selectedResource.id)
                            ? selectedResourceId
                            : ''
                        }
                        onChange={(val) => {
                          setSelectedResourceId(val);
                          setSelectedSlot(null);
                          setWaitlistSlotTime(null);
                        }}
                        options={[
                          { value: '', label: 'اولین گزینه آزاد (پیشنهادی)' },
                          ...serviceFilteredResources.map((res) => ({
                            value: res.id,
                            label: `${res.tableCode ? `[${res.tableCode}] ` : ''}${res.name}`,
                            hint:
                              [
                                res.specialty,
                                res.capacity > 1 ? `ظرفیت ${toPersianDigits(res.capacity)}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ') || undefined,
                          })),
                        ]}
                      />
                      {selectedResource &&
                        serviceFilteredResources.some((r) => r.id === selectedResource.id) &&
                        (selectedResource.specialty ||
                          selectedResource.description ||
                          (selectedResource.amenities && selectedResource.amenities.length > 0)) && (
                          <div className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 space-y-0.5 pt-0.5">
                            {selectedResource.specialty && (
                              <div className="font-semibold text-teal-800 dark:text-teal-300">
                                تخصص / کاربری: {selectedResource.specialty}
                              </div>
                            )}
                            {selectedResource.description && <div>{selectedResource.description}</div>}
                            {selectedResource.amenities && selectedResource.amenities.length > 0 && (
                              <div className="text-slate-500 dark:text-slate-400">
                                امکانات: {selectedResource.amenities.join(' · ')}
                              </div>
                            )}
                          </div>
                        )}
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

                    {usage.canAcceptBooking && !selectedSlot && firstAvailableSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          setWaitlistSlotTime(null);
                          setSelectedSlot({
                            startTime: firstAvailableSlot.startTime,
                            endTime: firstAvailableSlot.endTime,
                          });
                        }}
                        style={{
                          borderColor: hexToRgba(resolvedAccentHex, 0.35),
                          backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                          color: resolvedAccentHex,
                        }}
                        className="w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>انتخاب سریع نزدیک‌ترین زمان</span>
                        </span>
                        <span className="font-mono-num">
                          {toPersianDigits(firstAvailableSlot.startTime)}
                        </span>
                      </button>
                    )}

                    <LiveHorizonScrubber
                      slots={availableSlots}
                      activePeriod={horizonPeriod}
                      onSelectPeriod={setHorizonPeriod}
                      accentHex={resolvedAccentHex}
                      layoutIdPrefix="kk-horizon-desktop"
                    />

                    {availableSlots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        {isSelectedDateHoliday
                          ? 'این تاریخ به‌عنوان روز تعطیل اختصاصی کسب‌وکار ثبت شده است.'
                          : 'این روز تعطیل است یا بازه‌ای برای مدت این خدمت باقی نمانده.'}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[152px] overflow-y-auto kk-scrollbar-none">
                        {availableSlots
                          .filter(
                            (s) =>
                              horizonPeriod === 'all' ||
                              classifySlotPeriod(s.startTime) === horizonPeriod,
                          )
                          .map((slot) => {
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

                  {/* Promo / Gift card redemption (collapsible to keep sticky booking panel compact) */}
                  {showPrices && baseBookingPrice > 0 && ((db.discountCodes?.some((d) => d.tenantId === tenant.id && d.isActive)) || (db.giftCards?.some((g) => g.tenantId === tenant.id && g.status === 'active'))) && (
                    <div className="space-y-1.5">
                      {!promoExpanded && !appliedPromo && !promoInput ? (
                        <button
                          type="button"
                          onClick={() => setPromoExpanded(true)}
                          className="text-xs font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          کد تخفیف یا گیفت‌کارت دارید؟
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                              کد تخفیف یا گیفت‌کارت (اختیاری)
                            </label>
                            {!appliedPromo && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPromoExpanded(false);
                                  setPromoError('');
                                }}
                                className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                              >
                                بستن
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1 min-w-0">
                              <input
                                ref={promoDesktopInputRef}
                                type="text"
                                value={promoInput}
                                onChange={(e) => {
                                  setPromoInput(e.target.value.toUpperCase());
                                  setPromoError('');
                                }}
                                placeholder="مثلاً KEYKHALIE15"
                                dir="ltr"
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num uppercase text-slate-900 dark:text-slate-100 focus:border-[var(--kk-tenant-accent)] focus:outline-none"
                              />
                              <GravityDropError
                                triggerSeq={promoErrorSeq}
                                variant="input"
                                items={droppedPromoChars}
                                align="start"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={handleApplyPromo}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--kk-tenant-accent)] cursor-pointer shrink-0"
                            >
                              اعمال
                            </button>
                          </div>
                          {promoError && (
                            <p className="text-[11px] text-rose-600 dark:text-rose-400">{promoError}</p>
                          )}
                          {appliedPromo && (
                            <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              <span>
                                {appliedPromo.code} اعمال شد ({formatPersianPrice(appliedPromoDeduction)} کسر)
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setAppliedPromo(null);
                                  setPromoInput('');
                                  setPromoExpanded(false);
                                }}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                              >
                                حذف
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  </div>

                  {/* Action CTA pinned to viewport bottom */}
                  <div className="shrink-0 space-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <StatefulButton
                      type="button"
                      status={bookingCtaStatus}
                      successLabel="رزرو ثبت شد"
                      playSound={false}
                      disabled={!tenant.isActive || !usage.canAcceptBooking || !selectedService || !selectedSlot}
                      onClick={handleContinueBooking}
                      icon={<CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />}
                      className="kk-btn-sweep relative w-full rounded-xl border py-3 text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-92"
                      style={accentBtnStyle}
                    >
                      <span>
                        {!currentUser
                          ? terms.loginSubmitLabel
                          : onlinePaymentEnabled && effectiveBookingPrice > 0
                            ? depositBreakdown.hasDeposit
                              ? `پرداخت بیعانه (${formatPersianPrice(onlineChargeAmount)})`
                              : `ادامه و پرداخت (${formatPersianPrice(effectiveBookingPrice)})`
                            : terms.submitLabel}
                      </span>
                    </StatefulButton>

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
              </>
            );
            if (isMobileViewport) {
              return mobileBookingSlot
                ? createPortal(
                    <div className="relative space-y-2">{bookingPanelInner}</div>,
                    mobileBookingSlot,
                  )
                : null;
            }
            return (
              <aside
                id="kk-booking-panel"
                ref={desktopBookingAnchorRef}
                className={`lg:col-span-5 lg:sticky lg:top-[76px] scroll-mt-24 rounded-2xl ${bookingFocusPulse ? 'kk-focus-pulse' : ''}`}
              >
                <div className="kk-box-glow relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:max-h-[calc(100vh-5.25rem)] lg:flex lg:flex-col p-3.5 sm:p-4">
                  <CategoryBoxCornerDecor presetId={presetId} accentColor={resolvedAccentHex} glyphIndex={0} />
                  {bookingPanelInner}
                </div>
              </aside>
            );
          })()}
        </section>

        {/* Powered by branding (controlled by remove_branding feature flag!) */}
        {!removeBranding && (
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            قدرت‌گرفته از پلتفرم نوبت‌گیری کی خالیه (keykhalie.ir)
          </div>
        )}
      </div>

      {/* Sleek animated floating quick-book button (shown only outside Hero and Booking sections) */}
      {showMobileStickyQuickBook &&
        selectedService &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lg:hidden fixed inset-x-0 z-[35] px-4 flex justify-center pointer-events-none"
            style={{ bottom: 'calc(6.7rem + env(safe-area-inset-bottom))', ...tenantCssVars }}
          >
            <button
              type="button"
              onClick={handleQuickBookClick}
              style={{
                ...accentBtnStyle,
                boxShadow: `0 12px 28px -6px ${hexToRgba(resolvedAccentHex, 0.52)}, 0 4px 12px -4px rgba(15, 23, 42, 0.25)`,
              }}
              className="pointer-events-auto kk-quick-book-pop kk-ribbon-sheen kk-press relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-2.5 min-h-[44px] text-[13px] font-extrabold tracking-tight ring-2 ring-white/85 dark:ring-slate-900/90 cursor-pointer whitespace-nowrap"
            >
              <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
              <span>{terms.bookingVerb || 'رزرو سریع نوبت'}</span>
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white/20">
                <ChevronUp className="w-3.5 h-3.5 kk-float-arrow shrink-0" strokeWidth={2.75} />
              </span>
            </button>
          </div>,
          document.body,
        )}
      <MotionPortalModal
        isOpen={showQrModal && qrPosterEnabled}
        onClose={() => setShowQrModal(false)}
        ariaLabel={`کد QR صفحه ${tenant.name}`}
        backdropClassName="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-lg rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xl space-y-3"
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
        <Suspense fallback={null}>
          <TenantQrPosterCard
            tenant={tenant}
            categoryName={category?.name}
            fallbackPreset={category?.themePreset}
            isFeatureEnabled={qrPosterEnabled}
            compact
          />
        </Suspense>
      </MotionPortalModal>
      <MotionPortalModal
        isOpen={isReceiptPopupOpen}
        onClose={closeReceiptPopup}
        ariaLabel={terms.confirmedTitle || 'نتیجه رزرو'}
        backdropClassName="kk-modal-backdrop fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-slate-950/72 backdrop-blur-xs overscroll-contain touch-none"
        panelClassName={`kk-receipt-aura-frame relative w-full max-w-md max-h-[92dvh] ${
          receiptState === 'gateway_verifying'
            ? 'is-verifying'
            : receiptState === 'gateway_failed'
              ? 'is-failed'
              : 'is-success'
        }`}
      >
        <div className="kk-receipt-aura-inner relative w-full max-h-[calc(92dvh-6px)] overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y bg-slate-50 dark:bg-slate-950 p-4 sm:p-5 space-y-2 kk-scrollbar-none">
          <div className="kk-receipt-sheen" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {receiptState === 'gateway_verifying'
                ? 'استعلام وضعیت پرداخت'
                : receiptState === 'gateway_failed'
                  ? 'نتیجه تراکنش درگاه'
                  : 'رسید دیجیتال رزرو'}
            </span>
            <button
              type="button"
              onClick={closeReceiptPopup}
              aria-label="بستن پنجره رسید"
              className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ReceiptFlipPass
            appointment={confirmedAppointment}
            tenant={tenant}
            receiptState={receiptState}
            gatewayMeta={gatewayMeta}
            holdRemainingMs={holdRemainingMs}
            accentHex={resolvedAccentHex}
            accentBtnStyle={accentBtnStyle}
            softThemeBtnStyle={softThemeBtnStyle}
            resourceLabel={
              terms.isCafeOrRestaurant ? 'میز / فضا' : terms.isGameNet ? 'سیستم / کنسول' : 'متخصص / فضا'
            }
            confirmedTitle={terms.confirmedTitle}
            bookAnotherLabel={terms.bookAnotherLabel}
            offlineCalendarEnabled={offlineCalendarEnabled}
            smsReminderEnabled={smsReminderEnabled}
            onConfirmServerVerify={
              !isLiveBackend
                ? () => {
                    if (selectedService && selectedSlot) {
                      handleSimulatedPayment('success');
                    } else {
                      setReceiptState('sandbox_paid');
                      setHoldExpiresAt(null);
                      playUiSound('success');
                    }
                  }
                : undefined
            }
            onRetryPayment={
              selectedService && selectedSlot
                ? () => {
                    setGatewayCallbackActive(false);
                    setPaymentError('');
                    setHoldExpiresAt(buildHoldExpiryTimestamp(5));
                    setPaymentStep(true);
                  }
                : undefined
            }
            onOpenCustomerPanel={
              onOpenCustomerPanel
                ? () => {
                    const apptId = confirmedAppointment?.id;
                    closeReceiptPopup();
                    onOpenCustomerPanel(apptId, tenant.slug);
                  }
                : undefined
            }
            onArchiveOrClose={closeReceiptPopup}
          />
        </div>
      </MotionPortalModal>
      <Suspense fallback={null}>
        <TenantShareModal
          open={showShareModal}
          onClose={() => setShowShareModal(false)}
          businessName={tenant.name}
          tagline={tenant.tagline}
          slug={tenant.slug}
          logoImage={tenant.logoImage}
          logoText={tenant.logoText}
          cityLabel={[tenant.city, tenant.neighborhood].filter(Boolean).join('، ')}
        />
      </Suspense>
      <Suspense fallback={null}>
        <PortfolioLightbox
          items={portfolioItems}
          activeIndex={portfolioLightboxIndex}
          businessName={tenant.name}
          accentHex={resolvedAccentHex}
          accentBtnStyle={accentBtnStyle}
          onClose={() => setPortfolioLightboxIndex(null)}
          onChangeIndex={setPortfolioLightboxIndex}
          onBookService={(serviceName) => {
            const matched = services.find((s) => s.name === serviceName);
            if (matched) {
              setSelectedServiceId(matched.id);
            }
            setDismissedActiveNotice(true);
            window.setTimeout(() => {
              handleQuickBookClick();
            }, 80);
          }}
        />
      </Suspense>
    </div>
  );
}
