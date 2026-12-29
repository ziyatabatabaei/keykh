import { lazy, memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lock,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  Search,
  Settings,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
  Check,
  X,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import { SmartSelect } from '@/src/components/SmartSelectField';
import {
  Appointment,
  AppointmentStatus,
  BookingResource,
  CustomerCrmRecord,
  DateScheduleOverride,
  DiscountCode,
  GiftCard,
  KeyKhalieDatabase,
  LoyaltyConfig,
  NfcStandConfig,
  ServiceItem,
  ServicePackage,
  SmsAutomationRule,
  Tenant,
  TenantFinanceConfig,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  User,
  WorkingDay,
} from '@/src/types/contracts';
import { getCategoryTerms, getVerticalResourceConfig } from '@/src/lib/terminology';
import { ManagerBranchSwitcher } from '@/src/components/ManagerBranchSwitcher';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import type { OffersSubTab } from '@/src/components/OffersAndGiftCardsTab';

const SpaceAndStationManager = lazy(() =>
  import('@/src/components/SpaceAndStationManager').then((m) => ({
    default: m.SpaceAndStationManager,
  })),
);
const CustomerCrmTab = lazy(() =>
  import('@/src/components/CustomerCrmTab').then((m) => ({
    default: m.CustomerCrmTab,
  })),
);
const AnalyticsReportTab = lazy(() =>
  import('@/src/components/AnalyticsReportTab').then((m) => ({
    default: m.AnalyticsReportTab,
  })),
);
const SmsMarketingTab = lazy(() =>
  import('@/src/components/SmsMarketingTab').then((m) => ({
    default: m.SmsMarketingTab,
  })),
);
const OffersAndGiftCardsTab = lazy(() =>
  import('@/src/components/OffersAndGiftCardsTab').then((m) => ({
    default: m.OffersAndGiftCardsTab,
  })),
);
const BranchesAndNfcTab = lazy(() => import('@/src/components/BranchesAndNfcTab').then((m) => ({ default: m.BranchesAndNfcTab })));
const AdminSupportBanner = lazy(() => import('@/src/components/AdminSupportBanner').then((m) => ({ default: m.AdminSupportBanner })));
import { Time24Select } from '@/src/components/Time24Select';
import { MobilePanelNav } from '@/src/components/MobilePanelNav';
import { InkStampBadge } from '@/src/components/InkStampBadge';
import { SwipeActionRow, type SwipeActionItem } from '@/src/components/SwipeActionRow';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { usePanelSwipe } from '@/src/hooks/usePanelSwipe';
const ManagerAccountTab = lazy(() =>
  import('@/src/components/ManagerAccountTab').then((m) => ({
    default: m.ManagerAccountTab,
  })),
);
const ManagerTicketsTab = lazy(() =>
  import('@/src/components/ManagerTicketsTab').then((m) => ({
    default: m.ManagerTicketsTab,
  })),
);
const ManagerContactTab = lazy(() =>
  import('@/src/components/ManagerContactTab').then((m) => ({
    default: m.ManagerContactTab,
  })),
);
const ManagerManualBookingModal = lazy(() =>
  import('@/src/components/ManagerManualBookingModal').then((m) => ({
    default: m.ManagerManualBookingModal,
  })),
);
const ManagerGalleryTab = lazy(() =>
  import('@/src/components/ManagerGalleryTab').then((m) => ({
    default: m.ManagerGalleryTab,
  })),
);
const ManagerServicesTab = lazy(() =>
  import('@/src/components/ManagerServicesTab').then((m) => ({
    default: m.ManagerServicesTab,
  })),
);
const ManagerHoursTab = lazy(() =>
  import('@/src/components/ManagerHoursTab').then((m) => ({
    default: m.ManagerHoursTab,
  })),
);
const ManagerProfileTab = lazy(() =>
  import('@/src/components/ManagerProfileTab').then((m) => ({
    default: m.ManagerProfileTab,
  })),
);
const ManagerApptDetailModal = lazy(() =>
  import('@/src/components/ManagerApptDetailModal').then((m) => ({
    default: m.ManagerApptDetailModal,
  })),
);
import {
  canUserAccessManagerTab,
  canUserManageTenant,
  formatLimitValue,
  getFeatureGateReason,
  getManageableTenants,
  getMergedRoleCatalog,
  getPlanUsage,
  getUserBranchRole,
  hasFeature,
} from '@/src/lib/access';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getIranDayIndex,
  getTodayIso,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta, getPaymentStatusMeta } from '@/src/lib/statusLabels';
import { GENERATED_IMAGES } from '@/src/data/defaults';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ConfirmDialog';

const TenantQrPosterCard = lazy(() =>
  import('@/src/components/TenantQrPosterCard').then((m) => ({
    default: m.TenantQrPosterCard,
  })),
);
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/DataMotionPrimitives';

export type ManagerTab =
  | 'overview'
  | 'appointments'
  | 'customers'
  | 'analytics'
  | 'marketing'
  | 'offers'
  | 'spaces'
  | 'services'
  | 'hours'
  | 'gallery'
  | 'profile'
  | 'account'
  | 'contact'
  | 'qr'
  | 'branches'
  | 'tickets';

interface ManagerPanelViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  requestedTab?: { tab: ManagerTab; sectionId?: string; appointmentId?: string; tenantId?: string; supportMode?: boolean; nonce: number; } | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenTenant: (slug: string) => void;
  onGoToPlans: () => void;
  onUpdateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  onRescheduleAppointment?: (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }) => boolean;
  onCreateManualAppointment?: (payload: {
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
    manualCustomer: {
      customerId?: string;
      customerName: string;
      customerPhone: string;
      isManualByManager?: boolean;
    };
  }) => Appointment | null;
  onAddService: (tenantId: string, data: Omit<ServiceItem, 'id' | 'tenantId'>) => void;
  onUpdateService: (service: ServiceItem) => void;
  onDeleteService: (serviceId: string) => void;
  onUpdateWorkingDays: (
    tenantId: string,
    days: WorkingDay[],
    interval: number,
    options?: {
      bufferMinutes?: number;
      holidayDates?: string[];
      dateOverrides?: Record<string, DateScheduleOverride>;
      bookingWindowDays?: number;
    },
  ) => void;
  onSaveResource?: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onDeleteResource?: (resourceId: string) => void;
  onReplaceZoneTables?: (
    tenantId: string,
    zone: 'indoor' | 'outdoor',
    count: number,
    seatsPerTable: number,
  ) => void;
  onAddGalleryItem: (
    tenantId: string,
    payload: {
      title: string;
      caption: string;
      imageUrl: string;
      galleryType?: 'gallery' | 'portfolio';
      serviceName?: string;
      albumId?: string;
    },
  ) => void;
  onSaveGalleryAlbum?: (
    tenantId: string,
    payload: { id?: string; title: string; description?: string; coverImage?: string; isVisible?: boolean },
  ) => void;
  onDeleteGalleryAlbum?: (tenantId: string, albumId: string) => void;
  onUpdateGalleryItemAlbum?: (itemId: string, albumId?: string) => void;
  onToggleGalleryVisibility: (id: string) => void;
  onDeleteGalleryItem: (id: string) => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onUpdateUserProfile?: (patch: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
    bio?: string;
    birthDate?: string;
    specialtyTitle?: string;
    avatarImage?: string;
  }) => void;
  onSaveCustomerCrm?: (record: CustomerCrmRecord) => void;
  onHydrateTenantCrm?: (tenantId: string) => void;
  onHydrateTenantGrowth?: (tenantId: string) => void;
  onSaveFinanceConfig?: (tenantId: string, finance: TenantFinanceConfig) => void;
  onSaveSmsAndLoyalty?: (tenantId: string, payload: { smsRules: SmsAutomationRule[]; loyalty: LoyaltyConfig }) => void;
  onPurchaseSmsCredits?: (tenantId: string, packId: string) => void;
  onSaveServicePassport?: (tenantId: string, payload: { customerPhone: string; customerId?: string; vertical: string; fields: Record<string, string>; notes: string }) => void;
  onShiftDaySchedule?: (tenantId: string, date: string, fromStartTime: string, delayMinutes: number) => void;
  onSaveNfcAndBranch?: (
    tenantId: string,
    payload: { nfcStand: NfcStandConfig; branchLabel?: string },
  ) => void;
  onSaveDiscountCode?: (item: DiscountCode) => void;
  onDeleteDiscountCode?: (id: string) => void;
  onSaveServicePackage?: (item: ServicePackage) => void;
  onDeleteServicePackage?: (id: string) => void;
  onSaveGiftCard?: (item: GiftCard) => void;
  onDeleteGiftCard?: (id: string) => void;
  onGoToRegisterBranch?: () => void;
  branchActions?: BranchActionsApi; phase6Actions?: Phase6ActionsApi;
  onCreateTicket: (payload: {
    tenantId: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    message: string;
  }) => boolean;
  onReplyTicket: (ticketId: string, message: string) => boolean;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  onSendAppointmentMessage?: (appointmentId: string, message: string) => boolean;
  onMarkNotificationsRead?: (filter: {
    role: 'manager' | 'customer';
    tenantId?: string;
    userId?: string;
    phone?: string;
    appointmentId?: string;
  }) => void;
  onActiveTabChange?: (tab: ManagerTab) => void;
  onActiveTenantChange?: (tenantId: string | null) => void;
  onReturnToAdmin?: () => void;
}

export const ManagerPanelView = memo(function ManagerPanelView({
  db, currentUser, requestedTab, onOpenAuth, onOpenTenant, onGoToPlans,
  onUpdateAppointmentStatus, onRescheduleAppointment, onCreateManualAppointment,
  onAddService, onUpdateService, onDeleteService, onUpdateWorkingDays,
  onSaveResource, onDeleteResource, onReplaceZoneTables, onAddGalleryItem,
  onSaveGalleryAlbum, onDeleteGalleryAlbum, onUpdateGalleryItemAlbum,
  onToggleGalleryVisibility, onDeleteGalleryItem, onUpdateTenantProfile,
  onUpdateUserProfile, onSaveCustomerCrm, onHydrateTenantCrm, onHydrateTenantGrowth,
  onSaveFinanceConfig, onSaveSmsAndLoyalty, onPurchaseSmsCredits, onSaveServicePassport, onShiftDaySchedule, onSaveNfcAndBranch,
  onSaveDiscountCode, onDeleteDiscountCode, onSaveServicePackage, onDeleteServicePackage,
  onSaveGiftCard, onDeleteGiftCard, onGoToRegisterBranch,
  branchActions, phase6Actions,
  onCreateTicket, onReplyTicket, onUpdateTicketStatus,
  onSendAppointmentMessage, onMarkNotificationsRead, onActiveTabChange, onActiveTenantChange, onReturnToAdmin,
}: ManagerPanelViewProps) {
  const [tab, setTab] = useState<ManagerTab>(requestedTab?.tab ?? 'overview');
  const [offersSubTab, setOffersSubTab] = useState<OffersSubTab>('codes');
  const orderedTabIdsRef = useRef<ManagerTab[]>([
    'overview',
    'appointments',
    'customers',
    'analytics',
    'marketing',
    'offers',
    'spaces',
    'services',
    'hours',
    'profile',
    'gallery',
    'contact',
    'qr',
    'branches',
    'account',
    'tickets',
  ]);
  const prevTabRef = useRef<ManagerTab>(tab);
  const [crmJumpPhone, setCrmJumpPhone] = useState<{ phone: string; nonce: number } | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    requestedTab?.tenantId ?? db.tenants[0]?.id ?? '',
  );
  const [apptFilter, setApptFilter] = useState<'all' | AppointmentStatus>('all');
  const [apptTimeframe, setApptTimeframe] = useState<
    'all' | 'unread' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'past'
  >('all');
  const [apptDateFilter, setApptDateFilter] = useState('');
  const [apptSort, setApptSort] = useState<'newest' | 'soonest'>('newest');
  const [apptPage, setApptPage] = useState(1);
  const [apptSearch, setApptSearch] = useState('');
  const [selectedApptModalId, setSelectedApptModalId] = useState<string | null>(null);
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [rescheduleSlot, setRescheduleSlot] = useState<{ startTime: string; endTime: string } | null>(null);

  // Today Quick Command Bar & Manual Customer Booking Wizard state
  const [todayQuickStart, setTodayQuickStart] = useState('09:00');
  const [todayQuickEnd, setTodayQuickEnd] = useState('21:00');
  const [manualBookingOpen, setManualBookingOpen] = useState(false);
  const [mobileNavExpanded, setMobileNavExpanded] = useState(false);
  const [simpleNavMode, setSimpleNavMode] = useState(false);

  useEffect(() => {
    if (requestedTab?.tenantId) {
      setSelectedTenantId(requestedTab.tenantId);
      setProfileDraft(null);
    }
    if (requestedTab?.tab) {
      setTab(requestedTab.tab);
      if (requestedTab.appointmentId) {
        const apptId = requestedTab.appointmentId;
        setApptFilter('all');
        setApptTimeframe('all');
        setApptDateFilter('');
        setSelectedApptModalId(apptId);
        const targetAppt = db.appointments.find((a) => a.id === apptId);
        if (targetAppt && onMarkNotificationsRead) {
          onMarkNotificationsRead({
            role: 'manager',
            tenantId: targetAppt.tenantId,
            appointmentId: apptId,
          });
        }
        return;
      }
      const targetId = requestedTab.sectionId;
      window.setTimeout(() => {
        if (targetId) {
          scrollElementBelowStickyChrome(document.getElementById(targetId), { extraPadding: 14 });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
          document.documentElement.scrollTop = 0;
        }
      }, 60);
    }
  }, [requestedTab]);

  // Keep parent mobile dock synchronized and always jump to top instantly on tab switch
  const lastJumpNonceRef = useRef<number | null>(null);
  useLayoutEffect(() => {
    onActiveTabChange?.(tab);
    if (prevTabRef.current !== tab) {
      prevTabRef.current = tab;
      const isFreshJumpRequest =
        requestedTab &&
        requestedTab.nonce !== lastJumpNonceRef.current &&
        Boolean(requestedTab.sectionId || requestedTab.appointmentId);
      if (isFreshJumpRequest && requestedTab) {
        lastJumpNonceRef.current = requestedTab.nonce;
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    }
  }, [tab, onActiveTabChange, requestedTab]);

  // Determine manageable tenants & active branch
  const manageableTenants = useMemo(
    () => getManageableTenants(db, currentUser),
    [db, currentUser],
  );
  const activeTenant: Tenant | undefined = useMemo(
    () => manageableTenants.find((t) => t.id === selectedTenantId) ?? manageableTenants[0],
    [manageableTenants, selectedTenantId],
  );

  useEffect(() => {
    onActiveTenantChange?.(activeTenant?.id ?? null);
    return () => {
      onActiveTenantChange?.(null);
    };
  }, [activeTenant?.id, onActiveTenantChange]);

  const [profileDraft, setProfileDraft] = useState<Tenant | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const OFFERS_SUB_TABS: readonly OffersSubTab[] = ['codes', 'packages', 'gifts'];
  const {
    swipeHandlers: managerSwipeHandlers,
    swipeContainerStyle: managerSwipeStyle,
  } = usePanelSwipe<ManagerTab, OffersSubTab>({
    parentTabs: orderedTabIdsRef.current,
    activeParentTab: tab,
    onChangeParentTab: (next) => {
      setTab(next);
      if (typeof window !== 'undefined' && window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    activeSubTabs: tab === 'offers' ? OFFERS_SUB_TABS : undefined,
    activeSubTab: tab === 'offers' ? offersSubTab : undefined,
    onChangeSubTab: tab === 'offers' ? setOffersSubTab : undefined,
    disabled: Boolean(selectedApptModalId || confirmDialog),
  });

  // Draft working-hours state so managers can edit safely, copy across days, and confirm before saving
  const [hoursDraft, setHoursDraft] = useState<WorkingDay[]>([]);
  const [intervalDraft, setIntervalDraft] = useState<number>(30);
  const [bufferDraft, setBufferDraft] = useState<number>(0);
  const [holidaysDraft, setHolidaysDraft] = useState<string[]>([]);
  const [dateOverridesDraft, setDateOverridesDraft] = useState<Record<string, DateScheduleOverride>>({});
  const [bookingWindowDraft, setBookingWindowDraft] = useState<number>(35);
  const [hoursDirty, setHoursDirty] = useState(false);

  useEffect(() => {
    if (!activeTenant) return;
    setHoursDraft(activeTenant.workingDays.map((d) => ({ ...d })));
    setIntervalDraft(activeTenant.slotIntervalMinutes);
    setBufferDraft(activeTenant.bufferMinutes ?? 0);
    setHolidaysDraft([...(activeTenant.holidayDates ?? [])]);
    setDateOverridesDraft({ ...(activeTenant.dateOverrides ?? {}) });
    setBookingWindowDraft(activeTenant.bookingWindowDays ?? 35);
    setHoursDirty(false);
    const today = getTodayIso();
    const ov = activeTenant.dateOverrides?.[today];
    const wd = activeTenant.workingDays.find((d) => d.dayIndex === getIranDayIndex(today));
    setTodayQuickStart(ov?.startTime ?? wd?.startTime ?? '09:00');
    setTodayQuickEnd(ov?.endTime ?? wd?.endTime ?? '21:00');
  }, [activeTenant?.id]);

  useEffect(() => {
    if (tab === 'customers' && activeTenant?.id && onHydrateTenantCrm) {
      onHydrateTenantCrm(activeTenant.id);
    }
    if (
      (tab === 'analytics' || tab === 'marketing' || tab === 'offers' || tab === 'branches') &&
      activeTenant?.id &&
      onHydrateTenantGrowth
    ) {
      onHydrateTenantGrowth(activeTenant.id);
    }
  }, [tab, activeTenant?.id, onHydrateTenantCrm, onHydrateTenantGrowth]);

  // Sync draft when opening profile tab
  const currentDraft =
    profileDraft && activeTenant && profileDraft.id === activeTenant.id
      ? profileDraft
      : activeTenant ?? null;

  if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin' && manageableTenants.length === 0)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <Layers className="w-10 h-10 text-teal-600 dark:text-teal-400 mx-auto" strokeWidth={1.5} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            پنل مدیر کسب‌وکار
          </h1>
          <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
            برای مدیریت خدمات، ساعات کاری، گالری نمونه‌کار و نوبت‌های مجموعه خود با حساب «مدیر کسب‌وکار» وارد شوید یا یکی از حساب‌های نمونه را انتخاب کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          ورود به پنل کسب‌وکار
        </button>
      </div>
    );
  }

  if (!activeTenant) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          هنوز کسب‌وکاری به حساب شما متصل نیست
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          از پنل ادمین کل یا فرم ثبت‌نام مدیر کسب‌وکار یک مجموعه جدید ایجاد کنید.
        </p>
      </div>
    );
  }

  const usage = getPlanUsage(db, activeTenant);
  const canCustomBrand = hasFeature(db, activeTenant, 'custom_branding');
  const canSeeAnalytics = hasFeature(db, activeTenant, 'analytics_panel');
  const canUseGallery = hasFeature(db, activeTenant, 'gallery_portfolio');
  const canUseQrPoster = hasFeature(db, activeTenant, 'qr_poster');
  const canUseOfflineCalendar = hasFeature(db, activeTenant, 'offline_calendar');
  const canUseCafePlanner = hasFeature(db, activeTenant, 'cafe_seating_planner');
  const canUseGameNetPlanner = hasFeature(db, activeTenant, 'gamenet_station_planner');
  const canManageAppointments = canUserManageTenant(db, currentUser, activeTenant.id, 'action:manage_appointments');
  const canEditCatalog = canUserManageTenant(db, currentUser, activeTenant.id, 'action:edit_catalog');
  const activeCategoryObj = db.categories.find((c) => c.id === activeTenant.categoryId);
  const activeCategoryName = activeCategoryObj?.name;
  const terms = getCategoryTerms(activeCategoryObj);
  const galleryReason = getFeatureGateReason(db, activeTenant, 'gallery_portfolio');

  const tenantAppointments = db.appointments
    .filter((a) => a.tenantId === activeTenant.id)
    .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));

  const tenantServices = db.services.filter((s) => s.tenantId === activeTenant.id);
  const tenantResources = (db.resources ?? []).filter((r) => r.tenantId === activeTenant.id);
  const tenantGallery = db.gallery.filter((g) => g.tenantId === activeTenant.id);
  const tenantTickets = (db.tickets ?? [])
    .filter((tk) => tk.tenantId === activeTenant.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const openTicketsCount = tenantTickets.filter((tk) => tk.status !== 'closed').length;
  const todayIso = getTodayIso();
  const todayAppointments = tenantAppointments
    .filter((a) => a.date === todayIso && a.status !== 'cancelled')
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const todayBookingsCount = todayAppointments.length;
  const confirmedCount = tenantAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'completed',
  ).length;
  const demoRevenue = tenantAppointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + a.price, 0);

  const tomorrowIso = (() => {
    const d = new Date(`${todayIso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  })();
  const weekEndIso = (() => {
    const d = new Date(`${todayIso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 6);
    return d.toISOString().slice(0, 10);
  })();

  const managerUnreadAlerts = db.notifications.filter(
    (n) => n.recipientRole === 'manager' && n.tenantId === activeTenant.id && n.isRead === false,
  );
  const unreadApptIds = new Set(managerUnreadAlerts.map((n) => n.appointmentId));

  const filteredAppts = tenantAppointments
    .filter((a) => {
      if (apptFilter !== 'all' && a.status !== apptFilter) return false;
      if (apptDateFilter && a.date !== apptDateFilter) return false;
      if (!apptDateFilter) {
        if (apptTimeframe === 'unread' && !unreadApptIds.has(a.id)) return false;
        if (apptTimeframe === 'today' && a.date !== todayIso) return false;
        if (apptTimeframe === 'tomorrow' && a.date !== tomorrowIso) return false;
        if (apptTimeframe === 'week' && (a.date < todayIso || a.date > weekEndIso)) return false;
        if (apptTimeframe === 'upcoming' && a.date < todayIso) return false;
        if (apptTimeframe === 'past' && a.date >= todayIso) return false;
      }
      const q = apptSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        a.customerName.toLowerCase().includes(q) ||
        a.customerPhone.includes(q) ||
        a.trackingCode.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q) ||
        (a.resourceName ?? '').toLowerCase().includes(q) ||
        (a.staffName ?? '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (apptSort === 'soonest') {
        return `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`);
      }
      return (b.createdAt || `${b.date} ${b.startTime}`).localeCompare(
        a.createdAt || `${a.date} ${a.startTime}`,
      );
    });

  const APPT_PAGE_SIZE = 10;
  const totalApptPages = Math.max(1, Math.ceil(filteredAppts.length / APPT_PAGE_SIZE));
  const safeApptPage = Math.min(apptPage, totalApptPages);
  const pageStartIndex = (safeApptPage - 1) * APPT_PAGE_SIZE;
  const pagedAppts = filteredAppts.slice(pageStartIndex, pageStartIndex + APPT_PAGE_SIZE);
  const selectedApptModal = selectedApptModalId
    ? tenantAppointments.find((a) => a.id === selectedApptModalId) ?? null
    : null;

  const openApptDetailModal = (appt: Appointment) => {
    setSelectedApptModalId(appt.id);
    if (unreadApptIds.has(appt.id)) {
      onMarkNotificationsRead?.({
        role: 'manager',
        tenantId: activeTenant.id,
        appointmentId: appt.id,
      });
    }
  };

  const rescheduleSlots =
    rescheduleTarget
      ? generateAvailableSlots({
          tenant: activeTenant,
          date: rescheduleDate,
          durationMinutes: rescheduleTarget.durationMinutes,
          appointments: db.appointments,
          resources: db.resources,
          resourceId: rescheduleTarget.resourceId,
          serviceId: rescheduleTarget.serviceId,
          excludeAppointmentId: rescheduleTarget.id,
        })
      : [];

  const mergedSpacesAndServices = terms.isCafeOrRestaurant || terms.isGameNet;
  const rawActiveTab: ManagerTab = mergedSpacesAndServices && tab === 'services' ? 'spaces' : tab;

  const spacesTabLabel = terms.isCafeOrRestaurant
    ? 'فضا، میز و منوی رزرو'
    : terms.isGameNet
      ? 'کنسول، PC و منوی رزرو'
      : getVerticalResourceConfig(terms.vertical).tabLabel;

  const servicesTabLabel = terms.isCafeOrRestaurant
    ? 'پکیج‌های تکمیلی رزرو'
    : terms.isGameNet
      ? 'پکیج‌های ویژه بازی'
      : terms.serviceLabel;

  const baseNavGroups: {
    id: string;
    title: string;
    items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number; locked?: boolean }[];
  }[] = [
    {
      id: 'daily',
      title: 'عملیات روزانه',
      items: [
        { id: 'overview', label: 'خلاصه و سهمیه', icon: <BarChart3 className="w-4 h-4" /> },
        {
          id: 'appointments',
          label: terms.nounPlural,
          icon: <CalendarCheck className="w-4 h-4" />,
          badge: managerUnreadAlerts.length > 0 ? managerUnreadAlerts.length : undefined,
        },
        { id: 'customers', label: 'مشتریان (CRM)', icon: <Users className="w-4 h-4" /> },
      ],
    },
    {
      id: 'growth',
      title: 'رشد و فروش',
      items: [
        { id: 'analytics', label: 'گزارش سود و درآمد', icon: <TrendingUp className="w-4 h-4" />, locked: !canSeeAnalytics },
        { id: 'marketing', label: 'پیامک و وفاداری', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'offers', label: 'تخفیف، پکیج و گیفت', icon: <Tag className="w-4 h-4" /> },
      ],
    },
    {
      id: 'setup',
      title: 'چیدمان و خدمات',
      items: [
        {
          id: 'spaces',
          label: spacesTabLabel,
          icon: terms.isGameNet ? <Gamepad2 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />,
        },
        ...(!mergedSpacesAndServices
          ? [{ id: 'services' as ManagerTab, label: servicesTabLabel, icon: <Layers className="w-4 h-4" /> }]
          : []),
        { id: 'hours', label: 'ساعات کاری و تقویم', icon: <Clock className="w-4 h-4" /> },
      ],
    },
    {
      id: 'brand',
      title: 'ویترین و برند',
      items: [
        { id: 'profile', label: 'ظاهر و پروفایل', icon: <Settings className="w-4 h-4" /> },
        { id: 'gallery', label: 'گالری و نمونه‌کار', icon: <ImageIcon className="w-4 h-4" />, locked: !canUseGallery },
        { id: 'contact', label: 'راه‌های ارتباطی', icon: <Phone className="w-4 h-4" /> },
        { id: 'qr', label: 'کد QR و پوستر', icon: <QrCode className="w-4 h-4" />, locked: !canUseQrPoster },
        { id: 'branches', label: 'شعب و استند NFC', icon: <Building2 className="w-4 h-4" /> },
      ],
    },
    ...(onUpdateUserProfile
      ? [
          {
            id: 'account',
            title: 'حساب کاربری',
            items: [
              { id: 'account' as ManagerTab, label: 'پروفایل شخصی من', icon: <UserCheck className="w-4 h-4" /> },
            ],
          },
        ]
      : []),
    {
      id: 'support',
      title: 'پشتیبانی',
      items: [
        {
          id: 'tickets',
          label: 'تیکت و پشتیبانی',
          icon: <LifeBuoy className="w-4 h-4" />,
          badge: openTicketsCount > 0 ? openTicketsCount : undefined,
        },
      ],
    },
  ];

  // Apply Super Admin's custom menu grouping, order, labels, and visibility (with safe fallback)
  const navGroups = (() => {
    const cfg = db.siteConfig?.panelMenus?.manager;
    if (!cfg || !Array.isArray(cfg.groups) || !Array.isArray(cfg.items) || cfg.groups.length === 0) {
      return baseNavGroups;
    }
    const baseItemMap = new Map<
      string,
      { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number; locked?: boolean }
    >();
    const defaultGroupByItem = new Map<string, string>();
    for (const g of baseNavGroups) {
      for (const item of g.items) {
        baseItemMap.set(item.id, item);
        defaultGroupByItem.set(item.id, g.id);
      }
    }
    const baseGroupMap = new Map(baseNavGroups.map((g) => [g.id, g]));
    const orderedGroups = cfg.groups.slice().sort((a, b) => a.order - b.order);
    const groupBuckets = new Map<
      string,
      { title: string; items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number; locked?: boolean; _order: number }[] }
    >();
    for (const g of orderedGroups) {
      groupBuckets.set(g.id, { title: g.title || baseGroupMap.get(g.id)?.title || g.id, items: [] });
    }
    const cfgItemMap = new Map(cfg.items.map((i) => [i.id, i]));
    for (const [itemId, baseItem] of baseItemMap.entries()) {
      const ci = cfgItemMap.get(itemId);
      if (ci && ci.visible === false) continue;
      const targetGroupId =
        ci && groupBuckets.has(ci.groupId)
          ? ci.groupId
          : defaultGroupByItem.get(itemId) && groupBuckets.has(defaultGroupByItem.get(itemId)!)
            ? defaultGroupByItem.get(itemId)!
            : orderedGroups[0]?.id;
      if (!targetGroupId) continue;
      const bucket = groupBuckets.get(targetGroupId);
      if (!bucket) continue;
      bucket.items.push({
        ...baseItem,
        label: ci?.label?.trim() ? ci.label.trim() : baseItem.label,
        _order: ci ? ci.order : 99,
      });
    }
    const result = orderedGroups
      .map((g) => {
        const b = groupBuckets.get(g.id);
        if (!b || b.items.length === 0) return null;
        return {
          id: g.id,
          title: b.title,
          items: b.items.sort((a, b2) => a._order - b2._order).map(({ _order: _o, ...rest }) => rest),
        };
      })
      .filter((x): x is { id: string; title: string; items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number; locked?: boolean }[] } => Boolean(x));
    return result.length > 0 ? result : baseNavGroups;
  })();

  const CORE_MANAGER_TABS = new Set<ManagerTab>([
    'overview',
    'appointments',
    'spaces',
    'services',
    'hours',
    'profile',
    'tickets',
  ]);
  const rbacFilteredGroups = navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => canUserAccessManagerTab(db, currentUser, activeTenant.id, i.id)),
    }))
    .filter((g) => g.items.length > 0);
  const visibleNavGroups = simpleNavMode
    ? rbacFilteredGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => CORE_MANAGER_TABS.has(i.id) || i.id === rawActiveTab),
        }))
        .filter((g) => g.items.length > 0)
    : rbacFilteredGroups;

  orderedTabIdsRef.current = visibleNavGroups.flatMap((g) => g.items.map((i) => i.id));
  const activeTab: ManagerTab = orderedTabIdsRef.current.includes(rawActiveTab)
    ? rawActiveTab
    : (orderedTabIdsRef.current[0] ?? 'overview');

  useEffect(() => {
    if (activeTab !== tab && orderedTabIdsRef.current.includes(activeTab)) setTab(activeTab);
  }, [activeTab, tab]);

  const presetGalleryChoices = [
    { label: 'آرایشگاه', url: GENERATED_IMAGES.barber },
    { label: 'سالن زیبایی', url: GENERATED_IMAGES.beauty },
    { label: 'گیم‌نت', url: GENERATED_IMAGES.gamenet },
    { label: 'تعمیرگاه', url: GENERATED_IMAGES.mechanic },
    { label: 'کافه', url: GENERATED_IMAGES.cafe },
    { label: 'سالن پذیرش', url: GENERATED_IMAGES.heroStudio },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8">
      {/* Sticky mobile/tablet section switcher spanning entire panel scroll height */}
      <MobilePanelNav
        sticky
        stickyLabel={activeTenant.name}
        title="بخش‌های پنل مدیریت"
        subtitle="بخش فعال"
        items={visibleNavGroups.flatMap((g) =>
          g.items.map((item) => ({
            id: item.id,
            label: item.label,
            icon: item.icon,
            badge: item.badge,
            groupTitle: g.title,
            locked: item.locked,
          })),
        )}
        activeId={activeTab}
        onSelect={(id) => {
          setTab(id);
          setMobileNavExpanded(false);
        }}
      />
      <ManagerBranchSwitcher
        db={db}
        currentUser={currentUser}
        tenants={manageableTenants}
        activeTenant={activeTenant}
        variant="mobile"
        onSelectTenant={(val) => {
          setSelectedTenantId(val);
          setProfileDraft(null);
        }}
      />
      {currentUser?.role === 'admin' && (
        <Suspense fallback={null}><AdminSupportBanner db={db} currentUser={currentUser} activeTenant={activeTenant} supportMode={Boolean(requestedTab?.supportMode)} onJumpToTab={setTab} onReturnToAdmin={onReturnToAdmin} /></Suspense>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                مدیریت کسب‌وکار · پلن {usage.plan?.name}
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                {activeTenant.name}
              </h2>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                {activeTenant.slug}.keykhalie.ir
              </div>
            </div>

            <ManagerBranchSwitcher
              db={db}
              currentUser={currentUser}
              tenants={manageableTenants}
              activeTenant={activeTenant}
              variant="sidebar"
              onSelectTenant={(val) => {
                setSelectedTenantId(val);
                setProfileDraft(null);
              }}
            />

            <button
              type="button"
              onClick={() => onOpenTenant(activeTenant.slug)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 py-2 px-3 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/30 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>مشاهده صفحه عمومی</span>
            </button>

            <div
              role="group"
              aria-label="حالت نمایش بخش‌های پنل"
              className="hidden lg:grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-[11px] font-bold"
            >
              <button
                type="button"
                onClick={() => setSimpleNavMode(false)}
                className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                  !simpleNavMode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                همه بخش‌ها
              </button>
              <button
                type="button"
                onClick={() => setSimpleNavMode(true)}
                className={`py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                  simpleNavMode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                نمای ساده
              </button>
            </div>

            <nav
              aria-label="بخش‌های پنل مدیریت"
              className="hidden lg:flex lg:flex-col gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-800"
            >
              {visibleNavGroups.map((group) => (
                <div key={group.title} className="flex flex-col gap-0.5 shrink-0">
                  <div className="px-3 pb-1 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    {group.title}
                  </div>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`min-h-[42px] w-full whitespace-nowrap flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                        activeTab === item.id
                          ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0 text-right">
                        {item.icon}
                        <span className="break-words leading-snug whitespace-normal">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {item.locked && (
                          <Lock
                            className={`w-3.5 h-3.5 ${
                              activeTab === item.id
                                ? 'text-white/85 dark:text-slate-950/80'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-label="نیازمند ارتقای پلن"
                          />
                        )}
                        {item.badge !== undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                              item.id === 'appointments' && managerUnreadAlerts.length > 0
                                ? 'bg-rose-600 text-white kk-badge-pop'
                                : activeTab === item.id
                                  ? 'bg-slate-950/25 text-white'
                                  : TOPIC_STYLES.teal.numberBox
                            }`}
                          >
                            {toPersianDigits(item.badge)}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main workspace content (supports Instagram-style horizontal swipe across tabs) */}
        <div
          className="lg:col-span-9 space-y-6 touch-pan-y overflow-x-clip"
          style={managerSwipeStyle}
          {...managerSwipeHandlers}
        >
          {/* Subtle mobile-only swipe progress bar (zero overlap with heading or desktop layout) */}
          {(() => {
            const totalTabs = Math.max(1, orderedTabIdsRef.current.length);
            const currentIdx = Math.max(0, orderedTabIdsRef.current.indexOf(activeTab));
            const pct = Math.round(((currentIdx + 1) / totalTabs) * 100);
            return (
              <div
                className="block lg:hidden h-1 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mb-1"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-teal-700 dark:bg-teal-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            );
          })()}
          {activeTab === 'overview' && (
            <div className="space-y-6 kk-tab-panel-enter">
              {/* Header row without extra wrapper box */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
                    خلاصه عملکرد «{activeTenant.name}»
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    پلن فعلی: {usage.plan?.name} · {toPersianDigits(tenantResources.filter((r) => r.isActive).length)} {terms.isCafeOrRestaurant ? 'میز فعال' : terms.isGameNet ? 'سیستم/کنسول فعال' : 'متخصص / فضای فعال'} · {toPersianDigits(openTicketsCount)} تیکت باز
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('spaces')}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    مدیریت {spacesTabLabel}
                  </button>
                  <button
                    type="button"
                    onClick={onGoToPlans}
                    className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    ارتقای پلن
                  </button>
                </div>
              </div>

              {managerUnreadAlerts.length > 0 && (
                <div className="rounded-2xl border border-rose-300/80 dark:border-rose-800/70 bg-rose-50/85 dark:bg-rose-950/35 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 kk-heading-enter">
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <span className="mt-0.5 w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 kk-badge-pop">
                      <Bell className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs sm:text-sm font-extrabold text-rose-900 dark:text-rose-100">
                        {toPersianDigits(managerUnreadAlerts.length)} {terms.noun} یا تغییر جدید برای بررسی دارید
                      </div>
                      <p className="text-[11.5px] leading-5 text-rose-800/90 dark:text-rose-200/90 break-words">
                        {managerUnreadAlerts[0]?.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setApptFilter('all');
                        setApptDateFilter('');
                        setApptSearch('');
                        setApptPage(1);
                        if (unreadApptIds.size === 1) {
                          const onlyId = Array.from(unreadApptIds)[0];
                          const target = tenantAppointments.find((a) => a.id === onlyId);
                          setApptTimeframe('all');
                          setTab('appointments');
                          if (target) openApptDetailModal(target);
                        } else {
                          setApptTimeframe('unread');
                          setTab('appointments');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap kk-press"
                    >
                      {unreadApptIds.size === 1 ? 'مشاهده جزئیات و پیام' : 'نمایش موارد جدید'}
                    </button>
                    {onMarkNotificationsRead && (
                      <button
                        type="button"
                        onClick={() =>
                          onMarkNotificationsRead({ role: 'manager', tenantId: activeTenant.id })
                        }
                        className="min-h-[36px] rounded-xl border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer whitespace-nowrap"
                      >
                        خوانده شد
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Today Quick Command Bar — fast daily operations */}
              {(() => {
                const todayOverride = activeTenant.dateOverrides?.[todayIso];
                const todayWeekdayRule = activeTenant.workingDays.find(
                  (d) => d.dayIndex === getIranDayIndex(todayIso),
                );
                const isTodayHoliday = activeTenant.holidayDates?.includes(todayIso);
                const isTodayOpen = todayOverride
                  ? todayOverride.isOpen
                  : !isTodayHoliday && Boolean(todayWeekdayRule?.isOpen);
                const effectiveStart =
                  todayOverride?.startTime ?? todayWeekdayRule?.startTime ?? todayQuickStart;
                const effectiveEnd =
                  todayOverride?.endTime ?? todayWeekdayRule?.endTime ?? todayQuickEnd;

                const applyTodayOverride = (nextOpen: boolean, nextStart: string, nextEnd: string) => {
                  const nextOverrides = {
                    ...(activeTenant.dateOverrides ?? {}),
                    [todayIso]: {
                      isOpen: nextOpen,
                      startTime: nextStart,
                      endTime: nextEnd,
                      note: nextOpen ? 'ساعت کاری تنظیم‌شده برای امروز' : 'تعطیلی ثبت‌شده برای امروز',
                    },
                  };
                  setDateOverridesDraft(nextOverrides);
                  onUpdateWorkingDays(
                    activeTenant.id,
                    activeTenant.workingDays,
                    activeTenant.slotIntervalMinutes,
                    {
                      bufferMinutes: activeTenant.bufferMinutes,
                      holidayDates: activeTenant.holidayDates,
                      dateOverrides: nextOverrides,
                      bookingWindowDays: activeTenant.bookingWindowDays,
                    },
                  );
                };

                return (
                  <section
                    id="kk-manager-quick-today"
                    aria-label="مدیریت سریع امروز"
                    className="kk-surface rounded-2xl p-3.5 sm:p-5 space-y-3 scroll-mt-36 lg:scroll-mt-24"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                          <h2 className="text-[13.5px] sm:text-base font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                            مدیریت سریع امروز ({formatJalaliDate(todayIso)})
                          </h2>
                        </div>
                        <p className="text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-300">
                          <span
                            className={`font-bold ${
                              isTodayOpen
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isTodayOpen
                              ? `باز (${toPersianDigits(effectiveStart)} تا ${toPersianDigits(effectiveEnd)})`
                              : 'امروز تعطیل است'}
                          </span>
                          <span className="mx-1.5 text-slate-500 dark:text-slate-400">·</span>
                          <span className="tabular-nums font-semibold">
                            {toPersianDigits(todayBookingsCount)} {terms.noun} امروز
                          </span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                        {canEditCatalog && (
                          <button
                            type="button"
                            onClick={() => applyTodayOverride(!isTodayOpen, todayQuickStart, todayQuickEnd)}
                            className={`kk-press min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap text-center ${
                              isTodayOpen
                                ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                                : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {isTodayOpen ? 'تعطیل کردن امروز' : 'باز کردن امروز'}
                          </button>
                        )}
                        {canUserAccessManagerTab(db, currentUser, activeTenant.id, 'hours') && (
                          <button
                            type="button"
                            onClick={() => setTab('hours')}
                            className="kk-press min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 cursor-pointer whitespace-nowrap text-center"
                          >
                            تنظیم کل هفته
                          </button>
                        )}
                        {canManageAppointments && onCreateManualAppointment && (
                          <button
                            type="button"
                            onClick={() => {
                              setManualBookingOpen(true);
                            }}
                            className="kk-press col-span-2 sm:col-span-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5 shrink-0" />
                            <span>ثبت نوبت دستی برای مشتری</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isTodayOpen && canEditCatalog && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3 text-xs">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            ساعت شروع امروز
                          </label>
                          <Time24Select
                            ariaLabel="ساعت شروع امروز"
                            value={todayQuickStart}
                            onChange={setTodayQuickStart}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            ساعت پایان امروز
                          </label>
                          <Time24Select
                            ariaLabel="ساعت پایان امروز"
                            value={todayQuickEnd}
                            onChange={setTodayQuickEnd}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => applyTodayOverride(true, todayQuickStart, todayQuickEnd)}
                          className="min-h-[36px] rounded-lg border border-teal-700/40 dark:border-blue-400/40 bg-teal-50 dark:bg-blue-950/35 px-3.5 py-1.5 text-xs font-bold text-teal-800 dark:text-blue-200 hover:bg-teal-100 dark:hover:bg-blue-950/55 cursor-pointer whitespace-nowrap"
                        >
                          ذخیره ساعت امروز
                        </button>
                      </div>
                    )}
                  </section>
                );
              })()}

              {/* Single Unified KPI Strip — zero nested cards */}
              <section className="kk-surface rounded-2xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    setTab('appointments');
                  }}
                  className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 border-l lg:border-l-0 border-slate-200 dark:border-slate-800"
                >
                  <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                    {terms.nounPlural} امروز
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    <RollingNumberTicker value={todayBookingsCount} playAudio soundPan={0.3} />
                  </div>
                  <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                    مشاهده تقویم ←
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    setTab('appointments');
                  }}
                  className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1"
                >
                  <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                    تایید و تکمیل‌شده
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    <RollingNumberTicker value={confirmedCount} soundPan={0.1} />
                  </div>
                  <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                    مدیریت {terms.nounPlural} ←
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    setTab('spaces');
                  }}
                  className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 border-l lg:border-l-0 border-slate-200 dark:border-slate-800"
                >
                  <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                    {spacesTabLabel}
                  </div>
                  <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    <RollingNumberTicker
                      value={tenantResources.filter((r) => r.isActive).length}
                      soundPan={-0.1}
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                    تنظیم ظرفیت و قیمت ←
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    if (canSeeAnalytics) setTab('appointments');
                    else onGoToPlans();
                  }}
                  className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 min-w-0"
                >
                  <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                    درآمد ثبت‌شده
                  </div>
                  {canSeeAnalytics ? (
                    <>
                      <div className="pt-0.5 flex flex-wrap items-baseline gap-x-1 text-teal-700 dark:text-emerald-400 leading-tight">
                        <RollingNumberTicker
                          value={demoRevenue}
                          formatter={(n) => toPersianDigits(Math.round(n).toLocaleString('en-US'))}
                          soundPan={-0.3}
                          className="text-base sm:text-xl font-black"
                        />
                        <span className="text-[10.5px] sm:text-xs font-bold opacity-90">
                          تومان
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                        جزئیات {terms.nounPlural} ←
                      </div>
                    </>
                  ) : (
                    <div className="pt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Lock className="w-3.5 h-3.5" />
                      <span>نیازمند ارتقای پلن</span>
                    </div>
                  )}
                </button>
              </section>

              {/* Today's Schedule Snapshot (anchored for floating bottom menu "برنامه امروز") */}
              <section
                id="kk-manager-today"
                className="kk-surface rounded-2xl overflow-hidden scroll-mt-36 lg:scroll-mt-24"
              >
                <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      برنامه امروز ({formatJalaliDate(todayIso)})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {todayAppointments.length > 0
                        ? `${toPersianDigits(todayAppointments.length)} ${terms.noun} فعال برای امروز ثبت شده است.`
                        : `امروز هنوز ${terms.noun} فعالی ثبت نشده است.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('appointments')}
                    className="self-start sm:self-center shrink-0 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    مشاهده لیست کامل {terms.nounPlural} ←
                  </button>
                </div>

                {todayAppointments.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {todayAppointments.slice(0, 6).map((appt) => {
                      const sMeta = getAppointmentStatusMeta(appt.status);
                      return (
                        <div
                          key={`today-${appt.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => openApptDetailModal(appt)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openApptDetailModal(appt);
                            }
                          }}
                          aria-label={`مشاهده جزئیات ${terms.noun} ${appt.customerName} ساعت ${appt.startTime}`}
                          className="px-4 sm:px-6 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs hover:bg-slate-50/90 dark:hover:bg-slate-800/55 active:bg-slate-100 dark:active:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="font-mono-num font-bold text-teal-800 dark:text-blue-300 bg-teal-50 dark:bg-blue-950/50 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
                              {appt.startTime} – {appt.endTime}
                            </span>
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                                {appt.customerName} · {appt.serviceName}
                              </div>
                              {(appt.resourceName || appt.staffName) && (
                                <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                                  {terms.isCafeOrRestaurant ? 'میز' : terms.isGameNet ? 'سیستم' : 'متخصص / فضا'}: {appt.resourceName || appt.staffName}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {appt.customerPhone && (
                              <a
                                href={`tel:${appt.customerPhone}`}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`تماس با ${appt.customerName}`}
                                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-blue-300 flex items-center justify-center hover:border-teal-600 transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <span className={`font-bold whitespace-nowrap ${sMeta.className}`}>
                              {sMeta.label}
                            </span>
                            <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-5 sm:px-6 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    با ثبت دستی یا رزرو آنلاین جدید، برنامه امروز بلافاصله اینجا نمایش داده می‌شود.
                  </div>
                )}
              </section>

              {/* Unified Plan Quota + Quick Actions Surface */}
              <section className="kk-surface rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                          مصرف سهمیه پلن «{usage.plan?.name}»
                        </h2>
                        <FieldInfoPopover
                          title="مصرف سهمیه پلن"
                          description="سقف‌ها مستقیماً از تنظیمات پلن در پنل مدیریت خوانده می‌شوند."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                      {
                        label: servicesTabLabel,
                        used: usage.servicesUsed,
                        max: usage.limits.maxServices,
                      },
                      {
                        label: 'تصاویر گالری',
                        used: usage.galleryUsed,
                        max: usage.limits.maxGalleryItems,
                      },
                      {
                        label: `${terms.nounPlural} ماه جاری`,
                        used: usage.monthlyBookingsUsed,
                        max: usage.limits.maxMonthlyBookings,
                      },
                    ].map((q, idx) => {
                      const pct =
                        q.max === -1
                          ? 18
                          : Math.min(100, Math.round((q.used / Math.max(1, q.max)) * 100));
                      const isFull = q.max !== -1 && q.used >= q.max;
                      return (
                        <div key={q.label} className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {q.label}
                            </span>
                            <span
                              className={`font-bold tabular-nums ${
                                isFull
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {toPersianDigits(q.used)} از {formatLimitValue(q.max)}
                            </span>
                          </div>
                          <AnimatedProgressBar
                            percent={pct}
                            delay={idx * 0.06}
                            pan={idx === 0 ? 0.25 : idx === 2 ? -0.25 : 0}
                            playSoundOnUpdate
                            trackClassName="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                            barClassName={`rounded-full ${
                              isFull ? 'bg-rose-500' : 'bg-teal-700 dark:bg-blue-500'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Hairline Quick Navigation Rows */}
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800">
                  <button
                    type="button"
                    onClick={() => setTab('qr')}
                    className="p-4 sm:px-6 text-right flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <QrCode className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                          کد QR و پوستر میز پذیرش
                        </div>
                        <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                          {canUseQrPoster
                            ? 'آماده دانلود PNG/SVG و چاپ'
                            : 'نیازمند ارتقا به پلن حرفه‌ای'}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-teal-700 dark:text-blue-400 shrink-0">
                      {canUseQrPoster ? 'باز کردن ←' : 'ارتقا ←'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => (canUseOfflineCalendar ? setTab('appointments') : onGoToPlans())}
                    className="p-4 sm:px-6 text-right flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CalendarPlus className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                          خروجی آفلاین تقویم (.ics)
                        </div>
                        <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                          {canUseOfflineCalendar
                            ? 'فعال برای مشتریان و پنل مدیر'
                            : 'نیازمند ارتقا به پلن حرفه‌ای'}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-teal-700 dark:text-blue-400 shrink-0">
                      {canUseOfflineCalendar ? 'مشاهده ←' : 'ارتقا ←'}
                    </span>
                  </button>
                </div>

                <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/40">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0 text-xs text-slate-600 dark:text-slate-300">
                    <LifeBuoy className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                    <span className="min-w-0">
                      سوالی درباره چیدمان، پلن یا امکانات پلتفرم دارید؟ مستقیم تیکت پشتیبانی ثبت کنید.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('tickets')}
                    className="self-start sm:self-center shrink-0 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    ارسال تیکت پشتیبانی ({toPersianDigits(tenantTickets.length)}) ←
                  </button>
                </div>
              </section>

              {/* Feature Checklist in one calm surface */}
              <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  امکانات فعال روی این کسب‌وکار
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-800">
                  {db.featureCatalog.map((feat) => {
                    const enabled = hasFeature(db, activeTenant, feat.key);
                    return (
                      <div
                        key={feat.key}
                        className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 text-xs"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {feat.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                            enabled
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {enabled ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          {enabled ? 'فعال' : 'غیرفعال'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'spaces' && (
            <div className="space-y-6">
              {onSaveResource && (
                <Suspense fallback={<div className="kk-surface rounded-2xl h-44 animate-pulse" />}>
                  <SpaceAndStationManager
                    tenant={activeTenant}
                    resources={tenantResources}
                    services={tenantServices}
                    terms={terms}
                    canUseCafePlanner={canUseCafePlanner}
                    canUseGameNetPlanner={canUseGameNetPlanner}
                    onGoToPlans={onGoToPlans}
                    onUpdateTenantProfile={onUpdateTenantProfile}
                    onSaveResource={onSaveResource}
                    onQuickAddService={(svcTitle) =>
                      onAddService(activeTenant.id, {
                        name: svcTitle,
                        description: '',
                        durationMinutes: 30,
                        price: 0,
                        isActive: true,
                      })
                    }
                    onDeleteResource={onDeleteResource}
                    onReplaceZoneTables={onReplaceZoneTables}
                    onRequestConfirm={(state) => setConfirmDialog(state)}
                  />
                </Suspense>
              )}

              {mergedSpacesAndServices && (
                <Suspense fallback={<div className="kk-surface rounded-2xl h-32 animate-pulse" />}>
                  <ManagerServicesTab
                    mode="spaces-extra"
                    tenantId={activeTenant.id}
                    tenantServices={tenantServices}
                    usage={usage}
                    terms={terms}
                    servicesTabLabel={servicesTabLabel}
                    spacesTabLabel={spacesTabLabel}
                    onGoToPlans={onGoToPlans}
                    onAddService={onAddService}
                    onUpdateService={onUpdateService}
                    onDeleteService={onDeleteService}
                    setConfirmDialog={setConfirmDialog}
                  />
                </Suspense>
              )}
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="space-y-3.5 kk-tab-panel-enter">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                      مدیریت {terms.nounPlural} دریافتی
                    </h1>
                    {managerUnreadAlerts.length > 0 && (
                      <span className="inline-flex items-center rounded-full bg-rose-600 text-white px-2 py-0.5 text-[11px] font-bold tabular-nums kk-badge-pop">
                        {toPersianDigits(managerUnreadAlerts.length)} جدید
                      </span>
                    )}
                  </div>
                  <span className="md:hidden text-xs font-bold text-teal-700 dark:text-blue-400 tabular-nums whitespace-nowrap">
                    {toPersianDigits(filteredAppts.length)} مورد
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-56">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={apptSearch}
                        onChange={(e) => {
                          setApptSearch(e.target.value);
                          setApptPage(1);
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    {canManageAppointments && onCreateManualAppointment && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualBookingOpen(true);
                        }}
                        className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1 rounded-xl sm:rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 kk-press"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{terms.isCafeOrRestaurant ? 'رزرو دستی' : 'نوبت دستی'}</span>
                      </button>
                    )}
                  </div>

                  {/* Desktop status select */}
                  <div className="hidden md:block min-w-[145px]">
                    <SmartSelect
                      compact
                      value={apptFilter}
                      title="فیلتر وضعیت نوبت‌ها"
                      onChange={(val) => {
                        setApptFilter(val as 'all' | AppointmentStatus);
                        setApptPage(1);
                      }}
                      options={[
                        { value: 'all', label: 'همه وضعیت‌ها' },
                        { value: 'pending', label: 'در انتظار تایید' },
                        { value: 'confirmed', label: 'تایید شده' },
                        { value: 'completed', label: 'تکمیل شده' },
                        { value: 'no_show', label: 'عدم حضور (No-Show)' },
                        { value: 'cancelled', label: 'لغو شده' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Timeframe + date picker + sort bar (keeps long lists effortless to navigate) */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label={`بازه زمانی ${terms.nounPlural}`}
                  className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5"
                >
                  {(
                    [
                      { key: 'all', label: 'همه زمان‌ها' },
                      { key: 'unread', label: 'جدید / پیام‌دار' },
                      { key: 'today', label: 'امروز' },
                      { key: 'tomorrow', label: 'فردا' },
                      { key: 'week', label: 'این هفته' },
                      { key: 'upcoming', label: 'پیش‌رو' },
                      { key: 'past', label: 'گذشته' },
                    ] as const
                  ).map((tf) => {
                    const active = !apptDateFilter && apptTimeframe === tf.key;
                    const isUnreadChip = tf.key === 'unread';
                    return (
                      <button
                        key={tf.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setApptDateFilter('');
                          setApptTimeframe(tf.key);
                          setApptPage(1);
                        }}
                        className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? isUnreadChip
                              ? 'bg-rose-600 text-white border-transparent'
                              : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-teal-600'
                        }`}
                      >
                        <span>{tf.label}</span>
                        {isUnreadChip && unreadApptIds.size > 0 && (
                          <span
                            className={`min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-black font-mono-num inline-flex items-center justify-center ${
                              active ? 'bg-white/25 text-white' : 'bg-rose-600 text-white kk-badge-pop'
                            }`}
                          >
                            {toPersianDigits(unreadApptIds.size)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <input
                      type="date"
                      aria-label="فیلتر بر اساس تاریخ دقیق"
                      value={apptDateFilter}
                      onChange={(e) => {
                        setApptDateFilter(e.target.value);
                        setApptPage(1);
                      }}
                      className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11.5px] text-slate-800 dark:text-slate-100 font-mono-num"
                    />
                    {apptDateFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setApptDateFilter('');
                          setApptPage(1);
                        }}
                        aria-label="پاک کردن فیلتر تاریخ"
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="min-w-[132px]">
                    <SmartSelect
                      compact
                      ariaLabel="مرتب‌سازی نوبت‌ها"
                      title="مرتب‌سازی نوبت‌ها"
                      value={apptSort}
                      onChange={(val) => {
                        setApptSort(val as 'newest' | 'soonest');
                        setApptPage(1);
                      }}
                      options={[
                        { value: 'newest', label: 'جدیدترین ثبت' },
                        { value: 'soonest', label: 'نزدیک‌ترین زمان' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Mobile 1-tap status filter bar with live counts */}
              <div
                role="tablist"
                aria-label={`فیلتر وضعیت ${terms.nounPlural}`}
                className="md:hidden flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5"
              >
                {(
                  [
                    { key: 'all', label: 'همه' },
                    { key: 'pending', label: 'در انتظار' },
                    { key: 'confirmed', label: 'تاییدشده' },
                    { key: 'completed', label: 'تکمیل‌شده' },
                    { key: 'no_show', label: 'عدم حضور' },
                    { key: 'cancelled', label: 'لغو‌شده' },
                  ] as Array<{ key: 'all' | AppointmentStatus; label: string }>
                ).map((chip) => {
                  const count =
                    chip.key === 'all'
                      ? tenantAppointments.length
                      : tenantAppointments.filter((a) => a.status === chip.key).length;
                  const active = apptFilter === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setApptFilter(chip.key);
                        setApptPage(1);
                      }}
                      className={`min-h-[34px] shrink-0 rounded-xl border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-transparent'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span
                        className={`text-[10.5px] font-mono-num ${
                          active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {toPersianDigits(count)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="kk-surface rounded-2xl overflow-hidden">
                {filteredAppts.length === 0 ? (
                  <div className="py-12 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    {terms.noun}ی با این فیلتر وجود ندارد.
                  </div>
                ) : (
                  <>
                    {/* Compact 2-line mobile rows — tap any row for details, status change & customer messaging */}
                    <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 kk-stagger">
                      {pagedAppts.map((appt) => {
                        const sMeta = getAppointmentStatusMeta(appt.status);
                        const isUnread = unreadApptIds.has(appt.id);
                        const swipeActions: SwipeActionItem[] = [];
                        if (canManageAppointments && (appt.status === 'pending' || appt.status === 'pending_payment')) {
                          swipeActions.push({
                            id: 'confirm',
                            label: 'تایید',
                            tone: 'emerald',
                            onAction: () => onUpdateAppointmentStatus(appt.id, 'confirmed'),
                          });
                        }
                        if (canManageAppointments && (appt.status === 'confirmed' || appt.status === 'pending')) {
                          swipeActions.push({
                            id: 'complete',
                            label: 'تکمیل',
                            tone: 'teal',
                            onAction: () => onUpdateAppointmentStatus(appt.id, 'completed'),
                          });
                        }
                        if (canManageAppointments && appt.status !== 'cancelled' && appt.status !== 'completed') {
                          swipeActions.push({
                            id: 'cancel',
                            label: 'لغو',
                            tone: 'rose',
                            onAction: () =>
                              setConfirmDialog({
                                title: 'تایید لغو نوبت',
                                message: `نوبت «${appt.trackingCode}» لغو شود؟`,
                                confirmLabel: 'لغو نوبت',
                                tone: 'danger',
                                onConfirm: () => onUpdateAppointmentStatus(appt.id, 'cancelled'),
                              }),
                          });
                        }
                        return (
                          <SwipeActionRow key={`mob-${appt.id}`} actions={swipeActions}>
                            <button
                              type="button"
                              onClick={() => openApptDetailModal(appt)}
                              className={`w-full text-right px-3.5 py-2.5 min-h-[62px] flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                isUnread
                                  ? 'bg-rose-50/70 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {isUnread && (
                                      <span
                                        aria-label="جدید"
                                        className="inline-flex items-center rounded-md bg-rose-600 text-white px-1.5 py-0.5 text-[9.5px] font-extrabold shrink-0 kk-badge-pop"
                                      >
                                        جدید
                                      </span>
                                    )}
                                    <span className="text-[13px] font-extrabold leading-snug text-slate-950 dark:text-slate-50 break-words">
                                      {appt.customerName}
                                    </span>
                                  </div>
                                  <InkStampBadge status={appt.status} label={sMeta.label} compact />
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                                  <span className="break-words">{appt.serviceName}</span>
                                  <span className="font-mono-num whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-300 font-semibold">
                                    {toPersianDigits(appt.startTime)} · {formatJalaliDate(appt.date)}
                                  </span>
                                </div>
                              </div>
                              <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                            </button>
                          </SwipeActionRow>
                        );
                      })}
                    </div>

                    {/* Desktop table view */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full min-w-[880px] text-sm text-right">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <th className="py-3 px-4 whitespace-nowrap">کد</th>
                            <th className="py-3 px-4 min-w-[160px]">مشتری</th>
                            <th className="py-3 px-4 min-w-[220px]">خدمت</th>
                            <th className="py-3 px-4 whitespace-nowrap min-w-[125px]">زمان</th>
                            <th className="py-3 px-4 whitespace-nowrap">پرداخت</th>
                            <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                            <th className="py-3 px-4 min-w-[200px]">عملیات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {pagedAppts.map((appt) => {
                            const sMeta = getAppointmentStatusMeta(appt.status);
                            const pMeta = getPaymentStatusMeta(appt.paymentStatus);
                            const isUnread = unreadApptIds.has(appt.id);
                            const unitLabel = terms.isCafeOrRestaurant
                              ? 'میز'
                              : terms.isGameNet
                                ? 'سیستم'
                                : 'متخصص / فضا';
                            return (
                              <tr
                                key={appt.id}
                                className={
                                  isUnread
                                    ? 'bg-rose-50/50 dark:bg-rose-950/15 hover:bg-rose-50/80 dark:hover:bg-rose-950/25'
                                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                                }
                              >
                                <td className="py-3 px-4 font-mono-num text-xs whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    {isUnread && (
                                      <span
                                        className="w-2 h-2 rounded-full bg-rose-600 shrink-0 kk-badge-pop"
                                        title="رزرو یا پیام جدید"
                                      />
                                    )}
                                    <span>{appt.trackingCode}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 min-w-[160px]">
                                  <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                    {appt.customerName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num whitespace-nowrap">
                                    {appt.customerPhone}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCrmJumpPhone({ phone: appt.customerPhone, nonce: Date.now() });
                                      setTab('customers');
                                    }}
                                    className="mt-1 inline-block whitespace-nowrap text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                                  >
                                    پرونده مشتری ←
                                  </button>
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 min-w-[220px] leading-5">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">{appt.serviceName}</div>
                                  {(appt.resourceName || appt.staffName) && (
                                    <div className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                                      {unitLabel}: {appt.resourceName || appt.staffName}
                                    </div>
                                  )}
                                  {appt.note && (
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{appt.note}</div>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-xs whitespace-nowrap min-w-[125px]">
                                  <div>{formatJalaliDate(appt.date)}</div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                                    {appt.startTime} – {appt.endTime}
                                  </div>
                                </td>
                                <td className={`py-3 px-4 text-xs whitespace-nowrap ${pMeta.className}`}>
                                  <div>{pMeta.label}</div>
                                  {appt.depositAmount !== undefined && appt.depositAmount > 0 && (appt.remainingAmount ?? 0) > 0 && (
                                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                      بیعانه: {formatPersianPrice(appt.depositAmount)} · باقی‌مانده: {formatPersianPrice(appt.remainingAmount ?? 0)}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <InkStampBadge status={appt.status} label={sMeta.label} />
                                </td>
                                <td className="py-3 px-4 min-w-[200px]">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openApptDetailModal(appt)}
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap kk-press ${
                                        isUnread
                                          ? 'border-rose-400 dark:border-rose-700 bg-rose-600 text-white'
                                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-teal-600'
                                      }`}
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>جزئیات و پیام</span>
                                    </button>
                                    {canManageAppointments && (
                                      <div className="min-w-[136px]">
                                        <SmartSelect
                                          compact
                                          value={appt.status}
                                          title={`تغییر وضعیت ${terms.noun} ${appt.trackingCode}`}
                                          onChange={(val) => {
                                            const nextStatus = val as AppointmentStatus;
                                            const nextMeta = getAppointmentStatusMeta(nextStatus);
                                            setConfirmDialog({
                                              title: 'تایید تغییر وضعیت نوبت',
                                              message: `وضعیت نوبت «${appt.trackingCode}» به «${nextMeta.label}» تغییر کند؟`,
                                              confirmLabel: 'ثبت وضعیت جدید',
                                              tone: nextStatus === 'cancelled' ? 'danger' : 'default',
                                              onConfirm: () =>
                                                onUpdateAppointmentStatus(appt.id, nextStatus),
                                            });
                                          }}
                                          options={[
                                            { value: 'pending', label: 'در انتظار تایید' },
                                            { value: 'confirmed', label: 'تایید شده' },
                                            { value: 'completed', label: 'تکمیل شده' },
                                            { value: 'no_show', label: 'عدم حضور (No-Show)' },
                                            { value: 'cancelled', label: 'لغو شده' },
                                          ]}
                                        />
                                      </div>
                                    )}
                                    {canManageAppointments && onRescheduleAppointment && appt.status !== 'cancelled' && appt.status !== 'completed' && (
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
                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                                      >
                                        جابجایی ساعت
                                      </button>
                                    )}
                                    {canUseOfflineCalendar && appt.status !== 'cancelled' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadAppointmentIcs({
                                            appointment: appt,
                                            tenant: activeTenant,
                                          })
                                        }
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                                      >
                                        <CalendarPlus className="w-3.5 h-3.5" />
                                        <span>تقویم (.ics)</span>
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

                    {/* Pagination bar */}
                    <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-slate-300">
                      <span className="tabular-nums">
                        نمایش {toPersianDigits(pageStartIndex + 1)} تا{' '}
                        {toPersianDigits(Math.min(pageStartIndex + APPT_PAGE_SIZE, filteredAppts.length))}{' '}
                        از {toPersianDigits(filteredAppts.length)} مورد
                      </span>
                      {totalApptPages > 1 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safeApptPage <= 1}
                            onClick={() => setApptPage((p) => Math.max(1, p - 1))}
                            className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                            <span>قبلی</span>
                          </button>
                          <span className="px-2 font-bold tabular-nums">
                            صفحه {toPersianDigits(safeApptPage)} از {toPersianDigits(totalApptPages)}
                          </span>
                          <button
                            type="button"
                            disabled={safeApptPage >= totalApptPages}
                            onClick={() => setApptPage((p) => Math.min(totalApptPages, p + 1))}
                            className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <span>بعدی</span>
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {rescheduleTarget && onRescheduleAppointment && (
                <div className="kk-surface rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        جابجایی زمان نوبت {rescheduleTarget.trackingCode} · {rescheduleTarget.customerName}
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
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      بستن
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

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {rescheduleSlots
                      .filter((s) => s.available)
                      .map((slot) => (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() =>
                            setRescheduleSlot({ startTime: slot.startTime, endTime: slot.endTime })
                          }
                          className={`rounded-lg border py-2 text-xs font-mono-num font-semibold cursor-pointer ${
                            rescheduleSlot?.startTime === slot.startTime
                              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                              : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {slot.startTime}
                        </button>
                      ))}
                  </div>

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
                    ذخیره زمان جدید
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'customers' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <CustomerCrmTab
                tenant={activeTenant}
                vertical={terms.vertical}
                appointments={db.appointments}
                reviews={db.reviews}
                crmRecords={db.customerCrm}
                initialSelectedPhone={crmJumpPhone}
                onSaveCustomerCrm={onSaveCustomerCrm}
                servicePassports={db.servicePassports}
                onSaveServicePassport={onSaveServicePassport ? (payload) => onSaveServicePassport(activeTenant.id, payload) : undefined}
              />
            </Suspense>
          )}

          {activeTab === 'analytics' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <AnalyticsReportTab
                key={activeTenant.id}
                tenant={activeTenant}
                appointments={db.appointments}
                resources={tenantResources}
                financeConfig={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.finance}
                onSaveFinanceConfig={
                  onSaveFinanceConfig
                    ? (cfg) => onSaveFinanceConfig(activeTenant.id, cfg)
                    : undefined
                }
              />
            </Suspense>
          )}

          {activeTab === 'marketing' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <SmsMarketingTab
                key={activeTenant.id}
                tenant={activeTenant}
                appointments={db.appointments}
                crmRecords={db.customerCrm}
                notifications={db.notifications}
                smsRules={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.smsRules}
                loyalty={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.loyalty}
                smsCredits={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.smsCredits}
                smsCreditsTotalPurchased={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.smsCreditsTotalPurchased}
                onPurchaseSmsCredits={onPurchaseSmsCredits ? (packId) => onPurchaseSmsCredits(activeTenant.id, packId) : undefined}
                onSaveSmsAndLoyalty={onSaveSmsAndLoyalty ? (payload) => onSaveSmsAndLoyalty(activeTenant.id, payload) : undefined}
              />
            </Suspense>
          )}

          {activeTab === 'offers' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <OffersAndGiftCardsTab
                key={activeTenant.id}
                tenant={activeTenant}
                services={tenantServices}
                discountCodes={db.discountCodes}
                servicePackages={db.servicePackages}
                giftCards={db.giftCards}
                onSaveDiscountCode={onSaveDiscountCode}
                onDeleteDiscountCode={onDeleteDiscountCode}
                onSaveServicePackage={onSaveServicePackage}
                onDeleteServicePackage={onDeleteServicePackage}
                onSaveGiftCard={onSaveGiftCard}
                onDeleteGiftCard={onDeleteGiftCard}
                activeSubTab={offersSubTab}
                onSubTabChange={setOffersSubTab}
              />
            </Suspense>
          )}

          {activeTab === 'branches' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <BranchesAndNfcTab
                key={activeTenant.id}
                tenant={activeTenant}
                allTenants={db.tenants}
                appointments={db.appointments}
                users={db.users}
                memberships={db.memberships}
                fallbackPreset={activeCategoryObj?.themePreset}
                nfcStand={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.nfcStand}
                branchLabel={activeTenant.branchLabel ?? db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.branchLabel}
                userBranchRole={getUserBranchRole(db, currentUser, activeTenant.id)}
                canManageBranches={canUserManageTenant(db, currentUser, activeTenant.id, 'action:manage_branches')}
                mergedRoles={getMergedRoleCatalog(db, activeTenant.id)}
                branchActions={branchActions} walkInQueue={db.walkInQueue} phase6Actions={phase6Actions}
                onSaveNfcAndBranch={onSaveNfcAndBranch ? (payload) => onSaveNfcAndBranch(activeTenant.id, payload) : undefined}
                onOpenTenant={onOpenTenant}
                onSwitchBranch={(nextId) => {
                  setSelectedTenantId(nextId);
                  setProfileDraft(null);
                }}
                onCreateBranch={onGoToRegisterBranch}
              />
            </Suspense>
          )}

          {!mergedSpacesAndServices && activeTab === 'services' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerServicesTab
                mode="full"
                tenantId={activeTenant.id}
                tenantServices={tenantServices}
                usage={usage}
                terms={terms}
                servicesTabLabel={servicesTabLabel}
                spacesTabLabel={spacesTabLabel}
                onGoToPlans={onGoToPlans}
                onAddService={onAddService}
                onUpdateService={onUpdateService}
                onDeleteService={onDeleteService}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {activeTab === 'hours' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerHoursTab
                activeTenant={activeTenant}
                hoursDraft={hoursDraft}
                setHoursDraft={setHoursDraft}
                intervalDraft={intervalDraft}
                setIntervalDraft={setIntervalDraft}
                bufferDraft={bufferDraft}
                setBufferDraft={setBufferDraft}
                holidaysDraft={holidaysDraft}
                setHolidaysDraft={setHolidaysDraft}
                dateOverridesDraft={dateOverridesDraft}
                setDateOverridesDraft={setDateOverridesDraft}
                bookingWindowDraft={bookingWindowDraft}
                setBookingWindowDraft={setBookingWindowDraft}
                hoursDirty={hoursDirty}
                setHoursDirty={setHoursDirty}
                defaultOverrideDate={upcomingDates[0]?.iso ?? ''}
                slotIntervalLabel={terms.slotIntervalLabel}
                bufferLabel={terms.bufferLabel}
                spacesTabLabel={spacesTabLabel}
                onGoToSpaces={() => setTab('spaces')}
                onUpdateWorkingDays={onUpdateWorkingDays}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {activeTab === 'gallery' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerGalleryTab
                db={db}
                activeTenant={activeTenant}
                usage={usage}
                tenantGallery={tenantGallery}
                tenantServices={tenantServices}
                canUseGallery={canUseGallery}
                galleryReason={galleryReason}
                presetGalleryChoices={presetGalleryChoices}
                onGoToPlans={onGoToPlans}
                onAddGalleryItem={onAddGalleryItem}
                onSaveGalleryAlbum={onSaveGalleryAlbum}
                onDeleteGalleryAlbum={onDeleteGalleryAlbum}
                onUpdateGalleryItemAlbum={onUpdateGalleryItemAlbum}
                onToggleGalleryVisibility={onToggleGalleryVisibility}
                onDeleteGalleryItem={onDeleteGalleryItem}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {activeTab === 'profile' && currentDraft && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerProfileTab
                currentDraft={currentDraft}
                setProfileDraft={setProfileDraft}
                categories={db.categories}
                canCustomBrand={canCustomBrand}
                presetGalleryChoices={presetGalleryChoices}
                onGoToContact={() => setTab('contact')}
                onUpdateTenantProfile={onUpdateTenantProfile}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {activeTab === 'account' && tab === 'account' && onUpdateUserProfile && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerAccountTab
                currentUser={currentUser}
                onUpdateUserProfile={onUpdateUserProfile}
              />
            </Suspense>
          )}

          {activeTab === 'tickets' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerTicketsTab
                tenantId={activeTenant.id}
                tenantTickets={tenantTickets}
                onCreateTicket={onCreateTicket}
                onReplyTicket={onReplyTicket}
                onUpdateTicketStatus={onUpdateTicketStatus}
              />
            </Suspense>
          )}
          {activeTab === 'contact' && tab === 'contact' && currentDraft && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerContactTab
                currentDraft={currentDraft}
                setProfileDraft={setProfileDraft}
                onUpdateTenantProfile={onUpdateTenantProfile}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}
          {activeTab === 'qr' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-44 animate-pulse" />}>
              <TenantQrPosterCard
                tenant={activeTenant}
                categoryName={activeCategoryName}
                fallbackPreset={activeCategoryObj?.themePreset}
                isFeatureEnabled={canUseQrPoster}
                onUpgradePlan={onGoToPlans}
              />
            </Suspense>
          )}
        </div>
      </div>
      {/* Manual Customer Booking Modal Portal */}
      {manualBookingOpen && onCreateManualAppointment && (
        <Suspense fallback={null}>
          <ManagerManualBookingModal
            open={manualBookingOpen}
            onClose={() => setManualBookingOpen(false)}
            activeTenant={activeTenant}
            db={db}
            tenantServices={tenantServices}
            tenantResources={tenantResources}
            tenantAppointments={tenantAppointments}
            upcomingDates={upcomingDates}
            todayIso={todayIso}
            itemSingularLabel={terms.itemSingular}
            onCreateManualAppointment={onCreateManualAppointment}
          />
        </Suspense>
      )}

      {/* Booking Detail & Direct Messaging Popup Modal */}
      {selectedApptModal && (
        <Suspense fallback={null}>
          <ManagerApptDetailModal
            appt={selectedApptModal}
            activeTenant={activeTenant}
            notifications={db.notifications}
            terms={terms}
            canUseOfflineCalendar={canUseOfflineCalendar}
            canManageAppointments={canManageAppointments}
            hasReschedule={canManageAppointments && Boolean(onRescheduleAppointment)}
            onClose={() => setSelectedApptModalId(null)}
            onUpdateAppointmentStatus={onUpdateAppointmentStatus}
            onStartReschedule={(appt) => {
              setSelectedApptModalId(null);
              setRescheduleTarget(appt);
              setRescheduleDate(
                upcomingDates.some((d) => d.iso === appt.date)
                  ? appt.date
                  : upcomingDates[0]?.iso ?? appt.date,
              );
              setRescheduleSlot(null);
            }}
            onOpenCustomerProfile={(phone) => {
              setSelectedApptModalId(null);
              setCrmJumpPhone({ phone, nonce: Date.now() });
              setTab('customers');
            }}
            onSendAppointmentMessage={onSendAppointmentMessage}
            onShiftDaySchedule={onShiftDaySchedule} phase6Actions={phase6Actions}
            setConfirmDialog={setConfirmDialog}
          />
        </Suspense>
      )}

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
});
