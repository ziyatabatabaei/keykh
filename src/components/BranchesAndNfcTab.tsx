import { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  Nfc,
  Plus,
} from 'lucide-react';
import {
  Appointment,
  NfcStandConfig,
  Tenant,
  ThemePresetId,
} from '@/src/types/contracts';
import {
  buildNfcStandSvgMarkup,
  buildNfcTargetUrl,
  DEFAULT_NFC_STAND_CONFIG,
  downloadNfcStandPng,
  downloadNfcStandSvg,
  sanitizeNfcSubpath,
} from '@/src/lib/nfcStand';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';

interface BranchesAndNfcTabProps {
  tenant: Tenant;
  allTenants: Tenant[];
  appointments: Appointment[];
  fallbackPreset?: ThemePresetId;
  nfcStand?: NfcStandConfig;
  branchLabel?: string;
  onSaveNfcAndBranch?: (payload: {
    nfcStand: NfcStandConfig;
    branchLabel?: string;
  }) => void;
  onOpenTenant: (slug: string) => void;
  onCreateBranch?: () => void;
}

export function BranchesAndNfcTab({
  tenant,
  allTenants,
  appointments,
  fallbackPreset,
  nfcStand: initialNfc,
  branchLabel: initialBranchLabel,
  onSaveNfcAndBranch,
  onOpenTenant,
  onCreateBranch,
}: BranchesAndNfcTabProps) {
  const [config, setConfig] = useState<NfcStandConfig>(
    () => initialNfc ?? DEFAULT_NFC_STAND_CONFIG,
  );
  const [branchLabel, setBranchLabel] = useState(initialBranchLabel ?? tenant.neighborhood ?? 'شعبه مرکزی');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const ownerBranches = useMemo(
    () =>
      allTenants.filter(
        (t) => t.id === tenant.id || (t.ownerUserId && t.ownerUserId === tenant.ownerUserId),
      ),
    [allTenants, tenant.id, tenant.ownerUserId],
  );

  const branchMetrics = useMemo(() => {
    const ids = new Set(ownerBranches.map((b) => b.id));
    const scopedAppts = appointments.filter((a) => ids.has(a.tenantId));
    const totalRevenue = scopedAppts
      .filter((a) => a.status === 'completed' || a.paymentStatus === 'paid')
      .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
    return {
      branchesCount: ownerBranches.length,
      totalBookings: scopedAppts.length,
      totalRevenue,
    };
  }, [ownerBranches, appointments]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            مدیریت شعب و استند دیجیتال NFC
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            پایش یکپارچه شعب مجموعه و طراحی کارت/استند رومیزی NFC با پشتیبان QR برای «{tenant.name}».
          </p>
        </div>

        {onCreateBranch && (
          <button
            type="button"
            onClick={onCreateBranch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ثبت شعبه جدید</span>
          </button>
        )}
      </div>

      {/* Multi-branch Summary */}
      <section className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800">
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">تعداد شعب</div>
            <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {toPersianDigits(branchMetrics.branchesCount)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">مجموع رزروها</div>
            <div className="text-xl font-black text-teal-700 dark:text-blue-400 tabular-nums">
              {toPersianDigits(branchMetrics.totalBookings)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">فروش تجمیعی</div>
            <div className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {formatPersianPrice(branchMetrics.totalRevenue)}
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {ownerBranches.map((b) => {
            const count = appointments.filter((a) => a.tenantId === b.id).length;
            return (
              <div key={b.id} className="px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {b.name} {b.id === tenant.id ? '· (شعبه فعلی)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {b.city}، {b.neighborhood} · {toPersianDigits(count)} رزرو
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTenant(b.slug)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>مشاهده صفحه</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* NFC Stand Designer */}
      <section className="kk-surface rounded-2xl grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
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
                placeholder="مثلاً: شعبه نیاوران"
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                برای تفکیک شعب روی پروفایل و لیست مدیریت نمایش داده می‌شود.
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="nfc-theme" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                تم رنگی استند چاپی
              </label>
              <select
                id="nfc-theme"
                value={config.cardTheme}
                onChange={(e) => {
                  setConfig((prev) => ({
                    ...prev,
                    cardTheme: e.target.value as NfcStandConfig['cardTheme'],
                  }));
                  setSavedNotice(false);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="accent">رنگ برند کسب‌وکار</option>
                <option value="dark">سرمه‌ای تیره (لوکس)</option>
                <option value="light">سفید مینیمال</option>
                <option value="custom">رنگ دلخواه (سفارشی)</option>
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                رنگ‌بندی کلی کارت و استند رومیزی را متناسب با دکور پیشخوان تعیین می‌کند.
              </p>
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
              <label htmlFor="nfc-style" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                سبک طراحی استند
              </label>
              <select
                id="nfc-style"
                value={config.cardStyle ?? 'classic'}
                onChange={(e) => {
                  setConfig((prev) => ({
                    ...prev,
                    cardStyle: e.target.value as NfcStandConfig['cardStyle'],
                  }));
                  setSavedNotice(false);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="classic">کلاسیک متعادل</option>
                <option value="minimal">مینیمال مدرن</option>
                <option value="framed">قاب‌دار رسمی</option>
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                چیدمان کادر، امواج NFC و محل قرارگیری نشان روی استند را تغییر می‌دهد.
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="nfc-corner" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                فرم گوشه‌های کارت
              </label>
              <select
                id="nfc-corner"
                value={config.cornerStyle ?? 'rounded'}
                onChange={(e) => {
                  setConfig((prev) => ({
                    ...prev,
                    cornerStyle: e.target.value as NfcStandConfig['cornerStyle'],
                  }));
                  setSavedNotice(false);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="rounded">گوشه‌گرد استاندارد</option>
                <option value="sharp">گوشه‌تیز (معماری)</option>
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                مطابق قالب برش کارت ویزیت یا استند پلکسی چاپخانه انتخاب کنید.
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="nfc-pattern" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                الگوی پس‌زمینه استند
              </label>
              <select
                id="nfc-pattern"
                value={config.patternStyle ?? 'none'}
                onChange={(e) => {
                  setConfig((prev) => ({
                    ...prev,
                    patternStyle: e.target.value as NfcStandConfig['patternStyle'],
                  }));
                  setSavedNotice(false);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="none">ساده و یک‌دست</option>
                <option value="dots">نقطه‌ای مینیمال</option>
                <option value="grid">شبکه هندسی ظریف</option>
                <option value="waves">خطوط موج‌دار</option>
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                بافت گرافیکی ملایمی به پس‌زمینه کارت چاپی اضافه می‌کند.
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="nfc-target-path" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                مقصد اسکن یا لمس مشتری
              </label>
              <select
                id="nfc-target-path"
                value={config.targetPath ?? ''}
                onChange={(e) => {
                  setConfig((prev) => ({ ...prev, targetPath: e.target.value }));
                  setSavedNotice(false);
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              >
                <option value="">صفحه معرفی و خدمات مجموعه (پیش‌فرض)</option>
                <option value="/book">مستقیم بخش تقویم و ساعت رزرو</option>
              </select>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تعیین می‌کند مشتری پس از نزدیک‌کردن گوشی مستقیم کجا باز شود.
              </p>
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
                placeholder="مثلاً: رزرو آنلاین بدون معطلی"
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
                placeholder="مثلاً: برای رزرو نوبت گوشی را نزدیک کنید"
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
                placeholder="مثلاً: اسکن یا لمس برای رزرو"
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
                placeholder="مثلاً: ساعت‌های آزاد امروز را ببینید و نوبت بگیرید"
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

          {/* NDEF URI Copy Box */}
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

        {/* Live Stand Artwork Preview */}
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
    </div>
  );
}
