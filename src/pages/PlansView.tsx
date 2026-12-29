import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Infinity as InfinityIcon,
  Layers,
  LifeBuoy,
  Sparkles,
  Sprout,
  Zap,
} from 'lucide-react';
import { AppView, FeatureCatalogItem, KeyKhalieDatabase, User } from '@/src/types/contracts';
import { formatLimitValue, getManageableTenants } from '@/src/lib/access';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { playUiSound } from '@/src/lib/soundEffects';
import { RollingNumberTicker } from '@/src/components/ui/DataMotionPrimitives';
import { useDesktopTilt } from '@/src/components/ui/MotionPrimitives';
import { BreadcrumbTrail } from '@/src/components/layout/BreadcrumbTrail';
import {
  PLAN_FEATURE_GROUPS,
  PlanFeatureComparisonMatrix,
} from '@/src/components/ui/PlanFeatureComparisonMatrix';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { GRAPHICS_3D } from '@/src/data/defaults';

function renderPlanTierIcon(planId: string, isRecommended: boolean, className = 'w-5 h-5') {
  if (planId === 'growth') return <Crown className={className} />;
  if (planId === 'pro' || isRecommended) return <Zap className={className} />;
  return <Sprout className={className} />;
}

interface QuotaRingProps {
  label: string;
  raw: number;
  pct: number;
  accent?: boolean;
}

function QuotaRing({ label, raw, pct, accent = false }: QuotaRingProps) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const safePct = Math.max(10, Math.min(100, pct));
  const dashOffset = circumference - (safePct / 100) * circumference;
  const isUnlimited = raw < 0;

  return (
    <div className="flex flex-col items-center gap-1.5 text-center py-1">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            strokeWidth="5"
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ '--kk-ring-circumference': `${circumference}` } as React.CSSProperties}
            className={`kk-ring-arc ${
              isUnlimited
                ? 'stroke-emerald-600 dark:stroke-emerald-400'
                : accent
                  ? 'stroke-teal-700 dark:stroke-teal-400'
                  : 'stroke-slate-700 dark:stroke-slate-300'
            }`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {isUnlimited ? (
            <InfinityIcon className="w-5 h-5 text-emerald-700 dark:text-emerald-400" strokeWidth={2.5} />
          ) : (
            <span className="text-xs font-black tabular-nums text-slate-900 dark:text-slate-50">
              <RollingNumberTicker value={raw} formatter={(n) => formatLimitValue(Math.round(n))} />
            </span>
          )}
        </div>
      </div>
      <span className="text-[11px] font-semibold leading-4 text-slate-600 dark:text-slate-300">
        {label}
      </span>
      {isUnlimited && (
        <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 -mt-1">
          نامحدود
        </span>
      )}
    </div>
  );
}

interface PlansViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  onUpgradeTenantPlan: (tenantId: string, planId: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (view: AppView) => void;
  onOpenManagerTicket: () => void;
  bannerImage?: string;
}

export const PlansView = memo(function PlansView({
  db,
  currentUser,
  onUpgradeTenantPlan,
  onOpenAuth,
  onNavigate,
  onOpenManagerTicket,
  bannerImage,
}: PlansViewProps) {
  const activePlans = useMemo(
    () =>
      db.plans
        .filter((p) => p.isActive)
        .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99)),
    [db.plans],
  );
  const defaultPrimaryId = activePlans.find((p) => p.isRecommended)?.id ?? activePlans[0]?.id ?? '';
  const defaultSecondaryId =
    activePlans.find((p) => p.id !== defaultPrimaryId)?.id ?? defaultPrimaryId;

  const [mobileMatrixPlanId, setMobileMatrixPlanId] = useState<string>(defaultPrimaryId);
  const [mobileComparePlanId, setMobileComparePlanId] = useState<string>(defaultSecondaryId);
  const [mobileCompareMode, setMobileCompareMode] = useState<'all' | 'pair' | 'single'>('all');
  const [mobileGroupFilter, setMobileGroupFilter] = useState<'all' | FeatureCatalogItem['group']>('all');
  const [expandedFeatureKey, setExpandedFeatureKey] = useState<string | null>(null);
  const tierTilt = useDesktopTilt({ maxTiltDeg: 2.6 });

  const selectedMobilePlan =
    activePlans.find((p) => p.id === mobileMatrixPlanId) ?? activePlans[0];
  const selectedComparePlan =
    activePlans.find((p) => p.id === mobileComparePlanId && p.id !== selectedMobilePlan?.id) ??
    activePlans.find((p) => p.id !== selectedMobilePlan?.id) ??
    selectedMobilePlan;

  const manageableTenants = useMemo(
    () => getManageableTenants(db, currentUser),
    [db, currentUser],
  );
  const currentTenant =
    manageableTenants.length > 0 ? manageableTenants[0] : undefined;

  const totalCatalogCount = db.featureCatalog.length;

  const scrollToMatrix = () => {
    const el = document.getElementById('kk-plans-matrix');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToGroup = (groupId: FeatureCatalogItem['group']) => {
    playUiSound('tap');
    setMobileGroupFilter(groupId);
    scrollToMatrix();
  };

  const getPlanGroupCounts = (planFeatures: Record<string, boolean>) =>
    PLAN_FEATURE_GROUPS.map((grp) => {
      const items = db.featureCatalog.filter((f) => f.group === grp.id);
      const activeCount = items.filter((f) => f.globallyEnabled && Boolean(planFeatures[f.key])).length;
      return {
        id: grp.id,
        shortLabel: grp.shortLabel,
        activeCount,
        totalCount: items.length,
      };
    }).filter((g) => g.totalCount > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-12 space-y-6 sm:space-y-8">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: () => onNavigate('home') },
          { label: 'پلن‌ها و تعرفه‌ها' },
        ]}
      />
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 min-h-[168px] sm:min-h-[204px] p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 shadow-sm">
        <SafeImage
          src={bannerImage || GRAPHICS_3D.plansGrowth}
          alt="بنر سه‌بعدی رشد درآمد و مدیریت هوشمند نوبت کسب‌وکارها"
          priority
          className="absolute inset-0 w-full h-full object-cover object-left"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-slate-950/92 via-slate-950/74 to-teal-950/42"
        />
        <div className="relative z-10 flex items-start gap-3 flex-1 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-xl sm:text-3xl font-black text-white text-balance drop-shadow-xs">
              پلن‌های اشتراک و مقایسه امکانات
            </h1>
            <p className="text-xs sm:text-sm leading-6 text-slate-100/90 text-pretty max-w-2xl">
              تمامی امکانات و سقف‌های زیر به‌صورت زنده از تنظیمات پلتفرم خوانده می‌شوند.
            </p>
          </div>
        </div>
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="relative z-10 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>مدیریت پلن‌ها در پنل ادمین</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      {/* Mobile graphic animated plans spotlight */}
      {selectedMobilePlan && (() => {
        const plan = selectedMobilePlan;
        const activeIdx = Math.max(0, activePlans.findIndex((p) => p.id === plan.id));
        const isCurrent = currentTenant?.planId === plan.id;
        const isSpecial = Boolean(plan.isRecommended);
        const isGrowth = plan.id === 'growth';
        const maxRef = {
          services: Math.max(...activePlans.map((p) => (p.limits.maxServices < 0 ? 30 : p.limits.maxServices)), 1),
          gallery: Math.max(...activePlans.map((p) => (p.limits.maxGalleryItems < 0 ? 25 : p.limits.maxGalleryItems)), 1),
          bookings: Math.max(...activePlans.map((p) => (p.limits.maxMonthlyBookings < 0 ? 500 : p.limits.maxMonthlyBookings)), 1),
        };
        const quotaRows = [
          {
            label: 'خدمات مجاز',
            raw: plan.limits.maxServices,
            pct: plan.limits.maxServices < 0 ? 100 : Math.max(16, Math.round((plan.limits.maxServices / maxRef.services) * 100)),
          },
          {
            label: 'تصاویر گالری',
            raw: plan.limits.maxGalleryItems,
            pct: plan.limits.maxGalleryItems < 0 ? 100 : Math.max(16, Math.round((plan.limits.maxGalleryItems / maxRef.gallery) * 100)),
          },
          {
            label: 'نوبت ماهانه',
            raw: plan.limits.maxMonthlyBookings,
            pct: plan.limits.maxMonthlyBookings < 0 ? 100 : Math.max(16, Math.round((plan.limits.maxMonthlyBookings / maxRef.bookings) * 100)),
          },
        ];
        const customBullets = (plan.customHighlightBullets ?? []).map((b) => b.trim()).filter(Boolean);
        const fallbackBullets = db.featureCatalog
          .filter((f) => f.globallyEnabled && Boolean(plan.features[f.key]))
          .slice(0, 4)
          .map((f) => f.name);
        const bullets = customBullets.length > 0 ? customBullets : fallbackBullets;
        const count = Math.max(1, activePlans.length);

        return (
          <div className="md:hidden space-y-3.5">
            {/* Sliding pill plan switcher (RTL-aware transform) */}
            <div
              className="relative p-1 rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-slate-100/95 dark:bg-slate-900 overflow-hidden"
              role="tablist"
              aria-label="انتخاب پلن"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 right-1 rounded-xl bg-teal-700 dark:bg-teal-500 shadow-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `calc((100% - 0.5rem) / ${count})`,
                  transform: `translateX(-${activeIdx * 100}%)`,
                }}
              />
              <div
                className="relative z-10 grid"
                style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
              >
                {activePlans.map((p) => {
                  const active = p.id === plan.id;
                  return (
                    <button
                      key={`mob-sel-${p.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playUiSound('switch');
                        setMobileMatrixPlanId(p.id);
                      }}
                      className={`min-h-[60px] rounded-xl px-1.5 py-2 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                        active
                          ? 'text-white dark:text-slate-950'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-extrabold whitespace-nowrap flex items-center gap-1">
                        {renderPlanTierIcon(p.id, Boolean(p.isRecommended), 'w-3.5 h-3.5 shrink-0')}
                        <span>{p.name}</span>
                      </span>
                      <span className={`text-[10.5px] font-semibold tabular-nums whitespace-nowrap ${active ? 'opacity-95' : 'text-slate-500 dark:text-slate-400'}`}>
                        {p.monthlyPrice === 0 ? 'رایگان' : formatPersianPrice(p.monthlyPrice).replace(' تومان', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Graphic animated spotlight card */}
            <div
              key={plan.id}
              className={`kk-plan-card-enter kk-surface rounded-3xl overflow-hidden ${
                isSpecial ? 'border-2 border-teal-700 dark:border-teal-400 shadow-[0_20px_46px_-22px_rgba(15,118,110,0.45)]' : ''
              }`}
            >
              {/* Animated Shimmer Banner for Recommended Plan */}
              {isSpecial && (
                <div className="kk-ribbon-sheen relative overflow-hidden bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-4 py-2 text-center text-[11px] font-extrabold flex items-center justify-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{isCurrent ? 'پلن فعلی شما' : plan.badgeText?.trim() || 'پیشنهاد ویژه · انتخاب اول کسب‌وکارها'}</span>
                </div>
              )}

              {/* Expressive Graphic Header with subtle geometric emblem watermark */}
              <div
                className={`relative overflow-hidden px-5 pt-5 pb-4 border-b border-slate-200/80 dark:border-slate-800 ${
                  isSpecial
                    ? 'bg-gradient-to-bl from-teal-700/12 via-teal-500/5 to-transparent dark:from-teal-500/18 dark:via-teal-400/5'
                    : isGrowth
                      ? 'bg-gradient-to-bl from-emerald-700/10 via-slate-100/60 to-transparent dark:from-emerald-500/15 dark:via-slate-800/30'
                      : 'bg-gradient-to-bl from-slate-200/55 via-transparent to-transparent dark:from-slate-800/45'
                }`}
              >
                {/* Decorative corner icon watermark */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-5 -left-4 opacity-[0.06] dark:opacity-[0.09] text-slate-900 dark:text-white"
                >
                  {renderPlanTierIcon(plan.id, isSpecial, 'w-28 h-28')}
                </span>

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                          isSpecial
                            ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                            : isGrowth
                              ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950'
                              : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                        }`}
                      >
                        {renderPlanTierIcon(plan.id, isSpecial, 'w-5 h-5')}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-lg font-black text-slate-900 dark:text-slate-50 leading-tight">
                          پلن {plan.name}
                        </h2>
                        {!isSpecial && plan.badgeText && (
                          <span className="text-[10.5px] font-bold text-teal-700 dark:text-teal-400">
                            {isCurrent ? 'پلن فعلی شما' : plan.badgeText}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs leading-5 text-slate-600 dark:text-slate-300 max-w-[220px]">
                      {plan.audience}
                    </p>
                  </div>

                  <div className="text-left shrink-0 tabular-nums pt-0.5">
                    <div className={`text-xl font-black whitespace-nowrap ${isSpecial ? 'text-teal-800 dark:text-teal-300' : 'text-slate-900 dark:text-slate-50'}`}>
                      {plan.monthlyPrice === 0 ? 'رایگان' : formatPersianPrice(plan.monthlyPrice).replace(' تومان', '')}
                    </div>
                    {plan.monthlyPrice > 0 && (
                      <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                        تومان / ماه
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* 3 Animated Circular SVG Capacity Gauges */}
                <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800">
                  {quotaRows.map((row) => (
                    <QuotaRing
                      key={`${plan.id}-${row.label}`}
                      label={row.label}
                      raw={row.raw}
                      pct={row.pct}
                      accent={isSpecial || isGrowth}
                    />
                  ))}
                </div>

                {bullets.length > 0 && (
                  <ul className="kk-stagger space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                    {bullets.map((b, idx) => (
                      <li key={`${plan.id}-b-${idx}`} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                        <span className="leading-5 font-semibold">{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Categorized 7-group summary inside mobile card */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      خلاصه امکانات به تفکیک دسته
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileGroupFilter('all');
                        scrollToMatrix();
                      }}
                      className="text-[11px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
                    >
                      {toPersianDigits(
                        db.featureCatalog.filter(
                          (f) => f.globallyEnabled && Boolean(plan.features[f.key]),
                        ).length,
                      )}{' '}
                      از {toPersianDigits(totalCatalogCount)} مورد
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {getPlanGroupCounts(plan.features).map((grp) => (
                      <button
                        key={`mob-grp-${plan.id}-${grp.id}`}
                        type="button"
                        onClick={() => jumpToGroup(grp.id)}
                        className="flex items-center justify-between gap-1.5 rounded-xl bg-slate-100/85 dark:bg-slate-800/75 hover:bg-teal-50 dark:hover:bg-teal-950/40 px-2.5 py-1.5 text-[11px] text-right transition-colors cursor-pointer"
                      >
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {grp.shortLabel}
                        </span>
                        <span className="font-extrabold tabular-nums text-teal-700 dark:text-teal-300 shrink-0">
                          {toPersianDigits(grp.activeCount)}/{toPersianDigits(grp.totalCount)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    playUiSound('tap');
                    if (currentTenant) {
                      onUpgradeTenantPlan(currentTenant.id, plan.id);
                    } else {
                      onOpenAuth('register');
                    }
                  }}
                  className={`kk-btn-sweep relative w-full min-h-[48px] rounded-2xl py-3 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isSpecial
                      ? 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 shadow-md'
                      : isGrowth
                        ? 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950'
                  }`}
                >
                  <span>
                    {isCurrent
                      ? 'فعال روی کسب‌وکار شما'
                      : currentTenant
                        ? `تغییر آزمایشی به ${plan.name}`
                        : isSpecial
                          ? 'شروع با پلن پیشنهادی'
                          : `شروع با پلن ${plan.name}`}
                  </span>
                  {!isCurrent && <ArrowLeft className="w-4 h-4 kk-arrow-glide" />}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Desktop Pricing cards */}
      <div className="hidden md:grid md:grid-cols-3 gap-6 items-stretch pt-2">
        {activePlans.map((plan) => {
          const isCurrent = currentTenant?.planId === plan.id;
          const isSpecial = Boolean(plan.isRecommended);
          const badgeLabel = isCurrent
            ? 'پلن فعلی شما'
            : plan.badgeText?.trim() || (isSpecial ? 'پیشنهاد ویژه' : '');

          return (
            <div
              key={plan.id}
              onPointerMove={tierTilt.onPointerMove}
              onPointerLeave={tierTilt.onPointerLeave}
              className={`kk-card-interactive kk-tilt-card kk-spotlight-card relative overflow-hidden rounded-2xl flex flex-col justify-between transition-all ${
                isSpecial
                  ? 'border-2 border-teal-700 dark:border-teal-400 bg-gradient-to-b from-teal-50/90 via-white to-white dark:from-teal-950/55 dark:via-slate-900 dark:to-slate-900 shadow-[0_22px_50px_-20px_rgba(15,118,110,0.42)] md:-translate-y-2 md:scale-[1.03] z-10'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              {/* Standout full-width shimmer ribbon for special-offer / recommended plan */}
              {isSpecial && (
                <div className="kk-ribbon-sheen relative overflow-hidden bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-4 py-2 text-center text-[11.5px] font-extrabold tracking-wide flex items-center justify-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{badgeLabel || 'پیشنهاد ویژه'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="opacity-90 font-semibold">انتخاب اول کسب‌وکارها</span>
                </div>
              )}

              {/* Decorative corner watermark emblem */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-14 -left-6 opacity-[0.045] dark:opacity-[0.08] text-slate-900 dark:text-white"
              >
                {renderPlanTierIcon(plan.id, isSpecial, 'w-32 h-32')}
              </span>

              <div className="relative z-10 p-6 flex flex-col justify-between flex-1">
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isSpecial
                                ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                                : plan.id === 'growth'
                                  ? 'bg-emerald-700 dark:bg-emerald-500 text-white dark:text-slate-950'
                                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                            }`}
                          >
                            {renderPlanTierIcon(plan.id, isSpecial, 'w-4 h-4')}
                          </span>
                          <h2 className={`text-xl font-extrabold ${isSpecial ? 'text-teal-900 dark:text-teal-100' : 'text-slate-900 dark:text-slate-50'}`}>
                            {plan.name}
                          </h2>
                          {!isSpecial && badgeLabel && (
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 ${
                                isCurrent ? TOPIC_STYLES.emerald.numberBox : TOPIC_STYLES.indigo.numberBox
                              }`}
                            >
                              {badgeLabel}
                            </span>
                          )}
                          {isSpecial && isCurrent && (
                            <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
                              فعال روی مجموعه شما
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                          {plan.audience}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    <div className={`text-2xl font-black tabular-nums ${isSpecial ? 'text-teal-800 dark:text-teal-300' : 'text-slate-900 dark:text-slate-50'}`}>
                      {formatPersianPrice(plan.monthlyPrice)}
                    </div>
                    {plan.monthlyPrice > 0 && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        تعرفه ماهانه اشتراک کسب‌وکار
                      </div>
                    )}
                  </div>

                  <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-sm border-t border-slate-200/80 dark:border-slate-800">
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>تعداد خدمات مجاز</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatLimitValue(plan.limits.maxServices)}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>تعداد تصاویر گالری</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatLimitValue(plan.limits.maxGalleryItems)}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>سقف نوبت ماهانه</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                        {formatLimitValue(plan.limits.maxMonthlyBookings)}
                      </span>
                    </div>
                  </div>

                  {/* Custom highlights first if defined by Admin, otherwise top catalog features */}
                  {(() => {
                    const customBullets = (plan.customHighlightBullets ?? [])
                      .map((b) => b.trim())
                      .filter(Boolean);

                    if (customBullets.length > 0) {
                      return (
                        <ul className="grid grid-cols-1 gap-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                          {customBullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                              <Check className={`w-3.5 h-3.5 shrink-0 ${isSpecial ? 'text-teal-700 dark:text-teal-400' : 'text-emerald-600 dark:text-emerald-400'}`} strokeWidth={2.5} />
                              <span className={isSpecial ? 'font-semibold' : ''}>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      );
                    }

                    const priorityKeys = [
                      'qr_poster',
                      'offline_calendar',
                      'online_payment',
                      'sms_reminder',
                      'remove_branding',
                      'custom_branding',
                      'direct_contact',
                      'gallery_portfolio',
                    ];
                    const activeFeatures = db.featureCatalog
                      .filter((f) => f.globallyEnabled && Boolean(plan.features[f.key]))
                      .sort((a, b) => {
                        const ia = priorityKeys.indexOf(a.key);
                        const ib = priorityKeys.indexOf(b.key);
                        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
                      })
                      .slice(0, 4);
                    if (activeFeatures.length === 0) return null;
                    return (
                      <ul className="grid grid-cols-1 gap-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                        {activeFeatures.map((feat) => (
                          <li key={feat.key} className="flex items-center gap-2">
                            <Check className={`w-3.5 h-3.5 shrink-0 ${isSpecial ? 'text-teal-700 dark:text-teal-400' : 'text-emerald-600 dark:text-emerald-400'}`} strokeWidth={2.5} />
                            <span className={isSpecial ? 'font-semibold' : ''}>{feat.name}</span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}

                  {/* Categorized 7-group summary inside desktop plan card */}
                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        تفکیک امکانات در ۷ دسته
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileGroupFilter('all');
                          scrollToMatrix();
                        }}
                        className="text-[11px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer tabular-nums"
                      >
                        {toPersianDigits(
                          db.featureCatalog.filter(
                            (f) => f.globallyEnabled && Boolean(plan.features[f.key]),
                          ).length,
                        )}{' '}
                        از {toPersianDigits(totalCatalogCount)}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {getPlanGroupCounts(plan.features).map((grp) => (
                        <button
                          key={`desk-grp-${plan.id}-${grp.id}`}
                          type="button"
                          onClick={() => jumpToGroup(grp.id)}
                          className="flex items-center justify-between gap-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/75 hover:bg-teal-50 dark:hover:bg-teal-950/40 px-2 py-1 text-[11px] text-right transition-colors cursor-pointer"
                        >
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {grp.shortLabel}
                          </span>
                          <span className="font-extrabold tabular-nums text-teal-700 dark:text-teal-300 shrink-0">
                            {toPersianDigits(grp.activeCount)}/{toPersianDigits(grp.totalCount)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    if (currentTenant) {
                      onUpgradeTenantPlan(currentTenant.id, plan.id);
                    } else {
                      onOpenAuth('register');
                    }
                  }}
                  className={`mt-6 w-full min-h-[46px] rounded-xl py-2.5 text-sm font-extrabold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                    isSpecial
                      ? 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 shadow-md'
                      : 'border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 hover:border-teal-600 dark:hover:border-teal-400'
                  }`}
                >
                  {isCurrent
                    ? 'فعال روی کسب‌وکار شما'
                    : currentTenant
                      ? `تغییر آزمایشی به ${plan.name}`
                      : isSpecial
                        ? 'شروع با پلن پیشنهادی'
                        : 'شروع با این پلن'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <PlanFeatureComparisonMatrix
        activePlans={activePlans}
        featureCatalog={db.featureCatalog}
        mobileMatrixPlanId={mobileMatrixPlanId}
        setMobileMatrixPlanId={setMobileMatrixPlanId}
        mobileComparePlanId={mobileComparePlanId}
        setMobileComparePlanId={setMobileComparePlanId}
        mobileCompareMode={mobileCompareMode}
        setMobileCompareMode={setMobileCompareMode}
        groupFilter={mobileGroupFilter}
        setGroupFilter={setMobileGroupFilter}
        expandedFeatureKey={expandedFeatureKey}
        setExpandedFeatureKey={setExpandedFeatureKey}
      />

      {/* Manager Support Ticket Notice */}
      <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
            <LifeBuoy className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
              پشتیبانی تیکتی مستقیم برای همه مدیران کسب‌وکار
            </h3>
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
              مدیران کسب‌وکار در تمام پلن‌ها می‌توانند برای راهنمایی فنی، مشاوره انتخاب پلن یا ثبت درخواست ویژگی جدید مستقیماً از پنل خود تیکت ارسال کنند.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenManagerTicket}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shrink-0 cursor-pointer ${TOPIC_STYLES.teal.solidBg}`}
        >
          <span>ارسال تیکت پشتیبانی</span>
          <ArrowLeft className="w-4 h-4 kk-arrow-glide" />
        </button>
      </div>
    </div>
  );
});
