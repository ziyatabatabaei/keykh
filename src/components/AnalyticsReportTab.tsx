import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  Clock,
  Download,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Appointment,
  BookingResource,
  Tenant,
  TenantFinanceConfig,
} from '@/src/types/contracts';
import {
  AnalyticsRangeKey,
  buildAnalyticsCsv,
  computeTenantAnalytics,
  DEFAULT_FINANCE_CONFIG,
  normalizeFinanceConfig,
} from '@/src/lib/analyticsEngine';
import {
  formatJalaliDate,
  formatPersianPrice,
  getTodayIso,
  toPersianDigits,
} from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/DataMotionPrimitives';

interface AnalyticsReportTabProps {
  tenant: Tenant;
  appointments: Appointment[];
  resources?: BookingResource[];
  financeConfig?: TenantFinanceConfig;
  onSaveFinanceConfig?: (cfg: TenantFinanceConfig) => void;
}

const RANGE_OPTIONS: { key: AnalyticsRangeKey; label: string }[] = [
  { key: '7d', label: '۷ روز اخیر' },
  { key: '30d', label: '۳۰ روز اخیر' },
  { key: '90d', label: '۹۰ روز اخیر' },
  { key: 'all', label: 'کل بازه' },
];

export function AnalyticsReportTab({
  tenant,
  appointments,
  resources = [],
  financeConfig,
  onSaveFinanceConfig,
}: AnalyticsReportTabProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [range, setRange] = useState<AnalyticsRangeKey>('30d');
  const [fixedCost, setFixedCost] = useState(
    String(financeConfig?.fixedMonthlyCost ?? DEFAULT_FINANCE_CONFIG.fixedMonthlyCost),
  );
  const [varPct, setVarPct] = useState(
    String(financeConfig?.variableCostPercent ?? DEFAULT_FINANCE_CONFIG.variableCostPercent),
  );
  const [commPct, setCommPct] = useState(
    String(
      financeConfig?.staffCommissionPercent ?? DEFAULT_FINANCE_CONFIG.staffCommissionPercent,
    ),
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const effectiveFinance = useMemo(
    () =>
      normalizeFinanceConfig({
        fixedMonthlyCost: Number(fixedCost) || 0,
        variableCostPercent: Number(varPct),
        staffCommissionPercent: Number(commPct),
      }),
    [fixedCost, varPct, commPct],
  );

  const analytics = useMemo(
    () =>
      computeTenantAnalytics({
        tenantId: tenant.id,
        appointments,
        resources,
        finance: effectiveFinance,
        range,
        todayIso,
      }),
    [tenant.id, appointments, resources, effectiveFinance, range, todayIso],
  );

  const maxDailyRevenue = Math.max(1, ...analytics.dailySeries.map((d) => d.revenue));
  const maxHourCount = Math.max(1, ...analytics.hourlyLoad.map((h) => h.count));

  const handleSaveFinance = () => {
    if (!onSaveFinanceConfig) return;
    onSaveFinanceConfig(effectiveFinance);
    playUiSound('success');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleExport = () => {
    playUiSound('tap');
    const csv = buildAnalyticsCsv(analytics, tenant.name);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-report-${tenant.slug}-${range}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            گزارش سود و درآمد پیشرفته
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تحلیل درآمد، هزینه‌های مصرفی و پورسانت، ساعات اوج شلوغی و زیان عدم حضور برای «{tenant.name}».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-0.5 bg-white dark:bg-slate-900">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  playUiSound('switch');
                  setRange(opt.key);
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  range === opt.key
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی CSV</span>
          </button>
        </div>
      </div>

      {/* Unified KPI strip */}
      <section className="kk-surface rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Wallet className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
            <span>درآمد ناخالص</span>
          </div>
          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            <RollingNumberTicker
              value={analytics.grossRevenue}
              formatter={formatPersianPrice}
              playAudio
              soundPan={0.3}
            />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            بیعانه آنلاین: {formatPersianPrice(analytics.onlineDepositsCollected)}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>سود خالص تخمینی</span>
          </div>
          <div
            className={`text-lg sm:text-xl font-black tabular-nums ${
              analytics.netProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            <RollingNumberTicker
              value={analytics.netProfit}
              formatter={formatPersianPrice}
              soundPan={0.1}
            />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            حاشیه سود: {toPersianDigits(analytics.profitMarginPercent)}٪
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <BarChart3 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>میانگین فاکتور</span>
          </div>
          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            <RollingNumberTicker
              value={analytics.averageTicketValue}
              formatter={formatPersianPrice}
              soundPan={-0.1}
            />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            نرخ تکمیل: {toPersianDigits(analytics.completionRatePercent)}٪
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>زیان عدم حضور و لغو</span>
          </div>
          <div className="text-lg sm:text-xl font-black text-rose-700 dark:text-rose-400 tabular-nums">
            <RollingNumberTicker
              value={analytics.lostNoShowRevenue + analytics.lostCancelledRevenue}
              formatter={formatPersianPrice}
              soundPan={-0.3}
            />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            عدم حضور: {toPersianDigits(analytics.noShowBookings)} · لغو: {toPersianDigits(analytics.cancelledBookings)}
          </div>
        </div>
      </section>

      {/* Daily revenue chart & peak hours inside one calm surface */}
      <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
              روند درآمد روزانه
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {toPersianDigits(analytics.totalBookings)} رزرو در بازه
            </span>
          </div>
          {analytics.dailySeries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              در این بازه زمانی تراکنش یا رزروی ثبت نشده است.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-40 pt-4 overflow-x-auto kk-scrollbar-none">
              {analytics.dailySeries.map((pt, idx) => {
                const heightPct = pt.revenue > 0 ? Math.max(8, Math.round((pt.revenue / maxDailyRevenue) * 100)) : 4;
                const seriesLen = Math.max(1, analytics.dailySeries.length - 1);
                const pan = Number((0.45 - (idx / seriesLen) * 0.9).toFixed(2));
                return (
                  <div
                    key={pt.date}
                    className="flex-1 min-w-[38px] flex flex-col items-center gap-1.5"
                    title={`${formatJalaliDate(pt.date)} — ${formatPersianPrice(pt.revenue)}`}
                  >
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {pt.revenue > 0 ? `${toPersianDigits(Math.round(pt.revenue / 1000))}هـ` : '۰'}
                    </span>
                    <AnimatedProgressBar
                      orientation="vertical"
                      percent={heightPct}
                      delay={Math.min(0.28, idx * 0.02)}
                      pan={pan}
                      trackClassName="w-full max-w-[34px] h-24 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-end overflow-hidden"
                      barClassName="w-full rounded-t-md bg-teal-700 dark:bg-blue-500"
                    />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatJalaliDate(pt.date).split(' ').slice(0, 2).join(' ')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <Clock className="w-4 h-4 text-teal-700 dark:text-blue-400" />
            <span>ساعات اوج مراجعه</span>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 items-end">
            {analytics.hourlyLoad.map((b, idx) => {
              const pct = b.count > 0 ? Math.max(14, Math.round((b.count / maxHourCount) * 100)) : 6;
              return (
                <div key={b.hour} className="flex flex-col items-center gap-1">
                  <AnimatedProgressBar
                    orientation="vertical"
                    percent={pct}
                    delay={Math.min(0.24, idx * 0.015)}
                    playSoundOnHover={b.count > 0}
                    trackClassName="w-full h-14 rounded-md bg-slate-100 dark:bg-slate-800 flex items-end overflow-hidden"
                    barClassName={`w-full rounded-t-sm ${
                      b.count > 0
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                  <span className="text-[10px] font-mono-num text-slate-500 dark:text-slate-400">
                    {b.hour}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Breakdown by service & resource */}
      <section className="kk-surface rounded-2xl grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        <div className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            درآمد به تفکیک خدمت / فضا
          </h2>
          {analytics.byService.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">داده‌ای موجود نیست.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.byService.slice(0, 6).map((item, idx) => (
                <div key={item.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {formatPersianPrice(item.revenue)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AnimatedProgressBar
                      percent={Math.min(100, item.sharePercent)}
                      delay={idx * 0.04}
                      pan={0.2}
                      trackClassName="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                      barClassName="bg-teal-700 dark:bg-blue-500 rounded-full"
                    />
                    <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                      {toPersianDigits(item.sharePercent)}٪ · {toPersianDigits(item.bookingsCount)} رزرو
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            عملکرد متخصص‌ها / منابع
          </h2>
          {analytics.byResource.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">داده‌ای موجود نیست.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.byResource.slice(0, 6).map((item, idx) => (
                <div key={item.id} className="py-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {formatPersianPrice(item.revenue)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AnimatedProgressBar
                      percent={Math.min(100, item.sharePercent)}
                      delay={idx * 0.04}
                      pan={-0.2}
                      trackClassName="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                      barClassName="bg-emerald-600 dark:bg-emerald-500 rounded-full"
                    />
                    <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                      {toPersianDigits(item.sharePercent)}٪ · {toPersianDigits(item.bookingsCount)} رزرو
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Finance cost assumptions for real net-profit estimation */}
      <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            تنظیمات محاسبه سود خالص
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            این اعداد فقط در پنل شما نگهداری می‌شوند و مبنای محاسبه سود خالص و حاشیه سود هستند.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="fin-fixed-cost"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              هزینه ثابت ماهانه (تومان)
            </label>
            <input
              id="fin-fixed-cost"
              type="number"
              min={0}
              step={100000}
              value={fixedCost}
              onChange={(e) => setFixedCost(e.target.value)}
              placeholder="مثلاً ۲۵۰۰۰۰۰۰"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-mono-num"
            />
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              اجاره، آب و برق، اینترنت و هزینه‌های ثابت.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="fin-var-pct"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              درصد مواد و هزینه متغیر (%)
            </label>
            <input
              id="fin-var-pct"
              type="number"
              min={0}
              max={90}
              value={varPct}
              onChange={(e) => setVarPct(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-mono-num"
            />
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              مثال: ۱۲٪ برای مصرفی، رنگ، قهوه یا قطعات.
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="fin-comm-pct"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              درصد پورسانت پرسنل (%)
            </label>
            <input
              id="fin-comm-pct"
              type="number"
              min={0}
              max={90}
              value={commPct}
              onChange={(e) => setCommPct(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-mono-num"
            />
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              سهم میانگین متخصص یا همکار از فروش ناخالص.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums flex-1 min-w-0 leading-5">
            کسر هزینه‌ها در این بازه: مصرفی {formatPersianPrice(analytics.variableCost)} · پورسانت{' '}
            {formatPersianPrice(analytics.staffCommission)} · ثابت {formatPersianPrice(analytics.fixedCost)}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                <Check className="w-3.5 h-3.5" />
                ذخیره شد
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveFinance}
              disabled={!onSaveFinanceConfig}
              className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              ذخیره فرمول سود
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
