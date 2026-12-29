import { memo, useMemo, useState } from 'react';
import { Crown, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import {
  BranchBaseRole,
  BranchRoleDefinition,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';
import { getBranchMembers } from '@/src/lib/access';
import type { UpsertBranchMemberPayload } from '@/src/hooks/useBranchActions';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { ConfirmDialog, ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';

interface BranchTeamMembersCardProps {
  tenant: Tenant;
  users: User[];
  memberships: TenantMembership[];
  roles: BranchRoleDefinition[];
  allTenants: Tenant[];
  userBranchRole?: 'admin' | BranchBaseRole | null;
  canManageMembers: boolean;
  onUpsertMember: (payload: UpsertBranchMemberPayload) => { ok: boolean; error?: string };
  onRemoveMember: (userId: string) => { ok: boolean; error?: string };
}

export const BranchTeamMembersCard = memo(function BranchTeamMembersCard({
  tenant,
  users,
  memberships,
  roles,
  allTenants,
  userBranchRole,
  canManageMembers,
  onUpsertMember,
  onRemoveMember,
}: BranchTeamMembersCardProps) {
  const isOwnerOrAdmin = userBranchRole === 'owner' || userBranchRole === 'admin';
  const [lookupMode, setLookupMode] = useState<'phone' | 'select'>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('staff');
  const [formError, setFormError] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const members = useMemo(
    () =>
      getBranchMembers(
        { tenants: allTenants, users, memberships },
        tenant.id,
      ),
    [allTenants, memberships, tenant.id, users],
  );

  const memberIds = useMemo(() => new Set(members.map((m) => m.userId)), [members]);

  const assignableRoles = useMemo(
    () =>
      roles.filter(
        (r) => isOwnerOrAdmin || (r.id !== 'owner' && r.baseRole !== 'owner'),
      ),
    [isOwnerOrAdmin, roles],
  );

  const candidateUsers = useMemo(
    () =>
      users.filter(
        (u) => !u.isDisabled && u.role !== 'admin' && !memberIds.has(u.id),
      ),
    [memberIds, users],
  );

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res =
      lookupMode === 'select'
        ? onUpsertMember({ userId: selectedUserId, roleId: selectedRoleId })
        : onUpsertMember({ phone: phoneInput, roleId: selectedRoleId });
    if (!res.ok) {
      setFormError(res.error ?? 'امکان ثبت این عضو در شعبه وجود ندارد.');
      return;
    }
    setPhoneInput('');
    setSelectedUserId('');
  };

  return (
    <section
      aria-label="اعضای تیم و سطوح دسترسی شعبه"
      className="kk-surface rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              تیم و مدیران شعبه «{tenant.branchLabel || tenant.name}» ({toPersianDigits(members.length)})
            </h2>
            <FieldInfoPopover
              title="مدیریت اعضای تیم و تخصیص نقش"
              description="می‌توانید کاربران ثبت‌شده در کی خالیه را با شماره موبایل به تیم این شعبه اضافه کنید و هر یک از نقش‌های پیش‌فرض یا سفارشی را به آن‌ها بسپارید."
            />
          </div>
          <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
            مالک کل برند به صورت خودکار به همه شعب تاییدشده دسترسی کامل دارد؛ مدیران و پذیرش هر شعبه را جداگانه تعیین کنید.
          </p>
        </div>
      </div>

      {canManageMembers && (
        <form
          onSubmit={handleAddMember}
          className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              افزودن عضو جدید به این شعبه
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  playUiSound('tap');
                  setLookupMode('phone');
                  setFormError('');
                }}
                className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer transition-colors ${
                  lookupMode === 'phone'
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                با شماره موبایل
              </button>
              <button
                type="button"
                onClick={() => {
                  playUiSound('tap');
                  setLookupMode('select');
                  setFormError('');
                }}
                className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer transition-colors ${
                  lookupMode === 'select'
                    ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                انتخاب از کاربران
              </button>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/35 px-3 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              {lookupMode === 'phone' ? (
                <ValidatedInput
                  kind="phone"
                  label="شماره موبایل کاربر ثبت‌شده (۰۹...)"
                  value={phoneInput}
                  onChange={setPhoneInput}
                  required
                />
              ) : (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    انتخاب کاربر از پلتفرم
                  </label>
                  <SmartSelect
                    searchable
                    value={selectedUserId}
                    title="انتخاب کاربر برای عضویت در شعبه"
                    onChange={setSelectedUserId}
                    options={[
                      { value: '', label: 'یک کاربر را انتخاب کنید' },
                      ...candidateUsers.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${toPersianDigits(u.phone)})`,
                        keywords: `${u.phone} ${u.email ?? ''}`,
                      })),
                    ]}
                  />
                </div>
              )}
            </div>

            <div className="md:col-span-4 space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                نقش و سطح دسترسی در شعبه
              </label>
              <SmartSelect
                value={selectedRoleId}
                title="انتخاب نقش عضو در شعبه"
                onChange={setSelectedRoleId}
                options={assignableRoles.map((r) => ({
                  value: r.id,
                  label: r.name,
                  hint: r.baseRole === 'owner' ? 'دسترسی کامل' : r.baseRole === 'manager' ? 'مدیریت شعبه' : 'پذیرش و نوبت',
                }))}
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap kk-press"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>افزودن به تیم شعبه</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-slate-200/80 dark:border-slate-800">
        {members.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            هنوز عضو دیگری برای این شعبه ثبت نشده است.
          </div>
        ) : (
          members.map((m) => {
            const canModifyRow =
              canManageMembers &&
              !m.isPrimaryOwner &&
              !m.isInheritedOwner &&
              (isOwnerOrAdmin || m.role !== 'owner');
            return (
              <div
                key={`mem-${m.userId}`}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-50 break-words">
                      {m.user?.name ?? `کاربر (${m.userId})`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                        m.role === 'owner'
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                          : m.role === 'manager'
                            ? 'bg-teal-50 dark:bg-blue-950/40 text-teal-800 dark:text-blue-200'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {m.role === 'owner' ? (
                        <Crown className="w-3 h-3 shrink-0" />
                      ) : (
                        <UserCheck className="w-3 h-3 shrink-0" />
                      )}
                      <span>{m.roleName}</span>
                    </span>
                  </div>
                  <div className="text-[11.5px] font-mono-num text-slate-500 dark:text-slate-400">
                    {m.user?.phone ? toPersianDigits(m.user.phone) : 'شماره ثبت‌نشده'}
                    {m.isPrimaryOwner && !m.isInheritedOwner ? ' · مالک اصلی کسب‌وکار' : ''}
                    {m.isInheritedOwner ? ' · دسترسی ارث‌بری از برند مادر' : ''}
                  </div>
                </div>

                {canModifyRow ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="min-w-[165px]">
                      <SmartSelect
                        compact
                        value={m.roleId}
                        title={`تغییر نقش ${m.user?.name ?? ''}`}
                        onChange={(nextRoleId) => {
                          onUpsertMember({ userId: m.userId, roleId: nextRoleId });
                        }}
                        options={assignableRoles.map((r) => ({
                          value: r.id,
                          label: r.name,
                        }))}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDialog({
                          title: 'حذف عضو از تیم شعبه',
                          message: `دسترسی «${m.user?.name ?? m.userId}» از شعبه «${tenant.branchLabel || tenant.name}» حذف شود؟`,
                          confirmLabel: 'حذف دسترسی',
                          tone: 'danger',
                          onConfirm: () => onRemoveMember(m.userId),
                        })
                      }
                      aria-label={`حذف ${m.user?.name ?? 'عضو'} از تیم`}
                      className="min-h-[36px] min-w-[36px] rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 flex items-center justify-center hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    {m.isPrimaryOwner ? 'محافظت‌شده' : 'فقط خواندنی'}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </section>
  );
});
