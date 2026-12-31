import { memo } from 'react';
import type { SiteConfig } from '@/src/types/contracts';

interface AdminCmsPagesTextsSectionProps {
  siteConfig: SiteConfig;
  patchSiteConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
}

export const AdminCmsPagesTextsSection = memo(function AdminCmsPagesTextsSection({
  siteConfig,
  patchSiteConfig,
}: AdminCmsPagesTextsSectionProps) {
  return (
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
              ['showcaseTitle', 'عنوان کسب‌وکارهای محبوب'],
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
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
