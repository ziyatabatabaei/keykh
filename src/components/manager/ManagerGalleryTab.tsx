import { useRef, useState } from 'react';
import { Briefcase, Camera, Layers, Lock, Plus, Upload } from 'lucide-react';
import {
  GalleryItem,
  KeyKhalieDatabase,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';
import { formatLimitValue, hasFeature, type PlanUsageSummary } from '@/src/lib/access';
import { toPersianDigits } from '@/src/lib/booking';
import { uploadMediaFile } from '@/src/lib/mediaStorage';
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';
import { GENERATED_IMAGES } from '@/src/data/defaults';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { SafeImage } from '@/src/components/ui/SafeImage';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

interface PresetGalleryChoice {
  label: string;
  url: string;
}

interface ManagerGalleryTabProps {
  db: KeyKhalieDatabase;
  activeTenant: Tenant;
  usage: PlanUsageSummary;
  tenantGallery: GalleryItem[];
  tenantServices: ServiceItem[];
  canUseGallery: boolean;
  galleryReason: string | null;
  presetGalleryChoices: PresetGalleryChoice[];
  onGoToPlans: () => void;
  onAddGalleryItem: (
    tenantId: string,
    payload: {
      title: string;
      caption: string;
      imageUrl: string;
      images?: string[];
      galleryType?: 'gallery' | 'portfolio';
      serviceName?: string;
      albumId?: string;
    },
  ) => void;
  onSaveGalleryAlbum?: (
    tenantId: string,
    payload: {
      id?: string;
      title: string;
      description?: string;
      coverImage?: string;
      isVisible?: boolean;
    },
  ) => void;
  onDeleteGalleryAlbum?: (tenantId: string, albumId: string) => void;
  onUpdateGalleryItemAlbum?: (itemId: string, albumId?: string) => void;
  onUpdateGalleryItemImages?: (itemId: string, images: string[]) => void;
  onToggleGalleryVisibility: (id: string) => void;
  onDeleteGalleryItem: (id: string) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export function ManagerGalleryTab({
  db,
  activeTenant,
  usage,
  tenantGallery,
  tenantServices,
  canUseGallery,
  galleryReason,
  presetGalleryChoices,
  onGoToPlans,
  onAddGalleryItem,
  onSaveGalleryAlbum,
  onDeleteGalleryAlbum,
  onUpdateGalleryItemAlbum,
  onUpdateGalleryItemImages,
  onToggleGalleryVisibility,
  onDeleteGalleryItem,
  setConfirmDialog,
}: ManagerGalleryTabProps) {
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galType, setGalType] = useState<'gallery' | 'portfolio'>('gallery');
  const [galServiceName, setGalServiceName] = useState('');
  const [galAlbumId, setGalAlbumId] = useState('');
  const [galImage, setGalImage] = useState<string>(GENERATED_IMAGES.barber);
  const [galPortfolioImages, setGalPortfolioImages] = useState<string[]>([]);
  const [galleryImageError, setGalleryImageError] = useState<string | null>(null);

  const [albumTitleDraft, setAlbumTitleDraft] = useState('');
  const [albumDescDraft, setAlbumDescDraft] = useState('');
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null);
  const [albumFormHighlight, setAlbumFormHighlight] = useState(false);
  const albumFormRef = useRef<HTMLDivElement | null>(null);

  const canUseMultiAlbums = hasFeature(db, activeTenant, 'multi_gallery_albums');
  const tenantAlbums = (db.galleryAlbums ?? [])
    .filter((a) => a.tenantId === activeTenant.id)
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

  const portfolioList = tenantGallery.filter((g) => g.galleryType === 'portfolio');
  const envGalleryList = tenantGallery.filter((g) => g.galleryType !== 'portfolio');
  const canAssignAlbums =
    canUseMultiAlbums && tenantAlbums.length > 0 && Boolean(onUpdateGalleryItemAlbum);

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setGalleryImageError(null);
    try {
      if (galType === 'portfolio') {
        const uploadedUrls: string[] = [];
        for (const file of files) {
          const uploaded = await uploadMediaFile(file, {
            tenantId: activeTenant.id,
            kind: 'gallery',
            altText: galTitle.trim() || activeTenant.name,
          });
          uploadedUrls.push(uploaded.url);
        }
        setGalPortfolioImages((prev) =>
          Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 12),
        );
        if (uploadedUrls[0]) setGalImage(uploadedUrls[0]);
      } else if (files.length === 1) {
        const uploaded = await uploadMediaFile(files[0], {
          tenantId: activeTenant.id,
          kind: 'gallery',
          altText: galTitle.trim() || activeTenant.name,
        });
        setGalImage(uploaded.url);
      } else {
        for (let i = 0; i < files.length; i += 1) {
          const uploaded = await uploadMediaFile(files[i], {
            tenantId: activeTenant.id,
            kind: 'gallery',
            altText: galTitle.trim() || activeTenant.name,
          });
          onAddGalleryItem(activeTenant.id, {
            title: galTitle.trim()
              ? `${galTitle.trim()} (${toPersianDigits(i + 1)})`
              : files[i].name.replace(/\.[^/.]+$/, '') || `تصویر ${toPersianDigits(i + 1)}`,
            caption: galCaption.trim() || 'تصویر محیط مجموعه',
            imageUrl: uploaded.url,
            galleryType: 'gallery',
            albumId: galAlbumId || undefined,
          });
        }
      }
    } catch (err) {
      setGalleryImageError(err instanceof Error ? err.message : 'آپلود تصویر گالری انجام نشد.');
    }
  };

  const handleAppendPhotosToItem = async (
    item: GalleryItem,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0 || !onUpdateGalleryItemImages) return;
    setGalleryImageError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const uploaded = await uploadMediaFile(file, {
          tenantId: activeTenant.id,
          kind: 'gallery',
          altText: item.title,
        });
        uploadedUrls.push(uploaded.url);
      }
      const existing = Array.from(
        new Set([item.imageUrl, ...(item.images ?? [])].filter(Boolean)),
      );
      onUpdateGalleryItemImages(item.id, [...existing, ...uploadedUrls].slice(0, 12));
    } catch (err) {
      setGalleryImageError(err instanceof Error ? err.message : 'افزودن عکس انجام نشد.');
    }
  };

  const handleAddGallery = (e: React.FormEvent) => {
    e.preventDefault();
    const portfolioListDraft =
      galType === 'portfolio' && galPortfolioImages.length > 0
        ? galPortfolioImages
        : [galImage];
    if (!usage.canAddGallery || !galTitle.trim() || !portfolioListDraft[0]) return;
    onAddGalleryItem(activeTenant.id, {
      title: galTitle.trim(),
      caption:
        galCaption.trim() ||
        (galType === 'portfolio' ? 'نمونه‌کار ثبت‌شده در پروفایل' : 'تصویر محیط مجموعه'),
      imageUrl: portfolioListDraft[0],
      images: galType === 'portfolio' ? portfolioListDraft : undefined,
      galleryType: galType,
      serviceName:
        galType === 'portfolio' && galServiceName.trim() ? galServiceName.trim() : undefined,
      albumId: galType === 'gallery' && galAlbumId ? galAlbumId : undefined,
    });
    setGalTitle('');
    setGalCaption('');
    setGalServiceName('');
    setGalPortfolioImages([]);
  };

  const renderGalleryGrid = (
    items: GalleryItem[],
    emptyText: string,
    showAlbumSelect = false,
  ) =>
    items.length === 0 ? (
      <div className="kk-surface rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
        {emptyText}
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-stretch">
        {items.map((item) => (
          <div
            key={item.id}
            className="kk-surface rounded-xl overflow-hidden flex flex-col justify-between h-full"
          >
            <div>
              <div className="relative w-full aspect-[4/3] shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-800">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  className={`w-full h-full object-cover ${item.isVisible ? '' : 'opacity-40 grayscale'}`}
                  fallbackLabel={item.title}
                />
                {item.galleryType === 'portfolio' && (item.images?.length ?? 1) > 1 && (
                  <span className="absolute top-2 right-2 rounded-full bg-slate-950/75 text-white text-[10px] font-bold px-2 py-0.5 tabular-nums">
                    {toPersianDigits(item.images!.length)} عکس
                  </span>
                )}
              </div>
              <div className="p-3.5 space-y-1.5">
                {item.serviceName && (
                  <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
                    {item.serviceName}
                  </div>
                )}
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {item.title}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 break-words leading-5">
                  {item.caption}
                </p>
                {item.galleryType === 'portfolio' && onUpdateGalleryItemImages && (() => {
                  const itemPhotos = Array.from(
                    new Set([item.imageUrl, ...(item.images ?? [])].filter(Boolean)),
                  );
                  return (
                    <div className="pt-1.5 space-y-1.5">
                      {itemPhotos.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5">
                          {itemPhotos.map((u, pIdx) => (
                            <div key={`${item.id}-t-${pIdx}`} className="relative shrink-0">
                              <img
                                src={u}
                                alt=""
                                onClick={() => {
                                  if (pIdx === 0) return;
                                  const reordered = [u, ...itemPhotos.filter((_, j) => j !== pIdx)];
                                  onUpdateGalleryItemImages(item.id, reordered);
                                }}
                                title={pIdx === 0 ? 'تصویر اصلی' : 'کلیک برای انتخاب به‌عنوان عکس اصلی'}
                                className={`w-12 h-9 sm:w-10 sm:h-8 rounded-md object-cover border cursor-pointer ${
                                  pIdx === 0
                                    ? 'border-teal-600 ring-1 ring-teal-500'
                                    : 'border-slate-300 dark:border-slate-700 opacity-75 hover:opacity-100'
                                }`}
                              />
                              <button
                                type="button"
                                aria-label="حذف این عکس"
                                onClick={() =>
                                  onUpdateGalleryItemImages(
                                    item.id,
                                    itemPhotos.filter((_, j) => j !== pIdx),
                                  )
                                }
                                className="absolute -top-1.5 -left-1.5 w-5 h-5 sm:w-4 sm:h-4 rounded-full bg-rose-600 text-white text-xs sm:text-[10px] leading-none flex items-center justify-center cursor-pointer shadow-sm"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>افزودن عکس بیشتر به این نمونه‌کار</span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleAppendPhotosToItem(item, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  );
                })()}
                {showAlbumSelect && canAssignAlbums && (
                  <div className="mt-1">
                    <SmartSelect
                      compact
                      searchable
                      ariaLabel={`تغییر آلبوم ${item.title}`}
                      title={`آلبوم تصویر «${item.title}»`}
                      value={item.albumId ?? ''}
                      onChange={(val) => onUpdateGalleryItemAlbum?.(item.id, val || undefined)}
                      options={[
                        { value: '', label: 'عمومی (بدون آلبوم)' },
                        ...tenantAlbums.map((a) => ({
                          value: a.id,
                          label: `آلبوم: ${a.title}`,
                        })),
                      ]}
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onToggleGalleryVisibility(item.id)}
                className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {item.isVisible ? 'مخفی کردن' : 'نمایش در پروفایل'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmDialog({
                    title: 'حذف تصویر',
                    message: `آیا از حذف «${item.title}» مطمئن هستید؟`,
                    confirmLabel: 'حذف تصویر',
                    tone: 'danger',
                    onConfirm: () => onDeleteGalleryItem(item.id),
                  })
                }
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                حذف
              </button>
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <div className="space-y-6 kk-tab-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            نمونه‌کارها و گالری تصاویر مجموعه
          </h1>
          <FieldInfoPopover
            title="نمونه‌کارها و گالری"
            description="تصاویر نمونه‌کار (خروجی خدمات) و عکس‌های محیط مجموعه در پروفایل عمومی در دو بخش مجزا نمایش داده می‌شوند."
          />
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {toPersianDigits(usage.galleryUsed)} از {formatLimitValue(usage.limits.maxGalleryItems)}{' '}
          تصویر
        </span>
      </div>

      {/* Multi-Album Gallery Manager (Plan-gated) */}
      <div className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>مدیریت آلبوم‌های گالری فضا</span>
            </h2>
            <FieldInfoPopover
              title="آلبوم‌های گالری فضا"
              description="برای بخش‌های مختلف مجموعه (مثل فضای اصلی، پذیرش یا تجهیزات) آلبوم جداگانه بسازید تا مشتری به‌صورت اسلایدی ببیند."
            />
          </div>
          {!canUseMultiAlbums && (
            <button
              type="button"
              onClick={onGoToPlans}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 text-white px-3 py-1.5 text-xs font-bold cursor-pointer shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>فعال‌سازی با ارتقای پلن</span>
            </button>
          )}
        </div>

        {canUseMultiAlbums && onSaveGalleryAlbum && (
          <>
            <div
              ref={albumFormRef}
              className={`grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end rounded-xl transition-all duration-300 scroll-mt-36 lg:scroll-mt-24 ${
                albumFormHighlight
                  ? 'ring-2 ring-teal-600/60 dark:ring-blue-400/70 bg-teal-50/40 dark:bg-blue-950/20 p-2.5 -mx-2.5'
                  : ''
              }`}
            >
              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  نام آلبوم
                </label>
                <input
                  type="text"
                  value={albumTitleDraft}
                  onChange={(e) => setAlbumTitleDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-5 space-y-1">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  توضیح کوتاه آلبوم (اختیاری)
                </label>
                <input
                  type="text"
                  value={albumDescDraft}
                  onChange={(e) => setAlbumDescDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-3 flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!albumTitleDraft.trim()}
                  onClick={() => {
                    onSaveGalleryAlbum(activeTenant.id, {
                      id: editingAlbumId || undefined,
                      title: albumTitleDraft.trim(),
                      description: albumDescDraft.trim() || undefined,
                    });
                    setAlbumTitleDraft('');
                    setAlbumDescDraft('');
                    setEditingAlbumId(null);
                  }}
                  className="flex-1 min-h-[36px] rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-3 text-xs font-bold cursor-pointer disabled:opacity-45"
                >
                  {editingAlbumId ? 'ذخیره آلبوم' : '+ ساخت آلبوم'}
                </button>
                {editingAlbumId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlbumId(null);
                      setAlbumTitleDraft('');
                      setAlbumDescDraft('');
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    لغو
                  </button>
                )}
              </div>
            </div>

            {tenantAlbums.length > 0 && (
              <div className="divide-y divide-slate-200/70 dark:divide-slate-800 border-t border-slate-200/70 dark:border-slate-800 pt-2">
                {tenantAlbums.map((alb) => {
                  const count = tenantGallery.filter((g) => g.albumId === alb.id).length;
                  return (
                    <div
                      key={alb.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {alb.title}
                        </span>
                        <span className="mr-2 text-slate-500 dark:text-slate-400 tabular-nums">
                          ({toPersianDigits(count)} عکس)
                        </span>
                        {alb.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words leading-4">
                            {alb.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAlbumId(alb.id);
                            setAlbumTitleDraft(alb.title);
                            setAlbumDescDraft(alb.description ?? '');
                            setAlbumFormHighlight(true);
                            window.setTimeout(() => {
                              scrollElementBelowStickyChrome(albumFormRef.current, {
                                focusInput: true,
                                extraPadding: 18,
                              });
                            }, 50);
                            window.setTimeout(() => setAlbumFormHighlight(false), 1400);
                          }}
                          className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          ویرایش
                        </button>
                        {onDeleteGalleryAlbum && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'حذف آلبوم',
                                message: `آلبوم «${alb.title}» حذف شود؟ تصاویر داخل آن پاک نمی‌شوند و به بخش عمومی منتقل می‌گردند.`,
                                confirmLabel: 'حذف آلبوم',
                                tone: 'danger',
                                onConfirm: () => onDeleteGalleryAlbum(activeTenant.id, alb.id),
                              })
                            }
                            className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {!canUseGallery ? (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 text-sm text-amber-800 dark:text-amber-200 flex items-center justify-between gap-4">
          <span>{galleryReason}</span>
          <button
            type="button"
            onClick={onGoToPlans}
            className="rounded-lg bg-amber-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer shrink-0"
          >
            ارتقای پلن
          </button>
        </div>
      ) : (
        <form onSubmit={handleAddGallery} className="kk-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  دسته‌بندی نمایش در پروفایل
                </label>
                <FieldInfoPopover
                  title="نمونه‌کار یا گالری فضا"
                  description="نمونه‌کارها برای نمایش خروجی کار و گالری برای عکس محیط سالن یا کافه است."
                />
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'portfolio', label: 'نمونه‌کار تخصصی' },
                    { id: 'gallery', label: 'گالری فضای مجموعه' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGalType(opt.id)}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      galType === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {galType === 'portfolio' ? (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    خدمت مرتبط (اختیاری)
                  </label>
                  <FieldInfoPopover
                    title="خدمت مرتبط"
                    description="مشخص می‌کند این نمونه‌کار مربوط به کدام خدمت است."
                  />
                </div>
                <SmartSelect
                  searchable
                  value={galServiceName}
                  title="انتخاب خدمت مرتبط با نمونه‌کار"
                  onChange={setGalServiceName}
                  options={[
                    { value: '', label: 'بدون برچسب خدمت مشخص' },
                    ...tenantServices.map((s) => ({
                      value: s.name,
                      label: s.name,
                      hint: `${toPersianDigits(s.durationMinutes)} دقیقه`,
                    })),
                  ]}
                />
              </div>
            ) : (
              canUseMultiAlbums && (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      آلبوم مقصد (اختیاری)
                    </label>
                    <FieldInfoPopover
                      title="آلبوم مقصد"
                      description="اگر چند عکس را هم‌زمان آپلود کنید، همه به همین آلبوم اضافه می‌شوند."
                    />
                  </div>
                  <SmartSelect
                    searchable
                    value={galAlbumId}
                    title="انتخاب آلبوم مقصد"
                    onChange={setGalAlbumId}
                    options={[
                      { value: '', label: 'تصاویر عمومی (بدون آلبوم خاص)' },
                      ...tenantAlbums.map((a) => ({
                        value: a.id,
                        label: a.title,
                      })),
                    ]}
                  />
                </div>
              )
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                عنوان تصویر یا نمونه‌کار
              </label>
              <input
                type="text"
                value={galTitle}
                onChange={(e) => setGalTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                توضیح کوتاه زیر تصویر
              </label>
              <input
                type="text"
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              انتخاب تصویر آماده یا بارگذاری چندتایی از سیستم:
            </div>
            {galleryImageError && (
              <div className="rounded-lg border border-rose-400/50 bg-rose-50 dark:bg-rose-950/35 px-3 py-1.5 text-xs text-rose-700 dark:text-rose-300">
                {galleryImageError}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {presetGalleryChoices.map((preset) => {
                const isSelectedPreset =
                  galType === 'portfolio'
                    ? galPortfolioImages.includes(preset.url)
                    : galImage === preset.url;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      if (galType === 'portfolio') {
                        setGalPortfolioImages((prev) =>
                          prev.includes(preset.url)
                            ? prev.filter((u) => u !== preset.url)
                            : [...prev, preset.url].slice(0, 12),
                        );
                        setGalImage(preset.url);
                      } else {
                        setGalImage(preset.url);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      isSelectedPreset
                        ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 text-xs text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {galType === 'portfolio'
                    ? 'افزودن یک یا چند عکس به این نمونه‌کار'
                    : 'آپلود یک یا چند تصویر'}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            {galType === 'portfolio' && galPortfolioImages.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto kk-scrollbar-none pt-1">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                  {toPersianDigits(galPortfolioImages.length)} عکس انتخاب‌شده (اولی کاور است):
                </span>
                {galPortfolioImages.map((u, idx) => (
                  <div key={`${u}-${idx}`} className="relative shrink-0">
                    <img
                      src={u}
                      alt=""
                      onClick={() => {
                        if (idx === 0) return;
                        setGalPortfolioImages((prev) => [u, ...prev.filter((_, j) => j !== idx)]);
                      }}
                      title={idx === 0 ? 'عکس اصلی' : 'کلیک برای انتخاب به‌عنوان عکس اصلی'}
                      className={`w-14 h-10 rounded-lg object-cover border-2 cursor-pointer ${
                        idx === 0 ? 'border-teal-600' : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                    <button
                      type="button"
                      aria-label="حذف عکس از پیش‌نمایش"
                      onClick={() => setGalPortfolioImages((prev) => prev.filter((_, j) => j !== idx))}
                      className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!usage.canAddGallery || !galTitle.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>
              {galType === 'portfolio' ? 'افزودن به نمونه‌کارها' : 'افزودن به گالری فضا'}
            </span>
          </button>
        </form>
      )}

      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
            <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>نمونه‌کارهای تخصصی ({toPersianDigits(portfolioList.length)})</span>
          </div>
          {renderGalleryGrid(portfolioList, 'هنوز تصویر نمونه‌کاری ثبت نشده است.')}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
            <Camera className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>گالری فضای مجموعه ({toPersianDigits(envGalleryList.length)})</span>
          </div>
          {renderGalleryGrid(
            envGalleryList,
            'هنوز عکسی از محیط و فضای مجموعه ثبت نشده است.',
            true,
          )}
        </div>
      </div>
    </div>
  );
}
