import { lazy, Suspense, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  ContactMessage,
  CustomPage,
  GuideArticleRecord,
  HeaderCtaAction,
  KeyKhalieDatabase,
  SiteConfig,
} from '@/src/types/contracts';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  createDefaultSiteConfig,
  DEFAULT_ARTICLE_IMAGE,
} from '@/src/data/landingContent';
import { sanitizeUrlSlug } from '@/src/lib/routing';
import { processCategoryUploadFile } from '@/src/lib/categoryImage';
import { isSafeImageSrc, SafeImage } from '@/src/components/SafeImage';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { ConfirmDialogState } from '@/src/components/ConfirmDialog';
import { SmartSelect } from '@/src/components/SmartSelectField';
import { NumericInput } from '@/src/components/ValidatedInputs';

const AdminLayoutAndThemeEditor = lazy(() =>
  import('@/src/components/AdminLayoutAndThemeEditor').then((m) => ({
    default: m.AdminLayoutAndThemeEditor,
  })),
);

type CmsSubTab =
  | 'header_footer'
  | 'layout_theme'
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

export function AdminCmsTab({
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

  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageSubtitle, setNewPageSubtitle] = useState('');
  const [newPageMetaDesc, setNewPageMetaDesc] = useState('');
  const [newPageSectionHeading, setNewPageSectionHeading] = useState('');
  const [newPageSectionBody, setNewPageSectionBody] = useState('');
  const [newPageShowInHeader, setNewPageShowInHeader] = useState(true);

  const patchSiteConfig = (updater: (prev: SiteConfig) => SiteConfig) => {
    onUpdateSiteConfig(updater(siteConfig));
  };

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

      {cmsSubTab === 'layout_theme' && (
        <Suspense fallback={<div className="kk-surface rounded-2xl h-40 animate-pulse" />}>
          <AdminLayoutAndThemeEditor
            siteConfig={siteConfig}
            onUpdateSiteConfig={onUpdateSiteConfig}
          />
        </Suspense>
      )}

      {cmsSubTab === 'header_footer' && (
        <div className="space-y-6">
          {/* Header Editor */}
          <div className="kk-surface rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              شخصی‌سازی هدر و لوگو سایت
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  بخش اول نام برند
                </label>
                <input
                  type="text"
                  value={siteConfig.header.brandFirst}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, brandFirst: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  بخش دوم نام برند (رنگی)
                </label>
                <input
                  type="text"
                  value={siteConfig.header.brandSecond}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, brandSecond: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  متن دکمه اصلی هدر
                </label>
                <input
                  type="text"
                  value={siteConfig.header.primaryCtaLabel}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, primaryCtaLabel: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  متن دکمه ورود
                </label>
                <input
                  type="text"
                  value={siteConfig.header.loginCtaLabel}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, loginCtaLabel: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-end">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  شعار یا زیرعنوان کنار لوگو
                </label>
                <input
                  type="text"
                  value={siteConfig.header.brandTagline ?? ''}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, brandTagline: e.target.value },
                    }))
                  }
                  placeholder="مثلاً: نوبت‌دهی آنلاین کسب‌وکارها"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  متن دکمه پنل (پس از ورود کاربر)
                </label>
                <input
                  type="text"
                  value={siteConfig.header.panelCtaLabel ?? ''}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, panelCtaLabel: e.target.value },
                    }))
                  }
                  placeholder="مثلاً: ورود به پنل"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  متن دکمه ثانویه هدر
                </label>
                <input
                  type="text"
                  value={siteConfig.header.secondaryCtaLabel ?? ''}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, secondaryCtaLabel: e.target.value },
                    }))
                  }
                  placeholder="مثلاً: مشاهده تعرفه‌ها"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={siteConfig.header.showSecondaryCta !== false}
                onChange={(e) =>
                  patchSiteConfig((prev) => ({
                    ...prev,
                    header: { ...prev.header, showSecondaryCta: e.target.checked },
                  }))
                }
                className="accent-teal-600 w-4 h-4"
              />
              <span>نمایش دکمه ثانویه در هدر دسکتاپ</span>
            </label>

            {/* Editable Header CTA Destinations */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  لینک مقصد دکمه‌های هدر
                </h3>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  مشخص کنید کلیک روی دکمه اصلی و ثانویه هدر در دسکتاپ و موبایل کاربر را به چه صفحه‌ای، بخشی از صفحه اصلی یا لینک خارجی هدایت کند.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:divide-x md:divide-x-reverse md:divide-slate-200 dark:md:divide-slate-800">
                <div className="space-y-2.5 md:pl-4">
                  <div className="text-xs font-bold text-teal-700 dark:text-blue-400">
                    مقصد دکمه اصلی هدر («{siteConfig.header.primaryCtaLabel || 'دکمه اصلی'}»)
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                      نوع عملکرد دکمه اصلی
                    </label>
                    <SmartSelect
                      value={siteConfig.header.primaryCtaAction ?? 'view'}
                      title="نوع عملکرد دکمه اصلی هدر"
                      onChange={(val) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          header: {
                            ...prev.header,
                            primaryCtaAction: val as HeaderCtaAction,
                          },
                        }))
                      }
                      options={[
                        { value: 'view', label: 'بازکردن صفحه داخلی سایت' },
                        { value: 'scroll_directory', label: 'اسکرول به لیست کسب‌وکارها' },
                        { value: 'scroll_section', label: 'اسکرول به بخش دلخواه صفحه اصلی' },
                        { value: 'custom_page', label: 'بازکردن برگه سفارشی' },
                        { value: 'external_url', label: 'لینک خارجی (https://...)' },
                      ]}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                      مقصد یا آدرس دکمه اصلی
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={siteConfig.header.primaryCtaTarget ?? ''}
                      onChange={(e) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          header: { ...prev.header, primaryCtaTarget: e.target.value },
                        }))
                      }
                      placeholder="businesses | plans | articles | register-business | https://..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      مثال صفحه داخلی: <span className="font-mono-num">businesses</span>، <span className="font-mono-num">plans</span>، <span className="font-mono-num">articles</span>، <span className="font-mono-num">about</span>، <span className="font-mono-num">contact</span> یا <span className="font-mono-num">register-business</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 md:pr-4 pt-4 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-teal-700 dark:text-blue-400">
                    مقصد دکمه ثانویه هدر («{siteConfig.header.secondaryCtaLabel || 'ثبت کسب‌وکار'}»)
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                      نوع عملکرد دکمه ثانویه
                    </label>
                    <SmartSelect
                      value={siteConfig.header.secondaryCtaAction ?? 'view'}
                      title="نوع عملکرد دکمه ثانویه هدر"
                      onChange={(val) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          header: {
                            ...prev.header,
                            secondaryCtaAction: val as HeaderCtaAction,
                          },
                        }))
                      }
                      options={[
                        { value: 'view', label: 'بازکردن صفحه داخلی سایت' },
                        { value: 'scroll_directory', label: 'اسکرول به لیست کسب‌وکارها' },
                        { value: 'scroll_section', label: 'اسکرول به بخش دلخواه صفحه اصلی' },
                        { value: 'custom_page', label: 'بازکردن برگه سفارشی' },
                        { value: 'external_url', label: 'لینک خارجی (https://...)' },
                      ]}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
                      مقصد یا آدرس دکمه ثانویه
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={siteConfig.header.secondaryCtaTarget ?? ''}
                      onChange={(e) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          header: { ...prev.header, secondaryCtaTarget: e.target.value },
                        }))
                      }
                      placeholder="register-business | plans | contact | https://..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      مثال: <span className="font-mono-num">register-business</span> برای ثبت کسب‌وکار جدید یا آدرس کامل خارجی مانند <span className="font-mono-num">https://example.com</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              {siteConfig.header.brandLogoImage &&
                isSafeImageSrc(siteConfig.header.brandLogoImage) && (
                  <img
                    src={siteConfig.header.brandLogoImage}
                    alt="لوگوی سفارشی هدر"
                    className="w-10 h-10 rounded-xl object-cover border border-slate-300 dark:border-slate-700"
                  />
                )}
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold cursor-pointer hover:border-teal-600">
                <Upload className="w-3.5 h-3.5" />
                <span>آپلود تصویر لوگوی هدر</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setCmsUploadError(null);
                    try {
                      const url = await processCategoryUploadFile(f);
                      patchSiteConfig((prev) => ({
                        ...prev,
                        header: { ...prev.header, brandLogoImage: url },
                      }));
                    } catch (err) {
                      setCmsUploadError(
                        err instanceof Error ? err.message : 'آپلود لوگو انجام نشد.',
                      );
                    }
                  }}
                />
              </label>
              {siteConfig.header.brandLogoImage && (
                <button
                  type="button"
                  onClick={() =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      header: { ...prev.header, brandLogoImage: undefined },
                    }))
                  }
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  بازگشت به لوگوتایپ متنی
                </button>
              )}
            </div>
          </div>

          {/* Footer Editor */}
          <div className="kk-surface rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              تنظیمات کامل فوتر (ستون‌ها و متن‌ها)
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  برچسب ستون درباره ما
                </label>
                <input
                  type="text"
                  value={siteConfig.footer.aboutTitle}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, aboutTitle: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  تیتر ستون درباره ما
                </label>
                <input
                  type="text"
                  value={siteConfig.footer.aboutHeading}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, aboutHeading: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                توضیحات درباره ما در فوتر
              </label>
              <textarea
                rows={2}
                value={siteConfig.footer.aboutDescription}
                onChange={(e) =>
                  patchSiteConfig((prev) => ({
                    ...prev,
                    footer: { ...prev.footer, aboutDescription: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  یادداشت پایین کارت درباره ما
                </label>
                <input
                  type="text"
                  value={siteConfig.footer.aboutNote}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, aboutNote: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  متن کپی‌رایت پایین فوتر
                </label>
                <input
                  type="text"
                  value={siteConfig.footer.bottomTagline}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      footer: { ...prev.footer, bottomTagline: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Footer Service Lists */}
            {(
              [
                {
                  key: 'customerServices' as const,
                  titleKey: 'customerServicesTitle' as const,
                  heading: 'لینک‌های خدمات مشتریان',
                },
                {
                  key: 'managerServices' as const,
                  titleKey: 'managerServicesTitle' as const,
                  heading: 'لینک‌های خدمات مدیران کسب‌وکار',
                },
              ] as const
            ).map((col) => (
              <div key={col.key} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {col.heading}
                  </span>
                  <input
                    type="text"
                    value={siteConfig.footer[col.titleKey]}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        footer: { ...prev.footer, [col.titleKey]: e.target.value },
                      }))
                    }
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-bold"
                  />
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {siteConfig.footer[col.key].map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center py-2.5"
                    >
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              [col.key]: prev.footer[col.key].map((it, i) =>
                                i === idx ? { ...it, enabled: e.target.checked } : it,
                              ),
                            },
                          }))
                        }
                        className="accent-teal-600 sm:col-span-1 justify-self-center"
                      />
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              [col.key]: prev.footer[col.key].map((it, i) =>
                                i === idx ? { ...it, label: e.target.value } : it,
                              ),
                            },
                          }))
                        }
                        className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            footer: {
                              ...prev.footer,
                              [col.key]: prev.footer[col.key].map((it, i) =>
                                i === idx ? { ...it, description: e.target.value } : it,
                              ),
                            },
                          }))
                        }
                        className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                      <div className="sm:col-span-2">
                        <SmartSelect
                          compact
                          searchable
                          value={item.action}
                          title={`مقصد لینک «${item.label}»`}
                          onChange={(val) =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              footer: {
                                ...prev.footer,
                                [col.key]: prev.footer[col.key].map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        action: val as typeof item.action,
                                      }
                                    : it,
                                ),
                              },
                            }))
                          }
                          options={[
                            { value: 'map', label: 'نقشه' },
                            { value: 'businesses', label: 'کسب‌وکارها' },
                            { value: 'street', label: 'خیابان' },
                            { value: 'register-business', label: 'ثبت کسب‌وکار' },
                            { value: 'plans', label: 'پلن‌ها' },
                            { value: 'about', label: 'درباره ما' },
                            { value: 'contact', label: 'تماس با ما' },
                            { value: 'ticket', label: 'تیکت' },
                            { value: 'faq', label: 'سوالات' },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {cmsSubTab === 'pages_texts' && (
        <div className="space-y-6">
          {/* Home Texts */}
          <div className="kk-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              متون صفحه اصلی (هیرو و عنوان بخش‌ها)
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
              {(
                [
                  ['heroKickerPrefix', 'تیتر بالای هیرو'],
                  ['heroTitleLine1', 'عنوان خط اول هیرو'],
                  ['heroTitleAccent', 'عنوان رنگی هیرو'],
                  ['heroPrimaryBtn', 'دکمه اصلی هیرو'],
                  ['heroSecondaryBtn', 'دکمه دوم هیرو'],
                  ['mapSectionTitle', 'عنوان بخش نقشه'],
                  ['stepsTitle', 'عنوان ۴ قدم'],
                  ['featuresTitle', 'عنوان ویژگی‌ها'],
                  ['showcaseTitle', 'عنوان نمونه صفحات'],
                  ['guidesTitle', 'عنوان بخش مقالات'],
                  ['faqTitle', 'عنوان سوالات پرتکرار'],
                  ['finalCtaTitle', 'عنوان باکس پایانی'],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={siteConfig.home[field]}
                    onChange={(e) =>
                      patchSiteConfig((prev) => ({
                        ...prev,
                        home: { ...prev.home, [field]: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                توضیح زیرعنوان هیرو
              </label>
              <textarea
                rows={2}
                value={siteConfig.home.heroSubtitle}
                onChange={(e) =>
                  patchSiteConfig((prev) => ({
                    ...prev,
                    home: { ...prev.home, heroSubtitle: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* About & Contact Page Texts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="kk-surface rounded-2xl p-6 space-y-3.5">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                متون صفحه «درباره ما»
              </h2>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  تیتر اصلی صفحه درباره ما
                </label>
                <input
                  type="text"
                  value={siteConfig.aboutPage.title}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, title: e.target.value },
                    }))
                  }
                  placeholder="عنوان صفحه درباره ما"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  متن معرفی کوتاه زیر تیتر
                </label>
                <textarea
                  rows={2}
                  value={siteConfig.aboutPage.lead}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, lead: e.target.value },
                    }))
                  }
                  placeholder="مقدمه اصلی"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  عنوان بخش داستان کی‌خالیه
                </label>
                <input
                  type="text"
                  value={siteConfig.aboutPage.storyHeading}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      aboutPage: { ...prev.aboutPage, storyHeading: e.target.value },
                    }))
                  }
                  placeholder="تیتر داستان"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  پاراگراف‌های داستان (هر خط یک پاراگراف)
                </label>
                <textarea
                  rows={3}
                  value={siteConfig.aboutPage.storyParagraphs.join('\n')}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      aboutPage: {
                        ...prev.aboutPage,
                        storyParagraphs: e.target.value.split('\n').filter(Boolean),
                      },
                    }))
                  }
                  placeholder="پاراگراف‌های داستان (هر خط یک پاراگراف)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="kk-surface rounded-2xl p-6 space-y-3.5">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                متون صفحه «تماس با ما»
              </h2>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  تیتر اصلی صفحه تماس با ما
                </label>
                <input
                  type="text"
                  value={siteConfig.contactPage.title}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      contactPage: { ...prev.contactPage, title: e.target.value },
                    }))
                  }
                  placeholder="عنوان تماس با ما"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  زیرعنوان و راهنمای ارسال پیام
                </label>
                <textarea
                  rows={2}
                  value={siteConfig.contactPage.subtitle}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      contactPage: { ...prev.contactPage, subtitle: e.target.value },
                    }))
                  }
                  placeholder="زیرعنوان تماس با ما"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  نشانی دفتر مرکزی
                </label>
                <input
                  type="text"
                  value={siteConfig.contactPage.officeAddress}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      contactPage: { ...prev.contactPage, officeAddress: e.target.value },
                    }))
                  }
                  placeholder="آدرس دفتر"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  ساعات پاسخگویی پشتیبانی
                </label>
                <input
                  type="text"
                  value={siteConfig.contactPage.workingHoursText}
                  onChange={(e) =>
                    patchSiteConfig((prev) => ({
                      ...prev,
                      contactPage: {
                        ...prev.contactPage,
                        workingHoursText: e.target.value,
                      },
                    }))
                  }
                  placeholder="ساعات پاسخگویی"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Built-in Pages SEO Metadata */}
          <div className="kk-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              عنوان و متای سئو (SEO Title & Meta Description) صفحات داخلی
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {(
                [
                  { key: 'home', path: '/' },
                  { key: 'businesses', path: '/businesses' },
                  { key: 'plans', path: '/plans' },
                  { key: 'register-business', path: '/register-business' },
                  { key: 'about', path: '/about' },
                  { key: 'contact', path: '/contact' },
                ] as const
              ).map((routeItem) => {
                const meta = siteConfig.pageMeta[routeItem.key];
                return (
                  <div key={routeItem.key} className="kk-box-sub rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {meta.title}
                      </span>
                      <span className="font-mono-num text-[11px] text-teal-700 dark:text-teal-400" dir="ltr">
                        {routeItem.path}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        عنوان سئو مرورگر (۳۰ تا ۶۰ کاراکتر)
                      </label>
                      <input
                        type="text"
                        value={meta.seoTitle}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            pageMeta: {
                              ...prev.pageMeta,
                              [routeItem.key]: { ...meta, seoTitle: e.target.value },
                            },
                          }))
                        }
                        placeholder="عنوان سئو مرورگر"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        توضیحات متا برای گوگل (۱۲۰ تا ۱۶۰ کاراکتر)
                      </label>
                      <textarea
                        rows={2}
                        value={meta.metaDescription}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            pageMeta: {
                              ...prev.pageMeta,
                              [routeItem.key]: {
                                ...meta,
                                metaDescription: e.target.value,
                              },
                            },
                          }))
                        }
                        placeholder="توضیحات متا سئو (Meta Description)"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {cmsSubTab === 'articles_reviews' && (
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
                  placeholder="مثلاً: راهنمای رزرو میز در کافه"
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
                  placeholder="cafe-booking-guide"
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
                  placeholder="نام نویسنده"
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
                  placeholder="دسته‌بندی اصلی"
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
                  placeholder="مثلاً: مدیریت نوبت, کافه‌داری"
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
                  placeholder="مثلاً: رزرو, کاهش لغو"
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
                  placeholder="مثلاً ۵ دقیقه مطالعه"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <NumericInput
                label="زمان مطالعه به دقیقه (عددی)"
                min={1}
                max={60}
                value={newArtReadMinutes}
                onValueChange={(next) => setNewArtReadMinutes(next)}
                placeholder="مثلاً ۵"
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
                  placeholder="مسیر تصویر شاخص (خالی = تصویر ثابت)"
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
                placeholder="خلاصه کوتاه مقاله برای کارت مقالات..."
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
                placeholder="متن کامل مقاله (هر پاراگراف در یک خط)..."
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
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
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
      )}

      {cmsSubTab === 'custom_inbox' && (
        <div className="space-y-6">
          {/* Create Custom Page */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cleanSlug = sanitizeUrlSlug(newPageSlug || newPageTitle);
              if (!newPageTitle.trim() || !cleanSlug) return;
              if (siteConfig.customPages.some((p) => p.slug === cleanSlug)) return;
              const created: CustomPage = {
                id: `cp-${Date.now()}`,
                slug: cleanSlug,
                title: newPageTitle.trim(),
                subtitle: newPageSubtitle.trim(),
                metaDescription: newPageMetaDesc.trim() || newPageSubtitle.trim(),
                sections: [
                  {
                    id: `sec-${Date.now()}`,
                    heading: newPageSectionHeading.trim() || newPageTitle.trim(),
                    body: newPageSectionBody.trim() || 'محتوای این بخش از پنل مدیریت قابل ویرایش است.',
                  },
                ],
                isPublished: true,
                showInHeader: newPageShowInHeader,
                updatedAt: new Date().toISOString(),
              };
              patchSiteConfig((prev) => ({
                ...prev,
                customPages: [created, ...prev.customPages],
              }));
              setNewPageTitle('');
              setNewPageSlug('');
              setNewPageSubtitle('');
              setNewPageMetaDesc('');
              setNewPageSectionHeading('');
              setNewPageSectionBody('');
            }}
            className="kk-surface rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              ساخت برگه سفارشی جدید با پیوند یکتای سئویی (/page/slug)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  عنوان برگه
                </label>
                <input
                  type="text"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="مثلاً قوانین و حریم خصوصی"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  نامک پیوند یکتا (URL Slug انگلیسی)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  placeholder="privacy-policy"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  زیرعنوان کوتاه برگه
                </label>
                <input
                  type="text"
                  value={newPageSubtitle}
                  onChange={(e) => setNewPageSubtitle(e.target.value)}
                  placeholder="زیرعنوان کوتاه صفحه"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  توضیحات متا سئو (Meta Description)
                </label>
                <input
                  type="text"
                  value={newPageMetaDesc}
                  onChange={(e) => setNewPageMetaDesc(e.target.value)}
                  placeholder="توضیحات متا برای گوگل..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                تیتر بخش اول برگه
              </label>
              <input
                type="text"
                value={newPageSectionHeading}
                onChange={(e) => setNewPageSectionHeading(e.target.value)}
                placeholder="تیتر بخش اول صفحه..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                متن کامل بخش اول
              </label>
              <textarea
                rows={3}
                value={newPageSectionBody}
                onChange={(e) => setNewPageSectionBody(e.target.value)}
                placeholder="متن کامل بخش اول..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPageShowInHeader}
                  onChange={(e) => setNewPageShowInHeader(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>نمایش مستقیم لینک این برگه در هدر سایت</span>
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>انتشار برگه جدید</span>
              </button>
            </div>
          </form>

          {/* Editable Custom Pages */}
          <div className="space-y-3">
            {siteConfig.customPages.map((pg, pIdx) => (
              <div key={pg.id} className="kk-surface rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={pg.title}
                      onChange={(e) =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          customPages: prev.customPages.map((item, i) =>
                            i === pIdx ? { ...item, title: e.target.value } : item,
                          ),
                        }))
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-sm font-bold"
                    />
                    <div className="text-[11px] font-mono-num text-teal-700 dark:text-teal-400" dir="ltr">
                      /page/{pg.slug}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenCustomPage(pg.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold text-teal-700 dark:text-teal-300 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>مشاهده برگه</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchSiteConfig((prev) => ({
                          ...prev,
                          customPages: prev.customPages.map((item, i) =>
                            i === pIdx
                              ? { ...item, showInHeader: !item.showInHeader }
                              : item,
                          ),
                        }))
                      }
                      className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                        pg.showInHeader
                          ? 'border-teal-600/50 text-teal-700 dark:text-teal-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {pg.showInHeader ? 'در هدر فعال' : 'افزودن به هدر'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'حذف صفحه سفارشی',
                          message: `آیا از حذف صفحه «${pg.title}» مطمئن هستید؟`,
                          confirmLabel: 'حذف صفحه',
                          tone: 'danger',
                          onConfirm: () =>
                            patchSiteConfig((prev) => ({
                              ...prev,
                              customPages: prev.customPages.filter((item) => item.id !== pg.id),
                            })),
                        })
                      }
                      className="text-rose-600 dark:text-rose-400 font-semibold px-2 cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {pg.sections.map((sec, sIdx) => (
                    <div key={sec.id} className="kk-box-sub rounded-xl p-3 space-y-2">
                      <input
                        type="text"
                        value={sec.heading}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            customPages: prev.customPages.map((item, i) =>
                              i === pIdx
                                ? {
                                    ...item,
                                    sections: item.sections.map((s, si) =>
                                      si === sIdx ? { ...s, heading: e.target.value } : s,
                                    ),
                                  }
                                : item,
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={sec.body}
                        onChange={(e) =>
                          patchSiteConfig((prev) => ({
                            ...prev,
                            customPages: prev.customPages.map((item, i) =>
                              i === pIdx
                                ? {
                                    ...item,
                                    sections: item.sections.map((s, si) =>
                                      si === sIdx ? { ...s, body: e.target.value } : s,
                                    ),
                                  }
                                : item,
                            ),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Contact Form Messages Inbox */}
          <div className="kk-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                صندوق پیام‌های صفحه «تماس با ما» ({toPersianDigits(contactMessages.length)})
              </h2>
            </div>

            {contactMessages.length === 0 ? (
              <div className="kk-box-sub rounded-xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                هنوز پیامی از فرم صفحه تماس با ما ارسال نشده است.
              </div>
            ) : (
              <div className="space-y-3">
                {contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="kk-box-sub rounded-xl p-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900 dark:text-slate-50">
                          {msg.subject}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            msg.status === 'new'
                              ? TOPIC_STYLES.teal.numberBox
                              : TOPIC_STYLES.emerald.numberBox
                          }`}
                        >
                          {msg.status === 'new' ? 'جدید' : 'بررسی‌شده'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                        {msg.name} · {msg.phone}
                        {msg.email ? ` · ${msg.email}` : ''} ·{' '}
                        {formatJalaliDate(msg.createdAt.slice(0, 10))}
                      </div>
                      <p className="text-xs leading-6 text-slate-700 dark:text-slate-200">
                        {msg.message}
                      </p>
                    </div>

                    {msg.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => onMarkContactMessageReviewed(msg.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تایید بررسی</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
