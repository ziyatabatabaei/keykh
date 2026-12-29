import React, { memo, useEffect, useMemo, useState } from 'react';
import { Check, Wallet } from 'lucide-react';
import { formatPersianPrice } from '@/src/lib/booking';
import {
  computeWalletRedemption,
  getCustomerWalletBalance,
  setPendingWalletRedeem,
} from '@/src/lib/walletCheckout';
import type { KeyKhalieDatabase, User } from '@/src/types/contracts';

interface BookingWalletCheckoutCardProps {
  db: KeyKhalieDatabase;
  tenantId: string;
  currentUser: User | null;
  payableAmount: number;
}

export const BookingWalletCheckoutCard = memo(function BookingWalletCheckoutCard({
  db,
  tenantId,
  currentUser,
  payableAmount,
}: BookingWalletCheckoutCardProps) {
  const [useWallet, setUseWallet] = useState(false);

  const walletBalance = useMemo(() => {
    if (!currentUser) return 0;
    return getCustomerWalletBalance(db, currentUser.id, tenantId);
  }, [currentUser, db, tenantId]);

  const { usableAmount, remainingPayable } = useMemo(
    () => computeWalletRedemption(walletBalance, payableAmount),
    [payableAmount, walletBalance],
  );

  useEffect(() => {
    if (!currentUser || !useWallet || usableAmount <= 0) {
      setPendingWalletRedeem(tenantId, 0);
      return;
    }
    setPendingWalletRedeem(tenantId, usableAmount);
  }, [currentUser, tenantId, usableAmount, useWallet]);

  useEffect(() => {
    return () => {
      setPendingWalletRedeem(tenantId, 0);
    };
  }, [tenantId]);

  if (!currentUser || walletBalance <= 0 || payableAmount <= 0) {
    return null;
  }

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2.5 space-y-1.5"
    >
      <button
        type="button"
        onClick={() => setUseWallet((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-right cursor-pointer"
        aria-pressed={useWallet}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span
            className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors ${
              useWallet
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900'
            }`}
          >
            {useWallet && <Check className="w-3.5 h-3.5" />}
          </span>
          <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span className="text-[12px] font-bold text-emerald-950 dark:text-emerald-100 break-words">
            کسر از کیف پول برند
          </span>
        </span>
        <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 shrink-0">
          {formatPersianPrice(walletBalance)}
        </span>
      </button>
      {useWallet && (
        <p className="text-[11px] text-emerald-900/85 dark:text-emerald-200/90 leading-relaxed break-words">
          مبلغ {formatPersianPrice(usableAmount)} از اعتبار کیف پول کسر می‌شود. باقی‌مانده قابل پرداخت:{' '}
          <strong className="font-extrabold">
            {remainingPayable > 0 ? formatPersianPrice(remainingPayable) : 'رایگان'}
          </strong>
        </p>
      )}
    </div>
  );
});
