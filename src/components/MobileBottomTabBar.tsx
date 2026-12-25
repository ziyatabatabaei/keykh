import {
  CalendarCheck,
  Clock,
  Compass,
  Heart,
  Home,
  LayoutGrid,
  LifeBuoy,
  MapPin,
  Phone,
  Search,
  Settings,
  Sparkles,
  Store,
  Ticket,
  User as UserIcon,
  Users,
} from 'lucide-react';
import {
  AppView,
  MobileNavByRole,
  MobileNavIconName,
  MobileNavItem,
  MobileNavRoleKey,
  User,
} from '@/src/types/contracts';
import {
  DEFAULT_MOBILE_NAV,
  DEFAULT_MOBILE_NAV_BY_ROLE,
} from '@/src/data/landingContent';
import { isSafeImageSrc } from '@/src/components/SafeImage';
import {
  getContrastTextForHex,
  hexToRgba,
  isValidHexColor,
} from '@/src/lib/categoryDecor';
import { toPersianDigits } from '@/src/lib/booking';

interface MobileBottomTabBarProps {
  items?: MobileNavItem[];
  mobileNavByRole?: MobileNavByRole;
  activeView: AppView;
  activePanelTab?: string;
  currentUser: User | null;
  accentHex?: string;
  badgeCount?: number;
  onNavigate: (view: AppView) => void;
  onJumpToMap: () => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenCustomPage: (slug: string) => void;
  onOpenManagerTicket: () => void;
  onOpenPanelOrAuth: () => void;
  onOpenSearch?: () => void;
  onOpenCustomerFavorites?: () => void;
  onOpenCustomerTab?: (tab: 'appointments' | 'favorites') => void;
  onOpenManagerQuickToday?: () => void;
  onOpenManagerTab?: (tab: string) => void;
  onOpenAdminTab?: (tab: string) => void;
  onOpenManagerPage?: () => void;
  onOpenAlertsDrawer?: () => void;
  openAlertsOnCenterTap?: boolean;
}

export function renderMenuGlyph(
  name: MobileNavIconName | undefined,
  active: boolean,
  customIconUrl?: string,
  sizeClass = 'w-5 h-5',
) {
  if (customIconUrl && isSafeImageSrc(customIconUrl)) {
    return (
      <img
        src={customIconUrl}
        alt=""
        aria-hidden="true"
        className={`${sizeClass} object-contain shrink-0 rounded-sm`}
      />
    );
  }
  const cls = `${sizeClass} shrink-0 transition-transform duration-200`;
  const stroke = active ? 2.35 : 1.9;
  switch (name) {
    case 'home':
      return <Home className={cls} strokeWidth={stroke} />;
    case 'store':
      return <Store className={cls} strokeWidth={stroke} />;
    case 'map-pin':
      return <MapPin className={cls} strokeWidth={stroke} />;
    case 'calendar-check':
      return <CalendarCheck className={cls} strokeWidth={stroke} />;
    case 'search':
      return <Search className={cls} strokeWidth={stroke} />;
    case 'heart':
      return <Heart className={cls} strokeWidth={stroke} />;
    case 'clock':
      return <Clock className={cls} strokeWidth={stroke} />;
    case 'settings':
      return <Settings className={cls} strokeWidth={stroke} />;
    case 'layout-grid':
      return <LayoutGrid className={cls} strokeWidth={stroke} />;
    case 'users':
      return <Users className={cls} strokeWidth={stroke} />;
    case 'ticket':
      return <Ticket className={cls} strokeWidth={stroke} />;
    case 'phone':
      return <Phone className={cls} strokeWidth={stroke} />;
    case 'life-buoy':
      return <LifeBuoy className={cls} strokeWidth={stroke} />;
    case 'user':
      return <UserIcon className={cls} strokeWidth={stroke} />;
    case 'sparkles':
      return <Sparkles className={cls} strokeWidth={stroke} />;
    case 'compass':
    default:
      return <Compass className={cls} strokeWidth={stroke} />;
  }
}

const VALID_VIEWS: AppView[] = [
  'home',
  'businesses',
  'register-business',
  'plans',
  'about',
  'contact',
  'customer',
  'manager',
  'admin',
  'tenant',
  'custom-page',
];

function gridColsClass(count: number): string {
  if (count <= 1) return 'grid-cols-1';
  if (count === 2) return 'grid-cols-2';
  if (count === 3) return 'grid-cols-3';
  if (count === 4) return 'grid-cols-4';
  return 'grid-cols-5';
}

function resolveRoleKey(currentUser: User | null): MobileNavRoleKey {
  if (!currentUser) return 'guest';
  if (currentUser.role === 'admin') return 'admin';
  if (currentUser.role === 'manager') return 'manager';
  return 'customer';
}

/**
 * Floating rounded sticky mobile bottom navigation bar with Liquid Glass sliding indicator
 * (fully editable per role from Admin Dashboard). Strictly highlights at most ONE active tab.
 */
export function MobileBottomTabBar({
  items,
  mobileNavByRole,
  activeView,
  activePanelTab,
  currentUser,
  accentHex,
  badgeCount = 0,
  onNavigate,
  onJumpToMap,
  onJumpToSection,
  onOpenCustomPage,
  onOpenManagerTicket,
  onOpenPanelOrAuth,
  onOpenSearch,
  onOpenCustomerFavorites,
  onOpenCustomerTab,
  onOpenManagerQuickToday,
  onOpenManagerTab,
  onOpenAdminTab,
  onOpenManagerPage,
  onOpenAlertsDrawer,
  openAlertsOnCenterTap = false,
}: MobileBottomTabBarProps) {
  const safeAccent = isValidHexColor(accentHex) ? accentHex.trim() : undefined;
  const accentText = safeAccent ? getContrastTextForHex(safeAccent) : undefined;
  const roleKey = resolveRoleKey(currentUser);

  const roleList = mobileNavByRole?.[roleKey];
  const rawItems: MobileNavItem[] =
    roleList && roleList.length > 0
      ? roleList
      : roleKey === 'guest' && items && items.length > 0
        ? items
        : DEFAULT_MOBILE_NAV_BY_ROLE[roleKey] ?? DEFAULT_MOBILE_NAV;

  const visibleItems = rawItems.filter((item) => item.isVisible).slice(0, 5);
  if (visibleItems.length === 0) return null;

  const isOddCount = visibleItems.length >= 3 && visibleItems.length % 2 === 1;
  const middleIndex = isOddCount ? Math.floor(visibleItems.length / 2) : -1;

  const isPanelActive =
    activeView === 'customer' ||
    activeView === 'manager' ||
    activeView === 'admin';

  const resolveLabel = (item: MobileNavItem) => {
    if (item.actionType === 'map' && item.label.trim() === 'نقشه اطراف') {
      return 'نقشه';
    }
    if (item.actionType === 'panel_or_auth') {
      const trimmed = (item.label || '').trim();
      if (!currentUser) {
        if (
          !trimmed ||
          trimmed === 'ورود / پنل' ||
          trimmed === 'ورود / ثبت‌نام' ||
          trimmed === 'پنل من'
        ) {
          return 'ورود';
        }
        return trimmed;
      }
      if (trimmed) return trimmed;
      if (currentUser.role === 'admin') return 'پنل ادمین';
      if (currentUser.role === 'manager') return 'برنامه امروز';
      return 'نوبت‌های من';
    }
    return item.label;
  };

  // Mutually exclusive active tab resolution — NEVER highlights two tabs at once
  const activeTabIndex = (() => {
    if (activeView === 'manager') {
      const desiredTab = activePanelTab || 'overview';
      // 1. Exact manager_page target match (e.g. 'appointments' or 'overview')
      const exactIdx = visibleItems.findIndex(
        (it) =>
          it.actionType === 'manager_page' &&
          (it.target || 'overview') === desiredTab,
      );
      if (exactIdx >= 0) return exactIdx;
      // 2. When on overview/quick-today, prefer quick_today or center panel button
      if (desiredTab === 'overview') {
        const quickIdx = visibleItems.findIndex(
          (it) => it.actionType === 'quick_today' || it.actionType === 'panel_or_auth',
        );
        if (quickIdx >= 0) return quickIdx;
      }
      // 3. Fallback to first manager_page (e.g. 'مدیریت') for any other sub-tab like hours/services/spaces
      const mgrIdx = visibleItems.findIndex((it) => it.actionType === 'manager_page');
      if (mgrIdx >= 0) return mgrIdx;
      return visibleItems.findIndex(
        (it) => it.actionType === 'quick_today' || it.actionType === 'panel_or_auth',
      );
    }

    if (activeView === 'customer') {
      const desiredTab = activePanelTab || 'appointments';
      const exactIdx = visibleItems.findIndex(
        (it) =>
          it.actionType === 'customer_tab' &&
          (it.target || 'appointments') === desiredTab,
      );
      if (exactIdx >= 0) return exactIdx;
      const panelIdx = visibleItems.findIndex(
        (it) => it.actionType === 'panel_or_auth',
      );
      if (panelIdx >= 0) return panelIdx;
      return visibleItems.findIndex((it) => it.actionType === 'customer_tab');
    }

    if (activeView === 'admin') {
      const desiredTab = activePanelTab || 'overview';
      const exactIdx = visibleItems.findIndex(
        (it) =>
          it.actionType === 'admin_tab' &&
          (it.target || 'overview') === desiredTab,
      );
      if (exactIdx >= 0) return exactIdx;
      const adminIdx = visibleItems.findIndex((it) => it.actionType === 'admin_tab');
      if (adminIdx >= 0) return adminIdx;
      return visibleItems.findIndex((it) => it.actionType === 'panel_or_auth');
    }

    if (isPanelActive) {
      return visibleItems.findIndex((it) => it.actionType === 'panel_or_auth');
    }

    return visibleItems.findIndex(
      (it) => it.actionType === 'view' && it.target === activeView,
    );
  })();

  const handleAction = (item: MobileNavItem) => {
    switch (item.actionType) {
      case 'customer_tab': {
        const target =
          item.target === 'favorites' ? 'favorites' : 'appointments';
        if (target === 'favorites' && onOpenCustomerFavorites) {
          onOpenCustomerFavorites();
        } else if (onOpenCustomerTab) {
          onOpenCustomerTab(target);
        } else {
          onNavigate('customer');
        }
        return;
      }
      case 'manager_page': {
        if (onOpenManagerTab) {
          onOpenManagerTab(item.target || 'overview');
        } else {
          onNavigate('manager');
        }
        return;
      }
      case 'admin_tab': {
        if (onOpenAdminTab) {
          onOpenAdminTab(item.target || 'overview');
        } else {
          onNavigate('admin');
        }
        return;
      }
      case 'quick_today': {
        if (onOpenManagerQuickToday) onOpenManagerQuickToday();
        else if (onOpenManagerPage) onOpenManagerPage();
        else onNavigate('manager');
        return;
      }
      case 'map':
        onJumpToMap();
        return;
      case 'search':
        if (onOpenSearch) onOpenSearch();
        else onNavigate('businesses');
        return;
      case 'panel_or_auth':
        if (
          openAlertsOnCenterTap &&
          badgeCount > 0 &&
          onOpenAlertsDrawer &&
          (currentUser?.role === 'manager' || currentUser?.role === 'customer')
        ) {
          onOpenAlertsDrawer();
          return;
        }
        onOpenPanelOrAuth();
        return;
      case 'ticket':
        onOpenManagerTicket();
        return;
      case 'custom_page':
        onOpenCustomPage(item.target);
        return;
      case 'scroll_section':
        onJumpToSection(item.target || 'kk-nearby-map');
        return;
      case 'view':
      default: {
        const target = VALID_VIEWS.includes(item.target as AppView)
          ? (item.target as AppView)
          : 'home';
        onNavigate(target);
      }
    }
  };

  const count = visibleItems.length;
  const showSlidingPill = activeTabIndex >= 0 && activeTabIndex !== middleIndex;
  const pillWidthPct = 100 / count;
  // RTL coordinate: index 0 sits at the right edge, sliding negatively leftward
  const pillTranslatePct = -(Math.max(0, activeTabIndex) * 100);

  return (
    <div
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pointer-events-none"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="ناوبری سریع موبایل"
        className="pointer-events-auto kk-liquid-glass-dock max-w-lg mx-auto rounded-[1.75rem] px-2 py-1.5"
      >
        <div
          className={`relative grid ${gridColsClass(count)} items-end`}
        >
          {/* Fluid Liquid Glass sliding pill behind inactive/active non-center items */}
          <span
            aria-hidden="true"
            style={{
              width: `${pillWidthPct}%`,
              transform: `translate3d(${pillTranslatePct}%, 0, 0)`,
              opacity: showSlidingPill ? 1 : 0,
              ...(safeAccent
                ? {
                    background: `linear-gradient(180deg, ${hexToRgba(safeAccent, 0.2)} 0%, ${hexToRgba(safeAccent, 0.1)} 100%)`,
                    borderColor: hexToRgba(safeAccent, 0.34),
                    boxShadow: `0 6px 18px -6px ${hexToRgba(safeAccent, 0.32)}, inset 0 1px 0 rgba(255,255,255,0.5)`,
                  }
                : undefined),
            }}
            className="kk-liquid-pill pointer-events-none absolute top-0.5 bottom-0.5 right-0 rounded-2xl"
          />

          {visibleItems.map((item, idx) => {
            const active = idx === activeTabIndex;
            const isCenterElevated = idx === middleIndex;

            if (isCenterElevated) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleAction(item)}
                  aria-current={active ? 'page' : undefined}
                  className="relative z-10 min-h-[48px] flex flex-col items-center justify-end gap-1 min-w-0 cursor-pointer pb-1 pt-0.5 -mt-4 group"
                >
                  <span className="relative inline-flex shrink-0">
                    <span
                      style={
                        safeAccent
                          ? {
                              backgroundColor: safeAccent,
                              color: accentText,
                              boxShadow: active
                                ? `0 10px 26px -6px ${hexToRgba(safeAccent, 0.65)}, 0 0 0 4px ${hexToRgba(safeAccent, 0.18)}`
                                : `0 8px 20px -6px ${hexToRgba(safeAccent, 0.56)}`,
                            }
                          : undefined
                      }
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ease-out group-active:scale-92 ring-[3px] ring-white/95 dark:ring-[#0D1424] shrink-0 ${
                        safeAccent
                          ? active
                            ? 'scale-[1.06]'
                            : ''
                          : active
                            ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 scale-[1.06] shadow-[0_10px_26px_-6px_rgba(15,118,110,0.6),0_0_0_4px_rgba(15,118,110,0.18)] dark:shadow-[0_10px_28px_-6px_rgba(59,130,246,0.62),0_0_0_4px_rgba(59,130,246,0.22)]'
                            : 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 shadow-[0_8px_20px_-6px_rgba(15,118,110,0.52)]'
                      }`}
                    >
                      {renderMenuGlyph(
                        item.iconName,
                        true,
                        item.customIconUrl,
                        'w-[19px] h-[19px]',
                      )}
                    </span>
                    {badgeCount > 0 &&
                      (currentUser?.role === 'manager' ||
                        currentUser?.role === 'customer') && (
                        <span
                          key={badgeCount}
                          aria-label={`${toPersianDigits(badgeCount)} اعلان خوانده‌نشده`}
                          className="kk-badge-pop absolute -top-1 -left-1 min-w-[19px] h-[19px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black font-mono-num leading-none flex items-center justify-center ring-2 ring-white dark:ring-[#0D1424]"
                        >
                          {badgeCount > 9 ? '۹+' : toPersianDigits(badgeCount)}
                        </span>
                      )}
                  </span>
                  <span
                    style={safeAccent && active ? { color: safeAccent } : undefined}
                    className={`text-[10.5px] font-extrabold truncate max-w-full leading-none whitespace-nowrap transition-colors duration-200 ${
                      safeAccent && active
                        ? ''
                        : active
                          ? 'text-teal-800 dark:text-blue-300'
                          : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {resolveLabel(item)}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAction(item)}
                aria-current={active ? 'page' : undefined}
                style={safeAccent && active ? { color: safeAccent } : undefined}
                className={`relative z-10 kk-press min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[10.5px] font-bold transition-colors duration-250 cursor-pointer whitespace-nowrap min-w-0 ${
                  safeAccent && active
                    ? ''
                    : active
                      ? 'text-teal-800 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span
                  className={`inline-flex transition-transform duration-300 ease-out ${
                    active ? '-translate-y-0.5 scale-[1.08]' : ''
                  }`}
                >
                  {renderMenuGlyph(item.iconName, active, item.customIconUrl)}
                </span>
                <span className="truncate max-w-full leading-none">
                  {resolveLabel(item)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
