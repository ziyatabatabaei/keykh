import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Clock,
  Newspaper,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { GuideArticleRecord } from '@/src/types/contracts';
import { DEFAULT_ARTICLE_IMAGE } from '@/src/data/landingContent';
import {
  formatReadTime,
  getAllArticleCategories,
  getAllArticleTags,
  getArticleCategories,
  getArticleTags,
  resolveArticleSlug,
} from '@/src/lib/articles';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { BreadcrumbTrail } from '@/src/components/BreadcrumbTrail';

interface ArticlesViewProps {
  articles: GuideArticleRecord[];
  initialCategory?: string;
  onOpenArticle: (slug: string) => void;
  onSelectCategory?: (category: string | undefined) => void;
  onGoHome?: () => void;
}

export function ArticlesView({
  articles,
  initialCategory,
  onOpenArticle,
  onSelectCategory,
  onGoHome,
}: ArticlesViewProps) {
  const published = useMemo(() => articles.filter((a) => a.enabled), [articles]);
  const categories = useMemo(() => getAllArticleCategories(published), [published]);
  const tags = useMemo(() => getAllArticleTags(published), [published]);

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory ?? 'all');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((article) => {
      const artCats = getArticleCategories(article);
      const artTags = getArticleTags(article);
      if (activeCategory !== 'all' && !artCats.includes(activeCategory)) return false;
      if (activeTag !== 'all' && !artTags.includes(activeTag)) return false;
      if (q) {
        const hay = [article.title, article.excerpt, ...artCats, ...artTags]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeCategory, activeTag, published, query]);

  const resolveImage = (img?: string) =>
    img && isSafeImageSrc(img) ? img.trim() : DEFAULT_ARTICLE_IMAGE;

  const handleCategoryPick = (cat: string) => {
    setActiveCategory(cat);
    onSelectCategory?.(cat === 'all' ? undefined : cat);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 space-y-8">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: onGoHome },
          ...(activeCategory !== 'all'
            ? [
                { label: 'مقالات', href: '/articles', onClick: () => handleCategoryPick('all') },
                { label: activeCategory },
              ]
            : [{ label: 'مقالات و راهنما' }]),
        ]}
      />

      {/* Page Intro */}
      <section className="kk-surface rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400">
            <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مجله و راهنمای کی خالیه</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-tight">
            مقالات و راهنماهای کاربردی
          </h1>
          <p className="text-sm leading-7 text-slate-600 dark:text-slate-300 kk-prose-justify">
            آموزش‌های کوتاه و عملی برای مدیریت بهتر زمان، رشد رزرو آنلاین، چیدمان کافه و رستوران و تجربه حرفه‌ای مشتریان.
          </p>
        </div>

        <div className="w-full lg:w-80 relative shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در عنوان، دسته یا برچسب..."
            aria-label="جستجو در مقالات"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-10 pl-9 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="پاک کردن جستجو"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Taxonomy Filter Bar: Categories + Tags */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto kk-scrollbar-none pb-1">
          <button
            type="button"
            onClick={() => handleCategoryPick('all')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
              activeCategory === 'all'
                ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-700 dark:border-teal-500'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60'
            }`}
          >
            همه دسته‌ها ({toPersianDigits(published.length)})
          </button>
          {categories.map((cat) => {
            const count = published.filter((a) => getArticleCategories(a).includes(cat)).length;
            const selected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryPick(cat)}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  selected
                    ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-700 dark:border-teal-500'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-teal-400/60'
                }`}
              >
                {cat} ({toPersianDigits(count)})
              </button>
            );
          })}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>برچسب‌ها:</span>
            </span>
            {activeTag !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTag('all')}
                className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
              >
                حذف فیلتر
              </button>
            )}
            {tags.map((tag) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(selected ? 'all' : tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950'
                      : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <div className="kk-surface rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            مقاله‌ای با این فیلتر پیدا نشد.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setActiveTag('all');
              setQuery('');
              onSelectCategory?.(undefined);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
          >
            نمایش همه مقالات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {filtered.map((article, idx) => {
            const slug = resolveArticleSlug(article);
            const artCats = getArticleCategories(article);
            const artTags = getArticleTags(article);
            return (
              <article
                key={article.id}
                className="kk-card-interactive group rounded-2xl overflow-hidden flex flex-row sm:flex-col justify-between hover:border-teal-700/55 dark:hover:border-teal-400/55"
              >
                <div className="flex flex-row sm:flex-col w-full min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(slug)}
                    className="block w-28 sm:w-full shrink-0 text-right cursor-pointer self-stretch sm:self-auto"
                    aria-label={`مطالعه مقاله ${article.title}`}
                  >
                    <div className="relative h-full min-h-[112px] sm:h-auto sm:aspect-[16/9] w-full overflow-hidden bg-slate-200 dark:bg-slate-800 border-l sm:border-l-0 sm:border-b border-slate-300/70 dark:border-slate-700/75">
                      <SafeImage
                        src={resolveImage(article.featuredImage)}
                        alt={article.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        fallbackLabel={artCats[0] ?? 'مقاله'}
                        priority={idx < 3}
                      />
                      <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />
                      <div className="hidden sm:flex absolute bottom-2.5 right-3 left-3 items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-white/20 text-[11px] font-bold text-white">
                          <BookOpen className="w-3 h-3 text-teal-300" aria-hidden="true" />
                          <span>{artCats[0] ?? article.category}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/75 text-[10px] font-semibold text-slate-100 whitespace-nowrap tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>{formatReadTime(article)}</span>
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex-1 min-w-0 p-3.5 sm:p-5 flex flex-col justify-between gap-2 sm:gap-2.5">
                    <div className="space-y-1.5 sm:space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="sm:hidden font-bold text-teal-700 dark:text-teal-400">
                          {artCats[0] ?? article.category}
                        </span>
                        <span className="sm:hidden" aria-hidden="true">·</span>
                        <span className="sm:hidden inline-flex items-center gap-0.5 tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>{formatReadTime(article)}</span>
                        </span>
                        {article.publishedAt && (
                          <span className="hidden sm:inline-flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" aria-hidden="true" />
                            <span>{formatJalaliDate(article.publishedAt.slice(0, 10))}</span>
                          </span>
                        )}
                        {article.authorName && (
                          <span className="hidden sm:inline">{article.authorName}</span>
                        )}
                      </div>

                      <h2 className="text-[13.5px] sm:text-base font-extrabold leading-5 sm:leading-7 text-slate-900 dark:text-slate-50 line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(slug)}
                          className="text-right hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer"
                        >
                          {article.title}
                        </button>
                      </h2>

                      <p className="text-[11.5px] sm:text-xs leading-5 sm:leading-6 text-slate-600 dark:text-slate-300 line-clamp-2 sm:line-clamp-3">
                        {article.excerpt}
                      </p>

                      {(artCats.length > 1 || artTags.length > 0) && (
                        <div className="hidden sm:flex flex-wrap items-center gap-1.5 pt-1">
                          {artCats.slice(1).map((c) => (
                            <span
                              key={c}
                              className="text-[10.5px] font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-md"
                            >
                              {c}
                            </span>
                          ))}
                          {artTags.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex sm:hidden items-center justify-between gap-2 pt-1 text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {article.publishedAt ? formatJalaliDate(article.publishedAt.slice(0, 10)) : article.authorName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(slug)}
                        className="inline-flex items-center gap-1 shrink-0 cursor-pointer hover:underline"
                      >
                        <span>مطالعه</span>
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="hidden sm:block px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(slug)}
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
      )}
    </div>
  );
}
