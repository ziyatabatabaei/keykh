import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

/**
 * Non-intrusive offline indicator positioned safely above the mobile bottom tab bar.
 */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-xl border border-amber-600/40 bg-amber-50 dark:bg-amber-950/90 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین — نمایش آخرین نوبت‌ها و داده‌های ذخیره‌شده</span>
    </div>
  );
}
