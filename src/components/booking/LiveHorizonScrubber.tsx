import { m } from '@/src/components/ui/MotionPrimitives';
import { toPersianDigits } from '@/src/lib/booking';
import { KK_SPRING_PILL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

export type HorizonPeriod = 'all' | 'morning' | 'afternoon' | 'evening';

interface SlotLike {
  startTime: string;
  available: boolean;
}

interface LiveHorizonScrubberProps {
  slots: SlotLike[];
  activePeriod: HorizonPeriod;
  onSelectPeriod: (period: HorizonPeriod) => void;
  accentHex?: string;
  layoutIdPrefix?: string;
}

export function classifySlotPeriod(startTime: string): Exclude<HorizonPeriod, 'all'> {
  const hour = Number.parseInt(startTime.split(':')[0] ?? '12', 10);
  if (!Number.isFinite(hour) || hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

const PERIOD_META: Array<{ key: HorizonPeriod; label: string }> = [
  { key: 'all', label: 'همه' },
  { key: 'morning', label: 'صبح' },
  { key: 'afternoon', label: 'ظهر' },
  { key: 'evening', label: 'عصر و شب' },
];

/**
 * Compact live time-horizon scrubber summarizing real open slot density
 * across morning / afternoon / evening with a morphing pill indicator.
 */
export function LiveHorizonScrubber({
  slots,
  activePeriod,
  onSelectPeriod,
  accentHex = '#0f766e',
  layoutIdPrefix = 'kk-horizon',
}: LiveHorizonScrubberProps) {
  if (slots.length <= 4) return null;

  const counts: Record<HorizonPeriod, { open: number; total: number }> = {
    all: { open: 0, total: slots.length },
    morning: { open: 0, total: 0 },
    afternoon: { open: 0, total: 0 },
    evening: { open: 0, total: 0 },
  };

  slots.forEach((slot) => {
    const p = classifySlotPeriod(slot.startTime);
    counts[p].total += 1;
    if (slot.available) {
      counts.all.open += 1;
      counts[p].open += 1;
    }
  });

  const visiblePeriods = PERIOD_META.filter(
    (item) => item.key === 'all' || counts[item.key].total > 0,
  );
  if (visiblePeriods.length <= 2) return null;

  return (
    <div
      role="tablist"
      aria-label="فیلتر سریع بازه زمانی روز"
      className="flex items-center gap-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/75 p-1"
    >
      {visiblePeriods.map((item) => {
        const isActive = activePeriod === item.key;
        const { open, total } = counts[item.key];
        const ratio = total > 0 ? open / total : 0;
        const isEmpty = open === 0;

        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              playUiSound('switch', { pan: item.key === 'morning' ? 0.2 : item.key === 'evening' ? -0.2 : 0 });
              onSelectPeriod(item.key);
            }}
            className={`relative flex-1 min-w-0 rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              isActive
                ? 'text-slate-900 dark:text-slate-50'
                : isEmpty
                  ? 'text-slate-400 dark:text-slate-500'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isActive && (
              <m.span
                layoutId={`${layoutIdPrefix}-pill`}
                transition={KK_SPRING_PILL}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
              />
            )}
            <span className="relative z-10 flex flex-col items-center gap-0.5 leading-tight">
              <span className="whitespace-nowrap truncate max-w-full">{item.label}</span>
              <span className="flex items-center gap-1 text-[10px] font-semibold tabular-nums opacity-80">
                <span>{toPersianDigits(open)}</span>
                <span
                  aria-hidden="true"
                  className="inline-block h-1 w-4 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"
                >
                  <span
                    className="block h-full origin-right rounded-full transition-transform duration-300"
                    style={{
                      backgroundColor: isEmpty ? '#94a3b8' : ratio >= 0.45 ? accentHex : '#f59e0b',
                      transform: `scaleX(${Math.max(0.08, ratio)})`,
                    }}
                  />
                </span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
