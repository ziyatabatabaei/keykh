import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import { SafeImage } from '@/src/components/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';
import { getCategoryTone, TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  calculateDistanceKm,
  formatDistancePersian,
  IRAN_PROVINCES,
  LocationFilter,
} from '@/src/lib/geo';

interface BusinessesDirectoryViewProps {
  db: KeyKhalieDatabase;
  initialCategoryId?: string;
  initialQuery?: string;
  initialLocationFilter?: LocationFilter | null;
  onOpenTenant: (slug: string) => void;
  onOpenLocationModal: () => void;
  onClearLocationFilter: () => void;
  onRegisterBusiness: () => void;
}

type SortMode = 'recommended' | 'services' | 'nearest';

export function BusinessesDirectoryView({
  db,
  initialCategoryId = 'all',
  initialQuery = '',
  initialLocationFilter = null,
  onOpenTenant,
  onOpenLocationModal,
  onClearLocationFilter,
  onRegisterBusiness,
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
  const [sortMode, setSortMode] = useState<SortMode>(
    initialLocationFilter?.center ? 'nearest' : 'recommended',
  );

  const prevLocationFilterRef = useRef<LocationFilter | null>(initialLocationFilter);

  useEffect(() => {
    setSelectedCategoryId(initialCategoryId || 'all');
  }, [initialCategoryId]);

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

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

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = db.tenants
      .filter((t) => t.isActive)
      .filter((t) => selectedCategoryId === 'all' || t.categoryId === selectedCategoryId)
      .filter((t) => selectedProvince === 'all' || t.province === selectedProvince)
      .filter((t) => selectedCity === 'all' || t.city === selectedCity)
      .filter((t) => !openOnly || isTenantOpenToday(t))
      .filter((t) => {
        if (!q) return true;
        const cat = db.categories.find((c) => c.id === t.categoryId);
        const servicesText = db.services
          .filter((s) => s.tenantId === t.id && s.isActive)
          .map((s) => s.name)
          .join(' ');
        return (
          t.name.toLowerCase().includes(q) ||
          t.tagline.toLowerCase().includes(q) ||
          t.neighborhood.toLowerCase().includes(q) ||
          t.city.toLowerCase().includes(q) ||
          (t.province?.toLowerCase().includes(q) ?? false) ||
          t.address.toLowerCase().includes(q) ||
          (cat?.name.toLowerCase().includes(q) ?? false) ||
          servicesText.toLowerCase().includes(q)
        );
      })
      .map((tenant) => {
        const services = db.services.filter((s) => s.tenantId === tenant.id && s.isActive);
        const category = db.categories.find((c) => c.id === tenant.categoryId);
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
          serviceCount: services.length,
          distanceKm,
          isOpenToday: isTenantOpenToday(tenant),
        };
      });

    if (sortMode === 'services') {
      return [...list].sort((a, b) => b.serviceCount - a.serviceCount);
    }
    if (sortMode === 'nearest') {
      return [...list].sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }
    return list;
  }, [
    db,
    selectedCategoryId,
    selectedProvince,
    selectedCity,
    openOnly,
    query,
    sortMode,
    initialLocationFilter,
    todayIranDayIndex,
  ]);

  const hasActiveFilters =
    selectedCategoryId !== 'all' ||
    selectedProvince !== 'all' ||
    selectedCity !== 'all' ||
    openOnly ||
    Boolean(query.trim()) ||
    Boolean(initialLocationFilter);

  const resetAll = () => {
    setSelectedCategoryId('all');
    setSelectedProvince('all');
    setSelectedCity('all');
    setQuery('');
    setOpenOnly(false);
    setSortMode('recommended');
    onClearLocationFilter();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
      {/* Open Editorial Header */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
            دایرکتوری جامع کی خالیه
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
            مشاهده و فیلتر کسب‌وکارها
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl text-pretty">
            بر اساس صنف، استان، شهر یا موقعیت روی نقشه جستجو کن، جزئیات و ساعات کاری را ببین و آنلاین نوبت بگیر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600/60 cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>جستجو روی نقشه</span>
          </button>
          <button
            type="button"
            onClick={onRegisterBusiness}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>ثبت کسب‌وکار</span>
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="kk-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-sky-700 dark:text-sky-300 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="نام مجموعه، خدمت، خیابان یا محله..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 pr-10 pl-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedProvince}
              onChange={(e) => {
                setSelectedProvince(e.target.value);
                setSelectedCity('all');
              }}
              aria-label="فیلتر استان"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none cursor-pointer"
            >
              <option value="all">همه استان‌ها</option>
              {provinces.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="فیلتر شهر"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none cursor-pointer"
            >
              <option value="all">همه شهرها</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="مرتب‌سازی"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-600 dark:focus:border-sky-400 focus:outline-none cursor-pointer"
            >
              <option value="recommended">مرتب‌سازی: پیشنهادی</option>
              <option value="services">بیشترین تنوع خدمات</option>
              <option value="nearest">نزدیک‌ترین به موقعیت انتخابی</option>
            </select>
          </div>
        </div>

        {/* Category filter tabs + Open today toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-300/70 dark:border-slate-700/80">
          <div className="flex items-center gap-1.5 overflow-x-auto snap-x snap-mandatory kk-scrollbar-none pb-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`min-h-[44px] sm:min-h-[36px] snap-start px-3.5 py-2 sm:py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-950'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500'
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
                  className={`min-h-[44px] sm:min-h-[36px] snap-start px-3.5 py-2 sm:py-1.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? `${tone.solidBg} border-transparent shadow-sm`
                      : `bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 ${tone.cardBorder}`
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="px-1 py-1.5 inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none">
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
          <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs ${TOPIC_STYLES.sky.softBox}`}>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>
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
              className="font-bold underline cursor-pointer"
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
          <span>{toPersianDigits(results.length)} کسب‌وکار پیدا شد</span>
        </span>
      </div>

      {/* Directory Grid */}
      {results.length === 0 ? (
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
            className="mt-2 inline-flex rounded-xl bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            نمایش همه کسب‌وکارها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map(({ tenant, category, serviceCount, distanceKm, isOpenToday }) => {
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
                </div>

                <div className="flex-1 flex flex-col justify-between p-5 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${tone.numberBox}`}>
                        {category?.name ?? 'خدمات'}
                      </span>
                      <span>
                        {tenant.city}، {tenant.neighborhood}
                      </span>
                      {distanceKm !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-700 dark:text-sky-300 font-bold tabular-nums">
                            {formatDistancePersian(distanceKm)}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                      {tenant.name}
                    </h2>

                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300 line-clamp-2">
                      {tenant.tagline}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 tabular-nums ${
                        isOpenToday
                          ? 'text-slate-700 dark:text-slate-200 font-medium'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{getTodayHoursLabel(tenant)}</span>
                    </span>

                    <span className={`inline-flex items-center gap-1 font-bold whitespace-nowrap shrink-0 tabular-nums ${tone.text}`}>
                      <span>
                        {toPersianDigits(serviceCount)} {category?.serviceLabel ?? 'خدمت'}
                      </span>
                      <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
