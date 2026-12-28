import { useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Newspaper,
  X,
} from 'lucide-react';
import {
  DEFAULT_ARTICLE_IMAGE,
  GUIDE_ARTICLES,
  GuideArticle,
} from '@/src/data/landingContent';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { SafeImage } from './SafeImage';
import { toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  formatReadTime,
  getArticleCategories,
  getArticleTags,
  resolveArticleSlug,
} from '@/src/lib/articles';

interface GuidesSectionProps {
  articles?: GuideArticle[];
  title?: string;
  subtitle?: string;
  onOpenArticle?: (slug: string) => void;
  onViewAllArticles?: () => void;
}

/**
 * Horizontal SEO Articles & Guides Carousel with automatic fallback featured image.
 */
export function GuidesSection({
  articles,
  title,
  subtitle,
  onOpenArticle,
  onViewAllArticles,
}: GuidesSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const visibleArticles = (articles ?? GUIDE_ARTICLES).filter((a) => a.enabled);
  const [selected, setSelected] = useState<GuideArticle | null>(null);

  if (visibleArticles.length === 0) return null;

  const resolveImage = (img?: string) => (img && img.trim() ? img.trim() : DEFAULT_ARTICLE_IMAGE);

  const openArticleCard = (article: GuideArticle) => {
    if (onOpenArticle) {
      onOpenArticle(resolveArticleSlug(article));
      return;
    }
    playUiSound('open');
    setSelected(article);
  };

  const scrollTrack = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.min(360, Math.max(260, el.clientWidth * 0.72));
    // In RTL horizontal scroll, negative scrolls forward (leftward), positive scrolls backward (rightward)
    el.scrollBy({
      left: direction === 'next' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="kk-guides"
      aria-labelledby="kk-guides-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4"
    >
      <div className="kk-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5">
          <Newspaper className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-1 sm:mt-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <h2
              id="kk-guides-heading"
              className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50"
            >
              {title || 'راهنما و مقالات کاربردی'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {subtitle || 'مطالب کوتاه و عملی برای مدیریت بهتر زمان و رشد رزرو آنلاین کسب‌وکارها'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0">
          {onViewAllArticles && (
            <button
              type="button"
              onClick={onViewAllArticles}
              className="inline-flex items-center gap-1 rounded-xl border border-teal-700/40 dark:border-blue-400/40 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <span>همه مقالات ({toPersianDigits(visibleArticles.length)})</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollTrack('prev')}
            aria-label="مقاله قبلی"
            className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack('next')}
            aria-label="مقاله بعدی"
            className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Carousel */}
      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto kk-scrollbar-none snap-x snap-mandatory pb-2 -mx-1 px-1"
      >
        {visibleArticles.map((article) => {
          const imgSrc = resolveImage(article.featuredImage);
          const artCats = getArticleCategories(article);
          const artTags = getArticleTags(article);
          return (
            <article
              key={article.id}
              className="kk-card-interactive group shrink-0 snap-start w-[82vw] sm:w-[320px] md:w-[345px] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-teal-700/55 dark:hover:border-teal-400/55"
            >
              <div>
                {/* 16:9 Featured Image with automatic static fallback */}
                <button
                  type="button"
                  onClick={() => openArticleCard(article)}
                  className="block w-full text-right cursor-pointer"
                  aria-label={`مطالعه مقاله ${article.title}`}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800 border-b border-slate-300/70 dark:border-slate-700/75">
                    <SafeImage
                      src={imgSrc}
                      alt={article.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallbackLabel={artCats[0] ?? article.category}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-white/20 text-[11px] font-bold text-white">
                        <BookOpen className="w-3 h-3 text-teal-300" />
                        <span>{artCats[0] ?? article.category}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/75 text-[10px] font-semibold text-slate-100 whitespace-nowrap tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>{formatReadTime(article)}</span>
                      </span>
                    </div>
                  </div>
                </button>

                <div className="p-4 sm:p-5 space-y-2">
                  <h3 className="text-sm sm:text-[15px] font-bold leading-7 text-slate-900 dark:text-slate-50 break-words">
                    <button
                      type="button"
                      onClick={() => openArticleCard(article)}
                      className="text-right hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer break-words"
                    >
                      {article.title}
                    </button>
                  </h3>
                  <p className="text-xs leading-6 text-slate-600 dark:text-slate-300 break-words">
                    {article.excerpt}
                  </p>
                  {artTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {artTags.slice(0, 2).map((t) => (
                        <span
                          key={t}
                          className="text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                <button
                  type="button"
                  onClick={() => openArticleCard(article)}
                  className={`w-full rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs font-bold cursor-pointer transition-colors ${TOPIC_STYLES.teal.softBox}`}
                >
                  <span>مطالعه مقاله</span>
                  <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selected && (
        <div
          className="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kk-guide-modal-title"
          onClick={() => {
            playUiSound('close');
            setSelected(null);
          }}
        >
          <div
            className="relative kk-modal-pop kk-surface-elevated kk-popup-halo kk-popup-inner-stagger w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 overflow-hidden max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <span aria-hidden="true" className="kk-popup-aura-ring" />
            <div className="relative h-48 sm:h-56 w-full shrink-0 bg-slate-200 dark:bg-slate-800 border-b border-slate-300/70 dark:border-slate-700">
              <SafeImage
                src={resolveImage(selected.featuredImage)}
                alt={selected.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  playUiSound('close');
                  setSelected(null);
                }}
                aria-label="بستن مقاله"
                className="absolute top-3 left-3 w-9 h-9 rounded-xl bg-slate-950/75 text-white border border-white/25 inline-flex items-center justify-center hover:bg-slate-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-4 overflow-y-auto">
              <div className="space-y-2 border-b border-slate-300/70 dark:border-slate-700 pb-4">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${TOPIC_STYLES.teal.numberBox}`}>
                  <span>{selected.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatReadTime(selected)}</span>
                </div>
                <h3
                  id="kk-guide-modal-title"
                  className="text-lg font-extrabold leading-snug text-slate-900 dark:text-slate-50"
                >
                  {selected.title}
                </h3>
              </div>

              <div className="space-y-3 text-sm leading-8 text-slate-700 dark:text-slate-300 kk-prose-justify">
                {selected.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-300/70 dark:border-slate-700 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className={`rounded-xl px-5 py-2 text-xs font-bold cursor-pointer ${TOPIC_STYLES.teal.solidBg}`}
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
