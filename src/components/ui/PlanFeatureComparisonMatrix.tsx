import { memo, useMemo, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  Check,
  HeartHandshake,
  Info,
  Minus,
  Palette,
  Radio,
  Search,
  Sparkles,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import type { FeatureCatalogItem, SubscriptionPlan } from '@/src/types/contracts';

export interface FeatureGroupMeta {
  id: FeatureCatalogItem['group'];
  label: string;
  shortLabel: string;
  description: string;
}

export const PLAN_FEATURE_GROUPS: FeatureGroupMeta[] = [
  {
    id: 'profile',
    label: 'پروفایل و ویترین اختصاصی',
    shortLabel: 'پروفایل',
    description: 'صفحه اختصاصی، تعرفه، گالری آلبومی، آدرس کوتاه و نظرات واقعی مشتریان',
  },
  {
    id: 'booking',
    label: 'رزرو آنلاین، چیدمان و پرداخت',
    shortLabel: 'رزرو و پرداخت',
    description: 'بیعانه، لغو هوشمند، لیست انتظار، چیدمان میز کافه/گیم‌نت و رزرو گروهی',
  },
  {
    id: 'operations',
    label: 'عملیات زنده و پذیرش حضوری',
    shortLabel: 'عملیات و صف',
    description: 'نوبت دستی تلفنی، ساعت کاری امروز، صف حضوری NFC، تاخیر زنجیره‌ای و QR میز',
  },
  {
    id: 'growth',
    label: 'رشد، کشف و بازاریابی',
    shortLabel: 'رشد و پیامک',
    description: 'یادآور و کمپین پیامکی، تخفیف ساعت طلایی، رادار آزاد و گزارش خروجی CSV',
  },
  {
    id: 'loyalty',
    label: 'وفاداری، کیف پول و پرونده مشتری',
    shortLabel: 'وفاداری و CRM',
    description: 'CRM مشتریان VIP، کد تخفیف، پکیج، کارت هدیه، کیف پول و پاسپورت خدمت',
  },
  {
    id: 'branches',
    label: 'چندشعبه‌ای، تجهیزات و پشتیبانی',
    shortLabel: 'شعب و پشتیبانی',
    description: 'مدیریت چندشعبه‌ای و نقش تیمی، استند لمسی NFC و پشتیبانی تیکتی مستقیم',
  },
  {
    id: 'branding',
    label: 'برندسازی و اعتماد',
    shortLabel: 'برندسازی',
    description: 'رنگ‌بندی و چیدمان دلخواه بخش‌ها، اشتراک سریع، تیک آبی و حذف امضای پلتفرم',
  },
];

function GroupIcon({ group, className = 'w-4 h-4' }: { group: FeatureCatalogItem['group']; className?: string }) {
  switch (group) {
    case 'profile':
      return <Store className={className} />;
    case 'booking':
      return <CalendarCheck className={className} />;
    case 'operations':
      return <Radio className={className} />;
    case 'growth':
      return <TrendingUp className={className} />;
    case 'loyalty':
      return <HeartHandshake className={className} />;
    case 'branches':
      return <Building2 className={className} />;
    case 'branding':
      return <Palette className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface PlanFeatureComparisonMatrixProps {
  activePlans: SubscriptionPlan[];
  featureCatalog: FeatureCatalogItem[];
  mobileMatrixPlanId: string;
  setMobileMatrixPlanId: (id: string) => void;
  mobileComparePlanId: string;
  setMobileComparePlanId: (id: string) => void;
  mobileCompareMode: 'all' | 'pair' | 'single';
  setMobileCompareMode: (mode: 'all' | 'pair' | 'single') => void;
  groupFilter: 'all' | FeatureCatalogItem['group'];
  setGroupFilter: (group: 'all' | FeatureCatalogItem['group']) => void;
  expandedFeatureKey: string | null;
  setExpandedFeatureKey: (updater: (prev: string | null) => string | null) => void;
}

export const PlanFeatureComparisonMatrix = memo(function PlanFeatureComparisonMatrix({
  activePlans,
  featureCatalog,
  mobileMatrixPlanId,
  setMobileMatrixPlanId,
  mobileComparePlanId,
  setMobileComparePlanId,
  mobileCompareMode,
  setMobileCompareMode,
  groupFilter,
  setGroupFilter,
  expandedFeatureKey,
  setExpandedFeatureKey,
}: PlanFeatureComparisonMatrixProps) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedMobilePlan =
    activePlans.find((p) => p.id === mobileMatrixPlanId) ?? activePlans[0];
  const selectedComparePlan =
    activePlans.find((p) => p.id === mobileComparePlanId && p.id !== selectedMobilePlan?.id) ??
    activePlans.find((p) => p.id !== selectedMobilePlan?.id) ??
    selectedMobilePlan;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const groupedSections = useMemo(() => {
    const byGroup = new Map<FeatureCatalogItem['group'], FeatureCatalogItem[]>();
    for (const item of featureCatalog) {
      if (normalizedQuery) {
        const hay = `${item.name} ${item.description ?? ''} ${item.key}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      if (onlyDifferences && activePlans.length >= 2) {
        const states = activePlans.map(
          (p) => item.globallyEnabled && Boolean(p.features[item.key]),
        );
        const allSame = states.every((v) => v === states[0]);
        if (allSame) continue;
      }
      const list = byGroup.get(item.group) ?? [];
      list.push(item);
      byGroup.set(item.group, list);
    }

    return PLAN_FEATURE_GROUPS.filter((g) => groupFilter === 'all' || g.id === groupFilter)
      .map((meta) => ({
        meta,
        items: byGroup.get(meta.id) ?? [],
      }))
      .filter((section) => section.items.length > 0);
  }, [activePlans, featureCatalog, groupFilter, normalizedQuery, onlyDifferences]);

  const totalByGroup = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of featureCatalog) {
      counts.set(item.group, (counts.get(item.group) ?? 0) + 1);
    }
    return counts;
  }, [featureCatalog]);

  const visibleCount = useMemo(
    () => groupedSections.reduce((acc, s) => acc + s.items.length, 0),
    [groupedSections],
  );

  return (
    <section id="kk-plans-matrix" className="kk-surface rounded-2xl overflow-hidden scroll-mt-24">
      {/* Header + Unified Category Filter (Mobile + Desktop) */}
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-300/75 dark:border-slate-700/80 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
              مقایسه کامل امکانات پلن‌ها به تفکیک گروه
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              نمایش {toPersianDigits(visibleCount)} از {toPersianDigits(featureCatalog.length)} قابلیت واقعی پلتفرم در {toPersianDigits(PLAN_FEATURE_GROUPS.length)} گروه تخصصی
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64 min-w-[180px]">
              <label htmlFor="kk-plans-feature-search" className="sr-only">
                جستجو در بین امکانات پلن‌ها
              </label>
              <Search className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                id="kk-plans-feature-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="جستجو در بین امکانات پلن‌ها (مثلاً پیامک، کیف پول، کافه)"
                className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pr-9 pl-8 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/35 dark:focus:ring-blue-400/35"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              aria-pressed={onlyDifferences}
              onClick={() => setOnlyDifferences((prev) => !prev)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl border px-3 py-2 min-h-[38px] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                onlyDifferences
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-blue-400 dark:bg-blue-500 dark:text-slate-950'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400'
              }`}
            >
              <span>فقط تفاوت پلن‌ها</span>
            </button>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          برای پیدا کردن سریع هر امکان (مثل پیامک تولد، جریمه لغو، کافه یا کیف پول) عنوان آن را در کادر بالا بنویسید.
        </p>

        {/* Unified Category Filter Tabs (Desktop & Mobile) */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="فیلتر گروه امکانات">
          <button
            type="button"
            role="tab"
            aria-selected={groupFilter === 'all'}
            onClick={() => setGroupFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-[11.5px] font-bold cursor-pointer border transition-colors whitespace-nowrap ${
              groupFilter === 'all'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-transparent'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            همه گروه‌ها ({toPersianDigits(featureCatalog.length)})
          </button>
          {PLAN_FEATURE_GROUPS.map((g) => {
            const count = totalByGroup.get(g.id) ?? 0;
            if (count === 0) return null;
            const active = groupFilter === g.id;
            return (
              <button
                key={`grp-tab-${g.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGroupFilter(g.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] font-semibold cursor-pointer border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 border-transparent'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-600/60 dark:hover:border-blue-400/60'
                }`}
              >
                {g.shortLabel} ({toPersianDigits(count)})
              </button>
            );
          })}
        </div>

        {/* Mobile Mode Switcher */}
        <div className="md:hidden space-y-2.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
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
                <SmartSelect
                  compact
                  value={selectedMobilePlan?.id ?? ''}
                  title="انتخاب پلن اول"
                  onChange={(val) => setMobileMatrixPlanId(val)}
                  options={activePlans.map((plan) => ({
                    value: plan.id,
                    label: plan.name,
                  }))}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  مقایسه با
                </label>
                <SmartSelect
                  compact
                  value={selectedComparePlan?.id ?? ''}
                  title="انتخاب پلن دوم برای مقایسه"
                  onChange={(val) => setMobileComparePlanId(val)}
                  options={activePlans
                    .filter((p) => p.id !== selectedMobilePlan?.id)
                    .map((plan) => ({
                      value: plan.id,
                      label: plan.name,
                    }))}
                />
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
        </div>
      </div>

      {/* Empty state if filter leaves 0 items */}
      {groupedSections.length === 0 && (
        <div className="px-6 py-10 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {normalizedQuery
              ? `قابلیتی مطابق عبارت «${searchQuery.trim()}» پیدا نشد.`
              : 'در این گروه تفاوتی بین پلن‌ها وجود ندارد.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setOnlyDifferences(false);
              setSearchQuery('');
              setGroupFilter('all');
            }}
            className="text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            نمایش همه امکانات
          </button>
        </div>
      )}

      {/* Mobile Grouped Comparison List */}
      {selectedMobilePlan && groupedSections.length > 0 && (
        <div className="md:hidden">
          {mobileCompareMode === 'pair' &&
            selectedComparePlan &&
            selectedComparePlan.id !== selectedMobilePlan.id && (
              <div className="grid grid-cols-[minmax(0,1fr)_64px_64px] gap-2 px-4 py-2 bg-slate-100/90 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                <span>قابلیت</span>
                <span className="text-center leading-4">{selectedMobilePlan.name}</span>
                <span className="text-center leading-4">{selectedComparePlan.name}</span>
              </div>
            )}

          {groupedSections.map(({ meta, items }) => (
            <div key={`mob-grp-${meta.id}`}>
              <div className="px-4 py-2.5 bg-slate-100/80 dark:bg-slate-950/70 border-y border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-teal-700 dark:text-blue-400 shrink-0">
                    <GroupIcon group={meta.id} className="w-3.5 h-3.5" />
                  </span>
                  <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {meta.label}
                  </h3>
                </div>
                <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {toPersianDigits(items.length)} مورد
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {items.map((feature) => {
                  const isExpanded = expandedFeatureKey === feature.key;

                  if (mobileCompareMode === 'all') {
                    return (
                      <div key={feature.key} className="px-4 py-3 space-y-2">
                        <div className="space-y-0.5">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-5 break-words">
                            {feature.name}
                          </div>
                          {feature.description && (
                            <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 break-words">
                              {feature.description}
                            </p>
                          )}
                        </div>

                        <div
                          className="grid gap-1.5"
                          style={{
                            gridTemplateColumns: `repeat(${Math.min(activePlans.length, 4)}, minmax(0, 1fr))`,
                          }}
                        >
                          {activePlans.map((plan) => {
                            const enabled =
                              feature.globallyEnabled && Boolean(plan.features[feature.key]);
                            return (
                              <div
                                key={`${feature.key}-${plan.id}`}
                                className={`rounded-lg px-2 py-1 text-center flex items-center justify-center gap-1 ${
                                  enabled
                                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-slate-100/70 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {enabled ? (
                                  <Check className="w-3 h-3 shrink-0" strokeWidth={2.8} />
                                ) : (
                                  <Minus className="w-3 h-3 shrink-0" />
                                )}
                                <span className="text-[10.5px] font-bold leading-4">
                                  {plan.name}
                                </span>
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
                    <div key={feature.key} className="px-4 py-2.5 space-y-1">
                      <div
                        className={
                          isTwoCol
                            ? 'grid grid-cols-[minmax(0,1fr)_64px_64px] gap-2 items-start'
                            : 'flex items-start justify-between gap-2.5'
                        }
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-5 break-words">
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
                                className="hidden"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          {feature.description && (
                            <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300 break-words">
                              {feature.description}
                            </p>
                          )}
                        </div>

                        {isTwoCol ? (
                          <>
                            <div className="flex justify-center pt-0.5">
                              {enabledA ? (
                                <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                </span>
                              ) : (
                                <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                              )}
                            </div>
                            <div className="flex justify-center pt-0.5">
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
                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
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
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desktop Grouped Comparison Table */}
      {groupedSections.length > 0 && (
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-slate-300/75 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-950/60 text-xs font-bold text-slate-700 dark:text-slate-200">
                <th className="py-3.5 px-6">قابلیت و توضیح کاربرد</th>
                {activePlans.map((plan) => (
                  <th key={plan.id} className="py-3.5 px-4 text-center whitespace-nowrap w-32">
                    <span className={plan.isRecommended ? 'text-teal-700 dark:text-teal-300' : ''}>
                      {plan.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            {groupedSections.map(({ meta, items }) => (
              <tbody key={`desk-grp-${meta.id}`} className="divide-y divide-slate-200/80 dark:divide-slate-800">
                <tr className="bg-slate-50/95 dark:bg-slate-950/75 border-y border-slate-300/70 dark:border-slate-700/80">
                  <th colSpan={1} className="py-3 px-6 text-right font-normal">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 text-teal-700 dark:text-blue-400 shrink-0">
                        <GroupIcon group={meta.id} className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-slate-50">
                          {meta.label}
                        </div>
                        <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          {meta.description}
                        </div>
                      </div>
                    </div>
                  </th>
                  {activePlans.map((plan) => {
                    const enabledCount = items.filter(
                      (f) => f.globallyEnabled && Boolean(plan.features[f.key]),
                    ).length;
                    return (
                      <th
                        key={`${meta.id}-cnt-${plan.id}`}
                        className="py-3 px-4 text-center text-[11.5px] font-bold tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap"
                      >
                        {toPersianDigits(enabledCount)} از {toPersianDigits(items.length)}
                      </th>
                    );
                  })}
                </tr>

                {items.map((feature) => (
                  <tr
                    key={feature.key}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    <td className="py-3 px-6 align-top">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                            {feature.name}
                          </span>
                          {!feature.globallyEnabled && (
                            <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                              (غیرفعال موقت)
                            </span>
                          )}
                        </div>
                        {feature.description && (
                          <p className="text-[11.5px] leading-5 text-slate-600 dark:text-slate-300 max-w-2xl">
                            {feature.description}
                          </p>
                        )}
                      </div>
                    </td>
                    {activePlans.map((plan) => {
                      const enabled = feature.globallyEnabled && Boolean(plan.features[feature.key]);
                      return (
                        <td key={plan.id} className="py-3 px-4 text-center align-middle">
                          {enabled ? (
                            <span
                              className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}
                              aria-label="شامل می‌شود"
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <Minus
                              className="w-4 h-4 text-slate-400 dark:text-slate-600 mx-auto"
                              aria-label="شامل نمی‌شود"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </section>
  );
});
