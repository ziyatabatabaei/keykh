import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, CalendarCheck2 } from 'lucide-react';
import { GalleryItem } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { SafeImage } from '@/src/components/SafeImage';
import { MotionPortalModal } from '@/src/components/MotionPrimitives';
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
  const [dragOffsetX, setDragOffsetX] = useState(0);

  const canNavigate = items.length > 1;

  const goPrev = () => {
    if (!canNavigate || activeIndex === null) return;
    playUiSound('switch');
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  };

  const goNext = () => {
    if (!canNavigate || activeIndex === null) return;
    playUiSound('switch');
    onChangeIndex((activeIndex + 1) % items.length);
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
    if (!canNavigate) return;
    const t = e.touches[0];
    touchStartX.current = t.clientX;
    touchStartY.current = t.clientY;
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!canNavigate || touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      setDragOffsetX(Math.max(-90, Math.min(90, dx * 0.45)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!canNavigate || touchStartX.current === null || touchStartY.current === null) {
      setDragOffsetX(0);
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    setDragOffsetX(0);
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx > 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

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
        <div className="kk-popup-aura-inner rounded-[calc(1.5rem-2px)] bg-white dark:bg-slate-900 overflow-hidden max-h-[90dvh] flex flex-col">
          {/* Top header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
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

          {/* Image viewer with swipe + arrow controls */}
          <div
            className="relative bg-slate-950 flex items-center justify-center overflow-hidden select-none h-[52vh] sm:h-[460px] touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="absolute inset-0 overflow-hidden opacity-35 blur-2xl scale-125 pointer-events-none flex items-center justify-center">
              <SafeImage
                src={current.imageUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div
              key={current.id}
              className="relative z-10 w-full h-full flex items-center justify-center p-2 animate-[kk-gallery-fade-zoom_350ms_cubic-bezier(0.22,1,0.36,1)] transition-transform duration-150 ease-out"
              style={{
                transform: dragOffsetX ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
              }}
            >
              <SafeImage
                src={current.imageUrl}
                alt={`${current.title} — نمونه‌کار ${businessName}`}
                className="max-w-full max-h-[52vh] sm:max-h-[440px] object-contain rounded-xl shadow-lg"
                fallbackLabel={current.title}
              />
            </div>

            {canNavigate && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="نمونه‌کار قبلی"
                  className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer backdrop-blur-xs transition-transform active:scale-95"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="نمونه‌کار بعدی"
                  className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer backdrop-blur-xs transition-transform active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Caption + optional booking CTA */}
          <div className="p-4 sm:p-5 space-y-3 overflow-y-auto kk-scrollbar-none">
            <div className="space-y-1.5">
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
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playUiSound('switch');
                        onChangeIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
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
