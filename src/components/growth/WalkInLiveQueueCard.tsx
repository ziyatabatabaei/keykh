import { lazy, memo, Suspense, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Copy,
  HelpCircle,
  Plus,
  Radio,
  Ticket,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import type { Tenant, WalkInQueueEntry, WalkInQueueStatus } from '@/src/types/contracts';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import { toPersianDigits } from '@/src/lib/booking';
import { getNextWalkInTicketNumber } from '@/src/lib/phase6Helpers';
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
  called: 'در حال فراخوانی',
  done: 'انجام‌شده',
  cancelled: 'لغوشده',
};

const STATUS_CLASS: Record<WalkInQueueStatus, string> = {
  waiting: 'text-amber-700 dark:text-amber-300',
  called: 'text-emerald-700 dark:text-emerald-300',
  done: 'text-teal-700 dark:text-blue-300',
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
  const [showHistory, setShowHistory] = useState(false);
  const [guideToggle, setGuideToggle] = useState<boolean | null>(null);

  const avgServiceMinutes = Math.max(5, Math.min(120, tenant.slotIntervalMinutes || 15));
  const liveQueueUrl = `https://${tenant.slug}.keykhalie.ir?queue=live`;

  const tenantQueue = useMemo(
    () => queueEntries.filter((item) => item.tenantId === tenant.id),
    [queueEntries, tenant.id],
  );

  const calledEntries = useMemo(
    () =>
      tenantQueue
        .filter((item) => item.status === 'called')
        .sort((a, b) => a.number - b.number),
    [tenantQueue],
  );
  const primaryCalled = calledEntries[0] ?? null;

  const waitingEntries = useMemo(
    () =>
      tenantQueue
        .filter((item) => item.status === 'waiting')
        .sort((a, b) => a.number - b.number),
    [tenantQueue],
  );
  const nextInLine = waitingEntries[0] ?? null;

  const historyEntries = useMemo(
    () =>
      tenantQueue
        .filter((item) => item.status === 'done' || item.status === 'cancelled')
        .sort((a, b) => b.number - a.number),
    [tenantQueue],
  );
  const doneCount = useMemo(
    () => historyEntries.filter((item) => item.status === 'done').length,
    [historyEntries],
  );

  const nextTicketNumber = useMemo(
    () => getNextWalkInTicketNumber(queueEntries, tenant.id),
    [queueEntries, tenant.id],
  );

  const showGuide = guideToggle ?? (calledEntries.length === 0 && waitingEntries.length === 0);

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
    if (!nextInLine) return;
    if (primaryCalled) {
      phase6Actions.handleUpdateWalkInStatus(tenant.id, primaryCalled.id, 'done');
    }
    phase6Actions.handleUpdateWalkInStatus(tenant.id, nextInLine.id, 'called');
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
    <section className="kk-surface rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-teal-700/10 dark:bg-blue-500/15 text-teal-700 dark:text-blue-400 inline-flex items-center justify-center shrink-0">
              <Ticket className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-slate-50 break-words">
              صف زنده حضوری (بدون نوبت اینترنتی)
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300/70 dark:border-emerald-800/70 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              <span>زنده</span>
            </span>
            <FieldInfoPopover
              title="کاربرد صف زنده حضوری"
              description="برای مشتریانی که بدون رزرو آنلاین حضوری می‌آیند شماره صف صادر کنید. با فشردن «فراخوانی نفر بعدی»، نام و شماره آن‌ها بلافاصله روی تابلو زنده (استند NFC، QR یا نمایشگر سالن) به‌روز می‌شود."
            />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 break-words leading-5">
            مخصوص مشتریان حضوری و استند NFC: شماره صادر کنید، نفر بعدی را صدا بزنید و تابلو زنده را به مشتریان نشان دهید.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setGuideToggle((prev) => !(prev ?? showGuide))}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{showGuide ? 'بستن راهنما' : 'چطور کار می‌کند؟'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-teal-700/40 dark:border-blue-400/40 bg-teal-50/70 dark:bg-blue-950/35 px-3 text-xs font-bold text-teal-800 dark:text-blue-300 hover:border-teal-700 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>مشاهده تابلو مشتری</span>
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'لینک کپی شد' : 'کپی لینک NFC'}</span>
          </button>
        </div>
      </div>

      {/* Step-by-step Visual Guide */}
      {showGuide && (
        <div className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-5 py-3.5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-0 md:divide-x md:divide-x-reverse md:divide-slate-200 dark:md:divide-slate-800">
            {[
              {
                step: '۱',
                title: 'ثبت مشتری و صدور شماره',
                desc: 'نام مشتری حضوری را پایین وارد کنید تا بلافاصله شماره صف اختصاصی بگیرد.',
              },
              {
                step: '۲',
                title: 'فراخوانی نفر بعدی با یک کلیک',
                desc: 'وقتی کار مشتری فعلی تمام شد، دکمه فراخوانی را بزنید تا نفر بعدی جایگزین شود.',
              },
              {
                step: '۳',
                title: 'نمایش زنده برای مشتریان',
                desc: 'مشتری با اسکن NFC یا لینک «تابلو مشتری»، شماره فعلی و جایگاه خودش را زنده می‌بیند.',
              },
            ].map((item, idx) => (
              <div
                key={item.step}
                className={`flex items-start gap-2.5 ${idx === 0 ? 'md:pl-4' : idx === 1 ? 'md:px-4' : 'md:pr-4'}`}
              >
                <span className="w-6 h-6 rounded-full bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 text-xs font-black inline-flex items-center justify-center shrink-0 mt-0.5">
                  {item.step}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 break-words">
                    {item.title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-5 break-words">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Stage: Now Serving + Next Up + Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200/80 dark:border-slate-800 lg:divide-x lg:divide-x-reverse lg:divide-slate-200/80 dark:lg:divide-slate-800">
        {/* Now Serving */}
        <div className="lg:col-span-6 p-4 sm:p-5 bg-emerald-50/45 dark:bg-emerald-950/20 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>الان نوبت کیست؟ (در حال سرویس)</span>
            </span>
            {calledEntries.length > 1 && (
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                +{toPersianDigits(calledEntries.length - 1)} نفر دیگر هم‌زمان
              </span>
            )}
          </div>

          {primaryCalled ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="font-mono-num text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-300 shrink-0 tabular-nums">
                  #{toPersianDigits(primaryCalled.number)}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-base font-black text-slate-950 dark:text-slate-50 break-words">
                    {primaryCalled.customerName}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 break-words">
                    {primaryCalled.serviceName || 'مراجعه حضوری'}
                    {primaryCalled.customerPhone ? ` · ${primaryCalled.customerPhone}` : ''}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, primaryCalled.id, 'done')}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 text-xs font-bold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>اتمام سرویس</span>
                </button>
                <button
                  type="button"
                  onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, primaryCalled.id, 'cancelled')}
                  aria-label={`لغو نوبت ${primaryCalled.customerName}`}
                  className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 py-1 text-slate-600 dark:text-slate-400">
              <span className="font-mono-num text-2xl font-black text-slate-300 dark:text-slate-600">#—</span>
              <p className="text-xs leading-5 break-words">
                در حال حاضر کسی فراخوان نشده است.
                {nextInLine
                  ? ' دکمه «فراخوانی نفر بعدی» را بزنید تا اولین نفر روی تابلو نمایش داده شود.'
                  : ' با ثبت اولین مشتری حضوری، صف زنده فعال می‌شود.'}
              </p>
            </div>
          )}
        </div>

        {/* Next Up + Call Next */}
        <div className="lg:col-span-6 p-4 sm:p-5 border-t lg:border-t-0 border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800 text-center">
            <div className="pl-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">در انتظار</div>
              <div className="text-lg font-black text-amber-700 dark:text-amber-300 font-mono-num tabular-nums">
                {toPersianDigits(waitingEntries.length)} نفر
              </div>
            </div>
            <div className="px-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">انجام‌شده</div>
              <div className="text-lg font-black text-teal-800 dark:text-blue-300 font-mono-num tabular-nums">
                {toPersianDigits(doneCount)} نفر
              </div>
            </div>
            <div className="pr-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">میانگین نوبت</div>
              <div className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono-num tabular-nums">
                ~{toPersianDigits(avgServiceMinutes)} د
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!nextInLine}
              onClick={handleCallNext}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-40 text-white dark:text-slate-950 px-4 text-xs sm:text-sm font-extrabold cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="break-words">
                {nextInLine
                  ? `فراخوانی نفر بعدی (#${toPersianDigits(nextInLine.number)} · ${nextInLine.customerName})`
                  : 'فعلاً کسی در صف انتظار نیست'}
              </span>
              {nextInLine && <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </button>
            {primaryCalled && nextInLine && (
              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 break-words">
                با کلیک، نوبت فعلی (#{toPersianDigits(primaryCalled.number)}) انجام‌شده ثبت و #{toPersianDigits(nextInLine.number)} فراخوان می‌شود.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Issue New Walk-in Ticket Form */}
      <form
        onSubmit={handleIssueTicket}
        className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-900/35 border-b border-slate-200/80 dark:border-slate-800 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
            <UserRound className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span>ثبت مشتری حضوری جدید</span>
          </h3>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            شماره بعدی که صادر می‌شود: <strong className="font-mono-num text-teal-700 dark:text-blue-300">#{toPersianDigits(nextTicketNumber)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              نام مشتری حضوری *
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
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
              inputClassName="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={!customerName.trim()}
              className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 disabled:opacity-40 text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>صدور شماره #{toPersianDigits(nextTicketNumber)}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Active Waiting Queue (strict FIFO order) */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>صف انتظار به ترتیب نوبت ({toPersianDigits(waitingEntries.length)} نفر)</span>
          </h3>
          {waitingEntries.length > 0 && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Clock3 className="w-3 h-3 shrink-0" />
              <span>زمان تقریبی بر اساس ~{toPersianDigits(avgServiceMinutes)} دقیقه برای هر نفر</span>
            </span>
          )}
        </div>

        {waitingEntries.length === 0 ? (
          <div className="py-5 text-center space-y-1">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              در حال حاضر هیچ مشتری منتظر در صف نیست.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              به‌محض اینکه از فرم بالا شماره صادر کنید، افراد به ترتیب ورود در این لیست قرار می‌گیرند.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {waitingEntries.map((entry, idx) => {
              const estWaitMin = (idx + (primaryCalled ? 1 : 0)) * avgServiceMinutes;
              return (
                <div
                  key={entry.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="min-w-[44px] text-center font-mono-num font-black text-sm text-amber-800 dark:text-amber-300 shrink-0 tabular-nums">
                      #{toPersianDigits(entry.number)}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-slate-900 dark:text-slate-100 break-words">
                          {entry.customerName}
                        </span>
                        {idx === 0 && (
                          <span className="rounded-md bg-teal-700/12 dark:bg-blue-500/20 text-teal-800 dark:text-blue-300 px-1.5 py-0.5 text-[10px] font-black">
                            نفر بعدی
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 break-words">
                        <span>جایگاه {toPersianDigits(idx + 1)} در صف</span>
                        {estWaitMin > 0 && <span>· حدود {toPersianDigits(estWaitMin)} دقیقه انتظار</span>}
                        {entry.serviceName && <span>· {entry.serviceName}</span>}
                        {entry.customerPhone && <span className="font-mono-num">· {entry.customerPhone}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, entry.id, 'called')}
                      className="min-h-[32px] rounded-lg border border-teal-700/40 dark:border-blue-400/40 px-2.5 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/35 cursor-pointer"
                    >
                      فراخوانی
                    </button>
                    <button
                      type="button"
                      onClick={() => phase6Actions.handleUpdateWalkInStatus(tenant.id, entry.id, 'done')}
                      aria-label={`اتمام نوبت ${entry.customerName}`}
                      className="min-h-[32px] rounded-lg border border-emerald-700/40 px-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/35 cursor-pointer inline-flex items-center gap-1"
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
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Collapsible History */}
        {historyEntries.length > 0 && (
          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="w-full py-1.5 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              <span>تاریخچه انجام‌شده و لغوشده ({toPersianDigits(historyEntries.length)} نفر)</span>
              {showHistory ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
            </button>
            {showHistory && (
              <div className="divide-y divide-slate-200/60 dark:divide-slate-800/80 mt-1">
                {historyEntries.slice(0, 12).map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-500 dark:text-slate-400"
                  >
                    <span className="break-words">
                      <strong className="font-mono-num">#{toPersianDigits(entry.number)}</strong> · {entry.customerName}
                      {entry.serviceName ? ` (${entry.serviceName})` : ''}
                    </span>
                    <span className={`font-bold ${STATUS_CLASS[entry.status]}`}>
                      {STATUS_LABEL[entry.status]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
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
