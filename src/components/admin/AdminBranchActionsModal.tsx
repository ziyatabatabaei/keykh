import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  History,
  Link2,
  Plus,
  Unlink,
  UserCog,
  X,
} from 'lucide-react';
import type { AuditLogEntry, KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { computeBranchHealthDiagnostics, getTenantTeamSummary } from '@/src/lib/branchDiagnostics';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { toPersianDigits } from '@/src/lib/booking';

const BranchCreateModal = lazy(() =>
  import('@/src/components/branch/BranchCreateModal').then((m) => ({
    default: m.BranchCreateModal,
  })),
);

interface AdminBranchActionsModalProps {
  db: KeyKhalieDatabase;
  tenant: Tenant | null;
  branchActions?: BranchActionsApi;
  onClose: () => void;
  onEnterSupportPanel?: (tenantId: string) => void;
}

export const AdminBranchActionsModal = memo(function AdminBranchActionsModal({
  db,
  tenant,
  branchActions,
  onClose,
  onEnterSupportPanel,
}: AdminBranchActionsModalProps) {
  const [attachParentId, setAttachParentId] = useState('');
  const [attachLabel, setAttachLabel] = useState('');
  const [newOwnerId, setNewOwnerId] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [remoteAuditLogs, setRemoteAuditLogs] = useState<AuditLogEntry[] | null>(null);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogsError, setAuditLogsError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenant || !isWordPressApiEnabled()) {
      setRemoteAuditLogs(null);
      setAuditLogsError(null);
      setAuditLogsLoading(false);
      return;
    }
    let active = true;
    setAuditLogsLoading(true);
    setAuditLogsError(null);
    void apiClient
      .fetchTenantAuditLogs(tenant.id, 12)
      .then((logs) => {
        if (!active) return;
        setRemoteAuditLogs(logs ?? []);
      })
      .catch((err) => {
        if (!active) return;
        setAuditLogsError(
          err instanceof Error && err.message
            ? err.message
            : 'دریافت تاریخچه تغییرات از سرور ناموفق بود.',
        );
      })
      .finally(() => {
        if (active) setAuditLogsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tenant]);

  const health = useMemo(
    () => (tenant ? computeBranchHealthDiagnostics(db, tenant) : null),
    [db, tenant],
  );
  const team = useMemo(
    () => (tenant ? getTenantTeamSummary(db, tenant) : []),
    [db, tenant],
  );

  const eligibleParents = useMemo(() => {
    if (!tenant) return [];
    return db.tenants.filter((t) => !t.parentTenantId && t.id !== tenant.id);
  }, [db.tenants, tenant]);

  const hasChildren = useMemo(() => {
    if (!tenant) return false;
    return db.tenants.some(
      (t) => t.parentTenantId === tenant.id && t.branchLinkStatus !== 'rejected',
    );
  }, [db.tenants, tenant]);

  const auditEntries = useMemo(() => {
    if (!tenant) return [];
    if (remoteAuditLogs && remoteAuditLogs.length > 0) {
      return remoteAuditLogs.slice(0, 12);
    }
    return (db.auditLogs ?? [])
      .filter((log) => log.targetId === tenant.id)
      .slice(0, 12);
  }, [db.auditLogs, remoteAuditLogs, tenant]);

  const eligibleOwners = useMemo(
    () => db.users.filter((u) => !u.isDisabled && u.role !== 'admin'),
    [db.users],
  );

  const handleGovernance = (
    payload: Parameters<BranchActionsApi['handleAdminBranchGovernance']>[0],
  ) => {
    if (!branchActions?.handleAdminBranchGovernance) return;
    const res = branchActions.handleAdminBranchGovernance(payload);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'خطا در اعمال تغییر ساختار.' });
      return;
    }
    setFeedback({ type: 'success', text: 'تغییرات با موفقیت ثبت شد.' });
    setAttachParentId('');
    setAttachLabel('');
    setNewOwnerId('');
  };

  return (
    <>
      <MotionPortalModal
        isOpen={Boolean(tenant && health)}
        onClose={onClose}
        ariaLabel={tenant ? `مدیریت ساختار و شعب ${tenant.name}` : 'مدیریت ساختار شعب'}
        panelClassName="relative w-full max-w-2xl rounded-3xl"
      >
        {tenant && health && (
          <div
            data-swipe-ignore="true"
            className="kk-surface rounded-3xl overflow-hidden max-h-[88dvh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-teal-700/12 dark:bg-blue-500/15 text-teal-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <GitBranch className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 break-words">
                    مدیریت ساختار، مالکیت و شعب «{tenant.name}»
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tenant.parentTenantId
                      ? 'شعبه زیرمجموعه'
                      : tenant.businessStructure === 'multi_branch'
                        ? 'شعبه مرکزی برند چندشعبه‌ای'
                        : 'کسب‌وکار مستقل تک‌شعبه‌ای'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن"
                className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
              {feedback && (
                <div
                  className={`px-5 py-3 font-bold ${
                    feedback.type === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* Health Diagnostics */}
              <section className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-slate-100">
                    عیب‌یابی سلامت شعبه
                  </span>
                  {onEnterSupportPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEnterSupportPanel(tenant.id);
                      }}
                      className="text-[11px] font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      ورود به پنل و رفع موارد
                    </button>
                  )}
                </div>
                {health.isHealthy ? (
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>این شعبه از نظر خدمات، منابع، ساعات کاری و وضعیت اتصال سالم است.</span>
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {health.issues.map((issue) => (
                      <li
                        key={issue.code}
                        className={`flex items-start gap-2 ${
                          issue.severity === 'critical'
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>{issue.title}:</strong> {issue.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Structure & Create Child Branch */}
              <section className="p-5 space-y-3">
                <div className="font-extrabold text-slate-900 dark:text-slate-100">
                  تغییر ساختار و ساخت شعبه جدید
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {!tenant.parentTenantId && (
                    <button
                      type="button"
                      onClick={() =>
                        handleGovernance({
                          tenantId: tenant.id,
                          action: 'set_structure',
                          businessStructure:
                            tenant.businessStructure === 'multi_branch' ? 'single' : 'multi_branch',
                        })
                      }
                      className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer"
                    >
                      {tenant.businessStructure === 'multi_branch'
                        ? 'بازگشت به ساختار تک‌شعبه‌ای'
                        : 'ارتقا به ساختار چندشعبه‌ای'}
                    </button>
                  )}
                  {!tenant.parentTenantId && branchActions?.handleCreateChildBranch && (
                    <button
                      type="button"
                      onClick={() => setCreateBranchOpen(true)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-2 font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ایجاد شعبه زیرمجموعه</span>
                    </button>
                  )}
                  {tenant.parentTenantId && (
                    <button
                      type="button"
                      onClick={() =>
                        handleGovernance({
                          tenantId: tenant.id,
                          action: 'detach',
                        })
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-3.5 py-2 font-bold cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>جداسازی از برند مادر</span>
                    </button>
                  )}
                </div>

                {!tenant.parentTenantId && !hasChildren && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        اتصال این کسب‌وکار به یک برند مادر
                      </label>
                      <SmartSelect
                        compact
                        searchable
                        value={attachParentId}
                        title="انتخاب برند مادر"
                        onChange={setAttachParentId}
                        options={eligibleParents.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.city})`,
                        }))}
                      />
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        برچسب شعبه (اختیاری)
                      </label>
                      <input
                        type="text"
                        value={attachLabel}
                        onChange={(e) => setAttachLabel(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={!attachParentId}
                        onClick={() =>
                          handleGovernance({
                            tenantId: tenant.id,
                            action: 'attach',
                            parentTenantId: attachParentId,
                            branchLabel: attachLabel,
                          })
                        }
                        className="w-full min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-teal-700 dark:border-blue-400 text-teal-800 dark:text-blue-300 px-3 py-1.5 font-bold disabled:opacity-45 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>اتصال</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Owner transfer & team summary */}
              <section className="p-5 space-y-3">
                <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-slate-100">
                  <UserCog className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>مالکیت اصلی و مدیران فعلی ({toPersianDigits(team.length)})</span>
                </div>
                {team.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                    {team.map((member) => (
                      <span key={member.userId}>
                        <strong>{member.name}</strong> ({member.roleLabel})
                      </span>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-1">
                  <div className="sm:col-span-8 space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      انتقال مالکیت اصلی این صفحه به کاربر دیگر
                    </label>
                    <SmartSelect
                      compact
                      searchable
                      value={newOwnerId}
                      title="انتخاب مالک جدید"
                      onChange={setNewOwnerId}
                      options={eligibleOwners.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${toPersianDigits(u.phone)})`,
                      }))}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      disabled={!newOwnerId}
                      onClick={() =>
                        handleGovernance({
                          tenantId: tenant.id,
                          action: 'set_owner',
                          newOwnerUserId: newOwnerId,
                        })
                      }
                      className="w-full min-h-[38px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1.5 font-bold disabled:opacity-45 cursor-pointer"
                    >
                      تغییر مالک اصلی
                    </button>
                  </div>
                </div>
              </section>

              {/* Audit Log */}
              {(auditEntries.length > 0 || auditLogsLoading || auditLogsError) && (
                <section className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-slate-100">
                      <History className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>آخرین تغییرات مدیریتی</span>
                    </div>
                    {auditLogsLoading && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        در حال همگام‌سازی...
                      </span>
                    )}
                  </div>
                  {auditLogsError && (
                    <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                      {auditLogsError}
                    </div>
                  )}
                  {auditEntries.length > 0 && (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {auditEntries.map((log) => (
                        <li key={log.id} className="py-2 flex flex-wrap justify-between gap-2 text-[11px]">
                          <span className="text-slate-800 dark:text-slate-200 font-medium break-words">
                            {log.summary}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 font-mono-num">
                            {log.actorName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
      </MotionPortalModal>

      {createBranchOpen && tenant && branchActions?.handleCreateChildBranch && (
        <Suspense fallback={null}>
          <BranchCreateModal
            isOpen={createBranchOpen}
            rootTenant={tenant}
            onClose={() => setCreateBranchOpen(false)}
            onCreateBranch={(payload) =>
              branchActions.handleCreateChildBranch(tenant.id, payload)
            }
          />
        </Suspense>
      )}
    </>
  );
});
