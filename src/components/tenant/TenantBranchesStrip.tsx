import { memo, useMemo } from 'react';
import { ArrowLeft, Building2, Clock, MapPin } from 'lucide-react';
import type { KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import { getTenantBranchFamily } from '@/src/lib/access';
import { generateAvailableSlots, toPersianDigits } from '@/src/lib/booking';

interface TenantBranchesStripProps {
  db: Pick<KeyKhalieDatabase, 'tenants' | 'services' | 'appointments' | 'resources'>;
  tenant: Tenant;
  selectedDate: string;
  currentBranchDayFull: boolean;
  onOpenTenant?: (slug: string) => void;
}

export const TenantBranchesStrip = memo(function TenantBranchesStrip({
  db,
  tenant,
  selectedDate,
  currentBranchDayFull,
  onOpenTenant,
}: TenantBranchesStripProps) {
  const approvedBranches = useMemo(() => {
    const isMulti =
      tenant.businessStructure === 'multi_branch' || Boolean(tenant.parentTenantId);
    if (!isMulti) return [];
    const family = getTenantBranchFamily({ tenants: db.tenants }, tenant.id);
    return family.branches.filter(
      (b) => b.isActive && (!b.parentTenantId || b.branchLinkStatus === 'approved'),
    );
  }, [db.tenants, tenant.businessStructure, tenant.id, tenant.parentTenantId]);

  const siblingSuggestion = useMemo(() => {
    if (!currentBranchDayFull || approvedBranches.length < 2 || !selectedDate) return null;
    for (const branch of approvedBranches) {
      if (branch.id === tenant.id) continue;
      const svc = db.services.find((s) => s.tenantId === branch.id && s.isActive);
      if (!svc) continue;
      const slots = generateAvailableSlots({
        tenant: branch,
        date: selectedDate,
        durationMinutes: Math.max(15, svc.durationMinutes || 30),
        appointments: db.appointments,
        resources: db.resources,
        serviceId: svc.id,
      });
      const firstOpen = slots.find((s) => s.available);
      if (firstOpen) {
        return {
          branch,
          startTime: firstOpen.startTime,
        };
      }
    }
    return null;
  }, [approvedBranches, currentBranchDayFull, db.appointments, db.resources, db.services, selectedDate, tenant.id]);

  if (approvedBranches.length < 2) return null;

  return (
    <section
      data-swipe-ignore="true"
      aria-label="سایر شعب این مجموعه"
      className="kk-surface rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
          <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>سایر شعب این مجموعه ({toPersianDigits(approvedBranches.length)})</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          انتقال سریع به صفحه رزرو هر شعبه
        </span>
      </div>

      {siblingSuggestion && (
        <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-bold min-w-0">
            <Clock className="w-4 h-4 shrink-0" />
            <span className="break-words">
              این روز در این شعبه تکمیل است؛ اولین نوبت خالی در «{siblingSuggestion.branch.branchLabel || siblingSuggestion.branch.name}» ساعت {toPersianDigits(siblingSuggestion.startTime)} است.
            </span>
          </div>
          {onOpenTenant && (
            <button
              type="button"
              onClick={() => onOpenTenant(siblingSuggestion.branch.slug)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              <span>رزرو در آن شعبه</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {approvedBranches.map((branch) => {
          const isCurrent = branch.id === tenant.id;
          return (
            <button
              key={branch.id}
              type="button"
              disabled={isCurrent || !onOpenTenant}
              onClick={() => onOpenTenant?.(branch.slug)}
              className={`text-right rounded-xl px-3.5 py-2.5 border transition-colors flex items-center justify-between gap-2 ${
                isCurrent
                  ? 'border-teal-700/60 bg-teal-50/60 dark:border-blue-400/60 dark:bg-blue-950/30 cursor-default'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 break-words">
                  {branch.branchLabel || branch.name}
                  {isCurrent ? ' (همین شعبه)' : ''}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{branch.city}، {branch.neighborhood}</span>
                </div>
              </div>
              {!isCurrent && (
                <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
});
