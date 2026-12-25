import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ListFilter, X } from 'lucide-react';
import { toPersianDigits } from '@/src/lib/booking';

export interface MobilePanelNavItem<T extends string = string> {
  id: T;
  label: string;
  icon: ReactNode;
  badge?: number;
  groupTitle?: string;
}

interface MobilePanelNavProps<T extends string> {
  title: string;
  subtitle?: string;
  items: MobilePanelNavItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  quickCount?: number;
  sticky?: boolean;
  stickyLabel?: string;
}

/**
 * Native-feeling mobile/tablet panel section switcher.
 * When `sticky` is enabled and rendered above the panel grid, it stays pinned right
 * below the navbar as the user scrolls long panels, so switching tabs never requires
 * scrolling back to the top. Tapping opens a full slide-up Bottom Sheet drawer.
 */
export function MobilePanelNav<T extends string>({
  title,
  subtitle,
  items,
  activeId,
  onSelect,
  sticky = false,
  stickyLabel,
}: MobilePanelNavProps<T>) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const current = items.find((i) => i.id === activeId) ?? items[0];

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const handleChoose = (id: T) => {
    onSelect(id);
    setSheetOpen(false);
    if (sticky && typeof window !== 'undefined' && window.scrollY > 180) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Preserve original group ordering if items carry groupTitle
  const groupedSections: { groupTitle?: string; entries: MobilePanelNavItem<T>[] }[] = [];
  items.forEach((item) => {
    const key = item.groupTitle;
    const existing = groupedSections.find((g) => g.groupTitle === key);
    if (existing) {
      existing.entries.push(item);
    } else {
      groupedSections.push({ groupTitle: key, entries: [item] });
    }
  });

  const drawerModal =
    sheetOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="kk-modal-backdrop lg:hidden fixed inset-0 z-[85] flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={() => setSheetOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="kk-sheet-slide-up w-full max-w-lg max-h-[82vh] flex flex-col rounded-t-3xl border-t border-x border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              {/* Drag handle + header */}
              <div className="pt-2.5 pb-3 px-5 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
                <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" aria-hidden="true" />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {toPersianDigits(items.length)} بخش در دسترس
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="بستن منوی بخش‌ها"
                    className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable full-width untruncated list */}
              <div className="overflow-y-auto px-3 py-3 space-y-4">
                {groupedSections.map((group, gIdx) => (
                  <div key={group.groupTitle ?? `grp-${gIdx}`} className="space-y-1">
                    {group.groupTitle && (
                      <div className="px-3 pb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {group.groupTitle}
                      </div>
                    )}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 overflow-hidden">
                      {group.entries.map((item) => {
                        const active = item.id === activeId;
                        return (
                          <button
                            key={`sheet-${item.id}`}
                            type="button"
                            onClick={() => handleChoose(item.id)}
                            aria-current={active ? 'page' : undefined}
                            className={`w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-right transition-colors cursor-pointer ${
                              active
                                ? 'bg-teal-50/90 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200'
                                : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                  active
                                    ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950'
                                    : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {item.icon}
                              </span>
                              <span className="text-[13px] font-bold leading-snug">
                                {item.label}
                              </span>
                            </span>
                            <span className="flex items-center gap-2 shrink-0">
                              {item.badge !== undefined && (
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                  {toPersianDigits(item.badge)}
                                </span>
                              )}
                              {active && (
                                <Check className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  const totalBadge = items.reduce((acc, item) => acc + (item.badge ?? 0), 0);

  if (sticky) {
    return (
      <div
        data-sticky-panel-nav="true"
        className="lg:hidden sticky top-16 sm:top-[72px] z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2 mb-5 bg-[var(--kk-bg-light)]/92 dark:bg-[var(--kk-bg-dark)]/92 backdrop-blur-md border-b border-slate-300/60 dark:border-slate-700/70"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-haspopup="dialog"
            className="flex-1 min-w-0 min-h-[46px] rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-600/70 dark:hover:border-teal-400/70 px-3 py-1.5 flex items-center justify-between gap-2.5 shadow-sm transition-colors cursor-pointer text-right"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {current && (
                <span className="w-8 h-8 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
                  {current.icon}
                </span>
              )}
              <div className="min-w-0 leading-tight">
                <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  {stickyLabel || current?.groupTitle || subtitle || title}
                </div>
                <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900 dark:text-slate-50 truncate">
                  <span className="truncate">{current?.label}</span>
                  {current?.badge !== undefined && (
                    <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                      {toPersianDigits(current.badge)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1.5 text-xs font-bold text-teal-700 dark:text-teal-300 shrink-0 whitespace-nowrap">
              <ListFilter className="w-3.5 h-3.5 shrink-0" />
              <span>منوی بخش‌ها</span>
              {totalBadge > 0 && current?.badge === undefined && (
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />
              )}
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            </span>
          </button>
        </div>

        {drawerModal}
      </div>
    );
  }

  return (
    <div className="lg:hidden pt-3 border-t border-slate-200/80 dark:border-slate-800">
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        aria-expanded={sheetOpen}
        aria-haspopup="dialog"
        className="w-full min-h-[52px] rounded-xl border border-slate-300/90 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/75 hover:border-teal-600/70 dark:hover:border-teal-400/70 px-3.5 py-2 flex items-center justify-between gap-3 transition-colors cursor-pointer text-right"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {current && (
            <span className="w-8 h-8 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
              {current.icon}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {current?.groupTitle || subtitle || title}
            </div>
            <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900 dark:text-slate-50 truncate">
              <span className="truncate">{current?.label}</span>
              {current?.badge !== undefined && (
                <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                  {toPersianDigits(current.badge)}
                </span>
              )}
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400 shrink-0 whitespace-nowrap">
          <span>تغییر بخش</span>
          <ChevronDown className="w-4 h-4 shrink-0" />
        </span>
      </button>

      {drawerModal}
    </div>
  );
}
