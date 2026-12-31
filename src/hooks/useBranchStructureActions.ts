import { useCallback } from 'react';
import {
  canUserManageTenant,
  getTenantBranchFamily,
  getTenantRoot,
  getUserBranchRole,
} from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { generateSecureId } from '@/src/lib/crypto';
import { DEFAULT_WORKING_DAYS, GENERATED_IMAGES } from '@/src/data/defaults';
import { IRAN_CITY_PRESETS } from '@/src/lib/geo';
import { validateStrictSlug } from '@/src/lib/formValidation';
import { extractNormalizedIranPhoneInput } from '@/src/lib/phoneFormat';
import { createSystemNotification } from '@/src/lib/notifications';
import { playUiSound } from '@/src/lib/soundEffects';
import type {
  BookingResource,
  BranchRoleDefinition,
  BusinessStructure,
  ServiceItem,
  Tenant,
  TenantMembership,
} from '@/src/types/contracts';
import {
  extractSyncErrorMessage,
  findBrandRootByInviteCode,
  generateBranchInviteCodeValue,
  inferBranchResourceKind,
  normalizeBranchInviteCode,
  sanitizeRoleDefinitionsInput,
  type BranchActionsApi,
  type CreateChildBranchPayload,
  type UseBranchActionsArgs,
} from './branchActionHelpers';

type BranchStructureActionsApi = Pick<
  BranchActionsApi,
  | 'handleUpdateBusinessStructure'
  | 'handleSaveBrandRoleDefinitions'
  | 'handleCreateChildBranch'
  | 'handleGenerateBranchInviteCode'
  | 'handleRequestBranchLinkByInvite'
  | 'handleReviewBranchLink'
  | 'handleUnlinkBranch'
>;

export function useBranchStructureActions({
  db,
  updateDb,
  currentUser,
  pushToast,
}: UseBranchActionsArgs): BranchStructureActionsApi {
  const handleUpdateBusinessStructure = useCallback(
    (
      tenantId: string,
      structure: BusinessStructure,
      initialBranchLabel?: string,
    ): { ok: boolean; error?: string } => {
      if (!canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches')) {
        const msg = 'شما مجاز به تغییر ساختار تک‌شعبه‌ای یا چندشعبه‌ای این مجموعه نیستید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const target = db.tenants.find((t) => t.id === tenantId);
      if (!target) {
        return { ok: false, error: 'کسب‌وکار یافت نشد.' };
      }

      if (structure === 'single') {
        if (target.parentTenantId) {
          const msg = 'این شعبه زیرمجموعه یک برند است و به‌تنهایی به حالت تک‌شعبه‌ای برنمی‌گردد.';
          pushToast(msg, 'error');
          return { ok: false, error: msg };
        }
        const family = getTenantBranchFamily(db, tenantId);
        const activeChildCount = family.branches.filter(
          (b) => b.id !== tenantId && b.branchLinkStatus !== 'rejected',
        ).length;
        if (activeChildCount > 0) {
          const msg =
            'برای بازگشت به حالت تک‌شعبه‌ای، ابتدا نباید شعبه زیرمجموعه فعالی به این برند متصل باشد.';
          pushToast(msg, 'error');
          return { ok: false, error: msg };
        }
      }

      const trimmedLabel = initialBranchLabel?.trim();
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === tenantId
            ? {
                ...t,
                businessStructure: structure,
                isPrimaryBranch: structure === 'multi_branch' && !t.parentTenantId ? true : t.isPrimaryBranch,
                ...(trimmedLabel ? { branchLabel: trimmedLabel } : {}),
              }
            : t,
        ),
      }));

      if (isWordPressApiEnabled()) {
        const prevTarget = target;
        void apiClient
          .updateTenantBranchMeta(tenantId, {
            businessStructure: structure,
            ...(trimmedLabel ? { branchLabel: trimmedLabel } : {}),
          })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              tenants: prev.tenants.map((t) => (t.id === tenantId ? prevTarget : t)),
            }));
            pushToast(
              extractSyncErrorMessage(
                err,
                'خطا در ذخیره ساختار شعبه روی سرور؛ وضعیت قبلی بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(
        structure === 'multi_branch'
          ? 'حالت چندشعبه‌ای با موفقیت برای برند شما فعال شد.'
          : 'کسب‌وکار به ساختار تک‌شعبه‌ای تغییر یافت.',
      );
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleSaveBrandRoleDefinitions = useCallback(
    (
      tenantId: string,
      roleDefinitions: BranchRoleDefinition[],
    ): { ok: boolean; error?: string } => {
      const role = getUserBranchRole(db, currentUser, tenantId);
      const canManageRoles =
        role === 'admin' ||
        role === 'owner' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches');
      if (!canManageRoles) {
        const msg = 'فقط مالک کل برند یا ادمین کل می‌تواند نقش‌ها و دسترسی‌های برند را ویرایش کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const root = getTenantRoot(db, tenantId);
      const targetId = root?.id ?? tenantId;
      const cleanRoles = sanitizeRoleDefinitionsInput(roleDefinitions, 'brand');

      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === targetId ? { ...t, roleDefinitions: cleanRoles } : t,
        ),
      }));

      if (isWordPressApiEnabled()) {
        const prevRoles = root?.roleDefinitions;
        void apiClient
          .updateTenantBranchMeta(targetId, { roleDefinitions: cleanRoles })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              tenants: prev.tenants.map((t) =>
                t.id === targetId ? { ...t, roleDefinitions: prevRoles } : t,
              ),
            }));
            pushToast(
              extractSyncErrorMessage(
                err,
                'خطا در ذخیره نقش‌های برند روی سرور؛ تغییرات بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast('نقش‌ها و سطوح دسترسی اختصاصی برند ذخیره شد.');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleCreateChildBranch = useCallback(
    (
      tenantId: string,
      payload: CreateChildBranchPayload,
    ): { ok: boolean; error?: string; createdTenant?: Tenant } => {
      if (!canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches')) {
        const msg = 'مجوز ثبت شعبه جدید برای این برند را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const rootTenant = getTenantRoot(db, tenantId) ?? db.tenants.find((t) => t.id === tenantId);
      if (!rootTenant) {
        return { ok: false, error: 'شعبه مرکزی برند یافت نشد.' };
      }

      const branchLabel = payload.branchLabel.trim().slice(0, 60);
      const branchName = payload.name.trim().slice(0, 80);
      if (branchLabel.length < 2 || branchName.length < 2) {
        return { ok: false, error: 'نام شعبه و عنوان صفحه هر دو باید حداقل ۲ کاراکتر باشند.' };
      }

      const slugCheck = validateStrictSlug(payload.slug, { required: true, minLength: 3 });
      const cleanSlug = slugCheck.normalized;
      if (!slugCheck.valid || cleanSlug.length > 32) {
        return {
          ok: false,
          error: slugCheck.error ?? 'شناسه انگلیسی شعبه باید حداقل ۳ کاراکتر حروف کوچک یا خط تیره باشد.',
        };
      }
      if (db.tenants.some((t) => t.slug.toLowerCase() === cleanSlug)) {
        return { ok: false, error: 'این شناسه انگلیسی قبلاً برای صفحه دیگری ثبت شده است.' };
      }

      const neighborhood = payload.neighborhood.trim();
      if (neighborhood.length < 2) {
        return { ok: false, error: 'نام محله شعبه را وارد کنید.' };
      }

      const newTenantId = generateSecureId('t');
      const nowIso = new Date().toISOString();
      const cityPreset = IRAN_CITY_PRESETS.find((c) => c.name === payload.city);
      const category = db.categories.find((c) => c.id === rootTenant.categoryId);
      const ownerId = rootTenant.ownerUserId ?? currentUser?.id ?? '';

      const createdTenant: Tenant = {
        id: newTenantId,
        slug: cleanSlug,
        name: branchName,
        tagline: rootTenant.tagline || 'رزرو آنلاین سریع و بدون معطلی',
        categoryId: rootTenant.categoryId,
        planId: rootTenant.planId,
        ownerUserId: ownerId,
        businessStructure: 'multi_branch',
        parentTenantId: rootTenant.id,
        branchLabel,
        branchLinkStatus: 'approved',
        isPrimaryBranch: false,
        province: payload.province.trim() || rootTenant.province,
        city: payload.city.trim() || rootTenant.city,
        neighborhood,
        address:
          payload.address?.trim() || `${payload.province}، ${payload.city}، ${neighborhood}`,
        lat: cityPreset?.lat ?? rootTenant.lat,
        lng: cityPreset?.lng ?? rootTenant.lng,
        phone: payload.phone?.trim() || rootTenant.phone,
        instagram: rootTenant.instagram,
        description: rootTenant.description,
        coverImage: rootTenant.coverImage || category?.coverImage || GENERATED_IMAGES.heroStudio,
        logoText: rootTenant.logoText || branchName.charAt(0),
        logoImage: rootTenant.logoImage,
        themePresetOverride: rootTenant.themePresetOverride,
        accentOverride: rootTenant.accentOverride,
        slotIntervalMinutes: rootTenant.slotIntervalMinutes,
        bufferMinutes: rootTenant.bufferMinutes,
        holidayDates: [...(rootTenant.holidayDates ?? [])],
        workingDays:
          payload.cloneWorkingDays === false
            ? DEFAULT_WORKING_DAYS.map((d) => ({ ...d }))
            : rootTenant.workingDays.map((d) => ({ ...d })),
        visibleSections: { ...rootTenant.visibleSections },
        isActive: true,
        createdAt: nowIso,
      };

      const clonedResources: BookingResource[] = payload.cloneResources
        ? (db.resources ?? [])
            .filter((r) => r.tenantId === rootTenant.id && r.isActive)
            .map((r) => ({
              ...r,
              id: generateSecureId('res'),
              tenantId: newTenantId,
            }))
        : [];

      const resourcesToAdd: BookingResource[] =
        clonedResources.length > 0
          ? clonedResources
          : [
              {
                id: generateSecureId('res'),
                tenantId: newTenantId,
                name: `${branchLabel} (ظرفیت اصلی)`,
                kind: inferBranchResourceKind(category?.themePreset),
                capacity: 1,
                isActive: true,
              },
            ];

      const clonedServices: ServiceItem[] = payload.cloneServices
        ? db.services
            .filter((s) => s.tenantId === rootTenant.id && s.isActive)
            .map((s) => ({
              ...s,
              id: generateSecureId('svc'),
              tenantId: newTenantId,
            }))
        : [];

      const cleanMgrPhone = payload.managerPhone
        ? extractNormalizedIranPhoneInput(payload.managerPhone)
        : '';
      const assignedManager =
        cleanMgrPhone && /^09\d{9}$/.test(cleanMgrPhone)
          ? db.users.find(
              (u) =>
                !u.isDisabled &&
                u.role !== 'admin' &&
                extractNormalizedIranPhoneInput(u.phone) === cleanMgrPhone,
            )
          : undefined;
      if (cleanMgrPhone && /^09\d{9}$/.test(cleanMgrPhone) && !assignedManager) {
        return {
          ok: false,
          error: 'کاربری با شماره موبایل مدیر شعبه در سیستم پیدا نشد. ابتدا باید ثبت‌نام کند یا این فیلد را خالی بگذارید.',
        };
      }

      const membershipsToAdd: TenantMembership[] = [];
      if (ownerId) {
        membershipsToAdd.push({
          id: generateSecureId('mem'),
          userId: ownerId,
          tenantId: newTenantId,
          role: 'owner',
          roleId: 'owner',
          permissions: ['*'],
          createdAt: nowIso,
        });
      }
      if (assignedManager && assignedManager.id !== ownerId) {
        membershipsToAdd.push({
          id: generateSecureId('mem'),
          userId: assignedManager.id,
          tenantId: newTenantId,
          role: 'manager',
          roleId: 'manager',
          customRoleName: 'مدیر شعبه',
          permissions: [
            'tab:overview',
            'tab:appointments',
            'tab:customers',
            'tab:spaces',
            'tab:services',
            'tab:hours',
            'tab:profile',
            'tab:gallery',
            'tab:contact',
            'tab:qr',
            'tab:tickets',
            'action:manage_appointments',
            'action:edit_catalog',
          ],
          createdAt: nowIso,
        });
      }

      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants
          .map((t) =>
            t.id === rootTenant.id
              ? { ...t, businessStructure: 'multi_branch' as const, isPrimaryBranch: true }
              : t,
          )
          .concat(createdTenant),
        resources: [...(prev.resources ?? []), ...resourcesToAdd],
        services: [...prev.services, ...clonedServices],
        memberships:
          membershipsToAdd.length > 0
            ? [...(prev.memberships ?? []), ...membershipsToAdd]
            : prev.memberships,
        users: prev.users.map((u) => {
          if (u.id === ownerId) {
            return {
              ...u,
              tenantIds: Array.from(
                new Set([...(u.tenantIds ?? (u.tenantId ? [u.tenantId] : [])), newTenantId]),
              ),
            };
          }
          if (assignedManager && u.id === assignedManager.id) {
            return {
              ...u,
              role: u.role === 'customer' ? 'manager' : u.role,
              tenantId: u.tenantId || newTenantId,
              tenantIds: Array.from(
                new Set([...(u.tenantIds ?? (u.tenantId ? [u.tenantId] : [])), newTenantId]),
              ),
            };
          }
          return u;
        }),
        auditLogs: [
          {
            id: generateSecureId('aud'),
            actorUserId: currentUser?.id ?? 'system',
            actorName: currentUser?.name ?? 'سیستم',
            action: 'create_child_branch',
            targetType: 'branch' as const,
            targetId: newTenantId,
            summary: `ایجاد شعبه «${branchName}» زیر نظر «${rootTenant.name}»${assignedManager ? ` با مدیر مستقل «${assignedManager.name}»` : ''}`,
            createdAt: nowIso,
          },
          ...(prev.auditLogs ?? []),
        ].slice(0, 200),
      }));

      if (isWordPressApiEnabled()) {
        const prevRoot = rootTenant;
        const prevOwner = ownerId ? db.users.find((u) => u.id === ownerId) : undefined;
        const prevMgr = assignedManager;
        const addedResIds = new Set(resourcesToAdd.map((r) => r.id));
        const addedSvcIds = new Set(clonedServices.map((s) => s.id));
        const addedMemIds = new Set(membershipsToAdd.map((m) => m.id));
        void apiClient
          .createChildBranch(rootTenant.id, {
            name: createdTenant.name,
            slug: createdTenant.slug,
            branchLabel,
            province: createdTenant.province ?? 'تهران',
            city: createdTenant.city ?? 'تهران',
            neighborhood: createdTenant.neighborhood ?? neighborhood,
            address: createdTenant.address,
            phone: createdTenant.phone,
            cloneServices: Boolean(payload.cloneServices),
            cloneResources: Boolean(payload.cloneResources),
            cloneWorkingDays: payload.cloneWorkingDays !== false,
            ...(cleanMgrPhone ? { managerPhone: cleanMgrPhone } : {}),
          })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              tenants: prev.tenants
                .filter((t) => t.id !== newTenantId)
                .map((t) => (t.id === prevRoot.id ? prevRoot : t)),
              resources: (prev.resources ?? []).filter((r) => !addedResIds.has(r.id)),
              services: prev.services.filter((s) => !addedSvcIds.has(s.id)),
              memberships: (prev.memberships ?? []).filter((m) => !addedMemIds.has(m.id)),
              users: prev.users.map((u) => {
                if (prevOwner && u.id === prevOwner.id) return prevOwner;
                if (prevMgr && u.id === prevMgr.id) return prevMgr;
                return u;
              }),
            }));
            pushToast(
              extractSyncErrorMessage(
                err,
                'خطا در ثبت شعبه جدید روی سرور؛ ایجاد شعبه لغو شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`شعبه «${branchName}» به برند اضافه شد.`);
      return { ok: true, createdTenant };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleGenerateBranchInviteCode = useCallback(
    (tenantId: string): { ok: boolean; code?: string; error?: string } => {
      const role = getUserBranchRole(db, currentUser, tenantId);
      if (role !== 'owner' && role !== 'admin') {
        const msg = 'فقط مالک برند یا ادمین می‌تواند کد دعوت شعبه صادر کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const root = getTenantRoot(db, tenantId) ?? db.tenants.find((t) => t.id === tenantId);
      if (!root) return { ok: false, error: 'کسب‌وکار یافت نشد.' };

      const code = generateBranchInviteCodeValue();
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === root.id
            ? {
                ...t,
                businessStructure: 'multi_branch',
                isPrimaryBranch: true,
                branchInviteCode: code,
              }
            : t,
        ),
      }));

      if (isWordPressApiEnabled()) {
        const prevRoot = root;
        void apiClient.generateBranchInviteCode(root.id).catch((err) => {
          updateDb((prev) => ({
            ...prev,
            tenants: prev.tenants.map((t) => (t.id === prevRoot.id ? prevRoot : t)),
          }));
          pushToast(
            extractSyncErrorMessage(
              err,
              'خطا در صدور کد دعوت شعبه روی سرور؛ کد قبلی حفظ شد.',
            ),
            'error',
          );
        });
      }

      playUiSound('success');
      pushToast(`کد دعوت جدید شعبه صادر شد: ${code}`);
      return { ok: true, code };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleRequestBranchLinkByInvite = useCallback(
    (
      tenantId: string,
      inviteCode: string,
      branchLabel?: string,
    ): { ok: boolean; error?: string } => {
      if (!canUserManageTenant(db, currentUser, tenantId, 'action:manage_branches')) {
        const msg = 'شما مجوز ثبت درخواست اتصال برای این کسب‌وکار را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const currentTenant = db.tenants.find((t) => t.id === tenantId);
      if (!currentTenant) return { ok: false, error: 'کسب‌وکار یافت نشد.' };
      if (currentTenant.parentTenantId && currentTenant.branchLinkStatus !== 'rejected') {
        return { ok: false, error: 'این صفحه از قبل به یک برند مادر متصل شده است.' };
      }
      const hasChildren = db.tenants.some(
        (t) => t.parentTenantId === currentTenant.id && t.branchLinkStatus !== 'rejected',
      );
      if (hasChildren) {
        return { ok: false, error: 'این مجموعه خود شعبه مرکزی است و نمی‌تواند زیرمجموعه برند دیگری شود.' };
      }

      const targetRoot = findBrandRootByInviteCode(db, inviteCode);
      if (!targetRoot) {
        const msg = 'کد دعوت واردشده معتبر نیست یا برند مقصد پیدا نشد.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }
      if (targetRoot.id === currentTenant.id) {
        return { ok: false, error: 'نمی‌توانید کسب‌وکار را به خودش متصل کنید.' };
      }

      const cleanLabel = branchLabel?.trim().slice(0, 60);
      const branchRequestAlert = createSystemNotification({
        tenantId: targetRoot.id,
        recipientRole: 'manager',
        recipientUserId: targetRoot.ownerUserId,
        recipientName: targetRoot.name,
        recipientPhone: targetRoot.phone,
        category: 'branch',
        type: 'branch_event',
        targetView: 'branches',
        targetId: currentTenant.id,
        message: `درخواست اتصال شعبه «${currentTenant.name}» به برند «${targetRoot.name}» ثبت شد و منتظر بررسی شماست.`,
      });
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
        notifications: [branchRequestAlert, ...prev.notifications],
      }));

      if (isWordPressApiEnabled()) {
        const prevCurrent = currentTenant;
        void apiClient
          .requestBranchLink(currentTenant.id, {
            inviteCode: normalizeBranchInviteCode(inviteCode),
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
                'خطا در ارسال درخواست اتصال شعبه به سرور؛ تغییر بازگردانده شد.',
              ),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`درخواست اتصال به «${targetRoot.name}» ارسال شد و منتظر تایید مالک برند است.`);
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleReviewBranchLink = useCallback(
    (
      childTenantId: string,
      decision: 'approved' | 'rejected',
    ): { ok: boolean; error?: string } => {
      const child = db.tenants.find((t) => t.id === childTenantId);
      if (!child?.parentTenantId) {
        return { ok: false, error: 'درخواست اتصالی برای این شعبه ثبت نشده است.' };
      }
      const rootRole = getUserBranchRole(db, currentUser, child.parentTenantId);
      if (rootRole !== 'owner' && rootRole !== 'admin') {
        const msg = 'فقط مالک کل برند یا ادمین پلتفرم می‌تواند درخواست اتصال شعبه را تایید یا رد کند.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const branchDecisionAlert = createSystemNotification({
        tenantId: child.id,
        recipientRole: 'manager',
        recipientUserId: child.ownerUserId,
        recipientName: child.name,
        recipientPhone: child.phone,
        category: 'branch',
        type: 'branch_event',
        targetView: 'branches',
        targetId: child.id,
        message:
          decision === 'approved'
            ? `درخواست اتصال شعبه «${child.name}» به برند مادر تایید شد.`
            : `درخواست اتصال شعبه «${child.name}» توسط مالک برند رد شد.`,
      });
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) => {
          if (t.id === childTenantId) {
            return {
              ...t,
              branchLinkStatus: decision,
              businessStructure: decision === 'approved' ? 'multi_branch' : t.businessStructure,
            };
          }
          if (decision === 'approved' && t.id === child.parentTenantId) {
            return { ...t, businessStructure: 'multi_branch', isPrimaryBranch: true };
          }
          return t;
        }),
        notifications: [branchDecisionAlert, ...prev.notifications],
      }));

      if (isWordPressApiEnabled()) {
        const prevChild = child;
        const prevParent = db.tenants.find((t) => t.id === child.parentTenantId);
        void apiClient.reviewBranchLink(childTenantId, decision).catch((err) => {
          updateDb((prev) => ({
            ...prev,
            tenants: prev.tenants.map((t) => {
              if (t.id === prevChild.id) return prevChild;
              if (prevParent && t.id === prevParent.id) return prevParent;
              return t;
            }),
          }));
          pushToast(
            extractSyncErrorMessage(
              err,
              'خطا در ثبت نتیجه بررسی اتصال روی سرور؛ وضعیت قبلی بازگردانده شد.',
            ),
            'error',
          );
        });
      }

      playUiSound(decision === 'approved' ? 'success' : 'delete');
      pushToast(
        decision === 'approved'
          ? `اتصال شعبه «${child.name}» با موفقیت تایید شد.`
          : `درخواست اتصال «${child.name}» رد شد.`,
        decision === 'approved' ? 'success' : 'info',
      );
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleUnlinkBranch = useCallback(
    (childTenantId: string): { ok: boolean; error?: string } => {
      const child = db.tenants.find((t) => t.id === childTenantId);
      if (!child?.parentTenantId) {
        return { ok: false, error: 'این مجموعه به شعبه مرکزی متصل نیست.' };
      }
      const isChildOwner =
        currentUser?.role === 'admin' ||
        child.ownerUserId === currentUser?.id ||
        getUserBranchRole(db, currentUser, child.parentTenantId) === 'owner';
      if (!isChildOwner) {
        const msg = 'شما مجوز لغو اتصال یا جداسازی این شعبه را ندارید.';
        pushToast(msg, 'error');
        return { ok: false, error: msg };
      }

      const parentTenant = db.tenants.find((t) => t.id === child.parentTenantId);
      const unlinkAlert = createSystemNotification({
        tenantId: parentTenant?.id ?? child.id,
        recipientRole: 'manager',
        recipientUserId: parentTenant?.ownerUserId,
        recipientName: parentTenant?.name ?? child.name,
        recipientPhone: parentTenant?.phone ?? child.phone,
        category: 'branch',
        type: 'branch_event',
        targetView: 'branches',
        targetId: child.id,
        message: `شعبه «${child.name}» از ساختار برند مادر جدا شد.`,
      });
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === childTenantId
            ? {
                ...t,
                parentTenantId: undefined,
                branchLinkStatus: undefined,
                businessStructure: 'single',
                isPrimaryBranch: undefined,
              }
            : t,
        ),
        notifications: [unlinkAlert, ...prev.notifications],
      }));

      if (isWordPressApiEnabled()) {
        const prevChild = child;
        void apiClient.reviewBranchLink(childTenantId, 'unlink').catch((err) => {
          updateDb((prev) => ({
            ...prev,
            tenants: prev.tenants.map((t) => (t.id === prevChild.id ? prevChild : t)),
          }));
          pushToast(
            extractSyncErrorMessage(
              err,
              'خطا در جداسازی شعبه روی سرور؛ اتصال قبلی حفظ شد.',
            ),
            'error',
          );
        });
      }

      playUiSound('delete');
      pushToast(`شعبه «${child.name}» از ساختار برند مادر جدا شد.`, 'info');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  return {
    handleUpdateBusinessStructure,
    handleSaveBrandRoleDefinitions,
    handleCreateChildBranch,
    handleGenerateBranchInviteCode,
    handleRequestBranchLinkByInvite,
    handleReviewBranchLink,
    handleUnlinkBranch,
  };
}
