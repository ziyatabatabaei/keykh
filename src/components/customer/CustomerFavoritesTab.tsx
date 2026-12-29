import { memo, useMemo, useState } from 'react';
import { ExternalLink, Heart, MapPin, Search, X } from 'lucide-react';
import { BusinessCategory, Tenant } from '@/src/types/contracts';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { hexToRgba, resolveTenantAccentHex } from '@/src/lib/categoryDecor';

function FavoriteTenantThumb({
  tenant,
  accentHex,
}: {
  tenant: Tenant;
  accentHex: string;
}) {
  const imgSrc = tenant.logoImage && isSafeImageSrc(tenant.logoImage)
    ? tenant.logoImage
    : tenant.coverImage && isSafeImageSrc(tenant.coverImage)
      ? tenant.coverImage
      : '';

  if (imgSrc) {
    return (
      <div className="w-11 h-11 rounded-full shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        <SafeImage src={imgSrc} alt={tenant.name} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-extrabold text-xs border"
      style={{
        backgroundColor: hexToRgba(accentHex, 0.14),
        borderColor: hexToRgba(accentHex, 0.35),
        color: accentHex,
      }}
    >
      {(tenant.logoText || tenant.name.slice(0, 2) || 'ک').slice(0, 2)}
    </div>
  );
}

export interface QuickAccessTenantEntry {
  tenant: Tenant;
  isFavorite: boolean;
}

export interface CustomerFavoritesTabProps {
  quickAccessTenants: QuickAccessTenantEntry[];
  categories: BusinessCategory[];
  favoriteIds: Set<string>;
  onOpenTenant: (slug: string) => void;
  onToggleFavoriteTenant?: (tenantId: string) => void;
}

export const CustomerFavoritesTab = memo(function CustomerFavoritesTab({
  quickAccessTenants,
  categories,
  favoriteIds,
  onOpenTenant,
  onToggleFavoriteTenant,
}: CustomerFavoritesTabProps) {
  const [quickFavSearch, setQuickFavSearch] = useState('');

  const categoryById = useMemo(() => {
    const map = new Map<string, BusinessCategory>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const filteredQuickAccess = useMemo(() => {
    const qFav = quickFavSearch.trim().toLowerCase();
    if (!qFav) return quickAccessTenants;
    return quickAccessTenants.filter(({ tenant: t }) => {
      const catName = categoryById.get(t.categoryId)?.name ?? '';
      return (
        t.name.toLowerCase().includes(qFav) ||
        t.city.toLowerCase().includes(qFav) ||
        (t.neighborhood ?? '').toLowerCase().includes(qFav) ||
        catName.toLowerCase().includes(qFav)
      );
    });
  }, [quickAccessTenants, quickFavSearch, categoryById]);

  if (quickAccessTenants.length === 0) {
    return (
      <section
        id="kk-customer-favorites"
        className="kk-surface rounded-2xl p-10 text-center space-y-2 kk-tab-panel-enter"
      >
        <Heart className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
          هنوز کسب‌وکار محبوبی نشان نکرده‌اید
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          با زدن آیکون قلب در صفحه هر کسب‌وکار، آن مجموعه برای رزرو سریع اینجا اضافه می‌شود.
        </p>
      </section>
    );
  }

  return (
    <section
      id="kk-customer-favorites"
      className="space-y-3 scroll-mt-36 lg:scroll-mt-24 kk-tab-panel-enter"
      aria-label="کسب‌وکارهای سریع و محبوب من"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50">
            کسب‌وکارهای سریع و محبوب من
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مجموعه‌های نشان‌شده و نوبت‌های قبلی شما برای دسترسی یک‌لمسی و رزرو سریع در موبایل
          </p>
        </div>
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={quickFavSearch}
            onChange={(e) => setQuickFavSearch(e.target.value)}
            aria-label="جستجو در کسب‌وکارهای سریع و محبوب من"
            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-8 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
          />
          {quickFavSearch && (
            <button
              type="button"
              onClick={() => setQuickFavSearch('')}
              aria-label="پاک کردن جستجو"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredQuickAccess.length === 0 ? (
        <div className="kk-surface rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            کسب‌وکار محبوبی با عبارت «{quickFavSearch}» یافت نشد.
          </p>
          <button
            type="button"
            onClick={() => setQuickFavSearch('')}
            className="text-xs font-bold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
          >
            نمایش همه کسب‌وکارهای سریع
          </button>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 kk-scrollbar-none sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
          {filteredQuickAccess.map(({ tenant: t, isFavorite }) => {
            const cat = categoryById.get(t.categoryId);
            const accentHex = resolveTenantAccentHex(
              t.accentOverride,
              t.themePresetOverride,
              cat?.themePreset,
            );
            const isFav = favoriteIds.has(t.id) || isFavorite;
            return (
              <article
                key={`quick-${t.id}`}
                className="kk-surface rounded-2xl p-3.5 sm:p-4 min-w-[245px] sm:min-w-0 snap-start flex flex-col justify-between gap-3 shrink-0"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FavoriteTenantThumb tenant={t} accentHex={accentHex} />
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                        {t.name}
                      </h3>
                      <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1 break-words">
                        <span>{cat?.name ?? 'کسب‌وکار'}</span>
                        <span aria-hidden="true">·</span>
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{t.city}</span>
                      </p>
                    </div>
                  </div>
                  {onToggleFavoriteTenant && (
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteTenant(t.id)}
                      aria-label={isFav ? `حذف ${t.name} از علاقه‌مندی‌ها` : `افزودن ${t.name} به علاقه‌مندی‌ها`}
                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-slate-200 dark:border-slate-700 hover:border-rose-400 cursor-pointer shrink-0"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTenant(t.slug)}
                  className="w-full min-h-[38px] rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: accentHex }}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>رزرو سریع / مشاهده صفحه</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
});
