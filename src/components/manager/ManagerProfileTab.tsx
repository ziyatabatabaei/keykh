import { lazy, memo, Suspense, useState } from 'react';
import { Palette, Phone, Upload } from 'lucide-react';
import {
  BookingFlowOrder,
  BusinessCategory,
  Tenant,
  ThemePresetId,
} from '@/src/types/contracts';
import { CATEGORY_THEMES } from '@/src/lib/themes';
import {
  getSafeHeroPalette,
  HERO_BG_SWATCHES,
  isValidHexColor,
  resolveTenantAccentHex,
  SUGGESTED_HEX_SWATCHES,
} from '@/src/lib/categoryDecor';
import { uploadMediaFile } from '@/src/lib/mediaStorage';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

const ProfileLayoutBuilder = lazy(() =>
  import('@/src/components/manager/ProfileLayoutBuilder').then((m) => ({
    default: m.ProfileLayoutBuilder,
  })),
);
const CustomDomainSettingsCard = lazy(() =>
  import('@/src/components/manager/CustomDomainSettingsCard').then((m) => ({
    default: m.CustomDomainSettingsCard,
  })),
);

interface ManagerProfileTabProps {
  currentDraft: Tenant;
  setProfileDraft: (tenant: Tenant) => void;
  categories: BusinessCategory[];
  canCustomBrand: boolean;
  presetGalleryChoices: { label: string; url: string }[];
  onGoToContact: () => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const ManagerProfileTab = memo(function ManagerProfileTab({
  currentDraft,
  setProfileDraft,
  categories,
  canCustomBrand,
  presetGalleryChoices,
  onGoToContact,
  onUpdateTenantProfile,
  setConfirmDialog,
}: ManagerProfileTabProps) {
  const [profileImageError, setProfileImageError] = useState<string | null>(null);

  const handleProfileLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentDraft) return;
    setProfileImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: currentDraft.id,
        kind: 'logo',
        altText: `لوگو ${currentDraft.name}`,
      });
      setProfileDraft({ ...currentDraft, logoImage: uploaded.url });
    } catch (err) {
      setProfileImageError(err instanceof Error ? err.message : 'آپلود لوگو انجام نشد.');
    }
  };

  const handleProfileCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentDraft) return;
    setProfileImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: currentDraft.id,
        kind: 'cover',
        altText: `تصویر شاخص ${currentDraft.name}`,
      });
      setProfileDraft({ ...currentDraft, coverImage: uploaded.url });
    } catch (err) {
      setProfileImageError(err instanceof Error ? err.message : 'آپلود تصویر شاخص انجام نشد.');
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setConfirmDialog({
          title: 'ذخیره تنظیمات پروفایل',
          message:
            'تغییرات ظاهری، رنگ تم و اطلاعات عمومی کسب‌وکار در صفحه اصلی نمایش داده می‌شوند. تایید می‌کنید؟',
          confirmLabel: 'ذخیره تغییرات',
          onConfirm: () => onUpdateTenantProfile(currentDraft),
        });
      }}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6 kk-tab-panel-enter"
    >
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          تنظیمات پروفایل و شخصی‌سازی
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          آدرس اختصاصی: <span className="font-mono-num">{currentDraft.slug}.keykhalie.ir</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            نام کسب‌وکار
          </label>
          <input
            type="text"
            value={currentDraft.name}
            onChange={(e) => setProfileDraft({ ...currentDraft, name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            دسته‌بندی شغلی
          </label>
          <SmartSelect
            searchable
            value={currentDraft.categoryId}
            title="انتخاب دسته‌بندی شغلی"
            onChange={(val) =>
              setProfileDraft({ ...currentDraft, categoryId: val })
            }
            options={categories.map((c) => ({
              value: c.id,
              label: c.name,
            }))}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            شهر
          </label>
          <input
            type="text"
            value={currentDraft.city}
            onChange={(e) => setProfileDraft({ ...currentDraft, city: e.target.value })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="space-y-1.5 flex flex-col justify-end">
          <button
            type="button"
            onClick={onGoToContact}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-teal-700/30 dark:border-blue-400/35 bg-teal-50/70 dark:bg-blue-950/35 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-blue-200 hover:bg-teal-100/80 dark:hover:bg-blue-950/55 cursor-pointer transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>مدیریت شماره و راه‌های ارتباطی</span>
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          شعار کوتاه (Tagline)
        </label>
        <input
          type="text"
          value={currentDraft.tagline}
          onChange={(e) => setProfileDraft({ ...currentDraft, tagline: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          توضیحات کامل کسب‌وکار
        </label>
        <textarea
          rows={3}
          value={currentDraft.description}
          onChange={(e) =>
            setProfileDraft({ ...currentDraft, description: e.target.value })
          }
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>

      {/* Per-business Appearance Customization: Palette, Logo, Cover Image */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            شخصی‌سازی ظاهر صفحه عمومی (پالت رنگی، لوگو و تصویر شاخص)
          </span>
        </div>

        {profileImageError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
          >
            {profileImageError}
          </div>
        )}

        {/* Palette preset picker */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              پالت رنگی صفحه کسب‌وکار
            </span>
            {currentDraft.themePresetOverride && (
              <button
                type="button"
                onClick={() =>
                  setProfileDraft({ ...currentDraft, themePresetOverride: undefined })
                }
                className="text-teal-700 dark:text-teal-400 hover:underline font-medium cursor-pointer"
              >
                بازگشت به پیش‌فرض صنف
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(Object.keys(CATEGORY_THEMES) as ThemePresetId[]).map((presetKey) => {
              const preset = CATEGORY_THEMES[presetKey];
              const active = currentDraft.themePresetOverride === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() =>
                    setProfileDraft({ ...currentDraft, themePresetOverride: presetKey })
                  }
                  className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
                    active
                      ? 'border-teal-700 dark:border-teal-400 bg-teal-50/75 dark:bg-teal-950/35'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                      style={{ backgroundColor: preset.swatchHex }}
                    />
                    <span className="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                      {preset.label}
                    </span>
                  </div>
                  <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 mt-1 break-words">
                    {preset.moodNote}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Hex Brand Accent Color Picker */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                کد رنگ اختصاصی برند (دکمه‌ها و هایلایت‌های صفحه شما)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                می‌توانید از رنگ‌های پیشنهادی زیر انتخاب کنید یا کد ۶رقمی رنگ برند خود را وارد کنید (مثال: <span dir="ltr">#2563EB</span>).
              </p>
            </div>
            {currentDraft.accentOverride && (
              <button
                type="button"
                onClick={() =>
                  setProfileDraft({ ...currentDraft, accentOverride: undefined })
                }
                className="text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                حذف رنگ سفارشی
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SUGGESTED_HEX_SWATCHES.map((sw) => {
              const active =
                (currentDraft.accentOverride ?? '').toLowerCase() ===
                sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.label}
                  onClick={() =>
                    setProfileDraft({ ...currentDraft, accentOverride: sw.hex })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                      : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <input
              type="color"
              aria-label="انتخاب رنگ اختصاصی برند"
              value={
                isValidHexColor(currentDraft.accentOverride)
                  ? currentDraft.accentOverride
                  : CATEGORY_THEMES[currentDraft.themePresetOverride ?? 'neutral'].swatchHex
              }
              onChange={(e) =>
                setProfileDraft({ ...currentDraft, accentOverride: e.target.value })
              }
              className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer"
            />
            <input
              type="text"
              dir="ltr"
              value={currentDraft.accentOverride ?? ''}
              onChange={(e) =>
                setProfileDraft({ ...currentDraft, accentOverride: e.target.value })
              }
              className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
            />
            {currentDraft.accentOverride && !isValidHexColor(currentDraft.accentOverride) && (
              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                کد رنگ باید به شکل #RRGGBB باشد (مثال: #2563EB).
              </span>
            )}
          </div>
        </div>

        {/* Hero Profile Background Color Picker (auto-adjusts text & button contrast!) */}
        {(() => {
          const effectiveAccent = resolveTenantAccentHex(
            currentDraft.accentOverride,
            currentDraft.themePresetOverride,
            categories.find((c) => c.id === currentDraft.categoryId)?.themePreset,
          );
          const previewPalette = getSafeHeroPalette(
            currentDraft.heroBgColor,
            effectiveAccent,
          );
          return (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    رنگ پس‌زمینه کارت معرفی بالای صفحه (هیرو)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-5">
                    اگر رنگ دلخواهی برای پس‌زمینه معرفی کسب‌وکار انتخاب کنید، رنگ نوشته‌ها و دکمه‌های تماس و رزرو به‌صورت خودکار برای بیشترین خوانایی تنظیم می‌شود تا هیچ تداخلی ایجاد نشود.
                  </p>
                </div>
                {currentDraft.heroBgColor && (
                  <button
                    type="button"
                    onClick={() =>
                      setProfileDraft({ ...currentDraft, heroBgColor: undefined })
                    }
                    className="text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    بازگشت به پس‌زمینه پیش‌فرض
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {HERO_BG_SWATCHES.map((sw) => {
                  const active =
                    (currentDraft.heroBgColor ?? '').toLowerCase() ===
                    sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        setProfileDraft({ ...currentDraft, heroBgColor: sw.hex })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                          : 'border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-400/50 shrink-0"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <input
                  type="color"
                  aria-label="انتخاب رنگ پس‌زمینه هیرو"
                  value={
                    isValidHexColor(currentDraft.heroBgColor)
                      ? currentDraft.heroBgColor
                      : '#FFFFFF'
                  }
                  onChange={(e) =>
                    setProfileDraft({ ...currentDraft, heroBgColor: e.target.value })
                  }
                  className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={currentDraft.heroBgColor ?? ''}
                  onChange={(e) =>
                    setProfileDraft({ ...currentDraft, heroBgColor: e.target.value })
                  }
                  className="w-36 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                />
                {currentDraft.heroBgColor && !isValidHexColor(currentDraft.heroBgColor) && (
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    کد رنگ باید به شکل #RRGGBB باشد (مثال: #FDF2F8).
                  </span>
                )}
              </div>

              {previewPalette.isCustomBg && (
                <div
                  className="rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors"
                  style={{
                    backgroundColor: previewPalette.bgHex,
                    borderColor: previewPalette.dividerColor,
                  }}
                >
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div
                      className="text-xs font-extrabold"
                      style={{ color: previewPalette.headingColor }}
                    >
                      پیش‌نمایش خوانایی روی صفحه {currentDraft.name}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: previewPalette.mutedColor }}
                    >
                      دکمه‌ها و متن‌ها به‌طور خودکار با پس‌زمینه هماهنگ شده‌اند.
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-[11px] font-bold"
                      style={previewPalette.primaryBtn}
                    >
                      رزرو سریع نوبت
                    </span>
                    <span
                      className="inline-flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-[11px] font-bold"
                      style={previewPalette.secondaryBtn}
                    >
                      تماس
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Logo + Cover Image Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          {/* Logo */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              لوگو یا نشانه کسب‌وکار
            </div>
            <div className="flex items-center gap-3">
              {currentDraft.logoImage && isSafeImageSrc(currentDraft.logoImage) ? (
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 shrink-0">
                  <img
                    src={currentDraft.logoImage}
                    alt="پیش‌نمایش لوگو"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center text-lg font-extrabold shrink-0">
                  {currentDraft.logoText || 'ک'}
                </div>
              )}
              <div className="flex-1 space-y-1">
                <label className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  حروف نشانه (در صورت نبود عکس لوگو)
                </label>
                <input
                  type="text"
                  maxLength={3}
                  value={currentDraft.logoText}
                  onChange={(e) =>
                    setProfileDraft({ ...currentDraft, logoText: e.target.value })
                  }
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-teal-600">
                <Upload className="w-3.5 h-3.5" />
                <span>آپلود لوگو</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleProfileLogoUpload}
                  className="hidden"
                />
              </label>
              {currentDraft.logoImage && (
                <button
                  type="button"
                  onClick={() => setProfileDraft({ ...currentDraft, logoImage: undefined })}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  حذف عکس لوگو
                </button>
              )}
            </div>
          </div>

          {/* Cover Image */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              تصویر شاخص صفحه (کاور اصلی)
            </div>
            <div className="flex items-start gap-3">
              <div className="w-24 aspect-[16/10] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-slate-200 dark:bg-slate-800 shrink-0">
                <SafeImage
                  src={currentDraft.coverImage}
                  alt={currentDraft.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 space-y-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-teal-600">
                  <Upload className="w-3.5 h-3.5" />
                  <span>آپلود کاور دلخواه</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleProfileCoverUpload}
                    className="hidden"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {presetGalleryChoices.slice(0, 4).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setProfileDraft({ ...currentDraft, coverImage: preset.url })
                      }
                      className={`px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                        currentDraft.coverImage === preset.url
                          ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Flow & In-Person Payment Controls */}
      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            تنظیمات پرداخت حضوری و ترتیب انتخاب نوبت
          </h2>
          <p className="text-[11.5px] leading-5 text-slate-500 dark:text-slate-400">
            این تنظیمات به‌صورت پیش‌فرض روی کل کسب‌وکار اعمال می‌شود؛ برای هر خدمت یا متخصص می‌توانید آن را به‌صورت جداگانه تغییر دهید.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              پرداخت حضوری در محل (کل مجموعه)
            </label>
            <SmartSelect
              value={currentDraft.allowInPersonPayment ? 'enabled' : 'disabled'}
              title="وضعیت کلی پرداخت حضوری"
              onChange={(val) =>
                setProfileDraft({
                  ...currentDraft,
                  allowInPersonPayment: val === 'enabled',
                })
              }
              options={[
                {
                  value: 'disabled',
                  label: 'غیرفعال (پیش‌فرض: فقط پرداخت آنلاین)',
                  hint: 'مشتری مبلغ را آنلاین پرداخت می‌کند',
                },
                {
                  value: 'enabled',
                  label: 'فعال (مجاز برای پرداخت در محل)',
                  hint: 'اگر خدمت بیعانه نداشته باشد، گزینه پرداخت حضوری نمایش داده می‌شود',
                },
              ]}
            />
            <p className="text-[11px] leading-5 text-amber-800 dark:text-amber-300">
              توجه: برای خدمات یا متخصصانی که درصد بیعانه دارند، پرداخت حضوری به‌طور خودکار برای بیعانه قفل است.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              ترتیب پیش‌فرض انتخاب مشتری
            </label>
            <SmartSelect
              value={currentDraft.bookingFlowOrder ?? 'service_first'}
              title="ترتیب پیش‌فرض انتخاب نوبت"
              onChange={(val) =>
                setProfileDraft({
                  ...currentDraft,
                  bookingFlowOrder: val as BookingFlowOrder,
                })
              }
              options={[
                {
                  value: 'service_first',
                  label: 'ابتدا خدمت، سپس متخصص',
                  hint: 'مناسب برای زمانی که مشتری دنبال خدمت مشخصی است',
                },
                {
                  value: 'resource_first',
                  label: 'ابتدا متخصص، سپس خدمت',
                  hint: 'مناسب برای سالن‌ها و کلینیک‌هایی که مشتری متخصص خاص خود را می‌خواهد',
                },
              ]}
            />
            <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              مشتری همچنان می‌تواند در صفحه رزرو با یک دکمه ترتیب نمایش را جابجا کند.
            </p>
          </div>
        </div>
      </div>

      {/* Section visibility toggles (gated by custom_branding) */}
      <Suspense fallback={<div className="kk-surface rounded-2xl h-32 animate-pulse" />}>
        <ProfileLayoutBuilder
          order={currentDraft.profileSectionOrder}
          visibleSections={currentDraft.visibleSections}
          canCustomize={canCustomBrand}
          onChangeOrder={(nextOrder) =>
            setProfileDraft({ ...currentDraft, profileSectionOrder: nextOrder })
          }
          onChangeVisibleSections={(nextSections) =>
            setProfileDraft({ ...currentDraft, visibleSections: nextSections })
          }
        />
      </Suspense>

      <Suspense fallback={<div className="kk-surface rounded-2xl h-28 animate-pulse" />}>
        <CustomDomainSettingsCard
          tenantSlug={currentDraft.slug}
          customDomain={currentDraft.customDomain}
          customDomainStatus={currentDraft.customDomainStatus}
          canCustomBrand={canCustomBrand}
          onChange={(domain, status) =>
            setProfileDraft({
              ...currentDraft,
              customDomain: domain,
              customDomainStatus: status,
            })
          }
        />
      </Suspense>

      <button
        type="submit"
        className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-sm font-semibold cursor-pointer"
      >
        ذخیره ظاهر و اطلاعات کسب‌وکار
      </button>
    </form>
  );
});
