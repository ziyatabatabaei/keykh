import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Coffee,
  Compass,
  Dumbbell,
  FileText,
  Gamepad2,
  LayoutGrid,
  Layers,
  Menu,
  Moon,
  Scissors,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  User as UserIcon,
  Wrench,
  X,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  LogOut,
  Search,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppView,
  CustomPage,
  HeaderConfig,
  NavActionType,
  NavMenuItem,
  NavSubMenuItem,
  User,
} from '@/src/types/contracts';
import { ColorMode } from '@/src/lib/themes';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { Logotype } from './Logotype';
import { PWAInstallButton } from './PWAInstallButton';
import { renderMenuGlyph } from './MobileBottomTabBar';
import { toPersianDigits } from '@/src/lib/booking';
import {
  isSoundEnabled,
  playUiSound,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from '@/src/lib/soundEffects';

interface NavbarProps {
  activeView: AppView;
  activeCustomSlug?: string;
  currentUser: User | null;
  navMenu: NavMenuItem[];
  headerConfig?: HeaderConfig;
  customPages?: CustomPage[];
  isScrolled: boolean;
  theme: ColorMode;
  onToggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  onNavigate: (view: AppView) => void;
  onExecuteNavAction: (actionType: NavActionType, target: string) => void;
  onViewBusinesses: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
  canGoBack?: boolean;
  onGoBack?: () => void;
  onOpenSearch?: () => void;
  onJumpToSection?: (sectionId: string) => void;
  unreadAlertsCount?: number;
  onOpenAlertsDrawer?: () => void;
}

function renderSubIcon(name?: NavSubMenuItem['iconName']) {
  const cls = 'w-4 h-4 shrink-0';
  switch (name) {
    case 'scissors':
      return <Scissors className={cls} strokeWidth={1.75} />;
    case 'sparkles':
      return <Sparkles className={cls} strokeWidth={1.75} />;
    case 'gamepad':
      return <Gamepad2 className={cls} strokeWidth={1.75} />;
    case 'wrench':
      return <Wrench className={cls} strokeWidth={1.75} />;
    case 'coffee':
      return <Coffee className={cls} strokeWidth={1.75} />;
    case 'stethoscope':
      return <Stethoscope className={cls} strokeWidth={1.75} />;
    case 'dumbbell':
      return <Dumbbell className={cls} strokeWidth={1.75} />;
    case 'layers':
      return <Layers className={cls} strokeWidth={1.75} />;
    case 'grid':
      return <LayoutGrid className={cls} strokeWidth={1.75} />;
    case 'user':
      return <UserIcon className={cls} strokeWidth={1.75} />;
    case 'shield':
      return <ShieldCheck className={cls} strokeWidth={1.75} />;
    default:
      return <Compass className={cls} strokeWidth={1.75} />;
  }
}

export function Navbar({
  activeView,
  activeCustomSlug,
  currentUser,
  navMenu,
  headerConfig,
  customPages = [],
  isScrolled,
  theme,
  onToggleTheme,
  onNavigate,
  onExecuteNavAction,
  onViewBusinesses,
  onOpenAuth,
  onLogout,
  canGoBack = false,
  onGoBack,
  onOpenSearch,
  onJumpToSection,
  unreadAlertsCount = 0,
  onOpenAlertsDrawer,
}: NavbarProps) {
  const headerRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const accountCloseTimerRef = useRef<number | null>(null);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobileId, setExpandedMobileId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    return subscribeSoundPreference((next) => setSoundOn(next));
  }, []);

  const baseVisibleMenus = navMenu.filter((item) => item.isVisible);
  const existingCustomTargets = new Set(
    baseVisibleMenus
      .filter((m) => m.actionType === 'custom_page')
      .map((m) => m.target),
  );
  const dynamicCustomMenus: NavMenuItem[] = customPages
    .filter((p) => p.isPublished && p.showInHeader && !existingCustomTargets.has(p.slug))
    .map((p) => ({
      id: `nav-custom-${p.id}`,
      label: p.title,
      actionType: 'custom_page',
      target: p.slug,
      isVisible: true,
      children: [],
    }));
  const visibleMenus = [...baseVisibleMenus, ...dynamicCustomMenus];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setAccountMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Dropdown entrance handled via CSS .kk-dropdown-enter (zero JS animation overhead)

  const handleMouseEnterItem = (item: NavMenuItem) => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    const hasSubs = item.children.some((c) => c.isVisible);
    if (hasSubs) {
      setOpenMenuId(item.id);
    } else {
      setOpenMenuId(null);
    }
  };

  const handleMouseLeaveNav = () => {
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setOpenMenuId(null);
    }, 160);
  };

  const handleAuthButton = () => {
    setMobileOpen(false);
    setOpenMenuId(null);
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (currentUser.role === 'admin') onNavigate('admin');
    else if (currentUser.role === 'manager') onNavigate('manager');
    else onNavigate('customer');
  };

  const authLabel = !currentUser
    ? headerConfig?.loginCtaLabel || 'ورود'
    : currentUser.role === 'admin'
      ? 'پنل ادمین'
      : currentUser.role === 'manager'
        ? 'پنل من'
        : headerConfig?.panelCtaLabel || 'نوبت‌های من';

  const primaryCtaLabel = headerConfig?.primaryCtaLabel || 'مشاهده کسب‌وکارها';
  const showSecondaryCta = Boolean(headerConfig?.showSecondaryCta && headerConfig?.secondaryCtaLabel?.trim());
  const secondaryCtaLabel = headerConfig?.secondaryCtaLabel?.trim() || 'ثبت کسب‌وکار';

  const runHeaderCta = (
    action: HeaderConfig['primaryCtaAction'] | undefined,
    target: string | undefined,
    fallback: () => void,
  ) => {
    setOpenMenuId(null);
    setMobileOpen(false);
    const cleanTarget = (target ?? '').trim();
    if (!action) {
      fallback();
      return;
    }
    if (action === 'external_url') {
      if (cleanTarget.startsWith('https://') || cleanTarget.startsWith('http://')) {
        const anchor = document.createElement('a');
        anchor.href = cleanTarget;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.click();
      } else if (cleanTarget.startsWith('/')) {
        onExecuteNavAction('view', cleanTarget.replace(/^\//, '') || 'home');
      } else {
        fallback();
      }
      return;
    }
    if (action === 'view') {
      onExecuteNavAction('view', cleanTarget || 'businesses');
      return;
    }
    if (action === 'custom_page') {
      if (cleanTarget) onExecuteNavAction('custom_page', cleanTarget);
      else fallback();
      return;
    }
    if (action === 'scroll_directory') {
      onExecuteNavAction('scroll_directory', cleanTarget || 'kk-nearby-map');
      return;
    }
    if (action === 'scroll_section') {
      const sectionId = cleanTarget || 'kk-nearby-map';
      if (onJumpToSection) onJumpToSection(sectionId);
      else onExecuteNavAction('scroll_directory', sectionId);
      return;
    }
    fallback();
  };

  const isActiveTop = (item: NavMenuItem) => {
    if (item.actionType === 'view' && item.target === activeView) return true;
    if (item.actionType === 'custom_page' && activeView === 'custom-page' && activeCustomSlug === item.target) {
      return true;
    }
    return false;
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 overflow-x-clip transition-shadow duration-300 border-b ${
          isScrolled
            ? 'bg-white/95 dark:bg-[#080D1A]/95 backdrop-blur-lg border-slate-300 dark:border-slate-700 shadow-[0_6px_28px_-14px_rgba(15,23,42,0.2)] dark:shadow-[0_8px_28px_-14px_rgba(0,0,0,0.7)]'
            : 'bg-white/90 dark:bg-[#080D1A]/90 backdrop-blur-md border-slate-300/80 dark:border-slate-700/80'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-6 xl:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 xl:gap-3 min-w-0">
          {/* Zone 1: Back Button (when navigable) + Brand Logotype */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            {canGoBack && onGoBack && (
              <button
                type="button"
                onClick={() => {
                  setOpenMenuId(null);
                  setMobileOpen(false);
                  onGoBack();
                }}
                aria-label="بازگشت به صفحه قبل"
                title="بازگشت"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-teal-600/70 dark:hover:border-blue-400/70 hover:text-teal-700 dark:hover:text-blue-400 transition-colors cursor-pointer shrink-0"
              >
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                setMobileOpen(false);
                onNavigate('home');
              }}
              aria-label="کی خالیه — بازگشت به صفحه اصلی"
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 rounded-lg py-1"
            >
              <Logotype
                size="md"
                brandFirst={headerConfig?.brandFirst}
                brandSecond={headerConfig?.brandSecond}
                logoImageUrl={headerConfig?.brandLogoImage}
              />
            </button>
          </div>

          {/* Zone 2: Modular Customizable Navigation */}
          <nav
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0 shrink"
            onMouseLeave={handleMouseLeaveNav}
            aria-label="منوی اصلی"
          >
            {visibleMenus.map((item) => {
              const visibleChildren = item.children.filter((c) => c.isVisible);
              const hasDropdown = visibleChildren.length > 0;
              const isOpen = openMenuId === item.id;
              const isActive = isActiveTop(item);

              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => handleMouseEnterItem(item)}
                >
                  <button
                    type="button"
                    aria-expanded={hasDropdown ? isOpen : undefined}
                    onClick={() => {
                      playUiSound('tap');
                      if (hasDropdown) {
                        setOpenMenuId(isOpen ? null : item.id);
                      } else {
                        setOpenMenuId(null);
                        onExecuteNavAction(item.actionType, item.target);
                      }
                    }}
                    className={`group inline-flex items-center gap-1 px-2 xl:px-2.5 2xl:px-3 py-2 rounded-xl border text-[12px] xl:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isOpen || isActive
                        ? 'text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/55 border-teal-700/35 dark:border-teal-400/45'
                        : 'border-transparent text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:border-slate-300/80 dark:hover:border-slate-700'
                    }`}
                  >
                    {(item.iconName || item.customIconUrl) && (
                      <span className="inline-flex items-center justify-center opacity-85">
                        {renderMenuGlyph(item.iconName, isActive || isOpen, item.customIconUrl, 'w-4 h-4')}
                      </span>
                    )}
                    <span>{item.label}</span>
                    {hasDropdown && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-teal-700 dark:text-teal-300' : ''
                        }`}
                      />
                    )}
                  </button>

                  {hasDropdown && isOpen && (
                    <div
                      ref={dropdownRef}
                      className={`kk-dropdown-enter absolute top-full right-0 pt-2.5 z-50 ${
                        visibleChildren.length >= 4 ? 'w-[560px]' : 'w-[340px]'
                      }`}
                    >
                      <div className="kk-surface-elevated rounded-2xl bg-white dark:bg-slate-900 p-2.5">
                        <div
                          className={`grid gap-1.5 ${
                            visibleChildren.length >= 4 ? 'grid-cols-2' : 'grid-cols-1'
                          }`}
                        >
                          {visibleChildren.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onExecuteNavAction(sub.actionType, sub.target);
                              }}
                              className="group/sub flex items-start gap-3 rounded-xl p-2.5 text-right transition-colors cursor-pointer hover:bg-slate-100/85 dark:hover:bg-slate-800/75"
                            >
                              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/sub:scale-105 ${TOPIC_STYLES.teal.iconBox}`}>
                                {renderSubIcon(sub.iconName)}
                              </span>
                              <span className="min-w-0 space-y-0.5">
                                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 transition-colors truncate">
                                  {sub.label}
                                </span>
                                {sub.description && (
                                  <span className="block text-[11px] leading-5 text-slate-600 dark:text-slate-300 text-pretty">
                                    {sub.description}
                                  </span>
                                )}
                              </span>
                            </button>
                          ))}
                        </div>

                        {item.actionType === 'scroll_directory' && (
                          <div className="mt-2 pt-2 border-t border-slate-300/70 dark:border-slate-700/80">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onViewBusinesses();
                              }}
                              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${TOPIC_STYLES.teal.softBox}`}
                            >
                              <span>مشاهده همه کسب‌وکارهای فعال</span>
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Zone 3: Search + Theme toggle + Primary & Login CTAs */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenSearch && (
              <button
                type="button"
                onClick={() => {
                  playUiSound('open');
                  setOpenMenuId(null);
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                aria-label="جستجوی کسب‌وکارها"
                title="جستجو (Ctrl+K)"
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/70 dark:hover:border-blue-400/70 hover:text-teal-700 dark:hover:text-blue-400 transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" strokeWidth={2} />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = toggleSoundEnabled();
                setSoundOn(next);
              }}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'قطع افکت‌های صدایی' : 'فعال‌سازی افکت‌های صدایی'}
              title={soundOn ? 'افکت صدایی روشن' : 'افکت صدایی خاموش'}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/70 dark:hover:border-blue-400/70 transition-colors cursor-pointer shrink-0"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-teal-700 dark:text-blue-400" strokeWidth={2} />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400 dark:text-slate-500" strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => onToggleTheme(e)}
              aria-label={theme === 'dark' ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
              title={theme === 'dark' ? 'تم روشن' : 'تم تیره'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/70 dark:hover:border-teal-400/70 transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" strokeWidth={2} />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" strokeWidth={2} />
              )}
            </button>

            {onOpenAlertsDrawer &&
              (currentUser?.role === 'manager' || currentUser?.role === 'customer') && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    setMobileOpen(false);
                    onOpenAlertsDrawer();
                  }}
                  aria-label="مشاهده اعلان‌ها و پیام‌های رزرو"
                  title="اعلان‌ها و پیام‌ها"
                  className="kk-press relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600/70 dark:hover:border-blue-400/70 transition-colors cursor-pointer shrink-0"
                >
                  <Bell className="w-4 h-4" strokeWidth={2} />
                  {unreadAlertsCount > 0 && (
                    <span
                      key={unreadAlertsCount}
                      aria-label={`${toPersianDigits(unreadAlertsCount)} اعلان جدید`}
                      className="kk-badge-pop absolute -top-1 -left-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-black font-mono-num leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-950"
                    >
                      {unreadAlertsCount > 9 ? '۹+' : toPersianDigits(unreadAlertsCount)}
                    </span>
                  )}
                </button>
              )}

            {activeView !== 'tenant' && (
              <PWAInstallButton variant="compact" alwaysVisible iconOnlyOnMobile />
            )}

            {showSecondaryCta && (
              <button
                type="button"
                onClick={() =>
                  runHeaderCta(
                    headerConfig?.secondaryCtaAction,
                    headerConfig?.secondaryCtaTarget,
                    () => onNavigate('register-business'),
                  )
                }
                className="hidden min-[1400px]:inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-teal-700/60 dark:hover:border-teal-400/60 text-slate-800 dark:text-slate-100 px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {secondaryCtaLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                runHeaderCta(
                  headerConfig?.primaryCtaAction,
                  headerConfig?.primaryCtaTarget,
                  () => onViewBusinesses(),
                )
              }
              className="hidden xl:inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <span>{primaryCtaLabel}</span>
            </button>

            <div
              className="hidden sm:block relative"
              onMouseEnter={() => {
                if (accountCloseTimerRef.current) {
                  window.clearTimeout(accountCloseTimerRef.current);
                  accountCloseTimerRef.current = null;
                }
                if (currentUser) setAccountMenuOpen(true);
              }}
              onMouseLeave={() => {
                accountCloseTimerRef.current = window.setTimeout(() => {
                  setAccountMenuOpen(false);
                }, 160);
              }}
            >
              <button
                type="button"
                aria-expanded={currentUser ? accountMenuOpen : undefined}
                onClick={handleAuthButton}
                className="kk-press relative inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white border border-slate-900 dark:border-slate-200 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{authLabel}</span>
                {currentUser && unreadAlertsCount > 0 && (
                  <span
                    key={unreadAlertsCount}
                    aria-label={`${toPersianDigits(unreadAlertsCount)} اعلان جدید`}
                    className="kk-badge-pop min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black font-mono-num leading-none inline-flex items-center justify-center"
                  >
                    {unreadAlertsCount > 9 ? '۹+' : toPersianDigits(unreadAlertsCount)}
                  </span>
                )}
                {currentUser && (
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-80 transition-transform duration-200 ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>

              {currentUser && accountMenuOpen && (
                <div className="absolute top-full left-0 pt-2.5 w-64 z-50">
                  <div className="kk-surface-elevated rounded-2xl bg-white dark:bg-slate-900 p-2 space-y-0.5">
                    <div className="px-3 py-2 mb-1 border-b border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        {currentUser.role === 'admin'
                          ? 'دسترسی ادمین کل'
                          : currentUser.role === 'manager'
                            ? 'مدیر کسب‌وکار'
                            : 'حساب مشتری'}
                      </div>
                    </div>

                    {currentUser.role === 'admin' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('admin');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                          <span>پیشخوان پنل ادمین</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onViewBusinesses();
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Store className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                          <span>مدیریت کسب‌وکارها</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('plans');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Layers className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                          <span>مدیریت پلن‌ها و تعرفه</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('register-business');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <LayoutGrid className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                          <span>ثبت کسب‌وکار جدید</span>
                        </button>
                      </>
                    )}

                    {currentUser.role === 'manager' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('manager');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <CalendarCheck className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                          <span>برنامه امروز و نوبت‌ها</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onViewBusinesses();
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Store className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                          <span>مشاهده لیست کسب‌وکارها</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('plans');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Layers className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                          <span>پلن‌ها و امکانات</span>
                        </button>
                      </>
                    )}

                    {currentUser.role === 'customer' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate('customer');
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <CalendarCheck className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                          <span>نوبت‌ها و محبوب‌های من</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onViewBusinesses();
                          }}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Store className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                          <span>رزرو سریع از کسب‌وکارها</span>
                        </button>
                      </>
                    )}

                    <div className="pt-1 mt-1 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>خروج از حساب</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Off-Canvas Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-250 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`absolute top-0 right-0 h-full w-[min(86vw,340px)] bg-white dark:bg-[#0A0F1A] border-l border-slate-300 dark:border-slate-700 flex flex-col transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="h-16 px-5 border-b border-slate-300 dark:border-slate-700 flex items-center justify-between gap-2">
            <Logotype
              size="sm"
              brandFirst={headerConfig?.brandFirst}
              brandSecond={headerConfig?.brandSecond}
              logoImageUrl={headerConfig?.brandLogoImage}
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = toggleSoundEnabled();
                  setSoundOn(next);
                }}
                aria-pressed={soundOn}
                aria-label={soundOn ? 'قطع افکت‌های صدایی' : 'فعال‌سازی افکت‌های صدایی'}
                className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {soundOn ? (
                  <Volume2 className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="بستن منو"
                className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-slate-200/85 dark:divide-slate-800">
            {visibleMenus.map((item) => {
              const visibleChildren = item.children.filter((c) => c.isVisible);
              const hasSubs = visibleChildren.length > 0;
              const expanded = expandedMobileId === item.id;

              return (
                <div key={item.id} className="py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (hasSubs) {
                        setExpandedMobileId(expanded ? null : item.id);
                      } else {
                        setMobileOpen(false);
                        onExecuteNavAction(item.actionType, item.target);
                      }
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      {(item.iconName || item.customIconUrl) ? (
                        <span className="inline-flex items-center justify-center text-teal-700 dark:text-blue-400">
                          {renderMenuGlyph(item.iconName, false, item.customIconUrl, 'w-4 h-4')}
                        </span>
                      ) : item.actionType === 'custom_page' ? (
                        <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                      ) : null}
                      <span>{item.label}</span>
                    </span>
                    {hasSubs && (
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-teal-700 dark:text-teal-300' : ''
                        }`}
                      />
                    )}
                  </button>

                  {hasSubs && expanded && (
                    <div className="mt-1 space-y-0.5 pr-3 pb-1 border-r border-slate-200 dark:border-slate-700 mr-3">
                      {visibleChildren.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setMobileOpen(false);
                            onExecuteNavAction(sub.actionType, sub.target);
                          }}
                          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-right text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                        >
                          <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                            {renderSubIcon(sub.iconName)}
                          </span>
                          <span>{sub.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-300 dark:border-slate-700 space-y-2.5">
            {activeView !== 'tenant' && (
              <PWAInstallButton variant="full" alwaysVisible onTrigger={() => setMobileOpen(false)} />
            )}
            <button
              type="button"
              onClick={() =>
                runHeaderCta(
                  headerConfig?.primaryCtaAction,
                  headerConfig?.primaryCtaTarget,
                  () => onViewBusinesses(),
                )
              }
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              {primaryCtaLabel}
            </button>
            {showSecondaryCta && (
              <button
                type="button"
                onClick={() =>
                  runHeaderCta(
                    headerConfig?.secondaryCtaAction,
                    headerConfig?.secondaryCtaTarget,
                    () => onNavigate('register-business'),
                  )
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                {secondaryCtaLabel}
              </button>
            )}
            <button
              type="button"
              onClick={handleAuthButton}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              {authLabel}
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="w-full rounded-xl border border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/35 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
              >
                خروج از حساب ({currentUser.name})
              </button>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
