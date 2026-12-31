import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, CalendarCheck2 } from 'lucide-react';
import { GalleryItem } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface PortfolioLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  businessName: string;
  accentHex: string;
  accentBtnStyle: React.CSSProperties;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onBookService?: (serviceName: string) => void;
}

export function PortfolioLightbox({
  items,
  activeIndex,
  businessName,
  accentHex,
  accentBtnStyle,
  onClose,
  onChangeIndex,
  onBookService,
}: PortfolioLightboxProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex!] : null;
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const swipeAxisRef = useRef<'x' | 'y' | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDir, setSlideDir] = useState<'next' | 'prev' | 'fade'>('fade');
  const [slideSeq, setSlideSeq] = useState(0);
  const [exitingItem, setExitingItem] = useState<GalleryItem | null>(null);
  const [innerPhotoIndex, setInnerPhotoIndex] = useState(0);

  const currentPhotos = current
    ? Array.from(new Set([current.imageUrl, ...(current.images ?? [])].filter(Boolean)))
    : [];
  const activePhotoUrl = currentPhotos[innerPhotoIndex] ?? current?.imageUrl ?? '';

  const canNavigate = items.length > 1;

  const scheduleExit = (previous: GalleryItem | null) => {
    if (!previous) return;
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    setExitingItem(previous);
    exitTimerRef.current = window.setTimeout(() => {
      setExitingItem(null);
      exitTimerRef.current = null;
    }, 380);
  };

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setInnerPhotoIndex(0);
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setSlideDir('fade');
      setExitingItem(null);
      setDragOffsetX(0);
      setIsDragging(false);
    }
  }, [isOpen]);

  const navigateTo = (nextIdx: number, dir: 'next' | 'prev') => {
    if (!canNavigate || activeIndex === null) return;
    const wrapped = ((nextIdx % items.length) + items.length) % items.length;
    if (wrapped === activeIndex) return;
    scheduleExit(current);
    setSlideDir(dir);
    setSlideSeq((s) => s + 1);
    playUiSound('switch');
    onChangeIndex(wrapped);
  };

  const canSwipeAny = items.length > 1 || currentPhotos.length > 1;

  const goPrev = () => {
    if (currentPhotos.length > 1 && innerPhotoIndex > 0) {
      playUiSound('switch');
      setSlideDir('prev');
      setSlideSeq((s) => s + 1);
      setInnerPhotoIndex((i) => i - 1);
      return;
    }
    if (!canNavigate || activeIndex === null) return;
    navigateTo(activeIndex - 1, 'prev');
  };

  const goNext = () => {
    if (currentPhotos.length > 1 && innerPhotoIndex < currentPhotos.length - 1) {
      playUiSound('switch');
      setSlideDir('next');
      setSlideSeq((s) => s + 1);
      setInnerPhotoIndex((i) => i + 1);
      return;
    }
    if (!canNavigate || activeIndex === null) return;
    navigateTo(activeIndex + 1, 'next');
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        // In RTL, ArrowLeft advances to the next item
        goNext();
      } else if (e.key === 'ArrowRight') {
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!canSwipeAny) return;
    e.stopPropagation();
    const t = e.touches[0];
    touchStartX.current = t.clientX;
    touchStartY.current = t.clientY;
    swipeAxisRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!canSwipeAny || touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (swipeAxisRef.current === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      swipeAxisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (swipeAxisRef.current === 'x') {
      e.stopPropagation();
      setIsDragging(true);
      setDragOffsetX(Math.max(-96, Math.min(96, dx * 0.65)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!canSwipeAny || touchStartX.current === null || touchStartY.current === null) {
      setIsDragging(false);
      setDragOffsetX(0);
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const wasHorizontal = swipeAxisRef.current === 'x';
    touchStartX.current = null;
    touchStartY.current = null;
    swipeAxisRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);
    if (wasHorizontal && Math.abs(dx) > 40) {
      e.stopPropagation();
      if (dx > 0) goNext();
      else goPrev();
    }
  };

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
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      aura={false}
      ariaLabel={current ? `نمایش نمونه‌کار ${current.title}` : 'نمایش نمونه‌کار'}
      backdropClassName="kk-modal-backdrop fixed inset-0 z-[92] flex items-center justify-center p-3 sm:p-5 bg-slate-950/78 backdrop-blur-sm overscroll-contain"
      panelClassName="kk-popup-aura relative w-full max-w-2xl rounded-[1.5rem] shadow-2xl"
    >
      {current && (
        <div
          data-swipe-ignore="true"
          className="kk-popup-aura-inner rounded-[calc(1.5rem-2px)] bg-white dark:bg-slate-900 overflow-hidden max-h-[90dvh] flex flex-col"
        >
          {/* Top header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                {current.title}
              </span>
              {items.length > 1 && (
                <span className="shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold font-mono-num text-slate-600 dark:text-slate-300">
                  {toPersianDigits((activeIndex ?? 0) + 1)} / {toPersianDigits(items.length)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن نمایش نمونه‌کار"
              className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Strictly fixed-height image stage so portrait/landscape photos never resize the modal */}
          <div
            data-swipe-ignore="true"
            className="relative bg-slate-950 flex items-center justify-center overflow-hidden select-none w-full h-[50dvh] sm:h-[440px] shrink-0 touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              touchStartX.current = null;
              touchStartY.current = null;
              swipeAxisRef.current = null;
              setIsDragging(false);
              setDragOffsetX(0);
            }}
          >
            {/* Ambient blurred backdrop adapts seamlessly to any aspect ratio */}
            <div
              key={`bg-${current.id}`}
              className="absolute inset-0 overflow-hidden opacity-35 blur-2xl scale-125 pointer-events-none transition-opacity duration-500"
              aria-hidden="true"
            >
              <SafeImage
                src={activePhotoUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>

            {/* Exiting photo crossfades/glides underneath */}
            {exitingItem && exitingItem.id !== current.id && (
              <div
                key={`exit-${exitingItem.id}-${slideSeq}`}
                className={`pointer-events-none absolute inset-0 flex items-center justify-center p-2 sm:p-3 ${outgoingAnimClass}`}
                aria-hidden="true"
              >
                <SafeImage
                  src={exitingItem.imageUrl}
                  alt=""
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl"
                />
              </div>
            )}

            {/* Incoming photo inside fixed frame with GPU drag spring */}
            <div
              className="relative z-10 w-full h-full flex items-center justify-center will-change-transform"
              style={{
                transform: dragOffsetX ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
                transition: isDragging
                  ? 'none'
                  : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div
                key={`in-${current.id}-${innerPhotoIndex}-${slideSeq}`}
                className={`w-full h-full flex items-center justify-center p-2 sm:p-3 ${incomingAnimClass}`}
              >
                <SafeImage
                  src={activePhotoUrl}
                  alt={`${current.title} — نمونه‌کار ${businessName}`}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-xl select-none"
                  fallbackLabel={current.title}
                />
              </div>
            </div>

            {canSwipeAny && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="تصویر قبلی"
                  className="kk-press absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer backdrop-blur-xs transition-transform active:scale-95"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="تصویر بعدی"
                  className="kk-press absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer backdrop-blur-xs transition-transform active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Inner photo thumbnails when a portfolio item has multiple photos */}
          {currentPhotos.length > 1 && (
            <div
              data-swipe-ignore="true"
              className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-2 overflow-x-auto kk-scrollbar-none touch-pan-x shrink-0"
            >
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
                عکس {toPersianDigits(innerPhotoIndex + 1)} از {toPersianDigits(currentPhotos.length)}
              </span>
              {currentPhotos.map((photoUrl, pIdx) => (
                <button
                  key={`${current.id}-p-${pIdx}`}
                  type="button"
                  aria-label={`نمایش عکس ${toPersianDigits(pIdx + 1)} از این نمونه‌کار`}
                  onClick={() => {
                    playUiSound('switch');
                    setInnerPhotoIndex(pIdx);
                  }}
                  className={`w-14 h-10 sm:w-12 sm:h-9 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                    pIdx === innerPhotoIndex
                      ? 'scale-105 shadow-sm'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                  style={pIdx === innerPhotoIndex ? { borderColor: accentHex } : undefined}
                >
                  <SafeImage src={photoUrl} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Caption + optional booking CTA */}
          <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5 space-y-3 overflow-y-auto kk-scrollbar-none">
            <div
              key={`cap-${current.id}-${slideSeq}`}
              className="space-y-1.5 kk-gallery-caption-in"
            >
              {current.serviceName && (
                <div
                  className="text-xs font-bold"
                  style={{ color: accentHex }}
                >
                  مربوط به خدمت: {current.serviceName}
                </div>
              )}
              {current.caption && (
                <p className="text-xs sm:text-sm leading-6 text-slate-700 dark:text-slate-300 text-justify">
                  {current.caption}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {canNavigate ? (
                <div className="flex items-center gap-1.5" role="tablist" aria-label="انتخاب نمونه‌کار">
                  {items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      aria-label={`نمونه‌کار ${toPersianDigits(idx + 1)}`}
                      onClick={() => navigateTo(idx, idx > (activeIndex ?? 0) ? 'next' : 'prev')}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeIndex
                          ? 'w-5'
                          : 'w-1.5 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400'
                      }`}
                      style={idx === activeIndex ? { backgroundColor: accentHex } : undefined}
                    />
                  ))}
                </div>
              ) : (
                <span />
              )}

              {current.serviceName && onBookService && (
                <button
                  type="button"
                  onClick={() => {
                    onBookService(current.serviceName!);
                    onClose();
                  }}
                  style={accentBtnStyle}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 min-h-[40px] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                  <span>رزرو این خدمت</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </MotionPortalModal>
  );
}
