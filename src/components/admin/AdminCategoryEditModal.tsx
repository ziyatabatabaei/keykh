import { memo, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import {
  CATEGORY_THEME_OPTIONS,
  resolveCategoryShortName,
  STREET_IMAGES,
  VISUAL_MEDIA_LIBRARY,
} from '@/src/data/defaults';
import {
  generateArchitecturalStorefrontWebP,
  processCategoryUploadFile,
  resolveCategoryStreetImage,
} from '@/src/lib/categoryImage';
import { validateStrictSlug, validateStrictUrl } from '@/src/lib/formValidation';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';

const VISUAL_LIBRARY_OPTIONS = VISUAL_MEDIA_LIBRARY.map((asset) => ({
  value: asset.value,
  label: `${asset.group}: ${asset.label.replace(/^[^:]+:\s*/, '')}`,
}));

const BOOKING_NOUN_PRESETS = ['نوبت', 'رزرو', 'پذیرش'] as const;

type ModalSubTab = 'basic' | 'terms' | 'media';

interface AdminCategoryEditModalProps {
  category: BusinessCategory | null;
  onClose: () => void;
  onSave: (
    catId: string,
    patch: Partial<Omit<BusinessCategory, 'id'>>,
  ) => { error?: string } | void;
}

export const AdminCategoryEditModal = memo(function AdminCategoryEditModal({
  category,
  onClose,
  onSave,
}: AdminCategoryEditModalProps) {
  const [subTab, setSubTab] = useState<ModalSubTab>('basic');
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [themePreset, setThemePreset] = useState<ThemePresetId>('neutral');
  const [serviceLabel, setServiceLabel] = useState('خدمت');
  const [bookingNoun, setBookingNoun] = useState('نوبت');
  const [bookingVerb, setBookingVerb] = useState('رزرو نوبت');
  const [coverImage, setCoverImage] = useState('');
  const [streetImage, setStreetImage] = useState<string | undefined>(undefined);
  const [isActive, setIsActive] = useState(true);
  const [variantSeed, setVariantSeed] = useState(0);
  const [uploadBusy, setUploadBusy] = useState<'street' | 'cover' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const streetUploadRef = useRef<HTMLInputElement>(null);
  const coverUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!category) return;
    setSubTab('basic');
    setName(category.name);
    setShortName(category.shortName ?? '');
    setSlug(category.slug);
    setDescription(category.description ?? '');
    setThemePreset(category.themePreset);
    setServiceLabel(category.serviceLabel || 'خدمت');
    setBookingNoun(category.bookingNoun || 'نوبت');
    setBookingVerb(category.bookingVerb || 'رزرو نوبت');
    setCoverImage(category.coverImage ?? '');
    setStreetImage(category.streetImage);
    setIsActive(category.isActive);
    setVariantSeed(0);
    setUploadBusy(null);
    setFormError(null);
  }, [category]);

  const effectiveStreetPreview = category
    ? resolveCategoryStreetImage(
        {
          slug: slug.trim() || category.slug,
          coverImage,
          streetImage,
        },
        STREET_IMAGES,
      )
    : '';

  const effectiveShortPreview = resolveCategoryShortName({
    id: category?.id,
    slug: slug.trim() || category?.slug,
    name: name.trim() || category?.name || 'صنف',
    shortName: shortName.trim() || undefined,
  });

  const hasBuiltInStreetFallback = Boolean(
    category && STREET_IMAGES[(slug.trim() || category.slug) as keyof typeof STREET_IMAGES],
  );

  const handleUploadImage = async (
    target: 'street' | 'cover',
    file: File | undefined,
  ) => {
    if (!file) return;
    setFormError(null);
    setUploadBusy(target);
    try {
      const dataUrl = await processCategoryUploadFile(file);
      if (target === 'street') {
        setStreetImage(dataUrl);
        if (!coverImage.trim()) setCoverImage(dataUrl);
      } else {
        setCoverImage(dataUrl);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.');
    } finally {
      setUploadBusy(null);
    }
  };

  const handleGenerateStreet = () => {
    if (!category) return;
    setFormError(null);
    const nextVariant = variantSeed + 1;
    setVariantSeed(nextVariant);
    const generated = generateArchitecturalStorefrontWebP({
      name: name.trim() || category.name,
      slug: slug.trim() || category.slug,
      themePreset,
      variantIndex: nextVariant,
    });
    if (generated) {
      setStreetImage(generated);
      if (!coverImage.trim()) setCoverImage(generated);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) return;
    setFormError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setSubTab('basic');
      setFormError('نام دسته‌بندی باید حداقل ۲ کاراکتر باشد.');
      return;
    }

    const slugValidation = validateStrictSlug(slug, { required: true, minLength: 2 });
    if (!slugValidation.valid) {
      setSubTab('basic');
      setFormError(slugValidation.error || 'اسلاگ انگلیسی معتبر نیست.');
      return;
    }

    if (!serviceLabel.trim()) {
      setSubTab('terms');
      setFormError('عنوان خدمت نمی‌تواند خالی باشد.');
      return;
    }

    if (!bookingVerb.trim()) {
      setSubTab('terms');
      setFormError('متن دکمه رزرو نمی‌تواند خالی باشد.');
      return;
    }

    if (coverImage.trim() && !coverImage.trim().startsWith('data:image/')) {
      const urlCheck = validateStrictUrl(coverImage, { required: false, allowRelative: true });
      if (!urlCheck.valid) {
        setSubTab('media');
        setFormError(urlCheck.error || 'نشانی تصویر کاور معتبر نیست.');
        return;
      }
    }

    const res = onSave(category.id, {
      name: trimmedName,
      shortName: shortName.trim() || undefined,
      slug: slugValidation.normalized,
      description: description.trim(),
      themePreset,
      serviceLabel: serviceLabel.trim(),
      bookingNoun: bookingNoun.trim() || 'نوبت',
      bookingVerb: bookingVerb.trim(),
      coverImage: coverImage.trim() || effectiveStreetPreview || category.coverImage,
      streetImage: streetImage?.trim() || undefined,
      isActive,
    });

    if (res && typeof res === 'object' && res.error) {
      setFormError(res.error);
      return;
    }

    onClose();
  };

  return (
    <MotionPortalModal
      isOpen={Boolean(category)}
      onClose={onClose}
      ariaLabel={category ? `ویرایش کامل دسته‌بندی ${category.name}` : 'ویرایش دسته‌بندی'}
      panelClassName="relative w-full max-w-2xl rounded-3xl"
    >
      {category && (
        <form
          onSubmit={handleSubmit}
          data-swipe-ignore="true"
          className="kk-surface rounded-3xl overflow-hidden max-h-[90dvh] flex flex-col"
        >
          <input
            ref={streetUploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              void handleUploadImage('street', file);
            }}
          />
          <input
            ref={coverUploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              void handleUploadImage('cover', file);
            }}
          />

          {/* Header */}
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                <SafeImage
                  src={effectiveStreetPreview || coverImage}
                  alt={name || category.name}
                  className="w-full h-full object-cover object-bottom"
                  fallbackLabel={name || category.name}
                />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 break-words">
                    ویرایش «{name.trim() || category.name}»
                  </h2>
                  <span
                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    {isActive ? 'فعال' : 'مخفی'}
                  </span>
                </div>
                <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 break-all" dir="ltr">
                  /{slug || category.slug}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره ویرایش دسته‌بندی"
              className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Segmented Sub-Tab Strip */}
          <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
            <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="بخش‌های ویرایش دسته‌بندی">
              {[
                { id: 'basic' as const, label: 'اطلاعات پایه', icon: Tag },
                { id: 'terms' as const, label: 'واژگان و تم', icon: SlidersHorizontal },
                { id: 'media' as const, label: 'تصاویر ویترین', icon: ImageIcon },
              ].map((item) => {
                const Icon = item.icon;
                const active = subTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSubTab(item.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold cursor-pointer transition-colors min-h-[38px] ${
                      active
                        ? 'bg-teal-700 text-white dark:bg-blue-600 shadow-xs'
                        : 'bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="break-words">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="overflow-y-auto flex-1 px-4 sm:px-6 py-4 sm:py-5 space-y-4">
            {subTab === 'basic' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="edit-cat-name"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      نام کامل دسته‌بندی
                    </label>
                    <input
                      id="edit-cat-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="edit-cat-short-name"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        نام کوتاه زیر آیکون (موبایل)
                      </label>
                      <FieldInfoPopover
                        title="نام کوتاه آیکون"
                        description="در گرید موبایل صفحه اصلی برای تک‌خطی ماندن کارت، این نام کوتاه نمایش داده می‌شود. اگر خالی بماند، به‌صورت خودکار کوتاه‌ترین واژه صنف انتخاب می‌شود."
                      />
                    </div>
                    <input
                      id="edit-cat-short-name"
                      type="text"
                      value={shortName}
                      onChange={(e) => setShortName(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                      نمایش فعلی زیر آیکون:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {effectiveShortPreview}
                      </strong>
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <ValidatedInput
                      id="edit-cat-slug"
                      kind="slug"
                      required
                      label={
                        <span className="inline-flex items-center gap-1.5">
                          <span>شناسه انگلیسی (Slug)</span>
                          <FieldInfoPopover
                            title="شناسه انگلیسی URL"
                            description="فقط حروف کوچک انگلیسی، عدد و خط تیره مجاز است و در فیلتر جستجو، آدرس‌های صفحه و پیوند خیابان استفاده می‌شود."
                          />
                        </span>
                      }
                      value={slug}
                      onChange={setSlug}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-cat-description"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    توضیحات دسته‌بندی (نمایش در سئو و معرفی صنف)
                  </label>
                  <textarea
                    id="edit-cat-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm leading-6 text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      وضعیت انتشار در پلتفرم
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                      در حالت مخفی، این صنف در صفحه اصلی و فیلتر جستجوی عمومی نمایش داده نمی‌شود.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsActive((prev) => !prev)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer min-h-[38px] shrink-0 ${
                      isActive
                        ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                        : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{isActive ? 'فعال در پلتفرم' : 'مخفی از عموم'}</span>
                  </button>
                </div>
              </div>
            )}

            {subTab === 'terms' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      تم بصری و آیکون اختصاصی صنف
                    </label>
                  </div>
                  <SmartSelect
                    searchable
                    value={themePreset}
                    title="انتخاب تم بصری دسته‌بندی"
                    onChange={(val) => setThemePreset(val as ThemePresetId)}
                    options={CATEGORY_THEME_OPTIONS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="edit-cat-service-label"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      عنوان خدمت در این صنف
                    </label>
                    <input
                      id="edit-cat-service-label"
                      type="text"
                      required
                      value={serviceLabel}
                      onChange={(e) => setServiceLabel(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="edit-cat-booking-verb"
                      className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      متن دکمه رزرو
                    </label>
                    <input
                      id="edit-cat-booking-verb"
                      type="text"
                      required
                      value={bookingVerb}
                      onChange={(e) => setBookingVerb(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor="edit-cat-booking-noun"
                      className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                      واژه پایه در جمله‌بندی پروفایل و پنل
                    </label>
                    <FieldInfoPopover
                      title="واژه پایه صنف"
                      description="در عبارت‌هایی مانند «ثبت نوبت»، «تقویم رزرو» یا «پذیرش خودرو» جایگزین می‌شود. می‌توانید از گزینه‌های آماده یا واژه دلخواه استفاده کنید."
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {BOOKING_NOUN_PRESETS.map((preset) => {
                      const active = bookingNoun.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBookingNoun(preset)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer min-h-[36px] ${
                            active
                              ? 'border-teal-600 bg-teal-50 text-teal-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-200'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                    <input
                      id="edit-cat-booking-noun"
                      type="text"
                      value={bookingNoun}
                      onChange={(e) => setBookingNoun(e.target.value)}
                      className="flex-1 min-w-[130px] min-h-[36px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {subTab === 'media' && (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 space-y-5">
                {/* 1) Square 1:1 Street Storefront */}
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0 mx-auto sm:mx-0">
                    {effectiveStreetPreview ? (
                      <>
                        <SafeImage
                          src={effectiveStreetPreview}
                          alt={name || category.name}
                          className="w-full h-full object-cover object-bottom"
                          fallbackLabel={name || category.name}
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-2.5 pt-5 pb-1.5">
                          <div className="text-[11px] font-bold text-white break-words">
                            {name.trim() || category.name}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full min-w-0 space-y-2.5">
                    <div className="space-y-0.5">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        تصویر ویترین خیابان (مربعی ۱:۱)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                        در نمای خیابان و صفحه اصلی نمایش داده می‌شود.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleGenerateStreet}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 px-3 py-2 text-xs font-bold cursor-pointer min-h-[36px]"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>طراحی نمای جدید</span>
                      </button>

                      <button
                        type="button"
                        disabled={uploadBusy === 'street'}
                        onClick={() => streetUploadRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold cursor-pointer min-h-[36px] disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadBusy === 'street' ? 'در حال آپلود...' : 'آپلود عکس'}</span>
                      </button>

                      {streetImage && hasBuiltInStreetFallback && (
                        <button
                          type="button"
                          onClick={() => setStreetImage(undefined)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer min-h-[36px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>پیش‌فرض خیابان</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        یا انتخاب از آرشیو آماده پلتفرم
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={
                          VISUAL_LIBRARY_OPTIONS.some((o) => o.value === streetImage)
                            ? (streetImage ?? '')
                            : ''
                        }
                        title="انتخاب تصویر ویترین از آرشیو"
                        onChange={(val) => {
                          if (val) setStreetImage(val);
                        }}
                        options={VISUAL_LIBRARY_OPTIONS}
                      />
                    </div>
                  </div>
                </div>

                {/* 2) Directory / Card Cover Image */}
                <div className="pt-5 flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-32 h-24 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0 mx-auto sm:mx-0">
                    {coverImage ? (
                      <SafeImage
                        src={coverImage}
                        alt={`کاور ${name || category.name}`}
                        className="w-full h-full object-cover"
                        fallbackLabel={name || category.name}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full min-w-0 space-y-2.5">
                    <div className="space-y-0.5">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        تصویر کاور دایرکتوری و کارت‌ها
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                        برای بنر صفحه صنف و کاور پیش‌فرض کسب‌وکارهای این دسته استفاده می‌شود.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadBusy === 'cover'}
                        onClick={() => coverUploadRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold cursor-pointer min-h-[36px] disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadBusy === 'cover' ? 'در حال آپلود...' : 'آپلود کاور'}</span>
                      </button>

                      {effectiveStreetPreview && (
                        <button
                          type="button"
                          onClick={() => setCoverImage(effectiveStreetPreview)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-xs font-bold cursor-pointer min-h-[36px]"
                        >
                          <span>هم‌سان با تصویر ویترین</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        انتخاب کاور از آرشیو آماده
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={
                          VISUAL_LIBRARY_OPTIONS.some((o) => o.value === coverImage)
                            ? coverImage
                            : ''
                        }
                        title="انتخاب تصویر کاور از آرشیو"
                        onChange={(val) => {
                          if (val) setCoverImage(val);
                        }}
                        options={VISUAL_LIBRARY_OPTIONS}
                      />
                    </div>

                    {!coverImage.startsWith('data:image/') && (
                      <ValidatedInput
                        id="edit-cat-cover-url"
                        kind="url"
                        label="یا آدرس مستقیم تصویر کاور"
                        value={coverImage}
                        onChange={setCoverImage}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Error & Footer Actions */}
          <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2.5 shrink-0">
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-800 dark:text-rose-200 break-words"
              >
                {formError}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer min-h-[42px]"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-5 py-2.5 text-xs font-extrabold cursor-pointer min-h-[42px]"
              >
                <Check className="w-4 h-4" />
                <span>ذخیره همه تغییرات</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </MotionPortalModal>
  );
});
