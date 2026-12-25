import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BellRing,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  Compass,
  Handshake,
  KeyRound,
  LayoutGrid,
  Lock,
  MapPin,
  Quote,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Users,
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
import { SmoothAutoScroller } from '@/src/components/SmoothAutoScroller';
import { toPersianDigits } from '@/src/lib/booking';

function renderFeatureGlyph(index: number, className = 'w-5 h-5') {
  const icons = [
    <LayoutGrid key="i0" className={className} />,
    <Clock key="i1" className={className} />,
    <CalendarCheck key="i2" className={className} />,
    <Users key="i3" className={className} />,
    <BellRing key="i4" className={className} />,
    <MapPin key="i5" className={className} />,
    <Smartphone key="i6" className={className} />,
  ];
  return icons[index % icons.length] ?? <Sparkles className={className} />;
}

interface AboutViewProps {
  aboutConfig?: AboutPageConfig;
  tenants: Tenant[];
  categories: BusinessCategory[];
  reviews: ReviewItem[];
  appointmentsCount?: number;
  testimonials: ManagerTestimonial[];
  onOpenTenant: (slug: string) => void;
  onGoHome?: () => void;
  onViewBusinesses: () => void;
  onRegisterBusiness: () => void;
  onContactUs: () => void;
}

const ABOUT_FAQS = [
  {
    q: 'کی خالیه دقیقاً چه مشکلی را برای مشتریان و اصناف حل می‌کند؟',
    a: 'کی خالیه امکان مشاهده لحظه‌ای ساعت‌های خالی، تعرفه شفاف خدمات و رزرو آنلاین میز یا نوبت را بدون تماس تلفنی برای اصنافی مثل آرایشگاه، سالن زیبایی، کافه، رستوران، کلینیک و گیم‌نت فراهم می‌کند.',
  },
  {
    q: 'ثبت کسب‌وکار در کی خالیه چقدر زمان می‌برد؟',
    a: 'مدیر هر مجموعه در کمتر از چند دقیقه می‌تواند صفحه اختصاصی، ساعات کاری، خدمات و چیدمان فضا یا متخصص‌های خود را تعریف کرده و لینک رزرو آنلاین و کد QR اختصاصی دریافت کند.',
  },
  {
    q: 'آیا اطلاعات مشتریان هر کسب‌وکار محفوظ می‌ماند؟',
    a: 'بله. اطلاعات مشتریان و پرونده‌های CRM با تفکیک نقش‌محور تنها برای مدیر همان مجموعه قابل مشاهده است و گذرواژه‌ها به‌صورت هش‌شده نگهداری می‌شوند.',
  },
  {
    q: 'آیا استفاده از کی خالیه برای مشتریان هزینه‌ای دارد؟',
    a: 'خیر. جستجو روی نقشه، مقایسه تعرفه‌ها، مشاهده نظرات واقعی و ثبت نوبت یا رزرو برای مشتریان کاملاً رایگان است.',
  },
];

export function AboutView({
  aboutConfig,
  tenants,
  categories,
  reviews,
  appointmentsCount = 0,
  testimonials,
  onOpenTenant,
  onGoHome,
  onViewBusinesses,
  onRegisterBusiness,
  onContactUs,
}: AboutViewProps) {
  const cfg = aboutConfig ?? DEFAULT_ABOUT_PAGE_CONFIG;
  const allActiveTenants = tenants.filter((t) => t.isActive);
  const activeTenants = [...allActiveTenants]
    .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    .slice(0, 10);
  const activeCategories = categories.filter((c) => c.isActive);
  const activeCities = Array.from(
    new Set(allActiveTenants.map((t) => t.city.trim()).filter(Boolean)),
  ).map((city) => ({
    city,
    count: allActiveTenants.filter((t) => t.city.trim() === city).length,
  }));
  const visibleFeatures = PLATFORM_FEATURE_TABS.filter((f) => f.enabled);
  const visibleTestimonials = testimonials.filter((t) => t.enabled);
  const [activeMobileFeatureId, setActiveMobileFeatureId] = useState<string>(
    visibleFeatures[0]?.id ?? '',
  );
  const selectedMobileFeature =
    visibleFeatures.find((f) => f.id === activeMobileFeatureId) ?? visibleFeatures[0];

  const stats = [
    {
      value: toPersianDigits(allActiveTenants.length || tenants.length),
      label: 'مجموعه فعال',
      accent: true,
    },
    {
      value: toPersianDigits(activeCategories.length),
      label: 'صنف تخصصی',
      accent: false,
    },
    {
      value: toPersianDigits(appointmentsCount),
      label: 'رزرو و نوبت ثبت‌شده',
      accent: true,
    },
    {
      value: toPersianDigits(activeCities.length),
      label: 'شهر فعال',
      accent: false,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12 sm:space-y-16">
      {/* Semantic Breadcrumb for SEO & Navigation Clarity */}
      <nav aria-label="مسیر صفحه" className="text-xs text-slate-600 dark:text-slate-400">
        <ol className="flex items-center gap-1.5 flex-wrap">
          <li>
            {onGoHome ? (
              <button
                type="button"
                onClick={onGoHome}
                className="font-semibold hover:text-teal-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                خانه
              </button>
            ) : (
              <span className="font-semibold">خانه</span>
            )}
          </li>
          <li aria-hidden="true">
            <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
          </li>
          <li aria-current="page" className="font-bold text-slate-900 dark:text-slate-100">
            درباره کی خالیه
          </li>
        </ol>
      </nav>

      {/* 1. Editorial Hero Split (Proposition + Real Photography) */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center gap-5">
          <p className="text-xs sm:text-[13px] font-bold text-teal-700 dark:text-blue-400">
            {cfg.kicker}
          </p>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-950 dark:text-slate-50 leading-[1.22] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {cfg.title}
          </h1>

          <p className="text-sm sm:text-base leading-8 text-slate-700 dark:text-slate-300 kk-prose-justify">
            {cfg.lead}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onViewBusinesses}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>مشاهده کسب‌وکارها</span>
            </button>
            <button
              type="button"
              onClick={onRegisterBusiness}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 hover:border-teal-700/60 dark:hover:border-blue-400/60 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 text-teal-700 dark:text-blue-400" />
              <span>ثبت کسب‌وکار من</span>
            </button>
            <button
              type="button"
              onClick={onContactUs}
              className="min-h-[44px] inline-flex items-center gap-1 px-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              <span>تماس با ما</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <figure className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 min-h-[260px] lg:min-h-full">
          <SafeImage
            src="/images/hero-studio.webp"
            alt="فضای مدرن کسب‌وکار خدماتی متصل به سامانه نوبت‌دهی آنلاین کی خالیه"
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
          <figcaption className="absolute bottom-4 right-5 left-5 space-y-1 text-white">
            <div className="text-xs font-bold text-teal-200">
              آرایشگاه · سالن زیبایی · کافه و رستوران · کلینیک · گیم‌نت
            </div>
            <p className="text-sm sm:text-base font-extrabold leading-6">
              یک ویترین سریع و شفاف برای نمایش ساعت‌های خالی و رزرو بدون تماس
            </p>
          </figcaption>
        </figure>
      </header>

      {/* 2. Full-Width Live Metrics Strip (unboxed, hairline-separated) */}
      <section
        aria-label="آمار زنده پلتفرم کی خالیه"
        className="border-y border-slate-200 dark:border-slate-800 py-6 sm:py-7"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-4 lg:divide-x lg:divide-x-reverse lg:divide-slate-200 dark:lg:divide-slate-800">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center px-2 space-y-1">
              <div
                className={`text-2xl sm:text-3xl font-extrabold font-mono-num tabular-nums ${
                  stat.accent
                    ? 'text-teal-700 dark:text-blue-400'
                    : 'text-slate-950 dark:text-slate-50'
                }`}
              >
                {stat.value}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Mission Story & Team Pillars (Open Asymmetric Editorial Layout) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 dark:text-slate-50 leading-snug">
            {cfg.storyHeading}
          </h2>
          <div className="space-y-4 text-sm sm:text-[15px] leading-8 text-slate-700 dark:text-slate-300 kk-prose-justify">
            {cfg.storyParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
            <p>
              ایده کی خالیه از یک دغدغه واقعی در بازار خدماتی ایران شکل گرفت: تماس‌های بی‌پاسخ،
              دفترچه‌های کاغذی شلوغ و سردرگمی در پیدا کردن اولین زمان آزاد. ما ابزاری ساخته‌ایم که هم
              برای مشتری در گوشی موبایل سریع و روشن است و هم برای مدیر مجموعه بدون آموزش پیچیده کار
              می‌کند.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 kk-surface rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50">
                تیم و داستان شکل‌گیری
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                سه ستون اصلی در توسعه و پشتیبانی پلتفرم
              </p>
            </div>
          </div>

          <ol className="divide-y divide-slate-200 dark:divide-slate-800">
            {[
              {
                num: '۰۱',
                role: 'تیم محصول و تجربه کاربری',
                note: 'طراحی رزرو چندلمسی در موبایل، تفکیک اصطلاحات هر صنف و چیدمان دوبعدی میزها و متخصص‌ها.',
              },
              {
                num: '۰۲',
                role: 'تیم مهندسی و امنیت',
                note: 'ساخت تقویم ضدتداخل، سرعت بارگذاری بالا، رمزنگاری گذرواژه و کنترل دسترسی نقش‌محور.',
              },
              {
                num: '۰۳',
                role: 'تیم همراهی و پشتیبانی اصناف',
                note: 'راه‌اندازی سریع صفحه اختصاصی کسب‌وکارها، پاسخ‌گویی تیکتی و بهبود مستمر بر اساس بازخورد واقعی.',
              },
            ].map((member) => (
              <li key={member.role} className="py-4 first:pt-1 last:pb-0 flex items-start gap-3.5">
                <span className="font-mono-num text-xs font-black text-teal-700 dark:text-blue-400 pt-0.5 shrink-0">
                  {member.num}
                </span>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {member.role}
                  </h3>
                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-300 kk-prose-justify">
                    {member.note}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Key Platform Capabilities — Clean Vertical Accordion (Mobile) + Split Graphic Showcase (Desktop) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 dark:text-slate-50">
              {cfg.featuresHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              {cfg.featuresSubtitle}
            </p>
          </div>
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400 self-start sm:self-auto tabular-nums whitespace-nowrap">
            {toPersianDigits(visibleFeatures.length)} قابلیت یکپارچه
          </span>
        </div>

        {/* Mobile: Single-surface vertical expandable accordion (no awkward scrollbar, full readable titles) */}
        <div className="md:hidden kk-surface rounded-3xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800">
          {visibleFeatures.map((feat, idx) => {
            const expanded = selectedMobileFeature?.id === feat.id;
            return (
              <div key={`mob-feat-${feat.id}`} className="transition-colors">
                <button
                  type="button"
                  onClick={() =>
                    setActiveMobileFeatureId((prev) => (prev === feat.id ? '' : feat.id))
                  }
                  aria-expanded={expanded}
                  className={`w-full px-4 py-3.5 text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    expanded
                      ? 'bg-teal-50/75 dark:bg-teal-950/35'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        expanded
                          ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {renderFeatureGlyph(idx, 'w-5 h-5')}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-teal-700 dark:text-teal-400">
                        <span className="font-mono-num">{feat.orderLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {feat.shortSubtitle}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                        {feat.title}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-teal-700 dark:text-teal-400' : ''
                    }`}
                  />
                </button>

                {expanded && (
                  <div className="kk-tab-panel-enter px-4 pb-4 pt-1 bg-teal-50/35 dark:bg-teal-950/20 space-y-3">
                    <p className="text-xs leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify">
                      {feat.description}
                    </p>
                    <ul className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      {feat.highlights.map((h) => (
                        <li
                          key={h}
                          className="flex items-start gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop: Unified split master-detail graphic showcase */}
        <div className="hidden md:grid md:grid-cols-12 kk-surface rounded-3xl overflow-hidden">
          <div className="md:col-span-5 divide-y divide-slate-200/75 dark:divide-slate-800 border-l border-slate-200/80 dark:border-slate-800">
            {visibleFeatures.map((feat, idx) => {
              const active = (selectedMobileFeature ?? visibleFeatures[0])?.id === feat.id;
              return (
                <button
                  key={`desk-feat-${feat.id}`}
                  type="button"
                  onClick={() => setActiveMobileFeatureId(feat.id)}
                  className={`w-full px-5 py-3.5 text-right flex items-center gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-50/90 dark:bg-teal-950/40'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      active
                        ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {renderFeatureGlyph(idx, 'w-4 h-4')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                      <span className="font-mono-num text-teal-700 dark:text-teal-400">
                        {feat.orderLabel}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {feat.shortSubtitle}
                      </span>
                    </div>
                    <div
                      className={`text-sm font-extrabold leading-snug ${
                        active
                          ? 'text-teal-900 dark:text-teal-200'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {feat.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const activeFeat = selectedMobileFeature ?? visibleFeatures[0];
            if (!activeFeat) return null;
            const activeIdx = Math.max(0, visibleFeatures.findIndex((f) => f.id === activeFeat.id));
            return (
              <article
                key={`desk-panel-${activeFeat.id}`}
                className="kk-plan-card-enter md:col-span-7 relative overflow-hidden p-8 lg:p-10 flex flex-col justify-between gap-6 bg-gradient-to-bl from-teal-700/8 via-transparent to-transparent dark:from-teal-500/12"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-8 -left-8 opacity-[0.06] dark:opacity-[0.09] text-teal-900 dark:text-teal-200"
                >
                  {renderFeatureGlyph(activeIdx, 'w-48 h-48')}
                </span>

                <div className="relative z-10 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="w-12 h-12 rounded-2xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center shadow-sm shrink-0">
                      {renderFeatureGlyph(activeIdx, 'w-6 h-6')}
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-teal-700 dark:text-teal-400">
                        قابلیت {activeFeat.orderLabel} · {activeFeat.shortSubtitle}
                      </div>
                      <h3 className="text-xl lg:text-2xl font-black text-slate-950 dark:text-slate-50">
                        {activeFeat.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm lg:text-[15px] leading-8 text-slate-700 dark:text-slate-300 kk-prose-justify">
                    {activeFeat.description}
                  </p>
                </div>

                <ul className="relative z-10 space-y-2.5 pt-5 border-t border-slate-200/80 dark:border-slate-800">
                  {activeFeat.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100"
                    >
                      <span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })()}
        </div>
      </section>

      {/* 5. Latest Active Businesses Auto-Scrolling Showcase */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 dark:text-slate-50">
              آخرین کسب‌وکارها
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              جدیدترین مجموعه‌هایی که به جمع کسب‌وکارهای آنلاین کی خالیه پیوسته‌اند.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewBusinesses}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span>مشاهده همه کسب‌وکارها</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <SmoothAutoScroller ariaLabel="آخرین کسب‌وکارهای عضو کی خالیه" speedPxPerSec={38}>
          {activeTenants.map((tenant) => {
            const cat = categories.find((c) => c.id === tenant.categoryId);
            const tReviews = reviews.filter((r) => r.tenantId === tenant.id);
            const avg =
              tReviews.length > 0
                ? (tReviews.reduce((acc, r) => acc + r.rating, 0) / tReviews.length).toFixed(1)
                : null;

            return (
              <article
                key={tenant.id}
                className="kk-surface kk-card-interactive snap-start shrink-0 w-[275px] sm:w-[310px] rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden border-b border-slate-200/80 dark:border-slate-800">
                    <SafeImage
                      src={tenant.coverImage}
                      alt={`نمای کسب‌وکار ${tenant.name} در ${tenant.city}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                    <div className="absolute top-3 right-3 text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-teal-700/90 text-white backdrop-blur-xs">
                      {cat?.name ?? 'خدمات'}
                    </div>
                    <div className="absolute bottom-3 right-3.5 left-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/80 bg-slate-800 shrink-0 flex items-center justify-center text-xs font-extrabold">
                          {tenant.logoImage ? (
                            <SafeImage src={tenant.logoImage} alt="" className="w-full h-full object-cover" />
                          ) : (
                            tenant.logoText
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold truncate">{tenant.name}</h3>
                      </div>
                      {avg && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{toPersianDigits(avg)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-6">
                      {tenant.tagline}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-600 dark:text-slate-300 truncate">
                    <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span className="truncate">
                      {tenant.city} · {tenant.neighborhood}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenTenant(tenant.slug)}
                    className="inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    <span>صفحه رزرو</span>
                  </button>
                </div>
              </article>
            );
          })}
        </SmoothAutoScroller>
      </section>

      {/* 6. Manager Testimonials Auto-Scrolling Showcase */}
      {visibleTestimonials.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 dark:text-slate-50">
              {cfg.testimonialsHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              {cfg.testimonialsSubtitle}
            </p>
          </div>

          <SmoothAutoScroller ariaLabel="نظرات مدیران کسب‌وکار درباره کی خالیه" speedPxPerSec={34}>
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
                  className="kk-surface snap-start shrink-0 w-[290px] sm:w-[340px] lg:w-[360px] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Quote className="w-5 h-5 text-teal-700/75 dark:text-teal-400/75" />
                      <div
                        className="inline-flex items-center gap-0.5"
                        aria-label={`امتیاز ${toPersianDigits(item.rating)} از ۵`}
                      >
                        {Array.from({ length: Math.max(1, Math.min(5, item.rating)) }).map((_, sIdx) => (
                          <Star
                            key={sIdx}
                            className="w-3.5 h-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                          />
                        ))}
                      </div>
                    </div>

                    <blockquote className="text-[13.5px] leading-7 text-slate-700 dark:text-slate-200">
                      «{item.quote}»
                    </blockquote>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-200/75 dark:border-slate-800">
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
                        <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 truncate">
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
          </SmoothAutoScroller>
        </section>
      )}

      {/* 7. Awards, Standards & Trust Badges */}
      <section className="kk-surface rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-950 dark:text-slate-50">
              جوایز، استانداردها و نمادهای اعتماد
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              تعهدات اجرایی، امنیت اطلاعات و جایگاه ثبت نمادهای رسمی و افتخارات پلتفرم کی خالیه.
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 self-start sm:self-auto">
            بدون نماد یا گواهی غیرواقعی
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-6 border-t border-slate-200 dark:border-slate-800 pt-5">
          {[
            {
              icon: <ShieldCheck className="w-5 h-5" />,
              iconCls: 'bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-300',
              title: 'امنیت و رمزنگاری داده',
              desc: 'نگهداری هش‌شده گذرواژه‌ها و کنترل دسترسی نقش‌محور برای مدیران و مشتریان.',
            },
            {
              icon: <BadgeCheck className="w-5 h-5" />,
              iconCls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300',
              title: 'شفافیت کامل در نوبت‌دهی',
              desc: 'صدور کد پیگیری یکتا، سیاست‌های روشن لغو و نمایش دقیق تعرفه‌ها.',
            },
            {
              icon: <Award className="w-5 h-5" />,
              iconCls: 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300',
              title: 'جایگاه جوایز و افتخارات',
              desc: 'محل ثبت تقدیرنامه‌ها، گواهی‌های اصناف و دستاوردهای برگزیده تیم.',
            },
            {
              icon: <Lock className="w-5 h-5" />,
              iconCls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200',
              title: 'جایگاه نماد اعتماد و مجوز',
              desc: 'پس از دریافت اینماد و مجوزهای رسمی، لینک استعلام مستقیم در همین بخش قرار می‌گیرد.',
            },
          ].map((item) => (
            <div key={item.title} className="py-3.5 sm:py-0 flex items-start gap-3">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconCls}`}
              >
                {item.icon}
              </span>
              <div className="space-y-1 min-w-0">
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  {item.title}
                </h3>
                <p className="text-[11.5px] leading-5 text-slate-600 dark:text-slate-300">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Active Cities & Security Transparency */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-slate-50">
              شهرهای فعال
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            پوشش جغرافیایی کی خالیه هم‌گام با پیوستن کسب‌وکارهای جدید در شهرهای مختلف گسترش می‌یابد.
          </p>
          {activeCities.length > 0 ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
              {activeCities.map((entry) => (
                <div key={entry.city} className="py-3 flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                    {entry.city}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(entry.count)} مجموعه فعال
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              به‌زودی لیست شهرهای فعال اینجا نمایش داده می‌شود.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-slate-50">
              شفافیت امنیتی و حریم خصوصی
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800 text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-300">
            {[
              'گذرواژه‌های حساب کاربری به‌صورت هش‌شده ذخیره می‌شوند و هیچ‌گاه به شکل متن ساده نگهداری نمی‌گردند.',
              'اطلاعات تماس و پرونده CRM مشتریان هر کسب‌وکار با کنترل دسترسی نقش‌محور تنها برای مدیر همان مجموعه قابل مشاهده است.',
              'هیچ نماد، امتیاز یا گواهی رسمی جعلی نمایش داده نمی‌شود و مجوزهای رسمی پس از صدور لینک استعلام مستقیم خواهند داشت.',
            ].map((line) => (
              <div key={line} className="py-3.5 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1.5" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. SEO-Structured FAQ Accordion (synced with FAQPage JSON-LD) */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-slate-50">
            پرسش‌های متداول درباره کی خالیه
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            پاسخ کوتاه و روشن به مهم‌ترین سوالات مشتریان و مدیران کسب‌وکار.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {ABOUT_FAQS.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-extrabold text-slate-900 dark:text-slate-50">
                <span>{item.q}</span>
                <ChevronDown className="w-4 h-4 text-slate-500 transition-transform duration-200 group-open:rotate-180 shrink-0" />
              </summary>
              <p className="pt-2.5 text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300 kk-prose-justify">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* 10. Business Partnership CTA */}
      <section className="kk-surface rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-300 flex items-center justify-center shrink-0">
            <Handshake className="w-5 h-5" />
          </span>
          <div className="space-y-1 min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
              دعوت به همکاری اصناف، کلینیک‌ها و مجموعه‌های خدماتی
            </h2>
            <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300 kk-prose-justify">
              اگر صاحب کافه، سالن زیبایی، آرایشگاه، کلینیک، باشگاه، گیم‌نت یا تعمیرگاه هستید، صفحه
              اختصاصی و سیستم رزرو آنلاین مجموعه‌تان را در چند دقیقه راه‌اندازی کنید.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRegisterBusiness}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Store className="w-4 h-4" />
            <span>ثبت کسب‌وکار</span>
          </button>
          <button
            type="button"
            onClick={onContactUs}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700/60 cursor-pointer whitespace-nowrap"
          >
            <span>هماهنگی همکاری</span>
          </button>
        </div>
      </section>
    </div>
  );
}
