/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { installAudioAutoUnlock, playUiSound } from '@/src/lib/soundEffects';
import { MotionRoot } from '@/src/components/MotionPrimitives';
import {
  AppView,
  Appointment,
  AppointmentStatus,
  ArticleComment,
  BookingResource,
  DateScheduleOverride,
  KeyKhalieDatabase,
  NavActionType,
  NotificationLog,
  ResourceKind,
  ServiceItem,
  Tenant,
  User,
  UserRole,
  WorkingDay,
} from '@/src/types/contracts';
import {
  loadCachedDatabaseSync,
  loadSessionUserId,
  saveDatabase,
  saveSessionUserId,
} from '@/src/lib/storage';
import { DEFAULT_WORKING_DAYS, GENERATED_IMAGES } from '@/src/data/defaults';
import { createDefaultSiteConfig } from '@/src/data/landingContent';
import {
  applyScopedBrandAccent,
  applySitePalette,
  applyTheme,
  ColorMode,
  loadInitialTheme,
} from '@/src/lib/themes';
import {
  formatJalaliDate,
  generateTrackingCode,
  resolveResourceForBooking,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta } from '@/src/lib/statusLabels';
import { generateSecureId } from '@/src/lib/crypto';
import { canUserManageTenant, getManageableTenants, getPlanUsage, hasFeature } from '@/src/lib/access';
import { validateReviewInput } from '@/src/lib/reviews';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import {
  createEmptyProductionDatabase,
  isPreviewSandboxMode,
} from '@/src/lib/runtimeMode';
import {
  buildCustomerPanelDeepLink,
  buildPermalinkPath,
  buildStructuredJsonLd,
  parseCustomerPanelDeepLink,
  parsePathnameToRoute,
  resolveTenantSlugFromHostname,
  RouteState,
} from '@/src/lib/routing';
import { useDocumentSeoSync } from '@/src/hooks/useDocumentSeoSync';
import { useManagerCatalogActions } from '@/src/hooks/useManagerCatalogActions';
import { resolveInviteLinkForRegistration, useBranchActions } from '@/src/hooks/useBranchActions';
import { useAdminActions } from '@/src/hooks/useAdminActions';
import { Navbar } from '@/src/components/Navbar';
import { Footer } from '@/src/components/Footer';
import {
  FloatingQuickAction,
  TenantFloatingChannel,
  TenantFloatingContactContext,
} from '@/src/components/FloatingQuickAction';
import { MobileBottomTabBar } from '@/src/components/MobileBottomTabBar';
import { ToastHost, ToastMessage, ToastType } from '@/src/components/ToastHost';
import {
  normalizeInstagramHandle,
  resolveTenantAccentHex,
} from '@/src/lib/categoryDecor';
import { OfflineIndicator } from '@/src/components/OfflineIndicator';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { PageSkeleton, type PageSkeletonVariant } from '@/src/components/PageSkeleton';
import { GMP_QUOTA_EXCEEDED_EVENT } from '@/src/lib/mapsResilience';
import {
  cacheCustomerAppointments,
  clearCachedCustomerAppointments,
} from '@/src/lib/offlineCache';
import { HomeView } from '@/src/pages/HomeView';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';
import { IRAN_CITY_PRESETS, LocationFilter } from '@/src/lib/geo';

const NotFoundView = lazy(() =>
  import('@/src/pages/NotFoundView').then((m) => ({
    default: m.NotFoundView,
  })),
);
const AuthModal = lazy(() =>
  import('@/src/components/AuthModal').then((m) => ({
    default: m.AuthModal,
  })),
);
const BookingAlertsDrawer = lazy(() =>
  import('@/src/components/BookingAlertsDrawer').then((m) => ({
    default: m.BookingAlertsDrawer,
  })),
);

const BusinessesDirectoryView = lazy(() =>
  import('@/src/pages/BusinessesDirectoryView').then((m) => ({
    default: m.BusinessesDirectoryView,
  })),
);
const RegisterBusinessView = lazy(() =>
  import('@/src/pages/RegisterBusinessView').then((m) => ({
    default: m.RegisterBusinessView,
  })),
);
const PlansView = lazy(() =>
  import('@/src/pages/PlansView').then((m) => ({ default: m.PlansView })),
);
const TenantProfileView = lazy(() =>
  import('@/src/pages/TenantProfileView').then((m) => ({ default: m.TenantProfileView })),
);
const CustomerPanelView = lazy(() =>
  import('@/src/pages/CustomerPanelView').then((m) => ({ default: m.CustomerPanelView })),
);
const ManagerPanelView = lazy(() =>
  import('@/src/pages/ManagerPanelView').then((m) => ({ default: m.ManagerPanelView })),
);
const AdminPanelView = lazy(() =>
  import('@/src/pages/AdminPanelView').then((m) => ({ default: m.AdminPanelView })),
);
const AboutView = lazy(() =>
  import('@/src/pages/AboutView').then((m) => ({ default: m.AboutView })),
);
const ContactView = lazy(() =>
  import('@/src/pages/ContactView').then((m) => ({ default: m.ContactView })),
);
const CustomPageView = lazy(() =>
  import('@/src/pages/CustomPageView').then((m) => ({ default: m.CustomPageView })),
);
const ArticlesView = lazy(() =>
  import('@/src/pages/ArticlesView').then((m) => ({ default: m.ArticlesView })),
);
const ArticleDetailView = lazy(() =>
  import('@/src/pages/ArticleDetailView').then((m) => ({ default: m.ArticleDetailView })),
);
const LocationSearchModal = lazy(() =>
  import('@/src/components/LocationSearchModal').then((m) => ({
    default: m.LocationSearchModal,
  })),
);
const GlobalSearchModal = lazy(() =>
  import('@/src/components/GlobalSearchModal').then((m) => ({
    default: m.GlobalSearchModal,
  })),
);

const RECENT_TENANTS_KEY = 'kk_recent_tenants_v1';

function loadRecentTenantSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TENANTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 4);
  } catch {
    return [];
  }
}

function inferResourceKindForPreset(preset?: string): ResourceKind {
  if (preset === 'gamenet') return 'system';
  if (preset === 'cafe') return 'table';
  if (preset === 'mechanic') return 'bay';
  return 'staff';
}

export default function App() {
  const isSandboxRuntime = isPreviewSandboxMode() && !isWordPressApiEnabled();
  const initialCachedDbRef = useRef<KeyKhalieDatabase | null | undefined>(undefined);
  if (initialCachedDbRef.current === undefined) {
    initialCachedDbRef.current = isSandboxRuntime ? loadCachedDatabaseSync() : null;
  }
  const sandboxHydratedRef = useRef<boolean>(!isSandboxRuntime || initialCachedDbRef.current !== null);
  const [db, setDb] = useState<KeyKhalieDatabase>(
    () => initialCachedDbRef.current ?? createEmptyProductionDatabase(),
  );
  const [theme, setTheme] = useState<ColorMode>(() => loadInitialTheme());
  const [initialRoute] = useState<RouteState>(() => {
    if (typeof window === 'undefined') return { view: 'home' };
    const parsed = parsePathnameToRoute(window.location.pathname);
    const subSlug =
      parsed.view === 'home'
        ? resolveTenantSlugFromHostname(window.location.hostname)
        : null;
    if (subSlug) return { view: 'tenant', tenantSlug: subSlug };
    return parsed;
  });
  const [activeView, setActiveView] = useState<AppView>(() => initialRoute.view);
  const [activeTenantSlug, setActiveTenantSlug] = useState<string>(
    () => initialRoute.tenantSlug ?? 'barber',
  );
  const [activeCustomPageSlug, setActiveCustomPageSlug] = useState<string>(
    () => initialRoute.customPageSlug ?? '',
  );
  const [activeArticleSlug, setActiveArticleSlug] = useState<string>(
    () => initialRoute.articleSlug ?? '',
  );
  const [activeArticleCategory, setActiveArticleCategory] = useState<string | undefined>(
    () => initialRoute.articleCategorySlug,
  );
  const [requestedNotFoundPath, setRequestedNotFoundPath] = useState<string | undefined>(
    () => initialRoute.requestedPath,
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    isSandboxRuntime ? loadSessionUserId() : null,
  );
  const [recentTenantSlugs, setRecentTenantSlugs] = useState<string[]>(() =>
    loadRecentTenantSlugs(),
  );
  const [authModal, setAuthModal] = useState<{
    isOpen: boolean;
    mode: 'login' | 'register';
    message?: string;
  }>({ isOpen: false, mode: 'login' });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isScrolled, setIsScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? (window.scrollY || 0) > 12 : false,
  );
  const [directoryCategoryId, setDirectoryCategoryId] = useState<string>(() => {
    if (initialRoute.view === 'businesses' && initialRoute.categorySlug) {
      return (
        db.categories.find((c) => c.slug === initialRoute.categorySlug && c.isActive)?.id ?? 'all'
      );
    }
    return 'all';
  });
  const [unknownDirectoryCategorySlug, setUnknownDirectoryCategorySlug] = useState<string | undefined>(
    () => {
      if (
        initialRoute.view === 'businesses' &&
        initialRoute.categorySlug &&
        initialRoute.categorySlug !== 'all' &&
        !db.categories.some((c) => c.slug === initialRoute.categorySlug && c.isActive)
      ) {
        return initialRoute.categorySlug;
      }
      return undefined;
    },
  );
  const [directoryQuery, setDirectoryQuery] = useState<string>('');
  const [directoryOffersOnly, setDirectoryOffersOnly] = useState<boolean>(false);
  const [directorySortMode, setDirectorySortMode] = useState<
    'recommended' | 'top_rated' | 'services' | 'nearest' | undefined
  >(undefined);
  const [locationFilter, setLocationFilter] = useState<LocationFilter | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [tenantStickyQuickBookVisible, setTenantStickyQuickBookVisible] = useState(false);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);
  const [snoozedAlertSig, setSnoozedAlertSig] = useState('');
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [managerTabRequest, setManagerTabRequest] = useState<{
    tab: ManagerTab;
    sectionId?: string;
    appointmentId?: string;
    tenantId?: string;
    nonce: number;
  } | null>(null);
  const [activeManagerTab, setActiveManagerTab] = useState<string>('overview');
  const [managerActiveTenantId, setManagerActiveTenantId] = useState<string | null>(null);
  const [activeAdminTab, setActiveAdminTab] = useState<string>('plans');
  const lastRouteKeyRef = useRef<string>('');
  const [customerSectionRequest, setCustomerSectionRequest] = useState<{
    section: 'appointments' | 'favorites' | 'profile';
    appointmentId?: string;
    tenantSlug?: string;
    nonce: number;
  } | null>(() => {
    if (typeof window === 'undefined' || initialRoute.view !== 'customer') return null;
    const dl = parseCustomerPanelDeepLink(window.location.search);
    if (!dl.tenantSlug && !dl.appointmentRef) return null;
    return {
      section: 'appointments',
      tenantSlug: dl.tenantSlug,
      appointmentId: dl.appointmentRef,
      nonce: Date.now(),
    };
  });
  const [adminTabRequest, setAdminTabRequest] = useState<{
    tab:
      | 'overview'
      | 'tenants'
      | 'categories'
      | 'catalog'
      | 'plans'
      | 'menus'
      | 'cms'
      | 'users'
      | 'tickets';
    nonce: number;
  } | null>(null);

  const pushToast = useCallback((text: string, type: ToastType = 'success') => {
    if (type === 'error') {
      playUiSound('error');
    }
    const id = generateSecureId('toast');
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let ticking = false;
    const syncScroll = () => {
      const next = (window.scrollY || 0) > 12;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        syncScroll();
        ticking = false;
      });
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    applyTheme(theme, db.siteConfig?.themePalette);
    applySitePalette(db.siteConfig?.themePalette, theme);
  }, [theme, db.siteConfig?.themePalette]);

  // Dynamically scope the active business's corporate brand color onto ALL chrome
  // (header, drawer, mobile bottom bar, floating support, sidebar, tabs, badges)
  // strictly while viewing that business's public page OR its Manager Panel.
  // Exits cleanly back to KeyKhalie's default Teal/Cobalt palette everywhere else.
  useEffect(() => {
    let scopedTenant = null as typeof db.tenants[number] | null;
    if (activeView === 'tenant' && activeTenantSlug) {
      scopedTenant = db.tenants.find((t) => t.slug === activeTenantSlug) ?? null;
    } else if (activeView === 'manager') {
      const managerUser = db.users.find((u) => u.id === currentUserId);
      const targetId =
        managerActiveTenantId ??
        getManageableTenants(db, managerUser)[0]?.id ??
        (managerUser?.role === 'admin' ? db.tenants[0]?.id : undefined);
      if (targetId) {
        scopedTenant = db.tenants.find((t) => t.id === targetId) ?? null;
      }
    }
    if (!scopedTenant) {
      applyScopedBrandAccent(null, theme);
      return;
    }
    const cat = db.categories.find((c) => c.id === scopedTenant!.categoryId);
    const resolvedAccent = resolveTenantAccentHex(
      scopedTenant.accentOverride,
      scopedTenant.themePresetOverride,
      cat?.themePreset,
    );
    applyScopedBrandAccent(resolvedAccent, theme);
    return () => {
      applyScopedBrandAccent(null, theme);
    };
  }, [activeView, activeTenantSlug, managerActiveTenantId, currentUserId, db.tenants, db.categories, db.users, theme]);

  const latestDbRef = useRef(db);
  latestDbRef.current = db;
  const hasMountedDbRef = useRef(false);
  const pendingDbSaveRef = useRef(false);

  useEffect(() => {
    if (!isSandboxRuntime || sandboxHydratedRef.current) return;
    let cancelled = false;
    void import('@/src/lib/repository').then(({ loadDatabase }) => {
      if (cancelled) return;
      sandboxHydratedRef.current = true;
      setDb(loadDatabase());
    });
    return () => {
      cancelled = true;
    };
  }, [isSandboxRuntime]);

  useEffect(() => {
    if (!isSandboxRuntime || !sandboxHydratedRef.current) return;
    if (!hasMountedDbRef.current) {
      hasMountedDbRef.current = true;
      return;
    }
    pendingDbSaveRef.current = true;
    const timer = window.setTimeout(() => {
      pendingDbSaveRef.current = false;
      saveDatabase(latestDbRef.current);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [db, isSandboxRuntime]);

  useEffect(() => {
    if (!isSandboxRuntime || typeof window === 'undefined') return;
    const flushPendingSave = () => {
      if (!pendingDbSaveRef.current) return;
      pendingDbSaveRef.current = false;
      saveDatabase(latestDbRef.current);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      flushPendingSave();
      window.removeEventListener('pagehide', flushPendingSave);
      window.removeEventListener('beforeunload', flushPendingSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isSandboxRuntime]);

  useEffect(() => {
    if (!isSandboxRuntime) return;
    saveSessionUserId(currentUserId);
  }, [currentUserId, isSandboxRuntime]);

  // Keep a lightweight offline snapshot of the signed-in customer's latest appointments without blocking login paint
  useEffect(() => {
    if (!currentUserId) return;
    const timer = window.setTimeout(() => {
      cacheCustomerAppointments(currentUserId, db.appointments, (tenantId) => {
        const found = db.tenants.find((t) => t.id === tenantId);
        return found ? { name: found.name, slug: found.slug } : undefined;
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [currentUserId, db.appointments, db.tenants]);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener(GMP_QUOTA_EXCEEDED_EVENT, onQuotaExceeded);
    return () => window.removeEventListener(GMP_QUOTA_EXCEEDED_EVENT, onQuotaExceeded);
  }, []);

  const [everLocationOpen, setEverLocationOpen] = useState(false);
  const [everSearchOpen, setEverSearchOpen] = useState(false);
  const [everAuthOpen, setEverAuthOpen] = useState(false);
  const [everAlertsOpen, setEverAlertsOpen] = useState(false);

  useEffect(() => {
    if (locationModalOpen) setEverLocationOpen(true);
  }, [locationModalOpen]);

  useEffect(() => {
    if (searchModalOpen) setEverSearchOpen(true);
  }, [searchModalOpen]);

  useEffect(() => {
    if (authModal.isOpen) setEverAuthOpen(true);
  }, [authModal.isOpen]);

  useEffect(() => {
    if (alertsDrawerOpen) setEverAlertsOpen(true);
  }, [alertsDrawerOpen]);

  useEffect(() => {
    return installAudioAutoUnlock();
  }, []);

  // Pre-warm most-visited lazy routes during browser idle time so switching pages feels instant
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    const prefetchRoutes = () => {
      void import('@/src/components/AuthModal');
      void import('@/src/components/BookingAlertsDrawer');
      void import('@/src/components/GlobalSearchModal');
      void import('@/src/components/LocationSearchModal');
      void import('@/src/pages/BusinessesDirectoryView');
      void import('@/src/pages/TenantProfileView');
      void import('@/src/pages/PlansView');
      void import('@/src/pages/CustomerPanelView');
      void import('@/src/pages/ManagerPanelView');
    };

    type IdleWindow = Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const w = window as IdleWindow;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetchRoutes, { timeout: 3000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchRoutes, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => {
          playUiSound(prev ? 'close' : 'open');
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isWordPressApiEnabled()) return;
    const controller = new AbortController();
    apiClient
      .fetchBootstrap(controller.signal)
      .then((res) => {
        if (res.source === 'wordpress-bff') {
          setDb(res.db);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'دریافت اطلاعات از سرور اصلی ناموفق بود.';
        pushToast(message, 'error');
      });
    return () => controller.abort();
  }, [pushToast]);

  const [navHistoryDepth, setNavHistoryDepth] = useState(0);

  const syncBrowserUrl = useCallback((route: RouteState) => {
    if (typeof window === 'undefined') return;
    const nextPath = buildPermalinkPath(route);
    if (window.location.pathname !== nextPath) {
      const prevIdx =
        typeof window.history.state?.kkIdx === 'number'
          ? (window.history.state.kkIdx as number)
          : 0;
      const nextIdx = prevIdx + 1;
      window.history.pushState({ kkIdx: nextIdx }, '', nextPath);
      setNavHistoryDepth(nextIdx);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof window.history.state?.kkIdx !== 'number') {
      const fullCurrentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      window.history.replaceState({ kkIdx: 0 }, '', fullCurrentUrl);
    } else {
      setNavHistoryDepth(window.history.state.kkIdx as number);
    }
  }, []);

  useEffect(() => {
    const onPopState = (ev: PopStateEvent) => {
      const idx = typeof ev.state?.kkIdx === 'number' ? (ev.state.kkIdx as number) : 0;
      setNavHistoryDepth(idx);
      const parsed = parsePathnameToRoute(window.location.pathname);
      const subSlug =
        parsed.view === 'home'
          ? resolveTenantSlugFromHostname(window.location.hostname)
          : null;
      if (subSlug) {
        setActiveView('tenant');
        setActiveTenantSlug(subSlug);
      } else {
        setActiveView(parsed.view);
        if (parsed.tenantSlug) setActiveTenantSlug(parsed.tenantSlug);
      }
      setRequestedNotFoundPath(parsed.requestedPath);
      if (parsed.customPageSlug !== undefined) {
        setActiveCustomPageSlug(parsed.customPageSlug);
      }
      if (parsed.articleSlug !== undefined) {
        setActiveArticleSlug(parsed.articleSlug);
      }
      if (parsed.view === 'articles') {
        setActiveArticleCategory(parsed.articleCategorySlug);
      }
      if (parsed.view === 'businesses') {
        const matchedCat = parsed.categorySlug
          ? db.categories.find((c) => c.slug === parsed.categorySlug && c.isActive)?.id
          : undefined;
        setDirectoryCategoryId(matchedCat ?? 'all');
        setUnknownDirectoryCategorySlug(
          parsed.categorySlug && parsed.categorySlug !== 'all' && !matchedCat
            ? parsed.categorySlug
            : undefined,
        );
      } else {
        setUnknownDirectoryCategorySlug(undefined);
      }
      if (parsed.view === 'customer') {
        const dl = parseCustomerPanelDeepLink(window.location.search);
        if (dl.tenantSlug || dl.appointmentRef) {
          setCustomerSectionRequest({
            section: 'appointments',
            tenantSlug: dl.tenantSlug,
            appointmentId: dl.appointmentRef,
            nonce: Date.now(),
          });
        }
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [db.categories]);

  // Global guaranteed scroll-to-top on ANY route / tenant / article / page change (never flashes footer)
  useLayoutEffect(() => {
    const routeKey = `${activeView}|${activeTenantSlug}|${activeCustomPageSlug}|${activeArticleSlug}|${activeArticleCategory ?? ''}`;
    if (lastRouteKeyRef.current && lastRouteKeyRef.current !== routeKey) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const raf = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
        document.documentElement.scrollTop = 0;
      });
      lastRouteKeyRef.current = routeKey;
      return () => window.cancelAnimationFrame(raf);
    }
    lastRouteKeyRef.current = routeKey;
    return undefined;
  }, [activeView, activeTenantSlug, activeCustomPageSlug, activeArticleSlug, activeArticleCategory]);

  const handleGoBack = useCallback(() => {
    if (typeof window !== 'undefined' && navHistoryDepth > 0) {
      window.history.back();
      return;
    }
    setActiveView('home');
    syncBrowserUrl({ view: 'home' });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
  }, [navHistoryDepth, syncBrowserUrl]);

  const activeSeoCategorySlug =
    activeView === 'businesses'
      ? directoryCategoryId !== 'all'
        ? db.categories.find((c) => c.id === directoryCategoryId)?.slug
        : unknownDirectoryCategorySlug
      : undefined;

  useDocumentSeoSync({
    db,
    routeState: {
      view: activeView,
      tenantSlug: activeTenantSlug,
      categorySlug: activeSeoCategorySlug,
      customPageSlug: activeCustomPageSlug,
      articleSlug: activeArticleSlug,
      articleCategorySlug: activeArticleCategory,
      requestedPath: activeView === 'not-found' ? requestedNotFoundPath : undefined,
    },
    jsonLdScriptId: 'kk-dynamic-jsonld',
    resolveJsonLd: buildStructuredJsonLd,
  });

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) ?? null,
    [db.users, currentUserId],
  );

  const updateDb = useCallback((updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => {
    setDb((prev) => updater(prev));
  }, []);

  const navigate = useCallback(
    (view: AppView) => {
      setActiveView(view);
      syncBrowserUrl({
        view,
        tenantSlug: view === 'tenant' ? activeTenantSlug : undefined,
        customPageSlug: view === 'custom-page' ? activeCustomPageSlug : undefined,
        articleSlug: view === 'article' ? activeArticleSlug : undefined,
        articleCategorySlug: view === 'articles' ? activeArticleCategory : undefined,
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [
      activeArticleCategory,
      activeArticleSlug,
      activeCustomPageSlug,
      activeTenantSlug,
      syncBrowserUrl,
    ],
  );

  const openTenant = useCallback(
    (slug: string) => {
      if (slug && slug.trim()) {
        setRecentTenantSlugs((prev) => {
          const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 4);
          try {
            window.localStorage.setItem(RECENT_TENANTS_KEY, JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
          return next;
        });
      }
      setActiveTenantSlug(slug);
      setActiveView('tenant');
      syncBrowserUrl({ view: 'tenant', tenantSlug: slug });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [syncBrowserUrl],
  );

  const openCustomerAppointmentDeepLink = useCallback(
    (appointmentId?: string, tenantSlug?: string) => {
      const nextUrl = buildCustomerPanelDeepLink({
        tenantSlug,
        appointmentRef: appointmentId,
      });
      setCustomerSectionRequest({
        section: 'appointments',
        appointmentId,
        tenantSlug,
        nonce: Date.now(),
      });
      setActiveView('customer');
      if (typeof window !== 'undefined') {
        const currentFull = `${window.location.pathname}${window.location.search}`;
        if (currentFull !== nextUrl) {
          const prevIdx =
            typeof window.history.state?.kkIdx === 'number'
              ? (window.history.state.kkIdx as number)
              : 0;
          const nextIdx = prevIdx + 1;
          window.history.pushState({ kkIdx: nextIdx }, '', nextUrl);
          setNavHistoryDepth(nextIdx);
        }
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [],
  );

  const openCustomPage = useCallback(
    (slug: string) => {
      setActiveCustomPageSlug(slug);
      setActiveView('custom-page');
      syncBrowserUrl({ view: 'custom-page', customPageSlug: slug });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [syncBrowserUrl],
  );

  const openArticles = useCallback(
    (category?: string) => {
      setActiveArticleCategory(category);
      setActiveView('articles');
      syncBrowserUrl({ view: 'articles', articleCategorySlug: category });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [syncBrowserUrl],
  );

  const openArticle = useCallback(
    (slug: string) => {
      setActiveArticleSlug(slug);
      setActiveView('article');
      syncBrowserUrl({ view: 'article', articleSlug: slug });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [syncBrowserUrl],
  );

  const handleOpenBusinesses = useCallback(
    (opts?: {
      categoryId?: string;
      query?: string;
      offersOnly?: boolean;
      sortMode?: 'recommended' | 'top_rated' | 'services' | 'nearest';
    }) => {
      setUnknownDirectoryCategorySlug(undefined);
      const nextCategoryId = opts?.categoryId !== undefined ? opts.categoryId : 'all';
      if (opts?.categoryId !== undefined || opts) {
        setDirectoryCategoryId(nextCategoryId);
      }
      setDirectoryQuery(opts?.query ?? '');
      setDirectoryOffersOnly(Boolean(opts?.offersOnly));
      setDirectorySortMode(opts?.sortMode);
      const catSlug =
        nextCategoryId !== 'all'
          ? db.categories.find((c) => c.id === nextCategoryId)?.slug
          : undefined;
      setActiveView('businesses');
      syncBrowserUrl({ view: 'businesses', categorySlug: catSlug });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [db.categories, syncBrowserUrl],
  );

  const handleViewBusinesses = useCallback(() => {
    setUnknownDirectoryCategorySlug(undefined);
    setDirectoryCategoryId('all');
    setDirectoryQuery('');
    setDirectoryOffersOnly(false);
    setDirectorySortMode(undefined);
    setActiveView('businesses');
    syncBrowserUrl({ view: 'businesses' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [syncBrowserUrl]);

  const handleApplyLocationFilter = useCallback(
    (filter: LocationFilter) => {
      setLocationFilter(filter);
      if (activeView === 'home') {
        window.setTimeout(() => {
          document.getElementById('kk-nearby-map')?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
        return;
      }
      setActiveView('businesses');
      syncBrowserUrl({ view: 'businesses' });
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
    },
    [activeView, syncBrowserUrl],
  );

  const handleExecuteNavAction = useCallback(
    (actionType: NavActionType, target: string) => {
      if (actionType === 'custom_page') {
        openCustomPage(target);
        return;
      }
      if (actionType === 'view') {
        const validViews: AppView[] = [
          'home',
          'businesses',
          'articles',
          'article',
          'register-business',
          'plans',
          'about',
          'contact',
          'custom-page',
          'customer',
          'manager',
          'admin',
          'tenant',
        ];
        if (target === 'articles') {
          openArticles(undefined);
          return;
        }
        navigate(validViews.includes(target as AppView) ? (target as AppView) : 'home');
        return;
      }
      if (actionType === 'tenant') {
        openTenant(target);
        return;
      }
      if (actionType === 'category') {
        handleOpenBusinesses({ categoryId: target, query: '' });
        return;
      }
      if (actionType === 'scroll_how') {
        if (activeView !== 'home') {
          setActiveView('home');
          syncBrowserUrl({ view: 'home' });
          window.setTimeout(() => {
            document.getElementById('kk-how-it-works')?.scrollIntoView({ behavior: 'smooth' });
          }, 90);
        } else {
          document.getElementById('kk-how-it-works')?.scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }
      handleViewBusinesses();
    },
    [activeView, handleOpenBusinesses, handleViewBusinesses, navigate, openArticles, openCustomPage, openTenant, syncBrowserUrl],
  );

  const openAuth = useCallback((mode: 'login' | 'register' = 'login', message?: string) => {
    playUiSound('open');
    setAuthModal({ isOpen: true, mode, message });
  }, []);

  const handleJumpToSection = useCallback(
    (sectionId: string) => {
      if (activeView !== 'home') {
        setActiveView('home');
        syncBrowserUrl({ view: 'home' });
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 90);
        return;
      }
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    },
    [activeView, syncBrowserUrl],
  );

  const handleOpenManagerTickets = useCallback(() => {
    if (currentUser && (currentUser.role === 'manager' || currentUser.role === 'admin')) {
      setManagerTabRequest({ tab: 'tickets', nonce: Date.now() });
      navigate('manager');
      return;
    }
    openAuth(
      'login',
      'برای ارسال تیکت مستقیم به پشتیبانی کی خالیه، با حساب «مدیر کسب‌وکار» وارد شوید یا کسب‌وکار جدید ثبت کنید.',
    );
  }, [currentUser, navigate, openAuth]);

  const handleToggleTheme = useCallback(
    (event?: ReactMouseEvent<HTMLElement>) => {
      playUiSound('switch');
      const nextTheme: ColorMode = theme === 'dark' ? 'light' : 'dark';
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!docWithVt.startViewTransition || prefersReduced) {
        setTheme(nextTheme);
        return;
      }

      const targetRect = event?.currentTarget?.getBoundingClientRect();
      const x = targetRect
        ? targetRect.left + targetRect.width / 2
        : (event?.clientX ?? window.innerWidth / 2);
      const y = targetRect
        ? targetRect.top + targetRect.height / 2
        : (event?.clientY ?? 36);
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = docWithVt.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
          applyTheme(nextTheme, db.siteConfig?.themePalette);
          applySitePalette(db.siteConfig?.themePalette, nextTheme);
        });
      });

      void transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 460,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => undefined);
    },
    [db.siteConfig?.themePalette, theme],
  );

  const handleLogin = (user: User) => {
    playUiSound('success');
    setCurrentUserId(user.id);
    setManagerTabRequest(null);
    pushToast(`خوش آمدید، ${user.name}`);
  };

  const handleLogout = useCallback(() => {
    setCurrentUserId(null);
    setManagerTabRequest(null);
    clearCachedCustomerAppointments();
    if (isWordPressApiEnabled()) {
      void apiClient.logout();
    }
    pushToast('از حساب کاربری خارج شدید.', 'info');
    if (activeView === 'customer' || activeView === 'manager' || activeView === 'admin') {
      navigate('home');
    }
  }, [activeView, navigate, pushToast]);

  const handleClaimAdmin = (payload: {
    name: string;
    phone: string;
    email?: string;
    passwordHash: string;
  }): { error?: string } => {
    if (!isSandboxRuntime) {
      return { error: 'این قابلیت در محیط سرور زنده غیرفعال است.' };
    }
    const alreadyClaimed = db.users.some(
      (u) => u.role === 'admin' && !u.id.startsWith('u-admin'),
    );
    if (alreadyClaimed) {
      return { error: 'حساب مدیر اصلی قبلاً فعال شده است.' };
    }
    if (db.users.some((u) => u.phone === payload.phone)) {
      return { error: 'این شماره موبایل قبلاً ثبت شده است.' };
    }
    const adminId = generateSecureId('adm');
    const newAdmin: User = {
      id: adminId,
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: payload.email?.trim() || undefined,
      passwordHash: payload.passwordHash,
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      users: [...prev.users, newAdmin],
    }));
    setCurrentUserId(adminId);
    setActiveView('admin');
    syncBrowserUrl({ view: 'admin' });
    pushToast(`حساب مدیر اصلی (${newAdmin.name}) فعال شد.`);
    return {};
  };

  const handleRegister = (payload: {
    name: string;
    phone: string;
    passwordHash: string;
    role: Exclude<UserRole, 'admin'>;
    businessName?: string;
    businessSlug?: string;
    categoryId?: string;
    province?: string;
    city?: string;
    neighborhood?: string;
    address?: string;
    tagline?: string;
    branchInviteCode?: string;
    branchLabel?: string;
    skipRedirect?: boolean;
  }): { error?: string } => {
    // Strictly enforce least-privilege allowlist; self-registration can never grant admin role
    const safeRole: 'customer' | 'manager' =
      payload.role === 'manager' ? 'manager' : 'customer';
    if (db.users.some((u) => u.phone === payload.phone)) {
      return { error: 'این شماره موبایل قبلاً ثبت شده است.' };
    }

    const userId = `u-${Date.now()}`;
    const nowIso = new Date().toISOString();

    if (safeRole === 'manager') {
      const slug = (payload.businessSlug ?? '').toLowerCase();
      if (db.tenants.some((t) => t.slug === slug)) {
        return { error: 'این آدرس ساب‌دامین قبلاً انتخاب شده است.' };
      }
      const inviteLink = resolveInviteLinkForRegistration(db, payload.branchInviteCode, payload.branchLabel);
      if (inviteLink.error) return { error: inviteLink.error };
      const tenantId = `t-${Date.now()}`;
      const chosenCity = payload.city ?? 'تهران';
      const cityPreset = IRAN_CITY_PRESETS.find((c) => c.name === chosenCity);
      const chosenCat = db.categories.find((c) => c.id === payload.categoryId) ?? db.categories[0];
      const newTenant: Tenant = {
        id: tenantId,
        slug,
        name: payload.businessName ?? 'کسب‌وکار جدید',
        tagline: payload.tagline ?? 'رزرو آنلاین سریع و بدون معطلی',
        categoryId: chosenCat?.id ?? 'cat-barber',
        planId: 'free',
        ownerUserId: userId,
        province: payload.province ?? cityPreset?.province ?? 'تهران',
        city: chosenCity,
        neighborhood: payload.neighborhood ?? 'مرکز شهر',
        address: payload.address ?? 'آدرس خود را از پنل مدیر تکمیل کنید',
        lat: cityPreset?.lat ?? 35.7219,
        lng: cityPreset?.lng ?? 51.3347,
        phone: payload.phone,
        description: 'صفحه اختصاصی کسب‌وکار در پلتفرم کی خالیه.',
        coverImage: chosenCat?.coverImage ?? GENERATED_IMAGES.heroStudio,
        logoText: (payload.businessName ?? 'ک').trim().charAt(0) || 'ک',
        slotIntervalMinutes: 30,
        bufferMinutes: 0,
        holidayDates: [],
        workingDays: DEFAULT_WORKING_DAYS.map((d) => ({ ...d })),
        visibleSections: { showDescription: true, showGallery: true, showHours: true, showContact: true },
        ...(inviteLink.fields ?? {}),
        isActive: true,
        createdAt: nowIso,
      };
      const newUser: User = {
        id: userId,
        name: payload.name,
        phone: payload.phone,
        passwordHash: payload.passwordHash,
        role: 'manager',
        tenantId,
        tenantIds: [tenantId],
        createdAt: nowIso,
      };
      const defaultResource: BookingResource = {
        id: `res-${Date.now()}`,
        tenantId,
        name: `${payload.name.trim()} (ظرفیت اصلی)`,
        kind: inferResourceKindForPreset(chosenCat?.themePreset),
        capacity: 1,
        isActive: true,
      };
      updateDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        tenants: [...prev.tenants, newTenant],
        memberships: [
          ...(prev.memberships ?? []),
          {
            id: `mem-${Date.now()}`,
            userId,
            tenantId,
            role: 'owner',
            permissions: ['*'],
            createdAt: nowIso,
          },
        ],
        resources: [...(prev.resources ?? []), defaultResource],
      }));
      setCurrentUserId(userId);
      if (!payload.skipRedirect) {
        setActiveView('manager');
        syncBrowserUrl({ view: 'manager' });
      }
      playUiSound('success');
      pushToast(`کسب‌وکار «${newTenant.name}» روی ${slug}.keykhalie.ir ساخته شد.`);
      return {};
    }

    const newCustomer: User = {
      id: userId,
      name: payload.name,
      phone: payload.phone,
      passwordHash: payload.passwordHash,
      role: 'customer',
      createdAt: nowIso,
    };
    updateDb((prev) => ({
      ...prev,
      users: [...prev.users, newCustomer],
    }));
    setCurrentUserId(userId);
    playUiSound('success');
    pushToast(`حساب کاربری ${newCustomer.name} ایجاد شد.`);
    return {};
  };

  const handleCreateAppointment = (payload: {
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
    manualCustomer?: {
      customerId?: string;
      customerName: string;
      customerPhone: string;
      isManualByManager?: boolean;
    };
  }): Appointment | null => {
    if (!currentUser) {
      openAuth('login', 'برای ثبت نهایی نوبت باید وارد حساب کاربری خود شوید.');
      return null;
    }
    const tenant = db.tenants.find((t) => t.id === payload.tenantId);
    if (!tenant) return null;

    const usage = getPlanUsage(db, tenant);
    if (!usage.canAcceptBooking) {
      pushToast('ظرفیت نوبت ماهانه این کسب‌وکار تکمیل شده است.', 'error');
      return null;
    }

    const effectiveDuration = Math.max(
      15,
      payload.durationMinutes ?? payload.service.durationMinutes,
    );

    const resolution = resolveResourceForBooking({
      tenant,
      date: payload.date,
      startTime: payload.startTime,
      durationMinutes: effectiveDuration,
      appointments: db.appointments,
      resources: db.resources,
      preferredResourceId: payload.resourceId,
      serviceId: payload.service.id,
    });
    if (!resolution.ok) {
      pushToast(resolution.error || 'این ساعت در حال حاضر قابل رزرو نیست.', 'error');
      return null;
    }

    const isAuthorizedManual =
      Boolean(payload.manualCustomer) &&
      canUserManageTenant(db, currentUser, payload.tenantId, 'action:manage_appointments');

    const targetCustomerId = isAuthorizedManual
      ? payload.manualCustomer?.customerId?.trim() || `manual-${Date.now()}`
      : currentUser.id;
    const targetCustomerName = isAuthorizedManual
      ? payload.manualCustomer!.customerName.trim()
      : currentUser.name;
    const targetCustomerPhone = isAuthorizedManual
      ? payload.manualCustomer!.customerPhone.trim()
      : currentUser.phone;

    const nowIso = new Date().toISOString();
    const resolvedName = payload.resourceName || resolution.resource?.name || payload.staffName;
    const effectivePrice =
      typeof payload.overridePrice === 'number' && payload.overridePrice >= 0
        ? payload.overridePrice
        : payload.service.price;
    const appointment: Appointment = {
      id: `a-${Date.now()}`,
      trackingCode: generateTrackingCode(),
      tenantId: payload.tenantId,
      serviceId: payload.service.id,
      serviceName: payload.service.name,
      customerId: targetCustomerId,
      customerName: targetCustomerName,
      customerPhone: targetCustomerPhone,
      isManualByManager: isAuthorizedManual || undefined,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationMinutes: effectiveDuration,
      price: effectivePrice,
      partySize: payload.partySize,
      pricingBasis: payload.pricingBasis,
      depositPercent: payload.depositPercent,
      depositAmount: payload.depositAmount,
      remainingAmount: payload.remainingAmount,
      freeCancelHours: payload.freeCancelHours,
      noShowPenaltyPercent: payload.noShowPenaltyPercent,
      discountCode: payload.discountCode,
      discountAmount: payload.discountAmount,
      giftCardCode: payload.giftCardCode,
      giftCardAmount: payload.giftCardAmount,
      resourceId: resolution.resource?.id ?? payload.resourceId,
      resourceName: resolvedName,
      staffName: resolvedName,
      note: payload.note,
      status: 'confirmed',
      paymentStatus: payload.paidOnline ? 'paid' : 'not_required',
      createdAt: nowIso,
    };

    const smsEnabled = hasFeature(db, tenant, 'sms_reminder');
    const smsLogs: NotificationLog[] = smsEnabled
      ? [
          {
            id: `n-${Date.now()}-1`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'sms',
            type: 'booking_confirmed',
            message: `نوبت شما در ${tenant.name} برای خدمت ${payload.service.name} با کد ${appointment.trackingCode} تایید شد.`,
            status: 'sent',
            isRead: true,
            createdAt: nowIso,
          },
          {
            id: `n-${Date.now()}-2`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'sms',
            type: 'reminder_24h',
            message: `یادآور نوبت ${payload.service.name} در ${tenant.name} (کد ${appointment.trackingCode}).`,
            status: 'scheduled',
            isRead: true,
            createdAt: nowIso,
          },
        ]
      : [];

    const systemAlerts: NotificationLog[] = !isAuthorizedManual
      ? [
          {
            id: `n-mgr-${Date.now()}-3`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: tenant.phone,
            recipientName: tenant.name,
            recipientRole: 'manager',
            channel: 'system',
            type: 'new_booking',
            message: `رزرو جدید از ${targetCustomerName} برای «${payload.service.name}» (${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} · کد ${appointment.trackingCode}).`,
            status: 'sent',
            isRead: false,
            createdAt: nowIso,
          },
        ]
      : [
          {
            id: `n-cust-${Date.now()}-3`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'system',
            type: 'booking_confirmed',
            message: `رزرو شما توسط ${tenant.name} برای «${payload.service.name}» (${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} · کد ${appointment.trackingCode}) ثبت شد.`,
            status: 'sent',
            isRead: false,
            createdAt: nowIso,
          },
        ];

    const newLogs: NotificationLog[] = [...systemAlerts, ...smsLogs];

    updateDb((prev) => ({
      ...prev,
      appointments: [appointment, ...prev.appointments],
      notifications: [...newLogs, ...prev.notifications],
      ...(payload.discountCode
        ? {
            discountCodes: (prev.discountCodes ?? []).map((dc) =>
              dc.tenantId === payload.tenantId && dc.code === payload.discountCode
                ? { ...dc, usedCount: dc.usedCount + 1 }
                : dc,
            ),
          }
        : {}),
      ...(payload.giftCardCode && (payload.giftCardAmount ?? 0) > 0
        ? {
            giftCards: (prev.giftCards ?? []).map((gf) => {
              if (gf.tenantId !== payload.tenantId || gf.code !== payload.giftCardCode) {
                return gf;
              }
              const nextBal = Math.max(0, gf.remainingBalance - (payload.giftCardAmount ?? 0));
              return {
                ...gf,
                remainingBalance: nextBal,
                status: nextBal <= 0 ? 'used' : 'active',
              };
            }),
          }
        : {}),
    }));

    if (isWordPressApiEnabled()) {
      void apiClient
        .createAppointment({
          tenantId: payload.tenantId,
          serviceId: payload.service.id,
          resourceId: appointment.resourceId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          staffName: appointment.staffName,
          note: payload.note,
          paidOnline: payload.paidOnline,
          partySize: payload.partySize,
          ...(isAuthorizedManual
            ? {
                customerName: targetCustomerName,
                customerPhone: targetCustomerPhone,
                isManualByManager: true,
              }
            : {}),
        })
        .catch(() => undefined);
    }

    playUiSound('success');
    pushToast(`نوبت با کد پیگیری ${appointment.trackingCode} ثبت شد.`);
    return appointment;
  };

  const handleUpdateAppointmentStatus = (id: string, status: AppointmentStatus) => {
    if (!currentUser) return;
    const appt = db.appointments.find((a) => a.id === id);
    if (!appt) return;
    const isAdmin = currentUser.role === 'admin';
    const isOwnerManager = canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments');
    const isOwnerCustomer = appt.customerId === currentUser.id && status === 'cancelled';
    if (!isAdmin && !isOwnerManager && !isOwnerCustomer) {
      pushToast('شما مجاز به تغییر وضعیت این نوبت نیستید.', 'error');
      return;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    const statusLabel = getAppointmentStatusMeta(status).label;
    const nowIso = new Date().toISOString();
    const isByCustomer = currentUser.role === 'customer';
    const alertLog: NotificationLog = {
      id: `n-st-${Date.now()}`,
      tenantId: appt.tenantId,
      appointmentId: appt.id,
      recipientPhone: isByCustomer ? tenant?.phone ?? '' : appt.customerPhone,
      recipientName: isByCustomer ? tenant?.name ?? 'مدیر مجموعه' : appt.customerName,
      recipientRole: isByCustomer ? 'manager' : 'customer',
      recipientUserId: isByCustomer ? undefined : appt.customerId,
      channel: 'system',
      type: 'status_changed',
      message: isByCustomer
        ? `مشتری ${appt.customerName} وضعیت رزرو ${appt.trackingCode} (${appt.serviceName}) را به «${statusLabel}» تغییر داد.`
        : `وضعیت رزرو شما (${appt.trackingCode} · ${appt.serviceName}) توسط ${tenant?.name ?? 'کسب‌وکار'} به «${statusLabel}» تغییر کرد.`,
      status: 'sent',
      isRead: false,
      createdAt: nowIso,
    };
    updateDb((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
      notifications: [alertLog, ...prev.notifications],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateAppointmentStatus(id, status).catch(() => undefined);
    }
    pushToast('وضعیت نوبت به‌روزرسانی شد.');
  };

  const handleRescheduleAppointment = (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }): boolean => {
    if (!currentUser) return false;
    const appt = db.appointments.find((a) => a.id === payload.appointmentId);
    if (!appt) return false;
    const isAuthorized =
      canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments') ||
      appt.customerId === currentUser.id;
    if (!isAuthorized) {
      pushToast('شما مجاز به تغییر زمان این نوبت نیستید.', 'error');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    if (!tenant) return false;

    const resolution = resolveResourceForBooking({
      tenant,
      date: payload.date,
      startTime: payload.startTime,
      durationMinutes: appt.durationMinutes,
      appointments: db.appointments,
      resources: db.resources,
      preferredResourceId: payload.resourceId ?? appt.resourceId,
      serviceId: appt.serviceId,
      excludeAppointmentId: appt.id,
    });
    if (!resolution.ok) {
      pushToast(resolution.error || 'این بازه زمانی برای جابجایی آزاد نیست.', 'error');
      return false;
    }

    const resolvedName = payload.resourceName || resolution.resource?.name || appt.resourceName;
    const isByCustomer = currentUser.role === 'customer';
    const rescheduleLog: NotificationLog = {
      id: `n-rs-${Date.now()}`,
      tenantId: appt.tenantId,
      appointmentId: appt.id,
      recipientPhone: isByCustomer ? tenant.phone : appt.customerPhone,
      recipientName: isByCustomer ? tenant.name : appt.customerName,
      recipientRole: isByCustomer ? 'manager' : 'customer',
      recipientUserId: isByCustomer ? undefined : appt.customerId,
      channel: 'system',
      type: 'status_changed',
      message: isByCustomer
        ? `مشتری ${appt.customerName} زمان رزرو ${appt.trackingCode} را به ${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} منتقل کرد.`
        : `زمان رزرو شما (${appt.trackingCode}) توسط ${tenant.name} به ${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} منتقل شد.`,
      status: 'sent',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appt.id
          ? {
              ...a,
              date: payload.date,
              startTime: payload.startTime,
              endTime: payload.endTime,
              resourceId: resolution.resource?.id ?? a.resourceId,
              resourceName: resolvedName,
              staffName: resolvedName ?? a.staffName,
            }
          : a,
      ),
      notifications: [rescheduleLog, ...prev.notifications],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .rescheduleAppointment({
          appointmentId: payload.appointmentId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          resourceId: resolution.resource?.id ?? appt.resourceId,
          resourceName: resolvedName,
        })
        .catch(() => undefined);
    }
    pushToast('زمان جدید نوبت با موفقیت ثبت شد.');
    return true;
  };

  const handleSendAppointmentMessage = (appointmentId: string, rawMessage: string): boolean => {
    if (!currentUser) return false;
    const message = rawMessage.trim();
    if (!message) {
      pushToast('متن پیام را وارد کنید.', 'error');
      return false;
    }
    const appt = db.appointments.find((a) => a.id === appointmentId);
    if (!appt) return false;
    const isAdmin = currentUser.role === 'admin';
    const isOwnerManager = canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments');
    const isOwnerCustomer =
      currentUser.role === 'customer' &&
      (appt.customerId === currentUser.id ||
        (Boolean(currentUser.phone) && appt.customerPhone === currentUser.phone));
    if (!isAdmin && !isOwnerManager && !isOwnerCustomer) {
      pushToast('شما مجاز به ارسال پیام برای این رزرو نیستید.', 'error');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    const isFromCustomer = isOwnerCustomer && !isAdmin && !isOwnerManager;
    const log: NotificationLog = isFromCustomer
      ? {
          id: `n-cmsg-${Date.now()}`,
          tenantId: appt.tenantId,
          appointmentId: appt.id,
          recipientPhone: tenant?.phone ?? '',
          recipientName: tenant?.name ?? 'مدیر کسب‌وکار',
          recipientRole: 'manager',
          channel: 'system',
          type: 'customer_message',
          message: `${currentUser.name || appt.customerName}: ${message}`,
          status: 'sent',
          isRead: false,
          createdAt: new Date().toISOString(),
        }
      : {
          id: `n-msg-${Date.now()}`,
          tenantId: appt.tenantId,
          appointmentId: appt.id,
          recipientPhone: appt.customerPhone,
          recipientName: appt.customerName,
          recipientRole: 'customer',
          recipientUserId: appt.customerId,
          channel: 'system',
          type: 'manager_message',
          message: `${tenant?.name ? `${tenant.name}: ` : ''}${message}`,
          status: 'sent',
          isRead: false,
          createdAt: new Date().toISOString(),
        };
    updateDb((prev) => ({
      ...prev,
      notifications: [log, ...prev.notifications],
    }));
    pushToast(
      isFromCustomer
        ? 'پیام شما برای مدیر کسب‌وکار ارسال شد.'
        : `پیام برای ${appt.customerName} ارسال شد.`,
    );
    return true;
  };

  const handleMarkNotificationsRead = (filter: {
    role: 'manager' | 'customer';
    tenantId?: string;
    tenantIds?: string[];
    userId?: string;
    phone?: string;
    appointmentId?: string;
  }) => {
    updateDb((prev) => {
      let changed = false;
      const next = prev.notifications.map((n) => {
        if (n.isRead !== false) return n;
        if (n.recipientRole !== filter.role) return n;
        if (filter.appointmentId && n.appointmentId !== filter.appointmentId) return n;
        if (filter.role === 'manager') {
          if (filter.tenantIds?.length && !filter.tenantIds.includes(n.tenantId)) return n;
          if (filter.tenantId && n.tenantId !== filter.tenantId) return n;
        }
        if (filter.role === 'customer') {
          const matchesUser =
            (filter.userId && n.recipientUserId === filter.userId) ||
            (filter.phone && n.recipientPhone === filter.phone);
          if (!matchesUser) return n;
        }
        changed = true;
        return { ...n, isRead: true };
      });
      return changed ? { ...prev, notifications: next } : prev;
    });
  };

  const handleJoinWaitlist = (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    desiredTime: string;
  }): boolean => {
    if (!currentUser) {
      openAuth('login', 'برای ثبت در لیست انتظار وارد حساب کاربری شوید.');
      return false;
    }
    const existing = (db.waitlist ?? []).some(
      (w) =>
        w.customerId === currentUser.id &&
        w.tenantId === payload.tenantId &&
        w.date === payload.date &&
        w.desiredTime === payload.desiredTime,
    );
    if (existing) {
      pushToast('شما قبلاً برای این ساعت در لیست انتظار ثبت شده‌اید.', 'info');
      return false;
    }
    updateDb((prev) => ({
      ...prev,
      waitlist: [
        {
          id: `wl-${Date.now()}`,
          tenantId: payload.tenantId,
          serviceId: payload.service.id,
          serviceName: payload.service.name,
          date: payload.date,
          desiredTime: payload.desiredTime,
          customerId: currentUser.id,
          customerName: currentUser.name,
          customerPhone: currentUser.phone,
          status: 'waiting',
          createdAt: new Date().toISOString(),
        },
        ...(prev.waitlist ?? []),
      ],
    }));
    pushToast(`ساعت ${payload.desiredTime} در لیست انتظار شما ثبت شد.`);
    return true;
  };

  const handleSubmitReview = (payload: {
    appointmentId: string;
    tenantId: string;
    rating: number;
    comment: string;
  }): boolean => {
    if (!currentUser) return false;
    const appt = db.appointments.find(
      (a) =>
        a.id === payload.appointmentId &&
        a.customerId === currentUser.id &&
        a.status === 'completed',
    );
    if (!appt) {
      pushToast('ثبت امتیاز فقط برای نوبت‌های تکمیل‌شده خودتان مجاز است.', 'error');
      return false;
    }
    const validationErr = validateReviewInput(payload.rating, payload.comment);
    if (validationErr) {
      pushToast(validationErr, 'error');
      return false;
    }
    if ((db.reviews ?? []).some((r) => r.appointmentId === payload.appointmentId)) {
      pushToast('برای این نوبت قبلاً امتیاز ثبت شده است.', 'info');
      return false;
    }
    updateDb((prev) => ({
      ...prev,
      reviews: [
        {
          id: `rev-${Date.now()}`,
          tenantId: payload.tenantId,
          appointmentId: payload.appointmentId,
          customerId: currentUser.id,
          customerName: currentUser.name,
          rating: Math.round(payload.rating),
          comment: payload.comment.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(prev.reviews ?? []),
      ],
    }));
    pushToast('ممنون! امتیاز و نظر شما با موفقیت ثبت شد.');
    return true;
  };

  /** Direct review submission from TenantProfileView: allows customers with >= 1 non-cancelled booking */
  const handleSubmitTenantReview = (payload: {
    tenantId: string;
    appointmentId?: string;
    rating: number;
    comment: string;
  }): boolean => {
    if (!currentUser) return false;
    const eligible = db.appointments.filter(
      (a) =>
        a.tenantId === payload.tenantId &&
        a.customerId === currentUser.id &&
        a.status !== 'cancelled',
    );
    if (eligible.length === 0) {
      pushToast('ثبت نظر فقط برای مشتریانی فعال است که حداقل یک بار از این مجموعه رزرو یا نوبت گرفته‌اند.', 'error');
      return false;
    }
    const validationErr = validateReviewInput(payload.rating, payload.comment);
    if (validationErr) {
      pushToast(validationErr, 'error');
      return false;
    }
    const chosenAppt =
      eligible.find((a) => a.id === payload.appointmentId) ?? eligible[0];
    updateDb((prev) => ({
      ...prev,
      reviews: [
        {
          id: `rev-${Date.now()}`,
          tenantId: payload.tenantId,
          appointmentId: chosenAppt.id,
          customerId: currentUser.id,
          customerName: currentUser.name,
          rating: Math.round(payload.rating),
          comment: payload.comment.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(prev.reviews ?? []),
      ],
    }));
    pushToast('ممنون! نظر و امتیاز شما ثبت شد و در پروفایل نمایش داده می‌شود.');
    return true;
  };

  const handleDeleteReview = (reviewId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      reviews: (prev.reviews ?? []).filter((r) => r.id !== reviewId),
    }));
    pushToast('نظر مشتری حذف شد.', 'info');
  };

  const handleAddArticleComment = (payload: {
    articleId: string;
    authorName: string;
    content: string;
  }): boolean => {
    const cleanName = payload.authorName.trim();
    const cleanContent = payload.content.trim();
    if (cleanName.length < 2) {
      pushToast('لطفاً نام خود را وارد کنید.', 'error');
      return false;
    }
    if (cleanContent.length < 4 || cleanContent.length > 800) {
      pushToast('متن دیدگاه باید بین ۴ تا ۸۰۰ کاراکتر باشد.', 'error');
      return false;
    }
    const newComment: ArticleComment = {
      id: `ac-${Date.now()}`,
      articleId: payload.articleId,
      authorName: cleanName,
      authorId: currentUser?.id,
      content: cleanContent,
      createdAt: new Date().toISOString(),
      status: 'approved',
    };
    updateDb((prev) => ({
      ...prev,
      articleComments: [newComment, ...(prev.articleComments ?? [])],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .submitArticleComment({
          articleId: payload.articleId,
          authorName: cleanName,
          content: cleanContent,
        })
        .catch(() => undefined);
    }
    pushToast('دیدگاه شما ثبت شد.');
    return true;
  };

  const handleModerateArticleComment = (
    commentId: string,
    action: 'approved' | 'pending' | 'delete',
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      articleComments:
        action === 'delete'
          ? (prev.articleComments ?? []).filter((c) => c.id !== commentId)
          : (prev.articleComments ?? []).map((c) =>
              c.id === commentId ? { ...c, status: action } : c,
            ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.moderateArticleComment(commentId, action).catch(() => undefined);
    }
    pushToast(
      action === 'delete'
        ? 'دیدگاه حذف شد.'
        : action === 'approved'
          ? 'دیدگاه تأیید شد.'
          : 'دیدگاه به صف بررسی منتقل شد.',
      'info',
    );
  };

  const {
    handleAddService,
    handleUpdateService,
    handleDeleteService,
    handleSaveResource,
    handleDeleteResource,
    handleReplaceZoneTables,
    handleAddGalleryItem,
    handleSaveGalleryAlbum,
    handleDeleteGalleryAlbum,
    handleUpdateGalleryItemAlbum,
    handleToggleGalleryVisibility,
    handleDeleteGalleryItem,
    handleUpdateTenantProfile,
    handleSaveCustomerCrm,
    handleHydrateTenantCrm,
    handleHydrateTenantGrowth,
    handleSaveFinanceConfig,
    handleSaveSmsAndLoyalty,
    handleSaveNfcAndBranch,
    handleSaveDiscountCode,
    handleDeleteDiscountCode,
    handleSaveServicePackage,
    handleDeleteServicePackage,
    handleSaveGiftCard,
    handleDeleteGiftCard,
  } = useManagerCatalogActions({
    db,
    setDb,
    updateDb,
    currentUser,
    pushToast,
  });

  const branchActions = useBranchActions({ db, updateDb, currentUser, pushToast });

  const {
    handleUpdateTenantOverrides,
    handleUpdateSiteConfig,
    handleSubmitContactMessage,
    handleMarkContactMessageReviewed,
    handleChangeTenantPlan,
    handleToggleTenantActive,
    handleToggleTenantVerified,
    handleAddCategory,
    handleToggleCategoryActive,
    handleUpdateCategory,
    handleUpdateCategoryImage,
    handleToggleGlobalFeature,
    handleAddFeatureCatalogItem,
    handleUpdatePlan,
    handleCreatePlan,
    handleDeletePlan,
    handleAdminUpdateUser,
    handleAddNavItem,
    handleToggleNavItem,
    handleUpdateNavItem,
    handleDeleteNavItem,
    handleAddSubMenuItem,
    handleDeleteSubMenuItem,
    handleCreateTicket,
    handleReplyTicket,
    handleUpdateTicketStatus,
  } = useAdminActions({
    db,
    updateDb,
    currentUser,
    pushToast,
    openAuth,
  });

  const handleUpdateWorkingDays = (
    tenantId: string,
    days: WorkingDay[],
    interval: number,
    options?: {
      bufferMinutes?: number;
      holidayDates?: string[];
      dateOverrides?: Record<string, DateScheduleOverride>;
      bookingWindowDays?: number;
    },
  ) => {
    if (!canUserManageTenant(db, currentUser, tenantId, 'action:edit_catalog')) {
      pushToast('شما مجاز به تغییر تقویم کاری این کسب‌وکار نیستید.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              workingDays: days,
              slotIntervalMinutes: interval,
              ...(typeof options?.bufferMinutes === 'number'
                ? { bufferMinutes: options.bufferMinutes }
                : {}),
              ...(Array.isArray(options?.holidayDates)
                ? { holidayDates: options.holidayDates }
                : {}),
              ...(options?.dateOverrides !== undefined
                ? { dateOverrides: options.dateOverrides }
                : {}),
              ...(typeof options?.bookingWindowDays === 'number'
                ? { bookingWindowDays: options.bookingWindowDays }
                : {}),
            }
          : t,
      ),
    }));
    pushToast('ساعات کاری و تنظیمات تقویم با موفقیت ذخیره شد.', 'success');
    if (isWordPressApiEnabled()) {
      void apiClient
        .updateWorkingDays(
          tenantId,
          days,
          interval,
          options?.bufferMinutes,
          options?.holidayDates,
          options?.dateOverrides,
          options?.bookingWindowDays,
        )
        .catch(() => undefined);
    }
  };

  const handleUpdateUserProfile = (patch: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
    bio?: string;
    birthDate?: string;
    specialtyTitle?: string;
    avatarImage?: string;
  }) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              name: patch.name !== undefined ? patch.name : u.name,
              phone: patch.phone !== undefined ? patch.phone : u.phone,
              email: patch.email !== undefined ? (patch.email || undefined) : u.email,
              city: patch.city !== undefined ? (patch.city || undefined) : u.city,
              bio: patch.bio !== undefined ? (patch.bio || undefined) : u.bio,
              birthDate: patch.birthDate !== undefined ? (patch.birthDate || undefined) : u.birthDate,
              specialtyTitle:
                patch.specialtyTitle !== undefined
                  ? patch.specialtyTitle || undefined
                  : u.specialtyTitle,
              avatarImage:
                patch.avatarImage !== undefined ? (patch.avatarImage || undefined) : u.avatarImage,
            }
          : u,
      ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateUserProfile(patch).catch(() => undefined);
    }
    pushToast('اطلاعات شخصی حساب با موفقیت ذخیره شد.');
  };

  const handleToggleFavoriteTenant = (tenantId: string) => {
    if (!currentUser) {
      openAuth('login', 'برای ذخیره کسب‌وکارهای محبوب و دسترسی سریع‌تر وارد حساب شوید.');
      return;
    }
    const existingFavs = currentUser.favoriteTenantIds ?? [];
    const exists = existingFavs.includes(tenantId);
    const nextFavs = exists
      ? existingFavs.filter((id) => id !== tenantId)
      : [tenantId, ...existingFavs];
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, favoriteTenantIds: nextFavs } : u,
      ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateUserProfile({ favoriteTenantIds: nextFavs }).catch(() => undefined);
    }
    pushToast(
      exists ? 'کسب‌وکار از فهرست محبوب شما حذف شد.' : 'کسب‌وکار به فهرست دسترسی سریع اضافه شد.',
      exists ? 'info' : 'success',
    );
  };

  const handleResetDemo = useCallback(() => {
    if (!isSandboxRuntime) return;
    void import('@/src/lib/repository').then(({ resetDatabase }) => {
      const fresh = resetDatabase();
      sandboxHydratedRef.current = true;
      setDb(fresh);
      setCurrentUserId(null);
      setManagerTabRequest(null);
      clearCachedCustomerAppointments();
      setActiveView('home');
      syncBrowserUrl({ view: 'home' });
      pushToast('داده‌های نمونه به حالت اولیه بازگردانده شدند.', 'info');
    });
  }, [isSandboxRuntime, pushToast, syncBrowserUrl]);

  const handleOpenAuthDefault = useCallback((mode?: 'login' | 'register') => openAuth(mode), [openAuth]);
  const handleOpenSearchFromNav = useCallback(() => {
    playUiSound('open');
    setSearchModalOpen(true);
  }, []);
  const handleOpenAlertsFromNav = useCallback(() => {
    playUiSound('open');
    setAlertsDrawerOpen(true);
  }, []);
  const handleOpenLocationModal = useCallback(() => setLocationModalOpen(true), []);
  const handleClearLocationFilter = useCallback(() => setLocationFilter(null), []);
  const handleOpenGlobalSearch = useCallback(() => setSearchModalOpen(true), []);
  const handleViewAllArticles = useCallback(() => openArticles(undefined), [openArticles]);
  const handleRetryMap = useCallback(() => setQuotaExceeded(false), []);
  const handleJumpToMap = useCallback(() => handleJumpToSection('kk-nearby-map'), [handleJumpToSection]);
  const handleOpenAlertsDirect = useCallback(() => setAlertsDrawerOpen(true), []);
  const handleOpenCustomerFavoritesFromBar = useCallback(() => {
    setCustomerSectionRequest({ section: 'favorites', nonce: Date.now() });
    navigate('customer');
  }, [navigate]);
  const handleOpenCustomerTabFromBar = useCallback(
    (target: 'appointments' | 'favorites' | 'profile') => {
      setCustomerSectionRequest({ section: target, nonce: Date.now() });
      navigate('customer');
    },
    [navigate],
  );
  const handleOpenManagerTabFromBar = useCallback(
    (target: string) => {
      const validTabs: ManagerTab[] = [
        'overview',
        'appointments',
        'customers',
        'analytics',
        'marketing',
        'offers',
        'spaces',
        'services',
        'hours',
        'gallery',
        'profile',
        'account',
        'contact',
        'qr',
        'branches',
        'tickets',
      ];
      const safeTab: ManagerTab = validTabs.includes(target as ManagerTab)
        ? (target as ManagerTab)
        : 'overview';
      setManagerTabRequest({ tab: safeTab, nonce: Date.now() });
      navigate('manager');
    },
    [navigate],
  );
  const handleOpenAdminTabFromBar = useCallback(
    (target: string) => {
      const validTabs = [
        'overview',
        'tenants',
        'categories',
        'catalog',
        'plans',
        'menus',
        'cms',
        'users',
        'tickets',
      ] as const;
      type ValidAdminTab = (typeof validTabs)[number];
      const safeTab: ValidAdminTab = (validTabs as readonly string[]).includes(target)
        ? (target as ValidAdminTab)
        : 'overview';
      setAdminTabRequest({ tab: safeTab, nonce: Date.now() });
      navigate('admin');
    },
    [navigate],
  );
  const handleOpenManagerQuickTodayFromBar = useCallback(() => {
    setManagerTabRequest({
      tab: 'overview',
      sectionId: 'kk-manager-quick-today',
      nonce: Date.now(),
    });
    navigate('manager');
  }, [navigate]);
  const handleOpenManagerPageFromBar = useCallback(() => {
    const manageable = getManageableTenants(db, currentUser);
    const ownTenant =
      (managerActiveTenantId && manageable.find((t) => t.id === managerActiveTenantId)) ??
      manageable[0] ??
      db.tenants[0];
    if (ownTenant) openTenant(ownTenant.slug);
    else navigate('manager');
  }, [currentUser, db, managerActiveTenantId, navigate, openTenant]);
  const handleOpenPanelOrAuthFromBar = useCallback(() => {
    if (!currentUser) {
      openAuth('login');
      return;
    }
    if (currentUser.role === 'admin') {
      navigate('admin');
    } else if (currentUser.role === 'manager') {
      setManagerTabRequest({
        tab: 'overview',
        sectionId: 'kk-manager-today',
        nonce: Date.now(),
      });
      navigate('manager');
    } else {
      setCustomerSectionRequest({ section: 'appointments', nonce: Date.now() });
      navigate('customer');
    }
  }, [currentUser, navigate, openAuth]);

  const activeCustomPage = useMemo(
    () => (db.siteConfig?.customPages ?? []).find((p) => p.slug === activeCustomPageSlug),
    [db.siteConfig?.customPages, activeCustomPageSlug],
  );
  const activeTenant = useMemo(
    () =>
      activeView === 'tenant'
        ? db.tenants.find((t) => t.slug === activeTenantSlug)
        : undefined,
    [activeView, db.tenants, activeTenantSlug],
  );
  const activeTenantCategory = useMemo(
    () =>
      activeTenant
        ? db.categories.find((c) => c.id === activeTenant.categoryId)
        : undefined,
    [activeTenant, db.categories],
  );
  const activeTenantAccentHex = useMemo(
    () =>
      activeTenant
        ? resolveTenantAccentHex(
            activeTenant.accentOverride,
            activeTenant.themePresetOverride,
            activeTenantCategory?.themePreset,
          )
        : undefined,
    [activeTenant, activeTenantCategory?.themePreset],
  );
  const activeTenantContact: TenantFloatingContactContext | undefined = useMemo(() => {
    if (!activeTenant) return undefined;
    const allowContact =
      Boolean(activeTenant.visibleSections?.showContact) &&
      hasFeature(db, activeTenant, 'direct_contact');
    const list: TenantFloatingChannel[] = [];
    if (allowContact) {
      if (activeTenant.phone) {
        list.push({
          id: 'tenant-phone',
          type: 'phone',
          label: 'تماس مستقیم',
          href: `tel:${activeTenant.phone.replace(/[^\d+]/g, '')}`,
        });
      }
      const igHandle = normalizeInstagramHandle(activeTenant.instagram);
      if (igHandle) {
        list.push({
          id: 'tenant-instagram',
          type: 'instagram',
          label: 'اینستاگرام',
          href: `https://instagram.com/${igHandle}`,
          external: true,
        });
      }
      (activeTenant.customChannels ?? []).forEach((ch) => {
        const safeUrl = typeof ch.url === 'string' ? ch.url.trim() : '';
        if (!safeUrl || !/^https?:\/\/\S+$/i.test(safeUrl)) return;
        const channelType: TenantFloatingChannel['type'] =
          ch.platform === 'instagram'
            ? 'instagram'
            : ch.platform === 'whatsapp'
              ? 'whatsapp'
              : ch.platform === 'telegram'
                ? 'telegram'
                : 'link';
        list.push({
          id: `tenant-ch-${ch.id}`,
          type: channelType,
          label: ch.label || 'ارتباط آنلاین',
          href: ch.url,
          external: true,
        });
      });
      if (typeof activeTenant.lat === 'number' && typeof activeTenant.lng === 'number') {
        list.push({
          id: 'tenant-directions',
          type: 'navigation',
          label: 'مسیریابی روی نقشه',
          href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeTenant.lat},${activeTenant.lng}`)}`,
          external: true,
        });
      }
    }
    return { name: activeTenant.name, channels: list };
  }, [activeTenant, db]);

  const manageableTenantIds = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') return [] as string[];
    return getManageableTenants(db, currentUser).map((t) => t.id);
  }, [currentUser, db]);

  const activeUnreadAlerts = useMemo(() => {
    if (currentUser?.role === 'manager' && manageableTenantIds.length > 0) {
      const idSet = new Set(manageableTenantIds);
      return db.notifications.filter(
        (n) => n.recipientRole === 'manager' && idSet.has(n.tenantId) && n.isRead === false,
      );
    }
    if (currentUser?.role === 'customer') {
      return db.notifications.filter(
        (n) =>
          n.recipientRole === 'customer' &&
          n.isRead === false &&
          (n.recipientUserId === currentUser.id ||
            (Boolean(currentUser.phone) && n.recipientPhone === currentUser.phone)),
      );
    }
    return [];
  }, [currentUser?.id, currentUser?.phone, currentUser?.role, db.notifications, manageableTenantIds]);

  const unreadAlertsSig = useMemo(
    () => activeUnreadAlerts.map((n) => n.id).sort().join('|'),
    [activeUnreadAlerts],
  );
  const openAlertsOnCenterTap = Boolean(
    unreadAlertsSig &&
      snoozedAlertSig !== unreadAlertsSig &&
      activeView !== 'manager' &&
      activeView !== 'customer',
  );

  return (
    <MotionRoot>
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#F4F6F9] text-slate-900 dark:bg-[#080C16] dark:text-slate-100 transition-colors duration-200">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            سهمیه روزانه نقشه گوگل تکمیل شده است. برای بررسی وضعیت سهمیه،{' '}
            <a
              href="https://developers.google.com/maps/documentation/javascript/error-messages#over-quota-map-error"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              مستندات Google Maps Platform
            </a>{' '}
            را بررسی کنید.
          </span>
        </div>
      )}

      <Navbar
        activeView={activeView}
        activeCustomSlug={activeCustomPageSlug}
        currentUser={currentUser}
        navMenu={db.navMenu}
        headerConfig={db.siteConfig?.header}
        customPages={db.siteConfig?.customPages}
        isScrolled={isScrolled}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigate={navigate}
        onExecuteNavAction={handleExecuteNavAction}
        onViewBusinesses={handleViewBusinesses}
        onOpenAuth={handleOpenAuthDefault}
        onLogout={handleLogout}
        onOpenSearch={handleOpenSearchFromNav}
        canGoBack={activeView !== 'home'}
        onGoBack={handleGoBack}
        onJumpToSection={handleJumpToSection}
        onOpenAlertsDrawer={handleOpenAlertsFromNav}
        unreadAlertsCount={activeUnreadAlerts.length}
      />

      <main className="flex-1">
        <div key={activeView} className="kk-page-enter">
        <ErrorBoundary
          key={`view-eb-${activeView}`}
          variant="inline"
          boundaryName={`View:${activeView}`}
          title="نمایش این بخش موقتاً با خطا مواجه شد"
          description="منوی ناوبری و سایر بخش‌های سایت فعال هستند. می‌توانید همین صفحه را دوباره بارگذاری کنید."
        >
        <Suspense
          fallback={
            <PageSkeleton
              variant={((): PageSkeletonVariant => {
                if (activeView === 'businesses') return 'directory';
                if (activeView === 'tenant') return 'tenant';
                if (
                  activeView === 'customer' ||
                  activeView === 'manager' ||
                  activeView === 'admin'
                ) {
                  return 'panel';
                }
                if (activeView === 'plans') return 'plans';
                if (activeView === 'articles' || activeView === 'article') return 'articles';
                return 'default';
              })()}
            />
          }
        >
        {activeView === 'home' && (
          <HomeView
            db={db}
            locationFilter={locationFilter}
            quotaExceeded={quotaExceeded}
            currentUser={currentUser}
            recentTenantSlugs={recentTenantSlugs}
            onOpenCustomerAppointment={openCustomerAppointmentDeepLink}
            onOpenTenant={openTenant}
            onNavigate={navigate}
            onOpenBusinesses={handleOpenBusinesses}
            onOpenLocationModal={handleOpenLocationModal}
            onClearLocationFilter={handleClearLocationFilter}
            onOpenGlobalSearch={handleOpenGlobalSearch}
            onOpenManagerTicket={handleOpenManagerTickets}
            onOpenArticle={openArticle}
            onViewAllArticles={handleViewAllArticles}
            onRetryMap={handleRetryMap}
          />
        )}

        {activeView === 'businesses' && (
          <BusinessesDirectoryView
            db={db}
            initialCategoryId={directoryCategoryId}
            initialQuery={directoryQuery}
            initialOffersOnly={directoryOffersOnly}
            initialSortMode={directorySortMode}
            initialLocationFilter={locationFilter}
            onGoHome={() => navigate('home')}
            onOpenTenant={openTenant}
            onOpenLocationModal={() => setLocationModalOpen(true)}
            onClearLocationFilter={() => setLocationFilter(null)}
            onRegisterBusiness={() => navigate('register-business')}
          />
        )}

        {activeView === 'register-business' && (
          <RegisterBusinessView
            categories={db.categories}
            visualImage={db.siteConfig?.mediaSlots?.registerVisual}
            onBack={() => navigate('home')}
            onGoPlans={() => navigate('plans')}
            onRegisterBusiness={handleRegister}
            onEnterManagerPanel={() => navigate('manager')}
          />
        )}

        {activeView === 'plans' && (
          <PlansView
            db={db}
            currentUser={currentUser}
            bannerImage={db.siteConfig?.mediaSlots?.plansBanner}
            onUpgradeTenantPlan={handleChangeTenantPlan}
            onOpenAuth={(mode) => openAuth(mode)}
            onNavigate={navigate}
            onOpenManagerTicket={handleOpenManagerTickets}
          />
        )}

        {activeView === 'about' && (
          <AboutView
            aboutConfig={db.siteConfig?.aboutPage}
            tenants={db.tenants}
            categories={db.categories}
            reviews={db.reviews ?? []}
            appointmentsCount={db.appointments.length}
            testimonials={db.siteConfig?.testimonials ?? createDefaultSiteConfig().testimonials}
            onOpenTenant={openTenant}
            onGoHome={() => navigate('home')}
            onViewBusinesses={handleViewBusinesses}
            onRegisterBusiness={() => navigate('register-business')}
            onContactUs={() => navigate('contact')}
          />
        )}

        {activeView === 'contact' && (
          <ContactView
            contactConfig={db.siteConfig?.contactPage}
            supportChannels={db.siteConfig?.supportChannels}
            studioImage={db.siteConfig?.mediaSlots?.contactStudio}
            onSubmitMessage={handleSubmitContactMessage}
            onOpenManagerTicket={handleOpenManagerTickets}
            onGoHome={() => navigate('home')}
          />
        )}

        {activeView === 'custom-page' && (
          <CustomPageView
            key={activeCustomPageSlug || 'none'}
            page={activeCustomPage}
            onBackHome={() => navigate('home')}
            onViewBusinesses={handleViewBusinesses}
          />
        )}

        {activeView === 'articles' && (
          <ArticlesView
            articles={db.siteConfig?.articles ?? createDefaultSiteConfig().articles}
            initialCategory={activeArticleCategory}
            onGoHome={() => navigate('home')}
            onOpenArticle={openArticle}
            onSelectCategory={(cat) => {
              setActiveArticleCategory(cat);
              syncBrowserUrl({ view: 'articles', articleCategorySlug: cat });
            }}
          />
        )}

        {activeView === 'article' && (
          <ArticleDetailView
            key={activeArticleSlug || 'none'}
            articles={db.siteConfig?.articles ?? createDefaultSiteConfig().articles}
            articleSlug={activeArticleSlug}
            comments={db.articleComments ?? []}
            currentUser={currentUser}
            onBackToArticles={(cat) => openArticles(cat)}
            onGoHome={() => navigate('home')}
            onOpenArticle={openArticle}
            onAddComment={handleAddArticleComment}
          />
        )}

        {activeView === 'tenant' && (
          <TenantProfileView
            key={activeTenantSlug}
            db={db}
            tenantSlug={activeTenantSlug}
            currentUser={currentUser}
            onBack={() => navigate('businesses')}
            onGoHome={() => navigate('home')}
            onOpenCategory={(categoryId) => handleOpenBusinesses({ categoryId })}
            onRequireAuth={(msg) => openAuth('login', msg)}
            onCreateAppointment={handleCreateAppointment}
            onJoinWaitlist={handleJoinWaitlist}
            onSubmitReview={handleSubmitTenantReview}
            onToggleFavoriteTenant={handleToggleFavoriteTenant}
            onOpenCustomerPanel={openCustomerAppointmentDeepLink}
            onMobileStickyBookingVisibleChange={setTenantStickyQuickBookVisible}
          />
        )}

        {activeView === 'customer' && (
          <CustomerPanelView
            key={currentUser?.id ?? 'guest'}
            db={db}
            currentUser={currentUser}
            requestedSection={customerSectionRequest}
            onClearFocus={() => {
              if (typeof window !== 'undefined' && window.location.search) {
                window.history.replaceState(
                  window.history.state,
                  '',
                  '/panel/customer',
                );
              }
            }}
            onOpenAuth={(mode) => openAuth(mode)}
            onOpenTenant={openTenant}
            onCancelAppointment={(id) => handleUpdateAppointmentStatus(id, 'cancelled')}
            onRescheduleAppointment={handleRescheduleAppointment}
            onUpdateProfile={handleUpdateUserProfile}
            onToggleFavoriteTenant={handleToggleFavoriteTenant}
            onSubmitReview={handleSubmitReview}
            onSendAppointmentMessage={handleSendAppointmentMessage}
            onMarkNotificationsRead={handleMarkNotificationsRead}
          />
        )}

        {activeView === 'manager' && (
          <ManagerPanelView
            key={currentUser?.id ?? 'guest'}
            db={db}
            currentUser={currentUser}
            requestedTab={managerTabRequest}
            onOpenAuth={(mode) => openAuth(mode)}
            onOpenTenant={openTenant}
            onGoToPlans={() => navigate('plans')}
            onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
            onRescheduleAppointment={handleRescheduleAppointment}
            onCreateManualAppointment={handleCreateAppointment}
            onSendAppointmentMessage={handleSendAppointmentMessage}
            onMarkNotificationsRead={handleMarkNotificationsRead}
            onAddService={handleAddService}
            onUpdateService={handleUpdateService}
            onDeleteService={handleDeleteService}
            onUpdateWorkingDays={handleUpdateWorkingDays}
            onSaveResource={handleSaveResource}
            onDeleteResource={handleDeleteResource}
            onReplaceZoneTables={handleReplaceZoneTables}
            onAddGalleryItem={handleAddGalleryItem}
            onSaveGalleryAlbum={handleSaveGalleryAlbum}
            onDeleteGalleryAlbum={handleDeleteGalleryAlbum}
            onUpdateGalleryItemAlbum={handleUpdateGalleryItemAlbum}
            onToggleGalleryVisibility={handleToggleGalleryVisibility}
            onDeleteGalleryItem={handleDeleteGalleryItem}
            onUpdateTenantProfile={handleUpdateTenantProfile}
            onUpdateUserProfile={handleUpdateUserProfile}
            onSaveCustomerCrm={handleSaveCustomerCrm}
            onHydrateTenantCrm={handleHydrateTenantCrm}
            onHydrateTenantGrowth={handleHydrateTenantGrowth}
            onSaveFinanceConfig={handleSaveFinanceConfig}
            onSaveSmsAndLoyalty={handleSaveSmsAndLoyalty}
            onSaveNfcAndBranch={handleSaveNfcAndBranch}
            onSaveDiscountCode={handleSaveDiscountCode}
            onDeleteDiscountCode={handleDeleteDiscountCode}
            onSaveServicePackage={handleSaveServicePackage}
            onDeleteServicePackage={handleDeleteServicePackage}
            onSaveGiftCard={handleSaveGiftCard}
            onDeleteGiftCard={handleDeleteGiftCard}
            onGoToRegisterBranch={() => navigate('register-business')}
            branchActions={branchActions}
            onCreateTicket={handleCreateTicket}
            onReplyTicket={handleReplyTicket}
            onUpdateTicketStatus={handleUpdateTicketStatus}
            onActiveTabChange={setActiveManagerTab}
            onActiveTenantChange={setManagerActiveTenantId}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            key={currentUser?.id ?? 'guest'}
            db={db}
            currentUser={currentUser}
            requestedTab={adminTabRequest}
            onOpenAuth={(mode) => openAuth(mode)}
            onOpenTenant={openTenant}
            onOpenCustomPage={openCustomPage}
            onChangeTenantPlan={handleChangeTenantPlan}
            onToggleTenantActive={handleToggleTenantActive}
            onToggleTenantVerified={handleToggleTenantVerified}
            onReviewBranchLink={branchActions.handleReviewBranchLink} branchActions={branchActions}
            onUpdateTenantOverrides={handleUpdateTenantOverrides}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onToggleCategoryActive={handleToggleCategoryActive}
            onUpdateCategoryImage={handleUpdateCategoryImage}
            onToggleGlobalFeature={handleToggleGlobalFeature}
            onAddFeatureCatalogItem={handleAddFeatureCatalogItem}
            onUpdatePlan={handleUpdatePlan}
            onCreatePlan={handleCreatePlan}
            onDeletePlan={handleDeletePlan}
            onAddNavItem={handleAddNavItem}
            onUpdateNavItem={handleUpdateNavItem}
            onToggleNavItem={handleToggleNavItem}
            onDeleteNavItem={handleDeleteNavItem}
            onAddSubMenuItem={handleAddSubMenuItem}
            onDeleteSubMenuItem={handleDeleteSubMenuItem}
            onUpdateSiteConfig={handleUpdateSiteConfig}
            onModerateArticleComment={handleModerateArticleComment}
            onDeleteReview={handleDeleteReview}
            onMarkContactMessageReviewed={handleMarkContactMessageReviewed}
            onReplyTicket={handleReplyTicket}
            onUpdateTicketStatus={handleUpdateTicketStatus}
            onAdminUpdateUser={handleAdminUpdateUser}
            onActiveTabChange={setActiveAdminTab}
          />
        )}

        {activeView === 'not-found' && (
          <NotFoundView
            requestedPath={requestedNotFoundPath}
            canGoBack={navHistoryDepth > 0}
            onGoHome={() => navigate('home')}
            onGoBack={handleGoBack}
            onOpenBusinesses={handleViewBusinesses}
          />
        )}
        </Suspense>
        </ErrorBoundary>
        </div>
      </main>

      {activeView !== 'tenant' && (
        <Footer
          theme={theme}
          footerConfig={db.siteConfig?.footer}
          canResetDemo={isSandboxRuntime}
          onToggleTheme={handleToggleTheme}
          onNavigate={navigate}
          onJumpToSection={handleJumpToSection}
          onOpenManagerTicket={handleOpenManagerTickets}
          onResetDemo={isSandboxRuntime ? handleResetDemo : undefined}
        />
      )}

      {everAuthOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={authModal.isOpen}
            initialMode={authModal.mode}
            contextMessage={authModal.message}
            allowPreviewSandbox={isSandboxRuntime}
            users={db.users}
            onClose={() => setAuthModal((prev) => ({ ...prev, isOpen: false, message: undefined }))}
            onLogin={handleLogin}
            onClaimAdmin={isSandboxRuntime ? handleClaimAdmin : undefined}
            onRegister={handleRegister}
            onEnterPanel={(nextRole) => navigate(nextRole === 'manager' ? 'manager' : 'customer')}
          />
        </Suspense>
      )}

      {everLocationOpen && (
        <Suspense fallback={null}>
          <LocationSearchModal
            isOpen={locationModalOpen}
            tenants={db.tenants}
            initialFilter={locationFilter}
            quotaExceeded={quotaExceeded}
            onClose={() => setLocationModalOpen(false)}
            onApply={handleApplyLocationFilter}
            onRetryMap={() => setQuotaExceeded(false)}
          />
        </Suspense>
      )}

      {everSearchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            isOpen={searchModalOpen}
            db={db}
            onClose={() => setSearchModalOpen(false)}
            onSelectTenant={openTenant}
            onViewAllResults={(q, catId) =>
              handleOpenBusinesses({ query: q, categoryId: catId ?? 'all' })
            }
          />
        </Suspense>
      )}

      <FloatingQuickAction
        supportChannels={db.siteConfig?.supportChannels}
        hasStickyBookingBar={activeView === 'tenant' && tenantStickyQuickBookVisible}
        accentHex={activeTenantAccentHex}
        tenantContact={activeTenantContact}
        onJumpToMap={() => handleJumpToSection('kk-nearby-map')}
        onOpenManagerTicket={handleOpenManagerTickets}
      />

      <MobileBottomTabBar
        items={db.siteConfig?.mobileNav}
        mobileNavByRole={db.siteConfig?.mobileNavByRole}
        activeView={activeView}
        activePanelTab={
          activeView === 'manager'
            ? activeManagerTab
            : activeView === 'admin'
              ? activeAdminTab
              : activeView === 'customer'
                ? customerSectionRequest?.section ?? 'appointments'
                : undefined
        }
        currentUser={currentUser}
        accentHex={activeTenantAccentHex}
        badgeCount={activeUnreadAlerts.length}
        isSearchOpen={searchModalOpen}
        isAuthOpen={authModal.isOpen}
        isAlertsOpen={alertsDrawerOpen}
        openAlertsOnCenterTap={openAlertsOnCenterTap}
        onNavigate={navigate}
        onJumpToMap={handleJumpToMap}
        onJumpToSection={handleJumpToSection}
        onOpenCustomPage={openCustomPage}
        onOpenManagerTicket={handleOpenManagerTickets}
        onOpenSearch={handleOpenGlobalSearch}
        onOpenCustomerFavorites={handleOpenCustomerFavoritesFromBar}
        onOpenCustomerTab={handleOpenCustomerTabFromBar}
        onOpenManagerTab={handleOpenManagerTabFromBar}
        onOpenAdminTab={handleOpenAdminTabFromBar}
        onOpenManagerQuickToday={handleOpenManagerQuickTodayFromBar}
        onOpenManagerPage={handleOpenManagerPageFromBar}
        onOpenAlertsDrawer={handleOpenAlertsDirect}
        onOpenPanelOrAuth={handleOpenPanelOrAuthFromBar}
      />

      {everAlertsOpen &&
        currentUser &&
        (currentUser.role === 'manager' || currentUser.role === 'customer') && (
          <Suspense fallback={null}>
            <BookingAlertsDrawer
              isOpen={alertsDrawerOpen}
              role={currentUser.role === 'manager' ? 'manager' : 'customer'}
              alerts={activeUnreadAlerts}
              appointments={db.appointments}
              tenants={db.tenants}
              onClose={() => {
                setAlertsDrawerOpen(false);
                if (unreadAlertsSig) setSnoozedAlertSig(unreadAlertsSig);
              }}
              onSelectAlert={(alert) => {
                setAlertsDrawerOpen(false);
                if (unreadAlertsSig) setSnoozedAlertSig(unreadAlertsSig);
                if (currentUser.role === 'manager') {
                  setManagerTabRequest({
                    tab: 'appointments',
                    appointmentId: alert.appointmentId,
                    tenantId: alert.tenantId,
                    nonce: Date.now(),
                  });
                  navigate('manager');
                } else {
                  setCustomerSectionRequest({
                    section: 'appointments',
                    appointmentId: alert.appointmentId,
                    nonce: Date.now(),
                  });
                  navigate('customer');
                }
              }}
              onMarkAllRead={() => {
                if (currentUser.role === 'manager' && manageableTenantIds.length > 0) {
                  handleMarkNotificationsRead({ role: 'manager', tenantIds: manageableTenantIds });
                } else if (currentUser.role === 'customer') {
                  handleMarkNotificationsRead({
                    role: 'customer',
                    userId: currentUser.id,
                    phone: currentUser.phone,
                  });
                }
              }}
              onViewAll={() => {
                setAlertsDrawerOpen(false);
                if (unreadAlertsSig) setSnoozedAlertSig(unreadAlertsSig);
                if (currentUser.role === 'manager') {
                  setManagerTabRequest({
                    tab: 'appointments',
                    nonce: Date.now(),
                  });
                  navigate('manager');
                } else {
                  setCustomerSectionRequest({ section: 'appointments', nonce: Date.now() });
                  navigate('customer');
                }
              }}
            />
          </Suspense>
        )}

      <OfflineIndicator />

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
    </MotionRoot>
  );
}
