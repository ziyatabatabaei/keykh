import { memo, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Handshake,
  MessageSquare,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { CustomPage } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { BreadcrumbTrail } from '@/src/components/layout/BreadcrumbTrail';

interface CustomPageViewProps {
  page?: CustomPage;
  allPages?: CustomPage[];
  onBackHome: () => void;
  onViewBusinesses: () => void;
  onOpenCustomPage?: (slug: string) => void;
  onOpenContact?: () => void;
}

function getPageVisualMeta(slug?: string): {
  eyebrow: string;
  icon: typeof FileText;
  accentClass: string;
} {
  switch (slug) {
    case 'privacy':
      return {
        eyebrow: 'امنیت و حریم خصوصی کاربران',
        icon: ShieldCheck,
        accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
      };
    case 'terms':
      return {
        eyebrow: 'اسناد حقوقی و شرایط استفاده',
        icon: Scale,
        accentClass: 'bg-teal-50 text-teal-700 dark:bg-blue-950/50 dark:text-blue-300',
      };
    case 'refund-policy':
      return {
        eyebrow: 'شفافیت مالی و قوانین رزرو',
        icon: RotateCcw,
        accentClass: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
      };
    case 'collaboration-guide':
      return {
        eyebrow: 'استاندارد همکاری اصناف',
        icon: Handshake,
        accentClass: 'bg-teal-50 text-teal-700 dark:bg-blue-950/50 dark:text-blue-300',
      };
    default:
      return {
        eyebrow: 'راهنما و اسناد پلتفرم',
        icon: BookOpen,
        accentClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
      };
  }
}

function formatPersianUpdatedDate(iso?: string): string {
  if (!iso) return 'به‌روزشده';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'به‌روزشده';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(parsed);
  } catch {
    return 'به‌روزشده';
  }
}

export const CustomPageView = memo(function CustomPageView({
  page,
  allPages = [],
  onBackHome,
  onViewBusinesses,
  onOpenCustomPage,
  onOpenContact,
}: CustomPageViewProps) {
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const publishedPages = useMemo(
    () => allPages.filter((p) => p.isPublished),
    [allPages],
  );

  const estimatedMinutes = useMemo(() => {
    if (!page) return 1;
    const totalWords = page.sections.reduce((sum, s) => {
      const words = `${s.heading} ${s.body}`.trim().split(/\s+/).filter(Boolean).length;
      return sum + words;
    }, 0);
    return Math.max(1, Math.ceil(totalWords / 150));
  }, [page]);

  if (!page || !page.isPublished) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="kk-surface rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 flex items-center justify-center">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              صفحه مورد نظر در دسترس نیست
            </h1>
            <p className="text-xs sm:text-sm leading-6 text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              این برگه ممکن است هنوز منتشر نشده باشد یا نشانی آن تغییر کرده باشد.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
        </div>
      </div>
    );
  }

  const meta = getPageVisualMeta(page.slug);
  const PageIcon = meta.icon;
  const currentActiveId = activeSectionId ?? page.sections[0]?.id ?? null;

  const jumpToSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    const el = document.getElementById(`cp-sec-${sectionId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-12 space-y-6 sm:space-y-8">
      <BreadcrumbTrail
        items={[
          { label: 'خانه', href: '/', onClick: onBackHome },
          { label: page.title },
        ]}
      />

      {/* Editorial Document Header */}
      <div className="kk-surface rounded-3xl p-6 sm:p-9 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <span
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${meta.accentClass}`}
            aria-hidden="true"
          >
            <PageIcon className="w-6 h-6" />
          </span>
          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-xs font-bold text-teal-700 dark:text-blue-400">
              {meta.eyebrow}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight text-balance">
              {page.title}
            </h1>
            {page.subtitle && (
              <p className="text-sm sm:text-[15px] leading-7 text-slate-600 dark:text-slate-300 max-w-3xl text-pretty">
                {page.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>آخرین به‌روزرسانی: {formatPersianUpdatedDate(page.updatedAt)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <BookOpen className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>{toPersianDigits(page.sections.length)} بخش کلیدی</span>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>حدود {toPersianDigits(estimatedMinutes)} دقیقه مطالعه</span>
          </span>
        </div>
      </div>

      {/* 2-Column Editorial Reading Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Navigation & Document Switcher Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
          {page.sections.length > 0 && (
            <div className="p-4 sm:p-5 space-y-3">
              <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                فهرست مطالب این صفحه
              </div>
              <nav aria-label="فهرست بخش‌های صفحه" className="space-y-1">
                {page.sections.map((section, idx) => {
                  const active = currentActiveId === section.id;
                  return (
                    <button
                      key={`toc-${section.id}`}
                      type="button"
                      onClick={() => jumpToSection(section.id)}
                      className={`w-full text-right rounded-xl px-3 py-2 text-xs leading-5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-50 dark:bg-blue-950/45 text-teal-800 dark:text-blue-300 font-bold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 font-medium'
                      }`}
                    >
                      <span className="tabular-nums text-[11px] font-bold text-slate-400 dark:text-slate-500 shrink-0 mt-0.5">
                        {toPersianDigits(String(idx + 1).padStart(2, '0'))}
                      </span>
                      <span className="break-words">{section.heading}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {publishedPages.length > 1 && onOpenCustomPage && (
            <div className="p-4 sm:p-5 space-y-3">
              <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                سایر اسناد و راهنماها
              </div>
              <nav aria-label="سایر صفحات راهنما و قوانین" className="space-y-1">
                {publishedPages.map((other) => {
                  const isCurrent = other.slug === page.slug;
                  const OtherIcon = getPageVisualMeta(other.slug).icon;
                  return (
                    <button
                      key={`doc-link-${other.id}`}
                      type="button"
                      onClick={() => onOpenCustomPage(other.slug)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`w-full text-right rounded-xl px-3 py-2 text-xs leading-5 flex items-center gap-2 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'text-teal-800 dark:text-blue-300 font-extrabold bg-slate-100/90 dark:bg-slate-800/70'
                          : 'text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 font-medium'
                      }`}
                    >
                      <OtherIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      <span className="break-words">{other.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </aside>

        {/* Single Clean Reading Surface (hairline dividers, zero nested boxes) */}
        <article className="lg:col-span-8 kk-surface rounded-3xl overflow-hidden">
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {page.sections.map((section, idx) => (
              <section
                key={section.id}
                id={`cp-sec-${section.id}`}
                className="p-6 sm:p-8 space-y-3 scroll-mt-24"
              >
                <div className="flex items-start gap-3">
                  <span className="text-sm font-black tabular-nums text-teal-700 dark:text-blue-400 shrink-0 mt-0.5">
                    {toPersianDigits(String(idx + 1).padStart(2, '0'))}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50 leading-7 break-words">
                    {section.heading}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm leading-8 text-slate-700 dark:text-slate-300 whitespace-pre-line pr-0 sm:pr-8 kk-prose-justify">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          {/* Inline Support & Next-Step Footer */}
          <div className="px-6 sm:px-8 py-5 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                سوالی درباره این سند دارید؟
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                تیم پشتیبانی کی خالیه آماده پاسخ‌گویی به ابهامات کاربران و مدیران کسب‌وکار است.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenContact && (
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>تماس با پشتیبانی</span>
                </button>
              )}
              <button
                type="button"
                onClick={onViewBusinesses}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <span>مشاهده کسب‌وکارها</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </article>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>بازگشت به صفحه اصلی</span>
        </button>
      </div>
    </div>
  );
});
