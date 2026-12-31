import { CSSProperties, lazy, memo, Suspense, useRef } from 'react';
import { Briefcase, ChevronLeft, ChevronRight } from 'lucide-react';
import { GalleryAlbum, GalleryItem, Tenant } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { playUiSound } from '@/src/lib/soundEffects';

const GalleryAlbumSlider = lazy(() =>
  import('@/src/components/tenant/GalleryAlbumSlider').then((m) => ({
    default: m.GalleryAlbumSlider,
  })),
);

interface TenantPortfolioGallerySectionProps {
  tenant: Tenant;
  portfolioItems: GalleryItem[];
  envGalleryItems: GalleryItem[];
  galleryAlbums: GalleryAlbum[];
  softThemeBtnStyle: CSSProperties;
  resolvedAccentHex: string;
  onOpenLightbox: (index: number) => void;
}

export const TenantPortfolioGallerySection = memo(function TenantPortfolioGallerySection({
  tenant,
  portfolioItems,
  envGalleryItems,
  galleryAlbums,
  softThemeBtnStyle,
  resolvedAccentHex,
  onOpenLightbox,
}: TenantPortfolioGallerySectionProps) {
  const portfolioScrollerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="space-y-8">
      {portfolioItems.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                style={softThemeBtnStyle}
              >
                <Briefcase className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
                  نمونه‌کارهای تخصصی
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  نمونه خروجی خدمات واقعی انجام‌شده در {tenant.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {toPersianDigits(portfolioItems.length)} نمونه‌کار
              </span>
              {portfolioItems.length >= 3 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="اسکرول به نمونه‌کار قبلی"
                    onClick={() => {
                      playUiSound('switch');
                      portfolioScrollerRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
                    }}
                    className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer hover:border-teal-600 transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="اسکرول به نمونه‌کار بعدی"
                    onClick={() => {
                      playUiSound('switch');
                      portfolioScrollerRef.current?.scrollBy({ left: -260, behavior: 'smooth' });
                    }}
                    className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer hover:border-teal-600 transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div
            ref={portfolioScrollerRef}
            data-swipe-ignore="true"
            className={
              portfolioItems.length >= 3
                ? 'flex items-stretch gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 kk-scrollbar-none'
                : 'grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:gap-4 items-stretch'
            }
          >
            {portfolioItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playUiSound('open');
                  onOpenLightbox(idx);
                }}
                aria-label={`مشاهده بزرگ نمونه‌کار ${item.title}`}
                className={`kk-photo-card group flex flex-col self-stretch h-full items-stretch justify-start p-0 align-top text-right rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden cursor-pointer transition-transform active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  portfolioItems.length >= 3
                    ? 'snap-start shrink-0 w-[78%] sm:w-[44%] lg:w-[42%]'
                    : 'w-full'
                }`}
              >
                <div className="relative w-full aspect-[4/3] shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <SafeImage
                    src={item.imageUrl}
                    alt={`${item.title} — نمونه‌کار ${tenant.name}`}
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    grayscaleHover
                    fallbackLabel={item.title}
                  />
                  {item.images && item.images.length > 1 && (
                    <span className="absolute top-2 right-2 rounded-full bg-slate-950/75 text-white text-[10px] font-bold px-2 py-0.5 tabular-nums backdrop-blur-xs">
                      {toPersianDigits(item.images.length)} عکس
                    </span>
                  )}
                  <span className="absolute bottom-2 left-2 rounded-full bg-slate-950/65 text-white text-[10px] font-bold px-2 py-0.5 backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-opacity">
                    {item.images && item.images.length > 1 ? 'مشاهده همه' : 'بزرگ‌نمایی'}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-start w-full text-right p-3 sm:p-4 space-y-1">
                  <div className="text-xs sm:text-sm font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                    {item.title}
                  </div>
                  {item.serviceName && (
                    <div
                      className="text-[11px] font-semibold leading-snug break-words"
                      style={{ color: resolvedAccentHex }}
                    >
                      مربوط به: {item.serviceName}
                    </div>
                  )}
                  {item.caption && (
                    <p className="text-[11px] sm:text-xs leading-5 text-slate-500 dark:text-slate-400 break-words">
                      {item.caption}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {envGalleryItems.length > 0 && (
        <Suspense fallback={<div className="h-52 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />}>
          <GalleryAlbumSlider
            albums={galleryAlbums}
            items={envGalleryItems}
            businessName={tenant.name}
            heading="گالری فضای مجموعه"
          />
        </Suspense>
      )}
    </div>
  );
});
