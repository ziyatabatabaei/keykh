import { memo, useState } from 'react';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { CustomerLedgerEntry } from '@/src/types/contracts';
import { formatJalaliDate, formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { FormattedPriceInput } from '@/src/components/ui/ValidatedInputs';

interface CustomerLedgerBoxProps {
  customerName: string;
  ledgerBalance: number;
  ledgerEntries: CustomerLedgerEntry[];
  onAddEntry?: (entry: CustomerLedgerEntry) => void;
  onRemoveEntry?: (entryId: string) => void;
}

export const CustomerLedgerBox = memo(function CustomerLedgerBox({
  customerName,
  ledgerBalance,
  ledgerEntries,
  onAddEntry,
  onRemoveEntry,
}: CustomerLedgerBoxProps) {
  const [entryType, setEntryType] = useState<'debit' | 'credit'>('debit');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddEntry) return;
    const cleanAmount = Math.max(0, parseInt(amountStr.replace(/[^\d]/g, ''), 10) || 0);
    if (cleanAmount <= 0) return;

    const cleanNote =
      note.trim().slice(0, 180) ||
      (entryType === 'debit' ? 'ثبت مانده بدهی خدمت' : 'دریافت پرداخت / بستانکاری');

    onAddEntry({
      id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: entryType,
      amount: Math.min(2_000_000_000, cleanAmount),
      note: cleanNote,
      createdAt: new Date().toISOString(),
    });
    setAmountStr('');
    setNote('');
  };

  const isDebt = ledgerBalance < 0;
  const isCredit = ledgerBalance > 0;
  const absBalance = Math.abs(ledgerBalance);

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
          <Wallet className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>دفترچه مالی (بدهکار / بستانکار)</span>
        </div>
        <div
          className={`text-xs font-extrabold tabular-nums ${
            isDebt
              ? 'text-rose-700 dark:text-rose-400'
              : isCredit
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {isDebt
            ? `بدهکار ${formatPersianPrice(absBalance)}`
            : isCredit
              ? `بستانکار ${formatPersianPrice(absBalance)}`
              : 'حساب تسویه'}
        </div>
      </div>

      {onAddEntry && (
        <form onSubmit={handleSubmit} className="space-y-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setEntryType('debit')}
              className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition-colors cursor-pointer ${
                entryType === 'debit'
                  ? 'bg-rose-700 text-white dark:bg-rose-500 dark:text-slate-950 shadow-xs'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              بدهی (+ بدهکار شد)
            </button>
            <button
              type="button"
              onClick={() => setEntryType('credit')}
              className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition-colors cursor-pointer ${
                entryType === 'credit'
                  ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-xs'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              پرداخت / بستانکار
            </button>
          </div>

          <FormattedPriceInput
            label="مبلغ تراکنش (تومان)"
            min={1000}
            value={amountStr}
            onValueChange={(digits) => setAmountStr(digits)}
          />

          <div className="space-y-1">
            <label
              htmlFor="crm-ledger-note"
              className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              شرح سند (اختیاری)
            </label>
            <input
              id="crm-ledger-note"
              type="text"
              maxLength={180}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-blue-400"
            />
          </div>

          <button
            type="submit"
            disabled={!(parseInt(amountStr.replace(/[^\d]/g, ''), 10) > 0)}
            className="w-full min-h-[38px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-45 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ثبت در دفترچه {customerName}</span>
          </button>
        </form>
      )}

      {ledgerEntries.length === 0 ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          هنوز سند بدهی یا پرداختی در دفترچه مالی این مشتری ثبت نشده است.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto">
          {ledgerEntries.map((entry) => {
            const isDebit = entry.type === 'debit';
            return (
              <div
                key={entry.id}
                className="py-2 flex items-start justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div
                    className={`font-bold tabular-nums ${
                      isDebit
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {isDebit ? 'بدهی: ' : 'پرداخت / بستانکار: '}
                    {formatPersianPrice(entry.amount)}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 break-words leading-snug">
                    {entry.note}
                  </div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {formatJalaliDate(entry.createdAt.slice(0, 10))} ·{' '}
                    {toPersianDigits(entry.createdAt.slice(11, 16) || '۰۰:۰۰')}
                  </div>
                </div>
                {onRemoveEntry && (
                  <button
                    type="button"
                    onClick={() => onRemoveEntry(entry.id)}
                    aria-label={`حذف سند ${entry.note}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
