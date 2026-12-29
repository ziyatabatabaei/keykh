import { Suspense, lazy, memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronUp,
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Upload,
  Wand2,
} from 'lucide-react';
import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import {
  CATEGORY_THEME_OPTIONS,
  resolveCategoryShortName,
  STREET_IMAGES,
} from '@/src/data/defaults';
import {
  generateArchitecturalStorefrontWebP,
  processCategoryUploadFile,
  resolveCategoryStreetImage,
} from '@/src/lib/categoryImage';
import { toPersianDigits } from '@/src/lib/booking';
import { validateStrictSlug } from '@/src/lib/formValidation';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';

const AdminCategoryEditModal = lazy(() =>
  import('@/src/components/admin/AdminCategoryEditModal').then((m) => ({
    default: m.AdminCategoryEditModal,
  })),
);

interface AdminCategoriesTabProps {
  categories: BusinessCategory[];
  onAddCategory: (cat: Omit<BusinessCategory, 'id'>) => void;
  onUpdateCategory?: (
    catId: string,
    patch: Partial<Omit<BusinessCategory, 'id'>>,
  ) => { error?: string } | void;
  onToggleCategoryActive: (catId: string) => void;
  onUpdateCategoryImage?: (catId: string, streetImage: string | undefined) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
  onEditModalOpenChange?: (isOpen: boolean) => void;
}

export const AdminCategoriesTab = memo(function AdminCategoriesTab({
  categories,
  onAddCategory,
  onUpdateCategory,
  onToggleCategoryActive,
  onUpdateCategoryImage,
  setConfirmDialog,
  onEditModalOpenChange,
}: AdminCategoriesTabProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catShortName, setCatShortName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catServiceLabel, setCatServiceLabel] = useState('خدمت');
  const [catBookingNoun, setCatBookingNoun] = useState('نوبت');
  const [catBookingVerb, setCatBookingVerb] = useState('رزرو نوبت');
  const [catTheme, setCatTheme] = useState<ThemePresetId>('neutral');
  const [catImageDraft, setCatImageDraft] = useState<string>('');
  const [catVariantSeed, setCatVariantSeed] = useState(0);
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [catUploadBusy, setCatUploadBusy] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  const draftUploadInputRef = useRef<HTMLInputElement>(null);

  const editingCategory = useMemo(
    () =>
      editingCategoryId
        ? (categories.find((c) => c.id === editingCategoryId) ?? null)
        : null,
    [categories, editingCategoryId],
  );

  useEffect(() => {
    onEditModalOpenChange?.(Boolean(editingCategory));
  }, [editingCategory, onEditModalOpenChange]);

  useEffect(() => {
    return () => {
      onEditModalOpenChange?.(false);
    };
  }, [onEditModalOpenChange]);

  const activeCount = useMemo(
    () => categories.filter((c) => c.isActive).length,
    [categories],
  );

  const handleGenerateDraftImage = () => {
    setCatFormError(null);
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
    setCatFormError(null);
    setCatUploadBusy(true);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      setCatImageDraft(dataUrl);
    } catch (err) {
      setCatFormError(
        err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
      );
    } finally {
      setCatUploadBusy(false);
    }
  };

  const handleAddCatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError(null);

    const trimmedName = catName.trim();
    if (trimmedName.length < 2) {
      setCatFormError('نام دسته‌بندی باید حداقل ۲ کاراکتر باشد.');
      return;
    }

    const slugValidation = validateStrictSlug(catSlug, { required: true, minLength: 2 });
    if (!slugValidation.valid) {
      setCatFormError(slugValidation.error || 'اسلاگ انگلیسی معتبر نیست.');
      return;
    }

    if (categories.some((c) => c.slug === slugValidation.normalized)) {
      setCatFormError('این اسلاگ دسته‌بندی قبلاً ثبت شده است.');
      return;
    }

    const finalStreetImage =
      catImageDraft ||
      generateArchitecturalStorefrontWebP({
        name: trimmedName,
        slug: slugValidation.normalized,
        themePreset: catTheme,
        variantIndex: catVariantSeed,
      });

    onAddCategory({
      name: trimmedName,
      shortName: catShortName.trim() || undefined,
      slug: slugValidation.normalized,
      description: catDescription.trim() || `خدمات تخصصی ${trimmedName}`,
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
    setCatDescription('');
    setCatServiceLabel('خدمت');
    setCatBookingNoun('نوبت');
    setCatBookingVerb('رزرو نوبت');
    setCatTheme('neutral');
    setCatImageDraft('');
    setCatVariantSeed(0);
    setCatFormError(null);
    setIsAddOpen(false);
  };

  return (
    <div key="admin-categories" className="space-y-5 kk-tab-panel-enter">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 break-words">
              مدیریت دسته‌بندی‌های شغلی و تصاویر خیابان
            </h1>
            <FieldInfoPopover
              title="مدیریت کامل اصناف"
              description="برای ویرایش تمام مشخصات هر صنف (نام، نام کوتاه زیر آیکون موبایل، اسلاگ، توضیحات سئو، تم بصری، واژگان، تصویر ویترین خیابان و کاور کارت‌ها) روی دکمه «ویرایش کامل» کلیک کنید."
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {toPersianDigits(categories.length)} صنف ثبت‌شده · {toPersianDigits(activeCount)} صنف فعال در سایت
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCatFormError(null);
            setIsAddOpen((prev) => !prev);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold cursor-pointer min-h-[40px] shrink-0 transition-colors ${
            isAddOpen
              ? 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              : 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
          }`}
        >
          {isAddOpen ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{isAddOpen ? 'بستن فرم افزودن' : 'افزودن صنف جدید'}</span>
        </button>
      </div>

      <input
        ref={draftUploadInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleDraftUploadChange}
      />

      {/* Collapsible Add New Category Card */}
      {isAddOpen && (
        <form
          onSubmit={handleAddCatSubmit}
          className="kk-surface rounded-2xl p-4 sm:p-6 flex flex-col lg:flex-row gap-6 items-start"
        >
          <div className="flex-1 w-full space-y-4">
            {catFormError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-bold text-rose-800 dark:text-rose-200 break-words"
              >
                {catFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="add-cat-name"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  نام صنف
                </label>
                <input
                  id="add-cat-name"
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="add-cat-short-name"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  نام کوتاه نمایشی (زیر آیکون موبایل)
                </label>
                <input
                  id="add-cat-short-name"
                  type="text"
                  value={catShortName}
                  onChange={(e) => setCatShortName(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>

              <ValidatedInput
                id="add-cat-slug"
                kind="slug"
                required
                label="اسلاگ انگلیسی"
                value={catSlug}
                onChange={setCatSlug}
              />

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تم بصری
                </label>
                <SmartSelect
                  searchable
                  value={catTheme}
                  title="انتخاب تم بصری دسته‌بندی"
                  onChange={(val) => setCatTheme(val as ThemePresetId)}
                  options={CATEGORY_THEME_OPTIONS}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="add-cat-service-label"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  عنوان خدمت
                </label>
                <input
                  id="add-cat-service-label"
                  type="text"
                  value={catServiceLabel}
                  onChange={(e) => setCatServiceLabel(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="add-cat-booking-noun"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  واژه اصلی (نوبت / رزرو / پذیرش)
                </label>
                <input
                  id="add-cat-booking-noun"
                  type="text"
                  value={catBookingNoun}
                  onChange={(e) => setCatBookingNoun(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="add-cat-booking-verb"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  فعل دکمه رزرو
                </label>
                <input
                  id="add-cat-booking-verb"
                  type="text"
                  value={catBookingVerb}
                  onChange={(e) => setCatBookingVerb(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="add-cat-description"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  توضیحات معرفی صنف
                </label>
                <textarea
                  id="add-cat-description"
                  rows={2}
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white py-2.5 px-5 text-xs font-extrabold cursor-pointer min-h-[40px]"
              >
                افزودن دسته‌بندی به خیابان و سایت
              </button>
            </div>
          </div>

          {/* Live square 1:1 storefront builder & uploader */}
          <div className="w-full lg:w-64 shrink-0 flex flex-row lg:flex-col items-center gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-r border-slate-200/80 dark:border-slate-800 lg:pr-6">
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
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
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-3 py-2 text-xs font-bold cursor-pointer min-h-[38px]"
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
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold cursor-pointer min-h-[38px] disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{catUploadBusy ? 'در حال پردازش...' : 'آپلود تصویر دلخواه'}</span>
              </button>

              {catImageDraft && (
                <button
                  type="button"
                  onClick={() => setCatImageDraft('')}
                  className="w-full text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer py-0.5"
                >
                  حذف پیش‌نمایش
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Clean, Responsive Category Rows */}
      <div className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800">
        {categories.map((cat) => {
          const thumbSrc = resolveCategoryStreetImage(cat, STREET_IMAGES);
          const shortDisplay = resolveCategoryShortName(cat);
          return (
            <div
              key={cat.id}
              className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0">
                  <SafeImage
                    src={thumbSrc}
                    alt={cat.name}
                    className="w-full h-full object-cover object-bottom"
                    fallbackLabel={cat.name}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50 break-words">
                      {cat.name}
                    </span>
                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {cat.isActive ? 'فعال' : 'مخفی'}
                    </span>
                  </div>

                  <div className="text-xs leading-5 text-slate-600 dark:text-slate-300 break-words">
                    اسلاگ:{' '}
                    <span className="font-mono-num font-bold text-slate-800 dark:text-slate-100" dir="ltr">
                      {cat.slug}
                    </span>{' '}
                    · زیرآیکون:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {shortDisplay}
                    </span>{' '}
                    · خدمت: {cat.serviceLabel} · واژه: {cat.bookingNoun ?? 'نوبت'} · دکمه:{' '}
                    {cat.bookingVerb}
                  </div>

                  {cat.description && (
                    <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                      {cat.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                <button
                  type="button"
                  onClick={() => setEditingCategoryId(cat.id)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-3.5 py-2 text-xs font-bold cursor-pointer min-h-[38px]"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>ویرایش کامل</span>
                </button>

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
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer min-h-[38px] ${
                    cat.isActive
                      ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-rose-300 hover:text-rose-700 dark:hover:text-rose-300'
                      : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {cat.isActive ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 shrink-0" />
                      <span>مخفی کردن</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>فعال‌سازی</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lazy Full-Edit Portal Modal */}
      <Suspense fallback={null}>
        <AdminCategoryEditModal
          category={editingCategory}
          onClose={() => setEditingCategoryId(null)}
          onSave={(catId, patch) => {
            if (onUpdateCategory) {
              return onUpdateCategory(catId, patch);
            }
            if (onUpdateCategoryImage && 'streetImage' in patch) {
              onUpdateCategoryImage(catId, patch.streetImage);
            }
            return {};
          }}
        />
      </Suspense>
    </div>
  );
});
