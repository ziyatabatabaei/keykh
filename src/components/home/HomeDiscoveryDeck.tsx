import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowLeft,
  Brush,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Dumbbell,
  Gamepad2,
  LayoutGrid,
  MapPin,
  Percent,
  Scissors,
  Search,
  Star,
  Stethoscope,
  Store,
  Wrench,
} from 'lucide-react';
import { BusinessCategory, KeyKhalieDatabase } from '@/src/types/contracts';
import { resolveCategoryShortName } from '@/src/data/defaults';
import { toPersianDigits } from '@/src/lib/booking';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { playUiSound } from '@/src/lib/soundEffects';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { RollingNumberTicker } from '@/src/components/ui/DataMotionPrimitives';

interface HomeDiscoveryDeckProps {
  db: KeyKhalieDatabase;
  businessCountByCategory: Record<string, number>;
  locationLabel?: string | null;
  floatingUnderHero?: boolean;
  onOpenSearch?: () => void;
  onOpenLocationModal: () => void;
  onOpenBusinesses: (opts?: {
    categoryId?: string;
    query?: string;
    offersOnly?: boolean;
    sortMode?: 'recommended' | 'top_rated' | 'services' | 'nearest';
  }) => void;
  onOpenTenant: (slug: string) => void;
}

function resolveCategoryVisual(category: BusinessCategory) {
  const key = `${category.id} ${category.slug ?? ''} ${category.name}`.toLowerCase();
  if (key.includes('barber') || key.includes('آرایشگاه') || key.includes('مردانه')) {
    return { Icon: Scissors, animClass: 'kk-icon-anim-snip' };
  }
  if (key.includes('beauty') || key.includes('زیبایی') || key.includes('آرایشی')) {
    return { Icon: Brush, animClass: 'kk-icon-anim-sweep' };
  }
  if (key.includes('cafe') || key.includes('کافه') || key.includes('رستوران')) {
    return { Icon: Coffee, animClass: 'kk-icon-anim-steam' };
  }
  if (key.includes('game') || key.includes('گیم')) {
    return { Icon: Gamepad2, animClass: 'kk-icon-anim-tilt' };
  }
  if (key.includes('mechanic') || key.includes('تعمیر') || key.includes('خودرو')) {
    return { Icon: Wrench, animClass: 'kk-icon-anim-turn' };
  }
  if (key.includes('clinic') || key.includes('کلینیک') || key.includes('پزشک') || key.includes('مطب')) {
    return { Icon: Stethoscope, animClass: 'kk-icon-anim-pulse' };
  }
  if (key.includes('sport') || key.includes('ورزش') || key.includes('باشگاه')) {
    return { Icon: Dumbbell, animClass: 'kk-icon-anim-lift' };
  }
  return { Icon: Store, animClass: 'kk-icon-anim-lift' };
}

function handleSpotlightMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--kk-mx', `${Math.round(event.clientX - rect.left)}px`);
  el.style.setProperty('--kk-my', `${Math.round(event.clientY - rect.top)}px`);
}

function scrollToNearbyMap(): boolean {
  if (typeof document === 'undefined') return false;
  const el =
    document.getElementById('kk-nearby-map') ||
    document.querySelector('[data-section="map_directory"]');
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

/**
 * Unified app-first discovery deck for mobile (< lg) and clean balanced discovery strip for desktop (lg+).
 * Zero nested boxes, zero pill metadata clutter, compositor-only press feedback, and 100% live DB metrics.
 */
export function HomeDiscoveryDeck({
  db,
  businessCountByCategory,
  locationLabel,
  floatingUnderHero = false,
  onOpenSearch,
  onOpenLocationModal,
  onOpenBusinesses,
  onOpenTenant,
}: HomeDiscoveryDeckProps) {
  const citiesRailRef = useRef<HTMLDivElement>(null);
  const [citiesScroll, setCitiesScroll] = useState({
    canScrollPrev: false,
    canScrollNext: false,
    isScrollable: false,
  });

  const activeTenants = useMemo(
    () => db.tenants.filter((t) => t.isActive),
    [db.tenants],
  );

  const visibleCategories = useMemo(
    () => db.categories.slice(0, 7),
    [db.categories],
  );

  const featuredStories = useMemo(() => {
    return activeTenants
      .map((tenant, index) => {
        const rating = getTenantRatingSummary(db.reviews, tenant.id);
        const cat = db.categories.find((c) => c.id === tenant.categoryId);
        const parsedTime = Date.parse(tenant.createdAt || '');
        const createdMs = Number.isFinite(parsedTime) ? parsedTime : 0;
        return { tenant, rating, categoryName: cat?.name ?? 'خدمات', createdMs, index };
      })
      .sort((a, b) => {
        if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
        return b.index - a.index;
      })
      .slice(0, 6);
  }, [activeTenants, db.categories, db.reviews]);

  const popularCities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of activeTenants) {
      const city = t.city?.trim();
      if (!city) continue;
      counts.set(city, (counts.get(city) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [activeTenants]);

  const syncCitiesScrollState = useCallback(() => {
    const el = citiesRailRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const absScroll = Math.abs(el.scrollLeft);
    setCitiesScroll({
      isScrollable: maxScroll > 2,
      canScrollPrev: maxScroll > 2 && absScroll > 2,
      canScrollNext: maxScroll > 2 && absScroll < maxScroll - 2,
    });
  }, []);

  useEffect(() => {
    syncCitiesScrollState();
    const el = citiesRailRef.current;
    if (!el) return;
    const onScroll = () => syncCitiesScrollState();
    el.addEventListener('scroll', onScroll, { passive: true });
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncCitiesScrollState);
      resizeObserver.observe(el);
    }
    window.addEventListener('resize', syncCitiesScrollState, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncCitiesScrollState);
    };
  }, [popularCities.length, syncCitiesScrollState]);

  const scrollCitiesRail = useCallback((direction: 'prev' | 'next') => {
    const el = citiesRailRef.current;
    if (!el) return;
    playUiSound('tap');
    const step = Math.max(160, Math.round(el.clientWidth * 0.65));
    const isRtl =
      typeof window !== 'undefined' && getComputedStyle(el).direction === 'rtl';
    const delta =
      direction === 'next' ? (isRtl ? -step : step) : isRtl ? step : -step;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  const activeOfferTenantsCount = useMemo(() => {
    const offerTenantIds = new Set<string>();
    (db.discountCodes ?? []).forEach((d) => {
      if (d.isActive) offerTenantIds.add(d.tenantId);
    });
    (db.servicePackages ?? []).forEach((p) => {
      if (p.isActive) offerTenantIds.add(p.tenantId);
    });
    return activeTenants.filter((t) => offerTenantIds.has(t.id)).length;
  }, [activeTenants, db.discountCodes, db.servicePackages]);

  const ratedTenantsCount = useMemo(
    () =>
      activeTenants.filter((t) => getTenantRatingSummary(db.reviews, t.id).count > 0)
        .length,
    [activeTenants, db.reviews],
  );

  const totalBookingsCount = db.appointments.length;

  const quickActions = [
    {
      id: 'nearby',
      title: 'اطراف من روی نقشه',
      subtitle: 'مشاهده نزدیک‌ترین مراکز',
      icon: MapPin,
      accent: 'text-teal-700 dark:text-blue-400',
      onClick: () => {
        playUiSound('tap');
        if (!scrollToNearbyMap()) {
          onOpenLocationModal();
        }
      },
    },
    {
      id: 'top',
      title: 'پرامتیازترین‌های این هفته',
      subtitle:
        ratedTenantsCount > 0
          ? `${toPersianDigits(ratedTenantsCount)} مجموعه امتیازدار`
          : 'مشاهده برترین مجموعه‌ها',
      icon: Star,
      accent: 'text-amber-600 dark:text-amber-400',
      onClick: () => {
        playUiSound('tap');
        onOpenBusinesses({ sortMode: 'top_rated' });
      },
    },
    {
      id: 'offers',
      title: 'پکیج و تخفیف فعال',
      subtitle:
        activeOfferTenantsCount > 0
          ? `${toPersianDigits(activeOfferTenantsCount)} مجموعه دارای پیشنهاد`
          : 'مشاهده مراکز تخفیف‌دار',
      icon: Percent,
      accent: 'text-emerald-700 dark:text-emerald-400',
      onClick: () => {
        playUiSound('tap');
        onOpenBusinesses({ offersOnly: true });
      },
    },
    {
      id: 'all',
      title: 'همه کسب‌وکارها',
      subtitle: `${toPersianDigits(activeTenants.length)} مجموعه فعال`,
      icon: LayoutGrid,
      accent: 'text-slate-700 dark:text-slate-300',
      onClick: () => {
        playUiSound('tap');
        onOpenBusinesses();
      },
    },
  ];

  return (
    <section
      aria-label="جستجو و کشف سریع کسب‌وکارها"
      className={`max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 ${
        floatingUnderHero ? 'pt-0 lg:pt-6' : 'pt-2 sm:pt-4 lg:pt-6'
      } pb-1 lg:pb-4 space-y-4 sm:space-y-6 lg:space-y-8`}
    >
      {/* 1. App-Style Search Pill Trigger (Jajiga / Jabama ergonomics — floats cleanly on Hero edge on mobile) */}
      <div
        className={`w-full max-w-full min-w-0 flex items-stretch gap-2 sm:gap-2.5 ${
          floatingUnderHero ? 'px-1.5 sm:px-2 lg:px-0' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => {
            playUiSound('open');
            if (onOpenSearch) onOpenSearch();
            else onOpenBusinesses();
          }}
          className={`kk-btn-beam flex-1 min-w-0 overflow-hidden min-h-[56px] sm:min-h-[60px] rounded-2xl border border-slate-300/90 dark:border-slate-700/90 px-3.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-2.5 sm:gap-3 text-right active:scale-[0.99] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400 ${
            floatingUnderHero
              ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_14px_30px_-14px_rgba(15,23,42,0.24)] dark:shadow-[0_16px_34px_-14px_rgba(0,0,0,0.72)] lg:shadow-sm lg:bg-white lg:dark:bg-slate-900'
              : 'bg-white dark:bg-slate-900 shadow-sm'
          }`}
        >
          <span className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <Search className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" strokeWidth={2.2} />
            <span className="min-w-0 flex-1 flex flex-col gap-0.5">
              <span className="text-[13px] sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                کجا و چه خدمتی می‌خوای؟
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                نام کسب‌وکار، صنف، شهر یا محله را جستجو کنید
              </span>
            </span>
          </span>
          <span className="shrink-0 w-9 h-9 rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 inline-flex items-center justify-center">
            <ArrowLeft className="w-4 h-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            onOpenLocationModal();
          }}
          aria-label={locationLabel ? `تغییر محدوده مکانی: ${locationLabel}` : 'انتخاب شهر و محله'}
          className={`min-h-[52px] sm:min-h-[56px] w-[52px] sm:w-auto sm:px-4 rounded-2xl border border-slate-300/90 dark:border-slate-700/90 hover:border-teal-700/60 dark:hover:border-blue-400/60 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400 ${
            floatingUnderHero
              ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_14px_30px_-14px_rgba(15,23,42,0.24)] dark:shadow-[0_16px_34px_-14px_rgba(0,0,0,0.72)] lg:shadow-sm lg:bg-white lg:dark:bg-slate-900'
              : 'bg-white dark:bg-slate-900 shadow-sm'
          }`}
        >
          <MapPin className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span className="hidden sm:inline text-xs font-bold whitespace-nowrap max-w-[110px] truncate">
            {locationLabel || 'شهر و محله'}
          </span>
        </button>
      </div>

      {/* 2. Tactile Squircle Icon Category Grid (1-line shortName + razor-straight baseline) */}
      <div className="grid grid-cols-4 lg:grid-cols-8 items-stretch gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4">
        {visibleCategories.map((cat) => {
          const { Icon, animClass } = resolveCategoryVisual(cat);
          const count = businessCountByCategory[cat.id] ?? 0;
          const shortLabel = resolveCategoryShortName(cat);
          return (
            <button
              key={cat.id}
              type="button"
              aria-label={`${cat.name} — ${toPersianDigits(count)} مرکز`}
              onClick={() => {
                playUiSound('tap');
                onOpenBusinesses({ categoryId: cat.id });
              }}
              className="group min-h-[96px] h-full flex flex-col items-center justify-start gap-1.5 px-1 py-1.5 rounded-xl text-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
            >
              <span className="kk-cat-squircle w-13 h-13 sm:w-14 sm:h-14 rounded-2xl text-teal-700 dark:text-blue-400 inline-flex items-center justify-center shrink-0">
                <Icon className={`w-6 h-6 transition-transform duration-300 ${animClass}`} strokeWidth={1.85} />
              </span>
              <span className="text-[11.5px] sm:text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug text-center break-words">
                {shortLabel}
              </span>
              <span className="mt-auto text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {toPersianDigits(count)} مرکز
              </span>
            </button>
          );
        })}

        <button
          type="button"
          aria-label={`همه اصناف — ${toPersianDigits(activeTenants.length)} مجموعه فعال`}
          onClick={() => {
            playUiSound('tap');
            onOpenBusinesses();
          }}
          className="group min-h-[96px] h-full flex flex-col items-center justify-start gap-1.5 px-1 py-1.5 rounded-xl text-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
        >
          <span className="kk-cat-squircle-primary w-13 h-13 sm:w-14 sm:h-14 rounded-2xl text-white dark:text-slate-950 inline-flex items-center justify-center shrink-0">
            <LayoutGrid className="w-6 h-6 kk-icon-anim-grid" strokeWidth={1.9} />
          </span>
          <span className="text-[11.5px] sm:text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug text-center">
            همه اصناف
          </span>
          <span className="mt-auto text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {toPersianDigits(activeTenants.length)} فعال
          </span>
        </button>
      </div>

      {/* 3. Compact Cohesive Bento Quick Actions (all 4 cards share crisp out-of-flow geometric motifs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {quickActions.map((item) => {
          const Icon = item.icon;
          const isNearbyHero = item.id === 'nearby';
          const isTopTile = item.id === 'top';
          const isOffersTile = item.id === 'offers';
          const isAllTile = item.id === 'all';
          return (
            <button
              key={item.id}
              type="button"
              onPointerMove={handleSpotlightMove}
              onClick={item.onClick}
              className={`kk-spotlight-card group relative overflow-hidden h-full min-h-[94px] sm:min-h-[104px] rounded-2xl p-3 sm:p-4 text-right flex flex-col justify-between gap-3 active:scale-[0.97] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400 ${
                isNearbyHero
                  ? 'border border-teal-700/35 dark:border-blue-400/40 bg-gradient-to-bl from-teal-50/95 via-white to-white dark:from-blue-950/60 dark:via-slate-900 dark:to-slate-900 hover:border-teal-700/65 dark:hover:border-blue-400/65 shadow-xs'
                  : isTopTile
                    ? 'border border-amber-500/30 dark:border-amber-400/30 bg-gradient-to-bl from-amber-50/85 via-white to-white dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900 hover:border-amber-500/55 dark:hover:border-amber-400/55'
                    : isOffersTile
                      ? 'border border-emerald-600/30 dark:border-emerald-400/30 bg-gradient-to-bl from-emerald-50/85 via-white to-white dark:from-emerald-950/35 dark:via-slate-900 dark:to-slate-900 hover:border-emerald-600/55 dark:hover:border-emerald-400/55'
                      : 'border border-slate-300/80 dark:border-slate-700/90 bg-gradient-to-bl from-slate-100/80 via-white to-white dark:from-slate-800/55 dark:via-slate-900 dark:to-slate-900 hover:border-teal-700/45 dark:hover:border-blue-400/45'
              }`}
            >
              {/* Crisp out-of-flow background motifs (excluded from flex layout via data-card-bg) */}
              {isNearbyHero && (
                <svg
                  data-card-bg="true"
                  aria-hidden="true"
                  viewBox="0 0 88 88"
                  className="pointer-events-none absolute left-9 top-1 sm:left-11 sm:top-1.5 w-14 h-14 sm:w-16 sm:h-16 text-teal-700/32 dark:text-blue-400/36 transition-transform duration-500 group-hover:scale-110"
                  fill="none"
                >
                  <circle cx="44" cy="44" r="36" stroke="currentColor" strokeWidth="1.8" strokeDasharray="5 4" />
                  <circle cx="44" cy="44" r="24" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="44" cy="44" r="12" stroke="currentColor" strokeWidth="2" />
                  <path d="M44 6V16M44 72V82M6 44H16M72 44H82" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="44" cy="44" r="4.5" fill="currentColor" />
                </svg>
              )}
              {isTopTile && (
                <svg
                  data-card-bg="true"
                  aria-hidden="true"
                  viewBox="0 0 88 88"
                  className="pointer-events-none absolute left-9 top-1 sm:left-11 sm:top-1.5 w-14 h-14 sm:w-16 sm:h-16 text-amber-500/34 dark:text-amber-400/34 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110"
                  fill="none"
                >
                  <path
                    d="M44 10L53.5 30.2L75.6 33.1L59.4 48.5L63.5 70.5L44 59.8L24.5 70.5L28.6 48.5L12.4 33.1L34.5 30.2L44 10Z"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    fill="currentColor"
                    fillOpacity="0.18"
                  />
                  <circle cx="18" cy="18" r="3" fill="currentColor" />
                  <circle cx="72" cy="16" r="2.2" fill="currentColor" />
                </svg>
              )}
              {isOffersTile && (
                <svg
                  data-card-bg="true"
                  aria-hidden="true"
                  viewBox="0 0 88 88"
                  className="pointer-events-none absolute left-9 top-1 sm:left-11 sm:top-1.5 w-14 h-14 sm:w-16 sm:h-16 text-emerald-700/30 dark:text-emerald-400/34 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
                  fill="none"
                >
                  <rect x="12" y="18" width="64" height="52" rx="12" stroke="currentColor" strokeWidth="2.2" strokeDasharray="6 4" fill="currentColor" fillOpacity="0.12" />
                  <circle cx="34" cy="35" r="5.5" stroke="currentColor" strokeWidth="2.6" />
                  <circle cx="54" cy="53" r="5.5" stroke="currentColor" strokeWidth="2.6" />
                  <path d="M56 32L32 56" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
                </svg>
              )}
              {isAllTile && (
                <svg
                  data-card-bg="true"
                  aria-hidden="true"
                  viewBox="0 0 88 88"
                  className="pointer-events-none absolute left-9 top-1 sm:left-11 sm:top-1.5 w-14 h-14 sm:w-16 sm:h-16 text-slate-600/28 dark:text-slate-400/30 transition-transform duration-500 group-hover:scale-110"
                  fill="none"
                >
                  <rect x="14" y="14" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="2.2" fill="currentColor" fillOpacity="0.16" />
                  <rect x="50" y="14" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="2.2" />
                  <rect x="14" y="50" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="2.2" />
                  <rect x="50" y="50" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="2.2" fill="currentColor" fillOpacity="0.16" />
                </svg>
              )}

              <div className="relative z-10 flex items-center justify-between gap-2 w-full">
                <span
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl inline-flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                    isNearbyHero
                      ? 'bg-teal-700 text-white dark:bg-blue-500 dark:text-slate-950 shadow-xs'
                      : isTopTile
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                        : isOffersTile
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" strokeWidth={2} />
                </span>
                <span className="w-6 h-6 rounded-full bg-white/85 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 group-hover:bg-teal-700 group-hover:border-teal-700 group-hover:text-white dark:group-hover:bg-blue-500 dark:group-hover:border-blue-500 dark:group-hover:text-slate-950 inline-flex items-center justify-center transition-colors shrink-0">
                  <ArrowLeft className="w-3 h-3" />
                </span>
              </div>
              <div className="relative z-10 space-y-0.5 min-w-0">
                <div className="text-[11.5px] sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                  {item.title}
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                  {item.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Cinematic Story Rail (angled scrim, ambient hover elevation, unboxed typographic metadata) */}
      {featuredStories.length > 0 && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-x-3 gap-y-1 pb-2 border-b border-slate-300/65 dark:border-slate-800">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-teal-700 dark:text-blue-400">
                <span className="h-px w-4 bg-teal-700/60 dark:bg-blue-400/60 shrink-0" aria-hidden="true" />
                <span>ویترین تازه</span>
              </div>
              <h2 className="text-[14px] sm:text-base font-black leading-snug text-slate-900 dark:text-slate-50">
                جدیدترین کسب‌وکارهای ثبت‌شده
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                playUiSound('tap');
                onOpenBusinesses();
              }}
              className="shrink-0 mr-auto sm:mr-0 inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap min-h-[34px]"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
            </button>
          </div>

          <div
            data-swipe-ignore="true"
            className="flex gap-3 overflow-x-auto kk-scrollbar-none snap-x snap-mandatory -mx-4 px-4 pb-2 lg:mx-0 lg:px-0 lg:pb-1 lg:grid lg:grid-cols-6"
          >
            {featuredStories.map(({ tenant, rating, categoryName }) => (
              <button
                key={tenant.id}
                type="button"
                onClick={() => {
                  playUiSound('tap');
                  onOpenTenant(tenant.slug);
                }}
                aria-label={`باز کردن صفحه ${tenant.name}`}
                className="kk-story-card group relative shrink-0 snap-start w-[43vw] sm:w-[28vw] lg:w-auto aspect-[3/4] rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-right active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
              >
                <SafeImage
                  src={tenant.coverImage || tenant.logoImage || ''}
                  alt={`${tenant.name} در ${tenant.city}`}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-107"
                  fallbackLabel={tenant.name}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-tr from-slate-950/92 via-slate-950/38 to-teal-950/12"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 ring-1 ring-inset ring-white/15 rounded-2xl pointer-events-none"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 space-y-1 text-white">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium text-white/90 leading-snug">
                    <span>{categoryName}</span>
                    {rating.count > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums font-bold text-amber-300 shrink-0">
                          {toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))} ★
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-xs sm:text-[13px] font-extrabold leading-snug drop-shadow-[0_1px_6px_rgba(2,6,23,0.65)]">
                    {tenant.name}
                  </div>
                  <div className="pt-1 border-t border-white/15 flex items-center justify-between gap-1 text-[10px] text-white/85 leading-snug">
                    <span className="break-words">
                      {tenant.city}
                      {tenant.neighborhood ? ` · ${tenant.neighborhood}` : ''}
                    </span>
                    <ArrowLeft className="w-3 h-3 shrink-0 opacity-75 transition-transform duration-300 group-hover:-translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Refined Active Metrics & Popular Cities Ribbon (editorial hairline dividers, fluid touch chips) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-7">
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/90 dark:divide-slate-800 text-center lg:shrink-0 lg:min-w-[330px]">
          <div className="px-2 sm:px-4">
            <div className="text-xl sm:text-2xl font-black text-teal-700 dark:text-blue-400 font-mono-num tabular-nums leading-tight">
              <RollingNumberTicker value={activeTenants.length} />
            </div>
            <div className="mt-1 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              کسب‌وکار فعال
            </div>
          </div>
          <div className="px-2 sm:px-4">
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono-num tabular-nums leading-tight">
              <RollingNumberTicker value={db.categories.length} />
            </div>
            <div className="mt-1 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              صنف خدماتی
            </div>
          </div>
          <div className="px-2 sm:px-4">
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono-num tabular-nums leading-tight">
              <RollingNumberTicker value={totalBookingsCount} />
            </div>
            <div className="mt-1 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              نوبت ثبت‌شده
            </div>
          </div>
        </div>

        {popularCities.length > 0 && (
          <div className="flex-1 min-w-0 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-r border-slate-200/80 dark:border-slate-800 lg:pr-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                <span>شهرهای فعال</span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  ({toPersianDigits(popularCities.length)})
                </span>
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                {citiesScroll.isScrollable && (
                  <span className="hidden sm:inline text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
                    برای دیدن همه بکشید
                  </span>
                )}
                {citiesScroll.isScrollable && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => scrollCitiesRail('prev')}
                      disabled={!citiesScroll.canScrollPrev}
                      aria-label="اسکرول شهرها به راست"
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-blue-950/60 hover:text-teal-700 dark:hover:text-blue-300 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCitiesRail('next')}
                      disabled={!citiesScroll.canScrollNext}
                      aria-label="اسکرول شهرها به چپ"
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-blue-950/60 hover:text-teal-700 dark:hover:text-blue-300 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="relative">
              {citiesScroll.canScrollPrev && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white via-white/85 dark:from-slate-900 dark:via-slate-900/85 to-transparent z-10"
                />
              )}
              {citiesScroll.canScrollNext && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white via-white/85 dark:from-slate-900 dark:via-slate-900/85 to-transparent z-10"
                />
              )}

              <div
                ref={citiesRailRef}
                data-swipe-ignore="true"
                className="flex items-center gap-2 overflow-x-auto kk-scrollbar-none snap-x snap-mandatory scroll-smooth py-0.5"
              >
                {popularCities.map(({ city, count }) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      playUiSound('tap');
                      onOpenBusinesses({ query: city });
                    }}
                    className="shrink-0 snap-start min-h-[38px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 hover:border-teal-700/60 dark:hover:border-blue-400/60 hover:bg-teal-50/70 dark:hover:bg-blue-950/50 text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-teal-800 dark:hover:text-blue-300 inline-flex items-center gap-2 whitespace-nowrap active:scale-[0.96] transition-all cursor-pointer"
                  >
                    <span>{city}</span>
                    <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[10.5px] font-extrabold text-teal-700 dark:text-blue-300 inline-flex items-center justify-center tabular-nums">
                      {toPersianDigits(count)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
