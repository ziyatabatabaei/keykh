import { memo, useMemo, useState } from 'react';
import { Check, Copy, Download, Lock, Nfc } from 'lucide-react';
import { NfcStandConfig, Tenant, ThemePresetId } from '@/src/types/contracts';
import {
  buildNfcStandSvgMarkup,
  buildNfcTargetUrl,
  DEFAULT_NFC_STAND_CONFIG,
  downloadNfcStandPng,
  downloadNfcStandSvg,
  sanitizeNfcSubpath,
} from '@/src/lib/nfcStand';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface NfcStandDesignerCardProps {
  tenant: Tenant;
  fallbackPreset?: ThemePresetId;
  nfcStand?: NfcStandConfig;
  branchLabel?: string;
  isFeatureEnabled?: boolean;
  onUpgradePlan?: () => void;
  onSaveNfcAndBranch?: (payload: {
    nfcStand: NfcStandConfig;
    branchLabel?: string;
  }) => void;
}

export const NfcStandDesignerCard = memo(function NfcStandDesignerCard({
  tenant,
  fallbackPreset,
  nfcStand: initialNfc,
  branchLabel: initialBranchLabel,
  isFeatureEnabled = true,
  onUpgradePlan,
  onSaveNfcAndBranch,
}: NfcStandDesignerCardProps) {
  const [config, setConfig] = useState<NfcStandConfig>(
    () => initialNfc ?? DEFAULT_NFC_STAND_CONFIG,
  );
  const [branchLabel, setBranchLabel] = useState(
    initialBranchLabel ?? tenant.branchLabel ?? tenant.neighborhood ?? 'شعبه مرکزی',
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const targetUrl = useMemo(
    () => buildNfcTargetUrl(tenant, config.targetPath),
    [tenant, config.targetPath],
  );

  const previewSvgDataUri = useMemo(() => {
    const svg = buildNfcStandSvgMarkup({ tenant, config, fallbackPreset });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [tenant, config, fallbackPreset]);

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(targetUrl).catch(() => undefined);
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleSave = () => {
    if (!onSaveNfcAndBranch) return;
    onSaveNfcAndBranch({
      nfcStand: {
        ...config,
        targetPath: sanitizeNfcSubpath(config.targetPath),
      },
      branchLabel: branchLabel.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  if (!isFeatureEnabled) {
    return (
      <section className="kk-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>استند رومیزی و کارت دیجیتال NFC در پلن فعلی قفل است</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-6">
            برای طراحی استند چاپی NFC، دریافت خروجی SVG/PNG و لینک اختصاصی تگ NTAG215، پلن اشتراک کسب‌وکار خود را ارتقا دهید.
          </p>
        </div>
        {onUpgradePlan && (
          <button
            type="button"
            onClick={onUpgradePlan}
            className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
          >
            مشاهده و ارتقای پلن
          </button>
        )}
      </section>
    );
  }

  return (
    <section
      id="kk-nfc-stand-section"
      className="kk-surface rounded-2xl grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden"
    >
      <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <Nfc className="w-4 h-4 text-teal-700 dark:text-blue-400" />
          <span>طراحی استند رومیزی و کارت دیجیتال NFC</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          لینک اختصاصی زیر را با اپلیکیشن NFC Tools روی کارت یا برچسب NTAG215 بنویسید؛ مشتریان با نزدیک‌کردن گوشی مستقیم وارد صفحه رزرو می‌شوند.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label htmlFor="br-label" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              نام نمایشی شعبه
            </label>
            <input
              id="br-label"
              type="text"
              value={branchLabel}
              onChange={(e) => {
                setBranchLabel(e.target.value);
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              برای تفکیک شعب روی پروفایل و لیست مدیریت نمایش داده می‌شود.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                تم رنگی استند چاپی
              </label>
              <FieldInfoPopover
                title="تم رنگی استند چاپی"
                description="رنگ‌بندی کلی کارت و استند رومیزی را متناسب با دکور پیشخوان تعیین می‌کند."
              />
            </div>
            <SmartSelect
              value={config.cardTheme}
              onChange={(val) => {
                setConfig((prev) => ({
                  ...prev,
                  cardTheme: val as NfcStandConfig['cardTheme'],
                }));
                setSavedNotice(false);
              }}
              title="تم رنگی استند چاپی"
              options={[
                { value: 'accent', label: 'رنگ برند کسب‌وکار' },
                { value: 'dark', label: 'سرمه‌ای تیره (لوکس)' },
                { value: 'light', label: 'سفید مینیمال' },
                { value: 'custom', label: 'رنگ دلخواه (سفارشی)' },
              ]}
            />
          </div>

          {config.cardTheme === 'custom' && (
            <>
              <div className="space-y-1">
                <label htmlFor="nfc-bg-hex" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                  رنگ پس‌زمینه استند
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="nfc-bg-hex"
                    type="color"
                    value={config.customBgHex || '#0F172A'}
                    onChange={(e) => {
                      setConfig((prev) => ({ ...prev, customBgHex: e.target.value }));
                      setSavedNotice(false);
                    }}
                    className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent shrink-0"
                  />
                  <span dir="ltr" className="text-xs font-mono-num text-slate-700 dark:text-slate-300">
                    {config.customBgHex || '#0F172A'}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="nfc-accent-hex" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                  رنگ تاکید و آیکون
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="nfc-accent-hex"
                    type="color"
                    value={config.customAccentHex || '#0F766E'}
                    onChange={(e) => {
                      setConfig((prev) => ({ ...prev, customAccentHex: e.target.value }));
                      setSavedNotice(false);
                    }}
                    className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent shrink-0"
                  />
                  <span dir="ltr" className="text-xs font-mono-num text-slate-700 dark:text-slate-300">
                    {config.customAccentHex || '#0F766E'}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                سبک طراحی استند
              </label>
              <FieldInfoPopover
                title="سبک طراحی استند"
                description="چیدمان کادر، امواج NFC و محل قرارگیری نشان روی استند را تغییر می‌دهد."
              />
            </div>
            <SmartSelect
              value={config.cardStyle ?? 'classic'}
              onChange={(val) => {
                setConfig((prev) => ({
                  ...prev,
                  cardStyle: val as NfcStandConfig['cardStyle'],
                }));
                setSavedNotice(false);
              }}
              title="سبک طراحی استند"
              options={[
                { value: 'classic', label: 'کلاسیک متعادل' },
                { value: 'minimal', label: 'مینیمال مدرن' },
                { value: 'framed', label: 'قاب‌دار رسمی' },
              ]}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                فرم گوشه‌های کارت
              </label>
              <FieldInfoPopover
                title="فرم گوشه‌های کارت"
                description="مطابق قالب برش کارت ویزیت یا استند پلکسی چاپخانه انتخاب کنید."
              />
            </div>
            <SmartSelect
              value={config.cornerStyle ?? 'rounded'}
              onChange={(val) => {
                setConfig((prev) => ({
                  ...prev,
                  cornerStyle: val as NfcStandConfig['cornerStyle'],
                }));
                setSavedNotice(false);
              }}
              title="فرم گوشه‌های کارت"
              options={[
                { value: 'rounded', label: 'گوشه‌گرد استاندارد' },
                { value: 'sharp', label: 'گوشه‌تیز (معماری)' },
              ]}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                الگوی پس‌زمینه استند
              </label>
              <FieldInfoPopover
                title="الگوی پس‌زمینه استند"
                description="بافت گرافیکی ملایمی به پس‌زمینه کارت چاپی اضافه می‌کند."
              />
            </div>
            <SmartSelect
              value={config.patternStyle ?? 'none'}
              onChange={(val) => {
                setConfig((prev) => ({
                  ...prev,
                  patternStyle: val as NfcStandConfig['patternStyle'],
                }));
                setSavedNotice(false);
              }}
              title="الگوی پس‌زمینه استند"
              options={[
                { value: 'none', label: 'ساده و یک‌دست' },
                { value: 'dots', label: 'نقطه‌ای مینیمال' },
                { value: 'grid', label: 'شبکه هندسی ظریف' },
                { value: 'waves', label: 'خطوط موج‌دار' },
              ]}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                مقصد اسکن یا لمس مشتری
              </label>
              <FieldInfoPopover
                title="مقصد اسکن یا لمس مشتری"
                description="تعیین می‌کند مشتری پس از نزدیک‌کردن گوشی مستقیم کجا باز شود."
              />
            </div>
            <SmartSelect
              value={config.targetPath ?? ''}
              onChange={(val) => {
                setConfig((prev) => ({ ...prev, targetPath: val }));
                setSavedNotice(false);
              }}
              title="مقصد اسکن یا لمس مشتری"
              options={[
                { value: '', label: 'صفحه معرفی و خدمات مجموعه (پیش‌فرض)' },
                { value: '/book', label: 'مستقیم بخش تقویم و ساعت رزرو' },
              ]}
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="nfc-badge" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              برچسب بالای استند
            </label>
            <input
              id="nfc-badge"
              type="text"
              value={config.badgeText ?? ''}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, badgeText: e.target.value }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              عبارت کوتاه بالای کارت استند (خالی بگذارید تا برچسب نمایش داده نشود).
            </p>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="nfc-title" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              تیتر اصلی روی استند
            </label>
            <input
              id="nfc-title"
              type="text"
              value={config.standTitle}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, standTitle: e.target.value }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              تیتر اصلی و درشت در مرکز استند رومیزی.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="nfc-cta" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              متن دکمه / فراخوان روی کارت
            </label>
            <input
              id="nfc-cta"
              type="text"
              value={config.ctaLabel}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, ctaLabel: e.target.value }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              عبارت داخل باکس رنگی بالای کد QR.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="nfc-tagline" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              راهنمای کوتاه زیر تیتر
            </label>
            <input
              id="nfc-tagline"
              type="text"
              value={config.tagline}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, tagline: e.target.value }));
                setSavedNotice(false);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              توضیح تکمیلی برای راهنمایی مشتری هنگام اسکن کارت.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={config.includeQrFallback}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, includeQrFallback: e.target.checked }));
                setSavedNotice(false);
              }}
              className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
            />
            <span>نمایش کد QR روی استند (پشتیبان برای گوشی‌های بدون NFC)</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={config.showLogo ?? true}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, showLogo: e.target.checked }));
                setSavedNotice(false);
              }}
              className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
            />
            <span>نمایش لوگوی مجموعه در بالای کارت استند</span>
          </label>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            آدرس NDEF آماده نوشتن روی تگ NFC:
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={targetUrl}
              dir="ltr"
              className="flex-1 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-800 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:border-teal-700 cursor-pointer shrink-0"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'کپی شد' : 'کپی لینک'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={!onSaveNfcAndBranch}
            className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            ذخیره تنظیمات استند
          </button>
          <button
            type="button"
            onClick={() => downloadNfcStandSvg({ tenant, config, fallbackPreset })}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود طرح SVG چاپی</span>
          </button>
          <button
            type="button"
            onClick={() => downloadNfcStandPng({ tenant, config, fallbackPreset })}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود تصویر PNG</span>
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              ذخیره شد
            </span>
          )}
        </div>
      </div>

      <div className="lg:col-span-5 p-6 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col items-center justify-center gap-3">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          پیش‌نمایش زنده استند چاپی (A5 / کارت رومیزی)
        </div>
        <img
          src={previewSvgDataUri}
          alt={`پیش‌نمایش استند دیجیتال NFC برای ${tenant.name}`}
          className="w-full max-w-[260px] rounded-2xl shadow-md"
        />
      </div>
    </section>
  );
});
