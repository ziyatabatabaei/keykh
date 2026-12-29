import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Radio, RefreshCw, X } from 'lucide-react';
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

  const fetchLatest = useCallback(async () => {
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
      aria-label={`تابلو صف زنده حضوری ${tenant.name}`}
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
      onClick={onClose}
    >
      <div
        className="kk-surface kk-popup-aura w-full max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-5 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <Radio className="w-4 h-4 shrink-0" />
              <span>تابلو زنده صف حضوری</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white break-words">
              {tenant.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 break-words">
              برای حفظ حریم خصوصی فقط شماره نوبت و نام کوچک نمایش داده می‌شود.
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

        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            نوبت‌های فراخوان‌شده
          </h3>
          {calledRows.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3 border-b border-slate-100 dark:border-slate-800">
              در حال حاضر نوبتی فراخوان نشده است.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {calledRows.map((row) => (
                <div
                  key={`called-${row.number}`}
                  className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                    #{toPersianDigits(row.number)}
                  </span>
                  <span className="text-sm font-bold text-emerald-950 dark:text-emerald-100 break-words">
                    {row.displayLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            در صف انتظار ({toPersianDigits(waitingRows.length)})
          </h3>
          {waitingRows.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
              صف انتظار در حال حاضر خالی است.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {waitingRows.map((row) => (
                <div
                  key={`wait-${row.number}`}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-base font-black text-teal-800 dark:text-blue-300">
                    نوبت #{toPersianDigits(row.number)}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 break-words">
                    {row.displayLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 hover:border-teal-600 cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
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
    </div>,
    document.body,
  );
});
