import { useMemo, useState } from 'react';
import { Check, Info, Minus, ArrowLeft, Layers, LifeBuoy } from 'lucide-react';
import { AppView, KeyKhalieDatabase, User } from '@/src/types/contracts';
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
  const [mobileMatrixPlanId, setMobileMatrixPlanId] = useState<string>(
    () => activePlans.find((p) => p.isRecommended)?.id ?? activePlans[0]?.id ?? '',
  );
  const [expandedFeatureKey, setExpandedFeatureKey] = useState<string | null>(null);

  const selectedMobilePlan =
    activePlans.find((p) => p.id === mobileMatrixPlanId) ?? activePlans[0];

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {activePlans.map((plan) => {
          const isCurrent = currentTenant?.planId === plan.id;
          const style = plan.isRecommended ? TOPIC_STYLES.teal : TOPIC_STYLES.indigo;
          const badgeLabel = isCurrent
            ? 'پلن فعلی شما'
            : plan.badgeText?.trim() || (plan.isRecommended ? 'پیشنهاد ویژه' : '');

          return (
            <div
              key={plan.id}
              className={`kk-card-interactive rounded-2xl p-6 flex flex-col justify-between ${
                plan.isRecommended ? style.cardActive : style.cardBorder
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                    {plan.name}
                  </h2>
                  {badgeLabel && (
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        isCurrent ? TOPIC_STYLES.emerald.numberBox : TOPIC_STYLES.teal.numberBox
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                  {plan.audience}
                </p>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatPersianPrice(plan.monthlyPrice)}
                  </div>
                  {plan.monthlyPrice > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      تعرفه ماهانه اشتراک کسب‌وکار
                    </div>
                  )}
                </div>
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm border-t border-slate-200/80 dark:border-slate-800">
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
                      <ul className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                        {customBullets.map((bullet, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{bullet}</span>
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
                    <ul className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200">
                      {activeFeatures.map((feat) => (
                        <li key={feat.key} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{feat.name}</span>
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
                className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                  plan.isRecommended
                    ? TOPIC_STYLES.teal.solidBg
                    : TOPIC_STYLES.teal.softBox
                }`}
              >
                {isCurrent
                  ? 'فعال روی کسب‌وکار شما'
                  : currentTenant
                    ? `تغییر آزمایشی به ${plan.name}`
                    : 'شروع با این پلن'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Dynamic Feature Comparison Matrix (Mobile Tabs + Desktop Table) */}
      <div className="kk-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-300/75 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            مقایسه کامل امکانات از کاتالوگ سیستم
          </h2>

          {/* Mobile plan switcher */}
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto kk-scrollbar-none">
            {activePlans.map((plan) => {
              const active = selectedMobilePlan?.id === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setMobileMatrixPlanId(plan.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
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
        </div>

        {/* Mobile Clean Single-Plan List */}
        {selectedMobilePlan && (
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
            {db.featureCatalog.map((feature) => {
              const enabled =
                feature.globallyEnabled && Boolean(selectedMobilePlan.features[feature.key]);
              const isExpanded = expandedFeatureKey === feature.key;
              return (
                <div key={feature.key} className="px-4 py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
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
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {groupLabels[feature.group] ?? feature.group}
                      </span>
                      {enabled ? (
                        <span className={`w-6 h-6 rounded-lg inline-flex items-center justify-center ${TOPIC_STYLES.emerald.iconBox}`}>
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                      ) : (
                        <Minus className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                      )}
                    </div>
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
