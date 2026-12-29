import { ChevronLeft, Home } from 'lucide-react';
import { type MouseEvent } from 'react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface BreadcrumbTrailProps {
  items: BreadcrumbItem[];
  className?: string;
  tone?: 'default' | 'inverted';
}

/**
 * Semantic RTL Breadcrumb Navigation (<nav aria-label="مسیر صفحه"><ol>...)
 * Zero-pill hairline styling; matches Schema.org BreadcrumbList items.
 */
export function BreadcrumbTrail({
  items,
  className = '',
  tone = 'default',
}: BreadcrumbTrailProps) {
  if (!items || items.length === 0) return null;

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, onClick?: () => void) => {
    if (!onClick) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onClick();
  };

  const baseTextClass =
    tone === 'inverted'
      ? 'text-white/80'
      : 'text-slate-600 dark:text-slate-400';
  const linkClass =
    tone === 'inverted'
      ? 'hover:text-white transition-colors'
      : 'hover:text-teal-700 dark:hover:text-blue-400 transition-colors';
  const currentClass =
    tone === 'inverted'
      ? 'text-white font-bold'
      : 'text-slate-900 dark:text-slate-100 font-bold';
  const chevronClass =
    tone === 'inverted'
      ? 'text-white/60'
      : 'text-slate-400 dark:text-slate-500';

  return (
    <nav
      aria-label="مسیر صفحه"
      className={`text-xs ${baseTextClass} ${className}`.trim()}
    >
      <ol className="flex items-center gap-1.5 flex-wrap">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && (
                <ChevronLeft className={`w-3.5 h-3.5 shrink-0 ${chevronClass}`} aria-hidden="true" />
              )}
              {isLast ? (
                <span aria-current="page" className={`${currentClass} truncate max-w-[260px] sm:max-w-none`}>
                  {item.label}
                </span>
              ) : item.href ? (
                <a
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.onClick)}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${linkClass}`}
                >
                  {idx === 0 && <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{item.label}</span>
                </a>
              ) : item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${linkClass}`}
                >
                  {idx === 0 && <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold">
                  {idx === 0 && <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
