import { lazy, Suspense, useMemo, useState } from 'react';
import { Award, Braces, Check, Copy, Eye, MessageSquare, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';
import { playUiSound } from '@/src/lib/soundEffects';

const SmsCreditsCard = lazy(() =>
  import('@/src/components/growth/SmsCreditsCard').then((m) => ({ default: m.SmsCreditsCard })),
);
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
  smsCredits?: number;
  smsCreditsTotalPurchased?: number;
  onPurchaseSmsCredits?: (packId: string) => void;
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
  smsCredits,
  smsCreditsTotalPurchased,
  onPurchaseSmsCredits,
  onSaveSmsAndLoyalty,
}: SmsMarketingTabProps) {
  const [rules, setRules] = useState<SmsAutomationRule[]>(
    () => (initialRules && initialRules.length > 0 ? initialRules : createDefaultSmsRules()),
  );
  const [loyalty, setLoyalty] = useState<LoyaltyConfig>(
    () => initialLoyalty ?? DEFAULT_LOYALTY_CONFIG,
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [varsModalOpen, setVarsModalOpen] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [previewRuleId, setPreviewRuleId] = useState<string | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const defaultTemplatesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const def of createDefaultSmsRules()) {
      map.set(def.id, def.template);
      map.set(def.trigger, def.template);
    }
    return map;
  }, []);

  const SMS_VAR_CHIPS = [
    { token: '{name}', label: 'نام مشتری', sample: 'سارا' },
    { token: '{business}', label: 'نام مجموعه', sample: tenant.name },
    { token: '{time}', label: 'ساعت نوبت', sample: '۱۷:۳۰' },
    { token: '{code}', label: 'کد تخفیف', sample: 'BACK15' },
    { token: '{link}', label: 'لینک مجموعه', sample: `${tenant.slug}.keykhalie.ir` },
  ];

  const copyTextSafely = async (text: string): Promise<boolean> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyToken = (token: string) => {
    void copyTextSafely(token).then(() => {
      playUiSound('success');
      setCopiedToken(token);
      window.setTimeout(() => {
        setCopiedToken((cur) => (cur === token ? null : cur));
      }, 1500);
    });
  };

  const activePreviewRule = useMemo(
    () => (previewRuleId ? rules.find((r) => r.id === previewRuleId) ?? null : null),
    [previewRuleId, rules],
  );
  const activePreviewText = useMemo(() => {
    if (!activePreviewRule) return '';
    return renderSmsTemplate(activePreviewRule.template, {
      name: 'سارا',
      business: tenant.name,
      time: '۱۷:۳۰',
      code: 'BACK15',
      link: `${tenant.slug}.keykhalie.ir`,
    });
  }, [activePreviewRule, tenant.name, tenant.slug]);
  const activePreviewSeg = useMemo(
    () => estimateSmsSegments(activePreviewText),
    [activePreviewText],
  );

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
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            اتوماسیون پیامک و باشگاه وفاداری
          </h1>
          <FieldInfoPopover
            title="اتوماسیون پیامک و وفاداری"
            description={`تنظیم یادآورهای خودکار، بازگشت مشتری، تبریک تولد و سیستم امتیاز وفاداری برای «${tenant.name}».`}
          />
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
      <section className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800">
        <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-950/40 rounded-t-2xl">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <MessageSquare className="w-4 h-4 text-teal-700 dark:text-blue-400" />
            <span>سناریوهای پیامکی خودکار</span>
            <FieldInfoPopover
              title="راهنمای متغیرهای خودکار"
              description="کلمات داخل آکولاد هنگام ارسال به اطلاعات واقعی مشتری تبدیل می‌شوند. با کلیک روی «متغیرها» می‌توانید هر متغیر را کپی کرده و در محل دلخواه پیامک جای‌گذاری کنید."
              example="{name} ← سارا · {time} ← ۱۷:۳۰"
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {toPersianDigits(enabledRulesCount)} فعال از {toPersianDigits(rules.length)}
          </span>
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
            <div key={rule.id} className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-50 break-words">
                    {rule.title}
                  </span>
                  <FieldInfoPopover
                    title={rule.title}
                    description={rule.description}
                  />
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
                {/* Slim single-row compact toolbar (popups prevent any layout shift) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`tpl-${rule.id}`}
                    className="text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    متن پیامک
                  </label>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playUiSound('open');
                        setVarsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 py-1 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Braces className="w-3 h-3" />
                      <span>متغیرها</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playUiSound('open');
                        setCopiedPreview(false);
                        setPreviewRuleId(rule.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 py-1 text-[10.5px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3 h-3" />
                      <span>پیش‌نمایش</span>
                    </button>

                    {defaultTpl && (
                      <button
                        type="button"
                        onClick={() => updateRule(rule.id, { template: defaultTpl })}
                        disabled={!isModified}
                        aria-label="بازگردانی به متن پیش‌فرض"
                        title="بازگردانی به متن پیش‌فرض"
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 inline-flex items-center justify-center text-teal-700 dark:text-blue-400 hover:border-teal-600 dark:hover:border-blue-400 disabled:opacity-35 cursor-pointer disabled:cursor-default transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  id={`tpl-${rule.id}`}
                  rows={3}
                  dir="rtl"
                  style={{ unicodeBidi: 'plaintext' }}
                  value={rule.template}
                  onChange={(e) => updateRule(rule.id, { template: e.target.value })}
                  className="w-full min-h-[84px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 leading-6 resize-y"
                />

                {/* Minimal 1-line counter */}
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <span className="text-slate-400 dark:text-slate-500">
                    {isModified ? 'متن ویرایش‌شده' : 'متن پیش‌فرض'}
                  </span>
                  <span
                    className={`tabular-nums shrink-0 font-bold whitespace-nowrap ${
                      seg.segments <= 1
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {toPersianDigits(seg.chars)} کاراکتر · {toPersianDigits(seg.segments)} صفحه پیامک
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* SMS Credit Balance & Packs (Preview Simulation) */}
      <Suspense fallback={<div className="kk-surface rounded-2xl h-36 animate-pulse" />}>
        <SmsCreditsCard
          creditsBalance={smsCredits}
          totalPurchased={smsCreditsTotalPurchased}
          onPurchasePack={onPurchaseSmsCredits}
        />
      </Suspense>

      {/* Loyalty Club Config */}
      <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>باشگاه وفاداری مشتریان</span>
            </h2>
            <FieldInfoPopover
              title="باشگاه وفاداری مشتریان"
              description="به ازای هر خرید، امتیاز وفاداری در پرونده مشتری ثبت و پس از رسیدن به حد نصاب، جایزه فعال می‌شود."
            />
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
          <NumericInput
            id="loy-rate"
            label="امتیاز به ازای هر ۱۰ هزار تومان"
            min={1}
            max={50}
            value={loyalty.pointsPer10kToman}
            onValueChange={(_, num) => {
              setLoyalty((prev) => ({
                ...prev,
                pointsPer10kToman: Math.max(1, Math.min(50, num || 1)),
              }));
              setSavedNotice(false);
            }}
            suffix="امتیاز"
          />

          <NumericInput
            id="loy-threshold"
            label="امتیاز مورد نیاز برای جایزه"
            min={10}
            value={loyalty.rewardThresholdPoints}
            onValueChange={(_, num) => {
              setLoyalty((prev) => ({
                ...prev,
                rewardThresholdPoints: Math.max(10, num || 10),
              }));
              setSavedNotice(false);
            }}
            suffix="امتیاز"
          />

          <NumericInput
            id="loy-disc"
            label="درصد تخفیف جایزه (%)"
            min={1}
            max={100}
            value={loyalty.rewardDiscountPercent}
            onValueChange={(_, num) => {
              setLoyalty((prev) => ({
                ...prev,
                rewardDiscountPercent: Math.min(100, Math.max(1, num || 1)),
              }));
              setSavedNotice(false);
            }}
            suffix="٪"
          />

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
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Phase 4: Cashback % & Multi-Branch Shared Wallet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 items-center">
          <NumericInput
            id="loy-cashback"
            label="درصد کش‌بک خودکار کیف پول (٪)"
            min={0}
            max={50}
            value={loyalty.cashbackPercent ?? 0}
            onValueChange={(_, num) => {
              setLoyalty((prev) => ({
                ...prev,
                cashbackPercent: Math.max(0, Math.min(50, num || 0)),
              }));
              setSavedNotice(false);
            }}
            suffix="٪"
            helperText="پس از تکمیل نوبت، این درصد به کیف پول مشتری برمی‌گردد."
          />
          {tenant.businessStructure === 'multi_branch' && (
            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(loyalty.shareWalletAcrossBranches)}
                onChange={(e) => {
                  setLoyalty((prev) => ({
                    ...prev,
                    shareWalletAcrossBranches: e.target.checked,
                  }));
                  setSavedNotice(false);
                }}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded mt-0.5 shrink-0"
              />
              <span className="text-xs leading-5 text-slate-700 dark:text-slate-200">
                <strong className="block font-bold">کیف پول مشترک بین شعب تاییدشده</strong>
                مشتری بتواند اعتبار کش‌بک خود را در همه شعب این برند استفاده کند.
              </span>
            </label>
          )}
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
                  <div className="font-semibold text-slate-900 dark:text-slate-100 break-words min-w-0">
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

      {/* Click-to-copy SMS Variables Popup Modal (zero layout shift) */}
      <MotionPortalModal
        isOpen={varsModalOpen}
        onClose={() => {
          playUiSound('close');
          setVarsModalOpen(false);
        }}
        role="dialog"
        aura={false}
        ariaLabelledBy="kk-sms-vars-title"
        backdropClassName="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
        panelStyle={undefined}
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4 text-right"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-400 border border-teal-200/80 dark:border-blue-800/70">
                <Braces className="w-4 h-4" />
              </span>
              <h3 id="kk-sms-vars-title" className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                متغیرهای خودکار پیامک
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                playUiSound('close');
                setVarsModalOpen(false);
              }}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="w-full text-xs leading-5 text-slate-600 dark:text-slate-300 text-justify">
            روی هر متغیر بزنید تا کپی شود؛ سپس آن را در محل دلخواه داخل متن پیامک جای‌گذاری کنید.
          </p>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
            {SMS_VAR_CHIPS.map((chip) => {
              const isCopied = copiedToken === chip.token;
              return (
                <button
                  key={chip.token}
                  type="button"
                  onClick={() => handleCopyToken(chip.token)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer text-right"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {chip.label}
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 break-words leading-4">
                      مثال: {chip.sample}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      dir="ltr"
                      className="font-mono-num text-[11px] font-bold text-teal-700 dark:text-blue-300 bg-teal-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md"
                    >
                      {chip.token}
                    </span>
                    {isCopied ? (
                      <span className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        کپی شد
                      </span>
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              playUiSound('close');
              setVarsModalOpen(false);
            }}
            className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            بستن
          </button>
        </div>
      </MotionPortalModal>

      {/* SMS Live Preview Popup Modal (zero layout shift) */}
      <MotionPortalModal
        isOpen={Boolean(activePreviewRule)}
        onClose={() => {
          playUiSound('close');
          setPreviewRuleId(null);
        }}
        role="dialog"
        aura={false}
        ariaLabelledBy="kk-sms-preview-title"
        backdropClassName="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
        panelStyle={undefined}
      >
        {activePreviewRule ? (
          <div
            data-tone="default"
            className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-400 border border-teal-200/80 dark:border-blue-800/70">
                  <Eye className="w-4 h-4" />
                </span>
                <h3 id="kk-sms-preview-title" className="text-sm font-extrabold text-slate-900 dark:text-slate-50 break-words">
                  پیش‌نمایش: {activePreviewRule.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playUiSound('close');
                  setPreviewRuleId(null);
                }}
                aria-label="بستن پیش‌نمایش"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-800/70 p-3.5 space-y-2">
              <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                فرستنده: {tenant.name}
              </div>
              <div className="rounded-2xl rounded-tr-sm bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 text-xs leading-6 text-slate-800 dark:text-slate-100 shadow-xs text-justify">
                {activePreviewText}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  void copyTextSafely(activePreviewText).then(() => {
                    playUiSound('success');
                    setCopiedPreview(true);
                    window.setTimeout(() => setCopiedPreview(false), 1500);
                  });
                }}
                className="inline-flex items-center gap-1 font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {copiedPreview ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPreview ? 'کپی شد' : 'کپی متن نمونه'}</span>
              </button>
              <span
                className={`tabular-nums font-bold whitespace-nowrap ${
                  activePreviewSeg.segments <= 1
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {toPersianDigits(activePreviewSeg.chars)} کاراکتر · {toPersianDigits(activePreviewSeg.segments)} پیامک
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playUiSound('close');
                setPreviewRuleId(null);
              }}
              className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-extrabold cursor-pointer"
            >
              بستن
            </button>
          </div>
        ) : null}
      </MotionPortalModal>
    </div>
  );
}
