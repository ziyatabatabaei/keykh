import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  BellRing,
  CalendarCheck,
  Headphones,
  MapPin,
  Store,
} from 'lucide-react';
import { AppView, KeyKhalieDatabase } from '@/src/types/contracts';
import { LiveBookingScene } from '@/src/components/LiveBookingScene';
import { AnimatedBookingBoard } from '@/src/components/AnimatedBookingBoard';
import { BusinessStreetShowcase } from '@/src/components/BusinessStreetShowcase';
import { FeaturesTabShowcase } from '@/src/components/FeaturesTabShowcase';
import { HowItWorksStrip } from '@/src/components/HowItWorksStrip';

const NearbyMapSection = lazy(() =>
  import('@/src/components/NearbyMapSection').then((m) => ({
    default: m.NearbyMapSection,
  })),
);
import { ShowcaseTenantsSection } from '@/src/components/ShowcaseTenantsSection';
import { GuidesSection } from '@/src/components/GuidesSection';
import { FaqSection } from '@/src/components/FaqSection';
import { LocationFilter } from '@/src/lib/geo';
import { DEFAULT_HOME_TEXT_CONFIG } from '@/src/data/landingContent';
import { TOPIC_STYLES } from '@/src/lib/topicColors';

interface HomeViewProps {
  db: KeyKhalieDatabase;
  locationFilter: LocationFilter | null;
  quotaExceeded: boolean;
  onOpenTenant: (slug: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenBusinesses: (opts?: { categoryId?: string; query?: string }) => void;
  onOpenLocationModal: () => void;
  onClearLocationFilter: () => void;
  onOpenManagerTicket: () => void;
}

export function HomeView({
  db,
  locationFilter,
  quotaExceeded,
  onOpenTenant,
  onNavigate,
  onOpenBusinesses,
  onOpenLocationModal,
  onClearLocationFilter,
  onOpenManagerTicket,
}: HomeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeWhisperIdx, setActiveWhisperIdx] = useState(0);

  const homeText = db.siteConfig?.home ?? DEFAULT_HOME_TEXT_CONFIG;

  const heroWhispers = useMemo(
    () => [
      'آرایشگاه مردانه',
      'سالن زیبایی',
      'گیم‌نت و اتاق بازی',
      'تعمیرگاه خودرو',
      'کافه و رستوران',
    ],
    [],
  );

  const businessCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    db.tenants.forEach((t) => {
      if (!t.isActive) return;
      counts[t.categoryId] = (counts[t.categoryId] ?? 0) + 1;
    });
    return counts;
  }, [db.tenants]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.kk-hero-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveWhisperIdx((i) => (i + 1) % heroWhispers.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [heroWhispers.length]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const items = root.querySelectorAll('.kk-reveal');
    if (items.length === 0) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="flex flex-col">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-3 sm:pt-7 lg:pt-6 pb-2 lg:pb-4">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4 sm:space-y-6">
            <div className="space-y-2.5 sm:space-y-4">
              <div className="kk-hero-stagger kk-surface inline-flex flex-wrap items-center gap-2 rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm font-semibold text-teal-800 dark:text-teal-200">
                <span className="h-2 w-2 rounded-full bg-teal-700 dark:bg-teal-400 shrink-0" aria-hidden="true" />
                <span>{homeText.heroKickerPrefix}</span>
                <span
                  key={heroWhispers[activeWhisperIdx]}
                  className="kk-word-enter text-slate-900 dark:text-slate-50 underline decoration-teal-700/50 dark:decoration-teal-400/60 decoration-2 underline-offset-4"
                >
                  {heroWhispers[activeWhisperIdx]}
                </span>
              </div>

              <h1
                className="kk-hero-stagger font-black text-slate-900 dark:text-slate-50 leading-[1.28] tracking-tight"
                style={{ fontSize: 'clamp(1.68rem, 4vw, 3.3rem)' }}
              >
                {homeText.heroTitleLine1}
                <br />
                <span className="kk-title-accent text-teal-700 dark:text-teal-400">
                  {homeText.heroTitleAccent}
                </span>
              </h1>

              <p className="kk-hero-stagger text-xs sm:text-base leading-6 sm:leading-8 text-slate-700 dark:text-slate-300 max-w-xl">
                {homeText.heroSubtitle}
              </p>
            </div>

            <div className="kk-hero-stagger flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onOpenBusinesses()}
                className="kk-btn-sweep kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 sm:px-6 py-2.5 sm:py-3.5 text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>{homeText.heroPrimaryBtn}</span>
                <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('register-business')}
                className="kk-btn-sweep kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-teal-700/70 dark:hover:border-teal-400/70 text-slate-900 dark:text-slate-100 px-4 sm:px-5 py-2.5 sm:py-3.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
              >
                {homeText.heroSecondaryBtn}
              </button>
            </div>

            {/* 3 Minimalist Boxed Static Core Platform Features (desktop inline; compact below preview on mobile) */}
            <div className="hidden lg:grid kk-hero-stagger grid-cols-3 gap-3 pt-1">
              <div className="kk-surface rounded-2xl p-3.5 flex sm:flex-col items-start gap-2.5">
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                  <MapPin className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    جستجو روی نقشه و محله
                  </div>
                  <div className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                    نزدیک‌ترین مرکز آزاد اطرافت را سریع پیدا کن
                  </div>
                </div>
              </div>

              <div className="kk-surface rounded-2xl p-3.5 flex sm:flex-col items-start gap-2.5">
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.indigo.iconBox}`}>
                  <BellRing className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    یادآور خودکار نوبت
                  </div>
                  <div className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                    پیامک تایید و یادآوری قبل از ساعت رزرو
                  </div>
                </div>
              </div>

              <div className="kk-surface rounded-2xl p-3.5 flex sm:flex-col items-start gap-2.5">
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
                  <Headphones className="w-4 h-4" strokeWidth={2} />
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    رزرو شبانه‌روزی و پشتیبانی
                  </div>
                  <div className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">
                    ثبت آنی ۲۴ ساعته با همراهی سریع تیم پشتیبانی
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 kk-hero-stagger pt-1 pb-2 sm:py-6">
            <LiveBookingScene />
          </div>
        </div>
      </section>

      <div className="mt-3 sm:mt-5 lg:mt-4">
        <Suspense
          fallback={
            <section
              id="kk-nearby-map"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
            >
              <div className="kk-surface rounded-2xl p-8 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
                در حال بارگذاری نقشه و کسب‌وکارهای اطراف...
              </div>
            </section>
          }
        >
          <NearbyMapSection
            db={db}
            locationFilter={locationFilter}
            quotaExceeded={quotaExceeded}
            title={homeText.mapSectionTitle}
            subtitle={homeText.mapSectionSubtitle}
            onOpenTenant={onOpenTenant}
            onOpenLocationModal={onOpenLocationModal}
            onClearLocationFilter={onClearLocationFilter}
          />
        </Suspense>
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <AnimatedBookingBoard onOpenBusinesses={() => onOpenBusinesses()} />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <BusinessStreetShowcase
          categories={db.categories}
          businessCountByCategory={businessCountByCategory}
          onSelectCategory={(categoryId) => onOpenBusinesses({ categoryId })}
        />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <HowItWorksStrip
          title={homeText.stepsTitle}
          subtitle={homeText.stepsSubtitle}
          roadmap={db.siteConfig?.roadmap}
          onOutcomeCta={(target) => {
            if (target === 'businesses') {
              onOpenBusinesses();
              return;
            }
            const validViews: AppView[] = [
              'home',
              'register-business',
              'plans',
              'about',
              'contact',
              'customer',
              'manager',
              'admin',
            ];
            if (validViews.includes(target as AppView)) {
              onNavigate(target as AppView);
              return;
            }
            onOpenBusinesses();
          }}
        />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <FeaturesTabShowcase title={homeText.featuresTitle} subtitle={homeText.featuresSubtitle} />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <ShowcaseTenantsSection
          db={db}
          title={homeText.showcaseTitle}
          subtitle={homeText.showcaseSubtitle}
          onOpenTenant={onOpenTenant}
          onRegisterBusiness={() => onNavigate('register-business')}
        />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <FaqSection
          title={homeText.faqTitle}
          subtitle={homeText.faqSubtitle}
          supportChannels={db.siteConfig?.supportChannels}
          onOpenManagerTicket={onOpenManagerTicket}
        />
      </div>

      <div className="mt-14 lg:mt-20 empty:hidden">
        <GuidesSection
          articles={db.siteConfig?.articles}
          title={homeText.guidesTitle}
          subtitle={homeText.guidesSubtitle}
        />
      </div>

      {/* Final Dual Decision CTA in Minimalist Teal + Slate */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-14 lg:mt-20 pb-6 space-y-4">
        <div className="kk-reveal kk-surface rounded-2xl px-5 py-4 text-center space-y-1 max-w-2xl mx-auto">
          <h2 className="text-xl sm:text-2xl lg:text-[1.7rem] font-black text-slate-900 dark:text-slate-50">
            {homeText.finalCtaTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {homeText.finalCtaSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onOpenBusinesses()}
            className={`kk-card-interactive group rounded-2xl p-5 sm:p-6 text-right flex flex-col justify-between gap-4 cursor-pointer ${TOPIC_STYLES.teal.softBox}`}
          >
            <div className="space-y-2.5">
              <span className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${TOPIC_STYLES.teal.solidBg}`}>
                <CalendarCheck className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                می‌خوام نوبت رزرو کنم
              </h3>
              <p className="text-xs sm:text-sm leading-6 text-slate-700 dark:text-slate-300">
                کسب‌وکارها را ببین، با فیلتر شهر و صنف مقایسه کن و در چند ثانیه ساعت آزاد را رزرو کن.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-xl border border-teal-700/30 dark:border-teal-400/35 bg-white/85 dark:bg-slate-900/85 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-200">
              <span>مشاهده کسب‌وکارها</span>
              <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('register-business')}
            className="kk-card-interactive group rounded-2xl p-5 sm:p-6 text-right flex flex-col justify-between gap-4 cursor-pointer kk-surface hover:border-slate-500 dark:hover:border-slate-400"
          >
            <div className="space-y-2.5">
              <span className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 flex items-center justify-center shadow-sm">
                <Store className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                می‌خوام کسب‌وکارم رو ثبت کنم
              </h3>
              <p className="text-xs sm:text-sm leading-6 text-slate-700 dark:text-slate-300">
                صفحه اختصاصی خودت را بساز، تقویم کاری و خدماتت را بچین و هر زمان نیاز بود از پنل مدیریت تیکت پشتیبانی بفرست.
              </p>
            </div>
            <span className="kk-box-sub inline-flex items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-slate-100">
              <span>رفتن به صفحه ثبت کسب‌وکار</span>
              <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
