import { lazy, memo, Suspense, useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  ContactMessage,
  KeyKhalieDatabase,
  SiteConfig,
} from '@/src/types/contracts';
import { createDefaultSiteConfig } from '@/src/data/landingContent';
import { toPersianDigits } from '@/src/lib/booking';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

const AdminLayoutAndThemeEditor = lazy(() =>
  import('@/src/components/admin/AdminLayoutAndThemeEditor').then((m) => ({
    default: m.AdminLayoutAndThemeEditor,
  })),
);

const AdminVisualSectionsEditor = lazy(() =>
  import('@/src/components/admin/AdminVisualSectionsEditor').then((m) => ({
    default: m.AdminVisualSectionsEditor,
  })),
);

const AdminCmsHeaderFooterSection = lazy(() =>
  import('@/src/components/admin/AdminCmsHeaderFooterSection').then((m) => ({
    default: m.AdminCmsHeaderFooterSection,
  })),
);

const AdminCmsPagesTextsSection = lazy(() =>
  import('@/src/components/admin/AdminCmsPagesTextsSection').then((m) => ({
    default: m.AdminCmsPagesTextsSection,
  })),
);

const AdminCmsArticlesReviewsSection = lazy(() =>
  import('@/src/components/admin/AdminCmsArticlesReviewsSection').then((m) => ({
    default: m.AdminCmsArticlesReviewsSection,
  })),
);

const AdminCmsCustomInboxSection = lazy(() =>
  import('@/src/components/admin/AdminCmsCustomInboxSection').then((m) => ({
    default: m.AdminCmsCustomInboxSection,
  })),
);

type CmsSubTab =
  | 'header_footer'
  | 'layout_theme'
  | 'visual_motion'
  | 'pages_texts'
  | 'articles_reviews'
  | 'custom_inbox';

interface AdminCmsTabProps {
  db: KeyKhalieDatabase;
  siteConfig: SiteConfig;
  contactMessages: ContactMessage[];
  onUpdateSiteConfig: (siteConfig: SiteConfig) => void;
  onOpenCustomPage: (slug: string) => void;
  onModerateArticleComment?: (commentId: string, action: 'approved' | 'pending' | 'delete') => void;
  onDeleteReview?: (reviewId: string) => void;
  onMarkContactMessageReviewed: (messageId: string) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const AdminCmsTab = memo(function AdminCmsTab({
  db,
  siteConfig,
  contactMessages,
  onUpdateSiteConfig,
  onOpenCustomPage,
  onModerateArticleComment,
  onDeleteReview,
  onMarkContactMessageReviewed,
  setConfirmDialog,
}: AdminCmsTabProps) {
  const [cmsSubTab, setCmsSubTab] = useState<CmsSubTab>('header_footer');
  const [cmsUploadError, setCmsUploadError] = useState<string | null>(null);

  const patchSiteConfig = useCallback(
    (updater: (prev: SiteConfig) => SiteConfig) => {
      onUpdateSiteConfig(updater(siteConfig));
    },
    [onUpdateSiteConfig, siteConfig],
  );

  return (
    <div className="space-y-6">
      <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 flex-1 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            مدیریت محتوای سایت، صفحات، مقالات و پیوند یکتا
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
            متن‌ها، لوگو و دکمه‌های هدر، فوتر، صفحات داخلی، سئو، مقالات و برگه‌های سفارشی را بدون کدنویسی تغییر دهید.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setConfirmDialog({
              title: 'بازنشانی کل متن‌های سایت',
              message: 'تمام تغییرات متنی و تنظیمات پیش‌فرض سایت بازنشانی می‌شوند. این کار قابل برگشت نیست.',
              confirmLabel: 'بازنشانی به پیش‌فرض',
              tone: 'danger',
              onConfirm: () => onUpdateSiteConfig(createDefaultSiteConfig()),
            })
          }
          className="self-start sm:self-center shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>بازنشانی متن‌ها به پیش‌فرض</span>
        </button>
      </div>

      {cmsUploadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200"
        >
          {cmsUploadError}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'header_footer', label: 'هدر و فوتر' },
            { id: 'layout_theme', label: 'چیدمان صفحه اصلی و پالت رنگی' },
            { id: 'visual_motion', label: 'تصاویر و بخش‌های متحرک' },
            { id: 'pages_texts', label: 'متون صفحات و سئو' },
            { id: 'articles_reviews', label: 'مقالات، نظرات و ارتباط' },
            {
              id: 'custom_inbox',
              label: `صفحات سفارشی و پیام‌ها (${toPersianDigits(contactMessages.length)})`,
            },
          ] as const
        ).map((sub) => (
          <button
            key={sub.id}
            type="button"
            onClick={() => setCmsSubTab(sub.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
              cmsSubTab === sub.id
                ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-400'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
            }`}
          >
            {sub.label}
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="kk-surface rounded-2xl h-40 animate-pulse" />}>
        {cmsSubTab === 'layout_theme' && (
          <AdminLayoutAndThemeEditor
            siteConfig={siteConfig}
            onUpdateSiteConfig={onUpdateSiteConfig}
          />
        )}

        {cmsSubTab === 'visual_motion' && (
          <AdminVisualSectionsEditor
            siteConfig={siteConfig}
            onUpdateSiteConfig={onUpdateSiteConfig}
          />
        )}

        {cmsSubTab === 'header_footer' && (
          <AdminCmsHeaderFooterSection
            siteConfig={siteConfig}
            patchSiteConfig={patchSiteConfig}
            setCmsUploadError={setCmsUploadError}
          />
        )}

        {cmsSubTab === 'pages_texts' && (
          <AdminCmsPagesTextsSection
            siteConfig={siteConfig}
            patchSiteConfig={patchSiteConfig}
          />
        )}

        {cmsSubTab === 'articles_reviews' && (
          <AdminCmsArticlesReviewsSection
            db={db}
            siteConfig={siteConfig}
            patchSiteConfig={patchSiteConfig}
            setCmsUploadError={setCmsUploadError}
            setConfirmDialog={setConfirmDialog}
            onModerateArticleComment={onModerateArticleComment}
            onDeleteReview={onDeleteReview}
          />
        )}

        {cmsSubTab === 'custom_inbox' && (
          <AdminCmsCustomInboxSection
            siteConfig={siteConfig}
            contactMessages={contactMessages}
            patchSiteConfig={patchSiteConfig}
            onOpenCustomPage={onOpenCustomPage}
            onMarkContactMessageReviewed={onMarkContactMessageReviewed}
            setConfirmDialog={setConfirmDialog}
          />
        )}
      </Suspense>
    </div>
  );
});
