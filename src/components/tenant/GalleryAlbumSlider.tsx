import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Images,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GalleryAlbum, GalleryItem } from '@/src/types/contracts';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';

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

type SlideDirection = 'next' | 'prev' | 'fade';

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
  const [slideDir, setSlideDir] = useState<SlideDirection>('fade');
  const [slideSeq, setSlideSeq] = useState(0);
  const [exitingPhoto, setExitingPhoto] = useState<GalleryItem | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const swipeAxis = useRef<'x' | 'y' | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lightboxThumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const albumTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeAlbum =
    resolvedAlbums.find((a) => a.id === selectedAlbumId) ?? resolvedAlbums[0];
  const photos = activeAlbum?.photos ?? [];
  const activePhoto = photos[slideIndex] ?? photos[0];
  const hasMultiple = photos.length > 1;

  const totalVisiblePhotos = useMemo(
    () => items.filter((i) => i.isVisible).length,
    [items],
  );

  const scheduleExitClear = useCallback((previous: GalleryItem | undefined) => {
    if (!previous) return;
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    setExitingPhoto(previous);
    exitTimerRef.current = window.setTimeout(() => {
      setExitingPhoto(null);
      exitTimerRef.current = null;
    }, 380);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activeAlbum) return;
    if (slideIndex >= activeAlbum.photos.length) {
      setSlideIndex(0);
      setExitingPhoto(null);
    }
  }, [activeAlbum, slideIndex]);

  const navigateTo = useCallback(
    (nextIndex: number, dir: SlideDirection) => {
      if (!photos.length) return;
      const wrapped = ((nextIndex % photos.length) + photos.length) % photos.length;
      if (wrapped === slideIndex && dir !== 'fade') return;
      hasInteractedRef.current = true;
      scheduleExitClear(photos[slideIndex]);
      setSlideDir(dir);
      setSlideIndex(wrapped);
      setSlideSeq((s) => s + 1);
      setIsZoomed(false);
      playUiSound('wallet-scroll', {
        pan: dir === 'next' ? -0.24 : dir === 'prev' ? 0.24 : 0,
        stepIndex: wrapped,
      });
    },
    [photos, slideIndex, scheduleExitClear],
  );

  const goPrev = useCallback(() => {
    if (!hasMultiple) return;
    navigateTo(slideIndex - 1, 'prev');
  }, [hasMultiple, navigateTo, slideIndex]);

  const goNext = useCallback(() => {
    if (!hasMultiple) return;
    navigateTo(slideIndex + 1, 'next');
  }, [hasMultiple, navigateTo, slideIndex]);

  const albumRailRef = useRef<HTMLDivElement | null>(null);
  const thumbRailRef = useRef<HTMLDivElement | null>(null);
  const lightboxThumbRailRef = useRef<HTMLDivElement | null>(null);
  const hasInteractedRef = useRef(false);

  const centerItemInRail = useCallback(
    (rail: HTMLDivElement | null, item: HTMLButtonElement | null) => {
      if (!rail || !item) return;
      const targetLeft = item.offsetLeft - rail.clientWidth / 2 + item.offsetWidth / 2;
      rail.scrollTo({ left: targetLeft, behavior: 'smooth' });
    },
    [],
  );

  const handleSelectAlbum = (albId: string, idx: number) => {
    if (albId === activeAlbum?.id) return;
    hasInteractedRef.current = true;
    scheduleExitClear(activePhoto);
    setSelectedAlbumId(albId);
    setSlideDir('fade');
    setSlideIndex(0);
    setSlideSeq((s) => s + 1);
    setIsZoomed(false);
    centerItemInRail(albumRailRef.current, albumTabRefs.current[idx]);
  };

  // Auto-center active thumbnail inside its horizontal rail (never scrolls page vertically)
  useEffect(() => {
    if (hasInteractedRef.current) {
      centerItemInRail(thumbRailRef.current, thumbRefs.current[slideIndex]);
    }
    if (lightboxOpen) {
      centerItemInRail(
        lightboxThumbRailRef.current,
        lightboxThumbRefs.current[slideIndex],
      );
    }
  }, [slideIndex, lightboxOpen, centerItemInRail]);

  // Body scroll lock & keyboard nav while fullscreen lightbox is open
  useEffect(() => {
    if (!lightboxOpen || !activeAlbum) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) setIsZoomed(false);
        else setLightboxOpen(false);
      } else if (e.key === 'ArrowLeft') {
        goNext();
      } else if (e.key === 'ArrowRight') {
        goPrev();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, activeAlbum, isZoomed, goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple || isZoomed) return;
    e.stopPropagation();
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
    swipeAxis.current = null;
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null || !hasMultiple || isZoomed) {
      return;
    }
    const cx = e.touches[0]?.clientX ?? touchStartX.current;
    const cy = e.touches[0]?.clientY ?? touchStartY.current;
    const dx = cx - touchStartX.current;
    const dy = cy - touchStartY.current;

    if (swipeAxis.current === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      swipeAxis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (swipeAxis.current === 'x') {
      e.stopPropagation();
      setIsDragging(true);
      // Dampen drag offset smoothly so edges feel elastic and tactile
      const clamped = Math.max(-100, Math.min(100, dx * 0.65));
      setDragOffsetX(clamped);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !hasMultiple || isZoomed) {
      setIsDragging(false);
      setDragOffsetX(0);
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    const wasHorizontal = swipeAxis.current === 'x';

    touchStartX.current = null;
    touchStartY.current = null;
    swipeAxis.current = null;
    setIsDragging(false);
    setDragOffsetX(0);

    if (!wasHorizontal || Math.abs(delta) < 38) return;
    // Natural RTL swipe: dragging right advances, dragging left goes back
    if (delta > 0) goNext();
    else goPrev();
  };

  const openLightbox = () => {
    setIsZoomed(false);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsZoomed(false);
    setLightboxOpen(false);
  };

  if (resolvedAlbums.length === 0 || !activeAlbum || !activePhoto) return null;

  const incomingAnimClass =
    slideDir === 'next'
      ? 'kk-gallery-slide-next'
      : slideDir === 'prev'
        ? 'kk-gallery-slide-prev'
        : 'kk-gallery-fade-zoom';

  const outgoingAnimClass =
    slideDir === 'next'
      ? 'kk-gallery-exit-next'
      : slideDir === 'prev'
        ? 'kk-gallery-exit-prev'
        : 'opacity-0 transition-opacity duration-300';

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
                ? `${toPersianDigits(resolvedAlbums.length)} آلبوم · ${toPersianDigits(totalVisiblePhotos)} تصویر`
                : `${toPersianDigits(photos.length)} تصویر · برای بزرگ‌نمایی لمس کنید`}
            </p>
          </div>
        </div>
      </div>

      {/* Sleek Album Selector Strip */}
      {resolvedAlbums.length > 1 && (
        <div
          ref={albumRailRef}
          data-swipe-ignore="true"
          className="relative flex items-stretch gap-2.5 overflow-x-auto py-1 -mx-1 px-1 kk-no-scrollbar"
          role="tablist"
          aria-label="انتخاب آلبوم گالری"
        >
          {resolvedAlbums.map((alb, idx) => {
            const active = alb.id === activeAlbum.id;
            return (
              <button
                key={alb.id}
                ref={(el) => {
                  albumTabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectAlbum(alb.id, idx)}
                className={`kk-press shrink-0 flex items-center gap-2.5 rounded-2xl p-1.5 pl-4 text-right transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-sm shadow-teal-900/20 dark:bg-blue-600 dark:shadow-blue-950/40'
                    : 'bg-white/90 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 ring-1 ring-slate-200/90 dark:ring-slate-800 hover:ring-teal-600/40 dark:hover:ring-blue-400/40'
                }`}
              >
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 ring-1 ring-black/5 dark:ring-white/10">
                  {alb.coverImage && (
                    <SafeImage
                      src={alb.coverImage}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 leading-tight space-y-0.5">
                  <div className="text-xs sm:text-[13px] font-bold whitespace-nowrap">
                    {alb.title}
                  </div>
                  <div
                    className={`text-[11px] tabular-nums whitespace-nowrap ${
                      active
                        ? 'text-white/80'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {toPersianDigits(alb.photos.length)} عکس
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Single rounded .kk-surface container for slider */}
      <div className="kk-surface rounded-3xl overflow-hidden">
        {activeAlbum.description && (
          <div className="px-4 sm:px-6 py-3 border-b border-slate-200/70 dark:border-slate-800/80 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {activeAlbum.description}
          </div>
        )}

        {/* Animated Interactive Slide Stage (strictly fixed aspect ratio with ambient backdrop) */}
        <div
          data-swipe-ignore="true"
          className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[16/9] bg-slate-950 overflow-hidden select-none group touch-pan-y"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Subtle ambient blur backdrop so non-matching aspect ratios fill cleanly */}
          <div
            key={`stage-bg-${activePhoto.id}`}
            className="pointer-events-none absolute inset-0 opacity-35 blur-2xl scale-125 transition-opacity duration-500"
            aria-hidden="true"
          >
            <SafeImage
              src={activePhoto.imageUrl}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>

          {/* Outgoing slide underneath for seamless crossfade / glide */}
          {exitingPhoto && exitingPhoto.id !== activePhoto.id && (
            <div
              key={`exit-${exitingPhoto.id}-${slideSeq}`}
              className={`pointer-events-none absolute inset-0 flex items-center justify-center ${outgoingAnimClass}`}
              aria-hidden="true"
            >
              <SafeImage
                src={exitingPhoto.imageUrl}
                alt=""
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {/* Active slide with live GPU drag offset & directional entrance */}
          <div
            className="absolute inset-0 z-10 will-change-transform"
            style={{
              transform: `translate3d(${dragOffsetX}px, 0, 0)`,
              transition: isDragging
                ? 'none'
                : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <button
              key={`slide-${activeAlbum.id}-${activePhoto.id}-${slideSeq}`}
              type="button"
              onClick={openLightbox}
              aria-label={`بزرگ‌نمایی تصویر ${activePhoto.title || businessName}`}
              className={`flex items-center justify-center w-full h-full cursor-zoom-in ${incomingAnimClass}`}
            >
              <SafeImage
                src={activePhoto.imageUrl}
                alt={activePhoto.title || `گالری ${businessName}`}
                className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
              />
            </button>
          </div>

          {/* Soft gradient scrim for clean readable caption */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/88 via-slate-950/38 to-transparent pt-16 pb-4 px-4 sm:px-6 flex flex-col gap-3">
            <div className="flex items-end justify-between gap-4">
              <div
                key={`cap-${activeAlbum.id}-${activePhoto.id}-${slideSeq}`}
                className="flex-1 min-w-0 text-white space-y-1 kk-gallery-caption-in"
              >
                <div className="text-sm sm:text-base font-extrabold leading-snug drop-shadow-sm">
                  {activePhoto.title}
                </div>
                {activePhoto.caption && (
                  <p className="text-[11px] sm:text-xs text-slate-200/95 line-clamp-2 leading-relaxed">
                    {activePhoto.caption}
                  </p>
                )}
              </div>

              <span className="shrink-0 text-xs font-bold text-white/95 tabular-nums tracking-wide">
                {toPersianDigits(slideIndex + 1)} / {toPersianDigits(photos.length)}
              </span>
            </div>

            {/* Minimal interactive progress dot indicator */}
            {hasMultiple && (
              <div
                className="pointer-events-auto flex items-center justify-center gap-1.5"
                role="tablist"
                aria-label="شاخص اسلایدهای گالری"
              >
                {photos.map((photo, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={`dot-${photo.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`رفتن به تصویر ${toPersianDigits(idx + 1)}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateTo(idx, idx > slideIndex ? 'next' : 'prev');
                      }}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        active
                          ? 'w-7 bg-white shadow-sm'
                          : 'w-1.5 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Subtle frosted expand button top-left */}
          <button
            type="button"
            onClick={openLightbox}
            aria-label="باز کردن تصویر در حالت تمام‌صفحه"
            className="kk-press absolute top-3.5 left-3.5 z-20 w-10 h-10 rounded-full bg-slate-950/35 hover:bg-slate-950/60 text-white backdrop-blur-md ring-1 ring-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {/* Subtle frosted prev/next controls */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="تصویر قبلی"
                className="kk-press absolute top-1/2 -translate-y-1/2 right-3 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/30 hover:bg-slate-950/55 text-white backdrop-blur-md ring-1 ring-white/20 flex items-center justify-center transition-all duration-200 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="تصویر بعدی"
                className="kk-press absolute top-1/2 -translate-y-1/2 left-3 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/30 hover:bg-slate-950/55 text-white backdrop-blur-md ring-1 ring-white/20 flex items-center justify-center transition-all duration-200 sm:opacity-80 sm:group-hover:opacity-100 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Minimal Integrated Thumbnail Rail */}
        {hasMultiple && (
          <div
            ref={thumbRailRef}
            className="relative px-4 sm:px-5 py-3.5 border-t border-slate-200/70 dark:border-slate-800/80 bg-slate-50/75 dark:bg-slate-950/45 flex items-center gap-2.5 overflow-x-auto kk-no-scrollbar"
          >
            {photos.map((photo, idx) => {
              const active = idx === slideIndex;
              return (
                <button
                  key={photo.id}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => navigateTo(idx, idx > slideIndex ? 'next' : 'prev')}
                  aria-label={`نمایش تصویر ${toPersianDigits(idx + 1)}: ${photo.title}`}
                  aria-current={active ? 'true' : undefined}
                  className={`kk-press relative w-[68px] h-12 sm:w-20 sm:h-[52px] rounded-xl overflow-hidden shrink-0 transition-all duration-250 cursor-pointer ${
                    active
                      ? 'opacity-100 scale-[1.03] ring-2 ring-teal-700 dark:ring-blue-400 shadow-sm'
                      : 'opacity-50 hover:opacity-90 ring-1 ring-slate-200/80 dark:ring-slate-700/80'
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

      {/* Ultra-Sleek, Modern & Minimal Fullscreen Lightbox Modal */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] bg-slate-950/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 kk-lightbox-backdrop kk-popup-inner-stagger"
            role="dialog"
            aria-modal="true"
            aria-label={`نمایش بزرگ‌نمایی ${activePhoto.title || activeAlbum.title}`}
            onClick={() => {
              playUiSound('close');
              closeLightbox();
            }}
          >
            {/* Minimal Floating Top Bar */}
            <div
              className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4 text-white z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm sm:text-base font-bold truncate text-white/95">
                  {activeAlbum.title}
                </div>
                <div className="text-xs text-slate-400 tabular-nums">
                  {toPersianDigits(slideIndex + 1)} از {toPersianDigits(photos.length)}
                  {activePhoto.title ? (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="text-slate-300">{activePhoto.title}</span>
                    </>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsZoomed((z) => !z)}
                  aria-label={isZoomed ? 'بازگردانی اندازه تصویر' : 'بزرگ‌نمایی تصویر'}
                  className="kk-press w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white ring-1 ring-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isZoomed ? (
                    <ZoomOut className="w-4 h-4" />
                  ) : (
                    <ZoomIn className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="بستن نمایش تمام‌صفحه"
                  className="kk-press w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white ring-1 ring-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Center Fixed-Height Animated Stage (zero layout jump between portrait/landscape photos) */}
            <div
              data-swipe-ignore="true"
              className="relative flex-none h-[60dvh] sm:h-[66dvh] w-full max-w-5xl mx-auto my-2 sm:my-4 rounded-2xl bg-slate-950/60 flex items-center justify-center overflow-hidden kk-lightbox-stage touch-pan-y"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Soft ambient blur fills remaining space behind mismatched ratios */}
              <div
                key={`lb-bg-${activePhoto.id}`}
                className="pointer-events-none absolute inset-0 opacity-28 blur-3xl scale-125 transition-opacity duration-500"
                aria-hidden="true"
              >
                <SafeImage
                  src={activePhoto.imageUrl}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Outgoing lightbox frame for smooth fade/slide */}
              {exitingPhoto && exitingPhoto.id !== activePhoto.id && !isZoomed && (
                <div
                  key={`lb-exit-${exitingPhoto.id}-${slideSeq}`}
                  className={`pointer-events-none absolute inset-0 flex items-center justify-center p-2 ${outgoingAnimClass}`}
                  aria-hidden="true"
                >
                  <SafeImage
                    src={exitingPhoto.imageUrl}
                    alt=""
                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-2xl"
                  />
                </div>
              )}

              <div
                className="relative z-10 w-full h-full flex items-center justify-center will-change-transform"
                style={{
                  transform: isZoomed
                    ? 'scale(1.65)'
                    : `translate3d(${dragOffsetX}px, 0, 0)`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <button
                  key={`lb-slide-${activeAlbum.id}-${activePhoto.id}-${slideSeq}`}
                  type="button"
                  onClick={() => setIsZoomed((z) => !z)}
                  aria-label={isZoomed ? 'بازگشت به اندازه طبیعی' : 'بزرگ‌نمایی بیشتر'}
                  className={`w-full h-full p-2 flex items-center justify-center ${
                    isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  } ${incomingAnimClass}`}
                >
                  <SafeImage
                    src={activePhoto.imageUrl}
                    alt={activePhoto.title || businessName}
                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-2xl shadow-2xl shadow-black/60 select-none"
                  />
                </button>
              </div>

              {hasMultiple && !isZoomed && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="تصویر قبلی"
                    className="kk-press absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-white/22 text-white ring-1 ring-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="تصویر بعدی"
                    className="kk-press absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-white/22 text-white ring-1 ring-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Minimal Bottom Caption & Floating Thumbnail Filmstrip */}
            <div
              className="w-full max-w-4xl mx-auto flex flex-col items-center gap-3 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              {activePhoto.caption && (
                <p
                  key={`lb-cap-${activePhoto.id}-${slideSeq}`}
                  className="max-w-2xl text-center text-xs sm:text-sm text-slate-300 leading-relaxed kk-gallery-caption-in"
                >
                  {activePhoto.caption}
                </p>
              )}

              {hasMultiple && (
                <div
                  ref={lightboxThumbRailRef}
                  data-swipe-ignore="true"
                  className="relative flex items-center gap-2 max-w-full overflow-x-auto kk-no-scrollbar rounded-2xl bg-white/8 backdrop-blur-md p-1.5 ring-1 ring-white/10"
                  aria-label="نوار بندانگشتی گالری"
                >
                  {photos.map((photo, idx) => {
                    const active = idx === slideIndex;
                    return (
                      <button
                        key={`lb-thumb-${photo.id}`}
                        ref={(el) => {
                          lightboxThumbRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => navigateTo(idx, idx > slideIndex ? 'next' : 'prev')}
                        aria-label={`نمایش تصویر ${toPersianDigits(idx + 1)}`}
                        aria-current={active ? 'true' : undefined}
                        className={`kk-press relative w-14 h-11 sm:w-16 sm:h-11 rounded-xl overflow-hidden shrink-0 transition-all duration-250 cursor-pointer ${
                          active
                            ? 'opacity-100 scale-[1.05] ring-2 ring-white shadow-md'
                            : 'opacity-45 hover:opacity-85'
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
          </div>,
          document.body,
        )}
    </div>
  );
}
