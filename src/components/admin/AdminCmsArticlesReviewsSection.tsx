import { memo, useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import type {
  GuideArticleRecord,
  KeyKhalieDatabase,
  SiteConfig,
} from '@/src/types/contracts';
import { DEFAULT_ARTICLE_IMAGE } from '@/src/data/landingContent';
import { sanitizeUrlSlug } from '@/src/lib/routing';
import { processCategoryUploadFile } from '@/src/lib/categoryImage';
import { toPersianDigits } from '@/src/lib/booking';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';

interface AdminCmsArticlesReviewsSectionProps {
  db: KeyKhalieDatabase;
  siteConfig: SiteConfig;
  patchSiteConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  setCmsUploadError: (msg: string | null) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
  onModerateArticleComment?: (commentId: string, action: 'approved' | 'pending' | 'delete') => void;
  onDeleteReview?: (reviewId: string) => void;
}

export const AdminCmsArticlesReviewsSection = memo(function AdminCmsArticlesReviewsSection({
  db,
  siteConfig,
  patchSiteConfig,
  setCmsUploadError,
  setConfirmDialog,
  onModerateArticleComment,
  onDeleteReview,
}: AdminCmsArticlesReviewsSectionProps) {
  const [newArtTitle, setNewArtTitle] = useState('');
  const [newArtSlug, setNewArtSlug] = useState('');
  const [newArtCategory, setNewArtCategory] = useState('مدیریت نوبت');
  const [newArtCategories, setNewArtCategories] = useState('');
  const [newArtTags, setNewArtTags] = useState('');
  const [newArtAuthor, setNewArtAuthor] = useState('تحریریه کی خالیه');
  const [newArtReadTime, setNewArtReadTime] = useState('۳ دقیقه مطالعه');
  const [newArtReadMinutes, setNewArtReadMinutes] = useState('');
  const [newArtImage, setNewArtImage] = useState('');
  const [newArtExcerpt, setNewArtExcerpt] = useState('');
  const [newArtBody, setNewArtBody] = useState('');

  return (
    <div className="space-y-6">
      {/* Add Article with Featured Image + Automatic Static Fallback */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newArtTitle.trim() || !newArtExcerpt.trim()) return;
          const parsedCats = newArtCategories
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const parsedTags = newArtTags
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const parsedReadMins = parseInt(newArtReadMinutes, 10);
          const art: GuideArticleRecord = {
            id: `guide-${Date.now()}`,
            slug: sanitizeUrlSlug(newArtSlug) || undefined,
            title: newArtTitle.trim(),
            category: newArtCategory.trim() || 'راهنما',
            categories: parsedCats.length > 0 ? parsedCats : [newArtCategory.trim() || 'راهنما'],
            tags: parsedTags.length > 0 ? parsedTags : undefined,
            authorName: newArtAuthor.trim() || undefined,
            publishedAt: new Date().toISOString().slice(0, 10),
            readTime: newArtReadTime.trim() || '۳ دقیقه مطالعه',
            readMinutes: Number.isFinite(parsedReadMins) && parsedReadMins > 0 ? parsedReadMins : undefined,
            excerpt: newArtExcerpt.trim(),
            featuredImage: newArtImage.trim() || undefined,
            paragraphs: newArtBody
              .split('\n')
              .map((p) => p.trim())
              .filter(Boolean),
            enabled: true,
          };
          if (art.paragraphs.length === 0) {
            art.paragraphs = [art.excerpt];
          }
          patchSiteConfig((prev) => ({
            ...prev,
            articles: [art, ...prev.articles],
          }));
          setNewArtTitle('');
          setNewArtSlug('');
          setNewArtCategories('');
          setNewArtTags('');
          setNewArtReadMinutes('');
          setNewArtImage('');
          setNewArtExcerpt('');
          setNewArtBody('');
        }}
        className="kk-surface rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
            افزودن مقاله جدید (سازگار با صفحه مقالات و وردپرس)
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            اگر تصویر شاخص خالی باشد، تصویر پیش‌فرض ثابت به‌صورت خودکار نمایش داده می‌شود.
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              عنوان مقاله
            </label>
            <input
              type="text"
              value={newArtTitle}
              onChange={(e) => setNewArtTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              نامک لینک مقاله (URL Slug)
            </label>
            <input
              type="text"
              dir="ltr"
              value={newArtSlug}
              onChange={(e) => setNewArtSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              نام نویسنده
            </label>
            <input
              type="text"
              value={newArtAuthor}
              onChange={(e) => setNewArtAuthor(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              دسته اصلی مقاله
            </label>
            <input
              type="text"
              value={newArtCategory}
              onChange={(e) => setNewArtCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              دسته‌های فرعی (با ویرگول انگلیسی)
            </label>
            <input
              type="text"
              value={newArtCategories}
              onChange={(e) => setNewArtCategories(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              برچسب‌های جستجو (با ویرگول انگلیسی)
            </label>
            <input
              type="text"
              value={newArtTags}
              onChange={(e) => setNewArtTags(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              متن نمایشی زمان مطالعه
            </label>
            <input
              type="text"
              value={newArtReadTime}
              onChange={(e) => setNewArtReadTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <NumericInput
            label="زمان مطالعه به دقیقه (عددی)"
            min={1}
            max={60}
            value={newArtReadMinutes}
            onValueChange={(next) => setNewArtReadMinutes(next)}
            suffix="دقیقه"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-24 aspect-[16/10] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
            <SafeImage
              src={newArtImage.trim() || DEFAULT_ARTICLE_IMAGE}
              alt="پیش‌نمایش تصویر شاخص مقاله"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-[200px] space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              نشانی تصویر شاخص مقاله
            </label>
            <input
              type="text"
              dir="ltr"
              value={newArtImage}
              onChange={(e) => setNewArtImage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-teal-600 sm:mt-4">
            <Upload className="w-3.5 h-3.5" />
            <span>آپلود تصویر شاخص</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                try {
                  const url = await processCategoryUploadFile(f);
                  setNewArtImage(url);
                } catch (err) {
                  setCmsUploadError(
                    err instanceof Error ? err.message : 'آپلود تصویر انجام نشد.',
                  );
                }
              }}
            />
          </label>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            خلاصه مقاله (نمایش در کارت لیست مقالات)
          </label>
          <input
            type="text"
            value={newArtExcerpt}
            onChange={(e) => setNewArtExcerpt(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            متن کامل مقاله (هر پاراگراف در یک خط)
          </label>
          <textarea
            rows={3}
            value={newArtBody}
            onChange={(e) => setNewArtBody(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن مقاله به کروسل</span>
        </button>
      </form>

      {/* Existing Articles List */}
      <div className="kk-surface rounded-2xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
          مقالات موجود در کروسل ({toPersianDigits(siteConfig.articles.length)})
        </h3>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {siteConfig.articles.map((art) => (
            <div
              key={art.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 aspect-[16/10] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 shrink-0">
                  <SafeImage
                    src={
                      art.featuredImage && isSafeImageSrc(art.featuredImage)
                        ? art.featuredImage
                        : DEFAULT_ARTICLE_IMAGE
                    }
                    alt={art.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 break-words">
                    {art.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {art.category} ·{' '}
                    {art.featuredImage ? 'تصویر اختصاصی' : 'تصویر پیش‌فرض ثابت'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      articles: prev.articles.map((a) =>
                        a.id === art.id ? { ...a, enabled: !a.enabled } : a,
                      ),
                    }))
                  }
                  className={`text-xs font-semibold cursor-pointer ${
                    art.enabled
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {art.enabled ? 'منتشرشده' : 'مخفی'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: 'حذف مقاله',
                      message: `آیا از حذف مقاله «${art.title}» مطمئن هستید؟`,
                      confirmLabel: 'حذف مقاله',
                      tone: 'danger',
                      onConfirm: () =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          articles: prev.articles.filter((a) => a.id !== art.id),
                        })),
                    })
                  }
                  className="text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Article Comments Moderation */}
      <div className="kk-surface rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            مدیریت دیدگاه‌های مقالات ({toPersianDigits((db.articleComments ?? []).length)})
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            دیدگاه‌های تأییدشده بلافاصله در صفحه تکی مقاله نمایش داده می‌شوند.
          </span>
        </div>
        {(db.articleComments ?? []).length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">هنوز دیدگاهی روی مقالات ثبت نشده است.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(db.articleComments ?? []).map((cm) => {
              const artTitle =
                siteConfig.articles.find((a) => a.id === cm.articleId)?.title ?? cm.articleId;
              return (
                <div
                  key={cm.id}
                  className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {cm.authorName}{' '}
                      <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        روی «{artTitle}»
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-5">
                      {cm.content}
                    </p>
                  </div>
                  {onModerateArticleComment && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onModerateArticleComment(
                            cm.id,
                            cm.status === 'approved' ? 'pending' : 'approved',
                          )
                        }
                        className={`font-semibold cursor-pointer ${
                          cm.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {cm.status === 'approved' ? 'تأییدشده' : 'در انتظار بررسی'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onModerateArticleComment(cm.id, 'delete')}
                        className="text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Business Reviews Moderation */}
      <div className="kk-surface rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            مدیریت نظرات مشتریان کسب‌وکارها ({toPersianDigits((db.reviews ?? []).length)})
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            نظرات ثبت‌شده از پروفایل شغل یا پنل مشتری
          </span>
        </div>
        {(db.reviews ?? []).length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">هنوز نظری برای کسب‌وکارها ثبت نشده است.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {(db.reviews ?? []).map((rev) => {
              const tenantName =
                db.tenants.find((t) => t.id === rev.tenantId)?.name ?? rev.tenantId;
              return (
                <div
                  key={rev.id}
                  className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {rev.customerName}{' '}
                      <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        برای «{tenantName}» · امتیاز {toPersianDigits(rev.rating)}/۵
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-5">
                      {rev.comment}
                    </p>
                  </div>
                  {onDeleteReview && (
                    <button
                      type="button"
                      onClick={() => onDeleteReview(rev.id)}
                      className="text-rose-600 dark:text-rose-400 font-semibold cursor-pointer shrink-0"
                    >
                      حذف
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Testimonials & Support Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="kk-surface rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            نظرات مدیران کسب‌وکار (نمایش در درباره ما)
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {siteConfig.testimonials.map((tm, idx) => (
              <div key={tm.id} className="py-3 first:pt-1 space-y-2">
                <div className="flex items-end justify-between gap-2">
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      نام مدیر یا کسب‌وکار
                    </label>
                    <input
                      type="text"
                      value={tm.managerName}
                      onChange={(e) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          testimonials: prev.testimonials.map((item, i) =>
                            i === idx ? { ...item, managerName: e.target.value } : item,
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        testimonials: prev.testimonials.map((item, i) =>
                          i === idx ? { ...item, enabled: !item.enabled } : item,
                        ),
                      }))
                    }
                    className={`text-xs font-semibold cursor-pointer pb-1 ${
                      tm.enabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tm.enabled ? 'نمایش' : 'مخفی'}
                  </button>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    متن نقل‌قول / تجربه مدیر
                  </label>
                  <textarea
                    rows={2}
                    value={tm.quote}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        testimonials: prev.testimonials.map((item, i) =>
                          i === idx ? { ...item, quote: e.target.value } : item,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="kk-surface rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            راه‌های ارتباطی سایت (تماس با ما و دسترسی سریع)
          </h3>
          {siteConfig.supportChannels.map((ch, idx) => (
            <div key={ch.id} className="py-3 first:pt-1 border-b border-slate-200 dark:border-slate-800 last:border-b-0 space-y-2">
              <div className="flex items-end justify-between gap-2">
                <div className="flex-1 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    عنوان کانال ارتباطی
                  </label>
                  <input
                    type="text"
                    value={ch.label}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        supportChannels: prev.supportChannels.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      supportChannels: prev.supportChannels.map((item, i) =>
                        i === idx ? { ...item, enabled: !item.enabled } : item,
                      ),
                    }))
                  }
                  className={`text-xs font-semibold cursor-pointer pb-1 ${
                    ch.enabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {ch.enabled ? 'فعال' : 'غیرفعال'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    شماره، آیدی یا لینک کانال
                  </label>
                  <input
                    type="text"
                    value={ch.value}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        supportChannels: prev.supportChannels.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    راهنمای کوتاه زیر کانال
                  </label>
                  <input
                    type="text"
                    value={ch.hint}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        supportChannels: prev.supportChannels.map((item, i) =>
                          i === idx ? { ...item, hint: e.target.value } : item,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
