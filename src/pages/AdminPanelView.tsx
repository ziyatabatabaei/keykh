import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Check,
  ExternalLink,
  FileEdit,
  ImagePlus,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  ListTree,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Tag,
  Trash2,
  Upload,
  Users,
  Wand2,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  BusinessCategory,
  CustomPage,
  FeatureCatalogItem,
  GuideArticleRecord,
  HeaderCtaAction,
  KeyKhalieDatabase,
  MobileNavIconName,
  NavActionType,
  NavSubMenuItem,
  PlanLimits,
  SiteConfig,
  SubscriptionPlan,
  ThemePresetId,
  TicketStatus,
  User,
  UserRole,
} from '@/src/types/contracts';
import { MENU_ICON_OPTIONS } from '@/src/lib/categoryDecor';
import { renderMenuGlyph } from '@/src/components/MobileBottomTabBar';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  getTicketCategoryLabel,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  validateTicketReply,
} from '@/src/lib/tickets';
import { STREET_IMAGES } from '@/src/data/seed';
import {
  createDefaultSiteConfig,
  DEFAULT_ARTICLE_IMAGE,
} from '@/src/data/landingContent';
import { sanitizeUrlSlug } from '@/src/lib/routing';
import {
  generateArchitecturalStorefrontWebP,
  processCategoryUploadFile,
  resolveCategoryStreetImage,
} from '@/src/lib/categoryImage';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatLimitValue } from '@/src/lib/access';
import { AdminMenusAndRoadmapEditor } from '@/src/components/AdminMenusAndRoadmapEditor';
import { AdminPanelMenusEditor } from '@/src/components/AdminPanelMenusEditor';
import { AdminLayoutAndThemeEditor } from '@/src/components/AdminLayoutAndThemeEditor';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { MobilePanelNav } from '@/src/components/MobilePanelNav';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/DataMotionPrimitives';

type AdminTab =
  | 'overview'
  | 'tenants'
  | 'categories'
  | 'catalog'
  | 'plans'
  | 'menus'
  | 'cms'
  | 'users'
  | 'tickets';

type CmsSubTab =
  | 'header_footer'
  | 'layout_theme'
  | 'pages_texts'
  | 'articles_reviews'
  | 'custom_inbox';

interface AdminPanelViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  requestedTab?: { tab: AdminTab; nonce: number } | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenTenant: (slug: string) => void;
  onOpenCustomPage: (slug: string) => void;
  onChangeTenantPlan: (tenantId: string, planId: string) => void;
  onToggleTenantActive: (tenantId: string) => void;
  onUpdateTenantOverrides: (
    tenantId: string,
    featureOverrides: Record<string, boolean>,
    limitOverrides: Partial<PlanLimits>,
  ) => void;
  onAddCategory: (cat: Omit<BusinessCategory, 'id'>) => void;
  onUpdateCategory?: (
    catId: string,
    patch: Partial<Pick<BusinessCategory, 'bookingNoun' | 'bookingVerb' | 'serviceLabel' | 'name'>>,
  ) => void;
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
  onActiveTabChange?: (tab: AdminTab) => void;
}

export function AdminPanelView({
  db,
  currentUser,
  requestedTab,
  onOpenAuth,
  onOpenTenant,
  onOpenCustomPage,
  onChangeTenantPlan,
  onToggleTenantActive,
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
  onActiveTabChange,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>(requestedTab?.tab ?? 'plans');
  const prevTabRef = useRef<AdminTab>(tab);
  const [cmsSubTab, setCmsSubTab] = useState<CmsSubTab>('header_footer');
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
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | TicketStatus>('all');
  const [adminReplyDrafts, setAdminReplyDrafts] = useState<Record<string, string>>({});
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // User management filters & full edit modal state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserCity, setEditUserCity] = useState('');
  const [editUserBio, setEditUserBio] = useState('');
  const [editUserSpecialty, setEditUserSpecialty] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('customer');
  const [editUserTenantId, setEditUserTenantId] = useState('');
  const [editUserDisabled, setEditUserDisabled] = useState(false);
  const [editUserAdminNote, setEditUserAdminNote] = useState('');
  const [editUserNewPassword, setEditUserNewPassword] = useState('');
  const [editUserError, setEditUserError] = useState('');
  const [editUserSaving, setEditUserSaving] = useState(false);

  const openEditUserModal = (target: User) => {
    setEditingUser(target);
    setEditUserName(target.name);
    setEditUserPhone(target.phone);
    setEditUserEmail(target.email ?? '');
    setEditUserCity(target.city ?? '');
    setEditUserBio(target.bio ?? '');
    setEditUserSpecialty(target.specialtyTitle ?? '');
    setEditUserRole(target.role);
    setEditUserTenantId(target.tenantId ?? '');
    setEditUserDisabled(Boolean(target.isDisabled));
    setEditUserAdminNote(target.adminNote ?? '');
    setEditUserNewPassword('');
    setEditUserError('');
  };

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !onAdminUpdateUser || editUserSaving) return;
    setEditUserError('');
    setEditUserSaving(true);
    try {
      const res = await onAdminUpdateUser(editingUser.id, {
        name: editUserName,
        phone: editUserPhone,
        email: editUserEmail || undefined,
        city: editUserCity || undefined,
        bio: editUserBio || undefined,
        specialtyTitle: editUserSpecialty || undefined,
        role: editUserRole,
        tenantId: editUserRole === 'manager' ? editUserTenantId || undefined : undefined,
        isDisabled: editUserDisabled,
        adminNote: editUserAdminNote || undefined,
        newPassword: editUserNewPassword || undefined,
      });
      if (res.error) {
        setEditUserError(res.error);
        return;
      }
      setEditingUser(null);
    } finally {
      setEditUserSaving(false);
    }
  };

  // CMS forms state
  const [cmsUploadError, setCmsUploadError] = useState<string | null>(null);
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtSlug, setNewArtSlug] = useState('');
  const [newArtCategory, setNewArtCategory] = useState('مدیریت نوبت');
  const [newArtCategories, setNewArtCategories] = useState('');
  const [newArtTags, setNewArtTags] = useState('');
  const [newArtAuthor, setNewArtAuthor] = useState('تحریریه کی خالیه');
  const [newArtReadTime, setNewArtReadTime] = useState('۳ دقیقه مطالعه');
  const [newArtReadMinutes, setNewArtReadMinutes] = useState('');
  const [newArtImage, setNewArtImage] = useState('');
  const [newArtExcerpt, setNewArtExcerpt] = useState('');
  const [newArtBody, setNewArtBody] = useState('');

  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageSubtitle, setNewPageSubtitle] = useState('');
  const [newPageMetaDesc, setNewPageMetaDesc] = useState('');
  const [newPageSectionHeading, setNewPageSectionHeading] = useState('');
  const [newPageSectionBody, setNewPageSectionBody] = useState('');
  const [newPageShowInHeader, setNewPageShowInHeader] = useState(true);

  // New Category form
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catServiceLabel, setCatServiceLabel] = useState('خدمت');
  const [catBookingNoun, setCatBookingNoun] = useState('نوبت');
  const [catBookingVerb, setCatBookingVerb] = useState('رزرو نوبت');
  const [catTheme, setCatTheme] = useState<ThemePresetId>('neutral');
  const [catImageDraft, setCatImageDraft] = useState<string>('');
  const [catVariantSeed, setCatVariantSeed] = useState(0);
  const [catImageError, setCatImageError] = useState<string | null>(null);
  const [catUploadBusy, setCatUploadBusy] = useState(false);
  const draftUploadInputRef = useRef<HTMLInputElement>(null);
  const [rowImageTargetId, setRowImageTargetId] = useState<string | null>(null);
  const [rowVariantByCat, setRowVariantByCat] = useState<Record<string, number>>({});
  const rowUploadInputRef = useRef<HTMLInputElement>(null);

  // New Feature Catalog item form
  const [featKey, setFeatKey] = useState('');
  const [featName, setFeatName] = useState('');
  const [featDesc, setFeatDesc] = useState('');
  const [featGroup, setFeatGroup] = useState<FeatureCatalogItem['group']>('growth');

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

  const patchSiteConfig = (updater: (prev: SiteConfig) => SiteConfig) => {
    onUpdateSiteConfig(updater(siteConfig));
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'نمای کلی', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'plans', label: 'پلن‌ها و محدودیت‌ها', icon: <Sliders className="w-4 h-4" /> },
    { id: 'menus', label: 'منوها و زیرمنوها', icon: <ListTree className="w-4 h-4" /> },
    {
      id: 'cms',
      label: 'محتوای سایت و صفحات',
      icon: <FileEdit className="w-4 h-4" />,
      badge: unreadContactCount > 0 ? unreadContactCount : undefined,
    },
    { id: 'catalog', label: 'کاتالوگ امکانات', icon: <Layers className="w-4 h-4" /> },
    { id: 'tenants', label: 'کسب‌وکارها', icon: <Building2 className="w-4 h-4" /> },
    { id: 'categories', label: 'دسته‌بندی‌های شغلی', icon: <Tag className="w-4 h-4" /> },
    {
      id: 'tickets',
      label: 'تیکت‌های مدیران',
      icon: <LifeBuoy className="w-4 h-4" />,
      badge: pendingTicketCount > 0 ? pendingTicketCount : undefined,
    },
    { id: 'users', label: 'کاربران و یادآورها', icon: <Users className="w-4 h-4" /> },
  ];

  const handleGenerateDraftImage = () => {
    setCatImageError(null);
    const nextVariant = catVariantSeed + 1;
    setCatVariantSeed(nextVariant);
    const generated = generateArchitecturalStorefrontWebP({
      name: catName.trim() || 'کسب‌وکار جدید',
      slug: catSlug.trim() || 'custom-category',
      themePreset: catTheme,
      variantIndex: nextVariant,
    });
    if (generated) {
      setCatImageDraft(generated);
    }
  };

  const handleDraftUploadChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatImageError(null);
    setCatUploadBusy(true);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      setCatImageDraft(dataUrl);
    } catch (err) {
      setCatImageError(
        err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
      );
    } finally {
      setCatUploadBusy(false);
    }
  };

  const handleRowUploadChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetId = rowImageTargetId;
    setRowImageTargetId(null);
    if (!file || !targetId) return;
    setCatImageError(null);
    setCatUploadBusy(true);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      onUpdateCategoryImage(targetId, dataUrl);
    } catch (err) {
      setCatImageError(
        err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
      );
    } finally {
      setCatUploadBusy(false);
    }
  };

  const handleAddCatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !catSlug.trim()) return;
    const cleanedSlug = catSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');
    if (!cleanedSlug) return;

    const finalStreetImage =
      catImageDraft ||
      generateArchitecturalStorefrontWebP({
        name: catName.trim(),
        slug: cleanedSlug,
        themePreset: catTheme,
        variantIndex: catVariantSeed,
      });

    onAddCategory({
      name: catName.trim(),
      slug: cleanedSlug,
      description: `خدمات تخصصی ${catName.trim()}`,
      themePreset: catTheme,
      serviceLabel: catServiceLabel.trim() || 'خدمت',
      bookingNoun: catBookingNoun.trim() || 'نوبت',
      bookingVerb: catBookingVerb.trim() || 'رزرو نوبت',
      coverImage: finalStreetImage || db.categories[0]?.coverImage || '',
      streetImage: finalStreetImage || undefined,
      isActive: true,
    });
    setCatName('');
    setCatSlug('');
    setCatBookingNoun('نوبت');
    setCatImageDraft('');
    setCatVariantSeed(0);
    setCatImageError(null);
  };

  const handleAddFeatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = featKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanedKey || !featName.trim()) return;
    onAddFeatureCatalogItem({
      key: cleanedKey,
      name: featName.trim(),
      description: featDesc.trim() || 'قابلیت اضافه‌شده به کاتالوگ مرکزی پلتفرم',
      group: featGroup,
      globallyEnabled: true,
    });
    setFeatKey('');
    setFeatName('');
    setFeatDesc('');
  };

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
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                کنترل مرکزی پلتفرم
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                ادمین کل کی خالیه
              </h2>
            </div>
            <nav className="hidden lg:flex lg:flex-col gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[44px] w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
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
            </nav>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  نمای کلی مدیریت پلتفرم کی‌خالیه
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  روی هر کارت کلیک کنید تا مستقیم به بخش مدیریت همان مورد منتقل شوید.
                </p>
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
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    مدیریت پلن‌های اشتراک، قیمت و محدودیت‌ها
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    هر تغییری اینجا ذخیره شود، بلافاصله در صفحه تعرفه‌ها، پنل مدیر و صفحه رزرو مشتری اعمال می‌شود. برای مقدار «نامحدود» عدد ۱- وارد کنید.
                  </p>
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
                        placeholder="مثلاً: سازمانی یا وی‌آی‌پی"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                      />
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        تیتر اصلی کارت تعرفه برای کاربران و مدیران
                      </span>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        قیمت ماهانه (تومان)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={newPlanPrice}
                        onChange={(e) => setNewPlanPrice(e.target.value)}
                        placeholder="490000"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                      />
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        برای پلن رایگان عدد ۰ وارد کنید
                      </span>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        مخاطب هدف / زیرعنوان کوتاه
                      </label>
                      <input
                        type="text"
                        value={newPlanAudience}
                        onChange={(e) => setNewPlanAudience(e.target.value)}
                        placeholder="مثلاً: کلینیک‌ها و مجموعه‌های چندشعبه‌ای"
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
                        placeholder="مثلاً: پرفروش"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        ترتیب نمایش
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={newPlanOrder}
                        onChange={(e) => setNewPlanOrder(e.target.value)}
                        placeholder={String(db.plans.length + 1)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        سقف خدمات (۱- = نامحدود)
                      </label>
                      <input
                        type="number"
                        min={-1}
                        value={newPlanMaxServices}
                        onChange={(e) => setNewPlanMaxServices(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        سقف گالری (۱- = نامحدود)
                      </label>
                      <input
                        type="number"
                        min={-1}
                        value={newPlanMaxGallery}
                        onChange={(e) => setNewPlanMaxGallery(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        سقف نوبت ماهانه
                      </label>
                      <input
                        type="number"
                        min={-1}
                        value={newPlanMaxBookings}
                        onChange={(e) => setNewPlanMaxBookings(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      نکات برجسته اختصاصی کارت پلن (اختیاری - هر خط یک مورد)
                    </label>
                    <textarea
                      rows={2}
                      value={newPlanHighlights}
                      onChange={(e) => setNewPlanHighlights(e.target.value)}
                      placeholder="ثبت تا ۲۰ خدمت و پکیج تخصصی&#10;درگاه رزرو آنلاین با محاسبه خودکار بیعانه"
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
                            <span className="truncate">{feat.name}</span>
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
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              قیمت ماهانه (تومان)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={50000}
                              value={plan.monthlyPrice}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  monthlyPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              سقف خدمات ({formatLimitValue(plan.limits.maxServices)})
                            </label>
                            <input
                              type="number"
                              min={-1}
                              value={plan.limits.maxServices}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  limits: {
                                    ...plan.limits,
                                    maxServices: parseInt(e.target.value, 10) || -1,
                                  },
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              سقف گالری ({formatLimitValue(plan.limits.maxGalleryItems)})
                            </label>
                            <input
                              type="number"
                              min={-1}
                              value={plan.limits.maxGalleryItems}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  limits: {
                                    ...plan.limits,
                                    maxGalleryItems: parseInt(e.target.value, 10) || -1,
                                  },
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </div>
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
                              placeholder="مثلاً: مناسب سالن‌ها و مجموعه‌های پرمراجعه"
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
                              placeholder="مثلاً: پرفروش / اقتصادی"
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              ترتیب نمایش در صفحه تعرفه‌ها
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={plan.displayOrder ?? ''}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                onUpdatePlan({
                                  ...plan,
                                  displayOrder: Number.isFinite(v) ? v : undefined,
                                });
                              }}
                              placeholder="۱، ۲، ۳..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-center">
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                              سقف نوبت ماهانه ({formatLimitValue(plan.limits.maxMonthlyBookings)})
                            </label>
                            <input
                              type="number"
                              min={-1}
                              value={plan.limits.maxMonthlyBookings}
                              onChange={(e) =>
                                onUpdatePlan({
                                  ...plan,
                                  limits: {
                                    ...plan.limits,
                                    maxMonthlyBookings: parseInt(e.target.value, 10) || -1,
                                  },
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          </div>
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
                            placeholder="اگر پر شود، جایگزین لیست خودکار امکانات در کارت صفحه تعرفه‌ها می‌شود..."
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
                                  <span className="truncate">{feat.name}</span>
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
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت ماژولار منو و زیرمنوهای هدر
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  هر آیتم جدید یا زیرمنویی که اینجا اضافه، مخفی یا حذف کنید بلافاصله در هدر دسکتاپ و منوی کشویی موبایل اعمال می‌شود (آماده اتصال به منوهای پیشخوان وردپرس).
                </p>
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
                    placeholder="مثال: مجله آموزشی"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    نوع مقصد لینک
                  </label>
                  <select
                    value={newMenuAction}
                    onChange={(e) => setNewMenuAction(e.target.value as NavActionType)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="view">صفحه داخلی</option>
                    <option value="custom_page">برگه سفارشی</option>
                    <option value="scroll_directory">لیست کسب‌وکارها</option>
                    <option value="category">فیلتر دسته‌بندی</option>
                    <option value="tenant">صفحه کسب‌وکار</option>
                    <option value="scroll_how">بخش راهنما</option>
                  </select>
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
                    placeholder="about / contact / plans"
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
                    <select
                      value={newMenuIcon}
                      onChange={(e) =>
                        setNewMenuIcon(e.target.value as MobileNavIconName | '')
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="">بدون آیکون</option>
                      {MENU_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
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
                      placeholder="/icon.svg یا https://.../favicon.png"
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
                                  placeholder="مثال: تعرفه‌ها"
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  نوع مقصد منو
                                </label>
                                <select
                                  value={editingMenuDraft.actionType}
                                  onChange={(e) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      actionType: e.target.value as NavActionType,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                                >
                                  <option value="view">صفحه داخلی</option>
                                  <option value="custom_page">برگه سفارشی</option>
                                  <option value="scroll_directory">لیست کسب‌وکارها</option>
                                  <option value="category">فیلتر دسته‌بندی</option>
                                  <option value="tenant">صفحه کسب‌وکار</option>
                                  <option value="scroll_how">بخش راهنما</option>
                                </select>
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
                                  placeholder="plans / about"
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                              <div className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                  آیکون پیش‌فرض (اختیاری)
                                </label>
                                <select
                                  value={editingMenuDraft.iconName}
                                  onChange={(e) =>
                                    setEditingMenuDraft({
                                      ...editingMenuDraft,
                                      iconName: e.target.value as MobileNavIconName | '',
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                                >
                                  <option value="">بدون آیکون</option>
                                  {MENU_ICON_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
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
                                  placeholder="/icon.svg یا https://.../favicon.png"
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
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {menu.label}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num truncate">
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
                            placeholder="مثلاً: قوانین رزرو"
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
                            placeholder="نمایش زیر لینک در منوی کشویی..."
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
                            placeholder="plans / cat-cafe"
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

              <AdminMenusAndRoadmapEditor
                siteConfig={siteConfig}
                onUpdateSiteConfig={onUpdateSiteConfig}
              />

              <AdminPanelMenusEditor
                siteConfig={siteConfig}
                onUpdateSiteConfig={onUpdateSiteConfig}
              />
            </div>
          )}

          {tab === 'catalog' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  کاتالوگ مرکزی امکانات (Feature Catalog)
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  هر قابلیت جدیدی که اینجا اضافه کنید، بدون نیاز به تغییر کد، به‌صورت خودکار وارد ماتریس پلن‌ها می‌شود.
                </p>
              </div>

              <form
                onSubmit={handleAddFeatSubmit}
                className="kk-surface rounded-2xl p-6 space-y-4"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ثبت قابلیت جدید در سیستم
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      کلید سیستمی قابلیت (انگلیسی)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={featKey}
                      onChange={(e) => setFeatKey(e.target.value)}
                      placeholder="discount_codes"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      فقط حروف انگلیسی کوچک و زیرخط (مثل vip_club)
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      عنوان فارسی قابلیت
                    </label>
                    <input
                      type="text"
                      value={featName}
                      onChange={(e) => setFeatName(e.target.value)}
                      placeholder="کدهای تخفیف اختصاصی"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      در کارت تعرفه‌ها و پنل مدیران نمایش داده می‌شود
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      گروه دسته‌بندی قابلیت
                    </label>
                    <select
                      value={featGroup}
                      onChange={(e) => setFeatGroup(e.target.value as FeatureCatalogItem['group'])}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="profile">پروفایل</option>
                      <option value="booking">رزرو و پرداخت</option>
                      <option value="growth">رشد و بازاریابی</option>
                      <option value="branding">برندسازی</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    توضیح کاربرد قابلیت برای مدیران
                  </label>
                  <input
                    type="text"
                    value={featDesc}
                    onChange={(e) => setFeatDesc(e.target.value)}
                    placeholder="مثلاً: صدور کد تخفیف درصدی و مناسبتی برای مشتریان بازگشتی..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن به کاتالوگ</span>
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {db.featureCatalog.map((feat) => (
                  <div
                    key={feat.key}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {feat.name}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                          {feat.key}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {feat.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: feat.globallyEnabled ? 'غیرفعال‌سازی سراسری قابلیت' : 'فعال‌سازی سراسری قابلیت',
                          message: feat.globallyEnabled
                            ? `قابلیت «${feat.name}» برای تمام کسب‌وکارها خاموش می‌شود. ادامه می‌دهید؟`
                            : `قابلیت «${feat.name}» در کل سیستم فعال می‌شود. ادامه می‌دهید؟`,
                          confirmLabel: feat.globallyEnabled ? 'خاموش کردن' : 'فعال‌سازی',
                          tone: feat.globallyEnabled ? 'danger' : 'default',
                          onConfirm: () => onToggleGlobalFeature(feat.key),
                        })
                      }
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        feat.globallyEnabled
                          ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/25'
                          : 'border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/25'
                      }`}
                    >
                      {feat.globallyEnabled ? 'فعال در کل سیستم' : 'خاموش سراسری'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'tenants' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت کسب‌وکارهای عضو و سفارشی‌سازی امکانات مدیران
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  می‌توانید پلن هر کسب‌وکار را تغییر دهید یا با دکمه «سفارشی‌سازی قابلیت» امکانات و سقف سهمیه هر مدیر را به‌صورت فردی کم یا زیاد کنید.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] text-sm text-right">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <th className="py-3 px-5 min-w-[200px]">کسب‌وکار</th>
                        <th className="py-3 px-4 whitespace-nowrap">صنف</th>
                        <th className="py-3 px-4 min-w-[140px] whitespace-nowrap">پلن اشتراک</th>
                        <th className="py-3 px-4 whitespace-nowrap">نوبت‌ها</th>
                        <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                        <th className="py-3 px-4 whitespace-nowrap">شخصی‌سازی</th>
                        <th className="py-3 px-5 whitespace-nowrap">صفحه</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {db.tenants.map((t) => {
                        const cat = db.categories.find((c) => c.id === t.categoryId);
                        const apptCount = db.appointments.filter((a) => a.tenantId === t.id).length;
                        const overrideExpanded = expandedTenantOverrideId === t.id;
                        const featOverrideCount = Object.keys(t.featureOverrides ?? {}).length;
                        const limitOverrideCount = Object.keys(t.limitOverrides ?? {}).length;
                        return (
                          <Fragment key={t.id}>
                            <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                              <td className="py-3.5 px-5">
                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                  {t.name}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                                  /business/{t.slug}
                                </div>
                                <div className="flex flex-wrap gap-1.5 mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                                  {Object.keys(t.dateOverrides ?? {}).length > 0 && (
                                    <span>
                                      {toPersianDigits(Object.keys(t.dateOverrides ?? {}).length)} روز خاص
                                    </span>
                                  )}
                                  {(t.seatingConfig?.hasIndoor || t.seatingConfig?.hasOutdoor) && (
                                    <span>
                                      نقشه سالن:
                                      {t.seatingConfig.hasIndoor ? ' بسته' : ''}
                                      {t.seatingConfig.hasIndoor && t.seatingConfig.hasOutdoor ? ' +' : ''}
                                      {t.seatingConfig.hasOutdoor ? ' باز' : ''}
                                    </span>
                                  )}
                                  <span>
                                    {toPersianDigits((db.reviews ?? []).filter((r) => r.tenantId === t.id).length)} نظر
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                {cat?.name ?? '—'}
                              </td>
                              <td className="py-3.5 px-4">
                                <select
                                  value={t.planId}
                                  onChange={(e) => onChangeTenantPlan(t.id, e.target.value)}
                                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                                >
                                  {db.plans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3.5 px-4 text-xs tabular-nums">
                                {toPersianDigits(apptCount)}
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: t.isActive ? 'غیرفعال‌سازی کسب‌وکار' : 'فعال‌سازی کسب‌وکار',
                                      message: t.isActive
                                        ? `صفحه نوبت‌دهی «${t.name}» موقتاً مسدود می‌شود. مطمئن هستید؟`
                                        : `صفحه نوبت‌دهی «${t.name}» دوباره فعال می‌شود. ادامه می‌دهید؟`,
                                      confirmLabel: t.isActive ? 'مسدودسازی' : 'فعال‌سازی',
                                      tone: t.isActive ? 'danger' : 'default',
                                      onConfirm: () => onToggleTenantActive(t.id),
                                    })
                                  }
                                  className={`text-xs font-semibold cursor-pointer ${
                                    t.isActive
                                      ? 'text-emerald-700 dark:text-emerald-400 hover:underline'
                                      : 'text-rose-600 dark:text-rose-400 hover:underline'
                                  }`}
                                >
                                  {t.isActive ? 'فعال (غیرفعال‌سازی)' : 'مسدود (فعال‌سازی)'}
                                </button>
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedTenantOverrideId(overrideExpanded ? null : t.id)
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                    overrideExpanded
                                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                                      : featOverrideCount + limitOverrideCount > 0
                                        ? 'border-teal-600/50 bg-teal-50 dark:bg-teal-950/35 text-teal-800 dark:text-teal-200'
                                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {overrideExpanded
                                    ? 'بستن تنظیمات'
                                    : featOverrideCount + limitOverrideCount > 0
                                      ? `سفارشی (${toPersianDigits(featOverrideCount + limitOverrideCount)})`
                                      : 'سفارشی‌سازی قابلیت'}
                                </button>
                              </td>
                              <td className="py-3.5 px-5">
                                <button
                                  type="button"
                                  onClick={() => onOpenTenant(t.slug)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>باز کردن</span>
                                </button>
                              </td>
                            </tr>

                            {overrideExpanded && (
                              <tr key={`${t.id}-override`} className="bg-slate-50/80 dark:bg-slate-950/60">
                                <td colSpan={7} className="p-5 space-y-5">
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                                      تنظیم اختصاصی قابلیت‌ها و سهمیه برای «{t.name}»
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDialog({
                                          title: 'بازگردانی سهمیه به پیش‌فرض پلن',
                                          message: `تمام تنظیمات اختصاصی «${t.name}» حذف شده و به مقادیر پلن بازمی‌گردد. ادامه می‌دهید؟`,
                                          confirmLabel: 'بازگردانی',
                                          tone: 'danger',
                                          onConfirm: () => onUpdateTenantOverrides(t.id, {}, {}),
                                        })
                                      }
                                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                    >
                                      بازگردانی همه به پیش‌فرض پلن
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
                                    {db.featureCatalog.map((feat) => {
                                      const ov = t.featureOverrides?.[feat.key];
                                      const selectVal =
                                        ov === true ? 'enable' : ov === false ? 'disable' : 'inherit';
                                      return (
                                        <div
                                          key={feat.key}
                                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                        >
                                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                            {feat.name}
                                          </span>
                                          <select
                                            value={selectVal}
                                            onChange={(e) => {
                                              const nextFeat = { ...(t.featureOverrides ?? {}) };
                                              if (e.target.value === 'inherit') {
                                                delete nextFeat[feat.key];
                                              } else {
                                                nextFeat[feat.key] = e.target.value === 'enable';
                                              }
                                              onUpdateTenantOverrides(
                                                t.id,
                                                nextFeat,
                                                t.limitOverrides ?? {},
                                              );
                                            }}
                                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] font-semibold text-slate-900 dark:text-slate-100"
                                          >
                                            <option value="inherit">مطابق پلن</option>
                                            <option value="enable">فعال اختصاصی</option>
                                            <option value="disable">غیرفعال اختصاصی</option>
                                          </select>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                                    {(
                                      [
                                        { key: 'maxServices', label: 'سقف خدمات اختصاصی (خالی = پیش‌فرض)' },
                                        { key: 'maxGalleryItems', label: 'سقف گالری اختصاصی (-۱ = نامحدود)' },
                                        { key: 'maxMonthlyBookings', label: 'سقف نوبت ماهانه اختصاصی' },
                                      ] as const
                                    ).map((field) => {
                                      const val = t.limitOverrides?.[field.key];
                                      return (
                                        <div key={field.key} className="space-y-1">
                                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                                            {field.label}
                                          </label>
                                          <input
                                            type="number"
                                            min={-1}
                                            value={val !== undefined ? val : ''}
                                            placeholder="مطابق پلن"
                                            onChange={(e) => {
                                              const nextLimits: Partial<PlanLimits> = {
                                                ...(t.limitOverrides ?? {}),
                                              };
                                              if (e.target.value === '') {
                                                delete nextLimits[field.key];
                                              } else {
                                                const parsed = parseInt(e.target.value, 10);
                                                if (!Number.isNaN(parsed)) {
                                                  nextLimits[field.key] = Math.max(-1, parsed);
                                                }
                                              }
                                              onUpdateTenantOverrides(
                                                t.id,
                                                t.featureOverrides ?? {},
                                                nextLimits,
                                              );
                                            }}
                                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  مدیریت دسته‌بندی‌های شغلی و تصاویر خیابان
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  صنف جدید اضافه کنید؛ با کلیک یک دکمه تصویر ویترین مربعی برایش بسازید یا تصویر دلخواه خودتان را قرار دهید تا مستقیم در بخش خیابان صفحه اصلی نمایش داده شود.
                </p>
              </div>

              {catImageError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                >
                  {catImageError}
                </div>
              )}

              <input
                ref={draftUploadInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleDraftUploadChange}
              />
              <input
                ref={rowUploadInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleRowUploadChange}
              />

              <form
                onSubmit={handleAddCatSubmit}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row gap-6 items-start"
              >
                <div className="flex-1 w-full grid grid-cols-2 gap-3 sm:gap-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      نام صنف
                    </label>
                    <input
                      type="text"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="مثال: کلینیک دندان‌پزشکی"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      اسلاگ انگلیسی
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={catSlug}
                      onChange={(e) => setCatSlug(e.target.value)}
                      placeholder="dental"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      عنوان خدمت
                    </label>
                    <input
                      type="text"
                      value={catServiceLabel}
                      onChange={(e) => setCatServiceLabel(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      واژه اصلی (نوبت / رزرو / پذیرش)
                    </label>
                    <input
                      type="text"
                      value={catBookingNoun}
                      onChange={(e) => setCatBookingNoun(e.target.value)}
                      placeholder="مثلاً: رزرو"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      فعل دکمه رزرو
                    </label>
                    <input
                      type="text"
                      value={catBookingVerb}
                      onChange={(e) => setCatBookingVerb(e.target.value)}
                      placeholder="رزرو نوبت یا رزرو میز"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      تم بصری
                    </label>
                    <select
                      value={catTheme}
                      onChange={(e) => setCatTheme(e.target.value as ThemePresetId)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="neutral">عمومی مینیمال</option>
                      <option value="barber">آرایشگاه مردانه</option>
                      <option value="beauty">سالن زیبایی</option>
                      <option value="gamenet">گیم‌نت</option>
                      <option value="mechanic">تعمیرگاه</option>
                      <option value="cafe">کافه</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-4 text-xs font-bold cursor-pointer min-h-[40px]"
                    >
                      افزودن دسته‌بندی به خیابان و سایت
                    </button>
                  </div>
                </div>

                {/* Live square 1:1 storefront builder & uploader */}
                <div className="w-full lg:w-64 shrink-0 flex flex-row lg:flex-col items-center gap-4 pt-1 lg:pt-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-6">
                  <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
                    {catImageDraft ? (
                      <>
                        <SafeImage
                          src={catImageDraft}
                          alt={catName || 'پیش‌نمایش ویترین'}
                          className="w-full h-full object-cover object-bottom"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-2.5 pt-6 pb-2">
                          <div className="text-[11px] font-bold text-white truncate">
                            {catName.trim() || 'نام دسته‌بندی'}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-3 text-center text-slate-500 dark:text-slate-400">
                        <ImagePlus className="w-6 h-6 opacity-70" />
                        <span className="text-[11px] leading-4">
                          پیش‌نمایش مربعی ویترین
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <button
                      type="button"
                      onClick={handleGenerateDraftImage}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-3 py-2 text-xs font-semibold cursor-pointer min-h-[36px]"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>
                        {catImageDraft ? 'طراحی مجدد تصویر ویترین' : 'ساخت تصویر ویترین'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={catUploadBusy}
                      onClick={() => draftUploadInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-semibold cursor-pointer min-h-[36px] disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{catUploadBusy ? 'در حال پردازش...' : 'آپلود تصویر دلخواه'}</span>
                    </button>

                    {catImageDraft && (
                      <button
                        type="button"
                        onClick={() => setCatImageDraft('')}
                        className="w-full text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer py-0.5"
                      >
                        حذف پیش‌نمایش
                      </button>
                    )}
                  </div>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {db.categories.map((cat) => {
                  const thumbSrc = resolveCategoryStreetImage(cat, STREET_IMAGES);
                  return (
                    <div
                      key={cat.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
                          <SafeImage
                            src={thumbSrc}
                            alt={cat.name}
                            className="w-full h-full object-cover object-bottom"
                            fallbackLabel={cat.name}
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {cat.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            اسلاگ: {cat.slug} · خدمت: {cat.serviceLabel} · واژه: {cat.bookingNoun ?? 'نوبت'} · دکمه: {cat.bookingVerb}
                          </div>
                          {onUpdateCategory && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                              <span className="text-slate-500 dark:text-slate-400">واژه نمایشی:</span>
                              {(['نوبت', 'رزرو', 'پذیرش'] as const).map((nounOption) => (
                                <button
                                  key={nounOption}
                                  type="button"
                                  onClick={() => onUpdateCategory(cat.id, { bookingNoun: nounOption })}
                                  className={`rounded-md border px-2 py-0.5 font-semibold cursor-pointer ${
                                    (cat.bookingNoun ?? 'نوبت') === nounOption
                                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  {nounOption}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const nextVar = (rowVariantByCat[cat.id] ?? 0) + 1;
                            setRowVariantByCat((prev) => ({ ...prev, [cat.id]: nextVar }));
                            const img = generateArchitecturalStorefrontWebP({
                              name: cat.name,
                              slug: cat.slug,
                              themePreset: cat.themePreset,
                              variantIndex: nextVar,
                            });
                            if (img) onUpdateCategoryImage(cat.id, img);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Wand2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                          <span>ساخت تصویر جدید</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRowImageTargetId(cat.id);
                            rowUploadInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>آپلود عکس</span>
                        </button>

                        {cat.streetImage && STREET_IMAGES[cat.slug as keyof typeof STREET_IMAGES] && (
                          <button
                            type="button"
                            onClick={() => onUpdateCategoryImage(cat.id, undefined)}
                            title="بازگردانی تصویر پیش‌فرض خیابان"
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>پیش‌فرض</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: cat.isActive ? 'مخفی کردن صنف' : 'فعال‌سازی صنف',
                              message: cat.isActive
                                ? `صنف «${cat.name}» در فهرست عمومی مخفی می‌شود. ادامه می‌دهید؟`
                                : `صنف «${cat.name}» دوباره نمایش داده می‌شود. ادامه می‌دهید؟`,
                              confirmLabel: cat.isActive ? 'مخفی کردن' : 'فعال‌سازی',
                              tone: cat.isActive ? 'danger' : 'default',
                              onConfirm: () => onToggleCategoryActive(cat.id),
                            })
                          }
                          className={`text-xs font-semibold cursor-pointer px-2 py-1 ${
                            cat.isActive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {cat.isActive ? 'فعال (مخفی کردن)' : 'غیرفعال (فعال‌سازی)'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'users' && (() => {
            const q = userSearch.trim().toLowerCase();
            const qDigits = userSearch.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
            const filteredUsers = db.users.filter((u) => {
              if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
              if (userStatusFilter === 'active' && u.isDisabled) return false;
              if (userStatusFilter === 'disabled' && !u.isDisabled) return false;
              if (!q) return true;
              return (
                u.name.toLowerCase().includes(q) ||
                u.phone.includes(qDigits) ||
                (u.email?.toLowerCase().includes(q) ?? false) ||
                (u.city?.toLowerCase().includes(q) ?? false)
              );
            });
            const roleLabel = (r: UserRole) =>
              r === 'admin' ? 'ادمین کل' : r === 'manager' ? 'مدیر کسب‌وکار' : 'مشتری';
            const getUserBookingCount = (u: User) =>
              db.appointments.filter((a) => a.customerId === u.id || a.customerPhone === u.phone).length;
            const getTenantName = (tenantId?: string) =>
              tenantId ? db.tenants.find((t) => t.id === tenantId)?.name : undefined;

            return (
              <div className="space-y-8">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                        مدیریت کاربران ثبت‌شده ({toPersianDigits(filteredUsers.length)} از {toPersianDigits(db.users.length)})
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        اطلاعات هویتی، نقش، کسب‌وکار متصل، وضعیت فعال/غیرفعال و رمز عبور کاربران را به‌صورت کامل ویرایش کنید.
                      </p>
                    </div>
                  </div>

                  {/* Search & filters */}
                  <div className="kk-surface rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6 relative">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="جستجو بر اساس نام، شماره موبایل، ایمیل یا شهر..."
                        aria-label="جستجوی کاربر"
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-9 pl-8 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                      />
                      {userSearch && (
                        <button
                          type="button"
                          onClick={() => setUserSearch('')}
                          aria-label="پاک‌کردن جستجو"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={userRoleFilter}
                        onChange={(e) => setUserRoleFilter(e.target.value as 'all' | UserRole)}
                        aria-label="فیلتر نقش کاربری"
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
                      >
                        <option value="all">همه نقش‌ها</option>
                        <option value="customer">مشتری</option>
                        <option value="manager">مدیر کسب‌وکار</option>
                        <option value="admin">ادمین کل</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={userStatusFilter}
                        onChange={(e) => setUserStatusFilter(e.target.value as 'all' | 'active' | 'disabled')}
                        aria-label="فیلتر وضعیت حساب"
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
                      >
                        <option value="all">همه وضعیت‌ها</option>
                        <option value="active">فقط فعال</option>
                        <option value="disabled">فقط غیرفعال / مسدود</option>
                      </select>
                    </div>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
                    {filteredUsers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        کاربری مطابق فیلترهای انتخابی یافت نشد.
                      </div>
                    ) : (
                      filteredUsers.map((u) => {
                        const linkedName = getTenantName(u.tenantId);
                        const bookingCount = getUserBookingCount(u);
                        return (
                          <div key={`mob-u-${u.id}`} className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                  {u.name}
                                </div>
                                <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                                  {u.phone}{u.email ? ` · ${u.email}` : ''}
                                </div>
                              </div>
                              <span
                                className={`text-[11px] font-bold shrink-0 ${
                                  u.isDisabled
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {u.isDisabled ? 'مسدود' : 'فعال'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
                              <span className="font-semibold text-teal-700 dark:text-blue-400">{roleLabel(u.role)}</span>
                              {u.city && <span>{u.city}</span>}
                              {linkedName && <span>مجموعه: {linkedName}</span>}
                              <span>{toPersianDigits(bookingCount)} رزرو/نوبت</span>
                            </div>
                            {onAdminUpdateUser && (
                              <button
                                type="button"
                                onClick={() => openEditUserModal(u)}
                                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-teal-600 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>ویرایش کامل کاربر</span>
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block kk-surface rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[780px] text-sm text-right">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            <th className="py-3 px-4 min-w-[170px]">کاربر</th>
                            <th className="py-3 px-4 whitespace-nowrap">موبایل / ایمیل</th>
                            <th className="py-3 px-4 min-w-[150px]">نقش و کسب‌وکار</th>
                            <th className="py-3 px-4 whitespace-nowrap">فعالیت</th>
                            <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                            <th className="py-3 px-4 text-left whitespace-nowrap">عملیات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredUsers.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                                کاربری مطابق فیلترهای انتخابی یافت نشد.
                              </td>
                            </tr>
                          ) : (
                            filteredUsers.map((u) => {
                              const linkedName = getTenantName(u.tenantId);
                              const bookingCount = getUserBookingCount(u);
                              return (
                                <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                                  <td className="py-3 px-4">
                                    <div className="font-bold text-slate-900 dark:text-slate-100">{u.name}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {u.city || 'شهر ثبت‌نشده'}
                                      {u.specialtyTitle ? ` · ${u.specialtyTitle}` : ''}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="font-mono-num text-xs text-slate-700 dark:text-slate-200">{u.phone}</div>
                                    {u.email && (
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">{u.email}</div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-xs">
                                    <div className="font-semibold text-teal-700 dark:text-blue-400">{roleLabel(u.role)}</div>
                                    {linkedName && (
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{linkedName}</div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                                    {toPersianDigits(bookingCount)} رزرو
                                  </td>
                                  <td className="py-3 px-4 text-xs font-bold">
                                    <span
                                      className={
                                        u.isDisabled
                                          ? 'text-rose-700 dark:text-rose-400'
                                          : 'text-emerald-700 dark:text-emerald-400'
                                      }
                                    >
                                      {u.isDisabled ? 'مسدود' : 'فعال'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-left">
                                    {onAdminUpdateUser && (
                                      <button
                                        type="button"
                                        onClick={() => openEditUserModal(u)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>ویرایش کامل</span>
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                    صف یادآورها و پیامک‌های آزمایشی ({toPersianDigits(db.notifications.length)})
                  </h2>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  {db.notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      هنوز یادآوری ثبت نشده است.
                    </div>
                  ) : (
                    db.notifications.map((n) => (
                      <div key={n.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {n.recipientName}{' '}
                            <span className="font-mono-num text-slate-500 dark:text-slate-400 font-normal">
                              ({n.recipientPhone})
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-400">{n.message}</p>
                        </div>
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            n.status === 'sent'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {n.status === 'sent' ? 'ارسال‌شده (آزمایشی)' : 'زمان‌بندی‌شده'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            );
          })()}
          {tab === 'cms' && (
            <div className="space-y-6">
              <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    مدیریت محتوای سایت، صفحات، مقالات و پیوند یکتا
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                    متن‌ها، لوگو و دکمه‌های هدر، فوتر، صفحات داخلی، سئو، مقالات و برگه‌های سفارشی را بدون کدنویسی تغییر دهید.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: 'بازنشانی کل متن‌های سایت',
                      message: 'تمام تغییرات متنی و تنظیمات پیش‌فرض سایت بازنشانی می‌شوند. این کار قابل برگشت نیست.',
                      confirmLabel: 'بازنشانی به پیش‌فرض',
                      tone: 'danger',
                      onConfirm: () => onUpdateSiteConfig(createDefaultSiteConfig()),
                    })
                  }
                  className="self-start sm:self-center shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>بازنشانی متن‌ها به پیش‌فرض</span>
                </button>
              </div>

              {cmsUploadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200"
                >
                  {cmsUploadError}
                </div>
              )}

              {/* Sub-navigation */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {(
                  [
                    { id: 'header_footer', label: 'هدر و فوتر' },
                    { id: 'layout_theme', label: 'چیدمان صفحه اصلی و پالت رنگی' },
                    { id: 'pages_texts', label: 'متون صفحات و سئو' },
                    { id: 'articles_reviews', label: 'مقالات، نظرات و ارتباط' },
                    {
                      id: 'custom_inbox',
                      label: `صفحات سفارشی و پیام‌ها (${toPersianDigits(contactMessages.length)})`,
                    },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCmsSubTab(sub.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                      cmsSubTab === sub.id
                        ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-400'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {cmsSubTab === 'layout_theme' && (
                <AdminLayoutAndThemeEditor
                  siteConfig={siteConfig}
                  onUpdateSiteConfig={onUpdateSiteConfig}
                />
              )}

              {cmsSubTab === 'header_footer' && (
                <div className="space-y-6">
                  {/* Header Editor */}
                  <div className="kk-surface rounded-2xl p-6 space-y-5">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      شخصی‌سازی هدر و لوگو سایت
                    </h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          بخش اول نام برند
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.brandFirst}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, brandFirst: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          بخش دوم نام برند (رنگی)
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.brandSecond}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, brandSecond: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          متن دکمه اصلی هدر
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.primaryCtaLabel}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, primaryCtaLabel: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          متن دکمه ورود
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.loginCtaLabel}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, loginCtaLabel: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-end">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          شعار یا زیرعنوان کنار لوگو
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.brandTagline ?? ''}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, brandTagline: e.target.value },
                            }))
                          }
                          placeholder="مثلاً: نوبت‌دهی آنلاین کسب‌وکارها"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          متن دکمه پنل (پس از ورود کاربر)
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.panelCtaLabel ?? ''}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, panelCtaLabel: e.target.value },
                            }))
                          }
                          placeholder="مثلاً: ورود به پنل"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          متن دکمه ثانویه هدر
                        </label>
                        <input
                          type="text"
                          value={siteConfig.header.secondaryCtaLabel ?? ''}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, secondaryCtaLabel: e.target.value },
                            }))
                          }
                          placeholder="مثلاً: مشاهده تعرفه‌ها"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteConfig.header.showSecondaryCta !== false}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            header: { ...prev.header, showSecondaryCta: e.target.checked },
                          }))
                        }
                        className="accent-teal-600 w-4 h-4"
                      />
                      <span>نمایش دکمه ثانویه در هدر دسکتاپ</span>
                    </label>

                    {/* Editable Header CTA Destinations */}
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          لینک مقصد دکمه‌های هدر
                        </h3>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                          مشخص کنید کلیک روی دکمه اصلی و ثانویه هدر در دسکتاپ و موبایل کاربر را به چه صفحه‌ای، بخشی از صفحه اصلی یا لینک خارجی هدایت کند.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:divide-x md:divide-x-reverse md:divide-slate-200 dark:md:divide-slate-800">
                        <div className="space-y-2.5 md:pl-4">
                          <div className="text-xs font-bold text-teal-700 dark:text-blue-400">
                            مقصد دکمه اصلی هدر («{siteConfig.header.primaryCtaLabel || 'دکمه اصلی'}»)
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                              نوع عملکرد دکمه اصلی
                            </label>
                            <select
                              value={siteConfig.header.primaryCtaAction ?? 'view'}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  header: {
                                    ...prev.header,
                                    primaryCtaAction: e.target.value as HeaderCtaAction,
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="view">بازکردن صفحه داخلی سایت</option>
                              <option value="scroll_directory">اسکرول به لیست کسب‌وکارها</option>
                              <option value="scroll_section">اسکرول به بخش دلخواه صفحه اصلی</option>
                              <option value="custom_page">بازکردن برگه سفارشی</option>
                              <option value="external_url">لینک خارجی (https://...)</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                              مقصد یا آدرس دکمه اصلی
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={siteConfig.header.primaryCtaTarget ?? ''}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  header: { ...prev.header, primaryCtaTarget: e.target.value },
                                }))
                              }
                              placeholder="businesses | plans | articles | register-business | https://..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              مثال صفحه داخلی: <span className="font-mono-num">businesses</span>، <span className="font-mono-num">plans</span>، <span className="font-mono-num">articles</span>، <span className="font-mono-num">about</span>، <span className="font-mono-num">contact</span> یا <span className="font-mono-num">register-business</span>
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2.5 md:pr-4 pt-4 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-slate-800">
                          <div className="text-xs font-bold text-teal-700 dark:text-blue-400">
                            مقصد دکمه ثانویه هدر («{siteConfig.header.secondaryCtaLabel || 'ثبت کسب‌وکار'}»)
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                              نوع عملکرد دکمه ثانویه
                            </label>
                            <select
                              value={siteConfig.header.secondaryCtaAction ?? 'view'}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  header: {
                                    ...prev.header,
                                    secondaryCtaAction: e.target.value as HeaderCtaAction,
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="view">بازکردن صفحه داخلی سایت</option>
                              <option value="scroll_directory">اسکرول به لیست کسب‌وکارها</option>
                              <option value="scroll_section">اسکرول به بخش دلخواه صفحه اصلی</option>
                              <option value="custom_page">بازکردن برگه سفارشی</option>
                              <option value="external_url">لینک خارجی (https://...)</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                              مقصد یا آدرس دکمه ثانویه
                            </label>
                            <input
                              type="text"
                              dir="ltr"
                              value={siteConfig.header.secondaryCtaTarget ?? ''}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  header: { ...prev.header, secondaryCtaTarget: e.target.value },
                                }))
                              }
                              placeholder="register-business | plans | contact | https://..."
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                            />
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              مثال: <span className="font-mono-num">register-business</span> برای ثبت کسب‌وکار جدید یا آدرس کامل خارجی مانند <span className="font-mono-num">https://example.com</span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {siteConfig.header.brandLogoImage &&
                        isSafeImageSrc(siteConfig.header.brandLogoImage) && (
                          <img
                            src={siteConfig.header.brandLogoImage}
                            alt="لوگوی سفارشی هدر"
                            className="w-10 h-10 rounded-xl object-cover border border-slate-300 dark:border-slate-700"
                          />
                        )}
                      <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-teal-600">
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود تصویر لوگوی هدر</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            setCmsUploadError(null);
                            try {
                              const url = await processCategoryUploadFile(f);
                              patchSiteConfig((prev) => ({
                                ...prev,
                                header: { ...prev.header, brandLogoImage: url },
                              }));
                            } catch (err) {
                              setCmsUploadError(
                                err instanceof Error ? err.message : 'آپلود لوگو انجام نشد.',
                              );
                            }
                          }}
                        />
                      </label>
                      {siteConfig.header.brandLogoImage && (
                        <button
                          type="button"
                          onClick={() =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              header: { ...prev.header, brandLogoImage: undefined },
                            }))
                          }
                          className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          بازگشت به لوگوتایپ متنی
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Footer Editor */}
                  <div className="kk-surface rounded-2xl p-6 space-y-5">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      تنظیمات کامل فوتر (ستون‌ها و متن‌ها)
                    </h2>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          برچسب ستون درباره ما
                        </label>
                        <input
                          type="text"
                          value={siteConfig.footer.aboutTitle}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              footer: { ...prev.footer, aboutTitle: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          تیتر ستون درباره ما
                        </label>
                        <input
                          type="text"
                          value={siteConfig.footer.aboutHeading}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              footer: { ...prev.footer, aboutHeading: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        توضیحات درباره ما در فوتر
                      </label>
                      <textarea
                        rows={2}
                        value={siteConfig.footer.aboutDescription}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            footer: { ...prev.footer, aboutDescription: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          یادداشت پایین کارت درباره ما
                        </label>
                        <input
                          type="text"
                          value={siteConfig.footer.aboutNote}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              footer: { ...prev.footer, aboutNote: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          متن کپی‌رایت پایین فوتر
                        </label>
                        <input
                          type="text"
                          value={siteConfig.footer.bottomTagline}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              footer: { ...prev.footer, bottomTagline: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {/* Footer Service Lists */}
                    {(
                      [
                        {
                          key: 'customerServices' as const,
                          titleKey: 'customerServicesTitle' as const,
                          heading: 'لینک‌های خدمات مشتریان',
                        },
                        {
                          key: 'managerServices' as const,
                          titleKey: 'managerServicesTitle' as const,
                          heading: 'لینک‌های خدمات مدیران کسب‌وکار',
                        },
                      ] as const
                    ).map((col) => (
                      <div key={col.key} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {col.heading}
                          </span>
                          <input
                            type="text"
                            value={siteConfig.footer[col.titleKey]}
                            onChange={(e) =>
                              patchSiteConfig((prev) => ({
                                ...prev,
                                footer: { ...prev.footer, [col.titleKey]: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-bold"
                          />
                        </div>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                          {siteConfig.footer[col.key].map((item, idx) => (
                            <div
                              key={item.id}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center py-2.5"
                            >
                              <input
                                type="checkbox"
                                checked={item.enabled}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    footer: {
                                      ...prev.footer,
                                      [col.key]: prev.footer[col.key].map((it, i) =>
                                        i === idx ? { ...it, enabled: e.target.checked } : it,
                                      ),
                                    },
                                  }))
                                }
                                className="accent-teal-600 sm:col-span-1 justify-self-center"
                              />
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    footer: {
                                      ...prev.footer,
                                      [col.key]: prev.footer[col.key].map((it, i) =>
                                        i === idx ? { ...it, label: e.target.value } : it,
                                      ),
                                    },
                                  }))
                                }
                                className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    footer: {
                                      ...prev.footer,
                                      [col.key]: prev.footer[col.key].map((it, i) =>
                                        i === idx ? { ...it, description: e.target.value } : it,
                                      ),
                                    },
                                  }))
                                }
                                className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                              />
                              <select
                                value={item.action}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    footer: {
                                      ...prev.footer,
                                      [col.key]: prev.footer[col.key].map((it, i) =>
                                        i === idx
                                          ? {
                                              ...it,
                                              action: e.target.value as typeof item.action,
                                            }
                                          : it,
                                      ),
                                    },
                                  }))
                                }
                                className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-[11px]"
                              >
                                <option value="map">نقشه</option>
                                <option value="businesses">کسب‌وکارها</option>
                                <option value="street">خیابان</option>
                                <option value="register-business">ثبت کسب‌وکار</option>
                                <option value="plans">پلن‌ها</option>
                                <option value="about">درباره ما</option>
                                <option value="contact">تماس با ما</option>
                                <option value="ticket">تیکت</option>
                                <option value="faq">سوالات</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cmsSubTab === 'pages_texts' && (
                <div className="space-y-6">
                  {/* Home Texts */}
                  <div className="kk-surface rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      متون صفحه اصلی (هیرو و عنوان بخش‌ها)
                    </h2>
                    <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                      {(
                        [
                          ['heroKickerPrefix', 'تیتر بالای هیرو'],
                          ['heroTitleLine1', 'عنوان خط اول هیرو'],
                          ['heroTitleAccent', 'عنوان رنگی هیرو'],
                          ['heroPrimaryBtn', 'دکمه اصلی هیرو'],
                          ['heroSecondaryBtn', 'دکمه دوم هیرو'],
                          ['mapSectionTitle', 'عنوان بخش نقشه'],
                          ['stepsTitle', 'عنوان ۴ قدم'],
                          ['featuresTitle', 'عنوان ویژگی‌ها'],
                          ['showcaseTitle', 'عنوان نمونه صفحات'],
                          ['guidesTitle', 'عنوان بخش مقالات'],
                          ['faqTitle', 'عنوان سوالات پرتکرار'],
                          ['finalCtaTitle', 'عنوان باکس پایانی'],
                        ] as const
                      ).map(([field, label]) => (
                        <div key={field} className="space-y-1">
                          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            {label}
                          </label>
                          <input
                            type="text"
                            value={siteConfig.home[field]}
                            onChange={(e) =>
                              patchSiteConfig((prev) => ({
                                ...prev,
                                home: { ...prev.home, [field]: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        توضیح زیرعنوان هیرو
                      </label>
                      <textarea
                        rows={2}
                        value={siteConfig.home.heroSubtitle}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            home: { ...prev.home, heroSubtitle: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* About & Contact Page Texts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="kk-surface rounded-2xl p-6 space-y-3.5">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        متون صفحه «درباره ما»
                      </h2>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          تیتر اصلی صفحه درباره ما
                        </label>
                        <input
                          type="text"
                          value={siteConfig.aboutPage.title}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              aboutPage: { ...prev.aboutPage, title: e.target.value },
                            }))
                          }
                          placeholder="عنوان صفحه درباره ما"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          متن معرفی کوتاه زیر تیتر
                        </label>
                        <textarea
                          rows={2}
                          value={siteConfig.aboutPage.lead}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              aboutPage: { ...prev.aboutPage, lead: e.target.value },
                            }))
                          }
                          placeholder="مقدمه اصلی"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          عنوان بخش داستان کی‌خالیه
                        </label>
                        <input
                          type="text"
                          value={siteConfig.aboutPage.storyHeading}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              aboutPage: { ...prev.aboutPage, storyHeading: e.target.value },
                            }))
                          }
                          placeholder="تیتر داستان"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          پاراگراف‌های داستان (هر خط یک پاراگراف)
                        </label>
                        <textarea
                          rows={3}
                          value={siteConfig.aboutPage.storyParagraphs.join('\n')}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              aboutPage: {
                                ...prev.aboutPage,
                                storyParagraphs: e.target.value.split('\n').filter(Boolean),
                              },
                            }))
                          }
                          placeholder="پاراگراف‌های داستان (هر خط یک پاراگراف)"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="kk-surface rounded-2xl p-6 space-y-3.5">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        متون صفحه «تماس با ما»
                      </h2>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          تیتر اصلی صفحه تماس با ما
                        </label>
                        <input
                          type="text"
                          value={siteConfig.contactPage.title}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              contactPage: { ...prev.contactPage, title: e.target.value },
                            }))
                          }
                          placeholder="عنوان تماس با ما"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          زیرعنوان و راهنمای ارسال پیام
                        </label>
                        <textarea
                          rows={2}
                          value={siteConfig.contactPage.subtitle}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              contactPage: { ...prev.contactPage, subtitle: e.target.value },
                            }))
                          }
                          placeholder="زیرعنوان تماس با ما"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          نشانی دفتر مرکزی
                        </label>
                        <input
                          type="text"
                          value={siteConfig.contactPage.officeAddress}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              contactPage: { ...prev.contactPage, officeAddress: e.target.value },
                            }))
                          }
                          placeholder="آدرس دفتر"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          ساعات پاسخگویی پشتیبانی
                        </label>
                        <input
                          type="text"
                          value={siteConfig.contactPage.workingHoursText}
                          onChange={(e) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              contactPage: {
                                ...prev.contactPage,
                                workingHoursText: e.target.value,
                              },
                            }))
                          }
                          placeholder="ساعات پاسخگویی"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Built-in Pages SEO Metadata */}
                  <div className="kk-surface rounded-2xl p-6 space-y-4">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      عنوان و متای سئو (SEO Title & Meta Description) صفحات داخلی
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {(
                        [
                          { key: 'home', path: '/' },
                          { key: 'businesses', path: '/businesses' },
                          { key: 'plans', path: '/plans' },
                          { key: 'register-business', path: '/register-business' },
                          { key: 'about', path: '/about' },
                          { key: 'contact', path: '/contact' },
                        ] as const
                      ).map((routeItem) => {
                        const meta = siteConfig.pageMeta[routeItem.key];
                        return (
                          <div key={routeItem.key} className="kk-box-sub rounded-xl p-4 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {meta.title}
                              </span>
                              <span className="font-mono-num text-[11px] text-teal-700 dark:text-teal-400" dir="ltr">
                                {routeItem.path}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                عنوان سئو مرورگر (۳۰ تا ۶۰ کاراکتر)
                              </label>
                              <input
                                type="text"
                                value={meta.seoTitle}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    pageMeta: {
                                      ...prev.pageMeta,
                                      [routeItem.key]: { ...meta, seoTitle: e.target.value },
                                    },
                                  }))
                                }
                                placeholder="عنوان سئو مرورگر"
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                توضیحات متا برای گوگل (۱۲۰ تا ۱۶۰ کاراکتر)
                              </label>
                              <textarea
                                rows={2}
                                value={meta.metaDescription}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    pageMeta: {
                                      ...prev.pageMeta,
                                      [routeItem.key]: {
                                        ...meta,
                                        metaDescription: e.target.value,
                                      },
                                    },
                                  }))
                                }
                                placeholder="توضیحات متا سئو (Meta Description)"
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {cmsSubTab === 'articles_reviews' && (
                <div className="space-y-6">
                  {/* Add Article with Featured Image + Automatic Static Fallback */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newArtTitle.trim() || !newArtExcerpt.trim()) return;
                      const parsedCats = newArtCategories
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const parsedTags = newArtTags
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const parsedReadMins = parseInt(newArtReadMinutes, 10);
                      const art: GuideArticleRecord = {
                        id: `guide-${Date.now()}`,
                        slug: sanitizeUrlSlug(newArtSlug) || undefined,
                        title: newArtTitle.trim(),
                        category: newArtCategory.trim() || 'راهنما',
                        categories: parsedCats.length > 0 ? parsedCats : [newArtCategory.trim() || 'راهنما'],
                        tags: parsedTags.length > 0 ? parsedTags : undefined,
                        authorName: newArtAuthor.trim() || undefined,
                        publishedAt: new Date().toISOString().slice(0, 10),
                        readTime: newArtReadTime.trim() || '۳ دقیقه مطالعه',
                        readMinutes: Number.isFinite(parsedReadMins) && parsedReadMins > 0 ? parsedReadMins : undefined,
                        excerpt: newArtExcerpt.trim(),
                        featuredImage: newArtImage.trim() || undefined,
                        paragraphs: newArtBody
                          .split('\n')
                          .map((p) => p.trim())
                          .filter(Boolean),
                        enabled: true,
                      };
                      if (art.paragraphs.length === 0) {
                        art.paragraphs = [art.excerpt];
                      }
                      patchSiteConfig((prev) => ({
                        ...prev,
                        articles: [art, ...prev.articles],
                      }));
                      setNewArtTitle('');
                      setNewArtSlug('');
                      setNewArtCategories('');
                      setNewArtTags('');
                      setNewArtReadMinutes('');
                      setNewArtImage('');
                      setNewArtExcerpt('');
                      setNewArtBody('');
                    }}
                    className="kk-surface rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        افزودن مقاله جدید (سازگار با صفحه مقالات و وردپرس)
                      </h2>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        اگر تصویر شاخص خالی باشد، تصویر پیش‌فرض ثابت به‌صورت خودکار نمایش داده می‌شود.
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          عنوان مقاله
                        </label>
                        <input
                          type="text"
                          value={newArtTitle}
                          onChange={(e) => setNewArtTitle(e.target.value)}
                          placeholder="مثلاً: راهنمای رزرو میز در کافه"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          نامک لینک مقاله (URL Slug)
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={newArtSlug}
                          onChange={(e) => setNewArtSlug(e.target.value)}
                          placeholder="cafe-booking-guide"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          نام نویسنده
                        </label>
                        <input
                          type="text"
                          value={newArtAuthor}
                          onChange={(e) => setNewArtAuthor(e.target.value)}
                          placeholder="نام نویسنده"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          دسته اصلی مقاله
                        </label>
                        <input
                          type="text"
                          value={newArtCategory}
                          onChange={(e) => setNewArtCategory(e.target.value)}
                          placeholder="دسته‌بندی اصلی"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          دسته‌های فرعی (با ویرگول انگلیسی)
                        </label>
                        <input
                          type="text"
                          value={newArtCategories}
                          onChange={(e) => setNewArtCategories(e.target.value)}
                          placeholder="مثلاً: مدیریت نوبت, کافه‌داری"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          برچسب‌های جستجو (با ویرگول انگلیسی)
                        </label>
                        <input
                          type="text"
                          value={newArtTags}
                          onChange={(e) => setNewArtTags(e.target.value)}
                          placeholder="مثلاً: رزرو, کاهش لغو"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          متن نمایشی زمان مطالعه
                        </label>
                        <input
                          type="text"
                          value={newArtReadTime}
                          onChange={(e) => setNewArtReadTime(e.target.value)}
                          placeholder="مثلاً ۵ دقیقه مطالعه"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          زمان مطالعه به دقیقه (عددی)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={newArtReadMinutes}
                          onChange={(e) => setNewArtReadMinutes(e.target.value)}
                          placeholder="مثلاً 5"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-24 aspect-[16/10] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
                        <SafeImage
                          src={newArtImage.trim() || DEFAULT_ARTICLE_IMAGE}
                          alt="پیش‌نمایش تصویر شاخص مقاله"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-[200px] space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          نشانی تصویر شاخص مقاله
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={newArtImage}
                          onChange={(e) => setNewArtImage(e.target.value)}
                          placeholder="مسیر تصویر شاخص (خالی = تصویر ثابت)"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                        />
                      </div>
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-teal-600 sm:mt-4">
                        <Upload className="w-3.5 h-3.5" />
                        <span>آپلود تصویر شاخص</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            try {
                              const url = await processCategoryUploadFile(f);
                              setNewArtImage(url);
                            } catch (err) {
                              setCmsUploadError(
                                err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        خلاصه مقاله (نمایش در کارت لیست مقالات)
                      </label>
                      <input
                        type="text"
                        value={newArtExcerpt}
                        onChange={(e) => setNewArtExcerpt(e.target.value)}
                        placeholder="خلاصه کوتاه مقاله برای کارت مقالات..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        متن کامل مقاله (هر پاراگراف در یک خط)
                      </label>
                      <textarea
                        rows={3}
                        value={newArtBody}
                        onChange={(e) => setNewArtBody(e.target.value)}
                        placeholder="متن کامل مقاله (هر پاراگراف در یک خط)..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>افزودن مقاله به کروسل</span>
                    </button>
                  </form>

                  {/* Existing Articles List */}
                  <div className="kk-surface rounded-2xl p-6 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      مقالات موجود در کروسل ({toPersianDigits(siteConfig.articles.length)})
                    </h3>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {siteConfig.articles.map((art) => (
                        <div
                          key={art.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-16 aspect-[16/10] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
                              <SafeImage
                                src={
                                  art.featuredImage && isSafeImageSrc(art.featuredImage)
                                    ? art.featuredImage
                                    : DEFAULT_ARTICLE_IMAGE
                                }
                                alt={art.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {art.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {art.category} ·{' '}
                                {art.featuredImage ? 'تصویر اختصاصی' : 'تصویر پیش‌فرض ثابت'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  articles: prev.articles.map((a) =>
                                    a.id === art.id ? { ...a, enabled: !a.enabled } : a,
                                  ),
                                }))
                              }
                              className={`text-xs font-semibold cursor-pointer ${
                                art.enabled
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {art.enabled ? 'منتشرشده' : 'مخفی'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'حذف مقاله',
                                  message: `آیا از حذف مقاله «${art.title}» مطمئن هستید؟`,
                                  confirmLabel: 'حذف مقاله',
                                  tone: 'danger',
                                  onConfirm: () =>
                                    patchSiteConfig((prev) => ({
                                      ...prev,
                                      articles: prev.articles.filter((a) => a.id !== art.id),
                                    })),
                                })
                              }
                              className="text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Article Comments Moderation */}
                  <div className="kk-surface rounded-2xl p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        مدیریت دیدگاه‌های مقالات ({toPersianDigits((db.articleComments ?? []).length)})
                      </h3>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        دیدگاه‌های تأییدشده بلافاصله در صفحه تکی مقاله نمایش داده می‌شوند.
                      </span>
                    </div>
                    {(db.articleComments ?? []).length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">هنوز دیدگاهی روی مقالات ثبت نشده است.</p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {(db.articleComments ?? []).map((cm) => {
                          const artTitle =
                            siteConfig.articles.find((a) => a.id === cm.articleId)?.title ?? cm.articleId;
                          return (
                            <div
                              key={cm.id}
                              className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="font-bold text-slate-900 dark:text-slate-100">
                                  {cm.authorName}{' '}
                                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    روی «{artTitle}»
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-300 leading-5">
                                  {cm.content}
                                </p>
                              </div>
                              {onModerateArticleComment && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onModerateArticleComment(
                                        cm.id,
                                        cm.status === 'approved' ? 'pending' : 'approved',
                                      )
                                    }
                                    className={`font-semibold cursor-pointer ${
                                      cm.status === 'approved'
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    {cm.status === 'approved' ? 'تأییدشده' : 'در انتظار بررسی'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onModerateArticleComment(cm.id, 'delete')}
                                    className="text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                                  >
                                    حذف
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Business Reviews Moderation */}
                  <div className="kk-surface rounded-2xl p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        مدیریت نظرات مشتریان کسب‌وکارها ({toPersianDigits((db.reviews ?? []).length)})
                      </h3>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        نظرات ثبت‌شده از پروفایل شغل یا پنل مشتری
                      </span>
                    </div>
                    {(db.reviews ?? []).length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">هنوز نظری برای کسب‌وکارها ثبت نشده است.</p>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {(db.reviews ?? []).map((rev) => {
                          const tenantName =
                            db.tenants.find((t) => t.id === rev.tenantId)?.name ?? rev.tenantId;
                          return (
                            <div
                              key={rev.id}
                              className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="font-bold text-slate-900 dark:text-slate-100">
                                  {rev.customerName}{' '}
                                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    برای «{tenantName}» · امتیاز {toPersianDigits(rev.rating)}/۵
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-300 leading-5">
                                  {rev.comment}
                                </p>
                              </div>
                              {onDeleteReview && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteReview(rev.id)}
                                  className="text-rose-600 dark:text-rose-400 font-semibold cursor-pointer shrink-0"
                                >
                                  حذف
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Testimonials & Support Channels */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="kk-surface rounded-2xl p-6 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        نظرات مدیران کسب‌وکار (نمایش در درباره ما)
                      </h3>
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {siteConfig.testimonials.map((tm, idx) => (
                        <div key={tm.id} className="py-3 first:pt-1 space-y-2">
                          <div className="flex items-end justify-between gap-2">
                            <div className="flex-1 space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                نام مدیر یا کسب‌وکار
                              </label>
                              <input
                                type="text"
                                value={tm.managerName}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    testimonials: prev.testimonials.map((item, i) =>
                                      i === idx ? { ...item, managerName: e.target.value } : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.map((item, i) =>
                                    i === idx ? { ...item, enabled: !item.enabled } : item,
                                  ),
                                }))
                              }
                              className={`text-xs font-semibold cursor-pointer pb-1 ${
                                tm.enabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {tm.enabled ? 'نمایش' : 'مخفی'}
                            </button>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              متن نقل‌قول / تجربه مدیر
                            </label>
                            <textarea
                              rows={2}
                              value={tm.quote}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.map((item, i) =>
                                    i === idx ? { ...item, quote: e.target.value } : item,
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                      ))}
                      </div>
                    </div>

                    <div className="kk-surface rounded-2xl p-6 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        راه‌های ارتباطی سایت (تماس با ما و دسترسی سریع)
                      </h3>
                      {siteConfig.supportChannels.map((ch, idx) => (
                        <div key={ch.id} className="py-3 first:pt-1 border-b border-slate-200 dark:border-slate-800 last:border-b-0 space-y-2">
                          <div className="flex items-end justify-between gap-2">
                            <div className="flex-1 space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                عنوان کانال ارتباطی
                              </label>
                              <input
                                type="text"
                                value={ch.label}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    supportChannels: prev.supportChannels.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  supportChannels: prev.supportChannels.map((item, i) =>
                                    i === idx ? { ...item, enabled: !item.enabled } : item,
                                  ),
                                }))
                              }
                              className={`text-xs font-semibold cursor-pointer pb-1 ${
                                ch.enabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {ch.enabled ? 'فعال' : 'غیرفعال'}
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                شماره، آیدی یا لینک کانال
                              </label>
                              <input
                                type="text"
                                value={ch.value}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    supportChannels: prev.supportChannels.map((item, i) =>
                                      i === idx ? { ...item, value: e.target.value } : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                راهنمای کوتاه زیر کانال
                              </label>
                              <input
                                type="text"
                                value={ch.hint}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    supportChannels: prev.supportChannels.map((item, i) =>
                                      i === idx ? { ...item, hint: e.target.value } : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {cmsSubTab === 'custom_inbox' && (
                <div className="space-y-6">
                  {/* Create Custom Page */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const cleanSlug = sanitizeUrlSlug(newPageSlug || newPageTitle);
                      if (!newPageTitle.trim() || !cleanSlug) return;
                      if (siteConfig.customPages.some((p) => p.slug === cleanSlug)) return;
                      const created: CustomPage = {
                        id: `cp-${Date.now()}`,
                        slug: cleanSlug,
                        title: newPageTitle.trim(),
                        subtitle: newPageSubtitle.trim(),
                        metaDescription: newPageMetaDesc.trim() || newPageSubtitle.trim(),
                        sections: [
                          {
                            id: `sec-${Date.now()}`,
                            heading: newPageSectionHeading.trim() || newPageTitle.trim(),
                            body: newPageSectionBody.trim() || 'محتوای این بخش از پنل مدیریت قابل ویرایش است.',
                          },
                        ],
                        isPublished: true,
                        showInHeader: newPageShowInHeader,
                        updatedAt: new Date().toISOString(),
                      };
                      patchSiteConfig((prev) => ({
                        ...prev,
                        customPages: [created, ...prev.customPages],
                      }));
                      setNewPageTitle('');
                      setNewPageSlug('');
                      setNewPageSubtitle('');
                      setNewPageMetaDesc('');
                      setNewPageSectionHeading('');
                      setNewPageSectionBody('');
                    }}
                    className="kk-surface rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      ساخت برگه سفارشی جدید با پیوند یکتای سئویی (/page/slug)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          عنوان برگه
                        </label>
                        <input
                          type="text"
                          value={newPageTitle}
                          onChange={(e) => setNewPageTitle(e.target.value)}
                          placeholder="مثلاً قوانین و حریم خصوصی"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          نامک پیوند یکتا (URL Slug انگلیسی)
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          value={newPageSlug}
                          onChange={(e) => setNewPageSlug(e.target.value)}
                          placeholder="privacy-policy"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          زیرعنوان کوتاه برگه
                        </label>
                        <input
                          type="text"
                          value={newPageSubtitle}
                          onChange={(e) => setNewPageSubtitle(e.target.value)}
                          placeholder="زیرعنوان کوتاه صفحه"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          توضیحات متا سئو (Meta Description)
                        </label>
                        <input
                          type="text"
                          value={newPageMetaDesc}
                          onChange={(e) => setNewPageMetaDesc(e.target.value)}
                          placeholder="توضیحات متا برای گوگل..."
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        تیتر بخش اول برگه
                      </label>
                      <input
                        type="text"
                        value={newPageSectionHeading}
                        onChange={(e) => setNewPageSectionHeading(e.target.value)}
                        placeholder="تیتر بخش اول صفحه..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        متن کامل بخش اول
                      </label>
                      <textarea
                        rows={3}
                        value={newPageSectionBody}
                        onChange={(e) => setNewPageSectionBody(e.target.value)}
                        placeholder="متن کامل بخش اول..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newPageShowInHeader}
                          onChange={(e) => setNewPageShowInHeader(e.target.checked)}
                          className="accent-teal-600"
                        />
                        <span>نمایش مستقیم لینک این برگه در هدر سایت</span>
                      </label>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>انتشار برگه جدید</span>
                      </button>
                    </div>
                  </form>

                  {/* Editable Custom Pages */}
                  <div className="space-y-3">
                    {siteConfig.customPages.map((pg, pIdx) => (
                      <div key={pg.id} className="kk-surface rounded-2xl p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={pg.title}
                              onChange={(e) =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  customPages: prev.customPages.map((item, i) =>
                                    i === pIdx ? { ...item, title: e.target.value } : item,
                                  ),
                                }))
                              }
                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-sm font-bold"
                            />
                            <div className="text-[11px] font-mono-num text-teal-700 dark:text-teal-400" dir="ltr">
                              /page/{pg.slug}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => onOpenCustomPage(pg.slug)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold text-teal-700 dark:text-teal-300 cursor-pointer"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>مشاهده برگه</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                patchSiteConfig((prev) => ({
                                  ...prev,
                                  customPages: prev.customPages.map((item, i) =>
                                    i === pIdx
                                      ? { ...item, showInHeader: !item.showInHeader }
                                      : item,
                                  ),
                                }))
                              }
                              className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                                pg.showInHeader
                                  ? 'border-teal-600/50 text-teal-700 dark:text-teal-300'
                                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {pg.showInHeader ? 'در هدر فعال' : 'افزودن به هدر'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'حذف صفحه سفارشی',
                                  message: `آیا از حذف صفحه «${pg.title}» مطمئن هستید؟`,
                                  confirmLabel: 'حذف صفحه',
                                  tone: 'danger',
                                  onConfirm: () =>
                                    patchSiteConfig((prev) => ({
                                      ...prev,
                                      customPages: prev.customPages.filter((item) => item.id !== pg.id),
                                    })),
                                })
                              }
                              className="text-rose-600 dark:text-rose-400 font-semibold px-2 cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {pg.sections.map((sec, sIdx) => (
                            <div key={sec.id} className="kk-box-sub rounded-xl p-3 space-y-2">
                              <input
                                type="text"
                                value={sec.heading}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    customPages: prev.customPages.map((item, i) =>
                                      i === pIdx
                                        ? {
                                            ...item,
                                            sections: item.sections.map((s, si) =>
                                              si === sIdx ? { ...s, heading: e.target.value } : s,
                                            ),
                                          }
                                        : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                              />
                              <textarea
                                rows={2}
                                value={sec.body}
                                onChange={(e) =>
                                  patchSiteConfig((prev) => ({
                                    ...prev,
                                    customPages: prev.customPages.map((item, i) =>
                                      i === pIdx
                                        ? {
                                            ...item,
                                            sections: item.sections.map((s, si) =>
                                              si === sIdx ? { ...s, body: e.target.value } : s,
                                            ),
                                          }
                                        : item,
                                    ),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Contact Form Messages Inbox */}
                  <div className="kk-surface rounded-2xl p-6 space-y-4">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        صندوق پیام‌های صفحه «تماس با ما» ({toPersianDigits(contactMessages.length)})
                      </h2>
                    </div>

                    {contactMessages.length === 0 ? (
                      <div className="kk-box-sub rounded-xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        هنوز پیامی از فرم صفحه تماس با ما ارسال نشده است.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {contactMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className="kk-box-sub rounded-xl p-4 flex flex-wrap items-start justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-slate-900 dark:text-slate-50">
                                  {msg.subject}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    msg.status === 'new'
                                      ? TOPIC_STYLES.teal.numberBox
                                      : TOPIC_STYLES.emerald.numberBox
                                  }`}
                                >
                                  {msg.status === 'new' ? 'جدید' : 'بررسی‌شده'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                                {msg.name} · {msg.phone}
                                {msg.email ? ` · ${msg.email}` : ''} ·{' '}
                                {formatJalaliDate(msg.createdAt.slice(0, 10))}
                              </div>
                              <p className="text-xs leading-6 text-slate-700 dark:text-slate-200">
                                {msg.message}
                              </p>
                            </div>

                            {msg.status === 'new' && (
                              <button
                                type="button"
                                onClick={() => onMarkContactMessageReviewed(msg.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تایید بررسی</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'tickets' && (
            <div className="space-y-5">
              <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    صندوق تیکت‌های مدیران کسب‌وکار ({toPersianDigits(allTickets.length)})
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                    پیام‌های ارسال‌شده از پنل مدیران را بررسی کنید، وضعیت را تغییر دهید و پاسخ مستقیم ارسال نمایید.
                  </p>
                </div>
                <select
                  value={ticketStatusFilter}
                  onChange={(e) => setTicketStatusFilter(e.target.value as 'all' | TicketStatus)}
                  className="self-start sm:self-center shrink-0 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="open">ثبت‌شده (باز)</option>
                  <option value="in_progress">در حال پیگیری</option>
                  <option value="answered">پاسخ داده‌شده</option>
                  <option value="closed">بسته‌شده</option>
                </select>
              </div>

              <div className="space-y-4">
                {allTickets
                  .filter((tk) => ticketStatusFilter === 'all' || tk.status === ticketStatusFilter)
                  .map((tk) => {
                    const sMeta = getTicketStatusMeta(tk.status);
                    const pMeta = getTicketPriorityMeta(tk.priority);
                    const draft = adminReplyDrafts[tk.id] ?? '';
                    return (
                      <div key={tk.id} className="kk-surface rounded-2xl p-5 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3.5">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                {tk.ticketCode}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${sMeta.badgeClass}`}>
                                {sMeta.label}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${pMeta.badgeClass}`}>
                                اولویت {pMeta.label}
                              </span>
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {tk.tenantName} ({tk.managerName})
                              </span>
                            </div>
                            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                              {tk.subject}
                            </h2>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              دسته‌بندی: {getTicketCategoryLabel(tk.category)}
                            </div>
                          </div>

                          <select
                            value={tk.status}
                            onChange={(e) => onUpdateTicketStatus(tk.id, e.target.value as TicketStatus)}
                            className="rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                          >
                            <option value="open">ثبت‌شده</option>
                            <option value="in_progress">در حال پیگیری</option>
                            <option value="answered">پاسخ داده‌شده</option>
                            <option value="closed">بسته‌شده</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          {tk.replies.map((r) => {
                            const isAdmin = r.senderRole === 'admin';
                            return (
                              <div
                                key={r.id}
                                className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                                  isAdmin
                                    ? 'border-emerald-600/35 dark:border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                                    : 'kk-box-sub'
                                }`}
                              >
                                <div className="font-bold text-slate-900 dark:text-slate-100">
                                  {r.senderName} {isAdmin ? '(پشتیبانی)' : '(مدیر کسب‌وکار)'}
                                </div>
                                <p className="text-slate-700 dark:text-slate-200 leading-6">
                                  {r.message}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setAdminReplyDrafts((prev) => ({ ...prev, [tk.id]: e.target.value }))
                            }
                            placeholder="پاسخ رسمی پشتیبانی را بنویسید..."
                            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (validateTicketReply(draft)) return;
                              if (onReplyTicket(tk.id, draft)) {
                                setAdminReplyDrafts((prev) => ({ ...prev, [tk.id]: '' }));
                              }
                            }}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0 ${TOPIC_STYLES.emerald.solidBg}`}
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>ارسال پاسخ پشتیبانی</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>

      {editingUser && (
        <div
          className="kk-modal-backdrop fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kk-admin-edit-user-title"
          onClick={() => {
            playUiSound('close');
            setEditingUser(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative kk-modal-pop kk-popup-halo w-full max-w-2xl max-h-[90vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
          >
            <span aria-hidden="true" className="kk-popup-aura-ring" />
            <form
              onSubmit={handleSaveEditedUser}
              className="kk-popup-inner-stagger flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5"
            >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="space-y-0.5">
                <h3
                  id="kk-admin-edit-user-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-50"
                >
                  ویرایش کامل حساب کاربر
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  شناسه: <span className="font-mono-num">{editingUser.id}</span> · تاریخ عضویت:{' '}
                  {formatJalaliDate(editingUser.createdAt.slice(0, 10))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playUiSound('close');
                  setEditingUser(null);
                }}
                aria-label="بستن پنجره ویرایش کاربر"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editUserError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200"
              >
                {editUserError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  شماره موبایل (۱۱ رقم با ۰۹)
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editUserPhone}
                  onChange={(e) => setEditUserPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  ایمیل (اختیاری)
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={editUserEmail}
                  onChange={(e) => setEditUserEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  شهر سکونت یا فعالیت
                </label>
                <input
                  type="text"
                  value={editUserCity}
                  onChange={(e) => setEditUserCity(e.target.value)}
                  placeholder="مثلاً تهران"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  نقش کاربری در پلتفرم
                </label>
                <select
                  value={editUserRole}
                  onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="customer">مشتری</option>
                  <option value="manager">مدیر کسب‌وکار</option>
                  <option value="admin">ادمین کل</option>
                </select>
              </div>

              {editUserRole === 'manager' && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    کسب‌وکار متصل به مدیر
                  </label>
                  <select
                    value={editUserTenantId}
                    onChange={(e) => setEditUserTenantId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="">بدون اتصال به کسب‌وکار</option>
                    {db.tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  عنوان تخصصی یا سِمَت (اختیاری)
                </label>
                <input
                  type="text"
                  value={editUserSpecialty}
                  onChange={(e) => setEditUserSpecialty(e.target.value)}
                  placeholder="مثلاً مدیر مجموعه یا مشتری ویژه"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  معرفی کوتاه کاربر (اختیاری)
                </label>
                <textarea
                  rows={2}
                  value={editUserBio}
                  onChange={(e) => setEditUserBio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  بازنشانی رمز عبور (اختیاری)
                </label>
                <input
                  type="password"
                  dir="ltr"
                  value={editUserNewPassword}
                  onChange={(e) => setEditUserNewPassword(e.target.value)}
                  placeholder="در صورت خالی گذاشتن، رمز فعلی تغییر نمی‌کند (حداقل ۶ کاراکتر)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  رمز جدید پیش از ذخیره با الگوریتم امن PBKDF2-SHA256 هش می‌شود.
                </p>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  یادداشت داخلی ادمین (فقط برای مدیریت)
                </label>
                <textarea
                  rows={2}
                  value={editUserAdminNote}
                  onChange={(e) => setEditUserAdminNote(e.target.value)}
                  placeholder="مثلاً پیگیری پشتیبانی، وضعیت احراز هویت یا تذکر مدیریتی..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-400 cursor-pointer">
              <input
                type="checkbox"
                checked={editUserDisabled}
                onChange={(e) => setEditUserDisabled(e.target.checked)}
                className="accent-rose-600 w-4 h-4"
              />
              <span>مسدود / غیرفعال‌کردن این حساب کاربری (امکان ورود مسدود می‌شود)</span>
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={editUserSaving}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-600 text-white px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editUserSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات کاربر'}</span>
              </button>
            </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </div>
  );
}
