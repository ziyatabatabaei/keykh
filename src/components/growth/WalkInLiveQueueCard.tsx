import { lazy, memo, Suspense, useMemo, useState } from 'react';
import { Bell, Check, Copy, Plus, Radio, Ticket, X } from 'lucide-react';
import type { Tenant, WalkInQueueEntry, WalkInQueueStatus } from '@/src/types/contracts';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import { toPersianDigits } from '@/src/lib/booking';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';

const PublicLiveQueueModal = lazy(() =>
  import('@/src/components/growth/PublicLiveQueueModal').then((m) => ({
    default: m.PublicLiveQueueModal,
  })),
);

interface WalkInLiveQueueCardProps {
  tenant: Tenant;
  queueEntries: WalkInQueueEntry[];
  phase6Actions: Phase6ActionsApi;
}

const STATUS_LABEL: Record<WalkInQueueStatus, string> = {
  waiting: 'در انتظار',
  called: 'فراخوان‌شده',
  done: 'انجام‌شده',
  cancelled: 'لغوشده',
};

const STATUS_CLASS: Record<WalkInQueueStatus, string> = {
  waiting: 'text-amber-700 dark:text-amber-400',
  called: 'text-teal-700 dark:text-blue-400',
  done: 'text-emerald-700 dark:text-emerald-400',
  cancelled: 'text-slate-500 dark:text-slate-400',
};

export const WalkInLiveQueueCard = memo(function WalkInLiveQueueCard({
  tenant,
  queueEntries,
  phase6Actions,
}: WalkInLiveQueueCardProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const liveQueueUrl = `https://${tenant.slug}.keykhalie.ir?queue=live`;

  const tenantQueue = useMemo(
    () =>
      queueEntries
        .filter((item) => item.tenantId === tenant.id)
        .sort((a, b) => b.number - a.number),
    [queueEntries, tenant.id],
  );

  const waitingEntries = useMemo(
    () => tenantQueue.filter((item) => item.status === 'waiting').sort((a, b) => a.number - b.number),
    [tenantQueue],
  );

  const calledEntry = useMemo(
    () => tenantQueue.find((item) => item.status === 'called') ?? null,
    [tenantQueue],
  );

  const handleIssueTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const res = phase6Actions.handleAddWalkInTicket(tenant.id, {
      customerName,
      customerPhone: customerPhone.trim() || undefined,
      serviceName: serviceName.trim() || undefined,
    });
    if (res.ok) {
      setCustomerName('');
      setCustomerPhone('');
      setServiceName('');
    }
  };

  const handleCallNext = () => {
    const next = waitingEntries[0];
    if (!next) return;
    if (calledEntry) {
      phase6Actions.handleUpdateWalkInStatus(tenant.id, calledEntry.id, 'done');
    }
    phase6Actions.handleUpdateWalkInStatus(tenant.id, next.id, 'called');
  };

  const handleCopyLink = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(liveQueueUrl)
      .then(() => {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      })
      .catch(() => undefined);
  };

  return (
    <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-base font-extrabold text-slate-950 dark:text-slate-50 break-words">
              صف زنده حضوری / NFC
            </h2>
            <FieldInfoPopover
              title="مدیریت صف زنده حضوری"
              description="برای مشتریان حضوری بدون نوبت اینترنتی، شماره صف صادر کنید، نفر بعدی را صدا بزنید و لینک زنده صف را روی استند NFC یا QR قرار دهید."
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            در انتظار: {toPersianDigits(waitingEntries.length)} نفر
            {calledEntry ? ` · نوبت فعلی: #${toPersianDigits(calledEntry.number)} (${calledEntry.customerName})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-bold text-teal-800 dark:text-blue-300 hover:border-teal-700 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>پیش‌نمایش تابلو</span>
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'لینک کپی شد' : 'کپی لینک صف زنده'}</span>
          </button>
          <button
            type="button"
            disabled={waitingEntries.length === 0}
            onClick={handleCallNext}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-40 text-white dark:text-slate-950 px-3.5 text-xs font-bold cursor-pointer disabled:cursor-not-allowed kk-press"
          >
            <Bell className="w-3.5 h-3.5 shrink-0" />
            <span>فراخوانی نفر بعدی</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleIssueTicket} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            نام مشتری حضوری
          </label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            موبایل (اختیاری)
          </label>
          <ValidatedInput
            kind="phone"
            value={customerPhone}
            onChange={setCustomerPhone}
            inputClassName="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            خدمت درخواستی (اختیاری)
          </label>
          <input
            type="text"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={!customerName.trim()}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 disabled:opacity-40 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>صدور شماره صف</span>
          </button>
        </div>
      </form>

      <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-slate-200/80 dark:border-slate-800">
        {tenantQueue.length === 0 ? (
          <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
            هنوز نوبت حضوری در صف این شعبه ثبت نشده است.
          </p>
        ) : (
          tenantQueue.slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-num font-extrabold text-sm text-teal-700 dark:text-blue-400 shrink-0">
                  #{toPersianDigits(entry.number)}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-slate-100 break-words">
                    {entry.customerName}
                    {entry.serviceName ? ` — ${entry.serviceName}` : ''}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className={`font-bold ${STATUS_CLASS[entry.status]}`}>
                      {STATUS_LABEL[entry.status]}
                    </span>
                    {entry.customerPhone && (
                      <span className="font-mono-num">{entry.customerPhone}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {entry.status === 'waiting' && (
                  <button
                    type="button"
                    onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, entry.id, 'called')}
                    className="min-h-[32px] rounded-lg border border-teal-700/40 dark:border-blue-400/40 px-2.5 text-[11px] font-bold text-teal-800 dark:text-blue-300 cursor-pointer"
                  >
                    فراخوانی
                  </button>
                )}
                {(entry.status === 'waiting' || entry.status === 'called') && (
                  <>
                    <button
                      type="button"
                      onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, entry.id, 'done')}
                      aria-label={`اتمام نوبت ${entry.customerName}`}
                      className="min-h-[32px] rounded-lg border border-emerald-700/40 px-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer inline-flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>انجام</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, entry.id, 'cancelled')}
                      aria-label={`لغو نوبت ${entry.customerName}`}
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      {previewOpen && (
        <Suspense fallback={null}>
          <PublicLiveQueueModal
            isOpen={previewOpen}
            tenant={tenant}
            queueEntries={queueEntries}
            onClose={() => setPreviewOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
});
