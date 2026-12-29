import { memo, useState } from 'react';
import { CheckCircle2, ExternalLink, Mail, Plus } from 'lucide-react';
import type { ContactMessage, CustomPage, SiteConfig } from '@/src/types/contracts';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { sanitizeUrlSlug } from '@/src/lib/routing';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

interface AdminCmsCustomInboxSectionProps {
  siteConfig: SiteConfig;
  contactMessages: ContactMessage[];
  patchSiteConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onOpenCustomPage: (slug: string) => void;
  onMarkContactMessageReviewed: (messageId: string) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const AdminCmsCustomInboxSection = memo(function AdminCmsCustomInboxSection({
  siteConfig,
  contactMessages,
  patchSiteConfig,
  onOpenCustomPage,
  onMarkContactMessageReviewed,
  setConfirmDialog,
}: AdminCmsCustomInboxSectionProps) {
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageSubtitle, setNewPageSubtitle] = useState('');
  const [newPageMetaDesc, setNewPageMetaDesc] = useState('');
  const [newPageSectionHeading, setNewPageSectionHeading] = useState('');
  const [newPageSectionBody, setNewPageSectionBody] = useState('');
  const [newPageShowInHeader, setNewPageShowInHeader] = useState(true);

  return (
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
  );
});
