import { useCallback } from 'react';
import {
  canUserManageTenant,
  DEFAULT_BRANCH_ROLES,
  getMergedRoleCatalog,
  getUserBranchRole,
} from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { generateSecureId } from '@/src/lib/crypto';
import { extractNormalizedIranPhoneInput } from '@/src/lib/phoneFormat';
import { createSystemNotification } from '@/src/lib/notifications';
import { playUiSound } from '@/src/lib/soundEffects';
import type { ServiceItem, TenantMembership } from '@/src/types/contracts';
import {
  extractSyncErrorMessage,
  type AdminBranchGovernancePayload,
  type BranchActionsApi,
  type SyncBranchOptions,
  type UpsertBranchMemberPayload,
  type UseBranchActionsArgs,
} from './branchActionHelpers';

type BranchMemberSyncActionsApi = Pick<
  BranchActionsApi,
  | 'handleUpsertBranchMember'
  | 'handleRemoveBranchMember'
  | 'handleRequestBranchLinkByRootId'
  | 'handleSyncBranchFromRoot'
  | 'handleAdminBranchGovernance'
>;

export function useBranchMemberSyncActions({
  db,
  updateDb,
  currentUser,
  pushToast,
}: UseBranchActionsArgs): BranchMemberSyncActionsApi {
  const handleUpsertBranchMember = useCallback(
    (
      tenantId: string,
      payload: UpsertBranchMemberPayload,
    ): { ok: boolean; error?: string; membership?: TenantMembership } => {
      const actorRole = getUserBranchRole(db, currentUser, tenantId);
      const canManage =
        actorRole === 'admin' ||
        actorRole === 'owner' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches');
      if (!canManage) {
        const msg = 'شما مجوز مدیریت اعضای تیم و تخصیص نقش در این شعبه را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const targetTenant = db.tenants.find((t) => t.id === tenantId);
      if (!targetTenant) {
        return { ok: false, error: 'شعبه یا کسب‌وکار مورد نظر یافت نشد.' };
      }

      const cleanPhone = payload.phone ? extractNormalizedIranPhoneInput(payload.phone) : '';
      const targetUser = payload.userId
        ? db.users.find((u) => u.id === payload.userId)
        : cleanPhone
          ? db.users.find((u) => extractNormalizedIranPhoneInput(u.phone) === cleanPhone)
          : undefined;

      if (!targetUser) {
        const msg = payload.userId
          ? 'کاربر مورد نظر در سیستم یافت نشد.'
          : !/^09\d{9}$/.test(cleanPhone)
            ? 'شماره موبایل معتبر ۱۱ رقمی با ۰۹ وارد کنید.'
            : 'کاربری با این شماره موبایل هنوز در کی خالیه ثبت‌نام نکرده است.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      if (targetUser.isDisabled) {
        const msg = 'حساب کاربری انتخاب‌شده مسدود یا غیرفعال است.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      if (targetUser.role === 'admin') {
        const msg = 'حساب ادمین کل پلتفرم به‌صورت خودکار به همه شعب دسترسی کامل دارد.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const catalog = getMergedRoleCatalog(db, tenantId);
      const roleDef =
        catalog.find((r) => r.id === payload.roleId) ??
        DEFAULT_BRANCH_ROLES.find((r) => r.id === payload.roleId);
      if (!roleDef) {
        return { ok: false, error: 'نقش انتخاب‌شده در کاتالوگ نقش‌ها یافت نشد.' };
      }

      if (
        (roleDef.id === 'owner' || roleDef.baseRole === 'owner') &&
        actorRole !== 'owner' &&
        actorRole !== 'admin'
      ) {
        const msg = 'فقط مالک کل برند یا ادمین پلتفرم می‌تواند نقش مالک شعبه را واگذار کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      if (targetTenant.ownerUserId === targetUser.id && roleDef.baseRole !== 'owner') {
        const msg = 'نقش مالک اصلی کسب‌وکار قابل تغییر به نقش پایین‌تر نیست.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const nowIso = new Date().toISOString();
      const existing = (db.memberships ?? []).find(
        (m) => m.userId === targetUser.id && m.tenantId === tenantId,
      );
      const nextMembership: TenantMembership = {
        id: existing?.id ?? generateSecureId('mem'),
        userId: targetUser.id,
        tenantId,
        role: roleDef.baseRole,
        roleId: roleDef.id,
        customRoleName: roleDef.name,
        permissions: roleDef.baseRole === 'owner' ? ['*'] : (payload.permissions ?? []),
        createdAt: existing?.createdAt ?? nowIso,
      };

      const teamUpsertAlert = createSystemNotification({
        tenantId,
        recipientRole: 'manager',
        recipientUserId: targetUser.id,
        recipientName: targetUser.name,
        recipientPhone: targetUser.phone,
        category: 'team',
        type: 'team_event',
        targetView: 'branches',
        targetId: tenantId,
        message: `دسترسی شما در «${targetTenant.name}» با نقش «${roleDef.name}» فعال یا به‌روزرسانی شد.`,
      });

      updateDb((prev) => {
        const otherMemberships = (prev.memberships ?? []).filter(
          (m) => !(m.userId === targetUser.id && m.tenantId === tenantId),
        );
        return {
          ...prev,
          memberships: [...otherMemberships, nextMembership],
          tenants: prev.tenants.map((t) =>
            t.id === tenantId && roleDef.baseRole === 'owner' && !t.ownerUserId
              ? { ...t, ownerUserId: targetUser.id }
              : t,
          ),
          users: prev.users.map((u) => {
            if (u.id !== targetUser.id) return u;
            const prevIds = u.tenantIds ?? (u.tenantId ? [u.tenantId] : []);
            const nextIds = Array.from(new Set([...prevIds, tenantId]));
            return {
              ...u,
              role: u.role === 'customer' ? 'manager' : u.role,
              tenantId: u.tenantId || tenantId,
              tenantIds: nextIds,
            };
          }),
          notifications: [teamUpsertAlert, ...prev.notifications],
        };
      });

      if (isWordPressApiEnabled()) {
        const prevMembership = existing;
        const prevTargetUser = targetUser;
        const prevTenant = targetTenant;
        void apiClient
          .upsertBranchMember(tenantId, {
            userId: targetUser.id,
            phone: targetUser.phone,
            roleId: roleDef.id,
            role: roleDef.baseRole,
            customRoleName: roleDef.name,
            permissions: nextMembership.permissions,
          })
          .catch((err) => {
            updateDb((prev) => {
              const withoutCurrent = (prev.memberships ?? []).filter(
                (m) => !(m.userId === prevTargetUser.id && m.tenantId === tenantId),
              );
              return {
                ...prev,
                memberships: prevMembership
                  ? [...withoutCurrent, prevMembership]
                  : withoutCurrent,
                tenants: prev.tenants.map((t) => (t.id === prevTenant.id ? prevTenant : t)),
                users: prev.users.map((u) => (u.id === prevTargetUser.id ? prevTargetUser : u)),
              };
            });
            pushToast(
              extractSyncErrorMessage(
                err,
                'خطا در ذخیره دسترسی عضو شعبه روی سرور؛ وضعیت قبلی بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`دسترسی «${targetUser.name}» در «${targetTenant.name}» با نقش «${roleDef.name}» ثبت شد.`);
      return { ok: true, membership: nextMembership };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleRemoveBranchMember = useCallback(
    (tenantId: string, userId: string): { ok: boolean; error?: string } => {
      const actorRole = getUserBranchRole(db, currentUser, tenantId);
      const canManage =
        actorRole === 'admin' ||
        actorRole === 'owner' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches');
      if (!canManage) {
        const msg = 'شما مجوز حذف اعضای تیم این شعبه را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const targetTenant = db.tenants.find((t) => t.id === tenantId);
      if (!targetTenant) return { ok: false, error: 'شعبه یافت نشد.' };

      if (targetTenant.ownerUserId === userId) {
        const msg = 'مالک اصلی کسب‌وکار قابل حذف از تیم نیست.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const targetMembership = (db.memberships ?? []).find(
        (m) => m.userId === userId && m.tenantId === tenantId,
      );
      if (targetMembership?.role === 'owner' && actorRole !== 'owner' && actorRole !== 'admin') {
        const msg = 'فقط مالک برند یا ادمین می‌تواند دیگر مالکان شعبه را حذف کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const removedUser = db.users.find((u) => u.id === userId);
      const teamRemoveAlert = removedUser
        ? createSystemNotification({
            tenantId,
            recipientRole: removedUser.role === 'manager' ? 'manager' : 'customer',
            recipientUserId: removedUser.id,
            recipientName: removedUser.name,
            recipientPhone: removedUser.phone,
            category: 'team',
            type: 'team_event',
            targetView: 'overview',
            targetId: tenantId,
            message: `دسترسی شما به تیم مدیریت «${targetTenant.name}» لغو شد.`,
          })
        : null;

      updateDb((prev) => {
        const nextMemberships = (prev.memberships ?? []).filter(
          (m) => !(m.userId === userId && m.tenantId === tenantId),
        );
        return {
          ...prev,
          memberships: nextMemberships,
          users: prev.users.map((u) => {
            if (u.id !== userId) return u;
            const prevIds = u.tenantIds ?? (u.tenantId ? [u.tenantId] : []);
            const nextIds = prevIds.filter((id) => id !== tenantId);
            const stillOwnsTenant = prev.tenants.some(
              (t) => t.id !== tenantId && t.ownerUserId === userId,
            );
            const hasRemainingMembership = nextMemberships.some((m) => m.userId === userId);
            const nextPrimaryTenantId = u.tenantId === tenantId ? nextIds[0] : u.tenantId;
            return {
              ...u,
              tenantId: nextPrimaryTenantId,
              tenantIds: nextIds,
              role:
                u.role === 'manager' &&
                !stillOwnsTenant &&
                !hasRemainingMembership &&
                nextIds.length === 0
                  ? 'customer'
                  : u.role,
            };
          }),
          ...(teamRemoveAlert ? { notifications: [teamRemoveAlert, ...prev.notifications] } : {}),
        };
      });

      if (isWordPressApiEnabled()) {
        const prevMembership = targetMembership;
        const prevTargetUser = db.users.find((u) => u.id === userId);
        void apiClient.removeBranchMember(tenantId, userId).catch((err) => {
          updateDb((prev) => ({
            ...prev,
            memberships: prevMembership
              ? [
                  ...(prev.memberships ?? []).filter(
                    (m) => !(m.userId === userId && m.tenantId === tenantId),
                  ),
                  prevMembership,
                ]
              : prev.memberships,
            users: prevTargetUser
              ? prev.users.map((u) => (u.id === prevTargetUser.id ? prevTargetUser : u))
              : prev.users,
          }));
          pushToast(
            extractSyncErrorMessage(
              err,
              'خطا در حذف عضو از سرور؛ دسترسی قبلی بازگردانده شد.',
            ),
            'error',
          );
        });
      }

      playUiSound('delete');
      pushToast('عضو انتخاب‌شده از تیم شعبه حذف شد.', 'info');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleRequestBranchLinkByRootId = useCallback(
    (
      tenantId: string,
      parentTenantId: string,
      branchLabel?: string,
    ): { ok: boolean; error?: string } => {
      if (!canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches')) {
        const msg = 'شما مجوز ثبت درخواست اتصال برای این کسب‌وکار را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const currentTenant = db.tenants.find((t) => t.id === tenantId);
      const targetRoot = db.tenants.find((t) => t.id === parentTenantId && !t.parentTenantId);
      if (!currentTenant || !targetRoot) {
        return { ok: false, error: 'کسب‌وکار مبدا یا برند مقصد یافت نشد.' };
      }
      if (targetRoot.id === currentTenant.id) {
        return { ok: false, error: 'نمی‌توانید کسب‌وکار را به خودش متصل کنید.' };
      }
      const hasChildren = db.tenants.some(
        (t) => t.parentTenantId === currentTenant.id && t.branchLinkStatus !== 'rejected',
      );
      if (hasChildren) {
        return { ok: false, error: 'این مجموعه شعبه مرکزی است و نمی‌تواند زیرمجموعه برند دیگری شود.' };
      }

      const cleanLabel = branchLabel?.trim().slice(0, 60);
      const nowIso = new Date().toISOString();
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === currentTenant.id
            ? {
                ...t,
                parentTenantId: targetRoot.id,
                businessStructure: 'multi_branch',
                branchLinkStatus: 'pending',
                isPrimaryBranch: false,
                ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
              }
            : t,
        ),
        auditLogs: [
          {
            id: generateSecureId('aud'),
            actorUserId: currentUser?.id ?? 'system',
            actorName: currentUser?.name ?? 'سیستم',
            action: 'request_branch_link_pending',
            targetType: 'branch' as const,
            targetId: currentTenant.id,
            summary: `درخواست اتصال «${currentTenant.name}» به «${targetRoot.name}» (در انتظار تایید)`,
            createdAt: nowIso,
          },
          ...(prev.auditLogs ?? []),
        ].slice(0, 200),
      }));

      if (isWordPressApiEnabled()) {
        const prevCurrent = currentTenant;
        void apiClient
          .requestBranchLink(currentTenant.id, {
            parentTenantId: targetRoot.id,
            ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
          })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              tenants: prev.tenants.map((t) => (t.id === prevCurrent.id ? prevCurrent : t)),
            }));
            pushToast(
              extractSyncErrorMessage(
                err,
                'خطا در ثبت درخواست اتصال در سرور؛ تغییر بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`درخواست اتصال به «${targetRoot.name}» ارسال شد و منتظر تایید است.`);
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleSyncBranchFromRoot = useCallback(
    (
      sourceTenantId: string,
      targetTenantIds: string[],
      options: SyncBranchOptions,
    ): { ok: boolean; error?: string; syncedCount?: number } => {
      const role = getUserBranchRole(db, currentUser, sourceTenantId);
      if (role !== 'owner' && role !== 'admin') {
        const msg = 'فقط مالک کل برند یا ادمین می‌تواند خدمات و ساعات کاری را بین شعب همگام کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      if (!options.services && !options.workingDays) {
        return { ok: false, error: 'حداقل یکی از گزینه‌های خدمات یا ساعات کاری را انتخاب کنید.' };
      }
      const source = db.tenants.find((t) => t.id === sourceTenantId);
      if (!source) return { ok: false, error: 'شعبه مبدا یافت نشد.' };

      const rootId = source.parentTenantId ?? source.id;
      const validTargets = Array.from(new Set(targetTenantIds)).filter((tid) => {
        if (tid === sourceTenantId) return false;
        const target = db.tenants.find((t) => t.id === tid);
        if (!target) return false;
        return (target.parentTenantId ?? target.id) === rootId;
      });
      if (validTargets.length === 0) {
        return { ok: false, error: 'حداقل یک شعبه مقصد از همین برند انتخاب کنید.' };
      }

      const sourceServices = db.services.filter((s) => s.tenantId === sourceTenantId && s.isActive);
      const nowIso = new Date().toISOString();
      const targetSet = new Set(validTargets);
      const prevTargetTenants = new Map(
        db.tenants.filter((t) => targetSet.has(t.id)).map((t) => [t.id, t]),
      );
      const clonedBatchServices: ServiceItem[] = [];
      if (options.services && sourceServices.length > 0) {
        for (const targetId of validTargets) {
          const existingNames = new Set(
            db.services
              .filter((s) => s.tenantId === targetId)
              .map((s) => s.name.trim().toLowerCase()),
          );
          for (const src of sourceServices) {
            if (existingNames.has(src.name.trim().toLowerCase())) continue;
            clonedBatchServices.push({
              ...src,
              id: generateSecureId('svc'),
              tenantId: targetId,
            });
            existingNames.add(src.name.trim().toLowerCase());
          }
        }
      }
      const addedSyncSvcIds = new Set(clonedBatchServices.map((s) => s.id));

      updateDb((prev) => {
        const nextServices =
          clonedBatchServices.length > 0
            ? [...prev.services, ...clonedBatchServices]
            : prev.services;

        const nextTenants = options.workingDays
          ? prev.tenants.map((t) =>
              targetSet.has(t.id)
                ? {
                    ...t,
                    workingDays: source.workingDays.map((d) => ({ ...d })),
                    slotIntervalMinutes: source.slotIntervalMinutes,
                    bufferMinutes: source.bufferMinutes,
                  }
                : t,
            )
          : prev.tenants;

        return {
          ...prev,
          tenants: nextTenants,
          services: nextServices,
          auditLogs: [
            {
              id: generateSecureId('aud'),
              actorUserId: currentUser?.id ?? 'system',
              actorName: currentUser?.name ?? 'سیستم',
              action: 'sync_branches',
              targetType: 'branch' as const,
              targetId: sourceTenantId,
              summary: `همگام‌سازی انتخابی (${[options.services ? 'خدمات' : '', options.workingDays ? 'ساعات کاری' : ''].filter(Boolean).join(' و ')}) از «${source.name}» به ${validTargets.length} شعبه`,
              createdAt: nowIso,
            },
            ...(prev.auditLogs ?? []),
          ].slice(0, 200),
        };
      });

      if (isWordPressApiEnabled()) {
        void apiClient
          .syncBranchesFromRoot(sourceTenantId, {
            targetTenantIds: validTargets,
            services: Boolean(options.services),
            workingDays: Boolean(options.workingDays),
          })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              tenants: prev.tenants.map((t) => prevTargetTenants.get(t.id) ?? t),
              services: prev.services.filter((s) => !addedSyncSvcIds.has(s.id)),
            }));
            pushToast(
              extractSyncErrorMessage(
                err,
                'همگام‌سازی شعب روی سرور انجام نشد؛ تغییرات محلی بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`تنظیمات انتخابی با ${validTargets.length} شعبه همگام شد.`);
      return { ok: true, syncedCount: validTargets.length };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleAdminBranchGovernance = useCallback(
    (payload: AdminBranchGovernancePayload): { ok: boolean; error?: string } => {
      if (currentUser?.role !== 'admin') {
        const msg = 'این عملیات فقط در اختیار ادمین کل پلتفرم است.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const target = db.tenants.find((t) => t.id === payload.tenantId);
      if (!target) return { ok: false, error: 'کسب‌وکار مورد نظر یافت نشد.' };

      const nowIso = new Date().toISOString();
      let summary = '';

      if (payload.action === 'attach') {
        const parent = db.tenants.find(
          (t) => t.id === payload.parentTenantId && !t.parentTenantId,
        );
        if (!parent || parent.id === target.id) {
          return { ok: false, error: 'برند مادر انتخاب‌شده معتبر نیست.' };
        }
        const hasChildren = db.tenants.some(
          (t) => t.parentTenantId === target.id && t.branchLinkStatus !== 'rejected',
        );
        if (hasChildren) {
          return {
            ok: false,
            error: 'این کسب‌وکار خود دارای شعبه زیرمجموعه فعال است و نمی‌تواند زیرمجموعه برند دیگری شود.',
          };
        }
        const cleanLabel = payload.branchLabel?.trim().slice(0, 60);
        summary = `اتصال «${target.name}» به عنوان شعبه «${parent.name}»`;
        updateDb((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) => {
            if (t.id === target.id) {
              return {
                ...t,
                parentTenantId: parent.id,
                businessStructure: 'multi_branch',
                branchLinkStatus: 'approved',
                isPrimaryBranch: false,
                ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
              };
            }
            if (t.id === parent.id) {
              return { ...t, businessStructure: 'multi_branch', isPrimaryBranch: true };
            }
            return t;
          }),
          auditLogs: [
            {
              id: generateSecureId('aud'),
              actorUserId: currentUser.id,
              actorName: currentUser.name,
              action: 'admin_branch_attach',
              targetType: 'tenant' as const,
              targetId: target.id,
              summary,
              createdAt: nowIso,
            },
            ...(prev.auditLogs ?? []),
          ].slice(0, 200),
        }));
      } else if (payload.action === 'detach') {
        summary = `جداسازی شعبه «${target.name}» و تبدیل به کسب‌وکار مستقل`;
        updateDb((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) =>
            t.id === target.id
              ? {
                  ...t,
                  parentTenantId: undefined,
                  branchLinkStatus: undefined,
                  isPrimaryBranch: undefined,
                  businessStructure: 'single',
                }
              : t,
          ),
          auditLogs: [
            {
              id: generateSecureId('aud'),
              actorUserId: currentUser.id,
              actorName: currentUser.name,
              action: 'admin_branch_detach',
              targetType: 'tenant' as const,
              targetId: target.id,
              summary,
              createdAt: nowIso,
            },
            ...(prev.auditLogs ?? []),
          ].slice(0, 200),
        }));
      } else if (payload.action === 'set_structure') {
        const nextStructure = payload.businessStructure === 'multi_branch' ? 'multi_branch' : 'single';
        if (nextStructure === 'single') {
          if (target.parentTenantId) {
            return { ok: false, error: 'برای بازگشت به تک‌شعبه‌ای، ابتدا این شعبه را از برند مادر جدا کنید.' };
          }
          const hasChildren = db.tenants.some(
            (t) => t.parentTenantId === target.id && t.branchLinkStatus !== 'rejected',
          );
          if (hasChildren) {
            return { ok: false, error: 'تا زمان وجود شعبه زیرمجموعه فعال، بازگشت به تک‌شعبه‌ای ممکن نیست.' };
          }
        }
        summary = `تغییر ساختار «${target.name}» به ${nextStructure === 'multi_branch' ? 'چندشعبه‌ای' : 'تک‌شعبه‌ای'}`;
        updateDb((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) =>
            t.id === target.id
              ? {
                  ...t,
                  businessStructure: nextStructure,
                  isPrimaryBranch: nextStructure === 'multi_branch' && !t.parentTenantId ? true : undefined,
                  ...(payload.branchLabel?.trim() ? { branchLabel: payload.branchLabel.trim().slice(0, 60) } : {}),
                }
              : t,
          ),
          auditLogs: [
            {
              id: generateSecureId('aud'),
              actorUserId: currentUser.id,
              actorName: currentUser.name,
              action: 'admin_branch_structure',
              targetType: 'tenant' as const,
              targetId: target.id,
              summary,
              createdAt: nowIso,
            },
            ...(prev.auditLogs ?? []),
          ].slice(0, 200),
        }));
      } else if (payload.action === 'set_owner') {
        const nextOwner = db.users.find((u) => u.id === payload.newOwnerUserId && !u.isDisabled);
        if (!nextOwner) return { ok: false, error: 'کاربر مالک جدید یافت نشد.' };
        summary = `انتقال مالکیت اصلی «${target.name}» به «${nextOwner.name}»`;
        updateDb((prev) => {
          const filteredMem = (prev.memberships ?? []).filter(
            (m) => !(m.tenantId === target.id && m.userId === nextOwner.id),
          );
          return {
            ...prev,
            tenants: prev.tenants.map((t) =>
              t.id === target.id ? { ...t, ownerUserId: nextOwner.id } : t,
            ),
            memberships: [
              ...filteredMem,
              {
                id: generateSecureId('mem'),
                userId: nextOwner.id,
                tenantId: target.id,
                role: 'owner',
                roleId: 'owner',
                permissions: ['*'],
                createdAt: nowIso,
              },
            ],
            users: prev.users.map((u) =>
              u.id === nextOwner.id
                ? {
                    ...u,
                    role: u.role === 'customer' ? 'manager' : u.role,
                    tenantId: u.tenantId || target.id,
                    tenantIds: Array.from(
                      new Set([...(u.tenantIds ?? (u.tenantId ? [u.tenantId] : [])), target.id]),
                    ),
                  }
                : u,
            ),
            auditLogs: [
              {
                id: generateSecureId('aud'),
                actorUserId: currentUser.id,
                actorName: currentUser.name,
                action: 'admin_branch_set_owner',
                targetType: 'tenant' as const,
                targetId: target.id,
                summary,
                createdAt: nowIso,
              },
              ...(prev.auditLogs ?? []),
            ].slice(0, 200),
          };
        });
      }

      if (isWordPressApiEnabled()) {
        const prevTarget = target;
        const prevParent = payload.parentTenantId
          ? db.tenants.find((t) => t.id === payload.parentTenantId)
          : undefined;
        const prevOwnerUser = payload.newOwnerUserId
          ? db.users.find((u) => u.id === payload.newOwnerUserId)
          : undefined;
        const prevMemberships = db.memberships;
        void apiClient.adminBranchGovernance(payload.tenantId, payload).catch((err) => {
          updateDb((prev) => ({
            ...prev,
            tenants: prev.tenants.map((t) => {
              if (t.id === prevTarget.id) return prevTarget;
              if (prevParent && t.id === prevParent.id) return prevParent;
              return t;
            }),
            ...(prevOwnerUser
              ? {
                  users: prev.users.map((u) =>
                    u.id === prevOwnerUser.id ? prevOwnerUser : u,
                  ),
                  memberships: prevMemberships,
                }
              : {}),
          }));
          pushToast(
            extractSyncErrorMessage(
              err,
              'خطا در اعمال تغییرات ساختار روی سرور؛ وضعیت قبلی بازگردانده شد.',
            ),
            'error',
          );
        });
      }

      playUiSound('success');
      pushToast(summary || 'تغییرات ساختار شعبه ذخیره شد.');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  return {
    handleUpsertBranchMember,
    handleRemoveBranchMember,
    handleRequestBranchLinkByRootId,
    handleSyncBranchFromRoot,
    handleAdminBranchGovernance,
  };
}
