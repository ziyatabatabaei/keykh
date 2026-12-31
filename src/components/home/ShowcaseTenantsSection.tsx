import { useMemo } from 'react';
import { ArrowLeft, BadgeCheck, Flame, Heart, Star } from 'lucide-react';
import { KeyKhalieDatabase } from '@/src/types/contracts';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { toPersianDigits } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { SafeImage } from '../ui/SafeImage';
import { useDesktopTilt } from '../ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface ShowcaseTenantsSectionProps {
  db: KeyKhalieDatabase;
  title?: string;
  subtitle?: string;
  onOpenTenant: (slug: string) => void;
  onRegisterBusiness: () => void;
}

/**
 * Ranks active businesses by popularity: weighted review rating, customer favorites,
 * platform verification badge, and completed booking activity.
 */
export function ShowcaseTenantsSection({
  db,
  title,
  subtitle,
  onOpenTenant,
  onRegisterBusiness,
}: ShowcaseTenantsSectionProps) {
  const featured = useMemo(() => {
    const favoriteCountByTenant = new Map<string, number>();
    for (const user of db.users) {
      for (const tid of user.favoriteTenantIds ?? []) {
        favoriteCountByTenant.set(tid, (favoriteCountByTenant.get(tid) ?? 0) + 1);
      }
    }
    const bookingCountByTenant = new Map<string, number>();
    for (const appt of db.appointments) {
      if (appt.status === 'cancelled') continue;
      bookingCountByTenant.set(appt.tenantId, (bookingCountByTenant.get(appt.tenantId) ?? 0) + 1);
    }

    return db.tenants
      .filter((tenant) => tenant.isActive)
      .map((tenant, index) => {
        const rating = getTenantRatingSummary(db.reviews, tenant.id);
        const favorites = favoriteCountByTenant.get(tenant.id) ?? 0;
        const bookings = bookingCountByTenant.get(tenant.id) ?? 0;
        const verifiedBoost = tenant.isVerifiedByAdmin ? 18 : 0;
        const ratingScore = rating.count > 0 ? rating.average * Math.min(rating.count, 10) * 2.4 : 0;
        const popularityScore = verifiedBoost + ratingScore + favorites * 6 + Math.min(bookings, 40) * 0.5;
        return {
          tenant,
          index,
          rating,
          favorites,
          popularityScore,
          ts: Date.parse(tenant.createdAt || '') || 0,
        };
      })
      .sort((a, b) => {
        if (b.popularityScore !== a.popularityScore) return b.popularityScore - a.popularityScore;
        if (b.rating.average !== a.rating.average) return b.rating.average - a.rating.average;
        if (b.favorites !== a.favorites) return b.favorites - a.favorites;
        if (b.ts !== a.ts) return b.ts - a.ts;
        return b.index - a.index;
      })
      .slice(0, 3);
  }, [db.tenants, db.reviews, db.users, db.appointments]);

  const cardTilt = useDesktopTilt({ maxTiltDeg: 3.1 });
  if (featured.length === 0) return null;
  const style = TOPIC_STYLES.teal;

  return (
    <section
      id="kk-showcase-tenants"
      aria-labelledby="kk-showcase-tenants-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5">
          <Flame className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-1 sm:mt-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h2
              id="kk-showcase-tenants-heading"
              className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50"
            >
              {title || 'کسب‌وکارهای محبوب'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {subtitle ||
                'مجموعه‌های پرتقاضا و تایید‌شده بر اساس امتیاز واقعی مشتریان، نشان‌دار بودن و تعداد انتخاب در محبوب‌ها.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRegisterBusiness}
          className="kk-btn-sweep kk-tactile self-start sm:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer whitespace-nowrap min-h-[36px]"
        >
          <span>کسب‌وکار شما هم اینجا باشد</span>
          <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
        </button>
      </div>

      <div
        data-swipe-ignore="true"
        className="flex gap-4 overflow-x-auto kk-scrollbar-none snap-x snap-mandatory -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3"
      >
        {featured.map(({ tenant, rating, favorites }, idx) => {
          const cat = db.categories.find((c) => c.id === tenant.categoryId);
          const svcCount = db.services.filter((s) => s.tenantId === tenant.id && s.isActive).length;

          return (
            <article
              key={tenant.id}
              role="button"
              tabIndex={0}
              aria-label={`مشاهده صفحه اختصاصی و رزرو نوبت در ${tenant.name}`}
              onPointerMove={cardTilt.onPointerMove}
              onPointerLeave={cardTilt.onPointerLeave}
              onClick={() => {
                playUiSound('tap');
                onOpenTenant(tenant.slug);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  playUiSound('tap');
                  onOpenTenant(tenant.slug);
                }
              }}
              className={`shrink-0 snap-start w-[82vw] md:w-auto kk-card-interactive kk-tilt-card kk-spotlight-card kk-photo-card group rounded-2xl overflow-hidden cursor-pointer flex flex-col ${style.cardBorder}`}
            >
              <div className="relative h-40 w-full overflow-hidden bg-slate-200 dark:bg-slate-800 border-b border-slate-300/70 dark:border-slate-700/80">
                <SafeImage
                  src={tenant.coverImage}
                  alt={`نمای محیط و خدمات ${tenant.name} در ${tenant.city}، ${tenant.neighborhood}`}
                  className="w-full h-full object-cover"
                  grayscaleHover
                  fallbackLabel={tenant.name}
                />
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  {idx === 0 && (
                    <span className="rounded-lg bg-teal-700/95 dark:bg-blue-500/95 text-white dark:text-slate-950 px-2 py-0.5 text-[10px] font-bold shadow-sm inline-flex items-center gap-1">
                      <Flame className="w-3 h-3" aria-hidden="true" />
                      <span>محبوب‌ترین</span>
                    </span>
                  )}
                  {tenant.isVerifiedByAdmin && (
                    <span
                      title="تایید‌شده توسط پلتفرم"
                      className="rounded-lg bg-emerald-700/95 text-white px-1.5 py-0.5 text-[10px] font-bold shadow-sm inline-flex items-center gap-0.5"
                    >
                      <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                      <span>تایید‌شده</span>
                    </span>
                  )}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent px-4 pt-8 pb-2.5 flex items-center justify-between text-[11px] text-white/95">
                  <span className="inline-flex items-center gap-2">
                    {favorites > 0 && (
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums text-rose-200">
                        <Heart className="w-3 h-3 fill-rose-400 text-rose-400" aria-hidden="true" />
                        <span>{toPersianDigits(favorites)}</span>
                      </span>
                    )}
                    {favorites === 0 && (
                      <span className="font-mono-num opacity-95">/business/{tenant.slug}</span>
                    )}
                  </span>
                  {rating.count > 0 && (
                    <span className="inline-flex items-center gap-1 font-bold tabular-nums text-amber-300">
                      <Star className="w-3 h-3 fill-amber-300" aria-hidden="true" />
                      <span>{toPersianDigits(rating.average.toFixed(1).replace('.', '٫'))}</span>
                      <span className="text-white/75 font-normal text-[10px]">
                        ({toPersianDigits(rating.count)})
                      </span>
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
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 break-words">
                    {tenant.name}
                  </h3>
                </div>

                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {toPersianDigits(svcCount)} خدمت فعال
                  </span>
                  <span className={`inline-flex items-center gap-1 font-bold ${style.text}`}>
                    <span>مشاهده و رزرو</span>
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
