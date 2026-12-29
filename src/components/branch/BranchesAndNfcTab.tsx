import { lazy, memo, Suspense, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  Unlink,
  X,
} from 'lucide-react';
import {
  Appointment,
  BranchBaseRole,
  BranchRoleDefinition,
  BusinessStructure,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';
import { getTenantBranchFamily } from '@/src/lib/access';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';

const RolePermissionsEditor = lazy(() =>
  import('@/src/components/branch/RolePermissionsEditor').then((m) => ({
    default: m.RolePermissionsEditor,
  })),
);

const BranchCreateModal = lazy(() =>
  import('@/src/components/branch/BranchCreateModal').then((m) => ({
    default: m.BranchCreateModal,
  })),
);

const BranchTeamMembersCard = lazy(() =>
  import('@/src/components/branch/BranchTeamMembersCard').then((m) => ({
    default: m.BranchTeamMembersCard,
  })),
);

interface BranchesAndNfcTabProps {
  tenant: Tenant;
  allTenants: Tenant[];
  appointments: Appointment[];
  users?: User[];
  memberships?: TenantMembership[];
  branchLabel?: string;
  userBranchRole?: 'admin' | BranchBaseRole | null;
  canManageBranches?: boolean;
  mergedRoles?: BranchRoleDefinition[];
  branchActions?: BranchActionsApi;
  onUpdateBusinessStructure?: (
    structure: BusinessStructure,
    initialBranchLabel?: string,
  ) => { ok: boolean; error?: string };
  onSaveBrandRoleDefinitions?: (
    roles: BranchRoleDefinition[],
  ) => { ok: boolean; error?: string };
  onOpenTenant: (slug: string) => void;
  onSwitchBranch?: (tenantId: string) => void;
  onCreateBranch?: () => void;
}

export const BranchesAndNfcTab = memo(function BranchesAndNfcTab({
  tenant,
  allTenants,
  appointments,
  users = [],
  memberships = [],
  branchLabel: initialBranchLabel,
  userBranchRole,
  canManageBranches = false,
  mergedRoles = [],
  branchActions,
  onUpdateBusinessStructure,
  onSaveBrandRoleDefinitions,
  onOpenTenant,
  onSwitchBranch,
  onCreateBranch,
}: BranchesAndNfcTabProps) {
  const branchLabel = initialBranchLabel ?? tenant.branchLabel ?? tenant.neighborhood ?? 'شعبه مرکزی';
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [structureError, setStructureError] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [joinLabelInput, setJoinLabelInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [syncServices, setSyncServices] = useState(true);
  const [syncWorkingDays, setSyncWorkingDays] = useState(true);
  const [syncTargetIds, setSyncTargetIds] = useState<string[]>([]);
  const [syncNotice, setSyncNotice] = useState('');

  const isMultiBranch =
    tenant.businessStructure === 'multi_branch' || Boolean(tenant.parentTenantId);
  const isChildBranch = Boolean(tenant.parentTenantId);
  const isRootBrand = !tenant.parentTenantId && isMultiBranch;
  const isOwnerOrAdmin = userBranchRole === 'owner' || userBranchRole === 'admin';
  const effectiveUpdateStructure = branchActions?.handleUpdateBusinessStructure
    ? (structure: BusinessStructure, label?: string) =>
        branchActions.handleUpdateBusinessStructure(tenant.id, structure, label)
    : onUpdateBusinessStructure;
  const effectiveSaveRoles = branchActions?.handleSaveBrandRoleDefinitions
    ? (roles: BranchRoleDefinition[]) =>
        branchActions.handleSaveBrandRoleDefinitions(tenant.id, roles)
    : onSaveBrandRoleDefinitions;

  const family = useMemo(
    () => getTenantBranchFamily({ tenants: allTenants }, tenant.id),
    [allTenants, tenant.id],
  );
  const ownerBranches = useMemo(
    () => (family.branches.length > 0 ? family.branches : [tenant]),
    [family.branches, tenant],
  );
  const activeChildCount = useMemo(
    () =>
      ownerBranches.filter(
        (b) => b.id !== tenant.id && b.branchLinkStatus !== 'rejected',
      ).length,
    [ownerBranches, tenant.id],
  );

  const branchMetrics = useMemo(() => {
    const ids = new Set(ownerBranches.map((b) => b.id));
    const scopedAppts = appointments.filter((a) => ids.has(a.tenantId));
    const totalRevenue = scopedAppts
      .filter((a) => a.status === 'completed' || a.paymentStatus === 'paid')
      .reduce((sum, a) => sum + (Number(a.price) || 0), 0);
    return {
      branchesCount: ownerBranches.length,
      totalBookings: scopedAppts.length,
      totalRevenue,
    };
  }, [ownerBranches, appointments]);

  const canEditRoles = isOwnerOrAdmin;
  const rootInviteCode = family.rootTenant?.branchInviteCode ?? tenant.branchInviteCode ?? '';
  const canOpenBranchCreate =
    isMultiBranch &&
    canManageBranches &&
    ((!isChildBranch && Boolean(branchActions?.handleCreateChildBranch)) || Boolean(onCreateBranch));

  const handleCopyInviteCode = () => {
    if (!rootInviteCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(rootInviteCode).catch(() => undefined);
    }
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            {isMultiBranch ? 'مدیریت شعب، نقش‌ها و اعضای تیم' : 'ساختار مجموعه و اعضای تیم'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-6">
            {isMultiBranch
              ? `مدیریت شعب، دعوت شعبه جدید و سطوح دسترسی تیم برای «${tenant.name}».`
              : `مدیریت اعضای تیم «${tenant.name}» و امکان تبدیل کسب‌وکار به ساختار چندشعبه‌ای یا اتصال به برند مادر.`}
          </p>
        </div>

        {canOpenBranchCreate && (
          <button
            type="button"
            onClick={() => {
              if (!isChildBranch && branchActions?.handleCreateChildBranch) {
                setCreateModalOpen(true);
              } else {
                onCreateBranch?.();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ثبت شعبه جدید</span>
          </button>
        )}
      </div>

      {/* Pending or rejected child branch status banner */}
      {isChildBranch &&
        (tenant.branchLinkStatus === 'pending' || tenant.branchLinkStatus === 'rejected') && (
          <section className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="font-extrabold text-slate-900 dark:text-slate-50">
                {tenant.branchLinkStatus === 'pending'
                  ? 'درخواست اتصال این صفحه به برند مادر در انتظار تایید است'
                  : 'درخواست اتصال این صفحه به برند مادر رد شده است'}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-5">
                {tenant.branchLinkStatus === 'pending'
                  ? 'پس از تایید مالک کل برند، این صفحه به‌عنوان شعبه رسمی در لیست شعب برند نمایش داده می‌شود.'
                  : 'می‌توانید درخواست قبلی را لغو کنید و به‌صورت مستقل ادامه دهید یا با کد دعوت دیگری اقدام کنید.'}
              </p>
            </div>
            {branchActions?.handleUnlinkBranch && isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => branchActions.handleUnlinkBranch(tenant.id)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-rose-600 hover:text-rose-700 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>لغو درخواست / بازگشت به صفحه مستقل</span>
              </button>
            )}
          </section>
        )}

      {/* Single-branch clean opt-in card + join by invite vs Multi-branch summary & family list */}
      {!isMultiBranch ? (
        <section className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800">
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
                  ساختار فعلی: کسب‌وکار تک‌شعبه‌ای
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-6">
                در حالت تک‌شعبه‌ای تمام رزروها و تنظیمات روی همین واحد متمرکز است. هر زمان شعبه دوم راه‌اندازی کردید، می‌توانید ساختار چندشعبه‌ای را فعال کنید.
              </p>
              {structureError && (
                <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {structureError}
                </div>
              )}
            </div>
            {effectiveUpdateStructure && canManageBranches && (
              <button
                type="button"
                onClick={() => {
                  const res = effectiveUpdateStructure('multi_branch', branchLabel.trim() || 'شعبه مرکزی');
                  if (!res.ok && res.error) setStructureError(res.error);
                  else setStructureError('');
                }}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Building2 className="w-4 h-4" />
                <span>تبدیل به ساختار چندشعبه‌ای</span>
              </button>
            )}
          </div>

          {branchActions?.handleRequestBranchLinkByInvite && isOwnerOrAdmin && (
            <div className="p-5 sm:px-6 bg-slate-50/50 dark:bg-slate-950/30 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                <Link2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                <span>اتصال به یک برند موجود با کد دعوت</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs">
                <div className="sm:col-span-4 space-y-1">
                  <label htmlFor="br-join-code" className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    کد دعوت برند (مثال: KKB-XXXXXX)
                  </label>
                  <input
                    id="br-join-code"
                    type="text"
                    dir="ltr"
                    value={inviteCodeInput}
                    onChange={(e) => {
                      setInviteCodeInput(e.target.value.toUpperCase());
                      setJoinError('');
                    }}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono-num"
                  />
                </div>
                <div className="sm:col-span-5 space-y-1">
                  <label htmlFor="br-join-label" className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    برچسب شعبه در برند (اختیاری)
                  </label>
                  <input
                    id="br-join-label"
                    type="text"
                    value={joinLabelInput}
                    onChange={(e) => setJoinLabelInput(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={() => {
                      const res = branchActions.handleRequestBranchLinkByInvite(
                        tenant.id,
                        inviteCodeInput,
                        joinLabelInput,
                      );
                      if (!res.ok) {
                        setJoinError(res.error ?? 'کد دعوت معتبر نیست.');
                      } else {
                        setJoinError('');
                        setInviteCodeInput('');
                        setJoinLabelInput('');
                      }
                    }}
                    className="w-full min-h-[38px] rounded-xl border border-teal-700 dark:border-blue-400 text-teal-800 dark:text-blue-300 hover:bg-teal-50 dark:hover:bg-blue-950/30 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    ارسال درخواست اتصال
                  </button>
                </div>
              </div>
              {joinError && (
                <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {joinError}
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800">
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
            <div className="p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">تعداد شعب برند</div>
              <div className="text-xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {toPersianDigits(branchMetrics.branchesCount)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">مجموع رزروها</div>
              <div className="text-xl font-black text-teal-700 dark:text-blue-400 tabular-nums">
                {toPersianDigits(branchMetrics.totalBookings)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">فروش تجمیعی</div>
              <div className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums">
                {formatPersianPrice(branchMetrics.totalRevenue)}
              </div>
            </div>
          </div>

          {isRootBrand && isOwnerOrAdmin && branchActions?.handleGenerateBranchInviteCode && (
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/40 dark:bg-slate-950/25 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <KeyRound className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    کد دعوت اتصال شعبه جدید به این برند
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {rootInviteCode
                      ? 'مدیران شعب دیگر می‌توانند این کد را هنگام ثبت‌نام یا از پنل خود ثبت کنند.'
                      : 'برای پذیرش درخواست اتصال از شعب مستقل، یک کد دعوت امن بسازید.'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {rootInviteCode && (
                  <>
                    <span
                      dir="ltr"
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-black font-mono-num text-slate-900 dark:text-slate-100"
                    >
                      {rootInviteCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyInviteCode}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {copiedInvite ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedInvite ? 'کپی شد' : 'کپی کد'}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    branchActions.handleGenerateBranchInviteCode(family.rootTenant?.id ?? tenant.id)
                  }
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{rootInviteCode ? 'تغییر کد دعوت' : 'صدور کد دعوت'}</span>
                </button>
              </div>
            </div>
          )}

          {isRootBrand &&
            isOwnerOrAdmin &&
            family.pendingBranches.length > 0 &&
            branchActions?.handleReviewBranchLink && (
              <div className="divide-y divide-amber-200/70 dark:divide-amber-900/50 bg-amber-50/45 dark:bg-amber-950/20">
                <div className="px-5 py-2.5 text-xs font-extrabold text-amber-900 dark:text-amber-200">
                  درخواست‌های اتصال در انتظار تایید ({toPersianDigits(family.pendingBranches.length)})
                </div>
                {family.pendingBranches.map((pendingBranch) => (
                  <div
                    key={pendingBranch.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-slate-900 dark:text-slate-100 break-words">
                        {pendingBranch.name}
                        {pendingBranch.branchLabel ? ` — ${pendingBranch.branchLabel}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {pendingBranch.city}، {pendingBranch.neighborhood} · /business/{pendingBranch.slug}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => branchActions.handleReviewBranchLink(pendingBranch.id, 'approved')}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تایید اتصال</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => branchActions.handleReviewBranchLink(pendingBranch.id, 'rejected')}
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-3 py-1 text-xs font-bold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>رد</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {ownerBranches.map((b) => {
              const count = appointments.filter((a) => a.tenantId === b.id).length;
              const isRoot = !b.parentTenantId;
              return (
                <div key={b.id} className="px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-slate-900 dark:text-slate-100 break-words flex flex-wrap items-center gap-1.5">
                        <span>
                          {b.name} {b.branchLabel ? `— ${b.branchLabel}` : ''} {b.id === tenant.id ? '· (شعبه فعلی)' : ''}
                        </span>
                        {b.isVerifiedByAdmin && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-teal-700 dark:text-blue-400">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            <span>تایید پلتفرم</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isRoot ? 'شعبه مرکزی' : 'شعبه زیرمجموعه'} · {b.city}، {b.neighborhood} · {toPersianDigits(count)} رزرو
                        {b.branchLinkStatus === 'pending' ? ' · در انتظار تایید' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {b.id !== tenant.id && onSwitchBranch && (
                      <button
                        type="button"
                        onClick={() => onSwitchBranch(b.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-700 cursor-pointer whitespace-nowrap"
                      >
                        <span>مدیریت شعبه</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenTenant(b.slug)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>مشاهده صفحه</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    {!isRoot && isOwnerOrAdmin && branchActions?.handleUnlinkBranch && (
                      <button
                        type="button"
                        onClick={() => branchActions.handleUnlinkBranch(b.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>جداسازی</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {isOwnerOrAdmin &&
            ownerBranches.length > 1 &&
            branchActions?.handleSyncBranchFromRoot && (
              <div className="px-5 py-4 bg-slate-50/45 dark:bg-slate-950/25 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-slate-100">
                    <RefreshCw className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                    <span>همگام‌سازی انتخابی از شعبه فعلی به سایر شعب</span>
                    <FieldInfoPopover
                      title="همگام‌سازی انتخابی شعب"
                      description="خدمات فعال جدید (بدون ایجاد آیتم تکراری) یا برنامه ساعات کاری هفتگی شعبه فعلی را روی شعب انتخاب‌شده اعمال می‌کند."
                    />
                  </div>
                  {syncNotice && (
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      {syncNotice}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={syncServices}
                      onChange={(e) => setSyncServices(e.target.checked)}
                      className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
                    />
                    <span>خدمات فعال</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={syncWorkingDays}
                      onChange={(e) => setSyncWorkingDays(e.target.checked)}
                      className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
                    />
                    <span>ساعات کاری هفتگی</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3 mr-auto">
                    {ownerBranches
                      .filter((b) => b.id !== tenant.id && b.branchLinkStatus !== 'rejected')
                      .map((b) => {
                        const checked =
                          syncTargetIds.length === 0 || syncTargetIds.includes(b.id);
                        return (
                          <label
                            key={b.id}
                            className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const allOthers = ownerBranches
                                  .filter((x) => x.id !== tenant.id && x.branchLinkStatus !== 'rejected')
                                  .map((x) => x.id);
                                const current =
                                  syncTargetIds.length === 0 ? allOthers : syncTargetIds;
                                const next = current.includes(b.id)
                                  ? current.filter((id) => id !== b.id)
                                  : [...current, b.id];
                                setSyncTargetIds(next);
                              }}
                              className="w-3.5 h-3.5 accent-teal-700 dark:accent-blue-500 rounded"
                            />
                            <span>{b.branchLabel || b.name}</span>
                          </label>
                        );
                      })}
                    <button
                      type="button"
                      onClick={() => {
                        const allOthers = ownerBranches
                          .filter((x) => x.id !== tenant.id && x.branchLinkStatus !== 'rejected')
                          .map((x) => x.id);
                        const targets = syncTargetIds.length > 0 ? syncTargetIds : allOthers;
                        const res = branchActions.handleSyncBranchFromRoot(tenant.id, targets, {
                          services: syncServices,
                          workingDays: syncWorkingDays,
                        });
                        if (res.ok) {
                          setSyncNotice(`همگام‌سازی برای ${toPersianDigits(res.syncedCount ?? targets.length)} شعبه انجام شد.`);
                          window.setTimeout(() => setSyncNotice(''), 2500);
                        }
                      }}
                      className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1 text-[11px] font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>اعمال همگام‌سازی</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {!tenant.parentTenantId && effectiveUpdateStructure && canManageBranches && (
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/30 text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                {activeChildCount > 0
                  ? `امکان بازگشت به تک‌شعبه‌ای تا زمان وجود ${toPersianDigits(activeChildCount)} شعبه زیرمجموعه فعال نیست.`
                  : 'می‌توانید در صورت نداشتن شعبه زیرمجموعه، مجموعه را به حالت تک‌شعبه‌ای برگردانید.'}
              </span>
              <button
                type="button"
                disabled={activeChildCount > 0}
                onClick={() => {
                  const res = effectiveUpdateStructure('single');
                  if (!res.ok && res.error) setStructureError(res.error);
                  else setStructureError('');
                }}
                className="rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                بازگشت به تک‌شعبه‌ای
              </button>
            </div>
          )}
        </section>
      )}


      {branchActions?.handleUpsertBranchMember && (
        <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
          <BranchTeamMembersCard
            tenant={tenant}
            users={users}
            memberships={memberships}
            roles={mergedRoles}
            allTenants={allTenants}
            userBranchRole={userBranchRole}
            canManageMembers={canManageBranches || isOwnerOrAdmin}
            onUpsertMember={(payload) =>
              branchActions.handleUpsertBranchMember(tenant.id, payload)
            }
            onRemoveMember={(uid) =>
              branchActions.handleRemoveBranchMember(tenant.id, uid)
            }
          />
        </Suspense>
      )}

      {isMultiBranch && canEditRoles && effectiveSaveRoles && (
        <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
          <RolePermissionsEditor
            scope="brand"
            roles={mergedRoles}
            canEdit={canEditRoles}
            onSaveRoles={(nextRoles) => effectiveSaveRoles(nextRoles)}
          />
        </Suspense>
      )}

      {createModalOpen && !isChildBranch && branchActions?.handleCreateChildBranch && (
        <Suspense fallback={null}>
          <BranchCreateModal
            isOpen={createModalOpen}
            rootTenant={family.rootTenant ?? tenant}
            onClose={() => setCreateModalOpen(false)}
            onCreateBranch={(payload) =>
              branchActions.handleCreateChildBranch(family.rootTenant?.id ?? tenant.id, payload)
            }
            onSwitchToTenant={onSwitchBranch}
          />
        </Suspense>
      )}
    </div>
  );
});
