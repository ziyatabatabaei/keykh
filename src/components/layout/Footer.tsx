import { memo } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { AppView, FooterConfigRecord } from '@/src/types/contracts';
import { ColorMode } from '@/src/lib/themes';
import { FOOTER_CONTENT, FooterServiceAction } from '@/src/data/landingContent';
import { isPreviewSandboxMode } from '@/src/lib/runtimeMode';

interface FooterProps {
  theme: ColorMode;
  footerConfig?: FooterConfigRecord;
  canResetDemo?: boolean;
  onToggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  onNavigate: (view: AppView) => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenManagerTicket: () => void;
  onOpenCustomPage?: (slug: string) => void;
  onResetDemo?: () => void;
}

export const Footer = memo(function Footer({
  theme,
  footerConfig,
  canResetDemo,
  onToggleTheme,
  onNavigate,
  onJumpToSection,
  onOpenManagerTicket,
  onOpenCustomPage,
  onResetDemo,
}: FooterProps) {
  const content = footerConfig ?? FOOTER_CONTENT;
  const showResetDemo = (canResetDemo ?? isPreviewSandboxMode()) && Boolean(onResetDemo);

  const handleServiceAction = (action: FooterServiceAction) => {
    switch (action) {
      case 'businesses':
        onNavigate('businesses');
        return;
      case 'register-business':
        onNavigate('register-business');
        return;
      case 'plans':
        onNavigate('plans');
        return;
      case 'about':
        onNavigate('about');
        return;
      case 'contact':
        onNavigate('contact');
        return;
      case 'map':
        onJumpToSection('kk-nearby-map');
        return;
      case 'street':
        onJumpToSection('kk-street-showcase');
        return;
      case 'faq':
        onJumpToSection('kk-faq');
        return;
      case 'ticket':
        onOpenManagerTicket();
        return;
    }
  };

  const customerItems = content.customerServices.filter((item) => item.enabled);
  const managerItems = content.managerServices.filter((item) => item.enabled);

  return (
    <footer className="border-t border-slate-300 dark:border-slate-700/85 bg-white/85 dark:bg-[#090E1B] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-9 pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:pb-9 space-y-6">
        {/* Open 3-Column Typographic Footer Grid (clean whitespace rhythm, zero mismatched floating dividers) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 items-start">
          {/* Section 1: About Us */}
          <section
            aria-label={content.aboutTitle}
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  {content.aboutTitle}
                </h2>
              </div>
              <span className="text-[11px] font-bold font-mono-num text-teal-700 dark:text-teal-300">
                keykhalie.ir
              </span>
            </div>

            <div className="text-xs font-bold text-teal-800 dark:text-teal-300">
              {content.aboutHeading}
            </div>

            <p className="text-xs sm:text-[13px] leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify">
              {content.aboutDescription}
            </p>

            <div className="mt-1 rounded-xl bg-slate-100/80 dark:bg-slate-900/75 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 leading-5 kk-prose-justify">
              {content.aboutNote}
            </div>
          </section>

          {/* Section 2: Customer Services List */}
          <section
            aria-label={content.customerServicesTitle}
            className="pt-6 border-t border-slate-200/80 dark:border-slate-800 md:pt-0 md:border-t-0 flex flex-col gap-2.5"
          >
            <div className="flex items-center gap-2 pb-1">
              <Users className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {content.customerServicesTitle}
              </h2>
            </div>

            <ul className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
              {customerItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleServiceAction(item.action)}
                    className="w-full py-2.5 text-right hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer flex items-center justify-between gap-2.5 group"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="flex items-start gap-2 text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                        <span className="w-1.5 h-1.5 mt-1.5 rounded-full bg-teal-700 dark:bg-blue-400 shrink-0" aria-hidden="true" />
                        <span className="break-words">{item.label}</span>
                      </span>
                      <span className="block text-[11px] leading-5 text-slate-600 dark:text-slate-400 break-words pr-3.5">
                        {item.description}
                      </span>
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0 kk-arrow-glide" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 3: Business Manager Services List */}
          <section
            aria-label={content.managerServicesTitle}
            className="pt-6 border-t border-slate-200/80 dark:border-slate-800 md:pt-0 md:border-t-0 flex flex-col gap-2.5"
          >
            <div className="flex items-center gap-2 pb-1">
              <Briefcase className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {content.managerServicesTitle}
              </h2>
            </div>

            <ul className="divide-y divide-slate-200/60 dark:divide-slate-800/70">
              {managerItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleServiceAction(item.action)}
                    className="w-full py-2.5 text-right hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer flex items-center justify-between gap-2.5 group"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="flex items-start gap-2 text-xs font-bold leading-snug text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                        <span className="w-1.5 h-1.5 mt-1.5 rounded-full bg-slate-700 dark:bg-slate-300 shrink-0" aria-hidden="true" />
                        <span className="break-words">{item.label}</span>
                      </span>
                      <span className="block text-[11px] leading-5 text-slate-600 dark:text-slate-400 break-words pr-3.5">
                        {item.description}
                      </span>
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0 kk-arrow-glide" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Compact Legal Links Strip (SEO-crawlable anchors backed by Admin-editable customPages) */}
        <nav
          aria-label="لینک‌های قوانین و شفافیت"
          className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {[
            { slug: 'terms', label: 'قوانین و مقررات' },
            { slug: 'privacy', label: 'حریم خصوصی' },
            { slug: 'refund-policy', label: 'لغو نوبت و استرداد' },
            { slug: 'collaboration-guide', label: 'راهنمای همکاری' },
          ].map((item) => (
            <a
              key={item.slug}
              href={`/page/${item.slug}`}
              onClick={(e) => {
                if (onOpenCustomPage) {
                  e.preventDefault();
                  onOpenCustomPage(item.slug);
                }
              }}
              className="hover:text-teal-700 dark:hover:text-blue-400 transition-colors break-words"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Compact Bottom Utility Strip (Display Mode & Demo Reset only, zero account UI) */}
        <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400 flex-1 min-w-0">
            {content.bottomTagline}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => onToggleTheme(e)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-700 dark:text-slate-200" />
              )}
              <span>{theme === 'dark' ? 'حالت روشن' : 'حالت تیره'}</span>
            </button>
            {showResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                <span>بازنشانی نمونه</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
});
