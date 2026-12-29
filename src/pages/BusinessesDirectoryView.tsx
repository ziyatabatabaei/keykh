import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronDown,
  Clock,
  LayoutGrid,
  MapPin,
  Percent,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { LiveSearchOrb } from '@/src/components/ui/LiveSearchOrb';
import { toPersianDigits } from '@/src/lib/booking';
import { getCategoryTone, TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  calculateDistanceKm,
  formatDistancePersian,
  IRAN_PROVINCES,
  LocationFilter,
} from '@/src/lib/geo';
import { BreadcrumbTrail } from '@/src/components/layout/BreadcrumbTrail';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { queryTenantsPage } from '@/src/lib/apiClient';

const LiveFreeNowRadar = lazy(() =>
  import('@/src/components/growth/LiveFreeNowRadar').then((m) => ({ default: m.LiveFreeNowRadar })),
);

const DIRECTORY_PAGE_SIZE = 12;

interface BusinessesDirectoryViewProps {
  db: KeyKhalieDatabase;
  initialCategoryId?: string;
  initialQuery?: string;
  initialOffersOnly?: boolean;
  initialSortMode?: SortMode;
  initialLocationFilter?: LocationFilter | null;
  onGoHome?: () => void;
  onOpenTenant: (slug: string) => void;
  onOpenLocationModal: () => void;
  onClearLocationFilter: () => void;
  onRegisterBusiness: () => void;
  onSendOnWaySignal?: (tenantId: string, desiredTime: string, etaMinutes: number) => void;
}

export type SortMode = 'recommended' | 'top_rated' | 'services' | 'nearest';

export const BusinessesDirectoryView = memo(function BusinessesDirectoryView({
  db,
  initialCategoryId = 'all',
  initialQuery = '',
  initialOffersOnly = false,
  initialSortMode,
  initialLocationFilter = null,
  onGoHome,
  onOpenTenant,
  onOpenLocationModal,
  onClearLocationFilter,
  onRegisterBusiness,
  onSendOnWaySignal,
}: BusinessesDirectoryViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(initialCategoryId);
  const [selectedProvince, setSelectedProvince] = useState<string>(
    initialLocationFilter?.province || 'all',
  );
  const [selectedCity, setSelectedCity] = useState<string>(
    initialLocationFilter?.city || 'all',
  );
  const [query, setQuery] = useState<string>(
    initialQuery || initialLocationFilter?.address || '',
  );
  const [openOnly, setOpenOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState<boolean>(initialOffersOnly);
  const [sortMode, setSortMode] = useState<SortMode>(
    initialSortMode ?? (initialLocationFilter?.center ? 'nearest' : 'recommended'),
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(DIRECTORY_PAGE_SIZE);

  const prevLocationFilterRef = useRef<LocationFilter | null>(initialLocationFilter);

  useEffect(() => {
    setVisibleCount(DIRECTORY_PAGE_SIZE);
  }, [
    selectedCategoryId,
    selectedProvince,
    selectedCity,
    openOnly,
    offersOnly,
    query,
    sortMode,
    initialLocationFilter?.center?.lat,
    initialLocationFilter?.center?.lng,
  ]);

  useEffect(() => {
    setSelectedCategoryId(initialCategoryId || 'all');
  }, [initialCategoryId]);

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  useEffect(() => {
    setOffersOnly(Boolean(initialOffersOnly));
  }, [initialOffersOnly]);

  useEffect(() => {
    if (initialSortMode) setSortMode(initialSortMode);
  }, [initialSortMode]);

  useEffect(() => {
    const prev = prevLocationFilterRef.current;
    prevLocationFilterRef.current = initialLocationFilter;
    if (!initialLocationFilter) {
      if (prev) {
        setSelectedProvince('all');
        setSelectedCity('all');
        if (!initialQuery) setQuery('');
        setSortMode('recommended');
      }
      return;
    }
    if (initialLocationFilter.province) setSelectedProvince(initialLocationFilter.province);
    if (initialLocationFilter.city) setSelectedCity(initialLocationFilter.city);
    if (initialLocationFilter.address) setQuery(initialLocationFilter.address);
    if (initialLocationFilter.center) setSortMode('nearest');
  }, [initialLocationFilter, initialQuery]);

  const activeCategories = useMemo(
    () => db.categories.filter((c) => c.isActive),
    [db.categories],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    db.tenants.forEach((t) => {
      if (!t.isActive) return;
      total += 1;
      counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1);
    });
    return { counts, total };
  }, [db.tenants]);

  const selectedCategory = useMemo(
    () => activeCategories.find((c) => c.id === selectedCategoryId) ?? null,
    [activeCategories, selectedCategoryId],
  );

  const provinces = useMemo(() => {
    const set = new Set<string>(Object.keys(IRAN_PROVINCES));
    db.tenants.forEach((t) => {
      if (t.province) set.add(t.province);
    });
    return Array.from(set);
  }, [db.tenants]);

  const cities = useMemo(() => {
    if (selectedProvince !== 'all') {
      const fromMap = IRAN_PROVINCES[selectedProvince] ?? [];
      const fromTenants = db.tenants
        .filter((t) => t.isActive && t.province === selectedProvince)
        .map((t) => t.city);
      return Array.from(new Set([...fromMap, ...fromTenants]));
    }
    return Array.from(new Set(db.tenants.filter((t) => t.isActive).map((t) => t.city)));
  }, [db.tenants, selectedProvince]);

  const todayIranDayIndex = useMemo(() => {
    // JS getDay(): Sun=0..Sat=6 -> Persian dayIndex: Sat=0, Sun=1..Fri=6
    const jsDay = new Date().getDay();
    return jsDay === 6 ? 0 : jsDay + 1;
  }, []);

  const isTenantOpenToday = (tenant: Tenant) =>
    tenant.workingDays.some((d) => d.dayIndex === todayIranDayIndex && d.isOpen);

  const getTodayHoursLabel = (tenant: Tenant) => {
    const day = tenant.workingDays.find((d) => d.dayIndex === todayIranDayIndex);
    if (!day || !day.isOpen) return 'امروز تعطیل';
    return `امروز ${toPersianDigits(day.startTime)} تا ${toPersianDigits(day.endTime)}`;
  };

  const activeOfferTenantIds = useMemo(() => {
    const ids = new Set<string>();
    (db.discountCodes ?? []).forEach((d) => {
      if (d.isActive) ids.add(d.tenantId);
    });
    (db.servicePackages ?? []).forEach((p) => {
      if (p.isActive) ids.add(p.tenantId);
    });
    return ids;
  }, [db.discountCodes, db.servicePackages]);

  const pagedTenants = useMemo(
    () =>
      queryTenantsPage(db, {
        page: 1,
        pageSize: visibleCount,
        categoryId: selectedCategoryId,
        province: selectedProvince,
        city: selectedCity,
        query,
        openOnly,
        offersOnly,
        sortMode,
        center: initialLocationFilter?.center ?? null,
        todayDayIndex: todayIranDayIndex,
      }),
    [
      db,
      visibleCount,
      selectedCategoryId,
      selectedProvince,
      selectedCity,
      query,
      openOnly,
      offersOnly,
      sortMode,
      initialLocationFilter,
      todayIranDayIndex,
    ],
  );

  const results = useMemo(() => {
    const categoryById = new Map(db.categories.map((c) => [c.id, c]));
    const activeServicesByTenant = new Map<string, number>();

    for (const s of db.services) {
      if (!s.isActive) continue;
      activeServicesByTenant.set(
        s.tenantId,
        (activeServicesByTenant.get(s.tenantId) ?? 0) + 1,
      );
    }

    return pagedTenants.items.map((tenant) => {
      const category = categoryById.get(tenant.categoryId);
      const distanceKm =
        initialLocationFilter?.center &&
        typeof tenant.lat === 'number' &&
        typeof tenant.lng === 'number'
          ? calculateDistanceKm(initialLocationFilter.center, {
              lat: tenant.lat,
              lng: tenant.lng,
            })
          : null;
      return {
        tenant,
        category,
        serviceCount: activeServicesByTenant.get(tenant.id) ?? 0,
        rating: getTenantRatingSummary(db.reviews, tenant.id),
        hasOffer: activeOfferTenantIds.has(tenant.id),
        distanceKm,
        isOpenToday: isTenantOpenToday(tenant),
      };
    });
  }, [
    db.categories,
    db.reviews,
    db.services,
    pagedTenants.items,
    activeOfferTenantIds,
    initialLocationFilter,
    todayIranDayIndex,
  ]);

  const activeExtraFilterCount =
    (selectedProvince !== 'all' ? 1 : 0) +
    (selectedCity !== 'all' ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (offersOnly ? 1 : 0) +
    (sortMode !== 'recommended' ? 1 : 0);

  const hasActiveFilters =
    selectedCategoryId !== 'all' ||
    selectedProvince !== 'all' ||
    selectedCity !== 'all' ||
    openOnly ||
    offersOnly ||
    sortMode !== 'recommended' ||
    Boolean(query.trim()) ||
    Boolean(initialLocationFilter);

  const resetAll = () => {
    setSelectedCategoryId('all');
    setSelectedProvince('all');
    setSelectedCity('all');
    setQuery('');
    setOpenOnly(false);
    setOffersOnly(false);
    setSortMode('recommended');
    onClearLocationFilter();
  };

  const pageHeading = selectedCategory
    ? `مراکز فعال ${selectedCategory.name}`
    : offersOnly
      ? 'کسب‌وکارهای دارای تخفیف و پکیج فعال'
      : sortMode === 'top_rated'
        ? 'پرامتیازترین کسب‌وکارها'
        : 'کسب‌وکارهای فعال';

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-10 space-y-4 sm:space-y-6">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: onGoHome },
          ...(selectedCategory
            ? [
                {
                  label: 'کسب‌وکارها',
                  href: '/businesses',
                  onClick: () => setSelectedCategoryId('all'),
                },
                { label: selectedCategory.name },
              ]
            : offersOnly
              ? [
                  {
                    label: 'کسب‌وکارها',
                    href: '/businesses',
                    onClick: resetAll,
                  },
                  { label: 'تخفیف و پکیج فعال' },
                ]
              : sortMode === 'top_rated'
                ? [
                    {
                      label: 'کسب‌وکارها',
                      href: '/businesses',
                      onClick: resetAll,
                    },
                    { label: 'پرامتیازترین‌ها' },
                  ]
                : [{ label: 'کسب‌وکارهای فعال' }]),
        ]}
      />

      {/* Compact Editorial Header */}
      <div className="pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold text-teal-700 dark:text-teal-400">
            دایرکتوری جامع کی خالیه
          </span>
          <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
            {pageHeading}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 text-pretty">
            بر اساس صنف، شهر یا موقعیت روی نقشه پیدا کن و آنلاین نوبت بگیر.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600/60 cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>جستجو روی نقشه</span>
          </button>
          <button
            type="button"
            onClick={onRegisterBusiness}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>ثبت کسب‌وکار</span>
          </button>
        </div>
      </div>

      <Suspense fallback={<div className="kk-surface rounded-2xl h-28 animate-pulse" />}>
        <LiveFreeNowRadar
          db={db}
          cityFilter={selectedCity}
          categoryId={selectedCategoryId}
          categoryName={selectedCategory?.name}
          onOpenTenant={onOpenTenant}
          onSendOnWay={onSendOnWaySignal}
        />
      </Suspense>

      {/* Compact Mobile-First Filters Panel */}
      <div className="kk-surface rounded-2xl p-3 sm:p-5 space-y-3 sm:space-y-4">
        {/* Top Row: Search + Mobile Filters Toggle + Desktop Inline Selects */}
        <div className="flex items-center gap-2 md:grid md:grid-cols-12 md:gap-3">
          <LiveSearchOrb
            value={query}
            onChange={setQuery}
            resultCount={pagedTenants.total}
            className="flex-1 min-w-0 md:col-span-5"
          />

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`md:hidden shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
              mobileFiltersOpen || activeExtraFilterCount > 0
                ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>فیلترها</span>
            {activeExtraFilterCount > 0 && (
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 text-[10px] font-black tabular-nums">
                {toPersianDigits(activeExtraFilterCount)}
              </span>
            )}
          </button>

          <div className="hidden md:block md:col-span-2">
            <SmartSelect
              value={selectedProvince}
              title="فیلتر استان"
              searchable
              onChange={(val) => {
                setSelectedProvince(val);
                setSelectedCity('all');
              }}
              options={[
                { value: 'all', label: 'همه استان‌ها' },
                ...provinces.map((prov) => ({ value: prov, label: prov })),
              ]}
            />
          </div>

          <div className="hidden md:block md:col-span-2">
            <SmartSelect
              value={selectedCity}
              title="فیلتر شهر"
              searchable
              onChange={(val) => setSelectedCity(val)}
              options={[
                { value: 'all', label: 'همه شهرها' },
                ...cities.map((city) => ({ value: city, label: city })),
              ]}
            />
          </div>

          <div className="hidden md:block md:col-span-3">
            <SmartSelect
              value={sortMode}
              title="مرتب‌سازی نتایج"
              onChange={(val) => setSortMode(val as SortMode)}
              options={[
                { value: 'recommended', label: 'مرتب‌سازی: پیشنهادی' },
                { value: 'top_rated', label: 'پرامتیازترین‌ها' },
                { value: 'services', label: 'بیشترین تنوع خدمات' },
                { value: 'nearest', label: 'نزدیک‌ترین به موقعیت انتخابی' },
              ]}
            />
          </div>
        </div>

        {/* Collapsible Mobile Advanced Filters */}
        {mobileFiltersOpen && (
          <div className="md:hidden kk-tab-panel-enter grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-200 dark:border-slate-800">
            <SmartSelect
              compact
              value={selectedProvince}
              title="فیلتر استان"
              searchable
              onChange={(val) => {
                setSelectedProvince(val);
                setSelectedCity('all');
              }}
              options={[
                { value: 'all', label: 'همه استان‌ها' },
                ...provinces.map((prov) => ({ value: prov, label: prov })),
              ]}
            />
            <SmartSelect
              compact
              value={selectedCity}
              title="فیلتر شهر"
              searchable
              onChange={(val) => setSelectedCity(val)}
              options={[
                { value: 'all', label: 'همه شهرها' },
                ...cities.map((city) => ({ value: city, label: city })),
              ]}
            />
            <div className="col-span-2">
              <SmartSelect
                compact
                value={sortMode}
                title="مرتب‌سازی نتایج"
                onChange={(val) => setSortMode(val as SortMode)}
                options={[
                  { value: 'recommended', label: 'مرتب‌سازی: پیشنهادی' },
                  { value: 'top_rated', label: 'پرامتیازترین‌ها' },
                  { value: 'services', label: 'بیشترین تنوع خدمات' },
                  { value: 'nearest', label: 'نزدیک‌ترین به موقعیت انتخابی' },
                ]}
              />
            </div>
            <label className="col-span-2 flex items-center justify-between gap-2 px-1 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700 dark:accent-emerald-400 rounded cursor-pointer"
                />
                <span>فقط کسب‌وکارهای باز در امروز</span>
              </span>
            </label>
            <label className="col-span-2 flex items-center justify-between gap-2 px-1 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={offersOnly}
                  onChange={(e) => setOffersOnly(e.target.checked)}
                  className="w-4 h-4 accent-teal-700 dark:accent-blue-400 rounded cursor-pointer"
                />
                <span>فقط دارای تخفیف و پکیج فعال</span>
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-rose-600 dark:text-rose-400 font-bold"
                >
                  پاک کردن
                </button>
              )}
            </label>
          </div>
        )}

        {/* Mobile Compact Category Picker (zero horizontal scroll) */}
        <div className="md:hidden pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileCategoryOpen((v) => !v)}
              aria-expanded={mobileCategoryOpen}
              className={`flex-1 min-w-0 min-h-[38px] inline-flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                selectedCategory || mobileCategoryOpen
                  ? 'border-teal-600/70 bg-teal-50/80 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {selectedCategory ? (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getCategoryTone(selectedCategory.id).accentHex }}
                  />
                ) : (
                  <LayoutGrid className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                )}
                <span className="break-words leading-snug text-right">
                  {selectedCategory ? selectedCategory.name : 'همه اصناف'}
                </span>
                <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  ({toPersianDigits(
                    selectedCategory
                      ? (categoryCounts.counts.get(selectedCategory.id) ?? 0)
                      : categoryCounts.total,
                  )})
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                  mobileCategoryOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setOffersOnly((v) => !v)}
              aria-pressed={offersOnly}
              className={`shrink-0 min-h-[38px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                offersOnly
                  ? 'border-teal-700 bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Percent className="w-3.5 h-3.5 shrink-0" />
              <span>تخفیف‌دار</span>
            </button>

            <button
              type="button"
              onClick={() => setOpenOnly((v) => !v)}
              aria-pressed={openOnly}
              className={`shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                openOnly
                  ? 'border-emerald-700 bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  openOnly ? 'bg-white dark:bg-slate-950' : 'bg-emerald-500'
                }`}
              />
              <span>باز امروز</span>
            </button>
          </div>

          {mobileCategoryOpen && (
            <div className="kk-tab-panel-enter grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setMobileCategoryOpen(false);
                }}
                className={`min-h-[38px] flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold cursor-pointer transition-colors text-right ${
                  selectedCategoryId === 'all'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                    : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                }`}
              >
                <span className="break-words leading-snug">همه اصناف</span>
                <span className="inline-flex items-center gap-1 shrink-0 text-[10.5px] opacity-80 tabular-nums">
                  {selectedCategoryId === 'all' && <Check className="w-3.5 h-3.5" />}
                  {toPersianDigits(categoryCounts.total)}
                </span>
              </button>

              {activeCategories.map((cat) => {
                const tone = getCategoryTone(cat.id);
                const active = selectedCategoryId === cat.id;
                const count = categoryCounts.counts.get(cat.id) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setMobileCategoryOpen(false);
                    }}
                    className={`min-h-[38px] flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold cursor-pointer transition-colors text-right ${
                      active
                        ? `${tone.solidBg} shadow-xs`
                        : 'bg-slate-100/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: active ? 'currentColor' : tone.accentHex,
                        }}
                      />
                      <span className="break-words leading-snug">{cat.name}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 text-[10.5px] opacity-80 tabular-nums">
                      {active && <Check className="w-3.5 h-3.5" />}
                      {toPersianDigits(count)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Single-Row Category Pills + Open Toggle */}
        <div className="hidden md:flex items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-950'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
              }`}
            >
              همه اصناف
            </button>
            {activeCategories.map((cat) => {
              const tone = getCategoryTone(cat.id);
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? `${tone.solidBg} border-transparent shadow-xs`
                      : `bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 ${tone.cardBorder}`
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="px-1 py-1.5 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(e) => setOffersOnly(e.target.checked)}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-400 rounded cursor-pointer"
              />
              <span>دارای تخفیف و پکیج</span>
            </label>

            <label className="px-1 py-1.5 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 dark:accent-emerald-400 rounded cursor-pointer"
              />
              <span>فقط باز در امروز</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-950/40 text-xs font-bold text-rose-700 dark:text-rose-300 hover:border-rose-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>پاک کردن فیلترها</span>
              </button>
            )}
          </div>
        </div>

        {/* Active location notice */}
        {initialLocationFilter && (
          <div className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs ${TOPIC_STYLES.sky.softBox}`}>
            <span className="inline-flex items-center gap-1.5 font-semibold flex-1 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="min-w-0">
                محدوده فعال:{' '}
                {initialLocationFilter.label ||
                  [
                    initialLocationFilter.province,
                    initialLocationFilter.city,
                    initialLocationFilter.address,
                  ]
                    .filter(Boolean)
                    .join('، ') ||
                  'موقعیت انتخابی روی نقشه'}
              </span>
            </span>
            <button
              type="button"
              onClick={onClearLocationFilter}
              className="font-bold underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              حذف موقعیت
            </button>
          </div>
        )}
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
          <span>{toPersianDigits(pagedTenants.total)} کسب‌وکار پیدا شد</span>
        </span>
        {pagedTenants.total > DIRECTORY_PAGE_SIZE && (
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
            نمایش {toPersianDigits(results.length)} از {toPersianDigits(pagedTenants.total)}
          </span>
        )}
      </div>

      {/* Directory Grid */}
      {pagedTenants.total === 0 ? (
        <div className="kk-surface rounded-2xl border-dashed py-16 px-6 text-center space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            با این فیلترها کسب‌وکاری پیدا نشد
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            استان، شهر یا دسته‌بندی را تغییر دهید تا گزینه‌های بیشتری نمایش داده شوند.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-2 inline-flex rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer transition-colors"
          >
            نمایش همه کسب‌وکارها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
          {results.map(({ tenant, category, serviceCount, rating, hasOffer, distanceKm, isOpenToday }) => {
            const tone = getCategoryTone(tenant.categoryId);
            return (
              <article
                key={tenant.id}
                style={{ '--kk-accent-line': tone.accentHex } as React.CSSProperties}
                onClick={() => onOpenTenant(tenant.slug)}
                role="button"
                tabIndex={0}
                aria-label={`مشاهده خدمات و رزرو نوبت در ${tenant.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenTenant(tenant.slug);
                  }
                }}
                className={`kk-card-interactive kk-photo-card group flex flex-col rounded-2xl overflow-hidden text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${tone.cardBorder}`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-slate-800 border-b border-slate-300/70 dark:border-slate-700/80">
                  <SafeImage
                    src={tenant.coverImage}
                    alt={`تصویر محیط و خدمات ${tenant.name} — ${category?.name ?? 'کسب‌وکار'} در ${tenant.city}`}
                    className="w-full h-full object-cover"
                    grayscaleHover
                    fallbackLabel={tenant.name}
                  />
                  <span
                    className={`sm:hidden absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold shadow-xs backdrop-blur-xs ${tone.numberBox}`}
                  >
                    {category?.name ?? 'خدمات'}
                  </span>
                  {hasOffer && (
                    <span className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-700/95 dark:bg-emerald-500/95 text-white dark:text-slate-950 text-[9.5px] sm:text-[10.5px] font-bold shadow-xs">
                      <Percent className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      <span>تخفیف</span>
                    </span>
                  )}
                  {distanceKm !== null && (
                    <span className="sm:hidden absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-slate-950/70 text-white text-[9.5px] font-bold tabular-nums backdrop-blur-xs">
                      {formatDistancePersian(distanceKm)}
                    </span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between p-2.5 sm:p-5 gap-2 sm:gap-4">
                  <div className="space-y-1 sm:space-y-2">
                    <div className="text-[10.5px] sm:text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1 sm:gap-1.5">
                      <span className={`hidden sm:inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${tone.numberBox}`}>
                        {category?.name ?? 'خدمات'}
                      </span>
                      <span>
                        {tenant.city}، {tenant.neighborhood}
                      </span>
                      {rating.count > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold tabular-nums">
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <Star className="w-3 h-3 fill-current" />
                          <span>{toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))}</span>
                        </span>
                      )}
                      {distanceKm !== null && (
                        <span className="hidden sm:inline-flex items-center gap-1.5">
                          <span aria-hidden="true">·</span>
                          <span className="text-teal-700 dark:text-teal-300 font-bold tabular-nums">
                            {formatDistancePersian(distanceKm)}
                          </span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-[12.5px] sm:text-lg font-extrabold sm:font-bold text-slate-900 dark:text-slate-50 leading-snug flex flex-wrap items-center gap-1.5">
                      <span>{tenant.name}</span>
                      {tenant.isVerifiedByAdmin && (
                        <span
                          title="تاییدشده توسط پلتفرم"
                          className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-bold text-teal-700 dark:text-blue-400 shrink-0"
                        >
                          <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>تاییدشده</span>
                        </span>
                      )}
                    </h2>

                    <p className="hidden sm:block text-sm leading-6 text-slate-600 dark:text-slate-300 break-words">
                      {tenant.tagline}
                    </p>
                  </div>

                  <div className="pt-2 sm:pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1.5 text-[10.5px] sm:text-xs">
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums leading-snug ${
                        isOpenToday
                          ? 'text-emerald-700 dark:text-emerald-400 sm:text-slate-700 sm:dark:text-slate-200 font-bold sm:font-medium'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span className="sm:hidden">{isOpenToday ? 'باز امروز' : 'تعطیل'}</span>
                      <span className="hidden sm:inline">{getTodayHoursLabel(tenant)}</span>
                    </span>

                    <span className={`inline-flex items-center gap-0.5 sm:gap-1 font-bold whitespace-nowrap shrink-0 tabular-nums ${tone.text}`}>
                      <span>
                        {toPersianDigits(serviceCount)} {category?.serviceLabel ?? 'خدمت'}
                      </span>
                      <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5 kk-arrow-glide" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pagedTenants.hasMore && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + DIRECTORY_PAGE_SIZE)}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-600 dark:hover:border-teal-400 px-5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
          >
            <span>
              نمایش {toPersianDigits(Math.min(DIRECTORY_PAGE_SIZE, pagedTenants.total - results.length))} کسب‌وکار بیشتر
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              ({toPersianDigits(pagedTenants.total - results.length)} باقی‌مانده)
            </span>
          </button>
        </div>
      )}
    </div>
  );
});
