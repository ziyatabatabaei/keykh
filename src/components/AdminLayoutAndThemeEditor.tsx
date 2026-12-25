import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutTemplate,
  Moon,
  Palette,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  HomeSectionConfig,
  SiteConfig,
  SiteThemePaletteConfig,
} from '@/src/types/contracts';
import {
  DEFAULT_HOME_LAYOUT,
  DEFAULT_SITE_THEME_PALETTE,
  THEME_PALETTE_PRESETS,
} from '@/src/data/landingContent';
import { getContrastRatio, isValidHexColor } from '@/src/lib/themes';
import { toPersianDigits } from '@/src/lib/booking';

interface AdminLayoutAndThemeEditorProps {
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (siteConfig: SiteConfig) => void;
}

function mergeHomeLayout(raw?: HomeSectionConfig[]): HomeSectionConfig[] {
  if (!raw || raw.length === 0) {
    return DEFAULT_HOME_LAYOUT.map((s) => ({ ...s }));
  }
  const byId = new Map(DEFAULT_HOME_LAYOUT.map((s) => [s.id, s]));
  const result: HomeSectionConfig[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const def = byId.get(item.id);
    if (!def || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push({
      ...def,
      enabled: typeof item.enabled === 'boolean' ? item.enabled : def.enabled,
    });
  }
  for (const def of DEFAULT_HOME_LAYOUT) {
    if (!seen.has(def.id)) {
      result.push({ ...def });
    }
  }
  return result;
}

function moveSection(
  list: HomeSectionConfig[],
  index: number,
  direction: -1 | 1,
): HomeSectionConfig[] {
  const nextIdx = index + direction;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = list.slice();
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIdx, 0, moved);
  return copy;
}

interface ColorFieldProps {
  label: string;
  helper: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorField({ label, helper, value, onChange }: ColorFieldProps) {
  const valid = isValidHexColor(value);
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={valid ? value : '#0f766e'}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer shrink-0"
        />
        <input
          type="text"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#0f766e"
          className={`w-full rounded-lg border px-2.5 py-2 text-xs font-mono-num bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${
            valid
              ? 'border-slate-300 dark:border-slate-700'
              : 'border-rose-500 dark:border-rose-400'
          }`}
        />
      </div>
      <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
        {helper}
      </p>
    </div>
  );
}

export function AdminLayoutAndThemeEditor({
  siteConfig,
  onUpdateSiteConfig,
}: AdminLayoutAndThemeEditorProps) {
  const homeLayout = useMemo(
    () => mergeHomeLayout(siteConfig.homeLayout),
    [siteConfig.homeLayout],
  );
  const enabledCount = homeLayout.filter((s) => s.enabled).length;

  const palette: SiteThemePaletteConfig = {
    ...DEFAULT_SITE_THEME_PALETTE,
    ...(siteConfig.themePalette ?? {}),
  };

  const commitLayout = (next: HomeSectionConfig[]) => {
    onUpdateSiteConfig({
      ...siteConfig,
      homeLayout: next,
    });
  };

  const commitPalette = (next: SiteThemePaletteConfig) => {
    onUpdateSiteConfig({
      ...siteConfig,
      themePalette: next,
    });
  };

  const updatePaletteField = (
    key: keyof Omit<SiteThemePaletteConfig, 'presetId'>,
    val: string,
  ) => {
    commitPalette({
      ...palette,
      presetId: 'custom',
      [key]: val.trim(),
    });
  };

  const lightTextContrast = getContrastRatio(
    palette.lightText,
    palette.lightSurface,
  );
  const lightBtnContrast = getContrastRatio('#ffffff', palette.lightPrimary);
  const darkTextContrast = getContrastRatio(
    palette.darkText,
    palette.darkSurface,
  );
  const darkBtnContrast = getContrastRatio('#020617', palette.darkPrimary);

  const renderContrastBadge = (label: string, ratio: number) => {
    const ok = ratio >= 4.5;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
          ok
            ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
            : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
        }`}
      >
        {ok ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{label}:</span>
        <span dir="ltr" className="font-mono-num">
          {ratio.toFixed(1)}:1
        </span>
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Homepage Layout Editor */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <LayoutTemplate className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                چیدمان و ترتیب بخش‌های صفحه اصلی
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                ترتیب نمایش بخش‌های صفحه اصلی را با دکمه‌های بالا و پایین تغییر دهید یا هر بخشی را موقتاً مخفی کنید. اکنون{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {toPersianDigits(enabledCount)}
                </strong>{' '}
                بخش از{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {toPersianDigits(homeLayout.length)}
                </strong>{' '}
                بخش فعال است.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              commitLayout(DEFAULT_HOME_LAYOUT.map((s) => ({ ...s })))
            }
            className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازگردانی چیدمان پیش‌فرض</span>
          </button>
        </div>

        <div className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800/80 overflow-hidden">
          {homeLayout.map((section, idx) => (
            <div
              key={section.id}
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-opacity ${
                section.enabled
                  ? ''
                  : 'opacity-60 bg-slate-50/60 dark:bg-slate-900/40'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-bold font-mono-num shrink-0 mt-0.5">
                  {toPersianDigits(idx + 1)}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {section.label}
                  </div>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => commitLayout(moveSection(homeLayout, idx, -1))}
                  aria-label={`انتقال ${section.label} به بالا`}
                  className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === homeLayout.length - 1}
                  onClick={() => commitLayout(moveSection(homeLayout, idx, 1))}
                  aria-label={`انتقال ${section.label} به پایین`}
                  className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitLayout(
                      homeLayout.map((s) =>
                        s.id === section.id
                          ? { ...s, enabled: !s.enabled }
                          : s,
                      ),
                    )
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-colors ${
                    section.enabled
                      ? 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {section.enabled ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                  <span>{section.enabled ? 'نمایش فعال' : 'مخفی'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Global Color Palette Editor */}
      <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                پالت رنگی سراسری سایت (حالت روشن و تیره)
              </h2>
              <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
                یک پالت آماده را انتخاب کنید یا رنگ‌های اصلی، پس‌زمینه، کارت‌ها و متن را برای هر دو حالت روز و شب شخصی‌سازی کنید. تغییرات بلافاصله در کل پلتفرم اعمال می‌شود.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => commitPalette({ ...DEFAULT_SITE_THEME_PALETTE })}
            className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>بازگردانی رنگ پیش‌فرض</span>
          </button>
        </div>

        {/* Presets */}
        <div className="kk-surface rounded-2xl p-5 space-y-6">
          <div className="space-y-2.5">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              پالت‌های آماده پیشنهادی
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هر پالت از قبل برای خوانایی بالا در موبایل و دسکتاپ تنظیم شده است.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {THEME_PALETTE_PRESETS.map((preset) => {
                const isSelected = palette.presetId === preset.presetId;
                return (
                  <button
                    key={preset.presetId}
                    type="button"
                    onClick={() =>
                      commitPalette({
                        presetId: preset.presetId,
                        lightPrimary: preset.lightPrimary,
                        lightBackground: preset.lightBackground,
                        lightSurface: preset.lightSurface,
                        lightText: preset.lightText,
                        darkPrimary: preset.darkPrimary,
                        darkBackground: preset.darkBackground,
                        darkSurface: preset.darkSurface,
                        darkText: preset.darkText,
                      })
                    }
                    className={`rounded-xl p-3.5 text-right transition-colors cursor-pointer flex flex-col gap-2.5 ${
                      isSelected
                        ? 'bg-teal-50/90 dark:bg-teal-950/45 ring-2 ring-teal-700 dark:ring-teal-400'
                        : 'bg-slate-50/80 dark:bg-slate-900/55 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {preset.label}
                      </span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-400">
                      {preset.description}
                    </p>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {[
                        preset.lightPrimary,
                        preset.lightBackground,
                        preset.darkPrimary,
                        preset.darkBackground,
                      ].map((hex, i) => (
                        <span
                          key={`${preset.presetId}-${i}`}
                          style={{ backgroundColor: hex }}
                          aria-hidden="true"
                          className="w-5 h-5 rounded-full ring-1 ring-slate-900/15 dark:ring-white/20 shrink-0"
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Light & Dark Pickers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5 border-t border-slate-200/80 dark:border-slate-800">
            {/* Light Mode Column */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>رنگ‌های حالت روشن (روز)</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderContrastBadge('خوانایی متن', lightTextContrast)}
                  {renderContrastBadge('دکمه اصلی', lightBtnContrast)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ColorField
                  label="رنگ اصلی دکمه‌ها و تاکید"
                  helper="مثال: #0f766e (سبزآبی تیره)"
                  value={palette.lightPrimary}
                  onChange={(v) => updatePaletteField('lightPrimary', v)}
                />
                <ColorField
                  label="رنگ پس‌زمینه کل صفحه"
                  helper="مثال: #ebeff6 (خاکستری آبی خیلی روشن)"
                  value={palette.lightBackground}
                  onChange={(v) => updatePaletteField('lightBackground', v)}
                />
                <ColorField
                  label="رنگ سطح کارت‌ها و پنل‌ها"
                  helper="مثال: #ffffff (سفید خالص)"
                  value={palette.lightSurface}
                  onChange={(v) => updatePaletteField('lightSurface', v)}
                />
                <ColorField
                  label="رنگ اصلی متن‌ها"
                  helper="مثال: #0f172a (سرمه‌ای بسیار تیره)"
                  value={palette.lightText}
                  onChange={(v) => updatePaletteField('lightText', v)}
                />
              </div>

              {/* Mini Preview Light */}
              <div
                style={{
                  backgroundColor: isValidHexColor(palette.lightBackground)
                    ? palette.lightBackground
                    : '#ebeff6',
                }}
                className="rounded-xl p-3.5 ring-1 ring-slate-900/10"
              >
                <div
                  style={{
                    backgroundColor: isValidHexColor(palette.lightSurface)
                      ? palette.lightSurface
                      : '#ffffff',
                    color: isValidHexColor(palette.lightText)
                      ? palette.lightText
                      : '#0f172a',
                  }}
                  className="rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      پیش‌نمایش کارت حالت روشن
                    </div>
                    <div className="text-[11px] opacity-75 truncate">
                      نمونه متن و دکمه اقدام اصلی
                    </div>
                  </div>
                  <span
                    style={{
                      backgroundColor: isValidHexColor(palette.lightPrimary)
                        ? palette.lightPrimary
                        : '#0f766e',
                      color: '#ffffff',
                    }}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-bold shrink-0"
                  >
                    رزرو نوبت
                  </span>
                </div>
              </div>
            </div>

            {/* Dark Mode Column */}
            <div className="space-y-4 lg:border-r lg:border-slate-200/80 lg:dark:border-slate-800 lg:pr-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <Moon className="w-4 h-4 text-sky-400" />
                  <span>رنگ‌های حالت تیره (شب)</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderContrastBadge('خوانایی متن', darkTextContrast)}
                  {renderContrastBadge('دکمه اصلی', darkBtnContrast)}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ColorField
                  label="رنگ اصلی دکمه‌ها و تاکید"
                  helper="مثال: #3b82f6 (آبی روشن خوانا)"
                  value={palette.darkPrimary}
                  onChange={(v) => updatePaletteField('darkPrimary', v)}
                />
                <ColorField
                  label="رنگ پس‌زمینه کل صفحه"
                  helper="مثال: #060a13 (مشکی سرمه‌ای)"
                  value={palette.darkBackground}
                  onChange={(v) => updatePaletteField('darkBackground', v)}
                />
                <ColorField
                  label="رنگ سطح کارت‌ها و پنل‌ها"
                  helper="مثال: #0f172a (سرمه‌ای تیره)"
                  value={palette.darkSurface}
                  onChange={(v) => updatePaletteField('darkSurface', v)}
                />
                <ColorField
                  label="رنگ اصلی متن‌ها"
                  helper="مثال: #f1f5f9 (سفید نرم)"
                  value={palette.darkText}
                  onChange={(v) => updatePaletteField('darkText', v)}
                />
              </div>

              {/* Mini Preview Dark */}
              <div
                style={{
                  backgroundColor: isValidHexColor(palette.darkBackground)
                    ? palette.darkBackground
                    : '#060a13',
                }}
                className="rounded-xl p-3.5 ring-1 ring-white/10"
              >
                <div
                  style={{
                    backgroundColor: isValidHexColor(palette.darkSurface)
                      ? palette.darkSurface
                      : '#0f172a',
                    color: isValidHexColor(palette.darkText)
                      ? palette.darkText
                      : '#f1f5f9',
                  }}
                  className="rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      پیش‌نمایش کارت حالت تیره
                    </div>
                    <div className="text-[11px] opacity-75 truncate">
                      نمونه متن و دکمه اقدام اصلی
                    </div>
                  </div>
                  <span
                    style={{
                      backgroundColor: isValidHexColor(palette.darkPrimary)
                        ? palette.darkPrimary
                        : '#3b82f6',
                      color: '#020617',
                    }}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-bold shrink-0"
                  >
                    رزرو نوبت
                  </span>
                </div>
              </div>
            </div>
          </div>

          {(lightTextContrast < 4.5 ||
            lightBtnContrast < 4.5 ||
            darkTextContrast < 4.5 ||
            darkBtnContrast < 4.5) && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs leading-6 text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                یکی از ترکیب‌های رنگی انتخاب‌شده کنتراست کمتر از ۴.۵:۱ دارد و ممکن است خواندن متن در آفتاب یا صفحه‌نمایش گوشی سخت شود. پیشنهاد می‌شود رنگ تیره‌تر یا روشن‌تری انتخاب کنید.
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
