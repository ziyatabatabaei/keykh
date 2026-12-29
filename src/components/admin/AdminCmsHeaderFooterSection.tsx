import { memo } from 'react';
import { Upload } from 'lucide-react';
import type { HeaderCtaAction, SiteConfig } from '@/src/types/contracts';
import { processCategoryUploadFile } from '@/src/lib/categoryImage';
import { isSafeImageSrc } from '@/src/components/ui/SafeImage';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface AdminCmsHeaderFooterSectionProps {
  siteConfig: SiteConfig;
  patchSiteConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  setCmsUploadError: (msg: string | null) => void;
}

export const AdminCmsHeaderFooterSection = memo(function AdminCmsHeaderFooterSection({
  siteConfig,
  patchSiteConfig,
  setCmsUploadError,
}: AdminCmsHeaderFooterSectionProps) {
  return (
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
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  مثال: <span className="font-mono-num">register-business</span> برای ثبت کسب‌وکار جدید یا آدرس کامل خارجی مانند <span className="font-mono-num">https://keykhalie.ir</span>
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
  );
});
