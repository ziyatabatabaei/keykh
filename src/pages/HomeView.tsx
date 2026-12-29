import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowLeft,
  BellRing,
  CalendarCheck,
  Headphones,
  MapPin,
  Store,
} from 'lucide-react';
import { AppView, HomeSectionConfig, HomeSectionId, KeyKhalieDatabase, User } from '@/src/types/contracts';
import { LiveBookingScene } from '@/src/components/home/LiveBookingScene';
import { HomeDiscoveryDeck } from '@/src/components/home/HomeDiscoveryDeck';
import { HomePersonalActivityStrip } from '@/src/components/home/HomePersonalActivityStrip';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { PageSkeleton } from '@/src/components/ui/PageSkeleton';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { EDITORIAL_IMAGES, GRAPHICS_3D } from '@/src/data/defaults';

const NearbyMapSection = lazy(() =>
  import('@/src/components/home/NearbyMapSection').then((m) => ({
    default: m.NearbyMapSection,
  })),
);
const AnimatedBookingBoard = lazy(() =>
  import('@/src/components/home/AnimatedBookingBoard').then((m) => ({
    default: m.AnimatedBookingBoard,
  })),
);
const BusinessStreetShowcase = lazy(() =>
  import('@/src/components/home/BusinessStreetShowcase').then((m) => ({
    default: m.BusinessStreetShowcase,
  })),
);
const FeaturesTabShowcase = lazy(() =>
  import('@/src/components/home/FeaturesTabShowcase').then((m) => ({
    default: m.FeaturesTabShowcase,
  })),
);
const HowItWorksStrip = lazy(() =>
  import('@/src/components/home/HowItWorksStrip').then((m) => ({
    default: m.HowItWorksStrip,
  })),
);
const ShowcaseTenantsSection = lazy(() =>
  import('@/src/components/home/ShowcaseTenantsSection').then((m) => ({
    default: m.ShowcaseTenantsSection,
  })),
);
const GuidesSection = lazy(() =>
  import('@/src/components/home/GuidesSection').then((m) => ({
    default: m.GuidesSection,
  })),
);
const FaqSection = lazy(() =>
  import('@/src/components/home/FaqSection').then((m) => ({
    default: m.FaqSection,
  })),
);
import { LocationFilter } from '@/src/lib/geo';
import {
  DEFAULT_HOME_LAYOUT,
  DEFAULT_HOME_TEXT_CONFIG,
} from '@/src/data/landingContent';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { playUiSound } from '@/src/lib/soundEffects';
import { ScrollChoreography, m, useDesktopTilt, useMagneticPull } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT } from '@/src/lib/motionTokens';

function handleSpotlightMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--kk-mx', `${Math.round(event.clientX - rect.left)}px`);
  el.style.setProperty('--kk-my', `${Math.round(event.clientY - rect.top)}px`);
}

interface HomeViewProps {
  db: KeyKhalieDatabase;
  locationFilter: LocationFilter | null;
  quotaExceeded: boolean;
  currentUser?: User | null;
  recentTenantSlugs?: string[];
  onOpenCustomerAppointment?: (appointmentId?: string, tenantSlug?: string) => void;
  onOpenTenant: (slug: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenBusinesses: (opts?: {
    categoryId?: string;
    query?: string;
    offersOnly?: boolean;
    sortMode?: 'recommended' | 'top_rated' | 'services' | 'nearest';
  }) => void;
  onOpenLocationModal: () => void;
  onClearLocationFilter: () => void;
  onOpenGlobalSearch?: () => void;
  onOpenManagerTicket: () => void;
  onOpenArticle?: (slug: string) => void;
  onViewAllArticles?: () => void;
  onRetryMap?: () => void;
}

export const HomeView = memo(function HomeView({
  db,
  locationFilter,
  quotaExceeded,
  currentUser,
  recentTenantSlugs,
  onOpenCustomerAppointment,
  onOpenTenant,
  onNavigate,
  onOpenBusinesses,
  onOpenLocationModal,
  onClearLocationFilter,
  onOpenGlobalSearch,
  onOpenManagerTicket,
  onOpenArticle,
  onViewAllArticles,
  onRetryMap,
}: HomeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeWhisperIdx, setActiveWhisperIdx] = useState(0);
  const magneticCta = useMagneticPull({ strengthPx: 4.5 });
  const cardTilt = useDesktopTilt({ maxTiltDeg: 3.0 });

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

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    void import('gsap').then(({ default: gsap }) => {
      if (cancelled || !containerRef.current) return;
      ctx = gsap.context(() => {
        gsap.from('.kk-hero-stagger', {
          y: 12,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      }, containerRef);
    });

    return () => {
      cancelled = true;
      ctx?.revert();
    };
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

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      root.querySelectorAll('.kk-reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observed = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (
            entry.isIntersecting ||
            entry.boundingClientRect.top <= (window.innerHeight || 800) + 80
          ) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' },
    );

    const scanReveals = () => {
      const vh = window.innerHeight || 800;
      root.querySelectorAll('.kk-reveal:not(.is-visible)').forEach((el) => {
        if (el.getBoundingClientRect().top <= vh + 80) {
          el.classList.add('is-visible');
          return;
        }
        if (!observed.has(el)) {
          observed.add(el);
          observer.observe(el);
        }
      });
    };

    scanReveals();

    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => scanReveals())
        : null;
    mutationObserver?.observe(root, { childList: true, subtree: true });

    return () => {
      mutationObserver?.disconnect();
      observer.disconnect();
    };
  }, []);

  const orderedLayout = useMemo<HomeSectionConfig[]>(() => {
    const raw = db.siteConfig?.homeLayout;
    if (!raw || raw.length === 0) return DEFAULT_HOME_LAYOUT;
    const byId = new Map(DEFAULT_HOME_LAYOUT.map((s) => [s.id, s]));
    const seen = new Set<HomeSectionId>();
    const list: HomeSectionConfig[] = [];
    for (const item of raw) {
      const def = byId.get(item.id);
      if (!def || seen.has(item.id)) continue;
      seen.add(item.id);
      list.push({
        ...def,
        enabled: typeof item.enabled === 'boolean' ? item.enabled : def.enabled,
      });
    }
    for (const def of DEFAULT_HOME_LAYOUT) {
      if (!seen.has(def.id)) list.push(def);
    }
    return list;
  }, [db.siteConfig?.homeLayout]);

  const sectionsMap: Record<HomeSectionId, React.ReactNode> = {
    hero: (
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-1.5 sm:pt-3 lg:pt-6 pb-0 lg:pb-4">
        <div className="relative rounded-3xl lg:rounded-none border border-slate-900/15 dark:border-blue-400/20 lg:border-0 bg-slate-950 lg:bg-transparent px-4 sm:px-6 lg:px-0 pt-5 pb-10 sm:pt-6 sm:pb-11 lg:p-0 overflow-hidden lg:overflow-visible shadow-sm lg:shadow-none">
          <div className="lg:hidden pointer-events-none absolute inset-0" aria-hidden="true">
            <SafeImage
              src={db.siteConfig?.mediaSlots?.heroMobileBackdrop || EDITORIAL_IMAGES.heroMobileBackdrop}
              alt=""
              priority
              className="w-full h-full object-cover object-left"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-slate-950/92 via-slate-950/76 to-teal-950/42" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/72 via-transparent to-slate-950/32" />
          </div>

          <div className="relative w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-3 sm:space-y-4 lg:space-y-6">
              <div className="space-y-2 sm:space-y-3">
                <div className="kk-hero-stagger flex flex-wrap items-center gap-1.5 text-[11px] sm:text-sm font-semibold text-teal-200 lg:text-teal-800 lg:dark:text-teal-300 max-w-full">
                  <span className="h-2 w-2 rounded-full bg-teal-300 lg:bg-teal-700 lg:dark:bg-teal-400 shrink-0" aria-hidden="true" />
                  <span className="shrink-0">{homeText.heroKickerPrefix}</span>
                  <span
                    key={heroWhispers[activeWhisperIdx]}
                    className="kk-word-enter text-white lg:text-slate-900 lg:dark:text-slate-50 underline decoration-teal-300/75 lg:decoration-teal-700/50 lg:dark:decoration-teal-400/60 decoration-2 underline-offset-4"
                  >
                    {heroWhispers[activeWhisperIdx]}
                  </span>
                </div>

                <h1
                  className="kk-hero-stagger font-black text-white lg:text-slate-900 lg:dark:text-slate-50 leading-[1.28] tracking-tight drop-shadow-[0_2px_10px_rgba(2,6,23,0.45)] lg:drop-shadow-none"
                  style={{ fontSize: 'clamp(1.3rem, 2.5vw, 2.75rem)' }}
                >
                  <span className="kk-hero-blur-line block sm:whitespace-nowrap">{homeText.heroTitleLine1}</span>
                  <span
                    className="kk-hero-blur-line kk-title-accent block sm:whitespace-nowrap text-teal-300 lg:text-teal-700 lg:dark:text-teal-400 mt-0.5"
                    style={{ animationDelay: '90ms' }}
                  >
                    {homeText.heroTitleAccent}
                  </span>
                </h1>

                <p className="kk-hero-stagger text-xs sm:text-sm lg:text-base leading-6 sm:leading-7 lg:leading-8 text-slate-100/95 lg:text-slate-700 lg:dark:text-slate-300 w-full max-w-[36ch] sm:max-w-lg lg:max-w-2xl">
                  {homeText.heroSubtitle}
                </p>
              </div>

              <div className="kk-hero-stagger flex flex-wrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onPointerMove={magneticCta.onPointerMove}
                  onPointerLeave={magneticCta.onPointerLeave}
                  onClick={() => {
                    playUiSound('tap');
                    onOpenBusinesses();
                  }}
                  className="kk-btn-sweep kk-btn-beam kk-tactile kk-magnetic-cta min-h-[42px] sm:min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 lg:bg-teal-700 lg:hover:bg-teal-800 lg:dark:bg-teal-500 lg:dark:hover:bg-teal-400 lg:text-white lg:dark:text-slate-950 px-4 sm:px-6 py-2 sm:py-3.5 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                >
                  <span>{homeText.heroPrimaryBtn}</span>
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 kk-arrow-glide" />
                </button>

                <button
                  type="button"
                  onPointerMove={magneticCta.onPointerMove}
                  onPointerLeave={magneticCta.onPointerLeave}
                  onClick={() => {
                    playUiSound('tap');
                    onNavigate('register-business');
                  }}
                  className="kk-btn-sweep kk-tactile kk-magnetic-cta min-h-[42px] sm:min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-white/35 bg-slate-950/55 hover:bg-slate-950/75 text-white backdrop-blur-sm lg:backdrop-blur-none lg:border-slate-300 lg:dark:border-slate-600 lg:bg-white lg:dark:bg-slate-900 lg:hover:border-teal-700/70 lg:dark:hover:border-teal-400/70 lg:text-slate-900 lg:dark:text-slate-100 px-3.5 sm:px-5 py-2 sm:py-3.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
                >
                  {homeText.heroSecondaryBtn}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playUiSound('tap');
                  onOpenBusinesses({ sortMode: 'recommended' });
                }}
                className="kk-hero-stagger inline-flex items-center gap-1.5 text-xs font-bold text-teal-200 hover:text-white lg:text-teal-700 lg:hover:text-teal-900 lg:dark:text-blue-400 lg:dark:hover:text-blue-300 underline underline-offset-4 decoration-teal-400/50 cursor-pointer"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400 lg:bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
                <span>الان چه کسی خالیه؟ مشاهده رادار لحظه‌ای</span>
              </button>

              <div className="hidden lg:grid kk-hero-stagger grid-cols-3 gap-4 pt-4 border-t border-slate-300/70 dark:border-slate-700/70">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                    <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" strokeWidth={2} />
                    <span>جستجو روی نقشه و محله</span>
                  </div>
                  <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 text-pretty">
                    نزدیک‌ترین مرکز آزاد را سریع پیدا کن
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                    <BellRing className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" strokeWidth={2} />
                    <span>یادآور خودکار نوبت</span>
                  </div>
                  <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 text-pretty">
                    پیامک تایید و یادآوری پیش از نوبت
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                    <Headphones className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" strokeWidth={2} />
                    <span>رزرو ۲۴ساعته و پشتیبانی</span>
                  </div>
                  <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 text-pretty">
                    ثبت آنی در تمام ساعات با پشتیبانی
                  </p>
                </div>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-6 kk-hero-stagger py-6">
              <LiveBookingScene scenarios={db.siteConfig?.heroScenarios} />
            </div>
          </div>
        </div>
      </section>
    ),
    map_directory: (
      <ScrollChoreography variant="map-emerge">
        <ErrorBoundary
          variant="inline"
          boundaryName="NearbyMapSection"
          title="نمایش نقشه و فهرست مکانی موقتاً با خطا مواجه شد"
          description="سایر بخش‌های صفحه بدون مشکل کار می‌کنند. می‌توانید همین بخش را مجدداً بارگذاری کنید."
          onRetry={onRetryMap}
        >
          <Suspense fallback={<PageSkeleton variant="map" />}>
            <NearbyMapSection
              db={db}
              locationFilter={locationFilter}
              quotaExceeded={quotaExceeded}
              title={homeText.mapSectionTitle}
              subtitle={homeText.mapSectionSubtitle}
              onOpenTenant={onOpenTenant}
              onOpenLocationModal={onOpenLocationModal}
              onClearLocationFilter={onClearLocationFilter}
              onRetryMap={onRetryMap}
            />
          </Suspense>
        </ErrorBoundary>
      </ScrollChoreography>
    ),
    animated_board: (
      <div className="kk-surface-band py-6 sm:py-11 lg:py-16">
        <ScrollChoreography variant="board-glide">
          <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[180px] sm:h-[260px]" aria-hidden="true" />}>
            <AnimatedBookingBoard
              config={db.siteConfig?.bookingBoard}
              onOpenBusinesses={() => onOpenBusinesses()}
            />
          </Suspense>
        </ScrollChoreography>
      </div>
    ),
    street_showcase: (
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[200px] sm:h-[280px]" aria-hidden="true" />}>
        <BusinessStreetShowcase
          categories={db.categories}
          businessCountByCategory={businessCountByCategory}
          onSelectCategory={(categoryId) => onOpenBusinesses({ categoryId })}
        />
      </Suspense>
    ),
    how_it_works: (
      <div className="kk-surface-band">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[180px] sm:h-[240px]" aria-hidden="true" />}>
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
        </Suspense>
      </div>
    ),
    features_showcase: (
      <ScrollChoreography variant="spotlight-rise">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[180px] sm:h-[260px]" aria-hidden="true" />}>
          <FeaturesTabShowcase
            title={homeText.featuresTitle}
            subtitle={homeText.featuresSubtitle}
            tabsOverride={db.siteConfig?.featureTabs}
          />
        </Suspense>
      </ScrollChoreography>
    ),
    showcase_tenants: (
      <ScrollChoreography variant="showcase-stage">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[180px] sm:h-[250px]" aria-hidden="true" />}>
          <ShowcaseTenantsSection
            db={db}
            title={homeText.showcaseTitle}
            subtitle={homeText.showcaseSubtitle}
            onOpenTenant={onOpenTenant}
            onRegisterBusiness={() => onNavigate('register-business')}
          />
        </Suspense>
      </ScrollChoreography>
    ),
    faq: (
      <ScrollChoreography variant="faq-unfold">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[160px] sm:h-[220px]" aria-hidden="true" />}>
          <FaqSection
            title={homeText.faqTitle}
            subtitle={homeText.faqSubtitle}
            supportChannels={db.siteConfig?.supportChannels}
            onOpenManagerTicket={onOpenManagerTicket}
          />
        </Suspense>
      </ScrollChoreography>
    ),
    guides: (
      <ScrollChoreography variant="spotlight-rise">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[160px] sm:h-[220px]" aria-hidden="true" />}>
          <GuidesSection
            articles={db.siteConfig?.articles}
            title={homeText.guidesTitle}
            subtitle={homeText.guidesSubtitle}
            onOpenArticle={onOpenArticle}
            onViewAllArticles={onViewAllArticles}
          />
        </Suspense>
      </ScrollChoreography>
    ),
    final_cta: (
      <div className="kk-surface-band-accent py-6 sm:py-10 lg:py-14">
        <ScrollChoreography variant="cta-lift">
          <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
            <div className="text-center space-y-1.5 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold text-teal-700 dark:text-blue-400">
                <span className="h-px w-5 bg-teal-700/60 dark:bg-blue-400/60" aria-hidden="true" />
                <span>شروع سریع</span>
                <span className="h-px w-5 bg-teal-700/60 dark:bg-blue-400/60" aria-hidden="true" />
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-[1.8rem] font-black text-slate-900 dark:text-slate-50 text-balance">
                {homeText.finalCtaTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {homeText.finalCtaSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
              <m.button
                type="button"
                initial={typeof IntersectionObserver !== 'undefined' ? { opacity: 0, y: 18 } : false}
                whileInView={typeof IntersectionObserver !== 'undefined' ? { opacity: 1, y: 0 } : undefined}
                viewport={typeof IntersectionObserver !== 'undefined' ? { once: true, amount: 0.02 } : undefined}
                transition={{ duration: 0.44, ease: KK_EASE_OUT }}
                onPointerMove={(e) => {
                  handleSpotlightMove(e);
                  cardTilt.onPointerMove(e);
                }}
                onPointerLeave={cardTilt.onPointerLeave}
                onClick={() => {
                  playUiSound('tap', { pan: 0.25 });
                  onOpenBusinesses();
                }}
                className={`kk-card-interactive kk-tilt-card kk-spotlight-card group rounded-2xl p-4 sm:p-5 text-right flex flex-row items-center justify-between gap-3.5 sm:gap-5 cursor-pointer ${TOPIC_STYLES.teal.softBox}`}
              >
                <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${TOPIC_STYLES.teal.solidBg}`}>
                      <CalendarCheck className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </span>
                    <h3 className="text-sm sm:text-base lg:text-lg font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                      می‌خوام نوبت رزرو کنم
                    </h3>
                  </div>
                  <p className="text-[11.5px] sm:text-xs lg:text-sm leading-5 sm:leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify">
                    مقایسه مراکز روی نقشه و رزرو قطعی در چند ثانیه.
                  </p>
                  <span className="pt-0.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-300">
                    <span>مشاهده کسب‌وکارها</span>
                    <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 kk-arrow-glide" />
                  </span>
                </div>
                <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 shrink-0 rounded-2xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800/80 border border-white/80 dark:border-slate-700/70 shadow-xs transition-transform duration-300 group-hover:scale-105">
                  <SafeImage
                    src={GRAPHICS_3D.stepTicket}
                    alt="بلیت سه‌بعدی تایید نوبت و کد پیگیری"
                    className="w-full h-full object-cover"
                    fallbackLabel="رزرو نوبت"
                  />
                </div>
              </m.button>

              <m.button
                type="button"
                initial={typeof IntersectionObserver !== 'undefined' ? { opacity: 0, y: 18 } : false}
                whileInView={typeof IntersectionObserver !== 'undefined' ? { opacity: 1, y: 0 } : undefined}
                viewport={typeof IntersectionObserver !== 'undefined' ? { once: true, amount: 0.02 } : undefined}
                transition={{ duration: 0.44, delay: 0.08, ease: KK_EASE_OUT }}
                onPointerMove={(e) => {
                  handleSpotlightMove(e);
                  cardTilt.onPointerMove(e);
                }}
                onPointerLeave={cardTilt.onPointerLeave}
                onClick={() => {
                  playUiSound('tap', { pan: -0.25 });
                  onNavigate('register-business');
                }}
                className="kk-card-interactive kk-tilt-card kk-spotlight-card group rounded-2xl p-4 sm:p-5 text-right flex flex-row items-center justify-between gap-3.5 sm:gap-5 cursor-pointer kk-surface hover:border-slate-500 dark:hover:border-slate-400"
              >
                <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 flex items-center justify-center shadow-xs shrink-0">
                      <Store className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </span>
                    <h3 className="text-sm sm:text-base lg:text-lg font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                      می‌خوام کسب‌وکارم رو ثبت کنم
                    </h3>
                  </div>
                  <p className="text-[11.5px] sm:text-xs lg:text-sm leading-5 sm:leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify">
                    ویترین اختصاصی، تقویم آنلاین و پشتیبانی تیکتی.
                  </p>
                  <span className="pt-0.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                    <span>صفحه ثبت کسب‌وکار</span>
                    <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 kk-arrow-glide" />
                  </span>
                </div>
                <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 shrink-0 rounded-2xl overflow-hidden bg-[#EBEFF6] dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 shadow-xs transition-transform duration-300 group-hover:scale-105">
                  <SafeImage
                    src={db.siteConfig?.mediaSlots?.registerVisual || GRAPHICS_3D.storeLaunch}
                    alt="ویترین سه‌بعدی راه‌اندازی کسب‌وکار"
                    className="w-full h-full object-cover"
                    fallbackLabel="ثبت کسب‌وکار"
                  />
                </div>
              </m.button>
            </div>
          </section>
        </ScrollChoreography>
      </div>
    ),
  };

  const activeSections = orderedLayout.filter((s) => s.enabled);
  const hasHeroSection = activeSections.some((s) => s.id === 'hero');
  const locationLabel =
    locationFilter?.label || locationFilter?.city || locationFilter?.province || null;

  const discoveryDeckNode = (
    <HomeDiscoveryDeck
      db={db}
      businessCountByCategory={businessCountByCategory}
      locationLabel={locationLabel}
      floatingUnderHero={hasHeroSection}
      onOpenSearch={onOpenGlobalSearch}
      onOpenLocationModal={onOpenLocationModal}
      onOpenBusinesses={onOpenBusinesses}
      onOpenTenant={onOpenTenant}
    />
  );

  return (
    <div ref={containerRef} className="flex flex-col">
      <HomePersonalActivityStrip
        db={db}
        currentUser={currentUser}
        recentTenantSlugs={recentTenantSlugs}
        onOpenCustomerAppointment={onOpenCustomerAppointment}
        onOpenTenant={onOpenTenant}
      />
      {!hasHeroSection && (
        <div key="discovery-deck" data-section="discovery_deck">
          {discoveryDeckNode}
        </div>
      )}
      {activeSections.map((sec, idx) => {
        const isHero = sec.id === 'hero';
        const prevSec = idx > 0 ? activeSections[idx - 1] : null;
        const isBand = (id?: HomeSectionId) =>
          id === 'animated_board' || id === 'how_it_works' || id === 'final_cta';
        const spacingClass = isHero
          ? ''
          : idx === 0
            ? ''
            : sec.id === 'map_directory' && prevSec?.id === 'hero'
              ? 'mt-5 sm:mt-6 lg:mt-6'
              : isBand(sec.id) || isBand(prevSec?.id)
                ? 'mt-5 sm:mt-9 lg:mt-14 empty:hidden'
                : 'mt-7 sm:mt-11 lg:mt-16 empty:hidden';

        if (isHero) {
          return (
            <div key={sec.id} className="contents">
              <div data-section={sec.id} className={spacingClass}>
                {sectionsMap[sec.id]}
              </div>
              <div
                key="discovery-deck"
                data-section="discovery_deck"
                className="relative z-20 -mt-6 sm:-mt-7 lg:mt-2"
              >
                {discoveryDeckNode}
              </div>
              <div className="lg:hidden max-w-7xl mx-auto w-full px-4 sm:px-6 mt-4">
                <LiveBookingScene compact scenarios={db.siteConfig?.heroScenarios} />
              </div>
            </div>
          );
        }

        return (
          <div key={sec.id} data-section={sec.id} className={spacingClass}>
            {sectionsMap[sec.id]}
          </div>
        );
      })}
    </div>
  );
});
