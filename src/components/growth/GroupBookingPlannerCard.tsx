import { memo, useMemo, useState } from 'react';
import { CheckCircle2, Users } from 'lucide-react';
import type { KeyKhalieDatabase } from '@/src/types/contracts';
import { findAdjacentAvailableGroup } from '@/src/lib/phase6Helpers';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';

interface GroupBookingPlannerCardProps {
  db: KeyKhalieDatabase;
  tenantId: string;
  date: string;
  startTime?: string;
  durationMinutes: number;
  unitPrice: number;
  showPrices: boolean;
  note: string;
  onNoteChange: (val: string) => void;
}

const PARTY_OPTIONS = Array.from({ length: 8 }, (_, idx) => ({
  value: String(idx + 1),
  label: `${toPersianDigits(idx + 1)} نفر`,
}));

export const GroupBookingPlannerCard = memo(function GroupBookingPlannerCard({
  db,
  tenantId,
  date,
  startTime,
  durationMinutes,
  unitPrice,
  showPrices,
  note,
  onNoteChange,
}: GroupBookingPlannerCardProps) {
  const [partySizeStr, setPartySizeStr] = useState('1');
  const partySize = Math.max(1, Math.min(8, Number.parseInt(partySizeStr, 10) || 1));

  const match = useMemo(() => {
    if (!startTime || partySize <= 1) return null;
    return findAdjacentAvailableGroup(db, tenantId, date, startTime, durationMinutes, partySize);
  }, [date, db, durationMinutes, partySize, startTime, tenantId]);

  const handleAppendNote = () => {
    const label = `رزرو گروهی ${toPersianDigits(partySize)} نفر`;
    if (note.includes(label)) return;
    onNoteChange(note.trim() ? `${note.trim()} — ${label}` : label);
  };

  return (
    <div className="space-y-2 py-2.5 border-y border-slate-200/80 dark:border-slate-800/80">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Users className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>رزرو گروهی / کنارهمی</span>
          <FieldInfoPopover
            title="رزرو گروهی یا کنارهمی"
            description="تعداد همراهان (۱ تا ۸ نفر) را انتخاب کنید تا ظرفیت موازی یا میز/سیستم‌های کنارهم در همین ساعت بررسی شود."
          />
        </div>
        <div className="w-28 shrink-0">
          <SmartSelect
            ariaLabel="تعداد نفرات گروه"
            title="انتخاب تعداد نفرات"
            value={partySizeStr}
            onChange={setPartySizeStr}
            options={PARTY_OPTIONS}
          />
        </div>
      </div>

      {partySize > 1 && !startTime && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          برای بررسی ظرفیت کنارهمی، ابتدا یک ساعت آزاد انتخاب کنید.
        </p>
      )}

      {partySize > 1 && match && (
        <div className="space-y-1.5 text-[11.5px]">
          <div
            className={`font-semibold leading-5 ${
              match.available
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {match.available
              ? `ظرفیت کنارهمی برای ${toPersianDigits(partySize)} نفر موجود است (${toPersianDigits(match.totalFreeCapacity)} ${match.mode === 'seats' ? 'صندلی' : 'ظرفیت آزاد'}).`
              : `ظرفیت آزاد در این ساعت کمتر از ${toPersianDigits(partySize)} نفر است (${toPersianDigits(match.missingCount)} نفر کمبود).`}
          </div>
          {match.available && match.resources.length > 0 && (
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
              واحدهای پیشنهادی: {match.resources.map((r) => r.name).join('، ')}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {showPrices && unitPrice > 0 && (
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                برآورد گروهی: {formatPersianPrice(unitPrice * partySize)}
              </span>
            )}
            <button
              type="button"
              onClick={handleAppendNote}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-700/40 dark:border-blue-400/40 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:text-blue-300 hover:border-teal-700 cursor-pointer"
            >
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span>ثبت تعداد در یادداشت</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
