import { useCallback } from 'react';
import {
  canUserManageTenant,
  DEFAULT_BRANCH_ROLES,
  getMergedRoleCatalog,
  getTenantBranchFamily,
  getTenantRoot,
  getUserBranchRole,
} from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { generateSecureCode, generateSecureId } from '@/src/lib/crypto';
import { DEFAULT_WORKING_DAYS, GENERATED_IMAGES } from '@/src/data/defaults';
import { IRAN_CITY_PRESETS } from '@/src/lib/geo';
import { validateStrictSlug } from '@/src/lib/formValidation';
import { extractNormalizedIranPhoneInput } from '@/src/lib/phoneFormat';
import { playUiSound } from '@/src/lib/soundEffects';
import type { ToastType } from '@/src/components/ToastHost';
import type {
  BookingResource,
  BranchPermissionKey,
  BranchRoleDefinition,
  BusinessStructure,
  KeyKhalieDatabase,
  ResourceKind,
  ServiceItem,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';

interface UseBranchActionsArgs {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
}

export interface CreateChildBranchPayload {
  branchLabel: string;
  name: string;
  slug: string;
  province: string;
  city: string;
  neighborhood: string;
  address?: string;
  phone?: string;
  cloneServices?: boolean;
}

export interface UpsertBranchMemberPayload {
  userId?: string;
  phone?: string;
  roleId: string;
  permissions?: BranchPermissionKey[];
}

export interface BranchActionsApi {
  handleUpdateBusinessStructure: (
    tenantId: string,
    structure: BusinessStructure,
    initialBranchLabel?: string,
  ) => { ok: boolean; error?: string };
  handleSaveBrandRoleDefinitions: (
    tenantId: string,
    roleDefinitions: BranchRoleDefinition[],
  ) => { ok: boolean; error?: string };
  handleCreateChildBranch: (
    tenantId: string,
    payload: CreateChildBranchPayload,
  ) => { ok: boolean; error?: string; createdTenant?: Tenant };
  handleGenerateBranchInviteCode: (
    tenantId: string,
  ) => { ok: boolean; code?: string; error?: string };
  handleRequestBranchLinkByInvite: (
    tenantId: string,
    inviteCode: string,
    branchLabel?: string,
  ) => { ok: boolean; error?: string };
  handleReviewBranchLink: (
    childTenantId: string,
    decision: 'approved' | 'rejected',
  ) => { ok: boolean; error?: string };
  handleUnlinkBranch: (childTenantId: string) => { ok: boolean; error?: string };
  handleUpsertBranchMember: (
    tenantId: string,
    payload: UpsertBranchMemberPayload,
  ) => { ok: boolean; error?: string; membership?: TenantMembership };
  handleRemoveBranchMember: (
    tenantId: string,
    userId: string,
  ) => { ok: boolean; error?: string };
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBranchInviteCodeValue(): string {
  return `KKB-${generateSecureCode(INVITE_ALPHABET, 6)}`;
}

export function normalizeBranchInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function findBrandRootByInviteCode(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  rawCode: string,
): Tenant | undefined {
  const code = normalizeBranchInviteCode(rawCode);
  if (!code || code.length < 4) return undefined;
  return db.tenants.find(
    (t) =>
      !t.parentTenantId &&
      t.isActive &&
      Boolean(t.branchInviteCode) &&
      normalizeBranchInviteCode(t.branchInviteCode ?? '') === code,
  );
}

export function resolveInviteLinkForRegistration(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  branchInviteCode?: string,
  branchLabel?: string,
): { error?: string; fields?: Partial<Tenant>; rootName?: string } {
  const trimmedCode = branchInviteCode?.trim();
  if (!trimmedCode) return {};
  const matchedRoot = findBrandRootByInviteCode(db, trimmedCode);
  if (!matchedRoot) {
    return { error: 'کد دعوت برند واردشده معتبر نیست یا برند مادر فعال نیست.' };
  }
  const cleanLabel = branchLabel?.trim().slice(0, 60);
  return {
    rootName: matchedRoot.name,
    fields: {
      businessStructure: 'multi_branch',
      parentTenantId: matchedRoot.id,
      branchLinkStatus: 'pending',
      isPrimaryBranch: false,
      ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
    },
  };
}

function inferBranchResourceKind(preset?: string): ResourceKind {
  if (preset === 'gamenet') return 'system';
  if (preset === 'cafe') return 'table';
  if (preset === 'mechanic') return 'bay';
  return 'staff';
}

export function sanitizeRoleDefinitionsInput(
  rawRoles: BranchRoleDefinition[],
  scope: 'platform' | 'brand',
): BranchRoleDefinition[] {
  const seen = new Set<string>();
  const out: BranchRoleDefinition[] = [];
  for (const r of rawRoles) {
    if (!r || typeof r !== 'object') continue;
    const rawId = String(r.id || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);
    const name = String(r.name || '').trim().slice(0, 48);
    if (!rawId || !name || seen.has(rawId)) continue;
    seen.add(rawId);
    const baseRole =
      rawId === 'owner'
        ? 'owner'
        : r.baseRole === 'staff'
          ? 'staff'
          : 'manager';
    const permissions =
      rawId === 'owner'
        ? (['*'] as BranchRoleDefinition['permissions'])
        : Array.from(
            new Set(
              (Array.isArray(r.permissions) ? r.permissions : []).filter(
                (p) => typeof p === 'string' && p !== '*',
              ),
            ),
          );
    out.push({
      id: rawId,
      name,
      description: r.description?.trim() ? r.description.trim().slice(0, 180) : undefined,
      baseRole,
      permissions,
      isSystem: Boolean(r.isSystem || rawId === 'owner' || rawId === 'manager' || rawId === 'staff'),
      scope: r.scope ?? scope,
    });
  }
  return out;
}

export function useBranchActions({
  db,
  updateDb,
  currentUser,
  pushToast,
}: UseBranchActionsArgs): BranchActionsApi {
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
        void apiClient
          .updateTenantBranchMeta(tenantId, {
            businessStructure: structure,
            ...(trimmedLabel ? { branchLabel: trimmedLabel } : {}),
          })
          .catch(() => undefined);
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
        void apiClient
          .updateTenantBranchMeta(targetId, { roleDefinitions: cleanRoles })
          .catch(() => undefined);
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
        workingDays: rootTenant.workingDays.map((d) => ({ ...d })),
        visibleSections: { ...rootTenant.visibleSections },
        isActive: true,
        createdAt: nowIso,
      };

      const defaultResource: BookingResource = {
        id: generateSecureId('res'),
        tenantId: newTenantId,
        name: `${branchLabel} (ظرفیت اصلی)`,
        kind: inferBranchResourceKind(category?.themePreset),
        capacity: 1,
        isActive: true,
      };

      const clonedServices: ServiceItem[] = payload.cloneServices
        ? db.services
            .filter((s) => s.tenantId === rootTenant.id && s.isActive)
            .map((s) => ({
              ...s,
              id: generateSecureId('svc'),
              tenantId: newTenantId,
            }))
        : [];

      const ownerMembership: TenantMembership | null = ownerId
        ? {
            id: generateSecureId('mem'),
            userId: ownerId,
            tenantId: newTenantId,
            role: 'owner',
            permissions: ['*'],
            createdAt: nowIso,
          }
        : null;

      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants
          .map((t) =>
            t.id === rootTenant.id
              ? { ...t, businessStructure: 'multi_branch' as const, isPrimaryBranch: true }
              : t,
          )
          .concat(createdTenant),
        resources: [...(prev.resources ?? []), defaultResource],
        services: [...prev.services, ...clonedServices],
        memberships: ownerMembership
          ? [...(prev.memberships ?? []), ownerMembership]
          : prev.memberships,
        users: prev.users.map((u) =>
          u.id === ownerId
            ? {
                ...u,
                tenantIds: Array.from(new Set([...(u.tenantIds ?? (u.tenantId ? [u.tenantId] : [])), newTenantId])),
              }
            : u,
        ),
      }));

      if (isWordPressApiEnabled()) {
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
          })
          .catch(() => undefined);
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
        void apiClient.generateBranchInviteCode(root.id).catch(() => undefined);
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
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .requestBranchLink(currentTenant.id, {
            inviteCode: normalizeBranchInviteCode(inviteCode),
            ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
          })
          .catch(() => undefined);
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
      }));

      if (isWordPressApiEnabled()) {
        void apiClient.reviewBranchLink(childTenantId, decision).catch(() => undefined);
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
      }));

      if (isWordPressApiEnabled()) {
        void apiClient.reviewBranchLink(childTenantId, 'unlink').catch(() => undefined);
      }

      playUiSound('delete');
      pushToast(`شعبه «${child.name}» از ساختار برند مادر جدا شد.`, 'info');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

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
        };
      });

      if (isWordPressApiEnabled()) {
        void apiClient
          .upsertBranchMember(tenantId, {
            userId: targetUser.id,
            phone: targetUser.phone,
            roleId: roleDef.id,
            role: roleDef.baseRole,
            customRoleName: roleDef.name,
            permissions: nextMembership.permissions,
          })
          .catch(() => undefined);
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
        };
      });

      if (isWordPressApiEnabled()) {
        void apiClient.removeBranchMember(tenantId, userId).catch(() => undefined);
      }

      playUiSound('delete');
      pushToast('عضو انتخاب‌شده از تیم شعبه حذف شد.', 'info');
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
    handleUpsertBranchMember,
    handleRemoveBranchMember,
  };
}
