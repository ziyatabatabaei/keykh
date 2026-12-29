import { memo } from 'react';
import { Tenant } from '@/src/types/contracts';

interface AdminDomainApprovalRowProps {
  tenant: Tenant;
  onUpdateDomainStatus: (
    tenantId: string,
    status: 'pending_dns' | 'active' | 'unconfigured',
  ) => void;
}

export const AdminDomainApprovalRow = memo(function AdminDomainApprovalRow({
  tenant,
  onUpdateDomainStatus,
}: AdminDomainApprovalRowProps) {
  if (!tenant.customDomain) return null;

  return (
    <div className="pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">دامنه اختصاصی: </span>
        <span dir="ltr" className="font-mono-num font-bold text-slate-900 dark:text-slate-100">
          {tenant.customDomain}
        </span>
        <span
          className={`mr-2 inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold ${
            tenant.customDomainStatus === 'active'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              : tenant.customDomainStatus === 'pending_dns'
                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          {tenant.customDomainStatus === 'active'
            ? 'تایید و متصل'
            : tenant.customDomainStatus === 'pending_dns'
              ? 'در انتظار بررسی DNS'
              : 'غیرفعال'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {tenant.customDomainStatus !== 'active' && (
          <button
            type="button"
            onClick={() => onUpdateDomainStatus(tenant.id, 'active')}
            className="min-h-[30px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
          >
            تایید و فعال‌سازی دامنه
          </button>
        )}
        {tenant.customDomainStatus !== 'pending_dns' && (
          <button
            type="button"
            onClick={() => onUpdateDomainStatus(tenant.id, 'pending_dns')}
            className="min-h-[30px] rounded-lg border border-amber-400 text-amber-800 dark:text-amber-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
          >
            در انتظار DNS
          </button>
        )}
        {tenant.customDomainStatus !== 'unconfigured' && (
          <button
            type="button"
            onClick={() => onUpdateDomainStatus(tenant.id, 'unconfigured')}
            className="min-h-[30px] rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
          >
            غیرفعال‌سازی
          </button>
        )}
      </div>
    </div>
  );
});
