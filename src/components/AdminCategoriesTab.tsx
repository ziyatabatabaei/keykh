import { memo, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Upload, Wand2 } from 'lucide-react';
import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { STREET_IMAGES } from '@/src/data/defaults';
import {
  generateArchitecturalStorefrontWebP,
  processCategoryUploadFile,
  resolveCategoryStreetImage,
} from '@/src/lib/categoryImage';
import { SafeImage } from '@/src/components/SafeImage';
import { ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import { SmartSelect } from '@/src/components/SmartSelectField';

interface AdminCategoriesTabProps {
  categories: BusinessCategory[];
  onAddCategory: (cat: Omit<BusinessCategory, 'id'>) => void;
  onUpdateCategory?: (
    catId: string,
    patch: Partial<Pick<BusinessCategory, 'bookingNoun' | 'bookingVerb' | 'serviceLabel' | 'name' | 'shortName'>>,
  ) => void;
  onToggleCategoryActive: (catId: string) => void;
  onUpdateCategoryImage: (catId: string, streetImage: string | undefined) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const AdminCategoriesTab = memo(function AdminCategoriesTab({
  categories,
  onAddCategory,
  onUpdateCategory,
  onToggleCategoryActive,
  onUpdateCategoryImage,
  setConfirmDialog,
}: AdminCategoriesTabProps) {
  const [catName, setCatName] = useState('');
  const [catShortName, setCatShortName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catServiceLabel, setCatServiceLabel] = useState('خدمت');
  const [catBookingNoun, setCatBookingNoun] = useState('نوبت');
  const [catBookingVerb, setCatBookingVerb] = useState('رزرو نوبت');
  const [catTheme, setCatTheme] = useState<ThemePresetId>('neutral');
  const [shortNameDrafts, setShortNameDrafts] = useState<Record<string, string>>({});
  const [catImageDraft, setCatImageDraft] = useState<string>('');
  const [catVariantSeed, setCatVariantSeed] = useState(0);
  const [catImageError, setCatImageError] = useState<string | null>(null);
  const [catUploadBusy, setCatUploadBusy] = useState(false);
  const draftUploadInputRef = useRef<HTMLInputElement>(null);
  const [rowImageTargetId, setRowImageTargetId] = useState<string | null>(null);
  const [rowVariantByCat, setRowVariantByCat] = useState<Record<string, number>>({});
  const rowUploadInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateDraftImage = () => {
    setCatImageError(null);
    const nextVariant = catVariantSeed + 1;
    setCatVariantSeed(nextVariant);
    const generated = generateArchitecturalStorefrontWebP({
      name: catName.trim() || 'کسب‌وکار جدید',
      slug: catSlug.trim() || 'custom-category',
      themePreset: catTheme,
      variantIndex: nextVariant,
    });
    if (generated) {
      setCatImageDraft(generated);
    }
  };

  const handleDraftUploadChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatImageError(null);
    setCatUploadBusy(true);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      setCatImageDraft(dataUrl);
    } catch (err) {
      setCatImageError(
        err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
      );
    } finally {
      setCatUploadBusy(false);
    }
  };

  const handleRowUploadChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const targetId = rowImageTargetId;
    setRowImageTargetId(null);
    if (!file || !targetId) return;
    setCatImageError(null);
    setCatUploadBusy(true);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      onUpdateCategoryImage(targetId, dataUrl);
    } catch (err) {
      setCatImageError(
        err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
      );
    } finally {
      setCatUploadBusy(false);
    }
  };

  const handleAddCatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !catSlug.trim()) return;
    const cleanedSlug = catSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');
    if (!cleanedSlug) return;

    const finalStreetImage =
      catImageDraft ||
      generateArchitecturalStorefrontWebP({
        name: catName.trim(),
        slug: cleanedSlug,
        themePreset: catTheme,
        variantIndex: catVariantSeed,
      });

    onAddCategory({
      name: catName.trim(),
      shortName: catShortName.trim() || undefined,
      slug: cleanedSlug,
      description: `خدمات تخصصی ${catName.trim()}`,
      themePreset: catTheme,
      serviceLabel: catServiceLabel.trim() || 'خدمت',
      bookingNoun: catBookingNoun.trim() || 'نوبت',
      bookingVerb: catBookingVerb.trim() || 'رزرو نوبت',
      coverImage: finalStreetImage || categories[0]?.coverImage || '',
      streetImage: finalStreetImage || undefined,
      isActive: true,
    });
    setCatName('');
    setCatShortName('');
    setCatSlug('');
    setCatBookingNoun('نوبت');
    setCatImageDraft('');
    setCatVariantSeed(0);
    setCatImageError(null);
  };

  return (
    <div key="admin-categories" className="space-y-6 kk-tab-panel-enter">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          مدیریت دسته‌بندی‌های شغلی و تصاویر خیابان
        </h1>
        <FieldInfoPopover
          title="دسته‌بندی‌های شغلی"
          description="صنف جدید اضافه کنید؛ با کلیک یک دکمه تصویر ویترین مربعی بسازید یا تصویر دلخواهتان را قرار دهید تا مستقیم در بخش خیابان صفحه اصلی نمایش داده شود."
        />
      </div>

      {catImageError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
        >
          {catImageError}
        </div>
      )}

      <input
        ref={draftUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleDraftUploadChange}
      />
      <input
        ref={rowUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleRowUploadChange}
      />

      <form
        onSubmit={handleAddCatSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row gap-6 items-start"
      >
        <div className="flex-1 w-full grid grid-cols-2 gap-3 sm:gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              نام صنف
            </label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              نام کوتاه نمایشی (زیر آیکون موبایل)
            </label>
            <input
              type="text"
              value={catShortName}
              onChange={(e) => setCatShortName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              اسلاگ انگلیسی
            </label>
            <input
              type="text"
              dir="ltr"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              عنوان خدمت
            </label>
            <input
              type="text"
              value={catServiceLabel}
              onChange={(e) => setCatServiceLabel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              واژه اصلی (نوبت / رزرو / پذیرش)
            </label>
            <input
              type="text"
              value={catBookingNoun}
              onChange={(e) => setCatBookingNoun(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              فعل دکمه رزرو
            </label>
            <input
              type="text"
              value={catBookingVerb}
              onChange={(e) => setCatBookingVerb(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              تم بصری
            </label>
            <SmartSelect
              searchable
              value={catTheme}
              title="انتخاب تم بصری دسته‌بندی"
              onChange={(val) => setCatTheme(val as ThemePresetId)}
              options={[
                { value: 'neutral', label: 'عمومی مینیمال' },
                { value: 'barber', label: 'آرایشگاه مردانه' },
                { value: 'beauty', label: 'سالن زیبایی' },
                { value: 'gamenet', label: 'گیم‌نت' },
                { value: 'mechanic', label: 'تعمیرگاه' },
                { value: 'cafe', label: 'کافه' },
              ]}
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-4 text-xs font-bold cursor-pointer min-h-[40px]"
            >
              افزودن دسته‌بندی به خیابان و سایت
            </button>
          </div>
        </div>

        {/* Live square 1:1 storefront builder & uploader */}
        <div className="w-full lg:w-64 shrink-0 flex flex-row lg:flex-col items-center gap-4 pt-1 lg:pt-0 lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-6">
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
            {catImageDraft ? (
              <>
                <SafeImage
                  src={catImageDraft}
                  alt={catName || 'پیش‌نمایش ویترین'}
                  className="w-full h-full object-cover object-bottom"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-2.5 pt-6 pb-2">
                  <div className="text-[11px] font-bold leading-snug text-white break-words">
                    {catName.trim() || 'نام دسته‌بندی'}
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-3 text-center text-slate-500 dark:text-slate-400">
                <ImagePlus className="w-6 h-6 opacity-70" />
                <span className="text-[11px] leading-4">
                  پیش‌نمایش مربعی ویترین
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 w-full space-y-2">
            <button
              type="button"
              onClick={handleGenerateDraftImage}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-3 py-2 text-xs font-semibold cursor-pointer min-h-[36px]"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>
                {catImageDraft ? 'طراحی مجدد تصویر ویترین' : 'ساخت تصویر ویترین'}
              </span>
            </button>

            <button
              type="button"
              disabled={catUploadBusy}
              onClick={() => draftUploadInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-semibold cursor-pointer min-h-[36px] disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{catUploadBusy ? 'در حال پردازش...' : 'آپلود تصویر دلخواه'}</span>
            </button>

            {catImageDraft && (
              <button
                type="button"
                onClick={() => setCatImageDraft('')}
                className="w-full text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer py-0.5"
              >
                حذف پیش‌نمایش
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {categories.map((cat) => {
          const thumbSrc = resolveCategoryStreetImage(cat, STREET_IMAGES);
          return (
            <div
              key={cat.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
                  <SafeImage
                    src={thumbSrc}
                    alt={cat.name}
                    className="w-full h-full object-cover object-bottom"
                    fallbackLabel={cat.name}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {cat.name}
                  </div>
                  <div className="text-xs leading-5 text-slate-500 dark:text-slate-400 break-words">
                    اسلاگ: {cat.slug} · نام کوتاه: {cat.shortName || 'خودکار'} · خدمت: {cat.serviceLabel} · واژه: {cat.bookingNoun ?? 'نوبت'} · دکمه: {cat.bookingVerb}
                  </div>
                  {onUpdateCategory && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">نام کوتاه آیکون:</span>
                        <input
                          type="text"
                          aria-label={`نام کوتاه صنف ${cat.name}`}
                          value={shortNameDrafts[cat.id] ?? cat.shortName ?? ''}
                          onChange={(e) =>
                            setShortNameDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))
                          }
                          className="w-28 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 text-[11px] font-semibold text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const draft = (shortNameDrafts[cat.id] ?? cat.shortName ?? '').trim();
                            onUpdateCategory(cat.id, { shortName: draft || undefined });
                          }}
                          className="rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                        >
                          ذخیره
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">واژه نمایشی:</span>
                        {(['نوبت', 'رزرو', 'پذیرش'] as const).map((nounOption) => (
                          <button
                            key={nounOption}
                            type="button"
                            onClick={() => onUpdateCategory(cat.id, { bookingNoun: nounOption })}
                            className={`rounded-md border px-2 py-0.5 font-semibold cursor-pointer ${
                              (cat.bookingNoun ?? 'نوبت') === nounOption
                                ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {nounOption}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextVar = (rowVariantByCat[cat.id] ?? 0) + 1;
                    setRowVariantByCat((prev) => ({ ...prev, [cat.id]: nextVar }));
                    const img = generateArchitecturalStorefrontWebP({
                      name: cat.name,
                      slug: cat.slug,
                      themePreset: cat.themePreset,
                      variantIndex: nextVar,
                    });
                    if (img) onUpdateCategoryImage(cat.id, img);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Wand2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                  <span>ساخت تصویر جدید</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRowImageTargetId(cat.id);
                    rowUploadInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>آپلود عکس</span>
                </button>

                {cat.streetImage && STREET_IMAGES[cat.slug as keyof typeof STREET_IMAGES] && (
                  <button
                    type="button"
                    onClick={() => onUpdateCategoryImage(cat.id, undefined)}
                    title="بازگردانی تصویر پیش‌فرض خیابان"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>پیش‌فرض</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: cat.isActive ? 'مخفی کردن صنف' : 'فعال‌سازی صنف',
                      message: cat.isActive
                        ? `صنف «${cat.name}» در فهرست عمومی مخفی می‌شود. ادامه می‌دهید؟`
                        : `صنف «${cat.name}» دوباره نمایش داده می‌شود. ادامه می‌دهید؟`,
                      confirmLabel: cat.isActive ? 'مخفی کردن' : 'فعال‌سازی',
                      tone: cat.isActive ? 'danger' : 'default',
                      onConfirm: () => onToggleCategoryActive(cat.id),
                    })
                  }
                  className={`text-xs font-semibold cursor-pointer px-2 py-1 ${
                    cat.isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {cat.isActive ? 'فعال (مخفی کردن)' : 'غیرفعال (فعال‌سازی)'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
