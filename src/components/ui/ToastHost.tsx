import { useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_SNAPPY } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  text: string;
}

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const toast of toasts) {
      if (!seenIdsRef.current.has(toast.id)) {
        seenIdsRef.current.add(toast.id);
        if (toast.type === 'error') {
          playUiSound('error', { pan: -0.45 });
        } else if (toast.type === 'success') {
          playUiSound('success', { pan: -0.45 });
        } else {
          playUiSound('notification', { pan: -0.45 });
        }
      }
    }
    const activeSet = new Set(toasts.map((t) => t.id));
    seenIdsRef.current.forEach((id) => {
      if (!activeSet.has(id)) seenIdsRef.current.delete(id);
    });
  }, [toasts]);

  return (
    <div
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-5 left-4 lg:left-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const icon =
            toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            );

          return (
            <m.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: KK_SPRING_SNAPPY }}
              exit={{
                opacity: 0,
                x: -24,
                scale: 0.94,
                transition: { duration: 0.16, ease: KK_EASE_OUT },
              }}
              className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 text-sm text-slate-800 dark:text-slate-100 shadow-xl"
            >
              <div className="mt-0.5">{icon}</div>
              <p className="flex-1 leading-relaxed">{toast.text}</p>
              <button
                type="button"
                onClick={() => {
                  playUiSound('close', { pan: -0.45 });
                  onDismiss(toast.id);
                }}
                aria-label="بستن پیام"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </m.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
