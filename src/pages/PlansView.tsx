import { Check, Minus, ArrowLeft, Layers, LifeBuoy } from 'lucide-react';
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
  const activePlans = db.plans.filter((p) => p.isActive);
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="kk-surface rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
            <Layers className="w-5 h-5" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
              پلن‌های اشتراک و ماتریس امکانات
            </h1>
            <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300">
              تمامی ویژگی‌ها و محدودیت‌های این صفحه مستقیماً از کاتالوگ مرکزی خوانده می‌شوند و هر تغییری در پنل ادمین کل به‌صورت زنده روی این جدول اعمال می‌شود.
            </p>
          </div>
        </div>
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${TOPIC_STYLES.teal.softBox}`}
          >
            <span>ویرایش پلن‌ها در ادمین کل</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Pricing cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {activePlans.map((plan) => {
          const isCurrent = currentTenant?.planId === plan.id;
          const style = plan.isRecommended ? TOPIC_STYLES.teal : TOPIC_STYLES.indigo;

          return (
            <div
              key={plan.id}
              className={`kk-card-interactive rounded-2xl p-6 flex flex-col justify-between ${
                plan.isRecommended ? style.cardActive : style.cardBorder
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                    {plan.name}
                  </h2>
                  {isCurrent ? (
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${TOPIC_STYLES.emerald.numberBox}`}>
                      پلن فعلی شما
                    </span>
                  ) : plan.isRecommended ? (
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${TOPIC_STYLES.teal.numberBox}`}>
                      پیشنهاد ویژه
                    </span>
                  ) : null}
                </div>
                <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
                  {plan.audience}
                </p>
                <div className="kk-box-sub rounded-xl p-3.5">
                  <div className="text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatPersianPrice(plan.monthlyPrice)}
                  </div>
                  {plan.monthlyPrice > 0 && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      صورتحساب ماهانه (آزمایشی)
                    </div>
                  )}
                </div>
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="kk-box-sub rounded-xl px-3.5 py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                    <span>تعداد خدمات مجاز</span>
                    <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                      {formatLimitValue(plan.limits.maxServices)}
                    </span>
                  </div>
                  <div className="kk-box-sub rounded-xl px-3.5 py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                    <span>تعداد تصاویر گالری</span>
                    <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                      {formatLimitValue(plan.limits.maxGalleryItems)}
                    </span>
                  </div>
                  <div className="kk-box-sub rounded-xl px-3.5 py-2.5 flex items-center justify-between text-slate-800 dark:text-slate-200">
                    <span>سقف نوبت ماهانه</span>
                    <span className="font-bold tabular-nums text-teal-700 dark:text-teal-300">
                      {formatLimitValue(plan.limits.maxMonthlyBookings)}
                    </span>
                  </div>
                </div>

                {/* Dynamic key feature highlights from catalog */}
                {(() => {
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
                className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  plan.isRecommended
                    ? TOPIC_STYLES.teal.solidBg
                    : TOPIC_STYLES.teal.softBox
                }`}
              >
                {isCurrent
                  ? 'فعال روی کسب‌وکار شما'
                  : currentTenant
                    ? `تغییر آزمایشی به پلن ${plan.name}`
                    : 'شروع با این پلن'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Dynamic Feature Comparison Matrix */}
      <div className="kk-surface rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-300/75 dark:border-slate-700/80">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            مقایسه کامل امکانات از کاتالوگ سیستم
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-slate-300/75 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-950/60 text-xs font-bold text-slate-700 dark:text-slate-200">
                <th className="py-3.5 px-6">قابلیت</th>
                <th className="py-3.5 px-4">وضعیت کل سیستم</th>
                {activePlans.map((plan) => (
                  <th key={plan.id} className="py-3.5 px-4 text-center whitespace-nowrap">
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {db.featureCatalog.map((feature) => (
                <tr
                  key={feature.key}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {feature.name}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {groupLabels[feature.group] ?? feature.group} · {feature.description}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                    {feature.globallyEnabled ? (
                      <span className={`px-2 py-0.5 rounded-md font-bold ${TOPIC_STYLES.emerald.numberBox}`}>
                        فعال
                      </span>
                    ) : (
                      <span className={`px-2 py-0.5 rounded-md font-bold ${TOPIC_STYLES.rose.numberBox}`}>
                        غیرفعال سراسری
                      </span>
                    )}
                  </td>
                  {activePlans.map((plan) => {
                    const enabled = feature.globallyEnabled && Boolean(plan.features[feature.key]);
                    return (
                      <td key={plan.id} className="py-3.5 px-4 text-center">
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
              ))}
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
