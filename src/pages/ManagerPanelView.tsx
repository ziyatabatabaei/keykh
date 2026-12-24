import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  CalendarPlus,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LifeBuoy,
  Lock,
  Palette,
  Phone,
  Plus,
  QrCode,
  Send,
  Settings,
  Trash2,
  Upload,
  Check,
  X,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  BookingResource,
  DateScheduleOverride,
  KeyKhalieDatabase,
  ResourceKind,
  SeatingZone,
  ServiceItem,
  Tenant,
  ThemePresetId,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  User,
  WorkingDay,
} from '@/src/types/contracts';
import { getCategoryTerms } from '@/src/lib/terminology';
import { PersianCalendarPicker } from '@/src/components/PersianCalendarPicker';
import { Time24Select } from '@/src/components/Time24Select';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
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
  getTodayIso,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta, getPaymentStatusMeta } from '@/src/lib/statusLabels';
import { GENERATED_IMAGES } from '@/src/data/seed';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { TenantQrPosterCard } from '@/src/components/TenantQrPosterCard';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { ProfileLayoutBuilder } from '@/src/components/ProfileLayoutBuilder';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';

export type ManagerTab =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'hours'
  | 'gallery'
  | 'profile'
  | 'contact'
  | 'qr'
  | 'tickets';

interface ManagerPanelViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  requestedTab?: { tab: ManagerTab; nonce: number } | null;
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
    payload: { title: string; caption: string; imageUrl: string },
  ) => void;
  onToggleGalleryVisibility: (id: string) => void;
  onDeleteGalleryItem: (id: string) => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onCreateTicket: (payload: {
    tenantId: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    message: string;
  }) => boolean;
  onReplyTicket: (ticketId: string, message: string) => boolean;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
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
  onAddService,
  onUpdateService,
  onDeleteService,
  onUpdateWorkingDays,
  onSaveResource,
  onDeleteResource,
  onReplaceZoneTables,
  onAddGalleryItem,
  onToggleGalleryVisibility,
  onDeleteGalleryItem,
  onUpdateTenantProfile,
  onCreateTicket,
  onReplyTicket,
  onUpdateTicketStatus,
}: ManagerPanelViewProps) {
  const [tab, setTab] = useState<ManagerTab>(requestedTab?.tab ?? 'overview');
  const [adminPreviewTenantId, setAdminPreviewTenantId] = useState<string>(
    db.tenants[0]?.id ?? '',
  );
  const [apptFilter, setApptFilter] = useState<'all' | AppointmentStatus>('all');
  const [apptSearch, setApptSearch] = useState('');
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
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);

  // Resource & schedule controls state
  const [resName, setResName] = useState('');
  const [resKind, setResKind] = useState<ResourceKind>('staff');
  const [resCapacity, setResCapacity] = useState('1');
  const [resZone, setResZone] = useState<SeatingZone | ''>('');
  const [resSeats, setResSeats] = useState('2');
  const [resTableCode, setResTableCode] = useState('');
  const [editingResId, setEditingResId] = useState<string | null>(null);
  const [indoorGenCount, setIndoorGenCount] = useState('4');
  const [indoorGenSeats, setIndoorGenSeats] = useState('4');
  const [outdoorGenCount, setOutdoorGenCount] = useState('2');
  const [outdoorGenSeats, setOutdoorGenSeats] = useState('2');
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
  const [galImage, setGalImage] = useState<string>(GENERATED_IMAGES.barber);
  const [galleryImageError, setGalleryImageError] = useState<string | null>(null);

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
    }
  }, [requestedTab]);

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

  const [profileDraft, setProfileDraft] = useState<Tenant | null>(null);
  const [profileImageError, setProfileImageError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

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
    const tenantRes = (db.resources ?? []).filter((r) => r.tenantId === activeTenant.id && r.kind === 'table');
    const inTables = tenantRes.filter((r) => (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === 'indoor');
    const outTables = tenantRes.filter((r) => r.zone === 'outdoor');
    setIndoorGenCount(String(inTables.length > 0 ? inTables.length : 4));
    setIndoorGenSeats(String(inTables[0]?.seats ?? 4));
    setOutdoorGenCount(String(outTables.length > 0 ? outTables.length : 2));
    setOutdoorGenSeats(String(outTables[0]?.seats ?? 2));
    setHoursDirty(false);
  }, [activeTenant?.id]);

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
  const todayBookingsCount = tenantAppointments.filter(
    (a) => a.date === todayIso && a.status !== 'cancelled',
  ).length;
  const confirmedCount = tenantAppointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'completed',
  ).length;
  const demoRevenue = tenantAppointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + a.price, 0);

  const filteredAppts = tenantAppointments.filter((a) => {
    if (apptFilter !== 'all' && a.status !== apptFilter) return false;
    const q = apptSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.customerName.toLowerCase().includes(q) ||
      a.customerPhone.includes(q) ||
      a.trackingCode.toLowerCase().includes(q) ||
      a.serviceName.toLowerCase().includes(q)
    );
  });

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    const duration = Math.max(15, Math.min(720, parseInt(svcDuration, 10) || 45));
    const price = Math.max(0, parseInt(svcPrice, 10) || 0);
    const durationNoteClean = svcDurationNote.trim() || undefined;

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
        isActive: true,
      });
    }
    setSvcName('');
    setSvcDesc('');
    setSvcDuration('45');
    setSvcDurationNote('');
    setSvcPrice('350000');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGalleryImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: activeTenant.id,
        kind: 'gallery',
        altText: galTitle.trim() || activeTenant.name,
      });
      setGalImage(uploaded.url);
    } catch (err) {
      setGalleryImageError(err instanceof Error ? err.message : 'آپلود تصویر گالری انجام نشد.');
    }
  };

  const handleAddGallery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usage.canAddGallery || !galTitle.trim() || !galImage) return;
    onAddGalleryItem(activeTenant.id, {
      title: galTitle.trim(),
      caption: galCaption.trim() || 'نمونه‌کار ثبت‌شده در پروفایل',
      imageUrl: galImage,
    });
    setGalTitle('');
    setGalCaption('');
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

  const handleSaveResourceForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveResource || resName.trim().length < 2) return;
    const cap = Math.max(1, Math.min(50, parseInt(resCapacity, 10) || 1));
    const seatsNum = Math.max(1, Math.min(20, parseInt(resSeats, 10) || cap));
    const existing = editingResId
      ? tenantResources.find((r) => r.id === editingResId)
      : undefined;
    onSaveResource(activeTenant.id, {
      ...(editingResId ? { id: editingResId } : {}),
      name: resName.trim(),
      kind: resKind,
      capacity: cap,
      zone: resKind === 'table' || terms.isCafeOrRestaurant ? (resZone || 'indoor') : undefined,
      seats: resKind === 'table' || terms.isCafeOrRestaurant ? seatsNum : undefined,
      tableCode:
        resKind === 'table' || terms.isCafeOrRestaurant
          ? resTableCode.trim() || undefined
          : undefined,
      isActive: existing ? existing.isActive : true,
    });
    setEditingResId(null);
    setResName('');
    setResKind(terms.isCafeOrRestaurant ? 'table' : 'staff');
    setResCapacity('1');
    setResZone('');
    setResSeats('2');
    setResTableCode('');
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

  const navItems: { id: ManagerTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'خلاصه و سهمیه', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'appointments', label: terms.nounPlural, icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'services', label: terms.serviceLabel, icon: <Layers className="w-4 h-4" /> },
    { id: 'hours', label: 'ساعات کاری و تقویم', icon: <Clock className="w-4 h-4" /> },
    { id: 'gallery', label: 'گالری و نمونه‌کار', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'profile', label: 'ظاهر و پروفایل', icon: <Settings className="w-4 h-4" /> },
    { id: 'contact', label: 'راه‌های ارتباطی', icon: <Phone className="w-4 h-4" /> },
    { id: 'qr', label: 'کد QR و پوستر', icon: <QrCode className="w-4 h-4" /> },
    {
      id: 'tickets',
      label: 'تیکت و پشتیبانی',
      icon: <LifeBuoy className="w-4 h-4" />,
      badge: openTicketsCount > 0 ? openTicketsCount : undefined,
    },
  ];

  const presetGalleryChoices = [
    { label: 'آرایشگاه', url: GENERATED_IMAGES.barber },
    { label: 'سالن زیبایی', url: GENERATED_IMAGES.beauty },
    { label: 'گیم‌نت', url: GENERATED_IMAGES.gamenet },
    { label: 'تعمیرگاه', url: GENERATED_IMAGES.mechanic },
    { label: 'کافه', url: GENERATED_IMAGES.cafe },
    { label: 'سالن پذیرش', url: GENERATED_IMAGES.heroStudio },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
              <div className="text-[11px] text-slate-500 font-mono-num">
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

            <nav className="flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto lg:overflow-visible snap-x snap-mandatory kk-scrollbar-none pb-1 lg:pb-0 pt-2 border-t border-slate-100 dark:border-slate-800">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[44px] shrink-0 lg:w-full snap-start whitespace-nowrap flex items-center justify-between gap-2 rounded-xl lg:rounded-lg px-3.5 lg:px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    tab === item.id
                      ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-50 lg:bg-transparent dark:bg-slate-800/60 lg:dark:bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 lg:gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                        tab === item.id
                          ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                          : TOPIC_STYLES.teal.numberBox
                      }`}
                    >
                      {toPersianDigits(item.badge)}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main workspace content */}
        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  نمای کلی مدیریت «{activeTenant.name}»
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  روی هر کارت بزنید تا مستقیم به بخش مدیریت همان مورد بروید.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setTab('appointments')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">نوبت‌های امروز</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits(todayBookingsCount)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">مشاهده تقویم ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('appointments')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">نوبت‌های تایید/تکمیل</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits(confirmedCount)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">مدیریت نوبت ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('services')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">خدمات ثبت‌شده</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits(usage.servicesUsed)} / {formatLimitValue(usage.limits.maxServices)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">ویرایش خدمات ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => (canSeeAnalytics ? setTab('appointments') : onGoToPlans())}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">درآمد ثبت‌شده</div>
                  {canSeeAnalytics ? (
                    <>
                      <div className="text-base sm:text-lg font-extrabold text-teal-700 dark:text-teal-400 tabular-nums truncate">
                        {formatPersianPrice(demoRevenue)}
                      </div>
                      <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">جزئیات نوبت ←</div>
                    </>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Lock className="w-3.5 h-3.5" />
                      <span>ارتقای پلن ←</span>
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('gallery')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">تصاویر گالری</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits(usage.galleryUsed)} / {formatLimitValue(usage.limits.maxGalleryItems)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">مدیریت گالری ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('hours')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">منابع / پرسنل فعال</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits(tenantResources.filter((r) => r.isActive).length)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">ساعات و ظرفیت ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('profile')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">ظاهر و رنگ برند</div>
                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2 pt-1">
                    <span
                      className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                      style={{
                        backgroundColor:
                          isValidHexColor(activeTenant.accentOverride)
                            ? activeTenant.accentOverride
                            : CATEGORY_THEMES[activeTenant.themePresetOverride ?? 'neutral'].swatchHex,
                      }}
                    />
                    <span className="truncate">شخصی‌سازی پروفایل</span>
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">رنگ و لوگو ←</div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('tickets')}
                  className="kk-surface kk-card-interactive rounded-xl p-3.5 sm:p-5 text-right hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer space-y-1"
                >
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">تیکت‌های پشتیبانی</div>
                  <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {toPersianDigits((db.tickets ?? []).filter((tk) => tk.tenantId === activeTenant.id && tk.status !== 'closed').length)}
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-blue-400">پیگیری تیکت ←</div>
                </button>
              </div>

              {/* QR Code & Offline Calendar Quick Feature Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setTab('qr')}
                  className="kk-surface kk-card-interactive rounded-xl p-4 text-right flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                      <QrCode className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                        کد QR و پوستر میز پذیرش
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {canUseQrPoster
                          ? 'آماده دانلود PNG/SVG و چاپ روی کانتر'
                          : 'قابل فعال‌سازی با ارتقا به پلن حرفه‌ای'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-teal-700 dark:text-blue-400 shrink-0">
                    {canUseQrPoster ? 'مشاهده ←' : 'ارتقا ←'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => (canUseOfflineCalendar ? setTab('appointments') : onGoToPlans())}
                  className="kk-surface kk-card-interactive rounded-xl p-4 text-right flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.indigo.iconBox}`}>
                      <CalendarPlus className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                        ذخیره آفلاین نوبت در تقویم (.ics)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {canUseOfflineCalendar
                          ? 'فعال برای مشتریان و خروجی نوبت‌ها'
                          : 'قابل فعال‌سازی با ارتقا به پلن حرفه‌ای'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-teal-700 dark:text-blue-400 shrink-0">
                    {canUseOfflineCalendar ? 'نوبت‌ها ←' : 'ارتقا ←'}
                  </span>
                </button>
              </div>

              {/* Plan usage bars */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      مصرف سهمیه پلن «{usage.plan?.name}»
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      سقف‌ها مستقیماً بر اساس تنظیمات پلن در پنل ادمین کل محاسبه می‌شوند.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoToPlans}
                    className="rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    مقایسه و ارتقای پلن
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                  {[
                    {
                      label: 'خدمات',
                      used: usage.servicesUsed,
                      max: usage.limits.maxServices,
                    },
                    {
                      label: 'تصاویر گالری',
                      used: usage.galleryUsed,
                      max: usage.limits.maxGalleryItems,
                    },
                    {
                      label: 'نوبت‌های ماه جاری',
                      used: usage.monthlyBookingsUsed,
                      max: usage.limits.maxMonthlyBookings,
                    },
                  ].map((q, idx) => {
                    const pct =
                      q.max === -1 ? 20 : Math.min(100, Math.round((q.used / Math.max(1, q.max)) * 100));
                    const isFull = q.max !== -1 && q.used >= q.max;
                    return (
                      <div key={q.label} className={`space-y-2 ${idx === 2 ? 'col-span-2 md:col-span-1' : ''}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {q.label}
                          </span>
                          <span
                            className={`font-semibold tabular-nums ${
                              isFull ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {toPersianDigits(q.used)} از {formatLimitValue(q.max)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isFull ? 'bg-rose-500' : 'bg-teal-600 dark:bg-teal-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active feature checklist */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  وضعیت امکانات روی این کسب‌وکار
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {db.featureCatalog.map((feat) => {
                    const enabled = hasFeature(db, activeTenant, feat.key);
                    return (
                      <div
                        key={feat.key}
                        className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 text-xs"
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
              </div>

              {/* Direct Support Ticket Reminder Box */}
              <div className={`kk-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 ${TOPIC_STYLES.teal.cardBorder}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                    <LifeBuoy className="w-5 h-5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      نیاز به راهنمایی، تغییر پلن یا گزارش موردی دارید؟
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      مستقیم برای تیم کی خالیه تیکت ثبت کنید و پاسخ را همین‌جا پیگیری نمایید.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('tickets')}
                  className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${TOPIC_STYLES.teal.solidBg}`}
                >
                  ارسال تیکت پشتیبانی ({toPersianDigits(tenantTickets.length)})
                </button>
              </div>
            </div>
          )}

          {tab === 'appointments' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت نوبت‌های دریافتی
                </h1>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={apptSearch}
                    onChange={(e) => setApptSearch(e.target.value)}
                    placeholder="جستجوی نام، موبایل یا کد..."
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                  />
                  <select
                    value={apptFilter}
                    onChange={(e) => setApptFilter(e.target.value as 'all' | AppointmentStatus)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="pending">در انتظار تایید</option>
                    <option value="confirmed">تایید شده</option>
                    <option value="completed">تکمیل شده</option>
                    <option value="cancelled">لغو شده</option>
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                {filteredAppts.length === 0 ? (
                  <div className="py-12 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    نوبتی با این فیلتر وجود ندارد.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <th className="py-3 px-4">کد</th>
                          <th className="py-3 px-4">مشتری</th>
                          <th className="py-3 px-4">خدمت</th>
                          <th className="py-3 px-4">زمان</th>
                          <th className="py-3 px-4">پرداخت</th>
                          <th className="py-3 px-4">وضعیت</th>
                          <th className="py-3 px-4">تغییر وضعیت</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredAppts.map((appt) => {
                          const sMeta = getAppointmentStatusMeta(appt.status);
                          const pMeta = getPaymentStatusMeta(appt.paymentStatus);
                          return (
                            <tr key={appt.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                              <td className="py-3 px-4 font-mono-num text-xs">{appt.trackingCode}</td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                                  {appt.customerName}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono-num">
                                  {appt.customerPhone}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                                <div>{appt.serviceName}</div>
                                {(appt.resourceName || appt.staffName) && (
                                  <div className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                                    منبع: {appt.resourceName || appt.staffName}
                                  </div>
                                )}
                                {appt.note && (
                                  <div className="text-[11px] text-slate-500 mt-0.5">{appt.note}</div>
                                )}
                              </td>
                              <td className="py-3 px-4 text-xs whitespace-nowrap">
                                <div>{formatJalaliDate(appt.date)}</div>
                                <div className="text-[11px] text-slate-500 font-mono-num">
                                  {appt.startTime} – {appt.endTime}
                                </div>
                              </td>
                              <td className={`py-3 px-4 text-xs whitespace-nowrap ${pMeta.className}`}>
                                {pMeta.label}
                              </td>
                              <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${sMeta.className}`}>
                                {sMeta.label}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap items-center gap-2">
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
                                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                                  >
                                    <option value="pending">در انتظار تایید</option>
                                    <option value="confirmed">تایید شده</option>
                                    <option value="completed">تکمیل شده</option>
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
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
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
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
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

          {tab === 'services' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت خدمات
                </h1>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  استفاده‌شده: {toPersianDigits(usage.servicesUsed)} از {formatLimitValue(usage.limits.maxServices)}
                </span>
              </div>

              {!usage.canAddService && !editingSvcId && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                  <span>
                    سقف تعداد خدمات در پلن «{usage.plan?.name}» پر شده است. برای افزودن خدمت جدید، پلن خود را ارتقا دهید یا یکی از خدمات قبلی را حذف کنید.
                  </span>
                  <button
                    type="button"
                    onClick={onGoToPlans}
                    className="rounded-lg bg-amber-700 text-white px-3.5 py-1.5 font-semibold cursor-pointer"
                  >
                    ارتقای پلن
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSaveService}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingSvcId ? 'ویرایش خدمت انتخاب‌شده' : 'افزودن خدمت جدید'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                  <input
                    type="text"
                    value={svcName}
                    onChange={(e) => setSvcName(e.target.value)}
                    placeholder="نام خدمت"
                    className="col-span-2 sm:col-span-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="number"
                    min={15}
                    max={720}
                    step={15}
                    value={svcDuration}
                    onChange={(e) => setSvcDuration(e.target.value)}
                    placeholder="مدت (دقیقه، تا ۷۲۰)"
                    title="مدت انجام خدمت بر حسب دقیقه (برای خدمات طولانی مثل دکلره یا رنگ مو می‌توانید تا ۷۲۰ دقیقه ثبت کنید)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={svcPrice}
                    onChange={(e) => setSvcPrice(e.target.value)}
                    placeholder="قیمت (تومان)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
                <input
                  type="text"
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  placeholder="توضیح کوتاه خدمت..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیح زمان‌بندی خدمت (اختیاری — برای کارهای طولانی یا متغیر)
                  </label>
                  <input
                    type="text"
                    value={svcDurationNote}
                    onChange={(e) => setSvcDurationNote(e.target.value)}
                    placeholder="مثلاً: بسته به حجم و بلندی مو ممکن است ۳ تا ۵ ساعت زمان ببرد"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    این یادداشت مستقیماً زیر نام خدمت و در پنل {terms.noun} به مشتری نمایش داده می‌شود.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!editingSvcId && !usage.canAddService}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingSvcId ? 'ذخیره ویرایش' : 'ثبت خدمت'}</span>
                  </button>
                  {editingSvcId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSvcId(null);
                        setSvcName('');
                        setSvcDesc('');
                        setSvcDurationNote('');
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      انصراف
                    </button>
                  )}
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {tenantServices.map((svc) => (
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
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSvcId(svc.id);
                          setSvcName(svc.name);
                          setSvcDesc(svc.description);
                          setSvcDuration(String(svc.durationMinutes));
                          setSvcDurationNote(svc.durationNote ?? '');
                          setSvcPrice(String(svc.price));
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDialog({
                            title: 'حذف خدمت',
                            message: `آیا از حذف خدمت «${svc.name}» مطمئن هستید؟`,
                            confirmLabel: 'حذف خدمت',
                            tone: 'danger',
                            onConfirm: () => onDeleteService(svc.id),
                          })
                        }
                        aria-label="حذف خدمت"
                        className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'hours' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      ساعات کاری، زمان استراحت و تعطیلات
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      ساعت شروع، پایان و استراحت هر روز را ویرایش کنید و در پایان روی دکمه «ذخیره ساعات کاری» بزنید.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <label className="text-slate-600 dark:text-slate-300">{terms.slotIntervalLabel}</label>
                      <select
                        value={intervalDraft}
                        onChange={(e) => {
                          setIntervalDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value={15}>هر ۱۵ دقیقه</option>
                        <option value={30}>هر ۳۰ دقیقه</option>
                        <option value={45}>هر ۴۵ دقیقه</option>
                        <option value={60}>هر ۶۰ دقیقه</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-slate-600 dark:text-slate-300">{terms.bufferLabel}</label>
                      <select
                        value={bufferDraft}
                        onChange={(e) => {
                          setBufferDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value={0}>بدون فاصله</option>
                        <option value={5}>۵ دقیقه</option>
                        <option value={10}>۱۰ دقیقه</option>
                        <option value={15}>۱۵ دقیقه</option>
                        <option value={30}>۳۰ دقیقه</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-slate-600 dark:text-slate-300">بازه باز تقویم:</label>
                      <select
                        value={bookingWindowDraft}
                        onChange={(e) => {
                          setBookingWindowDraft(Number(e.target.value));
                          setHoursDirty(true);
                        }}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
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
                      className="rounded-lg border border-teal-700/40 dark:border-blue-400/40 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-teal-800 dark:text-blue-300 hover:opacity-85 cursor-pointer whitespace-nowrap"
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
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      برنامه روزهای خاص (هفته‌ها و ماه پیش رو)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      روی هر روز از تقویم شمسی بزنید تا برای همان تاریخ خاص، ساعت کاری متفاوت، استراحت یا تعطیلی موقت تعریف کنید.
                    </p>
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
                        <span className="text-[11px] text-slate-500">یادداشت برای مشتریان (اختیاری)</span>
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
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {hoursDirty
                      ? 'تغییرات ذخیره‌نشده دارید. برای اعمال روی تقویم رزرو، دکمه ذخیره را بزنید.'
                      : 'همه ساعات کاری با آخرین نسخه ذخیره شده‌اند.'}
                  </span>
                  <div className="flex items-center gap-2">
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

              {/* Multi-resource & capacity management */}
              {onSaveResource && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                      {terms.isCafeOrRestaurant
                        ? 'چیدمان فضا، میزهای داخل و فضای باز'
                        : 'منابع رزرو، پرسنل و ظرفیت همزمان'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {terms.isCafeOrRestaurant
                        ? 'مشخص کنید مجموعه شما دارای فضای بسته و فضای باز است یا خیر، سپس میزها را با تعداد صندلی ثبت کنید تا نقشه گرافیکی به مشتری نمایش داده شود.'
                        : 'برای هر متخصص، میز، اتاق یا سیستم می‌توانید ظرفیت پذیرش همزمان جداگانه تعریف کنید.'}
                    </p>
                  </div>

                  {terms.isCafeOrRestaurant && (() => {
                    const hasIndoor = activeTenant.seatingConfig?.hasIndoor ?? true;
                    const hasOutdoor = activeTenant.seatingConfig?.hasOutdoor ?? false;
                    const indoorTables = tenantResources.filter(
                      (r) => r.kind === 'table' && (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === 'indoor',
                    );
                    const outdoorTables = tenantResources.filter(
                      (r) => r.kind === 'table' && r.zone === 'outdoor',
                    );

                    const renderZoneEditor = (zone: SeatingZone) => {
                      const isOutdoor = zone === 'outdoor';
                      const enabled = isOutdoor ? hasOutdoor : hasIndoor;
                      const zoneTables = isOutdoor ? outdoorTables : indoorTables;
                      const countVal = isOutdoor ? outdoorGenCount : indoorGenCount;
                      const seatsVal = isOutdoor ? outdoorGenSeats : indoorGenSeats;
                      const setCount = isOutdoor ? setOutdoorGenCount : setIndoorGenCount;
                      const setSeats = isOutdoor ? setOutdoorGenSeats : setIndoorGenSeats;
                      const title = isOutdoor ? 'فضای باز (تراس / حیاط)' : 'فضای بسته (سالن داخلی)';
                      const helper = isOutdoor
                        ? 'اگر تراس، روف‌گاردن یا حیاط دارید فعال کنید و تعداد میز و نفر هر میز را مشخص نمایید.'
                        : 'اگر سالن سرپوشیده دارید فعال کنید و تعداد میز و ظرفیت صندلی هر میز را وارد کنید.';

                      return (
                        <div className="py-4 first:pt-2 last:pb-2 space-y-3.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <label className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={enabled}
                                  onChange={(e) =>
                                    onUpdateTenantProfile({
                                      ...activeTenant,
                                      seatingConfig: {
                                        hasIndoor: isOutdoor ? hasIndoor : e.target.checked,
                                        hasOutdoor: isOutdoor ? e.target.checked : hasOutdoor,
                                      },
                                    })
                                  }
                                  className="accent-teal-600 w-4 h-4 cursor-pointer"
                                />
                                <span>{title}</span>
                              </label>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 pr-6">
                                {helper}
                              </p>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                              {enabled
                                ? `${toPersianDigits(zoneTables.length)} میز ثبت‌شده`
                                : 'غیرفعال'}
                            </span>
                          </div>

                          {enabled && (
                            <div className="pr-0 sm:pr-6 space-y-3">
                              {/* Quick Zone Generator: Count + Seats per Table */}
                              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                    تعداد میز در {isOutdoor ? 'فضای باز' : 'فضای بسته'}
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={30}
                                    value={countVal}
                                    onChange={(e) => setCount(e.target.value)}
                                    placeholder="مثلاً ۴"
                                    className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                    تعداد نفر هر میز (پیش‌فرض)
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={seatsVal}
                                    onChange={(e) => setSeats(e.target.value)}
                                    placeholder="مثلاً ۴"
                                    className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const parsedCount = Math.max(
                                      0,
                                      Math.min(30, parseInt(countVal, 10) || 0),
                                    );
                                    const parsedSeats = Math.max(
                                      1,
                                      Math.min(20, parseInt(seatsVal, 10) || 2),
                                    );
                                    if (onReplaceZoneTables) {
                                      onReplaceZoneTables(
                                        activeTenant.id,
                                        zone,
                                        parsedCount,
                                        parsedSeats,
                                      );
                                    }
                                  }}
                                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>اعمال چیدمان این فضا</span>
                                </button>
                              </div>

                              {/* Per-table quick seat count customizer */}
                              {zoneTables.length > 0 && (
                                <div className="pt-2 divide-y divide-slate-200/70 dark:divide-slate-800">
                                  <div className="pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    تنظیم اختصاصی تعداد نفر هر میز (در صورت متفاوت بودن ظرفیت میزها)
                                  </div>
                                  {zoneTables.map((tbl) => (
                                    <div
                                      key={tbl.id}
                                      className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                                          {tbl.tableCode || '—'}
                                        </span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                          {tbl.name}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                                          <span>ظرفیت میز:</span>
                                          <select
                                            aria-label={`تعداد نفر ${tbl.name}`}
                                            value={String(tbl.seats ?? 2)}
                                            onChange={(e) => {
                                              const nextSeats = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 2));
                                              onSaveResource(activeTenant.id, {
                                                id: tbl.id,
                                                name: tbl.name,
                                                kind: tbl.kind,
                                                capacity: tbl.capacity,
                                                serviceIds: tbl.serviceIds,
                                                zone: tbl.zone,
                                                seats: nextSeats,
                                                tableCode: tbl.tableCode,
                                                isActive: tbl.isActive,
                                              });
                                            }}
                                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100 cursor-pointer"
                                          >
                                            {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                                              <option key={n} value={String(n)}>
                                                {toPersianDigits(n)} نفره
                                              </option>
                                            ))}
                                          </select>
                                        </label>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                        {renderZoneEditor('indoor')}
                        {renderZoneEditor('outdoor')}
                      </div>
                    );
                  })()}

                  <form onSubmit={handleSaveResourceForm} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={resName}
                      onChange={(e) => setResName(e.target.value)}
                      placeholder={
                        terms.isCafeOrRestaurant
                          ? 'نام میز (مثلاً میز پنجره ۴ نفره)'
                          : 'نام (مثلاً رادین یا سیستم VIP)'
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <select
                      value={resKind}
                      onChange={(e) => setResKind(e.target.value as ResourceKind)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="staff">متخصص / پرسنل</option>
                      <option value="room">اتاق / کابین</option>
                      <option value="system">سیستم / دستگاه</option>
                      <option value="table">میز / سالن</option>
                      <option value="bay">جایگاه سرویس</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={resCapacity}
                      onChange={(e) => setResCapacity(e.target.value)}
                      placeholder="ظرفیت رزرو همزمان"
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                    />

                    {(resKind === 'table' || terms.isCafeOrRestaurant) && (
                      <>
                        <select
                          value={resZone}
                          onChange={(e) => setResZone(e.target.value as SeatingZone)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                        >
                          <option value="indoor">فضای بسته (سالن داخلی)</option>
                          <option value="outdoor">فضای باز (تراس / حیاط)</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={resSeats}
                          onChange={(e) => setResSeats(e.target.value)}
                          placeholder="تعداد صندلی (مثلاً ۴)"
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                        <input
                          type="text"
                          value={resTableCode}
                          onChange={(e) => setResTableCode(e.target.value)}
                          placeholder="کد میز (مثلاً I1 یا O2)"
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                        />
                      </>
                    )}

                    <div className="sm:col-span-3 flex items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{editingResId ? 'ذخیره ویرایش' : terms.isCafeOrRestaurant ? 'افزودن میز' : 'افزودن منبع رزرو'}</span>
                      </button>
                      {editingResId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingResId(null);
                            setResName('');
                            setResKind(terms.isCafeOrRestaurant ? 'table' : 'staff');
                            setResCapacity('1');
                            setResZone('');
                            setResSeats('2');
                            setResTableCode('');
                          }}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          انصراف
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                    {tenantResources.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                        هنوز منبع مستقلی ثبت نشده و ظرفیت عمومی (۱ نفر همزمان) فعال است.
                      </div>
                    ) : (
                      tenantResources.map((res) => (
                        <div
                          key={res.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {res.tableCode ? `[${res.tableCode}] ` : ''}
                              {res.name}
                              {!res.isActive && (
                                <span className="mr-2 text-rose-600 dark:text-rose-400 font-medium">
                                  (غیرفعال)
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                              ظرفیت همزمان: {toPersianDigits(res.capacity)}
                              {res.zone && ` · ${res.zone === 'outdoor' ? 'فضای باز' : 'فضای بسته'}`}
                              {res.seats ? ` · ${toPersianDigits(res.seats)} نفره` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onSaveResource(activeTenant.id, {
                                  id: res.id,
                                  name: res.name,
                                  kind: res.kind,
                                  capacity: res.capacity,
                                  serviceIds: res.serviceIds,
                                  zone: res.zone,
                                  seats: res.seats,
                                  tableCode: res.tableCode,
                                  isActive: !res.isActive,
                                })
                              }
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              {res.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingResId(res.id);
                                setResName(res.name);
                                setResKind(res.kind);
                                setResCapacity(String(res.capacity));
                                setResZone(res.zone ?? '');
                                setResSeats(String(res.seats ?? res.capacity));
                                setResTableCode(res.tableCode ?? '');
                              }}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-teal-700 dark:text-teal-400 cursor-pointer"
                            >
                              ویرایش
                            </button>
                            {onDeleteResource && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'حذف منبع رزرو',
                                    message: `آیا از حذف «${res.name}» مطمئن هستید؟`,
                                    confirmLabel: 'حذف منبع',
                                    tone: 'danger',
                                    onConfirm: () => onDeleteResource(res.id),
                                  })
                                }
                                aria-label="حذف منبع"
                                className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'gallery' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  گالری و نمونه‌کارها
                </h1>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {toPersianDigits(usage.galleryUsed)} از {formatLimitValue(usage.limits.maxGalleryItems)} تصویر
                </span>
              </div>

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
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      value={galTitle}
                      onChange={(e) => setGalTitle(e.target.value)}
                      placeholder="عنوان تصویر یا نمونه‌کار"
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      value={galCaption}
                      onChange={(e) => setGalCaption(e.target.value)}
                      placeholder="توضیح کوتاه..."
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      انتخاب تصویر آماده یا بارگذاری از سیستم:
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
                        <span>آپلود تصویر</span>
                        <input
                          type="file"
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
                    <span>افزودن به گالری</span>
                  </button>
                </form>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {tenantGallery.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        className={`w-full h-full object-cover ${item.isVisible ? '' : 'opacity-40 grayscale'}`}
                        fallbackLabel={item.title}
                      />
                    </div>
                    <div className="p-4 space-y-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {item.caption}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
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
                              title: 'حذف تصویر گالری',
                              message: `آیا از حذف «${item.title}» از گالری مطمئن هستید؟`,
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
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && currentDraft && (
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
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                              : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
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
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                                active
                                  ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                                  : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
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
                          className="rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors"
                          style={{
                            backgroundColor: previewPalette.bgHex,
                            borderColor: previewPalette.dividerColor,
                          }}
                        >
                          <div className="space-y-0.5">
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
                ذخیره ظاهر و اطلاعات پروفایل
              </button>
            </form>
          )}

          {tab === 'tickets' && (
            <div className="space-y-6">
              <div className="kk-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                    <LifeBuoy className="w-5 h-5" />
                  </span>
                  <div className="space-y-1">
                    <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                      ارسال تیکت و پشتیبانی اختصاصی مدیران
                    </h1>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      هر سوال فنی، درخواست قابلیت جدید یا تغییر پلن دارید مستقیم برای تیم کی خالیه پیام بفرستید.
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${TOPIC_STYLES.teal.numberBox}`}>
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
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      پیام‌رسان‌ها و کانال‌های ارتباطی دلخواه
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ایتا، روبیکا، واتس‌اپ، تلگرام یا هر لینک ارتباطی دیگر را اضافه کنید تا مشتری مستقیماً با مجموعه شما در ارتباط باشد.
                  </p>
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
                          <span className="text-slate-400 mx-2">·</span>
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
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
}
