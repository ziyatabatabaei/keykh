import { useEffect, useId, useState } from 'react';
import { HelpCircle, Sparkles, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface FieldInfoPopoverProps {
  /** Short accessible title shown at the top of the help modal */
  title?: string;
  /** Concise helper text displayed inside the centered popup modal */
  description: string;
  /** Optional example snippet rendered subtly underneath description */
  example?: string;
  /** Optional bullet tips rendered neatly inside the popup */
  tips?: string[];
  /** Retained for backwards compatibility — modals are always centered without clipping */
  align?: 'start' | 'end';
  ariaLabel?: string;
  /** Optional size override for trigger icon button */
  size?: 'sm' | 'md';
}

/**
 * Sleek centered help modal triggered by a compact `?` icon so panel sections stay
 * dense and uncluttered while guidance opens cleanly without ever clipping on screen edges.
 */
export function FieldInfoPopover({
  title,
  description,
  example,
  tips,
  ariaLabel,
  size = 'sm',
}: FieldInfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    playUiSound('open');
    setOpen(true);
  };

  const handleClose = () => {
    playUiSound('close');
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ?? (title ? `راهنمای ${title}` : 'نمایش توضیحات')}
        className={`rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 align-middle ${
          size === 'md' ? 'w-6 h-6' : 'w-5 h-5'
        } ${
          open
            ? 'bg-teal-700 text-white dark:bg-blue-500 dark:text-slate-950 shadow-xs'
            : 'text-slate-400 hover:text-teal-700 dark:text-slate-500 dark:hover:text-blue-400 hover:bg-teal-50 dark:hover:bg-slate-800'
        }`}
      >
        <HelpCircle className={size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      </button>

      <MotionPortalModal
        isOpen={open}
        onClose={handleClose}
        role="dialog"
        aura={false}
        ariaLabelledBy={titleId}
        ariaDescribedBy={descId}
        backdropClassName="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
        panelStyle={undefined}
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4 text-right"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-teal-50 dark:bg-blue-950/60 text-teal-700 dark:text-blue-400 border border-teal-200/80 dark:border-blue-800/70"
                  aria-hidden="true"
                >
                  <HelpCircle className="w-4.5 h-4.5" />
                </span>
                <h3
                  id={titleId}
                  className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug"
                >
                  {title ?? 'راهنما و توضیحات'}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="بستن راهنما"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p
              id={descId}
              className="w-full text-xs sm:text-[13px] leading-6 text-slate-600 dark:text-slate-300 text-justify"
            >
              {description}
            </p>

            {tips && tips.length > 0 && (
              <ul className="w-full space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                {tips.map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[11.5px] leading-5 text-slate-600 dark:text-slate-300 text-justify"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}

            {example && (
              <div className="w-full rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 text-[11.5px] text-slate-600 dark:text-slate-300 leading-5">
                <span className="font-bold text-slate-800 dark:text-slate-100">مثال: </span>
                <span>{example}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer"
          >
            متوجه شدم
          </button>
        </div>
      </MotionPortalModal>
    </>
  );
}
