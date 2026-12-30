import { lazy, memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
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
  QrCode,
  Settings,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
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
import { ManagerBranchSwitcher } from '@/src/components/branch/ManagerBranchSwitcher';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import type { OffersSubTab } from '@/src/components/manager/OffersAndGiftCardsTab';

const SpaceAndStationManager = lazy(() =>
  import('@/src/components/manager/SpaceAndStationManager').then((m) => ({
    default: m.SpaceAndStationManager,
  })),
);
const CustomerCrmTab = lazy(() =>
  import('@/src/components/manager/CustomerCrmTab').then((m) => ({
    default: m.CustomerCrmTab,
  })),
);
const AnalyticsReportTab = lazy(() =>
  import('@/src/components/manager/AnalyticsReportTab').then((m) => ({
    default: m.AnalyticsReportTab,
  })),
);
const SmsMarketingTab = lazy(() =>
  import('@/src/components/manager/SmsMarketingTab').then((m) => ({
    default: m.SmsMarketingTab,
  })),
);
const OffersAndGiftCardsTab = lazy(() =>
  import('@/src/components/manager/OffersAndGiftCardsTab').then((m) => ({
    default: m.OffersAndGiftCardsTab,
  })),
);
const BranchesAndNfcTab = lazy(() => import('@/src/components/branch/BranchesAndNfcTab').then((m) => ({ default: m.BranchesAndNfcTab })));
const AdminSupportBanner = lazy(() => import('@/src/components/admin/AdminSupportBanner').then((m) => ({ default: m.AdminSupportBanner })));
import { MobilePanelNav } from '@/src/components/layout/MobilePanelNav';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { usePanelSwipe } from '@/src/hooks/usePanelSwipe';
const ManagerAccountTab = lazy(() =>
  import('@/src/components/manager/ManagerAccountTab').then((m) => ({
    default: m.ManagerAccountTab,
  })),
);
const ManagerTicketsTab = lazy(() =>
  import('@/src/components/manager/ManagerTicketsTab').then((m) => ({
    default: m.ManagerTicketsTab,
  })),
);
const ManagerContactTab = lazy(() =>
  import('@/src/components/manager/ManagerContactTab').then((m) => ({
    default: m.ManagerContactTab,
  })),
);
const ManagerManualBookingModal = lazy(() =>
  import('@/src/components/manager/ManagerManualBookingModal').then((m) => ({
    default: m.ManagerManualBookingModal,
  })),
);
const ManagerGalleryTab = lazy(() =>
  import('@/src/components/manager/ManagerGalleryTab').then((m) => ({
    default: m.ManagerGalleryTab,
  })),
);
const ManagerServicesTab = lazy(() =>
  import('@/src/components/manager/ManagerServicesTab').then((m) => ({
    default: m.ManagerServicesTab,
  })),
);
const ManagerHoursTab = lazy(() =>
  import('@/src/components/manager/ManagerHoursTab').then((m) => ({
    default: m.ManagerHoursTab,
  })),
);
const ManagerProfileTab = lazy(() =>
  import('@/src/components/manager/ManagerProfileTab').then((m) => ({
    default: m.ManagerProfileTab,
  })),
);
const ManagerOverviewTab = lazy(() =>
  import('@/src/components/manager/ManagerOverviewTab').then((m) => ({
    default: m.ManagerOverviewTab,
  })),
);
const ManagerAppointmentsTab = lazy(() =>
  import('@/src/components/manager/ManagerAppointmentsTab').then((m) => ({
    default: m.ManagerAppointmentsTab,
  })),
);
const ManagerApptDetailModal = lazy(() =>
  import('@/src/components/manager/ManagerApptDetailModal').then((m) => ({
    default: m.ManagerApptDetailModal,
  })),
);
import {
  canUserAccessManagerTab,
  canUserManageTenant,
  getFeatureGateReason,
  getManageableTenants,
  getMergedRoleCatalog,
  getPlanUsage,
  getUserBranchRole,
  hasFeature,
} from '@/src/lib/access';
import {
  generateAvailableSlots,
  getIranDayIndex,
  getTodayIso,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { GENERATED_IMAGES } from '@/src/data/defaults';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

const TenantQrPosterCard = lazy(() =>
  import('@/src/components/tenant/TenantQrPosterCard').then((m) => ({
    default: m.TenantQrPosterCard,
  })),
);
const NfcStandDesignerCard = lazy(() =>
  import('@/src/components/manager/NfcStandDesignerCard').then((m) => ({
    default: m.NfcStandDesignerCard,
  })),
);
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';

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
  onOpenCustomerPanel?: () => void;
  onLeaveWaitlist?: (waitlistId: string) => void;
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
  onSendAppointmentMessage, onMarkNotificationsRead, onActiveTabChange, onActiveTenantChange, onReturnToAdmin, onOpenCustomerPanel, onLeaveWaitlist,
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
  const canUseNfcStand = hasFeature(db, activeTenant, 'nfc_stand_card');
  const canUseWalkInQueue = hasFeature(db, activeTenant, 'walk_in_live_queue');
  const canUseDelayCascade = hasFeature(db, activeTenant, 'delay_cascade_alert');
  const canUseZeroWait = hasFeature(db, activeTenant, 'zero_wait_guarantee');
  const canUseServicePassport = hasFeature(db, activeTenant, 'service_passport');
  const canUseSmsCreditPacks = hasFeature(db, activeTenant, 'sms_credit_packs');
  const canUseOfflineCalendar = hasFeature(db, activeTenant, 'offline_calendar');
  const canUseCafePlanner = hasFeature(db, activeTenant, 'cafe_seating_planner');
  const canUseGameNetPlanner = hasFeature(db, activeTenant, 'gamenet_station_planner');
  const isMultiBranchTenant =
    activeTenant.businessStructure === 'multi_branch' || Boolean(activeTenant.parentTenantId);
  const branchesNavLabel = isMultiBranchTenant ? 'شعب و تیم' : 'ساختار و تیم';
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
        { id: 'qr', label: 'QR، استند NFC و لینک‌ها', icon: <QrCode className="w-4 h-4" />, locked: !canUseQrPoster && !canUseNfcStand },
        { id: 'branches', label: branchesNavLabel, icon: <Building2 className="w-4 h-4" /> },
      ],
    },
    {
      id: 'account',
      title: 'حساب کاربری',
      items: [
        {
          id: 'account' as ManagerTab,
          label: 'حساب و نوبت‌های من',
          icon: <UserCheck className="w-4 h-4" />,
          badge: (() => {
            const count = db.appointments.filter((a) => a.customerId === currentUser.id && (a.status === 'pending' || a.status === 'confirmed')).length;
            return count > 0 ? count : undefined;
          })(),
        },
      ],
    },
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
      const rawLabel = ci?.label?.trim() ? ci.label.trim() : baseItem.label;
      const resolvedLabel =
        itemId === 'branches' && (rawLabel === 'شعب و استند NFC' || rawLabel === 'ساختار، شعب و تیم')
          ? branchesNavLabel
          : itemId === 'qr' && rawLabel === 'کد QR و پوستر'
            ? 'QR، استند NFC و لینک‌ها'
            : rawLabel;
      bucket.items.push({
        ...baseItem,
        label: resolvedLabel,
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
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerOverviewTab
                db={db}
                currentUser={currentUser}
                activeTenant={activeTenant}
                usage={usage}
                terms={terms}
                tenantResources={tenantResources}
                tenantAppointments={tenantAppointments}
                todayAppointments={todayAppointments}
                todayIso={todayIso}
                todayBookingsCount={todayBookingsCount}
                confirmedCount={confirmedCount}
                demoRevenue={demoRevenue}
                openTicketsCount={openTicketsCount}
                tenantTicketsCount={tenantTickets.length}
                spacesTabLabel={spacesTabLabel}
                servicesTabLabel={servicesTabLabel}
                managerUnreadAlerts={managerUnreadAlerts}
                unreadApptIds={unreadApptIds}
                canEditCatalog={canEditCatalog}
                canManageAppointments={canManageAppointments}
                canSeeAnalytics={canSeeAnalytics}
                canUseQrPoster={canUseQrPoster}
                canUseOfflineCalendar={canUseOfflineCalendar}
                hasManualBookingHandler={Boolean(onCreateManualAppointment)}
                todayQuickStart={todayQuickStart}
                todayQuickEnd={todayQuickEnd}
                setTodayQuickStart={setTodayQuickStart}
                setTodayQuickEnd={setTodayQuickEnd}
                setDateOverridesDraft={setDateOverridesDraft}
                setTab={setTab}
                setApptFilter={setApptFilter}
                setApptDateFilter={setApptDateFilter}
                setApptSearch={setApptSearch}
                setApptPage={setApptPage}
                setApptTimeframe={setApptTimeframe}
                setManualBookingOpen={setManualBookingOpen}
                openApptDetailModal={openApptDetailModal}
                onGoToPlans={onGoToPlans}
                onUpdateWorkingDays={onUpdateWorkingDays}
                onMarkNotificationsRead={onMarkNotificationsRead}
              />
            </Suspense>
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
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerAppointmentsTab
                activeTenant={activeTenant}
                terms={terms}
                managerUnreadAlerts={managerUnreadAlerts}
                unreadApptIds={unreadApptIds}
                tenantAppointments={tenantAppointments}
                filteredAppts={filteredAppts}
                pagedAppts={pagedAppts}
                apptSearch={apptSearch}
                setApptSearch={setApptSearch}
                apptFilter={apptFilter}
                setApptFilter={setApptFilter}
                apptDateFilter={apptDateFilter}
                setApptDateFilter={setApptDateFilter}
                apptTimeframe={apptTimeframe}
                setApptTimeframe={setApptTimeframe}
                apptSort={apptSort}
                setApptSort={setApptSort}
                apptPage={apptPage}
                setApptPage={setApptPage}
                apptPageSize={APPT_PAGE_SIZE}
                pageStartIndex={pageStartIndex}
                safeApptPage={safeApptPage}
                totalApptPages={totalApptPages}
                canManageAppointments={canManageAppointments}
                canUseOfflineCalendar={canUseOfflineCalendar}
                canUseWalkInQueue={canUseWalkInQueue}
                hasManualBookingHandler={Boolean(onCreateManualAppointment)}
                walkInQueue={db.walkInQueue}
                phase6Actions={phase6Actions}
                onGoToPlans={onGoToPlans}
                upcomingDates={upcomingDates}
                rescheduleTarget={rescheduleTarget}
                setRescheduleTarget={setRescheduleTarget}
                rescheduleDate={rescheduleDate}
                setRescheduleDate={setRescheduleDate}
                rescheduleSlot={rescheduleSlot}
                setRescheduleSlot={setRescheduleSlot}
                rescheduleSlots={rescheduleSlots}
                setManualBookingOpen={setManualBookingOpen}
                openApptDetailModal={openApptDetailModal}
                setConfirmDialog={setConfirmDialog}
                setCrmJumpPhone={setCrmJumpPhone}
                setTab={setTab}
                onUpdateAppointmentStatus={onUpdateAppointmentStatus}
                onRescheduleAppointment={onRescheduleAppointment}
              />
            </Suspense>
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
                onSaveServicePassport={
                  canUseServicePassport && onSaveServicePassport
                    ? (payload) => onSaveServicePassport(activeTenant.id, payload)
                    : undefined
                }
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
                onPurchaseSmsCredits={
                  canUseSmsCreditPacks && onPurchaseSmsCredits
                    ? (packId) => onPurchaseSmsCredits(activeTenant.id, packId)
                    : undefined
                }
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
                branchLabel={activeTenant.branchLabel ?? db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.branchLabel}
                userBranchRole={getUserBranchRole(db, currentUser, activeTenant.id)}
                canManageBranches={canUserManageTenant(db, currentUser, activeTenant.id, 'action:manage_branches')}
                mergedRoles={getMergedRoleCatalog(db, activeTenant.id)}
                branchActions={branchActions}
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

          {activeTab === 'account' && tab === 'account' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-64 animate-pulse" />}>
              <ManagerAccountTab
                db={db}
                currentUser={currentUser}
                onUpdateUserProfile={onUpdateUserProfile}
                onOpenTenant={onOpenTenant}
                onCancelPersonalAppointment={(id) => onUpdateAppointmentStatus(id, 'cancelled')}
                onLeaveWaitlist={onLeaveWaitlist}
                onOpenCustomerPanel={onOpenCustomerPanel}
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
            <div className="space-y-6">
              <Suspense fallback={<div className="kk-surface rounded-2xl h-44 animate-pulse" />}>
                <TenantQrPosterCard
                  tenant={activeTenant}
                  categoryName={activeCategoryName}
                  fallbackPreset={activeCategoryObj?.themePreset}
                  isFeatureEnabled={canUseQrPoster}
                  onUpgradePlan={onGoToPlans}
                />
              </Suspense>
              <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
                <NfcStandDesignerCard
                  key={activeTenant.id}
                  tenant={activeTenant}
                  fallbackPreset={activeCategoryObj?.themePreset}
                  nfcStand={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.nfcStand}
                  branchLabel={activeTenant.branchLabel ?? db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.branchLabel}
                  isFeatureEnabled={canUseNfcStand}
                  onUpgradePlan={onGoToPlans}
                  onSaveNfcAndBranch={onSaveNfcAndBranch ? (payload) => onSaveNfcAndBranch(activeTenant.id, payload) : undefined}
                />
              </Suspense>
            </div>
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
            onShiftDaySchedule={canUseDelayCascade ? onShiftDaySchedule : undefined}
            phase6Actions={canUseZeroWait ? phase6Actions : undefined}
            setConfirmDialog={setConfirmDialog}
          />
        </Suspense>
      )}

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
});
