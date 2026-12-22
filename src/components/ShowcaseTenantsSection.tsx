import { useMemo } from 'react';
import { ArrowLeft, LayoutTemplate, Star } from 'lucide-react';
import { KeyKhalieDatabase } from '@/src/types/contracts';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { toPersianDigits } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { SafeImage } from './SafeImage';

interface ShowcaseTenantsSectionProps {
  db: KeyKhalieDatabase;
  title?: string;
  subtitle?: string;
  onOpenTenant: (slug: string) => void;
  onRegisterBusiness: () => void;
}

/**
 * Compact boxed portfolio preview of the newest active business pages in minimalist Teal/Slate palette.
 */
export function ShowcaseTenantsSection({
  db,
  title,
  subtitle,
  onOpenTenant,
  onRegisterBusiness,
}: ShowcaseTenantsSectionProps) {
  const featured = useMemo(() => {
    return db.tenants
      .map((tenant, index) => ({ tenant, index, ts: Date.parse(tenant.createdAt || '') }))
      .filter(({ tenant }) => tenant.isActive)
      .sort((a, b) => {
        const aTime = Number.isFinite(a.ts) ? a.ts : 0;
        const bTime = Number.isFinite(b.ts) ? b.ts : 0;
        if (bTime !== aTime) return bTime - aTime;
        return b.index - a.index;
      })
      .slice(0, 3)
      .map(({ tenant }) => tenant);
  }, [db.tenants]);

  if (featured.length === 0) return null;
  const style = TOPIC_STYLES.teal;

  return (
    <section
      id="kk-showcase-tenants"
      aria-labelledby="kk-showcase-tenants-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4"
    >
      <div className="kk-reveal kk-surface rounded-2xl px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBox}`}
            aria-hidden="true"
          >
            <LayoutTemplate className="w-5 h-5" />
          </span>
          <div className="space-y-0.5">
            <h2
              id="kk-showcase-tenants-heading"
              className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50"
            >
              {title || 'جدیدترین کسب‌وکارها و نمونه صفحات'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {subtitle ||
                'ببین هر مجموعه روی آدرس اختصاصی خودش چطور خدمات، تعرفه‌ها و تقویم رزرو را نمایش می‌دهد.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRegisterBusiness}
          className="kk-btn-sweep kk-tactile self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 hover:border-teal-700/60 dark:hover:border-teal-400/60 cursor-pointer whitespace-nowrap min-h-[40px]"
        >
          <span>ساخت صفحه اختصاصی شما</span>
          <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {featured.map((tenant, idx) => {
          const cat = db.categories.find((c) => c.id === tenant.categoryId);
          const rating = getTenantRatingSummary(db.reviews, tenant.id);
          const svcCount = db.services.filter((s) => s.tenantId === tenant.id && s.isActive).length;

          return (
            <article
              key={tenant.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenTenant(tenant.slug)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenTenant(tenant.slug);
                }
              }}
              className={`kk-card-interactive kk-photo-card group rounded-2xl overflow-hidden cursor-pointer flex flex-col ${style.cardBorder}`}
            >
              <div className="relative h-40 w-full overflow-hidden bg-slate-200 dark:bg-slate-800 border-b border-slate-300/70 dark:border-slate-700/80">
                <SafeImage
                  src={tenant.coverImage}
                  alt={`نمونه صفحه ${tenant.name}`}
                  className="w-full h-full object-cover"
                  grayscaleHover
                  fallbackLabel={tenant.name}
                />
                {idx === 0 && (
                  <span className="absolute top-2.5 right-2.5 rounded-lg bg-teal-700/95 dark:bg-blue-500/95 text-white dark:text-slate-950 px-2 py-0.5 text-[10px] font-bold shadow-sm">
                    جدید
                  </span>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent px-4 pt-8 pb-2.5 flex items-center justify-between text-[11px] text-white/95">
                  <span className="font-mono-num opacity-95">/business/{tenant.slug}</span>
                  {rating.count > 0 && (
                    <span className="inline-flex items-center gap-1 font-bold tabular-nums text-amber-300">
                      <Star className="w-3 h-3 fill-amber-300" />
                      <span>{toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${style.numberBox}`}>
                      {cat?.name ?? 'خدمات'}
                    </span>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {tenant.city}، {tenant.neighborhood}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    {tenant.name}
                  </h3>
                </div>

                <div className="pt-2.5 border-t border-slate-300/60 dark:border-slate-700/70 flex items-center justify-between text-xs">
                  <span className="kk-box-sub px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {toPersianDigits(svcCount)} خدمت فعال
                  </span>
                  <span className={`inline-flex items-center gap-1 font-bold ${style.text}`}>
                    <span>مشاهده زنده</span>
                    <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
