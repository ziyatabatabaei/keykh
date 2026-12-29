import { memo, useMemo, useState } from 'react';
import { ChevronDown, History, Repeat, Wallet } from 'lucide-react';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { getLastRepeatableBooking, isWalletSharedForTenant } from '@/src/lib/phase4Helpers';
import type { KeyKhalieDatabase, User } from '@/src/types/contracts';

interface CustomerWalletAndRepeatCardProps {
  db: KeyKhalieDatabase;
  currentUser: User;
  onRepeatBooking: (payload: {
    tenantSlug: string;
    serviceId?: string;
    resourceId?: string;
  }) => void;
}

const TX_LABELS: Record<string, string> = {
  cashback: 'کش‌بک وفاداری',
  refund: 'بازگشت بیعانه/وجه',
  redeem: 'استفاده در رزرو',
  manual_credit: 'شارژ دستی',
  manual_debit: 'کسر دستی',
};

export const CustomerWalletAndRepeatCard = memo(function CustomerWalletAndRepeatCard({
  db,
  currentUser,
  onRepeatBooking,
}: CustomerWalletAndRepeatCardProps) {
  const [showTxs, setShowTxs] = useState(false);

  const myWallets = useMemo(
    () => (db.customerWallets ?? []).filter((w) => w.customerId === currentUser.id),
    [db.customerWallets, currentUser.id],
  );

  const totalBalance = useMemo(
    () => myWallets.reduce((sum, w) => sum + Math.max(0, w.balance), 0),
    [myWallets],
  );

  const myTxs = useMemo(
    () =>
      (db.walletTransactions ?? [])
        .filter((tx) => tx.customerId === currentUser.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8),
    [db.walletTransactions, currentUser.id],
  );

  const lastAppt = useMemo(
    () => getLastRepeatableBooking(db, currentUser.id),
    [db, currentUser.id],
  );
  const lastTenant = useMemo(
    () => (lastAppt ? db.tenants.find((t) => t.id === lastAppt.tenantId) : undefined),
    [db.tenants, lastAppt],
  );

  if (!lastAppt && myWallets.length === 0) {
    return null;
  }

  return (
    <div className="kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
      {lastAppt && lastTenant && (
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-teal-800 dark:text-blue-300">
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span>تکرار سریع آخرین نوبت</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-50 break-words">
              {lastTenant.name} · {lastAppt.serviceName}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 break-words tabular-nums">
              {formatJalaliDate(lastAppt.date)} · ساعت{' '}
              <span className="font-mono-num">{toPersianDigits(lastAppt.startTime)}</span>
              {lastAppt.resourceName ? ` · ${lastAppt.resourceName}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onRepeatBooking({
                tenantSlug: lastTenant.slug,
                serviceId: lastAppt.serviceId,
                resourceId: lastAppt.resourceId,
              })
            }
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-extrabold shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>تکرار همین نوبت</span>
          </button>
        </div>
      )}

      {myWallets.length > 0 && (
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  کیف پول و اعتبار کش‌بک من
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  مجموع موجودی در {toPersianDigits(myWallets.length)} مجموعه
                </div>
              </div>
            </div>
            <div className="text-base font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatPersianPrice(totalBalance)}
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            {myWallets.map((w) => {
              const scopeTenant = db.tenants.find((t) => t.id === w.scopeTenantId);
              const shared = isWalletSharedForTenant(db, w.scopeTenantId);
              return (
                <div key={w.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 dark:text-slate-100 break-words">
                      {scopeTenant?.name ?? 'مجموعه'}
                    </span>
                    {shared && (
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-blue-300 mr-2">
                        (اعتبار مشترک شعب)
                      </span>
                    )}
                  </div>
                  <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatPersianPrice(w.balance)}
                  </span>
                </div>
              );
            })}
          </div>

          {myTxs.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowTxs((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>{showTxs ? 'بستن گردش اعتبار' : `مشاهده گردش اعتبار (${toPersianDigits(myTxs.length)})`}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTxs ? 'rotate-180' : ''}`} />
              </button>

              {showTxs && (
                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-[11.5px]">
                  {myTxs.map((tx) => (
                    <div key={tx.id} className="py-2 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100 break-words">
                          {TX_LABELS[tx.type] ?? tx.type}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 break-words">
                          {tx.description}
                        </div>
                      </div>
                      <span
                        className={`font-extrabold tabular-nums shrink-0 ${
                          tx.amount >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {tx.amount >= 0 ? '+' : '−'}
                        {formatPersianPrice(Math.abs(tx.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
