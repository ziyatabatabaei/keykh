import { lazy, memo, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Building2,
  CalendarDays,
  Check,
  FileEdit,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  ListTree,
  Pencil,
  Plus,
  ShieldCheck,
  Sliders,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BusinessCategory,
  FeatureCatalogItem,
  KeyKhalieDatabase,
  MobileNavIconName,
  NavActionType,
  NavSubMenuItem,
  PlanLimits,
  SiteConfig,
  SubscriptionPlan,
  TicketStatus,
  User,
  UserRole,
} from '@/src/types/contracts';
import { MENU_ICON_OPTIONS } from '@/src/lib/categoryDecor';
import { renderMenuGlyph } from '@/src/components/layout/MobileBottomTabBar';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { createDefaultSiteConfig } from '@/src/data/landingContent';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatLimitValue } from '@/src/lib/access';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

const AdminMenusAndRoadmapEditor = lazy(() =>
  import('@/src/components/admin/AdminMenusAndRoadmapEditor').then((m) => ({
    default: m.AdminMenusAndRoadmapEditor,
  })),
);
const AdminPanelMenusEditor = lazy(() =>
  import('@/src/components/admin/AdminPanelMenusEditor').then((m) => ({
    default: m.AdminPanelMenusEditor,
  })),
);
const AdminCmsTab = lazy(() =>
  import('@/src/components/admin/AdminCmsTab').then((m) => ({
    default: m.AdminCmsTab,
  })),
);
const AdminTenantInsightsModal = lazy(() =>
  import('@/src/components/admin/AdminTenantInsightsModal').then((m) => ({
    default: m.AdminTenantInsightsModal,
  })),
);
const AdminCatalogTab = lazy(() =>
  import('@/src/components/admin/AdminCatalogTab').then((m) => ({
    default: m.AdminCatalogTab,
  })),
);
const AdminCategoriesTab = lazy(() =>
  import('@/src/components/admin/AdminCategoriesTab').then((m) => ({
    default: m.AdminCategoriesTab,
  })),
);
const AdminTicketsTab = lazy(() =>
  import('@/src/components/admin/AdminTicketsTab').then((m) => ({
    default: m.AdminTicketsTab,
  })),
);
const AdminUsersTab = lazy(() =>
  import('@/src/components/admin/AdminUsersTab').then((m) => ({
    default: m.AdminUsersTab,
  })),
);
const AdminTenantsTab = lazy(() =>
  import('@/src/components/admin/AdminTenantsTab').then((m) => ({
    default: m.AdminTenantsTab,
  })),
);
const AdminBranchActionsModal = lazy(() =>
  import('@/src/components/admin/AdminBranchActionsModal').then((m) => ({
    default: m.AdminBranchActionsModal,
  })),
);
const ManagerPersonalBookingsCard = lazy(() => import('@/src/components/manager/ManagerPersonalBookingsCard').then((m) => ({ default: m.ManagerPersonalBookingsCard })));
import { MobilePanelNav } from '@/src/components/layout/MobilePanelNav';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { usePanelSwipe } from '@/src/hooks/usePanelSwipe';
import {
  FormattedPriceInput,
  NumericInput,
} from '@/src/components/ui/ValidatedInputs';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/ui/DataMotionPrimitives';

type AdminTab =
  | 'overview'
  | 'tenants'
  | 'categories'
  | 'catalog'
  | 'plans'
  | 'menus'
  | 'cms'
  | 'users'
  | 'tickets'
  | 'my_bookings';

interface AdminPanelViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  requestedTab?: { tab: AdminTab; nonce: number } | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenTenant: (slug: string) => void;
  onOpenCustomPage: (slug: string) => void;
  onChangeTenantPlan: (tenantId: string, planId: string) => void;
  onToggleTenantActive: (tenantId: string) => void;
  onToggleTenantVerified?: (tenantId: string) => void;
  onUpdateTenantDomainStatus?: (
    tenantId: string,
    status: 'pending_dns' | 'active' | 'unconfigured',
  ) => void;
  onReviewBranchLink?: (childTenantId: string, decision: 'approved' | 'rejected') => void; branchActions?: BranchActionsApi;
  onUpdateTenantOverrides: (
    tenantId: string,
    featureOverrides: Record<string, boolean>,
    limitOverrides: Partial<PlanLimits>,
  ) => void;
  onAddCategory: (cat: Omit<BusinessCategory, 'id'>) => void;
  onUpdateCategory?: (
    catId: string,
    patch: Partial<Omit<BusinessCategory, 'id'>>,
  ) => { error?: string } | void;
  onToggleCategoryActive: (catId: string) => void;
  onUpdateCategoryImage: (catId: string, streetImage: string | undefined) => void;
  onToggleGlobalFeature: (featureKey: string) => void;
  onAddFeatureCatalogItem: (item: FeatureCatalogItem) => void;
  onUpdatePlan: (plan: SubscriptionPlan) => void;
  onCreatePlan?: (plan: SubscriptionPlan) => void;
  onDeletePlan?: (planId: string) => void;
  onAddNavItem: (
    label: string,
    actionType: NavActionType,
    target: string,
    extra?: { iconName?: MobileNavIconName; customIconUrl?: string },
  ) => void;
  onUpdateNavItem: (
    menuId: string,
    patch: {
      label: string;
      actionType: NavActionType;
      target: string;
      iconName?: MobileNavIconName;
      customIconUrl?: string;
    },
  ) => void;
  onToggleNavItem: (menuId: string) => void;
  onDeleteNavItem: (menuId: string) => void;
  onAddSubMenuItem: (menuId: string, sub: Omit<NavSubMenuItem, 'id' | 'isVisible'>) => void;
  onDeleteSubMenuItem: (menuId: string, subId: string) => void;
  onUpdateSiteConfig: (siteConfig: SiteConfig) => void;
  onModerateArticleComment?: (commentId: string, action: 'approved' | 'pending' | 'delete') => void;
  onDeleteReview?: (reviewId: string) => void;
  onMarkContactMessageReviewed: (messageId: string) => void;
  onReplyTicket: (ticketId: string, message: string) => boolean;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  onAdminUpdateUser?: (
    userId: string,
    patch: {
      name: string;
      phone: string;
      email?: string;
      city?: string;
      bio?: string;
      specialtyTitle?: string;
      role: UserRole;
      tenantId?: string;
      isDisabled?: boolean;
      adminNote?: string;
      newPassword?: string;
    },
  ) => Promise<{ error?: string }>;
  onEnterSupportPanel?: (tenantId: string) => void;
  onCancelPersonalAppointment?: (appointmentId: string) => void;
  onLeaveWaitlist?: (waitlistId: string) => void;
  onOpenCustomerPanel?: () => void;
  onActiveTabChange?: (tab: AdminTab) => void;
}

export const AdminPanelView = memo(function AdminPanelView({
  db,
  currentUser,
  requestedTab,
  onOpenAuth,
  onOpenTenant,
  onOpenCustomPage,
  onChangeTenantPlan,
  onToggleTenantActive,
  onToggleTenantVerified,
  onUpdateTenantDomainStatus,
  onReviewBranchLink, branchActions,
  onUpdateTenantOverrides,
  onAddCategory,
  onUpdateCategory,
  onToggleCategoryActive,
  onUpdateCategoryImage,
  onToggleGlobalFeature,
  onAddFeatureCatalogItem,
  onUpdatePlan,
  onCreatePlan,
  onDeletePlan,
  onAddNavItem,
  onUpdateNavItem,
  onToggleNavItem,
  onDeleteNavItem,
  onAddSubMenuItem,
  onDeleteSubMenuItem,
  onUpdateSiteConfig,
  onModerateArticleComment,
  onDeleteReview,
  onMarkContactMessageReviewed,
  onReplyTicket,
  onUpdateTicketStatus,
  onAdminUpdateUser,
  onEnterSupportPanel,
  onCancelPersonalAppointment,
  onLeaveWaitlist,
  onOpenCustomerPanel,
  onActiveTabChange,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>(requestedTab?.tab ?? 'plans');
  const [branchActionsTenantId, setBranchActionsTenantId] = useState<string | null>(null);
  const prevTabRef = useRef<AdminTab>(tab);
  useEffect(() => {
    if (!requestedTab) return;
    setTab(requestedTab.tab);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
  }, [requestedTab]);
  useLayoutEffect(() => {
    onActiveTabChange?.(tab);
    if (prevTabRef.current !== tab) {
      prevTabRef.current = tab;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [tab, onActiveTabChange]);
  const [expandedTenantOverrideId, setExpandedTenantOverrideId] = useState<string | null>(null);
  const [insightsTenantId, setInsightsTenantId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isEditingUserOpen, setIsEditingUserOpen] = useState(false);
  const [isEditingCategoryOpen, setIsEditingCategoryOpen] = useState(false);

  // New Subscription Plan form state
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanPrice, setNewPlanPrice] = useState('490000');
  const [newPlanAudience, setNewPlanAudience] = useState('');
  const [newPlanBadge, setNewPlanBadge] = useState('');
  const [newPlanOrder, setNewPlanOrder] = useState('');
  const [newPlanMaxServices, setNewPlanMaxServices] = useState('20');
  const [newPlanMaxGallery, setNewPlanMaxGallery] = useState('15');
  const [newPlanMaxBookings, setNewPlanMaxBookings] = useState('-1');
  const [newPlanRecommended, setNewPlanRecommended] = useState(false);
  const [newPlanActive, setNewPlanActive] = useState(true);
  const [newPlanHighlights, setNewPlanHighlights] = useState('');
  const [newPlanFeatures, setNewPlanFeatures] = useState<Record<string, boolean>>({});

  // Modular Menu form
  const [newMenuLabel, setNewMenuLabel] = useState('');
  const [newMenuAction, setNewMenuAction] = useState<NavActionType>('view');
  const [newMenuTarget, setNewMenuTarget] = useState('plans');
  const [newMenuIcon, setNewMenuIcon] = useState<MobileNavIconName | ''>('');
  const [newMenuCustomIconUrl, setNewMenuCustomIconUrl] = useState('');
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [editingMenuDraft, setEditingMenuDraft] = useState<{
    label: string;
    actionType: NavActionType;
    target: string;
    iconName: MobileNavIconName | '';
    customIconUrl: string;
  } | null>(null);
  const [subDraftByMenu, setSubDraftByMenu] = useState<
    Record<string, { label: string; description: string; target: string; actionType: NavActionType }>
  >({});

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <ShieldCheck className="w-10 h-10 text-teal-600 dark:text-teal-400 mx-auto" strokeWidth={1.5} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            پنل مدیر اصلی پلتفرم (ادمین کل)
          </h1>
          <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
            این بخش مستقل از پنل مدیر کسب‌وکارهاست. برای مدیریت پلن‌ها، Feature Catalog، دسته‌بندی‌ها و همه کسب‌وکارها با حساب ادمین کل وارد شوید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          ورود با حساب ادمین کل
        </button>
      </div>
    );
  }

  const totalRevenue = db.appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + a.price, 0);

  const allTickets = (db.tickets ?? []).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pendingTicketCount = allTickets.filter(
    (tk) => tk.status === 'open' || tk.status === 'in_progress',
  ).length;
  const contactMessages = (db.contactMessages ?? [])
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unreadContactCount = contactMessages.filter((m) => m.status === 'new').length;
  const siteConfig = db.siteConfig ?? createDefaultSiteConfig();

  const navGroups: {
    id: string;
    title: string;
    items: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[];
  }[] = [
    {
      id: 'platform',
      title: 'مدیریت پلتفرم',
      items: [
        { id: 'overview', label: 'نمای کلی', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'tenants', label: 'کسب‌وکارها', icon: <Building2 className="w-4 h-4" /> },
        { id: 'users', label: 'کاربران و یادآورها', icon: <Users className="w-4 h-4" /> },
        {
          id: 'tickets',
          label: 'تیکت‌های مدیران',
          icon: <LifeBuoy className="w-4 h-4" />,
          badge: pendingTicketCount > 0 ? pendingTicketCount : undefined,
        },
      ],
    },
    {
      id: 'commerce',
      title: 'فروش و ساختار',
      items: [
        { id: 'plans', label: 'پلن‌ها و محدودیت‌ها', icon: <Sliders className="w-4 h-4" /> },
        { id: 'catalog', label: 'کاتالوگ امکانات', icon: <Layers className="w-4 h-4" /> },
        { id: 'categories', label: 'دسته‌بندی‌های شغلی', icon: <Tag className="w-4 h-4" /> },
      ],
    },
    {
      id: 'content',
      title: 'محتوا و ظاهر',
      items: [
        { id: 'menus', label: 'منوها و زیرمنوها', icon: <ListTree className="w-4 h-4" /> },
        {
          id: 'cms',
          label: 'محتوای سایت و صفحات',
          icon: <FileEdit className="w-4 h-4" />,
          badge: unreadContactCount > 0 ? unreadContactCount : undefined,
        },
      ],
    },
    ...(currentUser ? [{ id: 'personal', title: 'حساب من', items: [{ id: 'my_bookings' as AdminTab, label: 'نوبت‌های من', icon: <CalendarDays className="w-4 h-4" />, badge: db.appointments.filter((a) => a.customerId === currentUser.id && (a.status === 'pending' || a.status === 'confirmed')).length || undefined }] }] : []),
  ];
  const navItems = navGroups.flatMap((g) => g.items);

  const adminTabIds: AdminTab[] = navItems.map((i) => i.id);
  const { swipeHandlers: adminSwipeHandlers, swipeContainerStyle: adminSwipeStyle } =
    usePanelSwipe<AdminTab>({
      parentTabs: adminTabIds,
      activeParentTab: tab,
      onChangeParentTab: setTab,
      disabled: Boolean(
        isEditingUserOpen || isEditingCategoryOpen || confirmDialog || insightsTenantId,
      ),
    });

  const insightsTenant = insightsTenantId
    ? db.tenants.find((t) => t.id === insightsTenantId) ?? null
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8">
      <MobilePanelNav
        sticky
        stickyLabel="ادمین کل کی خالیه"
        title="بخش فعال پنل ادمین"
        items={navItems}
        activeId={tab}
        onSelect={setTab}
        quickCount={4}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3">
          <div className="kk-surface rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                کنترل مرکزی پلتفرم
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                ادمین کل کی خالیه
              </h2>
            </div>
            <nav className="hidden lg:flex lg:flex-col gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              {navGroups.map((group, gIdx) => (
                <div
                  key={group.id}
                  className={gIdx > 0 ? 'pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1' : 'space-y-1'}
                >
                  <div className="px-3 pb-1 text-[11px] font-bold text-slate-400 dark:text-slate-500">
                    {group.title}
                  </div>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`min-h-[42px] w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        tab === item.id
                          ? 'bg-teal-700 dark:bg-teal-600 text-white'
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
                            tab === item.id
                              ? 'bg-slate-950/25 text-white'
                              : TOPIC_STYLES.rose.numberBox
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

        <div
          className="lg:col-span-9 space-y-6 touch-pan-y overflow-x-clip"
          style={adminSwipeStyle}
          {...adminSwipeHandlers}
        >
          {/* Subtle mobile-only swipe progress bar matching ManagerPanelView */}
          {(() => {
            const currentIdx = Math.max(0, adminTabIds.indexOf(tab));
            const pct = Math.round(((currentIdx + 1) / Math.max(1, adminTabIds.length)) * 100);
            return (
              <div
                className="block lg:hidden h-1 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mb-1"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-teal-700 dark:bg-blue-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            );
          })()}

          {tab === 'overview' && (
            <div key="admin-overview" className="space-y-6 kk-tab-panel-enter">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  نمای کلی مدیریت پلتفرم کی‌خالیه
                </h1>
                <FieldInfoPopover
                  title="نمای کلی مدیریت پلتفرم"
                  description="روی هر کارت کلیک کنید تا مستقیم به بخش مدیریت همان مورد منتقل شوید."
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  {
                    label: 'کل کسب‌وکارها',
                    num: db.tenants.length,
                    hint: `${toPersianDigits(db.tenants.filter((t) => t.isActive).length)} فعال`,
                    target: 'tenants' as AdminTab,
                  },
                  {
                    label: 'کل نوبت‌های ثبت‌شده',
                    num: db.appointments.length,
                    hint: 'مشاهده وضعیت کسب‌وکارها',
                    target: 'tenants' as AdminTab,
                  },
                  {
                    label: 'تیکت‌های باز مدیران',
                    num: pendingTicketCount,
                    hint: `از مجموع ${toPersianDigits(allTickets.length)} تیکت`,
                    target: 'tickets' as AdminTab,
                  },
                  {
                    label: 'پیام‌های جدید تماس با ما',
                    num: unreadContactCount,
                    hint: `از مجموع ${toPersianDigits(contactMessages.length)} پیام`,
                    target: 'cms' as AdminTab,
                  },
                  {
                    label: 'دسته‌بندی‌های شغلی',
                    num: db.categories.length,
                    hint: `${toPersianDigits(db.categories.filter((c) => c.isActive).length)} صنف فعال`,
                    target: 'categories' as AdminTab,
                  },
                  {
                    label: 'کاربران ثبت‌نام‌شده',
                    num: db.users.length,
                    hint: 'مشتریان، مدیران و ادمین‌ها',
                    target: 'users' as AdminTab,
                  },
                  {
                    label: 'قابلیت‌های کاتالوگ',
                    num: db.featureCatalog.length,
                    hint: 'کلیدهای دسترسی پلن‌ها',
                    target: 'catalog' as AdminTab,
                  },
                  {
                    label: 'منوها و نقشه راه',
                    num: db.navMenu.length,
                    hint: `${toPersianDigits((siteConfig.mobileNav ?? []).length)} دکمه موبایل · ${toPersianDigits((siteConfig.roadmap?.steps ?? []).length)} مرحله`,
                    target: 'menus' as AdminTab,
                  },
                  {
                    label: 'برگه‌های سفارشی',
                    num: siteConfig.customPages.length,
                    hint: 'مدیریت متون و صفحات CMS',
                    target: 'cms' as AdminTab,
                  },
                  {
                    label: 'پلن‌های اشتراک',
                    num: db.plans.length,
                    hint: 'تعرفه‌ها و محدودیت‌ها',
                    target: 'plans' as AdminTab,
                  },
                  {
                    label: 'حجم تراکنش آزمایشی',
                    num: totalRevenue,
                    formatter: formatPersianPrice,
                    hint: 'مجموع نوبت‌های غیرلغوشده',
                    target: 'plans' as AdminTab,
                  },
                  {
                    label: 'نظرات مشتریان',
                    num: (db.reviews ?? []).length,
                    hint: 'ثبت‌شده روی کسب‌وکارها',
                    target: 'cms' as AdminTab,
                  },
                ].map((card, idx) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => {
                      playUiSound('tap');
                      setTab(card.target);
                    }}
                    className="kk-surface kk-card-interactive rounded-xl p-4 sm:p-5 text-right space-y-1.5 hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {card.label}
                    </div>
                    <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                      <RollingNumberTicker
                        value={card.num}
                        formatter={card.formatter}
                        playAudio={idx === 0}
                      />
                    </div>
                    <div className="text-[11px] text-teal-700 dark:text-blue-400 font-medium">
                      {card.hint} ←
                    </div>
                  </button>
                ))}
              </div>

              <div className="kk-surface rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  توزیع کسب‌وکارها بر اساس پلن
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {db.plans.map((plan, idx) => {
                    const count = db.tenants.filter((t) => t.planId === plan.id).length;
                    const pct = db.tenants.length > 0 ? Math.round((count / db.tenants.length) * 100) : 0;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          playUiSound('tap');
                          setTab('plans');
                        }}
                        className="w-full py-3 space-y-2 text-right text-sm hover:text-teal-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {plan.name}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 mx-2">·</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatPersianPrice(plan.monthlyPrice)}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                            {toPersianDigits(count)} کسب‌وکار ({toPersianDigits(pct)}٪)
                          </span>
                        </div>
                        <AnimatedProgressBar
                          percent={Math.max(4, pct)}
                          delay={idx * 0.05}
                          trackClassName="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                          barClassName="bg-teal-700 dark:bg-blue-500 rounded-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <div key="admin-plans" className="space-y-6 kk-tab-panel-enter">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    مدیریت پلن‌های اشتراک، قیمت و محدودیت‌ها
                  </h1>
                  <FieldInfoPopover
                    title="مدیریت پلن‌ها"
                    description="هر تغییری اینجا ذخیره شود بلافاصله در صفحه تعرفه‌ها، پنل مدیر و صفحه رزرو مشتری اعمال می‌شود. برای مقدار «نامحدود» عدد ۱- وارد کنید."
                  />
                </div>
                {onCreatePlan && (
                  <button
                    type="button"
                    onClick={() => setNewPlanOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    {newPlanOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    <span>{newPlanOpen ? 'بستن فرم پلن جدید' : '+ افزودن پلن جدید'}</span>
                  </button>
                )}
              </div>

              {newPlanOpen && onCreatePlan && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newPlanName.trim()) return;
                    const createdId = `plan-${Date.now().toString(36)}`;
                    const parsedOrder = parseInt(newPlanOrder, 10);
                    const highlights = newPlanHighlights
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    onCreatePlan({
                      id: createdId,
                      name: newPlanName.trim(),
                      audience: newPlanAudience.trim() || 'مناسب کسب‌وکارهای در حال رشد',
                      monthlyPrice: Math.max(0, Number(newPlanPrice) || 0),
                      isRecommended: newPlanRecommended,
                      isActive: newPlanActive,
                      badgeText: newPlanBadge.trim() || undefined,
                      displayOrder: Number.isFinite(parsedOrder) ? parsedOrder : db.plans.length + 1,
                      customHighlightBullets: highlights.length > 0 ? highlights : undefined,
                      features: newPlanFeatures,
                      limits: {
                        maxServices: parseInt(newPlanMaxServices, 10) || -1,
                        maxGalleryItems: parseInt(newPlanMaxGallery, 10) || -1,
                        maxMonthlyBookings: parseInt(newPlanMaxBookings, 10) || -1,
                      },
                    });
                    setNewPlanOpen(false);
                    setNewPlanName('');
                    setNewPlanPrice('490000');
                    setNewPlanAudience('');
                    setNewPlanBadge('');
                    setNewPlanOrder('');
                    setNewPlanHighlights('');
                    setNewPlanFeatures({});
                    setNewPlanRecommended(false);
                    setNewPlanActive(true);
                  }}
                  className="kk-surface rounded-2xl p-6 space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      ساخت پلن اشتراک جدید
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      پس از ثبت، این پلن در صفحه تعرفه‌ها نمایش داده می‌شود و قابل اختصاص به کسب‌وکارها خواهد بود.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        نام پلن جدید
                      </label>
                      <input
                        type="text"
                        required
                        value={newPlanName}
                        onChange={(e) => setNewPlanName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                      />
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        تیتر اصلی کارت تعرفه برای کاربران و مدیران
                      </span>
                    </div>
                    <FormattedPriceInput
                      label="قیمت ماهانه (تومان)"
                      min={0}
                      value={newPlanPrice}
                      onValueChange={(digits) => setNewPlanPrice(digits)}
                      helperText="برای پلن رایگان عدد ۰ وارد کنید"
                    />
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        مخاطب هدف / زیرعنوان کوتاه
                      </label>
                      <input
                        type="text"
                        value={newPlanAudience}
                        onChange={(e) => setNewPlanAudience(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                      />
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        زیر نام پلن در کارت تعرفه‌ها نمایش داده می‌شود
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        برچسب ویژه کارت
                      </label>
                      <input
                        type="text"
                        value={newPlanBadge}
                        onChange={(e) => setNewPlanBadge(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <NumericInput
                      label="ترتیب نمایش"
                      min={1}
                      value={newPlanOrder}
                      onValueChange={(next) => setNewPlanOrder(next)}
                    />
                    <NumericInput
                      label="سقف خدمات (-۱ = نامحدود)"
                      min={-1}
                      value={newPlanMaxServices}
                      onValueChange={(next) => setNewPlanMaxServices(next)}
                    />
                    <NumericInput
                      label="سقف گالری (-۱ = نامحدود)"
                      min={-1}
                      value={newPlanMaxGallery}
                      onValueChange={(next) => setNewPlanMaxGallery(next)}
                    />
                    <NumericInput
                      label="سقف نوبت ماهانه"
                      min={-1}
                      value={newPlanMaxBookings}
                      onValueChange={(next) => setNewPlanMaxBookings(next)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      نکات برجسته اختصاصی کارت پلن (اختیاری - هر خط یک مورد)
                    </label>
                    <textarea
                      rows={2}
                      value={newPlanHighlights}
                      onChange={(e) => setNewPlanHighlights(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newPlanActive}
                        onChange={(e) => setNewPlanActive(e.target.checked)}
                        className="accent-teal-600 w-4 h-4"
                      />
                      <span>فعال و قابل انتخاب در صفحه تعرفه‌ها</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newPlanRecommended}
                        onChange={(e) => setNewPlanRecommended(e.target.checked)}
                        className="accent-teal-600 w-4 h-4"
                      />
                      <span>نمایش به‌عنوان پلن پیشنهادی</span>
                    </label>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      امکانات فعال روی پلن جدید:
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                      {db.featureCatalog.map((feat) => {
                        const checked = Boolean(newPlanFeatures[feat.key]);
                        return (
                          <label
                            key={feat.key}
                            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'border-teal-600/50 bg-teal-50/70 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setNewPlanFeatures((prev) => ({
                                  ...prev,
                                  [feat.key]: e.target.checked,
                                }))
                              }
                              className="accent-teal-600 shrink-0"
                            />
                            <span className="break-words leading-snug">{feat.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setNewPlanOpen(false)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>ذخیره و ایجاد پلن</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-6">
                {db.plans
                  .slice()
                  .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
                  .map((plan) => {
                    const assignedTenantsCount = db.tenants.filter((t) => t.planId === plan.id).length;
                    return (
                      <div
                        key={plan.id}
                        className="kk-surface rounded-2xl p-6 space-y-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                              {plan.name}
                            </span>
                            <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                              ({toPersianDigits(assignedTenantsCount)} کسب‌وکار متصل)
                            </span>
                          </div>
                          {onDeletePlan && (
                            <div className="flex items-center gap-2">
                              {assignedTenantsCount > 0 && (
                                <span className="text-[11px] text-amber-700 dark:text-amber-300">
                                  ابتدا کسب‌وکارهای متصل به این پلن را جابجا کنید
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={assignedTenantsCount > 0 || db.plans.length <= 1}
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'حذف پلن اشتراک',
                                    message: `آیا از حذف دائمی پلن «${plan.name}» مطمئن هستید؟`,
                                    confirmLabel: 'حذف پلن',
                                    tone: 'danger',
                                    onConfirm: () => onDeletePlan(plan.id),
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                  assignedTenantsCount > 0 || db.plans.length <= 1
                                    ? 'border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
                                    : 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف پلن</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 items-end">
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              نام پلن
                            </label>
                            <input
                              type="text"
                              value={plan.name}
                              onChange={(e) => onUpdatePlan({ ...plan, name: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 font-bold"
                            />
                          </div>
                          <FormattedPriceInput
                            label="قیمت ماهانه (تومان)"
                            min={0}
                            value={plan.monthlyPrice}
                            onValueChange={(_, num) =>
                              onUpdatePlan({
                                ...plan,
                                monthlyPrice: Math.max(0, num),
                              })
                            }
                          />
                          <NumericInput
                            label={`سقف خدمات (${formatLimitValue(plan.limits.maxServices)})`}
                            min={-1}
                            value={plan.limits.maxServices}
                            onValueChange={(str, num) => {
                              if (str === '-') return;
                              onUpdatePlan({
                                ...plan,
                                limits: {
                                  ...plan.limits,
                                  maxServices: str === '' ? -1 : Math.max(-1, num),
                                },
                              });
                            }}
                          />
                          <NumericInput
                            label={`سقف گالری (${formatLimitValue(plan.limits.maxGalleryItems)})`}
                            min={-1}
                            value={plan.limits.maxGalleryItems}
                            onValueChange={(str, num) => {
                              if (str === '-') return;
                              onUpdatePlan({
                                ...plan,
                                limits: {
                                  ...plan.limits,
                                  maxGalleryItems: str === '' ? -1 : Math.max(-1, num),
                                },
                              });
                            }}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-4 items-end">
                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              مخاطب هدف و توضیح زیر تیتر پلن
                            </label>
                            <input
                              type="text"
                              value={plan.audience ?? ''}
                              onChange={(e) => onUpdatePlan({ ...plan, audience: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              برچسب ویژه کارت (اختیاری)
                            </label>
                            <input
                              type="text"
                              value={plan.badgeText ?? ''}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  badgeText: e.target.value.trim() ? e.target.value : undefined,
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <NumericInput
                            label="ترتیب نمایش در صفحه تعرفه‌ها"
                            min={1}
                            value={plan.displayOrder ?? ''}
                            onValueChange={(str, num) =>
                              onUpdatePlan({
                                ...plan,
                                displayOrder: str === '' ? undefined : Math.max(1, num),
                              })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-center">
                          <NumericInput
                            label={`سقف نوبت ماهانه (${formatLimitValue(plan.limits.maxMonthlyBookings)})`}
                            min={-1}
                            value={plan.limits.maxMonthlyBookings}
                            onValueChange={(str, num) => {
                              if (str === '-') return;
                              onUpdatePlan({
                                ...plan,
                                limits: {
                                  ...plan.limits,
                                  maxMonthlyBookings: str === '' ? -1 : Math.max(-1, num),
                                },
                              });
                            }}
                          />
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 sm:mt-4 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={plan.isActive !== false}
                              onChange={(e) =>
                                onUpdatePlan({ ...plan, isActive: e.target.checked })
                              }
                              className="accent-teal-600 w-4 h-4"
                            />
                            <span>نمایش و فعال در صفحه تعرفه‌ها</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 sm:mt-4 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(plan.isRecommended)}
                              onChange={(e) =>
                                onUpdatePlan({ ...plan, isRecommended: e.target.checked })
                              }
                              className="accent-teal-600 w-4 h-4"
                            />
                            <span>نمایش به‌عنوان پلن پیشنهادی</span>
                          </label>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            نکات برجسته اختصاصی کارت پلن (هر خط یک مورد)
                          </label>
                          <textarea
                            rows={2}
                            value={(plan.customHighlightBullets ?? []).join('\n')}
                            onChange={(e) => {
                              const bullets = e.target.value
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean);
                              onUpdatePlan({
                                ...plan,
                                customHighlightBullets: bullets.length > 0 ? bullets : undefined,
                              });
                            }}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            خالی بگذارید تا امکانات تیک‌خورده زیر به‌طور خودکار در کارت پلن فهرست شوند.
                          </span>
                        </div>

                        {/* Dynamic Feature Toggles */}
                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            امکانات فعال روی پلن {plan.name}:
                          </div>
                          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {db.featureCatalog.map((feat) => {
                              const checked = Boolean(plan.features[feat.key]);
                              return (
                                <label
                                  key={feat.key}
                                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                                    checked
                                      ? 'border-teal-600/50 bg-teal-50/70 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200'
                                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      onUpdatePlan({
                                        ...plan,
                                        features: {
                                          ...plan.features,
                                          [feat.key]: e.target.checked,
                                        },
                                      })
                                    }
                                    className="accent-teal-600 shrink-0"
                                  />
                                  <span className="break-words leading-snug">{feat.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {tab === 'menus' && (
            <div key="admin-menus" className="space-y-6 kk-tab-panel-enter">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت ماژولار منو و زیرمنوهای هدر
                </h1>
                <FieldInfoPopover
                  title="مدیریت منوها"
                  description="هر آیتم جدید یا زیرمنویی که اینجا اضافه، مخفی یا حذف کنید بلافاصله در هدر دسکتاپ و منوی کشویی موبایل اعمال می‌شود."
                />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMenuLabel.trim()) return;
                  onAddNavItem(
                    newMenuLabel.trim(),
                    newMenuAction,
                    newMenuTarget.trim() || 'home',
                    {
                      iconName: newMenuIcon || undefined,
                      customIconUrl: newMenuCustomIconUrl.trim() || undefined,
                    },
                  );
                  setNewMenuLabel('');
                  setNewMenuIcon('');
                  setNewMenuCustomIconUrl('');
                }}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
              >
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    عنوان منوی اصلی
                  </label>
                  <input
                    type="text"
                    value={newMenuLabel}
                    onChange={(e) => setNewMenuLabel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    نوع مقصد لینک
                  </label>
                  <SmartSelect
                    searchable
                    value={newMenuAction}
                    title="نوع مقصد لینک منو"
                    onChange={(val) => setNewMenuAction(val as NavActionType)}
                    options={[
                      { value: 'view', label: 'صفحه داخلی' },
                      { value: 'custom_page', label: 'برگه سفارشی' },
                      { value: 'scroll_directory', label: 'لیست کسب‌وکارها' },
                      { value: 'category', label: 'فیلتر دسته‌بندی' },
                      { value: 'tenant', label: 'صفحه کسب‌وکار' },
                      { value: 'scroll_how', label: 'بخش راهنما' },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    شناسه صفحه مقصد
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newMenuTarget}
                    onChange={(e) => setNewMenuTarget(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-4 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن منو</span>
                </button>

                <div className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      آیکون پیش‌فرض کنار عنوان منو (اختیاری)
                    </label>
                    <SmartSelect
                      searchable
                      value={newMenuIcon}
                      title="انتخاب آیکون منو"
                      onChange={(val) =>
                        setNewMenuIcon(val as MobileNavIconName | '')
                      }
                      options={[
                        { value: '', label: 'بدون آیکون' },
                        ...MENU_ICON_OPTIONS,
                      ]}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      آدرس آیکون یا فاوآیکون اختصاصی (اختیاری)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newMenuCustomIconUrl}
                      onChange={(e) => setNewMenuCustomIconUrl(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      مثال: <span dir="ltr">/icon.svg</span> — اگر پر شود به جای آیکون پیش‌فرض نمایش داده می‌شود.
                    </p>
                  </div>
                </div>
              </form>

              <div className="space-y-4">
                {db.navMenu.map((menu) => {
                  const subDraft = subDraftByMenu[menu.id] ?? {
                    label: '',
                    description: '',
                    target: 'plans',
                    actionType: 'view' as NavActionType,
                  };
                  return (
                    <div
                      key={menu.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        {editingMenuId === menu.id && editingMenuDraft ? (
                          <div className="w-full space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  عنوان منو
                                </label>
                                <input
                                  type="text"
                                  value={editingMenuDraft.label}
                                  onChange={(e) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      label: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  نوع مقصد منو
                                </label>
                                <SmartSelect
                                  compact
                                  searchable
                                  value={editingMenuDraft.actionType}
                                  title="نوع مقصد منو"
                                  onChange={(val) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      actionType: val as NavActionType,
                                    })
                                  }
                                  options={[
                                    { value: 'view', label: 'صفحه داخلی' },
                                    { value: 'custom_page', label: 'برگه سفارشی' },
                                    { value: 'scroll_directory', label: 'لیست کسب‌وکارها' },
                                    { value: 'category', label: 'فیلتر دسته‌بندی' },
                                    { value: 'tenant', label: 'صفحه کسب‌وکار' },
                                    { value: 'scroll_how', label: 'بخش راهنما' },
                                  ]}
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  شناسه مقصد
                                </label>
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={editingMenuDraft.target}
                                  onChange={(e) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      target: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  آیکون پیش‌فرض (اختیاری)
                                </label>
                                <SmartSelect
                                  compact
                                  searchable
                                  value={editingMenuDraft.iconName}
                                  title="آیکون پیش‌فرض منو"
                                  onChange={(val) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      iconName: val as MobileNavIconName | '',
                                    })
                                  }
                                  options={[
                                    { value: '', label: 'بدون آیکون' },
                                    ...MENU_ICON_OPTIONS,
                                  ]}
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  آدرس فاوآیکون یا آیکون اختصاصی
                                </label>
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={editingMenuDraft.customIconUrl}
                                  onChange={(e) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      customIconUrl: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!editingMenuDraft.label.trim()) return;
                                    onUpdateNavItem(menu.id, {
                                      label: editingMenuDraft.label.trim(),
                                      actionType: editingMenuDraft.actionType,
                                      target: editingMenuDraft.target.trim() || 'home',
                                      iconName: editingMenuDraft.iconName || undefined,
                                      customIconUrl: editingMenuDraft.customIconUrl.trim() || undefined,
                                    });
                                    setEditingMenuId(null);
                                    setEditingMenuDraft(null);
                                  }}
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 text-white dark:text-slate-950 py-1.5 px-3 text-xs font-bold cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>ذخیره</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMenuId(null);
                                    setEditingMenuDraft(null);
                                  }}
                                  aria-label="انصراف"
                                  className="kk-box-sub inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              {(menu.iconName || menu.customIconUrl) && (
                                <span className="kk-box-sub w-8 h-8 rounded-lg inline-flex items-center justify-center text-teal-700 dark:text-blue-400 shrink-0">
                                  {renderMenuGlyph(
                                    menu.iconName,
                                    false,
                                    menu.customIconUrl,
                                    'w-4 h-4',
                                  )}
                                </span>
                              )}
                              <div className="min-w-0 space-y-0.5">
                                <div className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                                  {menu.label}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num break-all">
                                  {menu.actionType}: {menu.target}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMenuId(menu.id);
                                  setEditingMenuDraft({
                                    label: menu.label,
                                    actionType: menu.actionType,
                                    target: menu.target,
                                    iconName: menu.iconName ?? '',
                                    customIconUrl: menu.customIconUrl ?? '',
                                  });
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300 hover:opacity-80 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>ویرایش</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleNavItem(menu.id)}
                                className={`font-semibold cursor-pointer ${
                                  menu.isVisible
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {menu.isVisible ? 'نمایش در هدر' : 'مخفی'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'حذف منوی هدر',
                                    message: `آیا از حذف آیتم «${menu.label}» و زیرمنوهای آن مطمئن هستید؟`,
                                    confirmLabel: 'حذف منو',
                                    tone: 'danger',
                                    onConfirm: () => onDeleteNavItem(menu.id),
                                  })
                                }
                                aria-label="حذف منو"
                                className="text-rose-600 dark:text-rose-400 hover:opacity-80 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Existing submenus */}
                      {menu.children.length > 0 && (
                        <div className="space-y-2">
                          {menu.children.map((sub) => (
                            <div
                              key={sub.id}
                              className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {sub.label}
                                </span>
                                {sub.description && (
                                  <span className="text-slate-500 dark:text-slate-400 mr-2">· {sub.description}</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'حذف زیرمنو',
                                    message: `آیا از حذف زیرمنوی «${sub.label}» مطمئن هستید؟`,
                                    confirmLabel: 'حذف زیرمنو',
                                    tone: 'danger',
                                    onConfirm: () => onDeleteSubMenuItem(menu.id, sub.id),
                                  })
                                }
                                className="text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer"
                              >
                                حذف
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add submenu inline */}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 items-end">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            عنوان زیرمنو
                          </label>
                          <input
                            type="text"
                            value={subDraft.label}
                            onChange={(e) =>
                              setSubDraftByMenu((prev) => ({
                                ...prev,
                                [menu.id]: { ...subDraft, label: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            توضیح کوتاه زیر عنوان
                          </label>
                          <input
                            type="text"
                            value={subDraft.description}
                            onChange={(e) =>
                              setSubDraftByMenu((prev) => ({
                                ...prev,
                                [menu.id]: { ...subDraft, description: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            مقصد لینک یا شناسه دسته
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={subDraft.target}
                            onChange={(e) =>
                              setSubDraftByMenu((prev) => ({
                                ...prev,
                                [menu.id]: { ...subDraft, target: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!subDraft.label.trim()) return;
                            onAddSubMenuItem(menu.id, {
                              label: subDraft.label.trim(),
                              description: subDraft.description.trim() || undefined,
                              target: subDraft.target.trim() || 'plans',
                              actionType: subDraft.actionType,
                              iconName: 'compass',
                            });
                            setSubDraftByMenu((prev) => ({
                              ...prev,
                              [menu.id]: {
                                label: '',
                                description: '',
                                target: 'plans',
                                actionType: 'view',
                              },
                            }));
                          }}
                          className="rounded-lg border border-teal-600/50 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30 py-1.5 px-3 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          + افزودن زیرمنو
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Suspense fallback={<div className="kk-surface rounded-2xl h-40 animate-pulse" />}>
                <AdminMenusAndRoadmapEditor
                  siteConfig={siteConfig}
                  onUpdateSiteConfig={onUpdateSiteConfig}
                />

                <AdminPanelMenusEditor
                  siteConfig={siteConfig}
                  onUpdateSiteConfig={onUpdateSiteConfig}
                />
              </Suspense>
            </div>
          )}

          {tab === 'catalog' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminCatalogTab
                featureCatalog={db.featureCatalog}
                onAddFeatureCatalogItem={onAddFeatureCatalogItem}
                onToggleGlobalFeature={onToggleGlobalFeature}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {tab === 'tenants' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminTenantsTab
                db={db}
                expandedTenantOverrideId={expandedTenantOverrideId}
                setExpandedTenantOverrideId={setExpandedTenantOverrideId}
                onOpenInsights={(id) => setInsightsTenantId(id)}
                onOpenBranchActions={(id) => setBranchActionsTenantId(id)}
                onEnterSupportPanel={onEnterSupportPanel}
                onOpenTenant={onOpenTenant}
                onChangeTenantPlan={onChangeTenantPlan}
                onToggleTenantActive={onToggleTenantActive}
                onUpdateTenantOverrides={onUpdateTenantOverrides}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {tab === 'categories' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminCategoriesTab
                categories={db.categories}
                onAddCategory={onAddCategory}
                onUpdateCategory={onUpdateCategory}
                onToggleCategoryActive={onToggleCategoryActive}
                onUpdateCategoryImage={onUpdateCategoryImage}
                setConfirmDialog={setConfirmDialog}
                onEditModalOpenChange={setIsEditingCategoryOpen}
              />
            </Suspense>
          )}

          {tab === 'users' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminUsersTab
                users={db.users}
                tenants={db.tenants}
                memberships={db.memberships}
                appointments={db.appointments}
                notifications={db.notifications}
                siteConfig={siteConfig}
                branchActions={branchActions}
                onUpdateSiteConfig={onUpdateSiteConfig}
                onAdminUpdateUser={onAdminUpdateUser}
                onEditModalOpenChange={setIsEditingUserOpen}
              />
            </Suspense>
          )}
          {tab === 'cms' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminCmsTab
                db={db}
                siteConfig={siteConfig}
                contactMessages={contactMessages}
                onUpdateSiteConfig={onUpdateSiteConfig}
                onOpenCustomPage={onOpenCustomPage}
                onModerateArticleComment={onModerateArticleComment}
                onDeleteReview={onDeleteReview}
                onMarkContactMessageReviewed={onMarkContactMessageReviewed}
                setConfirmDialog={setConfirmDialog}
              />
            </Suspense>
          )}

          {tab === 'tickets' && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <AdminTicketsTab
                allTickets={allTickets}
                onReplyTicket={onReplyTicket}
                onUpdateTicketStatus={onUpdateTicketStatus}
              />
            </Suspense>
          )}

          {tab === 'my_bookings' && currentUser && (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
              <ManagerPersonalBookingsCard db={db} currentUser={currentUser} onOpenTenant={onOpenTenant} onCancelAppointment={onCancelPersonalAppointment} onLeaveWaitlist={onLeaveWaitlist} onOpenCustomerPanel={onOpenCustomerPanel} />
            </Suspense>
          )}
        </div>
      </div>

      {insightsTenant && (
        <Suspense fallback={null}>
          <AdminTenantInsightsModal
            db={db}
            tenant={insightsTenant}
            onClose={() => setInsightsTenantId(null)}
            onOpenTenant={onOpenTenant}
            onJumpToOverrides={(tenantId) => setExpandedTenantOverrideId(tenantId)}
            onToggleTenantVerified={onToggleTenantVerified}
            onUpdateTenantDomainStatus={onUpdateTenantDomainStatus}
            onReviewBranchLink={onReviewBranchLink}
            onEnterSupportPanel={onEnterSupportPanel}
            onOpenBranchActions={(tid) => setBranchActionsTenantId(tid)}
          />
        </Suspense>
      )}

      {branchActionsTenantId && (
        <Suspense fallback={null}>
          <AdminBranchActionsModal
            db={db}
            tenant={db.tenants.find((t) => t.id === branchActionsTenantId) ?? null}
            branchActions={branchActions}
            onClose={() => setBranchActionsTenantId(null)}
            onEnterSupportPanel={onEnterSupportPanel}
          />
        </Suspense>
      )}

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
});
