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
  const cls = `${sizeClass} shrink-0`;
  const stroke = active ? 2.4 : 1.9;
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
 * Floating rounded sticky mobile bottom navigation bar (fully editable per role from Admin Dashboard).
 */
export function MobileBottomTabBar({
  items,
  mobileNavByRole,
  activeView,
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

  const isItemActive = (item: MobileNavItem) => {
    if (item.actionType === 'panel_or_auth') return isPanelActive;
    if (item.actionType === 'manager_page' || item.actionType === 'quick_today') {
      return activeView === 'manager';
    }
    if (item.actionType === 'admin_tab') return activeView === 'admin';
    if (item.actionType === 'customer_tab') return activeView === 'customer';
    if (item.actionType === 'view') return activeView === item.target;
    return false;
  };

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

  return (
    <div
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pointer-events-none"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="ناوبری سریع موبایل"
        className="pointer-events-auto max-w-lg mx-auto rounded-[1.5rem] border border-slate-300/90 dark:border-slate-700/90 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-xl shadow-[0_14px_36px_-10px_rgba(15,23,42,0.28),0_-2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.72)] px-2 py-1"
      >
        <div
          className={`grid ${gridColsClass(visibleItems.length)} items-end gap-1`}
        >
          {visibleItems.map((item, idx) => {
            const active = isItemActive(item);
            const isCenterElevated = idx === middleIndex;

            if (isCenterElevated) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleAction(item)}
                  aria-current={active ? 'page' : undefined}
                  className="relative min-h-[48px] flex flex-col items-center justify-end gap-1 min-w-0 cursor-pointer pb-1 pt-0.5 -mt-3.5 group"
                >
                  <span className="relative inline-flex shrink-0">
                    <span
                      style={
                        safeAccent
                          ? {
                              backgroundColor: safeAccent,
                              color: accentText,
                              boxShadow: `0 8px 20px -6px ${hexToRgba(safeAccent, 0.56)}`,
                            }
                          : undefined
                      }
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform duration-200 group-active:scale-95 ring-[3px] ring-[#F4F6F9] dark:ring-[#080C16] shrink-0 ${
                        safeAccent
                          ? active
                            ? 'scale-[1.03]'
                            : ''
                          : active
                            ? 'bg-teal-800 dark:bg-teal-400 text-white dark:text-slate-950 scale-[1.03] shadow-[0_8px_20px_-6px_rgba(15,118,110,0.52)]'
                            : 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 shadow-[0_8px_20px_-6px_rgba(15,118,110,0.52)]'
                      }`}
                    >
                      {renderMenuGlyph(
                        item.iconName,
                        true,
                        item.customIconUrl,
                        'w-[18px] h-[18px]',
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
                    className={`text-[10.5px] font-extrabold truncate max-w-full leading-none whitespace-nowrap ${
                      safeAccent && active
                        ? ''
                        : active
                          ? 'text-teal-800 dark:text-teal-300'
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
                style={
                  safeAccent && active
                    ? {
                        color: safeAccent,
                        backgroundColor: hexToRgba(safeAccent, 0.12),
                      }
                    : undefined
                }
                className={`relative min-h-[48px] flex-1 flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  safeAccent && active
                    ? ''
                    : active
                      ? 'text-teal-800 dark:text-teal-300 bg-teal-50/90 dark:bg-teal-950/55'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    style={safeAccent ? { backgroundColor: safeAccent } : undefined}
                    className={`absolute top-0 inset-x-3 h-[2.5px] rounded-full ${
                      safeAccent ? '' : 'bg-teal-700 dark:bg-teal-400'
                    }`}
                  />
                )}
                {renderMenuGlyph(item.iconName, active, item.customIconUrl)}
                <span className="truncate max-w-full">{resolveLabel(item)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
