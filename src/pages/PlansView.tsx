import { useMemo, useState } from 'react';
import { Check, Info, Minus, ArrowLeft, Layers, LifeBuoy } from 'lucide-react';
import { AppView, FeatureCatalogItem, KeyKhalieDatabase, User } from '@/src/types/contracts';
import { formatLimitValue } from '@/src/lib/access';
import { formatPersianPrice } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';

interface PlansViewProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  onUpgradeTenantPlan: (tenantId: string, planId: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (view: AppView) => void;
  onOpenManagerTicket: () => void;
}

export function PlansView({
  db,
  currentUser,
  onUpgradeTenantPlan,
  onOpenAuth,
  onNavigate,
  onOpenManagerTicket,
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

  const selectedMobilePlan =
    activePlans.find((p) => p.id === mobileMatrixPlanId) ?? activePlans[0];
  const selectedComparePlan =
    activePlans.find((p) => p.id === mobileComparePlanId && p.id !== selectedMobilePlan?.id) ??
    activePlans.find((p) => p.id !== selectedMobilePlan?.id) ??
    selectedMobilePlan;

  const filteredCatalog = useMemo(
    () =>
      mobileGroupFilter === 'all'
        ? db.featureCatalog
        : db.featureCatalog.filter((f) => f.group === mobileGroupFilter),
    [db.featureCatalog, mobileGroupFilter],
  );

  const currentTenant =
    currentUser?.role === 'manager' && currentUser.tenantId
      ? db.tenants.find((t) => t.id === currentUser.tenantId)
      : undefined;

  const groupLabels: Record<string, string> = {
    profile: 'پروفایل و نمایش خدمات',
    booking: 'رزرو و پرداخت',
    growth: 'رشد و ارتباط با مشتری',
    branding: 'برندسازی و شخصی‌سازی',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-12 space-y-6 sm:space-y-8">
      <div className="pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div className="flex items-start gap-3 max-w-3xl">
          <Layers className="w-6 h-6 text-teal-700 dark:text-teal-400 shrink-0 mt-1" aria-hidden="true" />
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 text-balance">
              پلن‌های اشتراک و مقایسه امکانات
            </h1>
            <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300 text-pretty">
              تمامی امکانات و سقف‌های زیر به‌صورت زنده از تنظیمات پلتفرم خوانده می‌شوند.
            </p>
          </div>
        </div>
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>مدیریت پلن‌ها در پنل ادمین</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      {/* Pricing cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch pt-2">
        {activePlans.map((plan) => {
          const isCurrent = currentTenant?.planId === plan.id;
          const isSpecial = Boolean(plan.isRecommended);
          const badgeLabel = isCurrent
            ? 'پلن فعلی شما'
            : plan.badgeText?.trim() || (isSpecial ? 'پیشنهاد ویژه' : '');

          return (
            <div
              key={plan.id}
              className={`kk-card-interactive relative overflow-hidden rounded-2xl flex flex-col justify-between transition-all ${
                isSpecial
                  ? 'border-2 border-teal-700 dark:border-blue-400 bg-gradient-to-b from-teal-50/90 via-white to-white dark:from-blue-950/55 dark:via-slate-900 dark:to-slate-900 shadow-[0_22px_50px_-20px_rgba(15,118,110,0.42)] dark:shadow-[0_22px_50px_-18px_rgba(59,130,246,0.4)] md:-translate-y-2 md:scale-[1.03] z-10'
                  : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              {/* Standout full-width ribbon for special-offer / recommended plan */}
              {isSpecial && (
                <div className="bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 px-4 py-2 text-center text-[11.5px] font-extrabold tracking-wide flex items-center justify-center gap-1.5">
                  <span>{badgeLabel || 'پیشنهاد ویژه'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="opacity-90 font-semibold">انتخاب اول کسب‌وکارها</span>
                </div>
              )}

              <div className="p-4 sm:p-6 flex flex-col justify-between flex-1">
                <div className="space-y-3 sm:space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className={`text-lg sm:text-xl font-extrabold ${isSpecial ? 'text-teal-900 dark:text-blue-100' : 'text-slate-900 dark:text-slate-50'}`}>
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

                    {/* Mobile dedicated full-width price row */}
                    <div className="md:hidden pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-baseline justify-between gap-2 tabular-nums">
                      <div className={`text-xl font-black whitespace-nowrap ${isSpecial ? 'text-teal-800 dark:text-blue-300' : 'text-slate-900 dark:text-slate-50'}`}>
                        {formatPersianPrice(plan.monthlyPrice)}
                      </div>
                      {plan.monthlyPrice > 0 && (
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          اشتراک ماهانه
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="hidden md:block pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    <div className={`text-2xl font-black tabular-nums ${isSpecial ? 'text-teal-800 dark:text-blue-300' : 'text-slate-900 dark:text-slate-50'}`}>
                      {formatPersianPrice(plan.monthlyPrice)}
                    </div>
                    {plan.monthlyPrice > 0 && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        تعرفه ماهانه اشتراک کسب‌وکار
                      </div>
                    )}
                  </div>

                  {/* Compact horizontal 3-stat strip on mobile */}
                  <div className={`grid grid-cols-3 md:hidden divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800 rounded-xl py-2.5 text-center border ${isSpecial ? 'bg-teal-50/70 dark:bg-blue-950/35 border-teal-200/80 dark:border-blue-800/70' : 'bg-slate-50/90 dark:bg-slate-950/60 border-slate-200/75 dark:border-slate-800'}`}>
                    <div className="px-1.5 space-y-0.5">
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">تعداد خدمات</div>
                      <div className="text-xs font-extrabold tabular-nums text-teal-700 dark:text-blue-300">
                        {formatLimitValue(plan.limits.maxServices)}
                      </div>
                    </div>
                    <div className="px-1.5 space-y-0.5">
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">تصاویر گالری</div>
                      <div className="text-xs font-extrabold tabular-nums text-teal-700 dark:text-blue-300">
                        {formatLimitValue(plan.limits.maxGalleryItems)}
                      </div>
                    </div>
                    <div className="px-1.5 space-y-0.5">
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">نوبت ماهانه</div>
                      <div className="text-xs font-extrabold tabular-nums text-teal-700 dark:text-blue-300">
                        {formatLimitValue(plan.limits.maxMonthlyBookings)}
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:block divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm border-t border-slate-200/80 dark:border-slate-800">
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>تعداد خدمات مجاز</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-blue-300">
                        {formatLimitValue(plan.limits.maxServices)}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>تعداد تصاویر گالری</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-blue-300">
                        {formatLimitValue(plan.limits.maxGalleryItems)}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                      <span>سقف نوبت ماهانه</span>
                      <span className="font-bold tabular-nums text-teal-700 dark:text-blue-300">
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
                        <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-x-3 gap-y-1.5 pt-1.5 md:pt-2 md:border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                          {customBullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                              <Check className={`w-3.5 h-3.5 shrink-0 ${isSpecial ? 'text-teal-700 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`} strokeWidth={2.5} />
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
                      <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-x-3 gap-y-1.5 pt-1.5 md:pt-2 md:border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                        {activeFeatures.map((feat) => (
                          <li key={feat.key} className="flex items-center gap-2">
                            <Check className={`w-3.5 h-3.5 shrink-0 ${isSpecial ? 'text-teal-700 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'}`} strokeWidth={2.5} />
                            <span className={`truncate ${isSpecial ? 'font-semibold' : ''}`}>{feat.name}</span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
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
                  className={`mt-4 sm:mt-6 w-full min-h-[46px] rounded-xl py-2.5 text-xs sm:text-sm font-extrabold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                    isSpecial
                      ? 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 shadow-md'
                      : 'border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 hover:border-teal-600 dark:hover:border-blue-400'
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

      {/* Dynamic Feature Comparison Matrix (Mobile Interactive Side-by-Side + Desktop Table) */}
      <div className="kk-surface rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-300/75 dark:border-slate-700/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
              مقایسه کامل امکانات پلن‌ها
            </h2>
          </div>

          {/* Mobile mode switcher & category filter */}
          <div className="md:hidden space-y-2.5">
            {activePlans.length >= 2 && (
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'all', label: 'همه پلن‌ها' },
                    { id: 'pair', label: 'مقایسه دوتایی' },
                    { id: 'single', label: 'تک‌پلن' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setMobileCompareMode(mode.id)}
                    className={`min-h-[34px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      mobileCompareMode === mode.id
                        ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {mobileCompareMode === 'pair' && activePlans.length >= 2 && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                    پلن اول
                  </label>
                  <select
                    value={selectedMobilePlan?.id ?? ''}
                    onChange={(e) => setMobileMatrixPlanId(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    {activePlans.map((plan) => (
                      <option key={`m-a-${plan.id}`} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                    مقایسه با
                  </label>
                  <select
                    value={selectedComparePlan?.id ?? ''}
                    onChange={(e) => setMobileComparePlanId(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    {activePlans
                      .filter((p) => p.id !== selectedMobilePlan?.id)
                      .map((plan) => (
                        <option key={`m-b-${plan.id}`} value={plan.id}>
                          {plan.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            )}

            {mobileCompareMode === 'single' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activePlans.map((plan) => {
                  const active = selectedMobilePlan?.id === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setMobileMatrixPlanId(plan.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                        active
                          ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 border-transparent'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {plan.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Category filter chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'همه امکانات' },
                  { id: 'profile', label: 'پروفایل' },
                  { id: 'booking', label: 'رزرو و پرداخت' },
                  { id: 'growth', label: 'رشد و وفاداری' },
                  { id: 'branding', label: 'برندسازی' },
                ] as const
              ).map((cat) => (
                <button
                  key={`fgrp-${cat.id}`}
                  type="button"
                  onClick={() => setMobileGroupFilter(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                    mobileGroupFilter === cat.id
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-transparent'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Clean Comparison Matrix */}
        {selectedMobilePlan && (
          <div className="md:hidden">
            {mobileCompareMode === 'pair' && selectedComparePlan && selectedComparePlan.id !== selectedMobilePlan.id && (
              <div className="grid grid-cols-[minmax(0,1fr)_72px_72px] gap-2 px-4 py-2.5 bg-slate-100/90 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                <span>قابلیت</span>
                <span className="text-center leading-4">{selectedMobilePlan.name}</span>
                <span className="text-center leading-4">{selectedComparePlan.name}</span>
              </div>
            )}
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredCatalog.map((feature) => {
                const isExpanded = expandedFeatureKey === feature.key;

                if (mobileCompareMode === 'all') {
                  return (
                    <div key={feature.key} className="px-4 py-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-5">
                            {feature.name}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            {groupLabels[feature.group] ?? feature.group}
                          </div>
                        </div>
                        {feature.description && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFeatureKey((prev) =>
                                prev === feature.key ? null : feature.key,
                              )
                            }
                            aria-expanded={isExpanded}
                            aria-label={`توضیحات ${feature.name}`}
                            className="w-6 h-6 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer shrink-0"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isExpanded && feature.description && (
                        <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 rounded-lg px-2.5 py-1.5">
                          {feature.description}
                        </p>
                      )}

                      <div
                        className="grid gap-1.5"
                        style={{ gridTemplateColumns: `repeat(${Math.min(activePlans.length, 4)}, minmax(0, 1fr))` }}
                      >
                        {activePlans.map((plan) => {
                          const enabled =
                            feature.globallyEnabled && Boolean(plan.features[feature.key]);
                          return (
                            <div
                              key={`${feature.key}-${plan.id}`}
                              className={`rounded-xl px-2 py-1.5 text-center border flex flex-col items-center justify-center gap-1 ${
                                enabled
                                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30'
                                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
                              }`}
                            >
                              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 leading-3.5">
                                {plan.name}
                              </span>
                              {enabled ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" strokeWidth={2.7} />
                              ) : (
                                <Minus className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }

                const enabledA =
                  feature.globallyEnabled && Boolean(selectedMobilePlan.features[feature.key]);
                const enabledB =
                  selectedComparePlan &&
                  feature.globallyEnabled &&
                  Boolean(selectedComparePlan.features[feature.key]);
                const isTwoCol =
                  mobileCompareMode === 'pair' &&
                  selectedComparePlan &&
                  selectedComparePlan.id !== selectedMobilePlan.id;

                return (
                  <div key={feature.key} className="px-4 py-2.5 space-y-1.5">
                    <div
                      className={
                        isTwoCol
                          ? 'grid grid-cols-[minmax(0,1fr)_72px_72px] gap-2 items-center'
                          : 'flex items-center justify-between gap-2.5'
                      }
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-5">
                          {feature.name}
                        </span>
                        {feature.description && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFeatureKey((prev) =>
                                prev === feature.key ? null : feature.key,
                              )
                            }
                            aria-expanded={isExpanded}
                            aria-label={`توضیحات ${feature.name}`}
                            className="w-5 h-5 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer shrink-0"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isTwoCol ? (
                        <>
                          <div className="flex justify-center">
                            {enabledA ? (
                              <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                              </span>
                            ) : (
                              <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                            )}
                          </div>
                          <div className="flex justify-center">
                            {enabledB ? (
                              <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                              </span>
                            ) : (
                              <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 shrink-0">
                          {enabledA ? (
                            <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                          )}
                        </div>
                      )}
                    </div>
                    {isExpanded && feature.description && (
                      <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 rounded-lg px-2.5 py-1.5">
                        {feature.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop Full Comparison Table (slim 1-line rows with on-demand description toggle) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-slate-300/75 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-950/60 text-xs font-bold text-slate-700 dark:text-slate-200">
                <th className="py-3 px-5">قابلیت</th>
                <th className="py-3 px-4 whitespace-nowrap">دسته</th>
                <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                {activePlans.map((plan) => (
                  <th key={plan.id} className="py-3 px-4 text-center whitespace-nowrap">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {db.featureCatalog.map((feature) => {
                const isExpanded = expandedFeatureKey === feature.key;
                return (
                  <tr
                    key={feature.key}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                          {feature.name}
                        </span>
                        {feature.description && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFeatureKey((prev) =>
                                prev === feature.key ? null : feature.key,
                              )
                            }
                            aria-expanded={isExpanded}
                            aria-label={`توضیحات ${feature.name}`}
                            title="نمایش توضیح قابلیت"
                            className={`w-5 h-5 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                              isExpanded
                                ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                                : 'text-slate-400 hover:text-teal-700 dark:hover:text-blue-400'
                            }`}
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {isExpanded && feature.description && (
                        <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 mt-1">
                          {feature.description}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {groupLabels[feature.group] ?? feature.group}
                    </td>
                    <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                      {feature.globallyEnabled ? (
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          فعال
                        </span>
                      ) : (
                        <span className="font-bold text-rose-700 dark:text-rose-300">
                          غیرفعال
                        </span>
                      )}
                    </td>
                    {activePlans.map((plan) => {
                      const enabled = feature.globallyEnabled && Boolean(plan.features[feature.key]);
                      return (
                        <td key={plan.id} className="py-2.5 px-4 text-center">
                          {enabled ? (
                            <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
}
