import { useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import { playUiSound } from '@/src/lib/soundEffects';
import { SafeImage } from '@/src/components/SafeImage';
import { SmartSelect } from '@/src/components/SmartSelectField';
import {
  calculateDistanceKm,
  formatDistancePersian,
  GeoPoint,
  IRAN_CITY_PRESETS,
  IRAN_PROVINCES,
  LocationFilter,
} from '@/src/lib/geo';
import { toPersianDigits } from '@/src/lib/booking';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { getPublicGoogleMapsApiKey } from '@/src/lib/env';
import { reportGoogleMapsError } from '@/src/lib/mapsResilience';
import { RotateCcw } from 'lucide-react';

interface NearbyMapSectionProps {
  db: KeyKhalieDatabase;
  locationFilter?: LocationFilter | null;
  quotaExceeded: boolean;
  title?: string;
  subtitle?: string;
  onOpenTenant: (slug: string) => void;
  onOpenLocationModal: () => void;
  onClearLocationFilter: () => void;
  onRetryMap?: () => void;
}

const DEFAULT_IRAN_CENTER: GeoPoint = { lat: 33.4, lng: 51.6 };

export function NearbyMapSection({
  db,
  locationFilter,
  quotaExceeded,
  title,
  subtitle,
  onOpenTenant,
  onOpenLocationModal,
  onClearLocationFilter,
  onRetryMap,
}: NearbyMapSectionProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'rating'>('distance');
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<GeoPoint | null>(null);
  const [gpsMessage, setGpsMessage] = useState<string>('');
  const [filterPopupOpen, setFilterPopupOpen] = useState(false);
  const [mapErrorState, setMapErrorState] = useState<{ isQuota: boolean; message: string } | null>(
    null,
  );
  const [mapAttempt, setMapAttempt] = useState(0);

  const activeCategories = useMemo(
    () => db.categories.filter((c) => c.isActive),
    [db.categories],
  );

  const provinceNames = useMemo(() => {
    const set = new Set<string>(Object.keys(IRAN_PROVINCES));
    db.tenants.forEach((t) => {
      if (t.province) set.add(t.province);
    });
    return Array.from(set);
  }, [db.tenants]);

  const cityOptions = useMemo(() => {
    if (selectedProvince !== 'all') {
      const fromMap = IRAN_PROVINCES[selectedProvince] ?? [];
      const fromTenants = db.tenants
        .filter((t) => t.isActive && t.province === selectedProvince)
        .map((t) => t.city);
      return Array.from(new Set([...fromMap, ...fromTenants]));
    }
    return Array.from(new Set(db.tenants.filter((t) => t.isActive).map((t) => t.city)));
  }, [db.tenants, selectedProvince]);

  const activeProvince = locationFilter?.province || (selectedProvince !== 'all' ? selectedProvince : '');
  const activeCity = locationFilter?.city || (selectedCity !== 'all' ? selectedCity : '');

  const referencePoint: GeoPoint | null = useMemo(() => {
    if (userCoords) return userCoords;
    if (locationFilter?.center) return locationFilter.center;
    if (activeCity) {
      const preset = IRAN_CITY_PRESETS.find((c) => c.name === activeCity);
      if (preset) return { lat: preset.lat, lng: preset.lng };
    }
    return null;
  }, [userCoords, locationFilter, activeCity]);

  const todayIranDayIndex = useMemo(() => {
    const jsDay = new Date().getDay();
    return jsDay === 6 ? 0 : jsDay + 1;
  }, []);

  const items = useMemo(() => {
    const q = (query.trim() || locationFilter?.address?.trim() || '').toLowerCase();
    return db.tenants
      .filter((t) => t.isActive && typeof t.lat === 'number' && typeof t.lng === 'number')
      .filter((t) => selectedCategory === 'all' || t.categoryId === selectedCategory)
      .filter((t) => !activeProvince || t.province === activeProvince)
      .filter((t) => !activeCity || t.city === activeCity)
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
        const category = db.categories.find((c) => c.id === tenant.categoryId);
        const serviceCount = db.services.filter((s) => s.tenantId === tenant.id && s.isActive).length;
        const distanceKm = referencePoint
          ? calculateDistanceKm(referencePoint, {
              lat: tenant.lat as number,
              lng: tenant.lng as number,
            })
          : null;
        const todaySlot = tenant.workingDays.find((d) => d.dayIndex === todayIranDayIndex);
        const rating = getTenantRatingSummary(db.reviews, tenant.id);
        return {
          tenant,
          category,
          serviceCount,
          distanceKm,
          rating,
          hoursLabel:
            todaySlot && todaySlot.isOpen
              ? `امروز ${toPersianDigits(todaySlot.startTime)} تا ${toPersianDigits(todaySlot.endTime)}`
              : 'امروز تعطیل',
        };
      })
      .sort((a, b) => {
        if (sortBy === 'rating') {
          if (b.rating.average !== a.rating.average) return b.rating.average - a.rating.average;
          return b.rating.count - a.rating.count;
        }
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
  }, [db, selectedCategory, activeProvince, activeCity, query, locationFilter, referencePoint, todayIranDayIndex, sortBy]);

  const selectedItem = items.find((i) => i.tenant.id === selectedTenantId) ?? null;

  const mapCenter: GeoPoint = useMemo(() => {
    if (selectedItem) {
      return {
        lat: selectedItem.tenant.lat as number,
        lng: selectedItem.tenant.lng as number,
      };
    }
    if (referencePoint) return referencePoint;
    if (items.length === 1) {
      return { lat: items[0].tenant.lat as number, lng: items[0].tenant.lng as number };
    }
    return DEFAULT_IRAN_CENTER;
  }, [selectedItem, referencePoint, items]);

  const mapZoom = useMemo(() => {
    if (selectedItem) return 14;
    if (userCoords) return 12;
    if (locationFilter?.center) return 12;
    if (activeCity) return 11;
    if (items.length === 1) return 13;
    return 5;
  }, [selectedItem, userCoords, locationFilter, activeCity, items.length]);

  const mapsApiKey = getPublicGoogleMapsApiKey();
  const hasMapQuotaIssue = quotaExceeded || Boolean(mapErrorState?.isQuota);
  const hasMapLoadIssue = Boolean(mapErrorState) || quotaExceeded;
  const canUseGoogleMap = Boolean(mapsApiKey) && !hasMapLoadIssue;

  const handleGoogleMapError = (error: unknown) => {
    const result = reportGoogleMapsError('NearbyMapSection', error);
    setMapErrorState(result);
  };

  const handleRetryMap = () => {
    setMapErrorState(null);
    setMapAttempt((prev) => prev + 1);
    onRetryMap?.();
  };

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedProvince !== 'all' ? 1 : 0) +
    (selectedCity !== 'all' ? 1 : 0) +
    (sortBy !== 'distance' ? 1 : 0) +
    (locationFilter ? 1 : 0) +
    (userCoords ? 1 : 0);

  const hasFilters = Boolean(query.trim() || activeFilterCount > 0);

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedProvince('all');
    setSelectedCity('all');
    setSortBy('distance');
    setUserCoords(null);
    setSelectedTenantId(null);
    setGpsMessage('');
    onClearLocationFilter();
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsMessage('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.');
      return;
    }
    setGpsMessage('در حال دریافت موقعیت شما...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedProvince('all');
        setSelectedCity('all');
        setSelectedTenantId(null);
        setGpsMessage('نزدیک‌ترین کسب‌وکارها به موقعیت شما مرتب شدند.');
      },
      () => {
        setGpsMessage('امکان دریافت موقعیت وجود نداشت؛ محدوده را از فیلترها انتخاب کنید.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const renderFallbackMap = (list: { tenant: Tenant; distanceKm: number | null }[]) => (
    <div className="w-full h-full bg-slate-100 dark:bg-slate-950 relative overflow-hidden pt-24 pb-4 px-4 flex flex-col justify-between">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35 dark:opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(100,116,139,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.28) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative flex flex-wrap gap-2 my-auto justify-center max-h-[210px] overflow-y-auto kk-scrollbar-none">
        {list.map(({ tenant, distanceKm }) => {
          const active = selectedTenantId === tenant.id;
          return (
            <button
              key={tenant.id}
              type="button"
              onClick={() => setSelectedTenantId(tenant.id)}
              className={`rounded-xl border px-3 py-2 text-right transition-all cursor-pointer ${
                active
                  ? 'border-teal-700 dark:border-teal-400 bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 shadow-lg'
                  : 'border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100'
              }`}
            >
              <div className="text-xs font-bold">{tenant.name}</div>
              <div className="text-[11px] opacity-80 tabular-nums">
                {tenant.city}، {tenant.neighborhood}
                {distanceKm !== null ? ` · ${formatDistancePersian(distanceKm)}` : ''}
              </div>
            </button>
          );
        })}
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Navigation className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0" />
            <span>
              {hasMapLoadIssue
                ? (mapErrorState?.message ??
                  (hasMapQuotaIssue
                    ? 'سهمیه نقشه گوگل تکمیل شده است؛ نمایش جایگزین فعال شد.'
                    : 'خطا در بارگذاری نقشه گوگل؛ نمایش جایگزین فعال شد.'))
                : 'روی پین یا کارت کسب‌وکار کلیک کنید'}
            </span>
          </span>
          {Boolean(mapsApiKey) && hasMapLoadIssue && (
            <button
              type="button"
              onClick={handleRetryMap}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-700/35 dark:border-teal-400/40 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>تلاش مجدد نقشه</span>
            </button>
          )}
        </div>
        <span className="tabular-nums font-bold shrink-0">{toPersianDigits(list.length)} مورد</span>
      </div>
    </div>
  );

  return (
    <section id="kk-nearby-map" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
      <div className="kk-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 w-full flex-1 min-w-0 lg:max-w-4xl">
          <MapPin className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-1 sm:mt-0" aria-hidden="true" />
          <div className="space-y-0.5 w-full min-w-0">
            <h2 className="w-full text-lg sm:text-xl lg:text-[1.45rem] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
              {title || 'جستجو و لیست کسب‌وکارها روی نقشه'}
            </h2>
            <p className="w-full text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300">
              {subtitle ||
                'بر اساس نوع کسب‌وکار، نام، خدمت، استان یا شهر جستجو کن تا لیست و نزدیک‌ترین پین‌های نقشه هم‌زمان به‌روز شوند.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
          <span className="text-xs font-bold tabular-nums text-teal-800 dark:text-teal-300">
            {toPersianDigits(items.length)} نتیجه فعال
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-50/75 dark:bg-rose-950/35 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>پاک کردن</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Single Box: Map & Business List separated cleanly with crisp hairlines (zero repeated floating cards) */}
      <div className="kk-surface rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Map Column (order-1 on mobile so user interacts with map + overlaid search immediately) */}
        <div className="order-1 lg:order-2 lg:col-span-7 relative h-[360px] sm:h-[420px] lg:h-[500px] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800">
          {/* Compact Overlaid Search + Packaged Filter Popup Trigger */}
          <div className="absolute top-3 right-3 left-3 z-20 pointer-events-none space-y-2">
            <div className="pointer-events-auto rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 flex items-center gap-1.5 shadow-sm">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-teal-700 dark:text-teal-300 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-700/60 dark:focus:ring-teal-400/60"
                />
              </div>

              <button
                type="button"
                onClick={handleLocateMe}
                title="نزدیک‌ترین به من"
                aria-label="نزدیک‌ترین به من"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <LocateFixed className="w-4 h-4 text-teal-700 dark:text-teal-300" />
              </button>

              <button
                type="button"
                onClick={() => {
                  playUiSound('open');
                  setFilterPopupOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>فیلترها</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-white/25 dark:bg-slate-950/20 text-[10px] font-black tabular-nums">
                    {toPersianDigits(activeFilterCount)}
                  </span>
                )}
              </button>
            </div>

            {(locationFilter?.label || gpsMessage || selectedCategory !== 'all' || selectedCity !== 'all') && (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-200 cursor-pointer shadow-xs"
                  >
                    <span>{activeCategories.find((c) => c.id === selectedCategory)?.name}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {(locationFilter?.label || selectedCity !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCity('all');
                      onClearLocationFilter();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 cursor-pointer shadow-xs"
                  >
                    <MapPin className="w-3 h-3 text-teal-700 dark:text-teal-300" />
                    <span>{locationFilter?.label || selectedCity}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {gpsMessage && (
                  <span className="rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-200 shadow-xs">
                    {gpsMessage}
                  </span>
                )}
              </div>
            )}
          </div>

          {canUseGoogleMap ? (
            <APIProvider
              key={mapAttempt}
              apiKey={mapsApiKey}
              libraries={['marker']}
              language="fa"
              region="IR"
              onError={handleGoogleMapError}
            >
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={mapCenter}
                center={mapCenter}
                zoom={mapZoom}
                gestureHandling="greedy"
                disableDefaultUI={false}
                style={{ width: '100%', height: '100%' }}
              >
                {userCoords && (
                  <AdvancedMarker position={userCoords} title="موقعیت شما">
                    <div className="relative flex items-center justify-center">
                      <span
                        aria-hidden="true"
                        className="absolute w-11 h-11 rounded-full border-2 border-teal-600/70 bg-teal-500/20 kk-radar-pulse pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute w-11 h-11 rounded-full border border-teal-500/60 bg-teal-400/15 kk-radar-pulse-delay pointer-events-none"
                      />
                      <Pin background="#0f766e" borderColor="#ffffff" glyphColor="#ffffff" scale={1.1} />
                    </div>
                  </AdvancedMarker>
                )}

                {items.map(({ tenant }) => {
                  const active = tenant.id === selectedTenantId;
                  return (
                    <AdvancedMarker
                      key={tenant.id}
                      position={{ lat: tenant.lat as number, lng: tenant.lng as number }}
                      title={tenant.name}
                      onClick={() => setSelectedTenantId(tenant.id)}
                    >
                      <div className="relative flex items-center justify-center">
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute w-12 h-12 rounded-full border-2 border-teal-600/75 bg-teal-500/15 kk-radar-pulse pointer-events-none"
                          />
                        )}
                        <Pin
                          background={active ? '#0f766e' : '#0f172a'}
                          borderColor="#ffffff"
                          glyphColor="#ffffff"
                          scale={active ? 1.2 : 0.95}
                        />
                      </div>
                    </AdvancedMarker>
                  );
                })}

                {selectedItem && (
                  <InfoWindow
                    position={{
                      lat: selectedItem.tenant.lat as number,
                      lng: selectedItem.tenant.lng as number,
                    }}
                    onCloseClick={() => setSelectedTenantId(null)}
                  >
                    <div dir="rtl" className="p-0.5 space-y-1.5 text-slate-900 min-w-[200px] max-w-[220px]">
                      {(selectedItem.tenant.coverImage || selectedItem.tenant.logoImage) && (
                        <div className="w-full h-24 rounded-lg overflow-hidden bg-slate-100">
                          <SafeImage
                            src={selectedItem.tenant.coverImage || selectedItem.tenant.logoImage || ''}
                            alt={`تصویر ${selectedItem.tenant.name}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="text-xs font-extrabold">{selectedItem.tenant.name}</div>
                      <div className="text-[11px] text-slate-600">
                        {selectedItem.category?.name} · {selectedItem.tenant.neighborhood}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenTenant(selectedItem.tenant.slug)}
                        style={{ color: '#0f766e' }}
                        className="text-[11px] font-bold hover:underline cursor-pointer"
                      >
                        مشاهده صفحه و رزرو نوبت
                      </button>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          ) : (
            renderFallbackMap(items)
          )}
        </div>

        {/* Business List Column inside same box: photographic cover cards with high-contrast scrims */}
        <div className="order-2 lg:order-1 lg:col-span-5 flex flex-row lg:flex-col overflow-x-auto lg:overflow-y-auto kk-scrollbar-none snap-x snap-mandatory lg:max-h-[500px] gap-2.5 lg:gap-0 p-2.5 lg:p-2 lg:space-y-2 bg-slate-50/75 dark:bg-slate-950/60">
          {items.length === 0 ? (
            <div className="w-full p-8 text-center space-y-3 my-auto">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                در این محدوده کسب‌وکاری پیدا نشد
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                فیلترها یا عبارت جستجو را تغییر دهید تا نتایج نزدیک‌تر نمایش داده شوند.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                نمایش همه کسب‌وکارها
              </button>
            </div>
          ) : (
            items.map(({ tenant, category, serviceCount, distanceKm, rating, hoursLabel }) => {
              const isSelected = selectedTenantId === tenant.id;
              const coverSrc = tenant.coverImage || tenant.logoImage || '';

              return (
                <article
                  key={tenant.id}
                  onClick={() => setSelectedTenantId(tenant.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedTenantId(tenant.id);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-xl shrink-0 snap-start w-[268px] sm:w-[292px] lg:w-full min-h-[144px] lg:min-h-[132px] p-3.5 text-right cursor-pointer flex flex-col justify-between bg-slate-900 transition-transform active:scale-[0.99] ${
                    isSelected
                      ? 'ring-2 ring-teal-500 dark:ring-blue-400 shadow-md'
                      : 'hover:ring-1 hover:ring-teal-400/70'
                  }`}
                >
                  {coverSrc && (
                    <SafeImage
                      src={coverSrc}
                      alt={`تصویر ${tenant.name}`}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 transition-opacity duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-t from-slate-950/94 via-slate-950/70 to-teal-950/48'
                        : 'bg-gradient-to-t from-slate-950/92 via-slate-950/66 to-slate-950/32'
                    }`}
                  />

                  <div className="relative flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                      <span className="text-teal-200">{category?.name ?? 'خدمات'}</span>
                      {distanceKm !== null && (
                        <span className="text-white/85 tabular-nums whitespace-nowrap">
                          · {formatDistancePersian(distanceKm)}
                        </span>
                      )}
                    </div>
                    {rating.count > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 tabular-nums shrink-0 drop-shadow-xs">
                        <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                        <span>{toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))}</span>
                      </span>
                    )}
                  </div>

                  <div className="relative space-y-1.5 pt-4">
                    <div>
                      <h3 className="text-sm sm:text-[15px] font-black text-white leading-snug break-words drop-shadow-xs">
                        {tenant.name}
                      </h3>
                      <p className="text-[11px] text-white/85 leading-snug break-words">
                        {tenant.city}، {tenant.neighborhood}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-white/15">
                      <span className="inline-flex items-center gap-1 text-white/85 tabular-nums min-w-0">
                        <Clock className="w-3 h-3 shrink-0 text-teal-300" />
                        <span>{hoursLabel}</span>
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTenant(tenant.slug);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-teal-200 hover:text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                      >
                        <span>مشاهده ({toPersianDigits(serviceCount)})</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Packaged Filter Settings Popup Modal */}
      {filterPopupOpen && (
        <div
          className="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="تنظیمات جستجو و فیلتر نقشه"
          onClick={() => {
            playUiSound('close');
            setFilterPopupOpen(false);
          }}
        >
          <div
            className="relative kk-modal-pop kk-surface-elevated kk-popup-halo kk-popup-inner-stagger w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 space-y-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="kk-popup-aura-ring" />
            <div className="flex items-center justify-between border-b border-slate-300/70 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  تنظیمات جستجو و موقعیت
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playUiSound('close');
                  setFilterPopupOpen(false);
                }}
                aria-label="بستن تنظیمات فیلتر"
                className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  نوع کسب‌وکار
                </span>
                <SmartSelect
                  compact
                  value={selectedCategory}
                  title="انتخاب نوع کسب‌وکار"
                  searchable
                  onChange={(val) => {
                    setSelectedCategory(val);
                    setSelectedTenantId(null);
                  }}
                  options={[
                    { value: 'all', label: 'همه کسب‌وکارها' },
                    ...activeCategories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                    })),
                  ]}
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  مرتب‌سازی نتایج
                </span>
                <SmartSelect
                  compact
                  value={sortBy}
                  title="مرتب‌سازی نتایج نقشه"
                  onChange={(val) => setSortBy(val as 'distance' | 'rating')}
                  options={[
                    { value: 'distance', label: 'نزدیک‌ترین فاصله' },
                    { value: 'rating', label: 'بیشترین امتیاز' },
                  ]}
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">استان</span>
                <SmartSelect
                  compact
                  value={selectedProvince}
                  title="انتخاب استان"
                  searchable
                  onChange={(val) => {
                    setSelectedProvince(val);
                    setSelectedCity('all');
                    if (locationFilter) onClearLocationFilter();
                  }}
                  options={[
                    { value: 'all', label: 'همه استان‌ها' },
                    ...provinceNames.map((prov) => ({
                      value: prov,
                      label: prov,
                    })),
                  ]}
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">شهر</span>
                <SmartSelect
                  compact
                  value={selectedCity}
                  title="انتخاب شهر"
                  searchable
                  onChange={(val) => {
                    setSelectedCity(val);
                    if (locationFilter) onClearLocationFilter();
                  }}
                  options={[
                    { value: 'all', label: 'همه شهرها' },
                    ...cityOptions.map((city) => ({
                      value: city,
                      label: city,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleLocateMe();
                  setFilterPopupOpen(false);
                }}
                className="kk-box-sub rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700/60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                <span>نزدیک‌ترین به من</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterPopupOpen(false);
                  onOpenLocationModal();
                }}
                className="kk-box-sub rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700/60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                <span>انتخاب روی نقشه / آدرس</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-300/70 dark:border-slate-700 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
              >
                بازنشانی فیلترها
              </button>
              <button
                type="button"
                onClick={() => setFilterPopupOpen(false)}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
              >
                نمایش {toPersianDigits(items.length)} نتیجه
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
