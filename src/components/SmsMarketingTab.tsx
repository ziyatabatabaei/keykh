import { useMemo, useRef, useState } from 'react';
import { Award, Check, MessageSquare, RotateCcw, Send, Sparkles } from 'lucide-react';
import {
  Appointment,
  CustomerCrmRecord,
  LoyaltyConfig,
  NotificationLog,
  SmsAutomationRule,
  Tenant,
} from '@/src/types/contracts';
import {
  computeLoyaltyPoints,
  createDefaultSmsRules,
  DEFAULT_LOYALTY_CONFIG,
  estimateSmsSegments,
  renderSmsTemplate,
} from '@/src/lib/marketingAndOffers';
import { buildCustomerSummaries } from '@/src/lib/customerCrm';
import { formatPersianPrice, getTodayIso, toPersianDigits } from '@/src/lib/booking';

interface SmsMarketingTabProps {
  tenant: Tenant;
  appointments: Appointment[];
  crmRecords?: CustomerCrmRecord[];
  notifications: NotificationLog[];
  smsRules?: SmsAutomationRule[];
  loyalty?: LoyaltyConfig;
  onSaveSmsAndLoyalty?: (payload: {
    smsRules: SmsAutomationRule[];
    loyalty: LoyaltyConfig;
  }) => void;
}

export function SmsMarketingTab({
  tenant,
  appointments,
  crmRecords = [],
  notifications,
  smsRules: initialRules,
  loyalty: initialLoyalty,
  onSaveSmsAndLoyalty,
}: SmsMarketingTabProps) {
  const [rules, setRules] = useState<SmsAutomationRule[]>(
    () => (initialRules && initialRules.length > 0 ? initialRules : createDefaultSmsRules()),
  );
  const [loyalty, setLoyalty] = useState<LoyaltyConfig>(
    () => initialLoyalty ?? DEFAULT_LOYALTY_CONFIG,
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const defaultTemplatesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const def of createDefaultSmsRules()) {
      map.set(def.id, def.template);
      map.set(def.trigger, def.template);
    }
    return map;
  }, []);

  const SMS_VAR_CHIPS = [
    { token: '{name}', label: 'نام مشتری' },
    { token: '{business}', label: 'نام مجموعه' },
    { token: '{time}', label: 'ساعت نوبت' },
    { token: '{code}', label: 'کد تخفیف' },
    { token: '{link}', label: 'لینک' },
  ];

  const insertToken = (ruleId: string, currentTemplate: string, token: string) => {
    const el = textareaRefs.current[ruleId];
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const next = `${currentTemplate.slice(0, start)}${token}${currentTemplate.slice(end)}`;
      updateRule(ruleId, { template: next });
      window.requestAnimationFrame(() => {
        el.focus();
        const pos = start + token.length;
        el.setSelectionRange(pos, pos);
      });
      return;
    }
    updateRule(ruleId, {
      template: currentTemplate.endsWith(' ') || !currentTemplate
        ? `${currentTemplate}${token}`
        : `${currentTemplate} ${token}`,
    });
  };

  const todayIso = useMemo(() => getTodayIso(), []);
  const customers = useMemo(
    () =>
      buildCustomerSummaries({
        tenantId: tenant.id,
        appointments,
        crmRecords,
        todayIso,
      }),
    [tenant.id, appointments, crmRecords, todayIso],
  );

  const tenantLogs = useMemo(
    () => notifications.filter((n) => n.tenantId === tenant.id).slice(0, 8),
    [notifications, tenant.id],
  );

  const enabledRulesCount = rules.filter((r) => r.enabled).length;

  const updateRule = (id: string, patch: Partial<SmsAutomationRule>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setSavedNotice(false);
  };

  const handleSave = () => {
    if (!onSaveSmsAndLoyalty) return;
    onSaveSmsAndLoyalty({ smsRules: rules, loyalty });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            اتوماسیون پیامک و باشگاه وفاداری
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            تنظیم یادآورهای هوشمند، بازگشت مشتری، تبریک تولد و سیستم امتیاز وفاداری برای «{tenant.name}».
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              ذخیره شد
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!onSaveSmsAndLoyalty}
            className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            ذخیره تنظیمات اتوماسیون
          </button>
        </div>
      </div>

      {/* Overview Strip */}
      <section className="kk-surface rounded-2xl grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        <div className="p-4 sm:p-5 space-y-0.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">قوانین فعال پیامک</div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            {toPersianDigits(enabledRulesCount)} / {toPersianDigits(rules.length)}
          </div>
        </div>
        <div className="p-4 sm:p-5 space-y-0.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">مشتریان قابل هدف</div>
          <div className="text-xl font-black text-teal-700 dark:text-blue-400 tabular-nums">
            {toPersianDigits(customers.length)}
          </div>
        </div>
        <div className="p-4 sm:p-5 space-y-0.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">باشگاه وفاداری</div>
          <div
            className={`text-sm sm:text-base font-black ${
              loyalty.enabled
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {loyalty.enabled ? 'فعال' : 'غیرفعال'}
          </div>
        </div>
      </section>

      {/* SMS Automation Rules */}
      <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
        <div className="px-5 py-4 space-y-1.5 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <MessageSquare className="w-4 h-4 text-teal-700 dark:text-blue-400" />
            <span>سناریوهای پیامکی خودکار</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
            کلمات داخل آکولاد هنگام ارسال به اطلاعات واقعی مشتری تبدیل می‌شوند. برای درج سریع، روی دکمه‌های زیر هر کادر بزنید.
          </p>
        </div>

        {rules.map((rule) => {
          const preview = renderSmsTemplate(rule.template, {
            name: 'سارا',
            business: tenant.name,
            time: '۱۷:۳۰',
            code: 'BACK15',
            link: `${tenant.slug}.keykhalie.ir`,
          });
          const seg = estimateSmsSegments(preview);
          const defaultTpl =
            defaultTemplatesById.get(rule.id) ?? defaultTemplatesById.get(rule.trigger) ?? '';
          const isModified = Boolean(defaultTpl) && rule.template !== defaultTpl;
          return (
            <div key={rule.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    {rule.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {rule.description}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {rule.enabled ? 'فعال' : 'خاموش'}
                  </span>
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`tpl-${rule.id}`}
                    className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    متن پیامک
                  </label>
                  {defaultTpl && (
                    <button
                      type="button"
                      onClick={() => updateRule(rule.id, { template: defaultTpl })}
                      disabled={!isModified}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-blue-400 hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer disabled:cursor-default"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>بازگردانی به متن پیش‌فرض</span>
                    </button>
                  )}
                </div>
                <textarea
                  ref={(el) => {
                    textareaRefs.current[rule.id] = el;
                  }}
                  id={`tpl-${rule.id}`}
                  rows={2}
                  value={rule.template}
                  onChange={(e) => updateRule(rule.id, { template: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 leading-relaxed"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 ml-0.5">
                    درج متغیر:
                  </span>
                  {SMS_VAR_CHIPS.map((chip) => (
                    <button
                      key={chip.token}
                      type="button"
                      onClick={() => insertToken(rule.id, rule.template, chip.token)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-teal-600 dark:hover:border-blue-400 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                    >
                      <span>+ {chip.label}</span>
                      <span dir="ltr" className="font-mono-num text-[10px] text-teal-700 dark:text-blue-300">
                        {chip.token}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="min-w-0 flex-1 leading-5">پیش‌نمایش: {preview}</span>
                  <span className="tabular-nums shrink-0 font-semibold whitespace-nowrap">
                    {toPersianDigits(seg.chars)} کاراکتر · {toPersianDigits(seg.segments)} صفحه پیامک
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Loyalty Club Config */}
      <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>باشگاه وفاداری مشتریان</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              به ازای هر خرید، امتیاز وفاداری در پرونده مشتری ثبت و پس از رسیدن به حد نصاب، جایزه فعال می‌شود.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={loyalty.enabled}
              onChange={(e) => {
                setLoyalty((prev) => ({ ...prev, enabled: e.target.checked }));
                setSavedNotice(false);
              }}
              className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {loyalty.enabled ? 'فعال' : 'غیرفعال'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="loy-rate" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              امتیاز به ازای هر ۱۰ هزار تومان
            </label>
            <input
              id="loy-rate"
              type="number"
              min={1}
              max={50}
              value={loyalty.pointsPer10kToman}
              onChange={(e) => {
                setLoyalty((prev) => ({
                  ...prev,
                  pointsPer10kToman: Math.max(1, Number(e.target.value) || 1),
                }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="loy-threshold" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              امتیاز مورد نیاز برای جایزه
            </label>
            <input
              id="loy-threshold"
              type="number"
              min={10}
              step={10}
              value={loyalty.rewardThresholdPoints}
              onChange={(e) => {
                setLoyalty((prev) => ({
                  ...prev,
                  rewardThresholdPoints: Math.max(10, Number(e.target.value) || 10),
                }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="loy-disc" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              درصد تخفیف جایزه (%)
            </label>
            <input
              id="loy-disc"
              type="number"
              min={1}
              max={100}
              value={loyalty.rewardDiscountPercent}
              onChange={(e) => {
                setLoyalty((prev) => ({
                  ...prev,
                  rewardDiscountPercent: Math.min(100, Math.max(1, Number(e.target.value) || 1)),
                }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="loy-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              عنوان جایزه
            </label>
            <input
              id="loy-title"
              type="text"
              value={loyalty.rewardTitle}
              onChange={(e) => {
                setLoyalty((prev) => ({ ...prev, rewardTitle: e.target.value }));
                setSavedNotice(false);
              }}
              placeholder="مثلاً ۲۰٪ تخفیف نوبت بعدی"
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Live customer loyalty leaderboard preview */}
        {customers.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>امتیاز فعلی مشتریان برتر</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {customers
                .slice()
                .sort((a, b) => b.totalSpent - a.totalSpent)
                .slice(0, 4)
                .map((c) => {
                  const lp = computeLoyaltyPoints(c.totalSpent, loyalty);
                  return (
                    <div key={c.phone} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{c.name}</span>
                        <span className="text-[11px] text-slate-500 mr-2 tabular-nums">
                          {formatPersianPrice(c.totalSpent)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-teal-700 dark:text-blue-400 tabular-nums">
                          {toPersianDigits(lp.points)} امتیاز
                        </span>
                        {lp.isRewardUnlocked && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            واجد جایزه
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </section>

      {/* Recent SMS log */}
      {tenantLogs.length > 0 && (
        <section className="kk-surface rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-50">
            <Send className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
            <span>آخرین پیامک‌های ثبت‌شده</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {tenantLogs.map((log) => (
              <div key={log.id} className="px-4 sm:px-5 py-3 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 truncate min-w-0">
                    {log.recipientName}{' '}
                    <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                      ({log.recipientPhone})
                    </span>
                  </div>
                  <span
                    className={`text-[10.5px] font-bold whitespace-nowrap shrink-0 ${
                      log.status === 'sent'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {log.status === 'sent' ? 'ارسال شده' : 'در صف ارسال'}
                  </span>
                </div>
                <p className="w-full text-[11.5px] text-slate-600 dark:text-slate-300 leading-5">
                  {log.message}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
