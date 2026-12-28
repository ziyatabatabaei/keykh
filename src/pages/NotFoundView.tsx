import { memo } from 'react';
import { ArrowRight, Home, Search } from 'lucide-react';

interface NotFoundViewProps {
  requestedPath?: string;
  canGoBack?: boolean;
  onGoHome: () => void;
  onGoBack?: () => void;
  onOpenBusinesses: () => void;
}

/**
 * Creative, lightweight KeyKhalie 404 View (Option 2):
 * Features an inline SVG empty appointment-slot illustration synced to Light/Dark themes,
 * respects prefers-reduced-motion, avoids duplicate/nested cards, and uses zero heavy 3D/GSAP.
 */
export const NotFoundView = memo(function NotFoundView({
  requestedPath,
  canGoBack = false,
  onGoHome,
  onGoBack,
  onOpenBusinesses,
}: NotFoundViewProps) {
  return (
    <section
      aria-labelledby="kk-not-found-title"
      className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
    >
      <div className="kk-surface rounded-3xl p-6 sm:p-10 text-center space-y-6">
        {/* Lightweight bespoke KeyKhalie SVG illustration: empty booking slot ticket */}
        <div className="mx-auto w-44 sm:w-52 select-none" aria-hidden="true">
          <svg
            viewBox="0 0 220 156"
            className="w-full h-auto kk-notfound-float"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Soft horizon ground line */}
            <line
              x1="20"
              y1="142"
              x2="200"
              y2="142"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="4 6"
              className="text-slate-300 dark:text-slate-700"
            />
            {/* Minimal calendar / appointment ticket frame */}
            <rect
              x="34"
              y="20"
              width="152"
              height="112"
              rx="18"
              className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="2"
            />
            {/* Ticket top binding rings */}
            <rect
              x="64"
              y="12"
              width="10"
              height="16"
              rx="5"
              className="fill-teal-700 dark:fill-blue-500"
            />
            <rect
              x="146"
              y="12"
              width="10"
              height="16"
              rx="5"
              className="fill-teal-700 dark:fill-blue-500"
            />
            {/* Ticket header divider */}
            <line
              x1="48"
              y1="46"
              x2="172"
              y2="46"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-slate-200 dark:text-slate-800"
            />
            {/* Empty time-slot dashed pill inside ticket */}
            <rect
              x="60"
              y="58"
              width="100"
              height="52"
              rx="12"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="5 5"
              className="fill-white/80 dark:fill-slate-950/70 text-teal-700/70 dark:text-blue-400/70"
            />
            {/* 404 numerals in clean geometric form */}
            <text
              x="110"
              y="93"
              textAnchor="middle"
              className="fill-teal-800 dark:fill-blue-300 font-black tabular-nums"
              style={{ fontSize: '28px', letterSpacing: '0.06em' }}
            >
              ۴۰۴
            </text>
            {/* Small clock dial corner ornament */}
            <circle
              cx="166"
              cy="112"
              r="14"
              className="fill-white dark:fill-slate-900 stroke-teal-700 dark:stroke-blue-400"
              strokeWidth="2"
            />
            <path
              d="M166 105V112L171 115"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-teal-700 dark:text-blue-400"
            />
          </svg>
        </div>

        <div className="space-y-3">
          <p className="text-xs sm:text-sm font-bold text-teal-700 dark:text-blue-400 tabular-nums">
            خطای ۴۰۴ · مسیر نامعتبر
          </p>
          <h1
            id="kk-not-found-title"
            className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 text-balance leading-snug"
          >
            این ساعت و این صفحه پیدا نشد!
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-7">
            نشانی واردشده در «کی خالیه» ثبت نشده یا ممکن است جابه‌جا شده باشد. می‌توانید از دکمه‌های زیر سریع به مسیر اصلی برگردید یا نزدیک‌ترین کسب‌وکارهای آزاد را ببینید.
          </p>
          {requestedPath && (
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              مسیر درخواستی:{' '}
              <span dir="ltr" className="font-mono-num text-slate-700 dark:text-slate-200 break-all">
                {requestedPath}
              </span>
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>بازگشت به صفحه اصلی</span>
          </button>

          {canGoBack && onGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              className="kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700/70 dark:hover:border-blue-400/70 text-slate-800 dark:text-slate-100 px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>بازگشت به صفحه قبل</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBusinesses}
            className="kk-tactile min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:border-teal-700/70 dark:hover:border-blue-400/70 text-slate-800 dark:text-slate-100 px-5 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>مشاهده کسب‌وکارها</span>
          </button>
        </div>
      </div>
    </section>
  );
});
