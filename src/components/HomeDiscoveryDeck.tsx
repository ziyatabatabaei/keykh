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
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Dumbbell,
  Gamepad2,
  History,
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
import { BusinessCategory, KeyKhalieDatabase, User } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { normalizeCustomerPhone } from '@/src/lib/customerCrm';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { playUiSound } from '@/src/lib/soundEffects';
import { SafeImage } from '@/src/components/SafeImage';
import { RollingNumberTicker } from '@/src/components/DataMotionPrimitives';

interface HomeDiscoveryDeckProps {
  db: KeyKhalieDatabase;
  businessCountByCategory: Record<string, number>;
  locationLabel?: string | null;
  currentUser?: User | null;
  recentTenantSlugs?: string[];
  onOpenCustomerAppointment?: (appointmentId?: string, tenantSlug?: string) => void;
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

function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatRelativeDayLabel(dateIso: string, todayIso: string): string {
  const target = Date.parse(`${dateIso}T00:00:00`);
  const today = Date.parse(`${todayIso}T00:00:00`);
  if (!Number.isFinite(target) || !Number.isFinite(today)) return dateIso;
  const diffDays = Math.round((target - today) / 86_400_000);
  if (diffDays <= 0) return 'امروز';
  if (diffDays === 1) return 'فردا';
  return `${toPersianDigits(diffDays)} روز دیگر`;
}

function resolveCategoryIcon(category: BusinessCategory) {
  const key = `${category.id} ${category.slug ?? ''} ${category.name}`.toLowerCase();
  if (key.includes('barber') || key.includes('آرایشگاه') || key.includes('مردانه')) {
    return Scissors;
  }
  if (key.includes('beauty') || key.includes('زیبایی') || key.includes('آرایشی')) {
    return Brush;
  }
  if (key.includes('cafe') || key.includes('کافه') || key.includes('رستوران')) {
    return Coffee;
  }
  if (key.includes('game') || key.includes('گیم')) {
    return Gamepad2;
  }
  if (key.includes('mechanic') || key.includes('تعمیر') || key.includes('خودرو')) {
    return Wrench;
  }
  if (key.includes('clinic') || key.includes('کلینیک') || key.includes('پزشک') || key.includes('مطب')) {
    return Stethoscope;
  }
  if (key.includes('sport') || key.includes('ورزش') || key.includes('باشگاه')) {
    return Dumbbell;
  }
  return Store;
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
  currentUser,
  recentTenantSlugs,
  onOpenCustomerAppointment,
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

  const nextAppointment = useMemo(() => {
    if (!currentUser) return null;
    const todayIso = getLocalTodayIso();
    const userPhoneNorm = currentUser.phone ? normalizeCustomerPhone(currentUser.phone) : '';
    const upcoming = db.appointments
      .filter((appt) => {
        if (appt.status !== 'pending' && appt.status !== 'confirmed') return false;
        if (!appt.date || appt.date < todayIso) return false;
        if (appt.customerId && appt.customerId === currentUser.id) return true;
        if (userPhoneNorm && appt.customerPhone) {
          return normalizeCustomerPhone(appt.customerPhone) === userPhoneNorm;
        }
        return false;
      })
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
    const first = upcoming[0];
    if (!first) return null;
    const tenant = activeTenants.find((t) => t.id === first.tenantId);
    if (!tenant) return null;
    return {
      appt: first,
      tenant,
      serviceName: first.serviceName || 'خدمت رزروشده',
      dayLabel: formatRelativeDayLabel(first.date, todayIso),
    };
  }, [activeTenants, currentUser, db.appointments]);

  const recentTenants = useMemo(() => {
    if (!currentUser || !recentTenantSlugs || recentTenantSlugs.length === 0) return [];
    const bySlug = new Map(activeTenants.map((t) => [t.slug, t]));
    const items: typeof activeTenants = [];
    for (const slug of recentTenantSlugs) {
      const tenant = bySlug.get(slug);
      if (tenant) items.push(tenant);
      if (items.length >= 3) break;
    }
    return items;
  }, [activeTenants, currentUser, recentTenantSlugs]);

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
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 lg:pt-6 pb-2 lg:pb-4 space-y-6 lg:space-y-8"
    >
      {/* 1. App-Style Search Pill Trigger (Jajiga / Jabama ergonomics — strict min-w-0 & overflow-hidden so location button never clips) */}
      <div className="w-full max-w-full min-w-0 flex items-stretch gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => {
            playUiSound('open');
            if (onOpenSearch) onOpenSearch();
            else onOpenBusinesses();
          }}
          className="kk-btn-beam flex-1 min-w-0 overflow-hidden min-h-[52px] sm:min-h-[56px] rounded-2xl border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 px-3.5 sm:px-5 flex items-center justify-between gap-2.5 sm:gap-3 text-right shadow-sm active:scale-[0.99] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
        >
          <span className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <Search className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" strokeWidth={2.2} />
            <span className="min-w-0 flex-1 flex flex-col">
              <span className="text-[13px] sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                کجا و چه خدمتی می‌خوای؟
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
          className="min-h-[52px] sm:min-h-[56px] w-[52px] sm:w-auto sm:px-4 rounded-2xl border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 hover:border-teal-700/60 dark:hover:border-blue-400/60 text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.97] transition-transform cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
        >
          <MapPin className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span className="hidden sm:inline text-xs font-bold whitespace-nowrap max-w-[110px] truncate">
            {locationLabel || 'شهر و محله'}
          </span>
        </button>
      </div>

      {/* 1.5. Logged-in Personal Activity Strip (Next Booking + Recently Viewed) */}
      {currentUser && (nextAppointment || recentTenants.length > 0) && (
        <div
          aria-label="فعالیت‌های اخیر شما"
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-xs"
        >
          <div
            className={`grid grid-cols-1 gap-3.5 ${
              nextAppointment && recentTenants.length > 0 ? 'lg:grid-cols-12 lg:gap-0' : ''
            }`}
          >
            {nextAppointment && (
              <div
                className={
                  recentTenants.length > 0 ? 'lg:col-span-5 lg:pl-5 min-w-0' : 'min-w-0'
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    onOpenCustomerAppointment?.(
                      nextAppointment.appt.id,
                      nextAppointment.tenant.slug,
                    );
                  }}
                  className="group w-full min-w-0 flex items-center justify-between gap-3 rounded-xl bg-teal-50/75 dark:bg-blue-950/35 hover:bg-teal-50 dark:hover:bg-blue-950/55 px-3 py-2.5 text-right transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
                >
                  <span className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-9 h-9 rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 inline-flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex-1 flex flex-col">
                      <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-teal-800 dark:text-blue-300 whitespace-nowrap">
                        <span>نوبت بعدی من</span>
                        <span aria-hidden="true">·</span>
                        <span>{nextAppointment.dayLabel}</span>
                      </span>
                      <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-slate-50 truncate">
                        {nextAppointment.tenant.name} — {nextAppointment.serviceName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>ساعت {toPersianDigits(nextAppointment.appt.startTime)}</span>
                      </span>
                    </span>
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 text-teal-800 dark:text-blue-300 inline-flex items-center justify-center shrink-0 group-hover:-translate-x-0.5 transition-transform">
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
            )}

            {recentTenants.length > 0 && (
              <div
                className={`min-w-0 flex flex-col justify-center gap-2 ${
                  nextAppointment
                    ? 'lg:col-span-7 pt-3.5 lg:pt-0 border-t lg:border-t-0 lg:border-r border-slate-200/80 dark:border-slate-800 lg:pr-5'
                    : ''
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                  <History className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>آخرین بازدیدهای شما</span>
                </div>
                <div
                  data-swipe-ignore="true"
                  className="flex items-center gap-2 overflow-x-auto kk-scrollbar-none pb-0.5"
                >
                  {recentTenants.map((tenant) => (
                    <button
                      key={tenant.id}
                      type="button"
                      onClick={() => {
                        playUiSound('tap');
                        onOpenTenant(tenant.slug);
                      }}
                      className="group shrink-0 min-w-[144px] max-w-[190px] flex items-center gap-2 rounded-xl bg-slate-50/95 dark:bg-slate-800/75 hover:bg-teal-50/70 dark:hover:bg-blue-950/45 px-2 py-1.5 text-right transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
                    >
                      <span className="w-9 h-9 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                        <SafeImage
                          src={tenant.logoImage || tenant.coverImage || ''}
                          alt={tenant.name}
                          className="w-full h-full object-cover"
                          fallbackLabel={tenant.name}
                        />
                      </span>
                      <span className="min-w-0 flex-1 flex flex-col">
                        <span className="text-[11.5px] font-bold text-slate-900 dark:text-slate-100 truncate">
                          {tenant.name}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {tenant.city}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Borderless Clean Category Icon Grid (Jajiga / Jabama style — zero nested box clutter) */}
      <div className="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-4 sm:gap-x-3">
        {visibleCategories.map((cat) => {
          const Icon = resolveCategoryIcon(cat);
          const count = businessCountByCategory[cat.id] ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playUiSound('tap');
                onOpenBusinesses({ categoryId: cat.id });
              }}
              className="group min-h-[76px] flex flex-col items-center justify-start gap-1.5 px-1 py-1.5 rounded-xl text-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
            >
              <span className="w-12 h-12 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 group-hover:bg-teal-50 dark:group-hover:bg-blue-950/60 text-slate-800 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-blue-400 inline-flex items-center justify-center transition-colors">
                <Icon className="w-5 h-5" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight line-clamp-1">
                {cat.name}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {toPersianDigits(count)} مرکز
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            onOpenBusinesses();
          }}
          className="group min-h-[76px] flex flex-col items-center justify-start gap-1.5 px-1 py-1.5 rounded-xl text-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
        >
          <span className="w-12 h-12 rounded-2xl bg-teal-700/10 dark:bg-blue-500/15 text-teal-800 dark:text-blue-300 group-hover:bg-teal-700 group-hover:text-white dark:group-hover:bg-blue-500 dark:group-hover:text-slate-950 inline-flex items-center justify-center transition-colors">
            <LayoutGrid className="w-5 h-5" strokeWidth={1.9} />
          </span>
          <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight whitespace-nowrap">
            همه اصناف
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {toPersianDigits(activeTenants.length)} فعال
          </span>
        </button>
      </div>

      {/* 3. Bento 2x2 (Mobile) / 4-Column (Desktop) Quick Actions (HKM Reserve inspired) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onPointerMove={handleSpotlightMove}
              onClick={item.onClick}
              className="kk-spotlight-card group min-h-[88px] sm:min-h-[96px] rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-700/50 dark:hover:border-blue-400/50 p-3.5 sm:p-4 text-right flex flex-col justify-between gap-2.5 active:scale-[0.97] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <Icon className={`w-5 h-5 shrink-0 ${item.accent}`} strokeWidth={2} />
                <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-teal-700 group-hover:text-white dark:group-hover:bg-blue-500 dark:group-hover:text-slate-950 inline-flex items-center justify-center transition-colors shrink-0">
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {item.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Human Story Rail (Jabama-inspired peeking horizontal rail on mobile, 6-col grid on desktop) */}
      {featuredStories.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
              جدیدترین‌ها
            </h2>
            <button
              type="button"
              onClick={() => {
                playUiSound('tap');
                onOpenBusinesses();
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap min-h-[36px]"
            >
              <span>مشاهده همه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            data-swipe-ignore="true"
            className="flex gap-3 overflow-x-auto kk-scrollbar-none snap-x snap-mandatory -mx-4 px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0 lg:grid lg:grid-cols-6"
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
                className="group relative shrink-0 snap-start w-[42vw] sm:w-[28vw] lg:w-auto aspect-[3/4] rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800 text-right active:scale-[0.97] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
              >
                <SafeImage
                  src={tenant.coverImage || tenant.logoImage || ''}
                  alt={`${tenant.name} در ${tenant.city}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  fallbackLabel={tenant.name}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 space-y-0.5 text-white">
                  <div className="flex items-center gap-1.5 text-[10px] text-white/85 truncate">
                    <span className="truncate">{categoryName}</span>
                    {rating.count > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums font-bold text-amber-300 shrink-0">
                          {toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))} ★
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-xs sm:text-[13px] font-extrabold leading-snug line-clamp-1">
                    {tenant.name}
                  </div>
                  <div className="text-[10.5px] text-white/75 truncate">
                    {tenant.city}
                    {tenant.neighborhood ? ` · ${tenant.neighborhood}` : ''}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Redesigned Active Metrics & Popular Cities Bar (high contrast, zero edge clipping) */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800 text-center lg:shrink-0 lg:min-w-[330px]">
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
