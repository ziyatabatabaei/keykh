import { memo } from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { getEffectiveRolePermissions } from '@/src/lib/access';
import { KeyKhalieDatabase, Tenant, User } from '@/src/types/contracts';

interface ManagerBranchSwitcherProps {
  db: KeyKhalieDatabase;
  currentUser: User;
  tenants: Tenant[];
  activeTenant: Tenant;
  variant: 'sidebar' | 'mobile';
  onSelectTenant: (tenantId: string) => void;
}

export const ManagerBranchSwitcher = memo(function ManagerBranchSwitcher({
  db,
  currentUser,
  tenants,
  activeTenant,
  variant,
  onSelectTenant,
}: ManagerBranchSwitcherProps) {
  const isAdmin = currentUser.role === 'admin';
  if (!isAdmin && tenants.length <= 1) {
    return null;
  }

  const effective = getEffectiveRolePermissions(db, currentUser, activeTenant.id);
  const roleLabel =
    currentUser.role === 'admin'
      ? 'ادمین کل پلتفرم'
      : effective.roleDefinition?.name ??
        (effective.role === 'owner'
          ? 'مالک کل برند'
          : effective.role === 'staff'
            ? 'همکار شعبه'
            : 'مدیر شعبه');

  const options = tenants.map((t) => {
    const branchTag = t.branchLabel?.trim() || (t.isPrimaryBranch ? 'شعبه مرکزی' : t.neighborhood);
    const pendingTag = t.branchLinkStatus === 'pending' ? ' · در انتظار تایید' : '';
    return {
      value: t.id,
      label: branchTag && branchTag !== t.name ? `${t.name} — ${branchTag}` : t.name,
      hint: `${t.city}${pendingTag}`,
      keywords: `${t.slug} ${t.branchLabel ?? ''} ${t.neighborhood}`,
    };
  });

  if (variant === 'mobile') {
    return (
      <div className="lg:hidden mb-4 kk-surface rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
            <Building2 className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
            <span>{isAdmin ? 'انتخاب کسب‌وکار (ادمین)' : 'تعویض شعبه فعال'}</span>
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-blue-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{roleLabel}</span>
          </span>
        </div>
        <SmartSelect
          compact
          searchable={tenants.length > 5}
          value={activeTenant.id}
          title={isAdmin ? 'انتخاب کسب‌وکار برای مدیریت' : 'انتخاب شعبه فعال'}
          onChange={onSelectTenant}
          options={options}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-600 dark:text-slate-300">
          {isAdmin ? 'انتخاب کسب‌وکار (ادمین کل)' : 'شعبه فعال مدیریت'}
        </span>
        <span className="font-bold text-teal-700 dark:text-blue-400">
          {roleLabel}
        </span>
      </div>
      <SmartSelect
        compact
        searchable={tenants.length > 5}
        value={activeTenant.id}
        title={isAdmin ? 'انتخاب کسب‌وکار برای پیش‌نمایش پنل' : 'تعویض شعبه فعال'}
        onChange={onSelectTenant}
        options={options}
      />
      {activeTenant.branchLinkStatus === 'pending' && (
        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 leading-5">
          این شعبه در انتظار تایید اتصال توسط مالک برند یا ادمین است.
        </div>
      )}
    </div>
  );
});
