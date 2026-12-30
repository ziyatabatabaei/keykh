import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock3, Copy, Radio, RefreshCw, ShieldCheck, Users, X } from 'lucide-react';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { toPersianDigits } from '@/src/lib/booking';
import { maskQueueDisplayName } from '@/src/lib/walletCheckout';
import type { Tenant, WalkInQueueEntry } from '@/src/types/contracts';

interface PublicQueueRow {
  number: number;
  status: 'waiting' | 'called';
  displayLabel: string;
}

interface PublicLiveQueueModalProps {
  isOpen: boolean;
  tenant: Tenant;
  queueEntries: WalkInQueueEntry[];
  onClose: () => void;
}

export const PublicLiveQueueModal = memo(function PublicLiveQueueModal({
  isOpen,
  tenant,
  queueEntries,
  onClose,
}: PublicLiveQueueModalProps) {
  const [remoteRows, setRemoteRows] = useState<PublicQueueRow[] | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState(() =>
    new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
  );

  const avgServiceMinutes = Math.max(5, Math.min(120, tenant.slotIntervalMinutes || 15));

  const fetchLatest = useCallback(async () => {
    setLastUpdatedLabel(
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    );
    if (!isWordPressApiEnabled()) return;
    setIsRefreshing(true);
    try {
      const rows = await apiClient.fetchPublicWalkInQueue(tenant.id);
      if (Array.isArray(rows)) {
        setRemoteRows(rows);
      }
    } catch {
      // Fall back to local preview queue rows when remote endpoint is unavailable
    } finally {
      setIsRefreshing(false);
    }
  }, [tenant.id]);

  useEffect(() => {
    if (!isOpen) return;
    void fetchLatest();
    const timer = window.setInterval(() => {
      void fetchLatest();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [fetchLatest, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const rows = useMemo<PublicQueueRow[]>(() => {
    if (remoteRows) return remoteRows;
    return queueEntries
      .filter(
        (entry) =>
          entry.tenantId === tenant.id &&
          (entry.status === 'waiting' || entry.status === 'called'),
      )
      .sort((a, b) => a.number - b.number)
      .map((entry) => ({
        number: entry.number,
        status: entry.status === 'called' ? 'called' : 'waiting',
        displayLabel: maskQueueDisplayName(entry.customerName),
      }));
  }, [queueEntries, remoteRows, tenant.id]);

  const calledRows = useMemo(() => rows.filter((r) => r.status === 'called'), [rows]);
  const waitingRows = useMemo(() => rows.filter((r) => r.status === 'waiting'), [rows]);

  const handleCopyLink = useCallback(async () => {
    const shareUrl = `${window.location.origin}/${encodeURIComponent(tenant.slug)}?queue=live`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [tenant.slug]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      data-swipe-ignore="true"
      aria-label={`تابلو صف زنده حضوری ${tenant.name}`}
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
      onClick={onClose}
    >
      <div
        className="kk-popup-aura relative flex flex-col w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kk-popup-aura-inner flex-1 min-h-0 rounded-[calc(1.5rem-2px)] bg-white dark:bg-slate-900 overflow-y-auto overflow-x-hidden">
          {/* Top Live Header */}
          <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
              <span>تابلو زنده صف حضوری</span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                · آخرین بروزرسانی {toPersianDigits(lastUpdatedLabel)}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white break-words">
              {tenant.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 break-words leading-5">
              این همان نمایشی است که مشتریان با اسکن استند NFC یا لینک صف زنده روی گوشی یا نمایشگر سالن می‌بینند.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن تابلو صف زنده"
            className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Stage: Now Serving */}
        <div className="p-5 sm:p-6 bg-emerald-50/70 dark:bg-emerald-950/30 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
            <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>نوبت در حال فراخوانی (لطفاً مراجعه کنید)</span>
          </div>

          {calledRows.length === 0 ? (
            <div className="py-5 text-center space-y-1">
              <div className="font-mono-num text-4xl sm:text-5xl font-black text-slate-300 dark:text-slate-600">
                #—
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 break-words">
                در حال حاضر نوبتی فراخوان نشده است. به‌محض فراخوانی در پذیرش، شماره اینجا بزرگ نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <div
              className={
                calledRows.length === 1
                  ? 'text-center py-2 space-y-1'
                  : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
              }
            >
              {calledRows.map((row) => (
                <div
                  key={`called-${row.number}`}
                  className={
                    calledRows.length === 1
                      ? 'space-y-1'
                      : 'rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-emerald-300/70 dark:border-emerald-800 px-4 py-3 text-center space-y-0.5'
                  }
                >
                  <div
                    className={`font-mono-num font-black text-emerald-700 dark:text-emerald-300 tabular-nums leading-none ${
                      calledRows.length === 1 ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'
                    }`}
                  >
                    #{toPersianDigits(row.number)}
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-emerald-950 dark:text-emerald-100 break-words">
                    {row.displayLabel}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3-Metric Summary Bar */}
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 py-3 px-2 text-center bg-slate-50/60 dark:bg-slate-900/50">
          <div className="px-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">در حال انجام</div>
            <div className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-300 font-mono-num tabular-nums">
              {toPersianDigits(calledRows.length)}
            </div>
          </div>
          <div className="px-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">در صف انتظار</div>
            <div className="text-base sm:text-lg font-black text-amber-700 dark:text-amber-300 font-mono-num tabular-nums">
              {toPersianDigits(waitingRows.length)}
            </div>
          </div>
          <div className="px-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">میانگین هر نوبت</div>
            <div className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
              ~{toPersianDigits(avgServiceMinutes)} دقیقه
            </div>
          </div>
        </div>

        {/* Waiting FIFO Board */}
        <div className="p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span>نوبت‌های بعدی به ترتیب ({toPersianDigits(waitingRows.length)} نفر)</span>
            </h3>
          </div>

          {waitingRows.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 py-4 text-center break-words leading-6">
              صف انتظار در حال حاضر خالی است. هر شماره جدیدی که در پذیرش ثبت شود، به‌صورت خودکار اینجا ظاهر می‌شود.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {waitingRows.map((row, idx) => {
                const estWaitMin = (idx + (calledRows.length > 0 ? 1 : 0)) * avgServiceMinutes;
                return (
                  <div
                    key={`wait-${row.number}`}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="min-w-[52px] text-center font-mono-num text-lg font-black text-teal-800 dark:text-blue-300 tabular-nums shrink-0">
                        #{toPersianDigits(row.number)}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                            {row.displayLabel}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 px-1.5 py-0.5 text-[10.5px] font-black">
                              نفر بعدی
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          جایگاه {toPersianDigits(idx + 1)} در صف
                        </div>
                      </div>
                    </div>

                    {estWaitMin > 0 && (
                      <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 shrink-0">
                        <Clock3 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span>حدود {toPersianDigits(estWaitMin)} دقیقه</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 bg-slate-50/70 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5 break-words leading-5">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span>
              برای حفظ حریم خصوصی، فقط شماره نوبت و نام کوتاه نمایش داده می‌شود · بروزرسانی خودکار هر ۱۵ ثانیه.
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 hover:border-teal-600 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'لینک کپی شد' : 'کپی لینک تابلو صف'}</span>
            </button>
            <button
              type="button"
              onClick={() => void fetchLatest()}
              disabled={isRefreshing}
              className="min-h-[40px] px-4 rounded-xl bg-teal-700 dark:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-92 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>,
    document.body,
  );
});
