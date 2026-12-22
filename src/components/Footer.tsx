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
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { FOOTER_CONTENT, FooterServiceAction } from '@/src/data/landingContent';

interface FooterProps {
  theme: ColorMode;
  footerConfig?: FooterConfigRecord;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenManagerTicket: () => void;
  onResetDemo: () => void;
}

export function Footer({
  theme,
  footerConfig,
  onToggleTheme,
  onNavigate,
  onJumpToSection,
  onOpenManagerTicket,
  onResetDemo,
}: FooterProps) {
  const content = footerConfig ?? FOOTER_CONTENT;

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
        {/* Three Independent Single-Column Sections (no account/auth links in footer) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* Section 1: About Us (1 column) */}
          <section
            aria-label={content.aboutTitle}
            className="kk-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-teal-700/50 dark:hover:border-teal-400/55"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}
                    aria-hidden="true"
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                    {content.aboutTitle}
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold font-mono-num bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-teal-800 dark:text-teal-200">
                  keykhalie.ir
                </span>
              </div>

              <div className="text-xs font-bold text-teal-800 dark:text-teal-300">
                {content.aboutHeading}
              </div>

              <p className="text-xs sm:text-[13px] leading-6 text-slate-700 dark:text-slate-300">
                {content.aboutDescription}
              </p>
            </div>

            <div className="kk-box-sub rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 leading-5">
              {content.aboutNote}
            </div>
          </section>

          {/* Section 2: Customer Services List (strictly 1 vertical column) */}
          <section
            aria-label={content.customerServicesTitle}
            className="kk-card-interactive rounded-2xl p-5 flex flex-col gap-3.5 hover:border-teal-700/50 dark:hover:border-teal-400/55"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}
                aria-hidden="true"
              >
                <Users className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {content.customerServicesTitle}
              </h3>
            </div>

            <ul className="flex flex-col gap-2">
              {customerItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleServiceAction(item.action)}
                    className="kk-box-sub w-full rounded-xl px-3 py-2.5 text-right hover:border-teal-700/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer flex items-center justify-between gap-2.5 group"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                        <span className="w-2 h-2 rounded-full bg-teal-700 dark:bg-teal-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="block text-[11px] text-slate-600 dark:text-slate-300 truncate pr-4">
                        {item.description}
                      </span>
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0 kk-arrow-glide" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Section 3: Business Manager Services List (strictly 1 vertical column) */}
          <section
            aria-label={content.managerServicesTitle}
            className="kk-card-interactive rounded-2xl p-5 flex flex-col gap-3.5 hover:border-slate-500 dark:hover:border-slate-400"
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600"
                aria-hidden="true"
              >
                <Briefcase className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {content.managerServicesTitle}
              </h3>
            </div>

            <ul className="flex flex-col gap-2">
              {managerItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleServiceAction(item.action)}
                    className="kk-box-sub w-full rounded-xl px-3 py-2.5 text-right hover:border-teal-700/60 dark:hover:border-teal-400/60 transition-colors cursor-pointer flex items-center justify-between gap-2.5 group"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                        <span className="w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="block text-[11px] text-slate-600 dark:text-slate-300 truncate pr-4">
                        {item.description}
                      </span>
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0 kk-arrow-glide" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Compact Bottom Utility Strip (Display Mode & Demo Reset only, zero account UI) */}
        <div className="kk-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {content.bottomTagline}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="kk-box-sub inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600/60 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-700" />
              )}
              <span>{theme === 'dark' ? 'حالت روشن' : 'حالت تیره'}</span>
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="kk-box-sub inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
              <span>بازنشانی نمونه</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
