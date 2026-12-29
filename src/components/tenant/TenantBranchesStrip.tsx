import { memo, useMemo } from 'react';
import { ArrowLeft, Building2, CheckCircle2, Clock, MapPin } from 'lucide-react';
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
  const familyBranches = useMemo(() => {
    // Do not leak sibling branches on an unapproved/rejected child page.
    if (
      tenant.parentTenantId &&
      (tenant.branchLinkStatus === 'pending' || tenant.branchLinkStatus === 'rejected')
    ) {
      return [];
    }
    const family = getTenantBranchFamily({ tenants: db.tenants }, tenant.id);
    return family.approvedBranches.filter((b) => b.isActive);
  }, [db.tenants, tenant.branchLinkStatus, tenant.id, tenant.parentTenantId]);

  const siblingSuggestion = useMemo(() => {
    if (!currentBranchDayFull || familyBranches.length < 2 || !selectedDate) return null;
    for (const branch of familyBranches) {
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
  }, [currentBranchDayFull, db.appointments, db.resources, db.services, familyBranches, selectedDate, tenant.id]);

  if (familyBranches.length < 2) return null;

  return (
    <section
      data-swipe-ignore="true"
      aria-label="تمام شعب این مجموعه"
      className="kk-surface rounded-2xl p-3 sm:p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50">
          <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
          <span>شعب این مجموعه ({toPersianDigits(familyBranches.length)})</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          نمایش و جابه‌جایی سریع بین همه شعب
        </span>
      </div>

      {siblingSuggestion && (
        <div className="rounded-xl bg-emerald-50/85 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-200 font-bold min-w-0">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">
              این روز در این شعبه تکمیل است؛ اولین وقت خالی در «{siblingSuggestion.branch.branchLabel || siblingSuggestion.branch.name}» ساعت {toPersianDigits(siblingSuggestion.startTime)} است.
            </span>
          </div>
          {onOpenTenant && (
            <button
              type="button"
              onClick={() => onOpenTenant(siblingSuggestion.branch.slug)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              <span>رزرو در آن شعبه</span>
              <ArrowLeft className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      <div
        data-swipe-ignore="true"
        className="flex overflow-x-auto gap-2 pb-0.5 kk-scrollbar-none sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible sm:pb-0"
      >
        {familyBranches.map((branch) => {
          const isCurrent = branch.id === tenant.id;
          const isMain = !branch.parentTenantId;
          return (
            <button
              key={branch.id}
              type="button"
              disabled={isCurrent || !onOpenTenant}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onOpenTenant?.(branch.slug)}
              className={`shrink-0 min-w-[205px] max-w-[260px] sm:min-w-0 sm:max-w-none text-right rounded-xl px-3 py-2 border transition-colors flex items-center justify-between gap-2 ${
                isCurrent
                  ? 'border-teal-700/70 bg-teal-50/75 dark:border-blue-400/70 dark:bg-blue-950/35 cursor-default'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/45 dark:bg-slate-950/30 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100 break-words">
                  <span>{branch.branchLabel || branch.name}</span>
                  {isMain && (
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      (مرکزی)
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="break-words">
                    {branch.city}{branch.neighborhood ? `، ${branch.neighborhood}` : ''}
                  </span>
                </div>
              </div>
              {isCurrent ? (
                <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
});
