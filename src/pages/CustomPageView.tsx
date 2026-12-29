import { memo } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import { CustomPage } from '@/src/types/contracts';
import { BreadcrumbTrail } from '@/src/components/layout/BreadcrumbTrail';

interface CustomPageViewProps {
  page?: CustomPage;
  onBackHome: () => void;
  onViewBusinesses: () => void;
}

export const CustomPageView = memo(function CustomPageView({
  page,
  onBackHome,
  onViewBusinesses,
}: CustomPageViewProps) {
  if (!page || !page.isPublished) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="kk-surface rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-500/35 text-rose-700 dark:text-rose-300 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            صفحه مورد نظر در دسترس نیست
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            این برگه ممکن است هنوز منتشر نشده یا آدرس پیوند یکتای آن تغییر کرده باشد.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: onBackHome },
          { label: page.title },
        ]}
      />
      <div className="kk-surface rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-xl border border-teal-700/25 dark:border-teal-400/35 bg-teal-50/75 dark:bg-teal-950/40 px-3 py-1 text-[11px] font-bold font-mono-num text-teal-800 dark:text-teal-200">
          <span>/page/{page.slug}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-slate-50 leading-tight">
          {page.title}
        </h1>
        {page.subtitle && (
          <p className="text-sm leading-7 text-slate-700 dark:text-slate-300 kk-prose-justify">
            {page.subtitle}
          </p>
        )}
      </div>

      <div className="space-y-4">
        {page.sections.map((section, idx) => (
          <section key={section.id} className="kk-surface rounded-2xl p-5 sm:p-6 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-xs font-bold font-mono-num text-teal-700 dark:text-teal-300 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50">
                {section.heading}
              </h2>
            </div>
            <p className="text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-300 whitespace-pre-line kk-prose-justify">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <div className="kk-box-sub rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>بازگشت به صفحه اصلی</span>
        </button>
        <button
          type="button"
          onClick={onViewBusinesses}
          className="self-start sm:self-center rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          مشاهده کسب‌وکارهای کی خالیه
        </button>
      </div>
    </div>
  );
});
