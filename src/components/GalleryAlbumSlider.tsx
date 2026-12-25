import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  X,
} from 'lucide-react';
import { GalleryAlbum, GalleryItem } from '@/src/types/contracts';
import { SafeImage } from '@/src/components/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';

interface GalleryAlbumSliderProps {
  albums: GalleryAlbum[];
  items: GalleryItem[];
  businessName: string;
  heading?: string;
}

interface ResolvedAlbum {
  id: string;
  title: string;
  description?: string;
  coverImage?: string;
  photos: GalleryItem[];
}

export function GalleryAlbumSlider({
  albums,
  items,
  businessName,
  heading = 'گالری محیط و فضا',
}: GalleryAlbumSliderProps) {
  const resolvedAlbums = useMemo<ResolvedAlbum[]>(() => {
    const visibleItems = items.filter((g) => g.isVisible);
    const visibleAlbums = [...albums]
      .filter((a) => a.isVisible)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

    const result: ResolvedAlbum[] = [];
    const assigned = new Set<string>();

    for (const alb of visibleAlbums) {
      const photos = visibleItems.filter((item) => item.albumId === alb.id);
      if (photos.length > 0) {
        photos.forEach((p) => assigned.add(p.id));
        result.push({
          id: alb.id,
          title: alb.title,
          description: alb.description,
          coverImage: alb.coverImage || photos[0]?.imageUrl,
          photos,
        });
      }
    }

    const unassigned = visibleItems.filter((item) => !assigned.has(item.id));
    if (unassigned.length > 0) {
      result.push({
        id: '__general__',
        title: result.length > 0 ? 'سایر تصاویر' : 'تصاویر مجموعه',
        description: undefined,
        coverImage: unassigned[0]?.imageUrl,
        photos: unassigned,
      });
    }

    return result;
  }, [albums, items]);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const activeAlbum =
    resolvedAlbums.find((a) => a.id === selectedAlbumId) ?? resolvedAlbums[0];

  useEffect(() => {
    if (!activeAlbum) return;
    if (slideIndex >= activeAlbum.photos.length) {
      setSlideIndex(0);
    }
  }, [activeAlbum, slideIndex]);

  useEffect(() => {
    if (!lightboxOpen || !activeAlbum) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => (prev + 1) % activeAlbum.photos.length);
      }
      if (e.key === 'ArrowRight') {
        setSlideIndex(
          (prev) => (prev - 1 + activeAlbum.photos.length) % activeAlbum.photos.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, activeAlbum]);

  if (resolvedAlbums.length === 0 || !activeAlbum) return null;

  const photos = activeAlbum.photos;
  const activePhoto = photos[slideIndex] ?? photos[0];
  const hasMultiple = photos.length > 1;

  const goPrev = () =>
    setSlideIndex((prev) => (prev - 1 + photos.length) % photos.length);
  const goNext = () =>
    setSlideIndex((prev) => (prev + 1) % photos.length);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 42) return;
    // RTL friendly swipe
    if (delta > 0) goNext();
    else goPrev();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="kk-section-icon-box" aria-hidden="true">
            <Images className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {heading}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {resolvedAlbums.length > 1
                ? `${toPersianDigits(resolvedAlbums.length)} آلبوم · ${toPersianDigits(items.filter((i) => i.isVisible).length)} تصویر`
                : `${toPersianDigits(photos.length)} تصویر — برای بزرگ‌نمایی کلیک کنید`}
            </p>
          </div>
        </div>
      </div>

      {/* Album selector strip when multiple albums exist */}
      {resolvedAlbums.length > 1 && (
        <div
          className="flex items-stretch gap-2.5 overflow-x-auto pb-1 kk-no-scrollbar"
          role="tablist"
          aria-label="انتخاب آلبوم گالری"
        >
          {resolvedAlbums.map((alb) => {
            const active = alb.id === activeAlbum.id;
            return (
              <button
                key={alb.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedAlbumId(alb.id);
                  setSlideIndex(0);
                }}
                className={`shrink-0 flex items-center gap-2.5 rounded-xl border p-1.5 pl-3.5 text-right transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-700 dark:border-teal-400 bg-teal-50/90 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                    : 'border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-600/50'
                }`}
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                  {alb.coverImage && (
                    <SafeImage
                      src={alb.coverImage}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-xs sm:text-[13px] font-bold whitespace-nowrap">
                    {alb.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {toPersianDigits(alb.photos.length)} عکس
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Single .kk-surface container for slider */}
      <div className="kk-surface overflow-hidden">
        {activeAlbum.description && (
          <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 dark:border-slate-800 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300">
            {activeAlbum.description}
          </div>
        )}

        {/* Main interactive slide */}
        <div
          className="relative aspect-[16/10] sm:aspect-[16/9] bg-slate-950 overflow-hidden select-none group"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`بزرگ‌نمایی تصویر ${activePhoto.title || businessName}`}
            className="block w-full h-full cursor-zoom-in"
          >
            <SafeImage
              key={activePhoto.id}
              src={activePhoto.imageUrl}
              alt={activePhoto.title || `گالری ${businessName}`}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
            />
          </button>

          {/* Bottom gradient scrim for caption legibility */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-4 sm:p-5 flex items-end justify-between gap-3">
            <div className="min-w-0 text-white space-y-0.5">
              <div className="text-sm sm:text-base font-extrabold leading-snug">
                {activePhoto.title}
              </div>
              {activePhoto.caption && (
                <p className="text-xs text-slate-200 line-clamp-2 max-w-xl">
                  {activePhoto.caption}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-bold text-white/95 tabular-nums">
              <span className="bg-slate-950/55 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                {toPersianDigits(slideIndex + 1)} / {toPersianDigits(photos.length)}
              </span>
            </div>
          </div>

          {/* Expand icon top-left */}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="باز کردن تصویر در حالت تمام‌صفحه"
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {/* Prev/Next controls */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="تصویر قبلی"
                className="absolute top-1/2 -translate-y-1/2 right-3 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="تصویر بعدی"
                className="absolute top-1/2 -translate-y-1/2 left-3 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails / dot rail */}
        {hasMultiple && (
          <div className="px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-2 overflow-x-auto kk-no-scrollbar">
            {photos.map((photo, idx) => {
              const active = idx === slideIndex;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`نمایش تصویر ${toPersianDigits(idx + 1)}: ${photo.title}`}
                  className={`relative w-16 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-opacity cursor-pointer ${
                    active
                      ? 'border-teal-700 dark:border-teal-400 opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-95'
                  }`}
                >
                  <SafeImage
                    src={photo.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`نمایش بزرگ‌نمایی ${activePhoto.title || activeAlbum.title}`}
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="w-full max-w-5xl flex items-center justify-between gap-3 mb-3 text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">
                  {activeAlbum.title} — {activePhoto.title}
                </div>
                <div className="text-xs text-slate-300 tabular-nums">
                  تصویر {toPersianDigits(slideIndex + 1)} از {toPersianDigits(photos.length)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="بستن نمایش تمام‌صفحه"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className="relative w-full max-w-5xl flex-1 max-h-[76vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              <SafeImage
                src={activePhoto.imageUrl}
                alt={activePhoto.title || businessName}
                className="max-w-full max-h-[76vh] object-contain rounded-xl shadow-2xl"
              />

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="تصویر قبلی"
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="تصویر بعدی"
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {activePhoto.caption && (
              <p
                className="mt-3 max-w-2xl text-center text-xs sm:text-sm text-slate-200"
                onClick={(e) => e.stopPropagation()}
              >
                {activePhoto.caption}
              </p>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
