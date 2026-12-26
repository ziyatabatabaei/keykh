import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarPlus,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lock,
  MessageSquare,
  Palette,
  Phone,
  Plus,
  QrCode,
  Search,
  Send,
  Settings,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  Users,
  Check,
  X,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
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
  ThemePresetId,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  User,
  WorkingDay,
} from '@/src/types/contracts';
import { getCategoryTerms, getVerticalResourceConfig } from '@/src/lib/terminology';
import { SpaceAndStationManager } from '@/src/components/SpaceAndStationManager';
import { CustomerCrmTab } from '@/src/components/CustomerCrmTab';
import { AnalyticsReportTab } from '@/src/components/AnalyticsReportTab';
import { SmsMarketingTab } from '@/src/components/SmsMarketingTab';
import { OffersAndGiftCardsTab, type OffersSubTab } from '@/src/components/OffersAndGiftCardsTab';
import { BranchesAndNfcTab } from '@/src/components/BranchesAndNfcTab';
import { PersianCalendarPicker } from '@/src/components/PersianCalendarPicker';
import { Time24Select } from '@/src/components/Time24Select';
import { MobilePanelNav } from '@/src/components/MobilePanelNav';
import { InkStampBadge } from '@/src/components/InkStampBadge';
import { SwipeActionRow, type SwipeActionItem } from '@/src/components/SwipeActionRow';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { usePanelSwipe } from '@/src/hooks/usePanelSwipe';
import { CATEGORY_THEMES } from '@/src/lib/themes';
import {
  getSafeHeroPalette,
  HERO_BG_SWATCHES,
  isValidHexColor,
  resolveTenantAccentHex,
  SUGGESTED_HEX_SWATCHES,
} from '@/src/lib/categoryDecor';
import { uploadMediaFile } from '@/src/lib/mediaStorage';
import {
  getTicketCategoryLabel,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  validateTicketInput,
  validateTicketReply,
} from '@/src/lib/tickets';
import {
  formatLimitValue,
  getFeatureGateReason,
  getPlanUsage,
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
import { computeDepositBreakdown, formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import { GENERATED_IMAGES } from '@/src/data/seed';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { TenantQrPosterCard } from '@/src/components/TenantQrPosterCard';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { ProfileLayoutBuilder } from '@/src/components/ProfileLayoutBuilder';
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
  requestedTab?: {
    tab: ManagerTab;
    sectionId?: string;
    appointmentId?: string;
    nonce: number;
  } | null;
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
  onSaveSmsAndLoyalty?: (
    tenantId: string,
    payload: { smsRules: SmsAutomationRule[]; loyalty: LoyaltyConfig },
  ) => void;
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
}

export function ManagerPanelView({
  db,
  currentUser,
  requestedTab,
  onOpenAuth,
  onOpenTenant,
  onGoToPlans,
  onUpdateAppointmentStatus,
  onRescheduleAppointment,
  onCreateManualAppointment,
  onAddService,
  onUpdateService,
  onDeleteService,
  onUpdateWorkingDays,
  onSaveResource,
  onDeleteResource,
  onReplaceZoneTables,
  onAddGalleryItem,
  onSaveGalleryAlbum,
  onDeleteGalleryAlbum,
  onUpdateGalleryItemAlbum,
  onToggleGalleryVisibility,
  onDeleteGalleryItem,
  onUpdateTenantProfile,
  onUpdateUserProfile,
  onSaveCustomerCrm,
  onHydrateTenantCrm,
  onHydrateTenantGrowth,
  onSaveFinanceConfig,
  onSaveSmsAndLoyalty,
  onSaveNfcAndBranch,
  onSaveDiscountCode,
  onDeleteDiscountCode,
  onSaveServicePackage,
  onDeleteServicePackage,
  onSaveGiftCard,
  onDeleteGiftCard,
  onGoToRegisterBranch,
  onCreateTicket,
  onReplyTicket,
  onUpdateTicketStatus,
  onSendAppointmentMessage,
  onMarkNotificationsRead,
  onActiveTabChange,
  onActiveTenantChange,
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
  const serviceFormRef = useRef<HTMLFormElement | null>(null);
  const [serviceFormHighlight, setServiceFormHighlight] = useState(false);
  const [crmJumpPhone, setCrmJumpPhone] = useState<{ phone: string; nonce: number } | null>(null);
  const [adminPreviewTenantId, setAdminPreviewTenantId] = useState<string>(
    db.tenants[0]?.id ?? '',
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
  const [mgrMessageDraft, setMgrMessageDraft] = useState('');
  const [copiedApptCodeId, setCopiedApptCodeId] = useState<string | null>(null);
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [rescheduleSlot, setRescheduleSlot] = useState<{ startTime: string; endTime: string } | null>(null);

  // Service form state
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcDuration, setSvcDuration] = useState('45');
  const [svcDurationNote, setSvcDurationNote] = useState('');
  const [svcPrice, setSvcPrice] = useState('350000');
  const [svcDepositPercent, setSvcDepositPercent] = useState('0');
  const [svcFreeCancelHours, setSvcFreeCancelHours] = useState('0');
  const [svcNoShowPenaltyPercent, setSvcNoShowPenaltyPercent] = useState('0');
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [showExtraPackages, setShowExtraPackages] = useState(false);

  // Schedule controls state
  const [holidayInput, setHolidayInput] = useState('');
  const [selectedOverrideDate, setSelectedOverrideDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [overrideOpen, setOverrideOpen] = useState(true);
  const [overrideStart, setOverrideStart] = useState('10:00');
  const [overrideEnd, setOverrideEnd] = useState('21:00');
  const [overrideBreakStart, setOverrideBreakStart] = useState('');
  const [overrideBreakEnd, setOverrideBreakEnd] = useState('');
  const [overrideNote, setOverrideNote] = useState('');

  // Gallery form state
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galType, setGalType] = useState<'gallery' | 'portfolio'>('gallery');
  const [galServiceName, setGalServiceName] = useState('');
  const [galAlbumId, setGalAlbumId] = useState('');
  const [galImage, setGalImage] = useState<string>(GENERATED_IMAGES.barber);
  const [galleryImageError, setGalleryImageError] = useState<string | null>(null);
  const [albumTitleDraft, setAlbumTitleDraft] = useState('');
  const [albumDescDraft, setAlbumDescDraft] = useState('');
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [albumFormHighlight, setAlbumFormHighlight] = useState(false);
  const albumFormRef = useRef<HTMLDivElement | null>(null);

  // Today Quick Command Bar & Manual Customer Booking Wizard state
  const [todayQuickStart, setTodayQuickStart] = useState('09:00');
  const [todayQuickEnd, setTodayQuickEnd] = useState('21:00');
  const [manualBookingOpen, setManualBookingOpen] = useState(false);
  const [manualStep, setManualStep] = useState<1 | 2 | 3 | 4>(1);
  const [manualCustName, setManualCustName] = useState('');
  const [manualCustPhone, setManualCustPhone] = useState('');
  const [manualServiceId, setManualServiceId] = useState('');
  const [manualResourceId, setManualResourceId] = useState('');
  const [manualDate, setManualDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [manualSlot, setManualSlot] = useState<{ startTime: string; endTime: string } | null>(null);
  const [manualNote, setManualNote] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [showManualCalendar, setShowManualCalendar] = useState(false);
  const [manualCustSearch, setManualCustSearch] = useState('');
  const [mobileNavExpanded, setMobileNavExpanded] = useState(false);

  // Manager personal profile state
  const [mgrNameDraft, setMgrNameDraft] = useState(currentUser?.name ?? '');
  const [mgrPhoneDraft, setMgrPhoneDraft] = useState(currentUser?.phone ?? '');
  const [mgrEmailDraft, setMgrEmailDraft] = useState(currentUser?.email ?? '');
  const [mgrCityDraft, setMgrCityDraft] = useState(currentUser?.city ?? '');
  const [mgrBirthDateDraft, setMgrBirthDateDraft] = useState(currentUser?.birthDate ?? '');
  const [mgrSpecialtyDraft, setMgrSpecialtyDraft] = useState(currentUser?.specialtyTitle ?? '');
  const [mgrBioDraft, setMgrBioDraft] = useState(currentUser?.bio ?? '');
  const [mgrAvatarDraft, setMgrAvatarDraft] = useState(currentUser?.avatarImage ?? '');
  const [mgrProfileError, setMgrProfileError] = useState<string | null>(null);
  const [mgrProfileSavedFlash, setMgrProfileSavedFlash] = useState(false);

  // Ticket form state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<TicketCategory>('technical');
  const [ticketPriority, setTicketPriority] = useState<TicketPriority>('normal');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [replyByTicket, setReplyByTicket] = useState<Record<string, string>>({});

  // Custom communication channels state
  const [newChannelPlatform, setNewChannelPlatform] = useState<
    'eitaa' | 'rubika' | 'whatsapp' | 'telegram' | 'instagram' | 'custom'
  >('eitaa');
  const [newChannelLabel, setNewChannelLabel] = useState('');
  const [newChannelUrl, setNewChannelUrl] = useState('');

  useEffect(() => {
    if (requestedTab?.tab) {
      setTab(requestedTab.tab);
      if (requestedTab.appointmentId) {
        const apptId = requestedTab.appointmentId;
        setApptFilter('all');
        setApptTimeframe('all');
        setApptDateFilter('');
        setSelectedApptModalId(apptId);
        setMgrMessageDraft('');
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

  const startEditService = (svc: ServiceItem) => {
    setEditingSvcId(svc.id);
    setSvcName(svc.name);
    setSvcDesc(svc.description);
    setSvcDuration(String(svc.durationMinutes));
    setSvcDurationNote(svc.durationNote ?? '');
    setSvcPrice(String(svc.price));
    setSvcDepositPercent(String(svc.depositPercent ?? 0));
    setSvcFreeCancelHours(String(svc.freeCancelHours ?? 0));
    setSvcNoShowPenaltyPercent(String(svc.noShowPenaltyPercent ?? 0));
    setServiceFormHighlight(true);
    window.setTimeout(() => {
      scrollElementBelowStickyChrome(serviceFormRef.current, { focusInput: true, extraPadding: 18 });
    }, 60);
    window.setTimeout(() => setServiceFormHighlight(false), 1400);
  };

  useEffect(() => {
    if (!currentUser) return;
    setMgrNameDraft(currentUser.name);
    setMgrPhoneDraft(currentUser.phone);
    setMgrEmailDraft(currentUser.email ?? '');
    setMgrCityDraft(currentUser.city ?? '');
    setMgrBirthDateDraft(currentUser.birthDate ?? '');
    setMgrSpecialtyDraft(currentUser.specialtyTitle ?? '');
    setMgrBioDraft(currentUser.bio ?? '');
    setMgrAvatarDraft(currentUser.avatarImage ?? '');
  }, [currentUser?.id]);

  // Determine which tenant is being managed
  const activeTenant: Tenant | undefined = useMemo(() => {
    if (!currentUser) return undefined;
    if (currentUser.role === 'manager' && currentUser.tenantId) {
      return db.tenants.find((t) => t.id === currentUser.tenantId);
    }
    if (currentUser.role === 'admin') {
      return db.tenants.find((t) => t.id === adminPreviewTenantId) ?? db.tenants[0];
    }
    return undefined;
  }, [currentUser, db.tenants, adminPreviewTenantId]);

  useEffect(() => {
    onActiveTenantChange?.(activeTenant?.id ?? null);
    return () => {
      onActiveTenantChange?.(null);
    };
  }, [activeTenant?.id, onActiveTenantChange]);

  const [profileDraft, setProfileDraft] = useState<Tenant | null>(null);
  const [profileImageError, setProfileImageError] = useState<string | null>(null);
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

  if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin')) {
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
    setMgrMessageDraft('');
    if (unreadApptIds.has(appt.id)) {
      onMarkNotificationsRead?.({
        role: 'manager',
        tenantId: activeTenant.id,
        appointmentId: appt.id,
      });
    }
  };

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

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    const duration = Math.max(15, Math.min(720, parseInt(svcDuration, 10) || 45));
    const price = Math.max(0, parseInt(svcPrice, 10) || 0);
    const durationNoteClean = svcDurationNote.trim() || undefined;
    const depNum = Math.max(0, Math.min(100, Math.round(parseFloat(svcDepositPercent) || 0)));
    const freeHrsNum = Math.max(0, Math.min(168, Math.round(parseFloat(svcFreeCancelHours) || 0)));
    const penNum = Math.max(0, Math.min(100, Math.round(parseFloat(svcNoShowPenaltyPercent) || 0)));
    const policyFields = {
      depositPercent: depNum > 0 ? depNum : undefined,
      freeCancelHours: freeHrsNum > 0 ? freeHrsNum : undefined,
      noShowPenaltyPercent: penNum > 0 ? penNum : undefined,
    };

    if (editingSvcId) {
      const existing = tenantServices.find((s) => s.id === editingSvcId);
      if (existing) {
        onUpdateService({
          ...existing,
          name: svcName.trim(),
          description: svcDesc.trim(),
          durationMinutes: duration,
          durationNote: durationNoteClean,
          price,
          ...policyFields,
        });
      }
      setEditingSvcId(null);
    } else {
      if (!usage.canAddService) return;
      onAddService(activeTenant.id, {
        name: svcName.trim(),
        description: svcDesc.trim() || 'خدمت تخصصی با رزرو آنلاین',
        durationMinutes: duration,
        durationNote: durationNoteClean,
        price,
        ...policyFields,
        isActive: true,
      });
    }
    setSvcName('');
    setSvcDesc('');
    setSvcDuration('45');
    setSvcDurationNote('');
    setSvcPrice('350000');
    setSvcDepositPercent('0');
    setSvcFreeCancelHours('0');
    setSvcNoShowPenaltyPercent('0');
  };

  const renderServicePolicyFields = () => {
    const previewPrice = Math.max(0, parseInt(svcPrice, 10) || 0);
    const previewDep = Math.max(0, Math.min(100, Math.round(parseFloat(svcDepositPercent) || 0)));
    const breakdown = computeDepositBreakdown(previewPrice, previewDep);
    return (
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
          قوانین بیعانه، لغو و عدم حضور (No-Show)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              درصد بیعانه (٪)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={svcDepositPercent}
              onChange={(e) => setSvcDepositPercent(e.target.value)}
              placeholder="مثلاً ۳۰"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ۰ یعنی بدون بیعانه؛ ۳۰ یعنی ۳۰٪ آنلاین هنگام رزرو.
            </p>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              مهلت لغو رایگان (ساعت قبل)
            </label>
            <input
              type="number"
              min={0}
              max={168}
              step={1}
              value={svcFreeCancelHours}
              onChange={(e) => setSvcFreeCancelHours(e.target.value)}
              placeholder="مثلاً ۱۲"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              تا چند ساعت قبل از نوبت، لغو بدون جریمه است.
            </p>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              جریمه لغو دیرهنگام / عدم حضور (٪)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={svcNoShowPenaltyPercent}
              onChange={(e) => setSvcNoShowPenaltyPercent(e.target.value)}
              placeholder="مثلاً ۵۰"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              درصد کسرشده از بیعانه در صورت لغو دیرهنگام یا عدم حضور.
            </p>
          </div>
        </div>
        {breakdown.hasDeposit && previewPrice > 0 && (
          <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 tabular-nums">
            پیش‌نمایش پرداخت: بیعانه آنلاین {formatPersianPrice(breakdown.depositAmount)} · باقی‌مانده در محل{' '}
            {formatPersianPrice(breakdown.remainingAmount)}
          </p>
        )}
      </div>
    );
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGalleryImageError(null);
    try {
      const files = Array.from(e.target.files ?? []);
      if (files.length === 0) return;
      if (files.length === 1) {
        const uploaded = await uploadMediaFile(files[0], {
          tenantId: activeTenant.id,
          kind: 'gallery',
          altText: galTitle.trim() || activeTenant.name,
        });
        setGalImage(uploaded.url);
      } else {
        for (let i = 0; i < files.length; i += 1) {
          const uploaded = await uploadMediaFile(files[i], {
            tenantId: activeTenant.id,
            kind: 'gallery',
            altText: galTitle.trim() || activeTenant.name,
          });
          onAddGalleryItem(activeTenant.id, {
            title: galTitle.trim()
              ? `${galTitle.trim()} (${toPersianDigits(i + 1)})`
              : files[i].name.replace(/\.[^/.]+$/, '') || `تصویر ${toPersianDigits(i + 1)}`,
            caption: galCaption.trim() || (galType === 'portfolio' ? 'نمونه‌کار ثبت‌شده در پروفایل' : 'تصویر محیط مجموعه'),
            imageUrl: uploaded.url,
            galleryType: galType,
            serviceName: galType === 'portfolio' && galServiceName.trim() ? galServiceName.trim() : undefined,
            albumId: galType === 'gallery' && galAlbumId ? galAlbumId : undefined,
          });
        }
      }
    } catch (err) {
      setGalleryImageError(err instanceof Error ? err.message : 'آپلود تصویر گالری انجام نشد.');
    }
  };

  const handleAddGallery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usage.canAddGallery || !galTitle.trim() || !galImage) return;
    onAddGalleryItem(activeTenant.id, {
      title: galTitle.trim(),
      caption: galCaption.trim() || (galType === 'portfolio' ? 'نمونه‌کار ثبت‌شده در پروفایل' : 'تصویر محیط مجموعه'),
      imageUrl: galImage,
      galleryType: galType,
      serviceName: galType === 'portfolio' && galServiceName.trim() ? galServiceName.trim() : undefined,
      albumId: galType === 'gallery' && galAlbumId ? galAlbumId : undefined,
    });
    setGalTitle('');
    setGalCaption('');
    setGalServiceName('');
  };

  const handleProfileLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentDraft) return;
    setProfileImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: currentDraft.id,
        kind: 'logo',
        altText: `لوگو ${currentDraft.name}`,
      });
      setProfileDraft({ ...currentDraft, logoImage: uploaded.url });
    } catch (err) {
      setProfileImageError(err instanceof Error ? err.message : 'آپلود لوگو انجام نشد.');
    }
  };

  const handleProfileCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentDraft) return;
    setProfileImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: currentDraft.id,
        kind: 'cover',
        altText: `تصویر شاخص ${currentDraft.name}`,
      });
      setProfileDraft({ ...currentDraft, coverImage: uploaded.url });
    } catch (err) {
      setProfileImageError(err instanceof Error ? err.message : 'آپلود تصویر شاخص انجام نشد.');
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
  const activeTab: ManagerTab = mergedSpacesAndServices && tab === 'services' ? 'spaces' : tab;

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
    items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number }[];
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
        { id: 'analytics', label: 'گزارش سود و درآمد', icon: <TrendingUp className="w-4 h-4" /> },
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
        { id: 'gallery', label: 'گالری و نمونه‌کار', icon: <ImageIcon className="w-4 h-4" /> },
        { id: 'contact', label: 'راه‌های ارتباطی', icon: <Phone className="w-4 h-4" /> },
        { id: 'qr', label: 'کد QR و پوستر', icon: <QrCode className="w-4 h-4" /> },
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
      { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number }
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
      { title: string; items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number; _order: number }[] }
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
      .filter((x): x is { id: string; title: string; items: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number }[] } => Boolean(x));
    return result.length > 0 ? result : baseNavGroups;
  })();

  orderedTabIdsRef.current = navGroups.flatMap((g) => g.items.map((i) => i.id));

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
        items={navGroups.flatMap((g) =>
          g.items.map((item) => ({
            id: item.id,
            label: item.label,
            icon: item.icon,
            badge: item.badge,
            groupTitle: g.title,
          })),
        )}
        activeId={activeTab}
        onSelect={(id) => {
          setTab(id);
          setMobileNavExpanded(false);
        }}
      />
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

            {/* Admin quick business switcher */}
            {currentUser.role === 'admin' && (
              <div className="space-y-1 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  مشاهده پنل کسب‌وکار (حالت ادمین کل):
                </label>
                <select
                  value={activeTenant.id}
                  onChange={(e) => {
                    setAdminPreviewTenantId(e.target.value);
                    setProfileDraft(null);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  {db.tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.slug})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenTenant(activeTenant.slug)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 py-2 px-3 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/30 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>مشاهده صفحه عمومی</span>
            </button>

            <nav
              aria-label="بخش‌های پنل مدیریت"
              className="hidden lg:flex lg:flex-col gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-800"
            >
              {navGroups.map((group) => (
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
                      <span className="flex items-center gap-2.5">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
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
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main workspace content (supports Instagram-style horizontal swipe across tabs) */}
        <div
          className="lg:col-span-9 space-y-6 touch-pan-y"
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
          {tab === 'overview' && (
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
                      <p className="text-[11.5px] text-rose-800/90 dark:text-rose-200/90 truncate">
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
                          <h2 className="text-[13.5px] sm:text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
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
                        <button
                          type="button"
                          onClick={() => setTab('hours')}
                          className="kk-press min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 cursor-pointer whitespace-nowrap text-center"
                        >
                          تنظیم کل هفته
                        </button>
                        {onCreateManualAppointment && (
                          <button
                            type="button"
                            onClick={() => {
                              setManualServiceId(tenantServices[0]?.id ?? '');
                              setManualResourceId(tenantResources[0]?.id ?? '');
                              setManualDate(upcomingDates[0]?.iso ?? todayIso);
                              setManualSlot(null);
                              setManualCustName('');
                              setManualCustPhone('');
                              setManualNote('');
                              setManualError(null);
                              setShowManualCalendar(false);
                              setManualStep(1);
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

                    {isTodayOpen && (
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
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                                {appt.customerName} · {appt.serviceName}
                              </div>
                              {(appt.resourceName || appt.staffName) && (
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                          کد QR و پوستر میز پذیرش
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                          خروجی آفلاین تقویم (.ics)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
              )}

              {mergedSpacesAndServices && (
                <section className="kk-surface rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowExtraPackages((v) => !v)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-50 flex flex-wrap items-center gap-2">
                        <Layers className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                        <span>{servicesTabLabel} (اختیاری)</span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          {toPersianDigits(tenantServices.length)} مورد
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {terms.isCafeOrRestaurant
                          ? 'میزهای تعریف‌شده بالا به‌صورت مستقیم و با نقشه دوبعدی قابل رزرو هستند. اگر پکیج ویژه (مثل تولد یا جلسه گروهی) دارید اینجا ثبت کنید.'
                          : 'ایستگاه‌ها و کنسول‌های بالا مستقیم قابل رزرو هستند. پکیج‌های ویژه یا تورنمنت را می‌توانید اینجا تعریف کنید.'}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform ${
                        showExtraPackages ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showExtraPackages && (
                    <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>سهمیه ثبت {terms.itemSingular}: {toPersianDigits(usage.servicesUsed)} از {formatLimitValue(usage.limits.maxServices)}</span>
                      </div>

                      {!usage.canAddService && !editingSvcId && (
                        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                          <span className="flex-1 min-w-0 leading-6">سقف تعداد {terms.itemSingular} در پلن «{usage.plan?.name}» پر شده است.</span>
                          <button
                            type="button"
                            onClick={onGoToPlans}
                            className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-lg bg-amber-700 text-white px-3 py-1.5 font-semibold cursor-pointer"
                          >
                            ارتقای پلن
                          </button>
                        </div>
                      )}

                      <form
                        ref={serviceFormRef}
                        onSubmit={handleSaveService}
                        className={`space-y-3.5 scroll-mt-36 lg:scroll-mt-24 rounded-xl transition-all duration-300 ${
                          serviceFormHighlight
                            ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70 bg-teal-50/40 dark:bg-blue-950/20 p-3 -mx-3'
                            : ''
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {editingSvcId ? terms.editItemLabel : terms.addItemLabel}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              نام {terms.itemSingular}
                            </label>
                            <input
                              type="text"
                              value={svcName}
                              onChange={(e) => setSvcName(e.target.value)}
                              placeholder={`مثلاً پکیج ${terms.itemSingular}`}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              عنوان نمایش‌داده‌شده به مشتری هنگام انتخاب.
                            </p>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              مدت زمان (دقیقه)
                            </label>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={15}
                              max={720}
                              step={15}
                              value={svcDuration}
                              onChange={(e) => setSvcDuration(e.target.value)}
                              placeholder="۴۵"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              بازه زمانی اشغال‌شده در تقویم نوبت‌دهی.
                            </p>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              قیمت (تومان)
                            </label>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              step={10000}
                              value={svcPrice}
                              onChange={(e) => setSvcPrice(e.target.value)}
                              placeholder="۳۵۰۰۰۰"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              عدد ۰ یعنی بدون پرداخت یا توافقی در محل.
                            </p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            توضیح کوتاه {terms.itemSingular}
                          </label>
                          <input
                            type="text"
                            value={svcDesc}
                            onChange={(e) => setSvcDesc(e.target.value)}
                            placeholder={`توضیح کوتاه درباره جزئیات ${terms.itemSingular}...`}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        {renderServicePolicyFields()}
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={!editingSvcId && !usage.canAddService}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-4 h-4" />
                            <span>{editingSvcId ? 'ذخیره ویرایش' : `ثبت ${terms.itemSingular}`}</span>
                          </button>
                          {editingSvcId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSvcId(null);
                                setSvcName('');
                                setSvcDesc('');
                                setSvcDurationNote('');
                                setSvcDepositPercent('0');
                                setSvcFreeCancelHours('0');
                                setSvcNoShowPenaltyPercent('0');
                              }}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              انصراف
                            </button>
                          )}
                        </div>
                      </form>

                      {tenantServices.length > 0 && (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                          {tenantServices.map((svc) => {
                            const policySummary = formatPolicyShortSummary(svc);
                            return (
                            <div
                              key={svc.id}
                              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                  {svc.name}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{svc.description}</p>
                                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                                  {toPersianDigits(svc.durationMinutes)} دقیقه · {formatPersianPrice(svc.price)}
                                </div>
                                {policySummary && (
                                  <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                                    {policySummary}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditService(svc)}
                                  className="kk-press rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  ویرایش
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: `حذف ${terms.itemSingular}`,
                                      message: `آیا از حذف «${svc.name}» مطمئن هستید؟`,
                                      confirmLabel: 'حذف',
                                      tone: 'danger',
                                      onConfirm: () => onDeleteService(svc.id),
                                    })
                                  }
                                  aria-label={`حذف ${terms.itemSingular}`}
                                  className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {tab === 'appointments' && (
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
                        placeholder="جستجوی نام، موبایل یا کد..."
                        className="w-full min-h-[40px] sm:min-h-0 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    {onCreateManualAppointment && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualServiceId(tenantServices[0]?.id ?? '');
                          setManualResourceId(tenantResources[0]?.id ?? '');
                          setManualDate(upcomingDates[0]?.iso ?? todayIso);
                          setManualSlot(null);
                          setManualCustName('');
                          setManualCustPhone('');
                          setManualNote('');
                          setManualError(null);
                          setShowManualCalendar(false);
                          setManualStep(1);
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
                  <select
                    value={apptFilter}
                    onChange={(e) => {
                      setApptFilter(e.target.value as 'all' | AppointmentStatus);
                      setApptPage(1);
                    }}
                    className="hidden md:block rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="pending">در انتظار تایید</option>
                    <option value="confirmed">تایید شده</option>
                    <option value="completed">تکمیل شده</option>
                    <option value="no_show">عدم حضور (No-Show)</option>
                    <option value="cancelled">لغو شده</option>
                  </select>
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
                  <select
                    aria-label="مرتب‌سازی نوبت‌ها"
                    value={apptSort}
                    onChange={(e) => {
                      setApptSort(e.target.value as 'newest' | 'soonest');
                      setApptPage(1);
                    }}
                    className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11.5px] font-semibold text-slate-800 dark:text-slate-100"
                  >
                    <option value="newest">جدیدترین ثبت</option>
                    <option value="soonest">نزدیک‌ترین زمان</option>
                  </select>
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
                        if (appt.status === 'pending' || appt.status === 'pending_payment') {
                          swipeActions.push({
                            id: 'confirm',
                            label: 'تایید',
                            tone: 'emerald',
                            onAction: () => onUpdateAppointmentStatus(appt.id, 'confirmed'),
                          });
                        }
                        if (appt.status === 'confirmed' || appt.status === 'pending') {
                          swipeActions.push({
                            id: 'complete',
                            label: 'تکمیل',
                            tone: 'teal',
                            onAction: () => onUpdateAppointmentStatus(appt.id, 'completed'),
                          });
                        }
                        if (appt.status !== 'cancelled' && appt.status !== 'completed') {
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
                                    <span className="text-[13px] font-extrabold text-slate-950 dark:text-slate-50 truncate">
                                      {appt.customerName}
                                    </span>
                                  </div>
                                  <InkStampBadge status={appt.status} label={sMeta.label} compact />
                                </div>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                                  <span className="truncate">{appt.serviceName}</span>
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
                                    <select
                                      value={appt.status}
                                      onChange={(e) => {
                                        const nextStatus = e.target.value as AppointmentStatus;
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
                                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                                    >
                                      <option value="pending">در انتظار تایید</option>
                                      <option value="confirmed">تایید شده</option>
                                      <option value="completed">تکمیل شده</option>
                                      <option value="no_show">عدم حضور (No-Show)</option>
                                      <option value="cancelled">لغو شده</option>
                                    </select>
                                    {onRescheduleAppointment && appt.status !== 'cancelled' && appt.status !== 'completed' && (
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
            <CustomerCrmTab
              tenant={activeTenant}
              vertical={terms.vertical}
              appointments={db.appointments}
              reviews={db.reviews}
              crmRecords={db.customerCrm}
              initialSelectedPhone={crmJumpPhone}
              onSaveCustomerCrm={onSaveCustomerCrm}
            />
          )}

          {activeTab === 'analytics' && (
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
          )}

          {activeTab === 'marketing' && (
            <SmsMarketingTab
              key={activeTenant.id}
              tenant={activeTenant}
              appointments={db.appointments}
              crmRecords={db.customerCrm}
              notifications={db.notifications}
              smsRules={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.smsRules}
              loyalty={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.loyalty}
              onSaveSmsAndLoyalty={
                onSaveSmsAndLoyalty
                  ? (payload) => onSaveSmsAndLoyalty(activeTenant.id, payload)
                  : undefined
              }
            />
          )}

          {activeTab === 'offers' && (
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
          )}

          {activeTab === 'branches' && (
            <BranchesAndNfcTab
              key={activeTenant.id}
              tenant={activeTenant}
              allTenants={db.tenants}
              appointments={db.appointments}
              fallbackPreset={activeCategoryObj?.themePreset}
              nfcStand={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.nfcStand}
              branchLabel={db.tenantGrowth?.find((g) => g.tenantId === activeTenant.id)?.branchLabel}
              onSaveNfcAndBranch={
                onSaveNfcAndBranch
                  ? (payload) => onSaveNfcAndBranch(activeTenant.id, payload)
                  : undefined
              }
              onOpenTenant={onOpenTenant}
              onCreateBranch={onGoToRegisterBranch}
            />
          )}

          {!mergedSpacesAndServices && tab === 'services' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {servicesTabLabel}
                  </h1>
                  {(terms.isCafeOrRestaurant || terms.isGameNet) && (
                    <FieldInfoPopover
                      title={servicesTabLabel}
                      description={`برای مدیریت تک‌تک میزها یا کنسول‌ها (قیمت هر نفر یا کل میز و فضاهای باز/بسته) از تب «${spacesTabLabel}» استفاده کنید.`}
                    />
                  )}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  استفاده‌شده: {toPersianDigits(usage.servicesUsed)} از {formatLimitValue(usage.limits.maxServices)}
                </span>
              </div>

              {!usage.canAddService && !editingSvcId && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                  <span className="flex-1 min-w-0 leading-6">
                    سقف تعداد {terms.itemSingular} در پلن «{usage.plan?.name}» پر شده است. برای افزودن مورد جدید، پلن خود را ارتقا دهید یا یکی از موارد قبلی را حذف کنید.
                  </span>
                  <button
                    type="button"
                    onClick={onGoToPlans}
                    className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-lg bg-amber-700 text-white px-3.5 py-1.5 font-semibold cursor-pointer"
                  >
                    ارتقای پلن
                  </button>
                </div>
              )}

              <form
                ref={serviceFormRef}
                onSubmit={handleSaveService}
                className={`kk-surface rounded-2xl p-6 space-y-4 scroll-mt-36 lg:scroll-mt-24 transition-all duration-300 ${
                  serviceFormHighlight
                    ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70'
                    : ''
                }`}
              >
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingSvcId ? terms.editItemLabel : terms.addItemLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      نام {terms.itemSingular}
                    </label>
                    <input
                      type="text"
                      value={svcName}
                      onChange={(e) => setSvcName(e.target.value)}
                      placeholder={`مثال: ${terms.itemSingular} ویژه`}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      در کارت انتخاب مشتری و فاکتور نوبت نمایش داده می‌شود.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      مدت زمان انجام (دقیقه)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={15}
                      max={720}
                      step={15}
                      value={svcDuration}
                      onChange={(e) => setSvcDuration(e.target.value)}
                      placeholder="۴۵"
                      title="مدت زمان رزرو بر حسب دقیقه"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      بین ۱۵ تا ۷۲۰ دقیقه برای رزرو اسلات.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      قیمت کل (تومان)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={10000}
                      value={svcPrice}
                      onChange={(e) => setSvcPrice(e.target.value)}
                      placeholder="۳۵۰۰۰۰"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      عدد ۰ به معنی رایگان یا توافقی است.
                    </p>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیح کوتاه {terms.itemSingular}
                  </label>
                  <input
                    type="text"
                    value={svcDesc}
                    onChange={(e) => setSvcDesc(e.target.value)}
                    placeholder={`توضیح شفاف درباره مراحل و شرایط ${terms.itemSingular}...`}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیح زمان‌بندی (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={svcDurationNote}
                    onChange={(e) => setSvcDurationNote(e.target.value)}
                    placeholder="مثلاً: امکان تمدید در صورت خالی بودن تایم بعدی وجود دارد"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    این یادداشت مستقیماً زیر نام {terms.itemSingular} و در پنل {terms.noun} به مشتری نمایش داده می‌شود.
                  </p>
                </div>
                {renderServicePolicyFields()}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!editingSvcId && !usage.canAddService}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingSvcId ? 'ذخیره ویرایش' : `ثبت ${terms.itemSingular}`}</span>
                  </button>
                  {editingSvcId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSvcId(null);
                        setSvcName('');
                        setSvcDesc('');
                        setSvcDurationNote('');
                        setSvcDepositPercent('0');
                        setSvcFreeCancelHours('0');
                        setSvcNoShowPenaltyPercent('0');
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      انصراف
                    </button>
                  )}
                </div>
              </form>

              <div className="kk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
                {tenantServices.map((svc) => {
                  const policySummary = formatPolicyShortSummary(svc);
                  return (
                  <div
                    key={svc.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {svc.name}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{svc.description}</p>
                      {svc.durationNote && (
                        <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                          یادداشت زمان‌بندی: {svc.durationNote}
                        </p>
                      )}
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {toPersianDigits(svc.durationMinutes)} دقیقه · {formatPersianPrice(svc.price)}
                      </div>
                      {policySummary && (
                        <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                          {policySummary}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditService(svc)}
                        className="kk-press rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDialog({
                            title: `حذف ${terms.itemSingular}`,
                            message: `آیا از حذف «${svc.name}» مطمئن هستید؟`,
                            confirmLabel: 'حذف',
                            tone: 'danger',
                            onConfirm: () => onDeleteService(svc.id),
                          })
                        }
                        aria-label={`حذف ${terms.itemSingular}`}
                        className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'hours' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      ساعات کاری، زمان استراحت و تعطیلات
                    </h1>
                    <FieldInfoPopover
                      title="ساعات کاری و تعطیلات"
                      description="ساعت شروع، پایان و استراحت هر روز را ویرایش کنید و در پایان روی دکمه «ذخیره ساعات کاری» بزنید."
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs w-full">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {terms.slotIntervalLabel}
                      </label>
                      <select
                        value={intervalDraft}
                        onChange={(e) => {
                          setIntervalDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value={15}>هر ۱۵ دقیقه</option>
                        <option value={30}>هر ۳۰ دقیقه</option>
                        <option value={45}>هر ۴۵ دقیقه</option>
                        <option value={60}>هر ۶۰ دقیقه</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {terms.bufferLabel}
                      </label>
                      <select
                        value={bufferDraft}
                        onChange={(e) => {
                          setBufferDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value={0}>بدون فاصله</option>
                        <option value={5}>۵ دقیقه</option>
                        <option value={10}>۱۰ دقیقه</option>
                        <option value={15}>۱۵ دقیقه</option>
                        <option value={30}>۳۰ دقیقه</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        بازه باز تقویم
                      </label>
                      <select
                        value={bookingWindowDraft}
                        onChange={(e) => {
                          setBookingWindowDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="w-full min-h-[40px] rounded-xl border border-slate-300/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        <option value={14}>۲ هفته آینده</option>
                        <option value={30}>۱ ماه آینده</option>
                        <option value={45}>۴۵ روز آینده</option>
                        <option value={60}>۲ ماه آینده</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Quick helper bar: copy first open day's hours to all open days */}
                {hoursDraft.some((d) => d.isOpen) && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-5">
                      برای تغییر سریع کل هفته، ابتدا ساعت اولین روز باز را تنظیم کنید و سپس روی دکمه روبه‌رو بزنید.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const template = hoursDraft.find((d) => d.isOpen);
                        if (!template) return;
                        setHoursDraft((prev) =>
                          prev.map((d) =>
                            d.isOpen
                              ? {
                                  ...d,
                                  startTime: template.startTime,
                                  endTime: template.endTime,
                                  breakStart: template.breakStart,
                                  breakEnd: template.breakEnd,
                                }
                              : d,
                          ),
                        );
                        setHoursDirty(true);
                      }}
                      className="self-start sm:self-center shrink-0 rounded-lg border border-teal-700/40 dark:border-blue-400/40 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-teal-800 dark:text-blue-300 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    >
                      اعمال ساعت روز اول به کل روزهای باز
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {hoursDraft.map((day, idx) => (
                    <div
                      key={day.dayIndex}
                      className="py-4 space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[140px_1fr] lg:items-center lg:gap-5"
                    >
                      <div className="flex items-center justify-between lg:justify-start gap-2.5">
                        <label className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={day.isOpen}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setHoursDraft((prev) =>
                                prev.map((d, i) => (i === idx ? { ...d, isOpen: checked } : d)),
                              );
                              setHoursDirty(true);
                            }}
                            className="accent-teal-600 w-4 h-4 rounded cursor-pointer"
                          />
                          <span>{day.dayName}</span>
                        </label>
                        {!day.isOpen && (
                          <span className="lg:hidden text-xs font-semibold text-rose-600 dark:text-rose-400">
                            تعطیل
                          </span>
                        )}
                      </div>

                      {day.isOpen ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          {/* Primary Working Hours Pair */}
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              ساعت کاری (از / تا)
                            </div>
                            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                              <Time24Select
                                ariaLabel={`شروع کار ${day.dayName}`}
                                value={day.startTime}
                                onChange={(val) => {
                                  if (!val) return;
                                  setHoursDraft((prev) =>
                                    prev.map((d, i) => (i === idx ? { ...d, startTime: val } : d)),
                                  );
                                  setHoursDirty(true);
                                }}
                              />
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                تا
                              </span>
                              <Time24Select
                                ariaLabel={`پایان کار ${day.dayName}`}
                                value={day.endTime}
                                onChange={(val) => {
                                  if (!val) return;
                                  setHoursDraft((prev) =>
                                    prev.map((d, i) => (i === idx ? { ...d, endTime: val } : d)),
                                  );
                                  setHoursDirty(true);
                                }}
                              />
                            </div>
                          </div>

                          {/* Optional Break Hours Pair */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                استراحت (اختیاری)
                              </span>
                              {(day.breakStart || day.breakEnd) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHoursDraft((prev) =>
                                      prev.map((d, i) =>
                                        i === idx
                                          ? { ...d, breakStart: undefined, breakEnd: undefined }
                                          : d,
                                      ),
                                    );
                                    setHoursDirty(true);
                                  }}
                                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  حذف استراحت
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                              <Time24Select
                                ariaLabel={`شروع استراحت ${day.dayName}`}
                                value={day.breakStart ?? ''}
                                allowEmpty
                                emptyLabel="ندارد"
                                onChange={(val) => {
                                  setHoursDraft((prev) =>
                                    prev.map((d, i) =>
                                      i === idx ? { ...d, breakStart: val || undefined } : d,
                                    ),
                                  );
                                  setHoursDirty(true);
                                }}
                              />
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                تا
                              </span>
                              <Time24Select
                                ariaLabel={`پایان استراحت ${day.dayName}`}
                                value={day.breakEnd ?? ''}
                                allowEmpty
                                emptyLabel="ندارد"
                                onChange={(val) => {
                                  setHoursDraft((prev) =>
                                    prev.map((d, i) =>
                                      i === idx ? { ...d, breakEnd: val || undefined } : d,
                                    ),
                                  );
                                  setHoursDirty(true);
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="hidden lg:block text-xs font-semibold text-rose-600 dark:text-rose-400">
                          تعطیل
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Holiday dates */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    روزهای تعطیل اختصاصی (مناسبت یا مرخصی)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={holidayInput}
                      onChange={(e) => setHolidayInput(e.target.value)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]"
                    />
                    <button
                      type="button"
                      disabled={!holidayInput}
                      onClick={() => {
                        if (!holidayInput) return;
                        if (!holidaysDraft.includes(holidayInput)) {
                          setHolidaysDraft((prev) => [...prev, holidayInput].sort());
                          setHoursDirty(true);
                        }
                        setHolidayInput('');
                      }}
                      className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-45 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      افزودن تاریخ تعطیل
                    </button>
                  </div>
                  {holidaysDraft.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {holidaysDraft.map((hDate) => (
                        <span
                          key={hDate}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs"
                        >
                          <span className="font-mono-num text-slate-800 dark:text-slate-200">
                            {formatJalaliDate(hDate)} ({hDate})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setHolidaysDraft((prev) => prev.filter((d) => d !== hDate));
                              setHoursDirty(true);
                            }}
                            aria-label={`حذف تعطیلی ${hDate}`}
                            className="text-rose-600 dark:text-rose-400 font-bold cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Custom per-date schedule overrides for upcoming weeks & next month */}
                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      برنامه روزهای خاص (هفته‌ها و ماه پیش رو)
                    </h3>
                    <FieldInfoPopover
                      title="برنامه روزهای خاص"
                      description="روی هر روز از تقویم شمسی بزنید تا برای همان تاریخ خاص، ساعت کاری متفاوت، استراحت یا تعطیلی موقت تعریف کنید."
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-6">
                      <PersianCalendarPicker
                        selectedDate={selectedOverrideDate}
                        onSelectDate={(iso) => {
                          setSelectedOverrideDate(iso);
                          const existing = dateOverridesDraft[iso];
                          if (existing) {
                            setOverrideOpen(existing.isOpen);
                            setOverrideStart(existing.startTime ?? '10:00');
                            setOverrideEnd(existing.endTime ?? '21:00');
                            setOverrideBreakStart(existing.breakStart ?? '');
                            setOverrideBreakEnd(existing.breakEnd ?? '');
                            setOverrideNote(existing.note ?? '');
                          } else {
                            setOverrideOpen(true);
                            setOverrideStart('10:00');
                            setOverrideEnd('21:00');
                            setOverrideBreakStart('');
                            setOverrideBreakEnd('');
                            setOverrideNote('');
                          }
                        }}
                        workingDays={hoursDraft}
                        holidayDates={holidaysDraft}
                        dateOverrides={dateOverridesDraft}
                        maxMonthOffset={2}
                      />
                    </div>

                    <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3.5 text-xs">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        تنظیم تاریخ: {selectedOverrideDate ? formatJalaliDate(selectedOverrideDate) : '—'}
                      </div>

                      <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-800 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={overrideOpen}
                          onChange={(e) => setOverrideOpen(e.target.checked)}
                          className="accent-teal-600 w-4 h-4"
                        />
                        <span>در این تاریخ باز و آماده پذیرش هستیم</span>
                      </label>

                      {overrideOpen && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">شروع</span>
                            <Time24Select
                              ariaLabel="ساعت شروع برنامه خاص"
                              value={overrideStart}
                              onChange={setOverrideStart}
                            />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">پایان</span>
                            <Time24Select
                              ariaLabel="ساعت پایان برنامه خاص"
                              value={overrideEnd}
                              onChange={setOverrideEnd}
                            />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              شروع استراحت (اختیاری)
                            </span>
                            <Time24Select
                              ariaLabel="شروع استراحت برنامه خاص"
                              value={overrideBreakStart}
                              allowEmpty
                              emptyLabel="ندارد"
                              onChange={setOverrideBreakStart}
                            />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              پایان استراحت (اختیاری)
                            </span>
                            <Time24Select
                              ariaLabel="پایان استراحت برنامه خاص"
                              value={overrideBreakEnd}
                              allowEmpty
                              emptyLabel="ندارد"
                              onChange={setOverrideBreakEnd}
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">یادداشت برای مشتریان (اختیاری)</span>
                        <input
                          type="text"
                          value={overrideNote}
                          onChange={(e) => setOverrideNote(e.target.value)}
                          placeholder="مثلاً: شیفت ویژه پایان هفته یا ساعت کاری نیمه‌وقت"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={!selectedOverrideDate}
                          onClick={() => {
                            if (!selectedOverrideDate) return;
                            setDateOverridesDraft((prev) => ({
                              ...prev,
                              [selectedOverrideDate]: {
                                isOpen: overrideOpen,
                                startTime: overrideOpen ? overrideStart : undefined,
                                endTime: overrideOpen ? overrideEnd : undefined,
                                breakStart: overrideOpen && overrideBreakStart ? overrideBreakStart : undefined,
                                breakEnd: overrideOpen && overrideBreakEnd ? overrideBreakEnd : undefined,
                                note: overrideNote.trim() || undefined,
                              },
                            }));
                            setHoursDirty(true);
                          }}
                          className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 px-3.5 py-1.5 font-bold cursor-pointer"
                        >
                          ثبت برنامه این روز
                        </button>
                        {dateOverridesDraft[selectedOverrideDate] && (
                          <button
                            type="button"
                            onClick={() => {
                              setDateOverridesDraft((prev) => {
                                const next = { ...prev };
                                delete next[selectedOverrideDate];
                                return next;
                              });
                              setHoursDirty(true);
                            }}
                            className="rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 px-3 py-1.5 font-semibold cursor-pointer"
                          >
                            بازگشت به برنامه هفتگی
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {Object.keys(dateOverridesDraft).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(dateOverridesDraft)
                        .sort(([a], [b]) => a.localeCompare(b))
                        .map(([iso, ov]) => (
                          <span
                            key={iso}
                            className="inline-flex items-center gap-2 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-1 text-[11px] font-medium text-amber-900 dark:text-amber-200"
                          >
                            <span>
                              {formatJalaliDate(iso)}:{' '}
                              {ov.isOpen
                                ? `${toPersianDigits(ov.startTime ?? '')}–${toPersianDigits(ov.endTime ?? '')}`
                                : 'تعطیل'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setDateOverridesDraft((prev) => {
                                  const next = { ...prev };
                                  delete next[iso];
                                  return next;
                                });
                                setHoursDirty(true);
                              }}
                              aria-label={`حذف برنامه خاص ${iso}`}
                              className="text-rose-600 dark:text-rose-400 font-bold cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                    </div>
                  )}
                </div>

                {/* Explicit Save & Reset Bar with ConfirmDialog */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-5">
                    {hoursDirty
                      ? 'تغییرات ذخیره‌نشده دارید. برای اعمال روی تقویم رزرو، دکمه ذخیره را بزنید.'
                      : 'همه ساعات کاری با آخرین نسخه ذخیره شده‌اند.'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {hoursDirty && (
                      <button
                        type="button"
                        onClick={() => {
                          setHoursDraft(activeTenant.workingDays.map((d) => ({ ...d })));
                          setIntervalDraft(activeTenant.slotIntervalMinutes);
                          setBufferDraft(activeTenant.bufferMinutes ?? 0);
                          setHolidaysDraft([...(activeTenant.holidayDates ?? [])]);
                          setDateOverridesDraft({ ...(activeTenant.dateOverrides ?? {}) });
                          setBookingWindowDraft(activeTenant.bookingWindowDays ?? 35);
                          setHoursDirty(false);
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        انصراف
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!hoursDirty}
                      onClick={() => {
                        setConfirmDialog({
                          title: 'ذخیره ساعات کاری جدید',
                          message:
                            'آیا از ذخیره ساعات کاری، برنامه روزهای خاص، زمان استراحت و تعطیلات جدید مطمئن هستید؟',
                          confirmLabel: 'ذخیره ساعات کاری',
                          onConfirm: () => {
                            onUpdateWorkingDays(
                              activeTenant.id,
                              hoursDraft,
                              intervalDraft,
                              {
                                bufferMinutes: bufferDraft,
                                holidayDates: holidaysDraft,
                                dateOverrides: dateOverridesDraft,
                                bookingWindowDays: bookingWindowDraft,
                              },
                            );
                            setHoursDirty(false);
                          },
                        });
                      }}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-45 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Check className="w-4 h-4" />
                      <span>ذخیره ساعات کاری</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <span className="text-slate-600 dark:text-slate-300 flex-1 min-w-0 leading-6">
                  تنظیم فضاهای باز و بسته، تعریف میزها، کنسول‌ها، قیمت‌گذاری و ظرفیت همزمان اکنون در تب مجزای «{spacesTabLabel}» انجام می‌شود.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('spaces')}
                  className="self-start sm:self-center shrink-0 text-teal-700 dark:text-blue-400 font-bold hover:underline cursor-pointer whitespace-nowrap"
                >
                  رفتن به {spacesTabLabel} ←
                </button>
              </div>
            </div>
          )}

          {tab === 'gallery' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    نمونه‌کارها و گالری تصاویر مجموعه
                  </h1>
                  <FieldInfoPopover
                    title="نمونه‌کارها و گالری"
                    description="تصاویر نمونه‌کار (خروجی خدمات) و عکس‌های محیط مجموعه در پروفایل عمومی در دو بخش مجزا نمایش داده می‌شوند."
                  />
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {toPersianDigits(usage.galleryUsed)} از {formatLimitValue(usage.limits.maxGalleryItems)} تصویر
                </span>
              </div>

              {/* Multi-Album Gallery Manager (Plan-gated) */}
              {(() => {
                const canUseMultiAlbums = hasFeature(db, activeTenant, 'multi_gallery_albums');
                const tenantAlbums = (db.galleryAlbums ?? [])
                  .filter((a) => a.tenantId === activeTenant.id)
                  .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

                return (
                  <div className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                          <Layers className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                          <span>مدیریت آلبوم‌های گالری فضا</span>
                        </h2>
                        <FieldInfoPopover
                          title="آلبوم‌های گالری فضا"
                          description="برای بخش‌های مختلف مجموعه (مثل فضای اصلی، پذیرش یا تجهیزات) آلبوم جداگانه بسازید تا مشتری به‌صورت اسلایدی ببیند."
                        />
                      </div>
                      {!canUseMultiAlbums && (
                        <button
                          type="button"
                          onClick={onGoToPlans}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 text-white px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>فعال‌سازی با ارتقای پلن</span>
                        </button>
                      )}
                    </div>

                    {canUseMultiAlbums && onSaveGalleryAlbum && (
                      <>
                        <div
                          ref={albumFormRef}
                          className={`grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-xl transition-all duration-300 scroll-mt-36 lg:scroll-mt-24 ${
                            albumFormHighlight
                              ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70 bg-teal-50/40 dark:bg-blue-950/20 p-2.5 -mx-2.5'
                              : ''
                          }`}
                        >
                          <div className="sm:col-span-4 space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                              نام آلبوم
                            </label>
                            <input
                              type="text"
                              value={albumTitleDraft}
                              onChange={(e) => setAlbumTitleDraft(e.target.value)}
                              placeholder="مثال: فضای اصلی یا اتاق VIP"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="sm:col-span-5 space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                              توضیح کوتاه آلبوم (اختیاری)
                            </label>
                            <input
                              type="text"
                              value={albumDescDraft}
                              onChange={(e) => setAlbumDescDraft(e.target.value)}
                              placeholder="مثال: آشنایی با دکوراسیون و امکانات"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="sm:col-span-3 flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!albumTitleDraft.trim()}
                              onClick={() => {
                                onSaveGalleryAlbum(activeTenant.id, {
                                  id: editingAlbumId || undefined,
                                  title: albumTitleDraft.trim(),
                                  description: albumDescDraft.trim() || undefined,
                                });
                                setAlbumTitleDraft('');
                                setAlbumDescDraft('');
                                setEditingAlbumId(null);
                              }}
                              className="flex-1 min-h-[36px] rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-3 text-xs font-bold cursor-pointer disabled:opacity-45"
                            >
                              {editingAlbumId ? 'ذخیره آلبوم' : '+ ساخت آلبوم'}
                            </button>
                            {editingAlbumId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAlbumId(null);
                                  setAlbumTitleDraft('');
                                  setAlbumDescDraft('');
                                }}
                                className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                لغو
                              </button>
                            )}
                          </div>
                        </div>

                        {tenantAlbums.length > 0 && (
                          <div className="divide-y divide-slate-200/70 dark:divide-slate-800 border-t border-slate-200/70 dark:border-slate-800 pt-2">
                            {tenantAlbums.map((alb) => {
                              const count = tenantGallery.filter((g) => g.albumId === alb.id).length;
                              return (
                                <div
                                  key={alb.id}
                                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                      {alb.title}
                                    </span>
                                    <span className="mr-2 text-slate-500 dark:text-slate-400 tabular-nums">
                                      ({toPersianDigits(count)} عکس)
                                    </span>
                                    {alb.description && (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                        {alb.description}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAlbumId(alb.id);
                                        setAlbumTitleDraft(alb.title);
                                        setAlbumDescDraft(alb.description ?? '');
                                        setAlbumFormHighlight(true);
                                        window.setTimeout(() => {
                                          scrollElementBelowStickyChrome(albumFormRef.current, { focusInput: true, extraPadding: 18 });
                                        }, 50);
                                        window.setTimeout(() => setAlbumFormHighlight(false), 1400);
                                      }}
                                      className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                                    >
                                      ویرایش
                                    </button>
                                    {onDeleteGalleryAlbum && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDialog({
                                            title: 'حذف آلبوم',
                                            message: `آلبوم «${alb.title}» حذف شود؟ تصاویر داخل آن پاک نمی‌شوند و به بخش عمومی منتقل می‌گردند.`,
                                            confirmLabel: 'حذف آلبوم',
                                            tone: 'danger',
                                            onConfirm: () => onDeleteGalleryAlbum(activeTenant.id, alb.id),
                                          })
                                        }
                                        className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                      >
                                        حذف
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()}

              {!canUseGallery ? (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 text-sm text-amber-800 dark:text-amber-200 flex items-center justify-between gap-4">
                  <span>{galleryReason}</span>
                  <button
                    type="button"
                    onClick={onGoToPlans}
                    className="rounded-lg bg-amber-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    ارتقای پلن
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleAddGallery}
                  className="kk-surface rounded-2xl p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        دسته‌بندی نمایش در پروفایل
                      </label>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                        {(
                          [
                            { id: 'portfolio', label: 'نمونه‌کار تخصصی' },
                            { id: 'gallery', label: 'گالری فضای مجموعه' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setGalType(opt.id)}
                            className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              galType === opt.id
                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        نمونه‌کارها برای نمایش خروجی کار و گالری برای عکس محیط سالن یا کافه است.
                      </p>
                    </div>

                    {galType === 'portfolio' ? (
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                          خدمت مرتبط (اختیاری)
                        </label>
                        <select
                          value={galServiceName}
                          onChange={(e) => setGalServiceName(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                        >
                          <option value="">بدون برچسب خدمت مشخص</option>
                          {tenantServices.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          مشخص می‌کند این نمونه‌کار مربوط به کدام خدمت است.
                        </p>
                      </div>
                    ) : (
                      hasFeature(db, activeTenant, 'multi_gallery_albums') && (
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                            آلبوم مقصد (اختیاری)
                          </label>
                          <select
                            value={galAlbumId}
                            onChange={(e) => setGalAlbumId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          >
                            <option value="">تصاویر عمومی (بدون آلبوم خاص)</option>
                            {(db.galleryAlbums ?? [])
                              .filter((a) => a.tenantId === activeTenant.id)
                              .map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.title}
                                </option>
                              ))}
                          </select>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            اگر چند عکس را هم‌زمان آپلود کنید، همه به همین آلبوم اضافه می‌شوند.
                          </p>
                        </div>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        عنوان تصویر یا نمونه‌کار
                      </label>
                      <input
                        type="text"
                        value={galTitle}
                        onChange={(e) => setGalTitle(e.target.value)}
                        placeholder={
                          galType === 'portfolio'
                            ? 'مثال: استایل فید کلاسیک با ریش‌تراش'
                            : 'مثال: نمای سالن اصلی و میزهای نورگیر'
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        توضیح کوتاه زیر تصویر
                      </label>
                      <input
                        type="text"
                        value={galCaption}
                        onChange={(e) => setGalCaption(e.target.value)}
                        placeholder="توضیح کوتاه درباره اجرا یا امکانات فضا..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      انتخاب تصویر آماده یا بارگذاری چندتایی از سیستم:
                    </div>
                    {galleryImageError && (
                      <div className="rounded-lg border border-rose-400/50 bg-rose-50 dark:bg-rose-950/35 px-3 py-1.5 text-xs text-rose-700 dark:text-rose-300">
                        {galleryImageError}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {presetGalleryChoices.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setGalImage(preset.url)}
                          className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                            galImage === preset.url
                              ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 text-xs text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود یک یا چند تصویر</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!usage.canAddGallery || !galTitle.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{galType === 'portfolio' ? 'افزودن به نمونه‌کارها' : 'افزودن به گالری فضا'}</span>
                  </button>
                </form>
              )}

              {(() => {
                const portfolioList = tenantGallery.filter((g) => g.galleryType === 'portfolio');
                const envGalleryList = tenantGallery.filter((g) => g.galleryType !== 'portfolio');
                const tenantAlbums = (db.galleryAlbums ?? []).filter((a) => a.tenantId === activeTenant.id);
                const canAssignAlbums = hasFeature(db, activeTenant, 'multi_gallery_albums') && tenantAlbums.length > 0 && Boolean(onUpdateGalleryItemAlbum);
                const renderGalleryGrid = (items: typeof tenantGallery, emptyText: string, showAlbumSelect = false) =>
                  items.length === 0 ? (
                    <div className="kk-surface rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      {emptyText}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="kk-surface rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                              <SafeImage
                                src={item.imageUrl}
                                alt={item.title}
                                className={`w-full h-full object-cover ${item.isVisible ? '' : 'opacity-40 grayscale'}`}
                                fallbackLabel={item.title}
                              />
                            </div>
                            <div className="p-3.5 space-y-1.5">
                              {item.serviceName && (
                                <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                                  {item.serviceName}
                                </div>
                              )}
                              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {item.title}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                {item.caption}
                              </p>
                              {showAlbumSelect && canAssignAlbums && (
                                <select
                                  aria-label={`تغییر آلبوم ${item.title}`}
                                  value={item.albumId ?? ''}
                                  onChange={(e) => onUpdateGalleryItemAlbum?.(item.id, e.target.value || undefined)}
                                  className="w-full mt-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-200"
                                >
                                  <option value="">عمومی (بدون آلبوم)</option>
                                  {tenantAlbums.map((a) => (
                                    <option key={a.id} value={a.id}>
                                      آلبوم: {a.title}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => onToggleGalleryVisibility(item.id)}
                              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                            >
                              {item.isVisible ? 'مخفی کردن' : 'نمایش در پروفایل'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'حذف تصویر',
                                  message: `آیا از حذف «${item.title}» مطمئن هستید؟`,
                                  confirmLabel: 'حذف تصویر',
                                  tone: 'danger',
                                  onConfirm: () => onDeleteGalleryItem(item.id),
                                })
                              }
                              className="text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );

                return (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                        <span>نمونه‌کارهای تخصصی ({toPersianDigits(portfolioList.length)})</span>
                      </div>
                      {renderGalleryGrid(portfolioList, 'هنوز تصویر نمونه‌کاری ثبت نشده است.')}
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        <Camera className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                        <span>گالری فضای مجموعه ({toPersianDigits(envGalleryList.length)})</span>
                      </div>
                      {renderGalleryGrid(envGalleryList, 'هنوز عکسی از محیط و فضای مجموعه ثبت نشده است.', true)}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {tab === 'profile' && currentDraft && (
            <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConfirmDialog({
                  title: 'ذخیره تنظیمات پروفایل',
                  message:
                    'تغییرات ظاهری، رنگ تم و اطلاعات عمومی کسب‌وکار در صفحه اصلی نمایش داده می‌شوند. تایید می‌کنید؟',
                  confirmLabel: 'ذخیره تغییرات',
                  onConfirm: () => onUpdateTenantProfile(currentDraft),
                });
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
            >
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  تنظیمات پروفایل و شخصی‌سازی
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  آدرس اختصاصی: <span className="font-mono-num">{currentDraft.slug}.keykhalie.ir</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    نام کسب‌وکار
                  </label>
                  <input
                    type="text"
                    value={currentDraft.name}
                    onChange={(e) => setProfileDraft({ ...currentDraft, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    دسته‌بندی شغلی
                  </label>
                  <select
                    value={currentDraft.categoryId}
                    onChange={(e) =>
                      setProfileDraft({ ...currentDraft, categoryId: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {db.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    شهر
                  </label>
                  <input
                    type="text"
                    value={currentDraft.city}
                    onChange={(e) => setProfileDraft({ ...currentDraft, city: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1.5 flex flex-col justify-end">
                  <button
                    type="button"
                    onClick={() => setTab('contact')}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-teal-700/30 dark:border-blue-400/35 bg-teal-50/70 dark:bg-blue-950/35 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-blue-200 hover:bg-teal-100/80 dark:hover:bg-blue-950/55 cursor-pointer transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>مدیریت شماره و راه‌های ارتباطی</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  شعار کوتاه (Tagline)
                </label>
                <input
                  type="text"
                  value={currentDraft.tagline}
                  onChange={(e) => setProfileDraft({ ...currentDraft, tagline: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  توضیحات کامل کسب‌وکار
                </label>
                <textarea
                  rows={3}
                  value={currentDraft.description}
                  onChange={(e) =>
                    setProfileDraft({ ...currentDraft, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* Per-business Appearance Customization: Palette, Logo, Cover Image */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    شخصی‌سازی ظاهر صفحه عمومی (پالت رنگی، لوگو و تصویر شاخص)
                  </span>
                </div>

                {profileImageError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
                  >
                    {profileImageError}
                  </div>
                )}

                {/* Palette preset picker */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      پالت رنگی صفحه کسب‌وکار
                    </span>
                    {currentDraft.themePresetOverride && (
                      <button
                        type="button"
                        onClick={() =>
                          setProfileDraft({ ...currentDraft, themePresetOverride: undefined })
                        }
                        className="text-teal-700 dark:text-teal-400 hover:underline font-medium cursor-pointer"
                      >
                        بازگشت به پیش‌فرض صنف
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(Object.keys(CATEGORY_THEMES) as ThemePresetId[]).map((presetKey) => {
                      const preset = CATEGORY_THEMES[presetKey];
                      const active = currentDraft.themePresetOverride === presetKey;
                      return (
                        <button
                          key={presetKey}
                          type="button"
                          onClick={() =>
                            setProfileDraft({ ...currentDraft, themePresetOverride: presetKey })
                          }
                          className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
                            active
                              ? 'border-teal-700 dark:border-teal-400 bg-teal-50/75 dark:bg-teal-950/35'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                              style={{ backgroundColor: preset.swatchHex }}
                            />
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {preset.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                            {preset.moodNote}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Hex Brand Accent Color Picker */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        کد رنگ اختصاصی برند (دکمه‌ها و هایلایت‌های صفحه شما)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        می‌توانید از رنگ‌های پیشنهادی زیر انتخاب کنید یا کد ۶رقمی رنگ برند خود را وارد کنید (مثال: <span dir="ltr">#2563EB</span>).
                      </p>
                    </div>
                    {currentDraft.accentOverride && (
                      <button
                        type="button"
                        onClick={() =>
                          setProfileDraft({ ...currentDraft, accentOverride: undefined })
                        }
                        className="text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        حذف رنگ سفارشی
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {SUGGESTED_HEX_SWATCHES.map((sw) => {
                      const active =
                        (currentDraft.accentOverride ?? '').toLowerCase() ===
                        sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={() =>
                            setProfileDraft({ ...currentDraft, accentOverride: sw.hex })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                              : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm shrink-0"
                            style={{ backgroundColor: sw.hex }}
                          />
                          <span>{sw.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <input
                      type="color"
                      aria-label="انتخاب رنگ اختصاصی برند"
                      value={
                        isValidHexColor(currentDraft.accentOverride)
                          ? currentDraft.accentOverride
                          : CATEGORY_THEMES[currentDraft.themePresetOverride ?? 'neutral'].swatchHex
                      }
                      onChange={(e) =>
                        setProfileDraft({ ...currentDraft, accentOverride: e.target.value })
                      }
                      className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={currentDraft.accentOverride ?? ''}
                      onChange={(e) =>
                        setProfileDraft({ ...currentDraft, accentOverride: e.target.value })
                      }
                      placeholder="#0F766E"
                      className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    {currentDraft.accentOverride && !isValidHexColor(currentDraft.accentOverride) && (
                      <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                        کد رنگ باید به شکل #RRGGBB باشد (مثال: #2563EB).
                      </span>
                    )}
                  </div>
                </div>

                {/* Hero Profile Background Color Picker (auto-adjusts text & button contrast!) */}
                {(() => {
                  const effectiveAccent = resolveTenantAccentHex(
                    currentDraft.accentOverride,
                    currentDraft.themePresetOverride,
                    db.categories.find((c) => c.id === currentDraft.categoryId)?.themePreset,
                  );
                  const previewPalette = getSafeHeroPalette(
                    currentDraft.heroBgColor,
                    effectiveAccent,
                  );
                  return (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            رنگ پس‌زمینه کارت معرفی بالای صفحه (هیرو)
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-5">
                            اگر رنگ دلخواهی برای پس‌زمینه معرفی کسب‌وکار انتخاب کنید، رنگ نوشته‌ها و دکمه‌های تماس و رزرو به‌صورت خودکار برای بیشترین خوانایی تنظیم می‌شود تا هیچ تداخلی ایجاد نشود.
                          </p>
                        </div>
                        {currentDraft.heroBgColor && (
                          <button
                            type="button"
                            onClick={() =>
                              setProfileDraft({ ...currentDraft, heroBgColor: undefined })
                            }
                            className="text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            بازگشت به پس‌زمینه پیش‌فرض
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {HERO_BG_SWATCHES.map((sw) => {
                          const active =
                            (currentDraft.heroBgColor ?? '').toLowerCase() ===
                            sw.hex.toLowerCase();
                          return (
                            <button
                              key={sw.hex}
                              type="button"
                              title={sw.label}
                              onClick={() =>
                                setProfileDraft({ ...currentDraft, heroBgColor: sw.hex })
                              }
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                                active
                                  ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                                  : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                              }`}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-sm border border-slate-400/50 shrink-0"
                                style={{ backgroundColor: sw.hex }}
                              />
                              <span>{sw.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <input
                          type="color"
                          aria-label="انتخاب رنگ پس‌زمینه هیرو"
                          value={
                            isValidHexColor(currentDraft.heroBgColor)
                              ? currentDraft.heroBgColor
                              : '#FFFFFF'
                          }
                          onChange={(e) =>
                            setProfileDraft({ ...currentDraft, heroBgColor: e.target.value })
                          }
                          className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          value={currentDraft.heroBgColor ?? ''}
                          onChange={(e) =>
                            setProfileDraft({ ...currentDraft, heroBgColor: e.target.value })
                          }
                          placeholder="#FDF2F8"
                          className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                        />
                        {currentDraft.heroBgColor && !isValidHexColor(currentDraft.heroBgColor) && (
                          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            کد رنگ باید به شکل #RRGGBB باشد (مثال: #FDF2F8).
                          </span>
                        )}
                      </div>

                      {previewPalette.isCustomBg && (
                        <div
                          className="rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors"
                          style={{
                            backgroundColor: previewPalette.bgHex,
                            borderColor: previewPalette.dividerColor,
                          }}
                        >
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <div
                              className="text-xs font-extrabold"
                              style={{ color: previewPalette.headingColor }}
                            >
                              پیش‌نمایش خوانایی روی صفحه {currentDraft.name}
                            </div>
                            <div
                              className="text-[11px]"
                              style={{ color: previewPalette.mutedColor }}
                            >
                              دکمه‌ها و متن‌ها به‌طور خودکار با پس‌زمینه هماهنگ شده‌اند.
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className="inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-[11px] font-bold"
                              style={previewPalette.primaryBtn}
                            >
                              رزرو سریع نوبت
                            </span>
                            <span
                              className="inline-flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-[11px] font-bold"
                              style={previewPalette.secondaryBtn}
                            >
                              تماس
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Logo + Cover Image Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  {/* Logo */}
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      لوگو یا نشانه کسب‌وکار
                    </div>
                    <div className="flex items-center gap-3">
                      {currentDraft.logoImage && isSafeImageSrc(currentDraft.logoImage) ? (
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 shrink-0">
                          <img
                            src={currentDraft.logoImage}
                            alt="پیش‌نمایش لوگو"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center text-lg font-extrabold shrink-0">
                          {currentDraft.logoText || 'ک'}
                        </div>
                      )}
                      <div className="flex-1 space-y-1">
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          حروف نشانه (در صورت نبود عکس لوگو)
                        </label>
                        <input
                          type="text"
                          maxLength={3}
                          value={currentDraft.logoText}
                          onChange={(e) =>
                            setProfileDraft({ ...currentDraft, logoText: e.target.value })
                          }
                          className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-teal-600">
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود لوگو</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleProfileLogoUpload}
                          className="hidden"
                        />
                      </label>
                      {currentDraft.logoImage && (
                        <button
                          type="button"
                          onClick={() => setProfileDraft({ ...currentDraft, logoImage: undefined })}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          حذف عکس لوگو
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cover Image */}
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      تصویر شاخص صفحه (کاور اصلی)
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-slate-200 dark:bg-slate-800 shrink-0">
                        <SafeImage
                          src={currentDraft.coverImage}
                          alt={currentDraft.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 space-y-2">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-teal-600">
                          <Upload className="w-3.5 h-3.5" />
                          <span>آپلود کاور دلخواه</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleProfileCoverUpload}
                            className="hidden"
                          />
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {presetGalleryChoices.slice(0, 4).map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                setProfileDraft({ ...currentDraft, coverImage: preset.url })
                              }
                              className={`px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                                currentDraft.coverImage === preset.url
                                  ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section visibility toggles (gated by custom_branding) */}
              <ProfileLayoutBuilder
                order={currentDraft.profileSectionOrder}
                visibleSections={currentDraft.visibleSections}
                canCustomize={canCustomBrand}
                onChangeOrder={(nextOrder) =>
                  setProfileDraft({ ...currentDraft, profileSectionOrder: nextOrder })
                }
                onChangeVisibleSections={(nextSections) =>
                  setProfileDraft({ ...currentDraft, visibleSections: nextSections })
                }
              />

              <button
                type="submit"
                className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-sm font-semibold cursor-pointer"
              >
                ذخیره ظاهر و اطلاعات کسب‌وکار
              </button>
            </form>

            </>
          )}

          {tab === 'account' && onUpdateUserProfile && (
            <div className="space-y-5 kk-tab-panel-enter">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  پروفایل شخصی من
                </h1>
                <FieldInfoPopover
                  title="پروفایل شخصی مدیر"
                  description="مشخصات فردی مدیر مجموعه به‌صورت مستقل از صفحه و برند کسب‌وکار مدیریت و ذخیره می‌شود."
                />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (mgrNameDraft.trim().length < 2) return;
                  onUpdateUserProfile({
                    name: mgrNameDraft.trim(),
                    phone: mgrPhoneDraft.trim(),
                    email: mgrEmailDraft.trim(),
                    city: mgrCityDraft.trim(),
                    birthDate: mgrBirthDateDraft.trim(),
                    specialtyTitle: mgrSpecialtyDraft.trim(),
                    bio: mgrBioDraft.trim(),
                    avatarImage: mgrAvatarDraft,
                  });
                  setMgrProfileSavedFlash(true);
                  window.setTimeout(() => setMgrProfileSavedFlash(false), 2400);
                }}
                className="kk-surface rounded-2xl p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3.5">
                    {mgrAvatarDraft && isSafeImageSrc(mgrAvatarDraft) ? (
                      <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                        <SafeImage
                          src={mgrAvatarDraft}
                          alt={mgrNameDraft || currentUser.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-teal-700/12 dark:bg-blue-500/15 border border-teal-700/30 dark:border-blue-400/35 text-teal-800 dark:text-blue-300 flex items-center justify-center text-xl font-extrabold shrink-0">
                        {(mgrNameDraft || currentUser.name).trim().slice(0, 1) || 'م'}
                      </div>
                    )}
                    <div className="flex items-center gap-2 min-w-0">
                      <UserCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                        پروفایل شخصی مدیر مجموعه
                      </h2>
                      <FieldInfoPopover
                        title="اطلاعات فردی مدیر"
                        description="مشخصات فردی، تصویر پرسنلی دایره‌ای و عنوان تخصصی شما به‌صورت مستقل از برند کسب‌وکار ذخیره می‌شود."
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>آپلود تصویر مدیر</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          setMgrProfileError(null);
                          try {
                            const uploaded = await uploadMediaFile(f, {
                              tenantId: currentUser.id,
                              kind: 'logo',
                              altText: `تصویر ${mgrNameDraft || currentUser.name}`,
                            });
                            setMgrAvatarDraft(uploaded.url);
                          } catch (err) {
                            setMgrProfileError(
                              err instanceof Error ? err.message : 'آپلود تصویر پروفایل انجام نشد.',
                            );
                          }
                        }}
                      />
                    </label>
                    {mgrAvatarDraft && (
                      <button
                        type="button"
                        onClick={() => setMgrAvatarDraft('')}
                        className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        حذف عکس
                      </button>
                    )}
                  </div>
                </div>

                {mgrProfileError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
                  >
                    {mgrProfileError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      نام و نام خانوادگی مدیر
                    </label>
                    <input
                      type="text"
                      value={mgrNameDraft}
                      onChange={(e) => setMgrNameDraft(e.target.value)}
                      placeholder="مثال: رادین شریفی"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      شماره موبایل مدیر
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      value={mgrPhoneDraft}
                      onChange={(e) => setMgrPhoneDraft(e.target.value)}
                      placeholder="09120000000"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      عنوان شغلی / تخصص (اختیاری)
                    </label>
                    <input
                      type="text"
                      value={mgrSpecialtyDraft}
                      onChange={(e) => setMgrSpecialtyDraft(e.target.value)}
                      placeholder="مثال: مدیر مجموعه و هیرکات تخصصی"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      ایمیل (اختیاری)
                    </label>
                    <input
                      type="email"
                      inputMode="email"
                      dir="ltr"
                      value={mgrEmailDraft}
                      onChange={(e) => setMgrEmailDraft(e.target.value)}
                      placeholder="manager@example.com"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      شهر (اختیاری)
                    </label>
                    <input
                      type="text"
                      value={mgrCityDraft}
                      onChange={(e) => setMgrCityDraft(e.target.value)}
                      placeholder="تهران"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      تاریخ تولد (اختیاری)
                    </label>
                    <input
                      type="text"
                      value={mgrBirthDateDraft}
                      onChange={(e) => setMgrBirthDateDraft(e.target.value)}
                      placeholder="۱۳۷۰/۰۶/۲۰"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    معرفی کوتاه یا بیوگرافی مدیر (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={mgrBioDraft}
                    onChange={(e) => setMgrBioDraft(e.target.value)}
                    placeholder="سابقه کاری یا توضیح کوتاه برای همکاران و پشتیبانی..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {mgrProfileSavedFlash && (
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      پروفایل شخصی ذخیره شد
                    </span>
                  )}
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    ذخیره پروفایل شخصی مدیر
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'tickets' && (
            <div className="space-y-6">
              <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                    <LifeBuoy className="w-5 h-5" />
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                      ارسال تیکت و پشتیبانی اختصاصی مدیران
                    </h1>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                      هر سوال فنی، درخواست قابلیت جدید یا تغییر پلن دارید مستقیم برای تیم کی خالیه پیام بفرستید.
                    </p>
                  </div>
                </div>
                <span className={`self-start sm:self-center shrink-0 whitespace-nowrap px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${TOPIC_STYLES.teal.numberBox}`}>
                  {toPersianDigits(tenantTickets.length)} تیکت ثبت‌شده
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const err = validateTicketInput(ticketSubject, ticketMessage);
                  if (err) {
                    setTicketError(err);
                    return;
                  }
                  const ok = onCreateTicket({
                    tenantId: activeTenant.id,
                    subject: ticketSubject.trim(),
                    category: ticketCategory,
                    priority: ticketPriority,
                    message: ticketMessage.trim(),
                  });
                  if (ok) {
                    setTicketError(null);
                    setTicketSubject('');
                    setTicketMessage('');
                    setTicketCategory('technical');
                    setTicketPriority('normal');
                  }
                }}
                className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  ثبت تیکت جدید به پشتیبانی کی خالیه
                </div>

                {ticketError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
                  >
                    {ticketError}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-3.5">
                  <div className="col-span-2 sm:col-span-1 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      موضوع تیکت
                    </label>
                    <input
                      type="text"
                      value={ticketSubject}
                      onChange={(e) => {
                        setTicketSubject(e.target.value);
                        if (ticketError) setTicketError(null);
                      }}
                      placeholder="مثال: راهنمایی فعال‌سازی درگاه یا تقویم"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      بخش مرتبط
                    </label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as TicketCategory)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="technical">فنی و راهنمایی پنل</option>
                      <option value="billing">پلن و امور مالی</option>
                      <option value="feature">درخواست قابلیت جدید</option>
                      <option value="account">اطلاعات کسب‌وکار</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      اولویت بررسی
                    </label>
                    <select
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value as TicketPriority)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="normal">عادی</option>
                      <option value="urgent">فوری</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    شرح درخواست یا پیام شما
                  </label>
                  <textarea
                    rows={3}
                    value={ticketMessage}
                    onChange={(e) => {
                      setTicketMessage(e.target.value);
                      if (ticketError) setTicketError(null);
                    }}
                    placeholder="جزئیات درخواست یا مشکل خود را بنویسید..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer ${TOPIC_STYLES.teal.solidBg}`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال تیکت به تیم پشتیبانی</span>
                </button>
              </form>

              <div className="space-y-4">
                {tenantTickets.length === 0 ? (
                  <div className="kk-surface rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    هنوز تیکتی برای این کسب‌وکار ثبت نکرده‌اید. از فرم بالا اولین پیام خود را ارسال کنید.
                  </div>
                ) : (
                  tenantTickets.map((ticket) => {
                    const statusMeta = getTicketStatusMeta(ticket.status);
                    const priorityMeta = getTicketPriorityMeta(ticket.priority);
                    const replyDraft = replyByTicket[ticket.id] ?? '';
                    return (
                      <div
                        key={ticket.id}
                        className="kk-surface rounded-2xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3.5">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono-num text-xs font-bold text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800">
                                {ticket.ticketCode}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${statusMeta.badgeClass}`}>
                                {statusMeta.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${priorityMeta.badgeClass}`}>
                                اولویت {priorityMeta.label}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                · {getTicketCategoryLabel(ticket.category)}
                              </span>
                            </div>
                            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                              {ticket.subject}
                            </h2>
                          </div>

                          {ticket.status !== 'closed' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTicketStatus(ticket.id, 'closed')}
                              className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500/60 cursor-pointer"
                            >
                              بستن تیکت
                            </button>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          {ticket.replies.map((reply) => {
                            const isAdmin = reply.senderRole === 'admin';
                            return (
                              <div
                                key={reply.id}
                                className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                                  isAdmin
                                    ? 'border-emerald-600/35 dark:border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                                    : 'kk-box-sub'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-bold ${
                                      isAdmin
                                        ? 'text-emerald-800 dark:text-emerald-300'
                                        : 'text-slate-900 dark:text-slate-100'
                                    }`}
                                  >
                                    {reply.senderName} {isAdmin ? '(تیم کی خالیه)' : '(شما)'}
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-num">
                                    {formatJalaliDate(reply.createdAt.slice(0, 10))}
                                  </span>
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-6">
                                  {reply.message}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {ticket.status !== 'closed' && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <input
                              type="text"
                              value={replyDraft}
                              onChange={(e) =>
                                setReplyByTicket((prev) => ({
                                  ...prev,
                                  [ticket.id]: e.target.value,
                                }))
                              }
                              placeholder="پاسخ یا توضیح تکمیلی خود را بنویسید..."
                              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (validateTicketReply(replyDraft)) return;
                                if (onReplyTicket(ticket.id, replyDraft)) {
                                  setReplyByTicket((prev) => ({ ...prev, [ticket.id]: '' }));
                                }
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0 ${TOPIC_STYLES.indigo.softBox}`}
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>ارسال پاسخ</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
          {tab === 'contact' && currentDraft && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConfirmDialog({
                  title: 'ذخیره راه‌های ارتباطی کسب‌وکار',
                  message:
                    'شماره تماس، اینستاگرام و کانال‌های پیام‌رسان در سربرگ صفحه و دکمه شناور ارتباط با کسب‌وکار نمایش داده می‌شوند. تایید می‌کنید؟',
                  confirmLabel: 'ذخیره راه‌های ارتباطی',
                  onConfirm: () => onUpdateTenantProfile(currentDraft),
                });
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
            >
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت راه‌های ارتباطی کسب‌وکار
                </h1>
                <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
                  تمامی شماره‌ها و شبکه‌های اجتماعی ثبت‌شده در این بخش، فقط برای همین کسب‌وکار در سربرگ پروفایل و دکمه شناور پایین صفحه نمایش داده می‌شوند.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    شماره تماس مستقیم
                  </label>
                  <input
                    type="text"
                    value={currentDraft.phone}
                    dir="ltr"
                    onChange={(e) => setProfileDraft({ ...currentDraft, phone: e.target.value })}
                    placeholder="021-88991122"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    برای دکمه تماس سریع در صفحه کسب‌وکار و منوی شناور استفاده می‌شود.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    آیدی یا لینک اینستاگرام
                  </label>
                  <input
                    type="text"
                    value={currentDraft.instagram ?? ''}
                    dir="ltr"
                    onChange={(e) =>
                      setProfileDraft({ ...currentDraft, instagram: e.target.value })
                    }
                    placeholder="@salon.ziba"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    فقط نام کاربری یا لینک کامل صفحه اینستاگرام مجموعه را وارد کنید.
                  </span>
                </div>
              </div>

              {/* Custom Communication Channels (Eitaa, Rubika, WhatsApp, etc.) */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Phone className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    پیام‌رسان‌ها و کانال‌های ارتباطی دلخواه
                  </span>
                  <FieldInfoPopover
                    title="پیام‌رسان‌ها و لینک‌های ارتباطی"
                    description="ایتا، روبیکا، واتس‌اپ، تلگرام یا هر لینک ارتباطی دیگر را اضافه کنید تا مشتری مستقیماً با مجموعه شما در ارتباط باشد."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={newChannelPlatform}
                    onChange={(e) => {
                      const plat = e.target.value as any;
                      setNewChannelPlatform(plat);
                      if (!newChannelLabel) {
                        const labels: Record<string, string> = {
                          eitaa: 'ایتا',
                          rubika: 'روبیکا',
                          whatsapp: 'واتس‌اپ',
                          telegram: 'تلگرام',
                          instagram: 'اینستاگرام',
                          custom: 'کانال ارتباطی',
                        };
                        setNewChannelLabel(labels[plat] || '');
                      }
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="eitaa">ایتا</option>
                    <option value="rubika">روبیکا</option>
                    <option value="whatsapp">واتس‌اپ</option>
                    <option value="telegram">تلگرام</option>
                    <option value="instagram">اینستاگرام</option>
                    <option value="custom">سایر / سفارشی</option>
                  </select>
                  <input
                    type="text"
                    value={newChannelLabel}
                    onChange={(e) => setNewChannelLabel(e.target.value)}
                    placeholder="عنوان (مثلاً پشتیبانی ایتا)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newChannelUrl}
                      onChange={(e) => setNewChannelUrl(e.target.value)}
                      placeholder="لینک (https://...)"
                      dir="ltr"
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newChannelLabel.trim() || !newChannelUrl.trim()) return;
                        const existing = currentDraft.customChannels ?? [];
                        const next = [
                          ...existing,
                          {
                            id: `ch-${Date.now()}`,
                            platform: newChannelPlatform,
                            label: newChannelLabel.trim(),
                            url: newChannelUrl.trim(),
                          },
                        ];
                        setProfileDraft({ ...currentDraft, customChannels: next });
                        setNewChannelLabel('');
                        setNewChannelUrl('');
                      }}
                      className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      افزودن
                    </button>
                  </div>
                </div>

                {Array.isArray(currentDraft.customChannels) && currentDraft.customChannels.length > 0 ? (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 pt-2">
                    {currentDraft.customChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-bold text-slate-900 dark:text-slate-100">{ch.label}</span>
                          <span className="text-slate-500 dark:text-slate-400 mx-2">·</span>
                          <span className="font-mono-num text-teal-700 dark:text-blue-300" dir="ltr">
                            {ch.url}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = (currentDraft.customChannels ?? []).filter(
                              (c) => c.id !== ch.id,
                            );
                            setProfileDraft({ ...currentDraft, customChannels: next });
                          }}
                          className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 dark:text-rose-400 p-1 cursor-pointer shrink-0 font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    هنوز پیام‌رسان یا کانال ارتباطی اضافه‌ای ثبت نشده است.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  پس از افزودن یا حذف هر مورد، برای اعمال روی صفحه عمومی دکمه ذخیره را بزنید.
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer shrink-0 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>ذخیره راه‌های ارتباطی</span>
                </button>
              </div>
            </form>
          )}
          {tab === 'qr' && (
            <TenantQrPosterCard
              tenant={activeTenant}
              categoryName={activeCategoryName}
              fallbackPreset={activeCategoryObj?.themePreset}
              isFeatureEnabled={canUseQrPoster}
              onUpgradePlan={onGoToPlans}
            />
          )}
        </div>
      </div>
      {/* Manual Customer Booking Modal Portal */}
      {manualBookingOpen && onCreateManualAppointment && typeof document !== 'undefined' && (() => {
        const selectedSvc = tenantServices.find((s) => s.id === manualServiceId) ?? tenantServices[0];
        const selectedRes = tenantResources.find((r) => r.id === manualResourceId) ?? tenantResources[0];
        const effectiveService: ServiceItem = selectedSvc ?? {
          id: `manual-svc-${selectedRes?.id ?? 'default'}`,
          tenantId: activeTenant.id,
          name: selectedRes?.name ?? `رزرو ${activeTenant.name}`,
          description: 'ثبت نوبت دستی توسط مدیر مجموعه',
          durationMinutes: selectedRes?.durationMinutes ?? activeTenant.slotIntervalMinutes ?? 60,
          price: selectedRes?.price ?? 0,
          isActive: true,
        };
        const manualSlots = generateAvailableSlots({
          tenant: activeTenant,
          date: manualDate || todayIso,
          durationMinutes: effectiveService.durationMinutes,
          appointments: db.appointments,
          resources: db.resources,
          resourceId: selectedRes?.id,
          serviceId: selectedSvc?.id,
        }).filter((s) => s.available);

        const knownCustomersMap = new Map<string, { name: string; phone: string }>();
        (db.customerCrm ?? [])
          .filter((c) => c.tenantId === activeTenant.id)
          .forEach((c) => {
            if (c.phone && !knownCustomersMap.has(c.phone)) {
              knownCustomersMap.set(c.phone, { name: c.name || c.phone, phone: c.phone });
            }
          });
        tenantAppointments.forEach((a) => {
          if (a.customerPhone && !knownCustomersMap.has(a.customerPhone)) {
            knownCustomersMap.set(a.customerPhone, { name: a.customerName, phone: a.customerPhone });
          }
        });
        const allKnownCustomers = Array.from(knownCustomersMap.values());
        const normalizedManualQ = manualCustSearch.trim().toLowerCase();
        const filteredKnownCustomers = normalizedManualQ
          ? allKnownCustomers.filter(
              (kc) =>
                kc.name.toLowerCase().includes(normalizedManualQ) ||
                kc.phone.toLowerCase().includes(normalizedManualQ),
            )
          : allKnownCustomers;

        const wizardSteps: { step: 1 | 2 | 3 | 4; label: string }[] = [
          { step: 1, label: 'مشتری' },
          { step: 2, label: terms.itemSingular },
          { step: 3, label: 'زمان' },
          { step: 4, label: 'تایید' },
        ];

        const goNextStep = () => {
          setManualError(null);
          if (manualStep === 1) {
            if (manualCustName.trim().length < 2) {
              setManualError('لطفاً نام مشتری را وارد کنید یا از لیست مشتریان قبلی انتخاب کنید.');
              return;
            }
            if (manualCustPhone.trim().replace(/[^\d]/g, '').length < 10) {
              setManualError('لطفاً شماره موبایل معتبر وارد کنید.');
              return;
            }
            setManualStep(2);
            return;
          }
          if (manualStep === 2) {
            setManualStep(3);
            return;
          }
          if (manualStep === 3) {
            if (!manualSlot) {
              setManualError('لطفاً یکی از ساعت‌های آزاد را انتخاب کنید.');
              return;
            }
            setManualStep(4);
          }
        };

        return createPortal(
          <div
            className="kk-modal-backdrop fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => {
              playUiSound('close');
              setManualBookingOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="ثبت نوبت دستی برای مشتری"
          >
            <div
              className="relative kk-sheet-slide-up sm:kk-modal-pop kk-popup-halo w-full max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <span aria-hidden="true" className="kk-popup-aura-ring" />
              <div className="kk-popup-inner-stagger flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" aria-hidden="true" />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                      ثبت نوبت دستی (مرحله {toPersianDigits(manualStep)} از ۴)
                    </h2>
                    <FieldInfoPopover
                      title="ثبت نوبت دستی"
                      description="مشتری حضوری یا تلفنی را گام‌به‌گام روی تقویم ثبت کنید."
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setManualBookingOpen(false)}
                    aria-label="بستن پنجره"
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {wizardSteps.map((ws) => {
                    const done = manualStep > ws.step;
                    const active = manualStep === ws.step;
                    return (
                      <button
                        key={ws.step}
                        type="button"
                        onClick={() => {
                          if (ws.step <= manualStep) {
                            setManualError(null);
                            setManualStep(ws.step);
                          }
                        }}
                        className="flex flex-col items-center gap-1.5 text-center cursor-pointer disabled:cursor-default"
                        disabled={ws.step > manualStep}
                      >
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-transform duration-300 origin-right ${
                              done || active
                                ? 'bg-teal-700 dark:bg-teal-400 scale-x-100'
                                : 'scale-x-0'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-bold flex items-center gap-1 ${
                            active
                              ? 'text-teal-700 dark:text-teal-300'
                              : done
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-500'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                          <span>{toPersianDigits(ws.step)}. {ws.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 1: Customer */}
              {manualStep === 1 && (
                <div className="space-y-4">
                  {allKnownCustomers.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>انتخاب سریع از مشتریان قبلی ({toPersianDigits(allKnownCustomers.length)})</span>
                        {manualCustSearch && (
                          <button
                            type="button"
                            onClick={() => setManualCustSearch('')}
                            className="text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                          >
                            پاک کردن
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={manualCustSearch}
                          onChange={(e) => setManualCustSearch(e.target.value)}
                          placeholder="جستجوی نام یا موبایل مشتری قبلی..."
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                      {filteredKnownCustomers.length === 0 ? (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 text-center py-1.5">
                          مشتری با این مشخصات یافت نشد؛ اطلاعات را پایین وارد کنید.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto kk-scrollbar-none">
                          {filteredKnownCustomers.map((kc) => (
                            <button
                              key={kc.phone}
                              type="button"
                              onClick={() => {
                                setManualCustName(kc.name);
                                setManualCustPhone(kc.phone);
                                setManualError(null);
                              }}
                              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                                manualCustPhone === kc.phone
                                  ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-600'
                              }`}
                            >
                              <span>{kc.name}</span>
                              <span className="font-mono-num text-[10px] opacity-75" dir="ltr">
                                {kc.phone}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        نام مشتری
                      </label>
                      <input
                        type="text"
                        value={manualCustName}
                        onChange={(e) => {
                          setManualCustName(e.target.value);
                          setManualError(null);
                        }}
                        placeholder="مثال: علی رضایی"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        شماره موبایل مشتری
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        dir="ltr"
                        value={manualCustPhone}
                        onChange={(e) => {
                          setManualCustPhone(e.target.value);
                          setManualError(null);
                        }}
                        placeholder="09120000000"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Service & Resource */}
              {manualStep === 2 && (
                <div className="space-y-4">
                  {tenantServices.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        انتخاب {terms.itemSingular}
                      </label>
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-52 overflow-y-auto">
                        {tenantServices.map((s) => {
                          const active = selectedSvc?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setManualServiceId(s.id);
                                setManualSlot(null);
                              }}
                              className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                                active
                                  ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-bold">{s.name}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  {toPersianDigits(s.durationMinutes)} دقیقه
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs font-bold tabular-nums">
                                  {formatPersianPrice(s.price)}
                                </span>
                                {active && <Check className="w-4 h-4 text-teal-700 dark:text-teal-400" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {tenantResources.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        متخصص / میز / فضا (اختیاری)
                      </label>
                      <select
                        value={selectedRes?.id ?? ''}
                        onChange={(e) => {
                          setManualResourceId(e.target.value);
                          setManualSlot(null);
                        }}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value="">انتخاب خودکار اولین ظرفیت آزاد</option>
                        {tenantResources.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Date & Slot */}
              {manualStep === 3 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        تاریخ نوبت
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowManualCalendar((v) => !v)}
                        className="text-[11px] font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        {showManualCalendar ? 'بستن تقویم کامل' : 'انتخاب از تقویم شمسی'}
                      </button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1 kk-no-scrollbar">
                      {upcomingDates.slice(0, 7).map((d) => (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            setManualDate(d.iso);
                            setManualSlot(null);
                          }}
                          className={`flex flex-col items-center rounded-xl border px-3 py-2 min-w-[68px] shrink-0 text-xs cursor-pointer ${
                            manualDate === d.iso
                              ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950 font-bold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="text-[10px]">{d.weekdayLabel}</span>
                          <span className="tabular-nums">{d.shortDateLabel}</span>
                        </button>
                      ))}
                    </div>
                    {showManualCalendar && (
                      <PersianCalendarPicker
                        selectedDate={manualDate}
                        onSelectDate={(iso) => {
                          setManualDate(iso);
                          setManualSlot(null);
                          setShowManualCalendar(false);
                        }}
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      ساعت‌های آزاد در {formatJalaliDate(manualDate || todayIso)}
                    </label>
                    {manualSlots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                        ساعت خالی برای این روز موجود نیست.
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto">
                        {manualSlots.map((slot) => {
                          const active = manualSlot?.startTime === slot.startTime;
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              onClick={() => {
                                setManualSlot({ startTime: slot.startTime, endTime: slot.endTime });
                                setManualError(null);
                              }}
                              className={`rounded-xl border py-2 text-xs font-mono-num font-bold cursor-pointer ${
                                active
                                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600/60'
                              }`}
                            >
                              {toPersianDigits(slot.startTime)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 4: Summary, Note & Confirm */}
              {manualStep === 4 && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">مشتری</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {manualCustName} ({toPersianDigits(manualCustPhone)})
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">{terms.itemSingular}</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {effectiveService.name}
                      </span>
                    </div>
                    {selectedRes && (
                      <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">متخصص / فضا</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {selectedRes.name}
                        </span>
                      </div>
                    )}
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">تاریخ و ساعت</span>
                      <span className="font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                        {formatJalaliDate(manualDate || todayIso)} · {toPersianDigits(manualSlot?.startTime ?? '')} تا {toPersianDigits(manualSlot?.endTime ?? '')}
                      </span>
                    </div>
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">مبلغ</span>
                      <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatPersianPrice(effectiveService.price)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      یادداشت پذیرش (اختیاری)
                    </label>
                    <input
                      type="text"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      placeholder="توضیح یا درخواست ویژه مشتری..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {manualError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
                >
                  {manualError}
                </div>
              )}

              {/* Step navigation footer */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                {manualStep > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualError(null);
                      setManualStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1));
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>مرحله قبل</span>
                  </button>
                )}

                {manualStep < 4 ? (
                  <button
                    type="button"
                    onClick={goNextStep}
                    className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>ادامه به مرحله {toPersianDigits(manualStep + 1)}</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!manualSlot) {
                        setManualStep(3);
                        setManualError('لطفاً یکی از ساعت‌های آزاد را انتخاب کنید.');
                        return;
                      }
                      const created = onCreateManualAppointment({
                        tenantId: activeTenant.id,
                        service: effectiveService,
                        date: manualDate || todayIso,
                        startTime: manualSlot.startTime,
                        endTime: manualSlot.endTime,
                        resourceId: selectedRes?.id,
                        resourceName: selectedRes?.name,
                        staffName: selectedRes?.name,
                        note: manualNote.trim() || undefined,
                        paidOnline: false,
                        manualCustomer: {
                          customerName: manualCustName.trim(),
                          customerPhone: manualCustPhone.trim(),
                          isManualByManager: true,
                        },
                      });
                      if (created) {
                        playUiSound('booking-confirm', { force: true });
                        setManualBookingOpen(false);
                        setManualStep(1);
                      } else {
                        playUiSound('error');
                        setManualError('ثبت نوبت انجام نشد؛ ظرفیت ساعت انتخابی را بررسی کنید.');
                      }
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>تایید و ثبت نهایی نوبت</span>
                  </button>
                )}
              </div>
              </div>
            </div>
          </div>,
          document.body,
        );
      })()}

      {/* Booking Detail & Direct Messaging Popup Modal */}
      {selectedApptModal && typeof document !== 'undefined' && (() => {
        const appt = selectedApptModal;
        const sMeta = getAppointmentStatusMeta(appt.status);
        const pMeta = getPaymentStatusMeta(appt.paymentStatus);
        const unitLabel = terms.isCafeOrRestaurant
          ? 'میز'
          : terms.isGameNet
            ? 'سیستم'
            : 'متخصص / فضا';
        const threadLogs = db.notifications
          .filter((n) => n.appointmentId === appt.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const quickTemplates = [
          'لطفاً ۱۰ دقیقه زودتر تشریف بیاورید.',
          'رزرو شما تایید شد، منتظر شما هستیم.',
          'برای هماهنگی لطفاً تماس بگیرید.',
        ];

        return createPortal(
          <div
            className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs kk-modal-backdrop"
            onClick={() => {
              playUiSound('close');
              setSelectedApptModalId(null);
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
                    <h2 className="text-base font-extrabold text-slate-950 dark:text-slate-50 truncate">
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
                  onClick={() => setSelectedApptModalId(null)}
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
                </div>
              </div>

              {/* Actions bar */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`تغییر وضعیت ${appt.customerName}`}
                  value={appt.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as AppointmentStatus;
                    const nextMeta = getAppointmentStatusMeta(nextStatus);
                    setConfirmDialog({
                      title: `تایید تغییر وضعیت ${terms.noun}`,
                      message: `وضعیت ${terms.noun} «${appt.trackingCode}» به «${nextMeta.label}» تغییر کند؟`,
                      confirmLabel: 'ثبت وضعیت جدید',
                      tone: nextStatus === 'cancelled' ? 'danger' : 'default',
                      onConfirm: () => onUpdateAppointmentStatus(appt.id, nextStatus),
                    });
                  }}
                  className="flex-1 min-w-[140px] min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  <option value="pending">در انتظار تایید</option>
                  <option value="confirmed">تایید شده</option>
                  <option value="completed">تکمیل شده</option>
                  <option value="no_show">عدم حضور</option>
                  <option value="cancelled">لغو شده</option>
                </select>
                {onRescheduleAppointment &&
                  appt.status !== 'cancelled' &&
                  appt.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedApptModalId(null);
                        setRescheduleTarget(appt);
                        setRescheduleDate(
                          upcomingDates.some((d) => d.iso === appt.date)
                            ? appt.date
                            : upcomingDates[0]?.iso ?? appt.date,
                        );
                        setRescheduleSlot(null);
                      }}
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
                  onClick={() => {
                    setSelectedApptModalId(null);
                    setCrmJumpPhone({ phone: appt.customerPhone, nonce: Date.now() });
                    setTab('customers');
                  }}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                >
                  پرونده مشتری
                </button>
              </div>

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
                      placeholder="پیام خود درباره این رزرو را بنویسید..."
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
                  onClick={() => setSelectedApptModalId(null)}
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

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
}
