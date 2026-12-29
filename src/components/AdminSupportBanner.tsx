import { memo, useMemo } from 'react';
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import type { KeyKhalieDatabase, Tenant, User } from '@/src/types/contracts';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';
import { computeBranchHealthDiagnostics } from '@/src/lib/branchDiagnostics';

interface AdminSupportBannerProps {
  db: Pick<KeyKhalieDatabase, 'services' | 'resources' | 'tenants'>;
  currentUser: User | null;
  activeTenant: Tenant;
  supportMode?: boolean;
  onJumpToTab: (tab: ManagerTab) => void;
  onReturnToAdmin?: () => void;
}

export const AdminSupportBanner = memo(function AdminSupportBanner({
  db,
  currentUser,
  activeTenant,
  supportMode = false,
  onJumpToTab,
  onReturnToAdmin,
}: AdminSupportBannerProps) {
  const health = useMemo(
    () => computeBranchHealthDiagnostics(db, activeTenant),
    [activeTenant, db],
  );

  if (currentUser?.role !== 'admin') return null;

  const branchSuffix = activeTenant.branchLabel
    ? ` — ${activeTenant.branchLabel}`
    : '';

  return (
    <div
      role="status"
      className="sticky top-[68px] z-30 mb-5 rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 font-black text-amber-900 dark:text-amber-200">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {supportMode ? 'در حال پشتیبانی پنل:' : 'نمای مدیریت ادمین:'}{' '}
            {activeTenant.name}
            {branchSuffix}
          </span>
        </span>
        {health.issues.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {health.issues.slice(0, 3).map((issue) => (
              <button
                key={issue.code}
                type="button"
                onClick={() => onJumpToTab(issue.targetTab)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer border ${
                  issue.severity === 'critical'
                    ? 'border-rose-300 bg-rose-100/80 text-rose-800 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
                    : 'border-amber-300 bg-amber-100/80 text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-100'
                }`}
              >
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>{issue.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {onReturnToAdmin && (
        <button
          type="button"
          onClick={onReturnToAdmin}
          className="shrink-0 min-h-[34px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 hover:bg-amber-950 dark:bg-amber-300 dark:hover:bg-amber-200 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>بازگشت به پنل ادمین</span>
        </button>
      )}
    </div>
  );
});
