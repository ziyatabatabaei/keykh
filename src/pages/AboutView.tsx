import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Compass,
  MapPin,
  Quote,
  Sparkles,
  Star,
  Store,
} from 'lucide-react';
import {
  AboutPageConfig,
  BusinessCategory,
  ManagerTestimonial,
  ReviewItem,
  Tenant,
} from '@/src/types/contracts';
import { DEFAULT_ABOUT_PAGE_CONFIG, PLATFORM_FEATURE_TABS } from '@/src/data/landingContent';
import { SafeImage } from '@/src/components/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';

interface AboutViewProps {
  aboutConfig?: AboutPageConfig;
  tenants: Tenant[];
  categories: BusinessCategory[];
  reviews: ReviewItem[];
  testimonials: ManagerTestimonial[];
  onOpenTenant: (slug: string) => void;
  onViewBusinesses: () => void;
  onRegisterBusiness: () => void;
  onContactUs: () => void;
}

export function AboutView({
  aboutConfig,
  tenants,
  categories,
  reviews,
  testimonials,
  onOpenTenant,
  onViewBusinesses,
  onRegisterBusiness,
  onContactUs,
}: AboutViewProps) {
  const cfg = aboutConfig ?? DEFAULT_ABOUT_PAGE_CONFIG;
  const activeTenants = tenants.filter((t) => t.isActive).slice(0, 6);
  const activeCategories = categories.filter((c) => c.isActive);
  const visibleFeatures = PLATFORM_FEATURE_TABS.filter((f) => f.enabled);
  const visibleTestimonials = testimonials.filter((t) => t.enabled);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Section 1: Minimalist Editorial Story + Architectural Stats Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 kk-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{cfg.kicker}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 dark:text-slate-50 leading-tight">
              {cfg.title}
            </h1>

            <p className="text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300">
              {cfg.lead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onViewBusinesses}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>مشاهده کسب‌وکارها</span>
            </button>
            <button
              type="button"
              onClick={onRegisterBusiness}
              className="kk-box-sub inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 hover:border-teal-700/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 text-teal-700 dark:text-teal-300" />
              <span>ثبت کسب‌وکار من</span>
            </button>
            <button
              type="button"
              onClick={onContactUs}
              className="kk-box-sub inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 transition-colors cursor-pointer"
            >
              <span>تماس با ما</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 kk-surface rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.storyHeading}
            </h2>
            <div className="space-y-3">
              {cfg.storyParagraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="text-xs sm:text-[13px] leading-6 text-slate-700 dark:text-slate-300"
                >
                  {para}
                </p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-center">
              <div className="text-lg font-extrabold font-mono-num text-teal-700 dark:text-teal-300">
                {toPersianDigits(activeTenants.length || tenants.length)}+
              </div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                مجموعه فعال
              </div>
            </div>
            <div className="text-center border-x border-slate-200 dark:border-slate-800">
              <div className="text-lg font-extrabold font-mono-num text-slate-900 dark:text-slate-50">
                {toPersianDigits(activeCategories.length)}
              </div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                صنف تخصصی
              </div>
            </div>
            <div className="text-center">
              <div className="text-lg font-extrabold font-mono-num text-teal-700 dark:text-teal-300">
                ۲۴/۷
              </div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                رزرو آنلاین
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Key Platform Features — Structured Minimalist Numbered Cards */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.featuresHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {cfg.featuresSubtitle}
            </p>
          </div>
          <span className="text-xs font-bold text-teal-700 dark:text-teal-300 self-start sm:self-auto tabular-nums">
            {toPersianDigits(visibleFeatures.length)} قابلیت یکپارچه
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleFeatures.map((feat) => (
            <article
              key={feat.id}
              className="kk-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-teal-700/50 dark:hover:border-teal-400/55"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-black font-mono-num text-teal-700 dark:text-teal-300">
                    {feat.orderLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {feat.shortSubtitle}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-[13px] leading-6 text-slate-700 dark:text-slate-300">
                  {feat.description}
                </p>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                {feat.highlights.map((h) => (
                  <div
                    key={h}
                    className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3: Active Businesses Showcase — Clean Horizontal/Grid Cards */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.businessesHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {cfg.businessesSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onViewBusinesses}
            className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-teal-800 dark:text-teal-200 hover:border-teal-700/60 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>مشاهده همه کسب‌وکارها</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeTenants.map((tenant) => {
            const cat = categories.find((c) => c.id === tenant.categoryId);
            const tReviews = reviews.filter((r) => r.tenantId === tenant.id);
            const avg =
              tReviews.length > 0
                ? (tReviews.reduce((acc, r) => acc + r.rating, 0) / tReviews.length).toFixed(1)
                : null;

            return (
              <div
                key={tenant.id}
                className="kk-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40 w-full overflow-hidden border-b border-slate-300/70 dark:border-slate-700/70">
                    <SafeImage
                      src={tenant.coverImage}
                      alt={`نمای کسب‌وکار ${tenant.name} در ${tenant.city}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between gap-2 text-white text-[11px] font-bold">
                      <span>{cat?.name ?? 'خدمات'}</span>
                      {avg && (
                        <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{toPersianDigits(avg)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {tenant.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-5">
                      {tenant.tagline}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                    <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0" />
                    <span className="truncate">
                      {tenant.city} · {tenant.neighborhood}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenTenant(tenant.slug)}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    <span>صفحه رزرو</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Business Managers' Testimonials — Minimalist Quote Cards with Gold Stars */}
      {visibleTestimonials.length > 0 && (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.testimonialsHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {cfg.testimonialsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleTestimonials.map((item) => {
              const matchedTenant = tenants.find(
                (t) =>
                  item.businessName.includes(t.name) ||
                  t.name.includes(item.businessName),
              );
              const avatarSrc = matchedTenant?.logoImage || matchedTenant?.coverImage || '';
              return (
                <article
                  key={item.id}
                  className="kk-surface rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                        <Quote className="w-4 h-4" />
                      </span>
                      <div className="inline-flex items-center gap-0.5">
                        {Array.from({ length: Math.max(1, Math.min(5, item.rating)) }).map((_, sIdx) => (
                          <Star
                            key={sIdx}
                            className="w-3.5 h-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] leading-6 text-slate-700 dark:text-slate-200">
                      «{item.quote}»
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {avatarSrc ? (
                        <SafeImage
                          src={avatarSrc}
                          alt={item.managerName}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-9 h-9 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 text-xs font-extrabold flex items-center justify-center shrink-0"
                        >
                          {item.managerName.trim().slice(0, 1) || 'م'}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {item.managerName}
                        </div>
                        <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 truncate">
                          {item.businessName}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {item.city}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
