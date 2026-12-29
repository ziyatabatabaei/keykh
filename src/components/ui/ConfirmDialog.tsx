import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { HoldToDeleteButton } from '@/src/components/ui/HoldToDeleteButton';
import { playUiSound } from '@/src/lib/soundEffects';

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  /** Defaults to true when tone === 'danger' to guard against accidental deletes */
  holdToConfirm?: boolean;
  onConfirm: () => void;
}

interface ConfirmDialogProps {
  dialog: ConfirmDialogState | null;
  onClose: () => void;
}

/**
 * Shared accessible confirmation modal rendered via MotionPortalModal to prevent
 * accidental clicks/taps with smooth spring enter & exit transitions + audio cues.
 */
export function ConfirmDialog({ dialog, onClose }: ConfirmDialogProps) {
  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, onClose]);

  const isDanger = dialog?.tone === 'danger';

  return (
    <MotionPortalModal
      isOpen={Boolean(dialog)}
      onClose={onClose}
      role="alertdialog"
      aura={false}
      tone={isDanger ? 'danger' : 'default'}
      ariaLabelledBy="kk-confirm-title"
      ariaDescribedBy="kk-confirm-desc"
      backdropClassName="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
      panelStyle={undefined}
    >
      {dialog ? (
        <div
          data-tone={isDanger ? 'danger' : 'default'}
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isDanger
                      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/70'
                      : 'bg-teal-50 dark:bg-blue-950/50 text-teal-700 dark:text-blue-400 border border-teal-200 dark:border-blue-800/70'
                  }`}
                  aria-hidden="true"
                >
                  {isDanger ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </span>
                <h2
                  id="kk-confirm-title"
                  className="text-sm sm:text-base font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words"
                >
                  {dialog.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playUiSound('close');
                  onClose();
                }}
                aria-label="بستن پنجره"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p
              id="kk-confirm-desc"
              className="w-full text-xs sm:text-[13px] leading-6 text-slate-600 dark:text-slate-300 text-justify"
            >
              {dialog.message}
            </p>
          </div>

          <div className="flex items-start gap-2 pt-1">
            {isDanger && dialog.holdToConfirm !== false ? (
              <HoldToDeleteButton
                label={dialog.confirmLabel ?? 'حذف نهایی'}
                holdHint="برای حذف، دکمه را نگه دارید"
                onComplete={() => {
                  const fn = dialog.onConfirm;
                  onClose();
                  fn();
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  playUiSound(isDanger ? 'delete' : 'edit', { force: isDanger });
                  const fn = dialog.onConfirm;
                  onClose();
                  fn();
                }}
                className={`flex-1 min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  isDanger
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                }`}
              >
                {dialog.confirmLabel ?? 'تایید و انجام'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playUiSound('close');
                onClose();
              }}
              className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              {dialog.cancelLabel ?? 'انصراف'}
            </button>
          </div>
        </div>
      ) : null}
    </MotionPortalModal>
  );
}
