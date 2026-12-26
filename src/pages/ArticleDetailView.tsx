import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  MessageSquare,
  Send,
  Share2,
  Tag,
  UserRound,
} from 'lucide-react';
import { ArticleComment, GuideArticleRecord, User } from '@/src/types/contracts';
import { DEFAULT_ARTICLE_IMAGE } from '@/src/data/landingContent';
import {
  estimateReadMinutes,
  formatReadTime,
  getArticleCategories,
  getArticleTags,
  getRelatedArticles,
  resolveArticleSlug,
} from '@/src/lib/articles';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { BreadcrumbTrail } from '@/src/components/BreadcrumbTrail';

interface ArticleDetailViewProps {
  articles: GuideArticleRecord[];
  articleSlug: string;
  comments: ArticleComment[];
  currentUser: User | null;
  onBackToArticles: (category?: string) => void;
  onGoHome?: () => void;
  onOpenArticle: (slug: string) => void;
  onAddComment: (payload: {
    articleId: string;
    authorName: string;
    content: string;
  }) => boolean;
}

export function ArticleDetailView({
  articles,
  articleSlug,
  comments,
  currentUser,
  onBackToArticles,
  onGoHome,
  onOpenArticle,
  onAddComment,
}: ArticleDetailViewProps) {
  const articleRef = useRef<HTMLElement>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  const [authorName, setAuthorName] = useState(currentUser?.name ?? '');
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);

  useEffect(() => {
    if (currentUser?.name && !authorName) {
      setAuthorName(currentUser.name);
    }
  }, [authorName, currentUser?.name]);

  const article = useMemo(
    () => articles.find((a) => resolveArticleSlug(a) === articleSlug),
    [articleSlug, articles],
  );

  // Sleek minimal GPU-only reading progress bar tracking article scroll
  useEffect(() => {
    const updateProgress = () => {
      const el = articleRef.current;
      if (!el) {
        setReadProgress(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 1;
      const totalScrollable = Math.max(1, el.offsetHeight - viewportH * 0.55);
      const scrolled = Math.max(0, -rect.top + 88);
      const ratio = Math.max(0, Math.min(1, scrolled / totalScrollable));
      setReadProgress(ratio);
    };

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        updateProgress();
        raf = 0;
      });
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [article?.id]);

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          مقاله مورد نظر پیدا نشد
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          ممکن است آدرس مقاله تغییر کرده یا مقاله از حالت انتشار خارج شده باشد.
        </p>
        <button
          type="button"
          onClick={() => onBackToArticles()}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به فهرست مقالات</span>
        </button>
      </div>
    );
  }

  const artCats = getArticleCategories(article);
  const artTags = getArticleTags(article);
  const readMinutes = estimateReadMinutes(article);
  const remainingMinutes = Math.max(1, Math.ceil(readMinutes * (1 - readProgress)));
  const related = getRelatedArticles(articles, article, 3);
  const approvedComments = comments.filter(
    (c) => c.articleId === article.id && c.status === 'approved',
  );
  const coverSrc =
    article.featuredImage && isSafeImageSrc(article.featuredImage)
      ? article.featuredImage
      : DEFAULT_ARTICLE_IMAGE;

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to copy
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2000);
      } catch {
        // Ignore clipboard failure
      }
    }
  };

  const handleSubmitComment = (e: FormEvent) => {
    e.preventDefault();
    setCommentError('');
    setCommentSuccess(false);
    const nameClean = (currentUser?.name ?? authorName).trim();
    const contentClean = commentText.trim();
    if (nameClean.length < 2) {
      setCommentError('لطفاً نام خود را وارد کنید.');
      return;
    }
    if (contentClean.length < 4) {
      setCommentError('متن دیدگاه باید حداقل ۴ کاراکتر باشد.');
      return;
    }
    const ok = onAddComment({
      articleId: article.id,
      authorName: nameClean,
      content: contentClean,
    });
    if (ok) {
      setCommentText('');
      setCommentSuccess(true);
    }
  };

  return (
    <div className="relative pb-24">
      {/* Sleek Minimal Reading Progress Bar (sticky just under navbar) */}
      <div
        aria-hidden="true"
        className="sticky top-[64px] sm:top-[68px] z-30 h-[3px] w-full bg-slate-200/70 dark:bg-slate-800/80 overflow-hidden"
      >
        <div
          className="h-full w-full bg-teal-700 dark:bg-blue-400 origin-right transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-10">
        <BreadcrumbTrail
          items={[
            { label: 'خانه', href: '/', onClick: onGoHome },
            { label: 'مقالات', href: '/articles', onClick: () => onBackToArticles() },
            ...(artCats[0]
              ? [
                  {
                    label: artCats[0],
                    href: `/articles/${encodeURIComponent(artCats[0])}`,
                    onClick: () => onBackToArticles(artCats[0]),
                  },
                ]
              : []),
            { label: article.title },
          ]}
        />

        {/* Top Navigation & Progress Meta */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onBackToArticles()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به مقالات</span>
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>
                {readProgress > 0.08 && readProgress < 0.98
                  ? `${toPersianDigits(remainingMinutes)} دقیقه باقی‌مانده`
                  : formatReadTime(article)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-700/60 dark:hover:border-blue-400/60 cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>لینک کپی شد</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>اشتراک‌گذاری</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Article Container */}
        <article ref={articleRef} className="space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {artCats.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onBackToArticles(cat)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${TOPIC_STYLES.teal.numberBox}`}
                >
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>{cat}</span>
                </button>
              ))}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-slate-50 leading-[1.4]">
              {article.title}
            </h1>

            <p className="text-sm sm:text-base leading-8 text-slate-600 dark:text-slate-300 kk-prose-justify">
              {article.excerpt}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{article.authorName || 'تحریریه کی خالیه'}</span>
              </span>
              {article.publishedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatJalaliDate(article.publishedAt.slice(0, 10))}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{formatReadTime(article)}</span>
              </span>
            </div>
          </div>

          {/* Featured Image */}
          <div className="kk-surface rounded-2xl overflow-hidden aspect-[16/9] bg-slate-200 dark:bg-slate-800">
            <SafeImage
              src={coverSrc}
              alt={article.title}
              className="w-full h-full object-cover"
              priority
            />
          </div>

          {/* Body Content */}
          <div className="kk-surface rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-5 text-[15px] sm:text-base leading-9 text-slate-800 dark:text-slate-200 kk-prose-justify">
              {article.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Taxonomy Tags + Share Footer */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              {artTags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  {artTags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedShare ? 'کپی شد' : 'اشتراک‌گذاری مقاله'}</span>
              </button>
            </div>
          </div>
        </article>

        {/* Comments Section */}
        <section id="article-comments" className="kk-surface rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                دیدگاه‌ها ({toPersianDigits(approvedComments.length)})
              </h2>
            </div>
          </div>

          <form onSubmit={handleSubmitComment} className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
            {!currentUser && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  نام شما
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="مثلاً علی رضایی"
                  className="w-full sm:max-w-xs min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                دیدگاه یا سوال شما درباره این مقاله
              </label>
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="تجربه یا سوال خودتان را بنویسید..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            {commentError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{commentError}</p>
            )}
            {commentSuccess && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                دیدگاه شما با موفقیت ثبت شد.
              </p>
            )}

            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ثبت دیدگاه</span>
            </button>
          </form>

          {approvedComments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هنوز دیدگاهی ثبت نشده است. اولین نفر باشید!
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {approvedComments.map((c) => (
                <div key={c.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {c.authorName}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {formatJalaliDate(c.createdAt.slice(0, 10))}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300">
                    {c.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
              مقالات مرتبط
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((rel) => {
                const relSlug = resolveArticleSlug(rel);
                const relImg =
                  rel.featuredImage && isSafeImageSrc(rel.featuredImage)
                    ? rel.featuredImage
                    : DEFAULT_ARTICLE_IMAGE;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onOpenArticle(relSlug)}
                    className="kk-card-interactive group rounded-2xl overflow-hidden text-right flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="aspect-[16/9] overflow-hidden bg-slate-200 dark:bg-slate-800">
                        <SafeImage
                          src={relImg}
                          alt={rel.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                          {rel.category} · {formatReadTime(rel)}
                        </div>
                        <h3 className="text-sm font-bold leading-6 text-slate-900 dark:text-slate-50 line-clamp-2">
                          {rel.title}
                        </h3>
                      </div>
                    </div>
                    <div className="px-4 pb-4 inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400">
                      <span>مطالعه</span>
                      <ArrowLeft className="w-3.5 h-3.5 kk-arrow-glide" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
