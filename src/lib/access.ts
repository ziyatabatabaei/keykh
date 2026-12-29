import {
  BranchBaseRole,
  BranchPermissionKey,
  BranchRoleDefinition,
  KeyKhalieDatabase,
  PlanLimits,
  SubscriptionPlan,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';
import { getCurrentMonthPrefix } from './booking';

export const MANAGER_PERMISSION_CATALOG: {
  key: Exclude<BranchPermissionKey, '*'>;
  label: string;
  description: string;
  group: 'عملیات روزانه' | 'رشد و مالی' | 'خدمات و چیدمان' | 'برند و شعب' | 'عملیات تخصصی';
}[] = [
  { key: 'tab:overview', label: 'خلاصه و سهمیه', description: 'مشاهده وضعیت کلی و آمار روزانه شعبه', group: 'عملیات روزانه' },
  { key: 'tab:appointments', label: 'لیست نوبت‌ها و تقویم', description: 'مشاهده و فیلتر رزروهای مشتریان', group: 'عملیات روزانه' },
  { key: 'tab:customers', label: 'باشگاه مشتریان (CRM)', description: 'مشاهده پرونده، برچسب و یادداشت مشتری', group: 'عملیات روزانه' },
  { key: 'tab:tickets', label: 'تیکت و پشتیبانی', description: 'ارسال و پیگیری تیکت‌های پشتیبانی', group: 'عملیات روزانه' },
  { key: 'tab:account', label: 'پروفایل شخصی', description: 'ویرایش اطلاعات فردی حساب کاربری', group: 'عملیات روزانه' },
  { key: 'tab:analytics', label: 'گزارش سود و درآمد', description: 'مشاهده درآمد، هزینه‌ها و سود خالص', group: 'رشد و مالی' },
  { key: 'tab:marketing', label: 'پیامک و وفاداری', description: 'تنظیم پیامک خودکار و امتیاز وفاداری', group: 'رشد و مالی' },
  { key: 'tab:offers', label: 'تخفیف، پکیج و گیفت', description: 'مدیریت کد تخفیف، پکیج و کارت هدیه', group: 'رشد و مالی' },
  { key: 'tab:spaces', label: 'منابع، میز و چیدمان', description: 'مدیریت متخصصان، صندلی، میز یا سیستم‌ها', group: 'خدمات و چیدمان' },
  { key: 'tab:services', label: 'خدمات و پکیج‌ها', description: 'مشاهده و تنظیم فهرست خدمات قابل رزرو', group: 'خدمات و چیدمان' },
  { key: 'tab:hours', label: 'ساعات کاری و تعطیلات', description: 'تغییر ساعت بازگشایی و استثناهای تقویم', group: 'خدمات و چیدمان' },
  { key: 'tab:profile', label: 'ظاهر و پروفایل کسب‌وکار', description: 'ویرایش رنگ، لوگو، توضیحات و چیدمان صفحه', group: 'برند و شعب' },
  { key: 'tab:gallery', label: 'گالری و نمونه‌کار', description: 'مدیریت تصاویر ویترین و آلبوم نمونه‌کار', group: 'برند و شعب' },
  { key: 'tab:contact', label: 'راه‌های ارتباطی', description: 'ویرایش شماره تماس، آدرس و شبکه‌ها', group: 'برند و شعب' },
  { key: 'tab:qr', label: 'کد QR و پوستر چاپی', description: 'تولید و دانلود پوستر و لینک رزرو', group: 'برند و شعب' },
  { key: 'tab:branches', label: 'شعب، نقش‌ها و استند NFC', description: 'تنظیم استند NFC، ساختار چندشعبه‌ای و نقش‌ها', group: 'برند و شعب' },
  { key: 'action:manage_appointments', label: 'ثبت، تایید، لغو و جابجایی نوبت', description: 'تغییر وضعیت رزرو، ثبت نوبت دستی و ارسال پیام به مشتری', group: 'عملیات تخصصی' },
  { key: 'action:edit_catalog', label: 'افزودن، ویرایش و حذف خدمات/منابع', description: 'تغییر کاتالوگ، ساعات کاری و اطلاعات پروفایل شعبه', group: 'عملیات تخصصی' },
  { key: 'action:manage_branches', label: 'مدیریت شعب، نقش‌ها و تیم', description: 'ایجاد شعبه، تعریف نقش سفارشی و تغییر مدیران', group: 'عملیات تخصصی' },
];

export const DEFAULT_BRANCH_ROLES: BranchRoleDefinition[] = [
  {
    id: 'owner',
    name: 'مالک کل برند',
    description: 'دسترسی کامل به شعبه مرکزی، همه شعب زیرمجموعه، تنظیمات مالی، برندینگ و تعریف نقش‌ها.',
    baseRole: 'owner',
    permissions: ['*'],
    isSystem: true,
    scope: 'platform',
  },
  {
    id: 'manager',
    name: 'مدیر شعبه',
    description: 'مدیریت کامل نوبت‌ها، خدمات، منابع، ساعات کاری، CRM و تنظیمات همان شعبه.',
    baseRole: 'manager',
    permissions: [
      'tab:overview',
      'tab:appointments',
      'tab:customers',
      'tab:analytics',
      'tab:marketing',
      'tab:offers',
      'tab:spaces',
      'tab:services',
      'tab:hours',
      'tab:profile',
      'tab:gallery',
      'tab:contact',
      'tab:qr',
      'tab:branches',
      'tab:account',
      'tab:tickets',
      'action:manage_appointments',
      'action:edit_catalog',
    ],
    isSystem: true,
    scope: 'platform',
  },
  {
    id: 'staff',
    name: 'همکار / پذیرش شعبه',
    description: 'عملیات روزمره نوبت‌ها، پذیرش، ثبت نوبت دستی و مشتریان بدون دسترسی به مالی، حذف خدمات و تنظیمات برند.',
    baseRole: 'staff',
    permissions: [
      'tab:overview',
      'tab:appointments',
      'tab:customers',
      'tab:account',
      'tab:tickets',
      'action:manage_appointments',
    ],
    isSystem: true,
    scope: 'platform',
  },
];

export function getTenantPlan(
  db: KeyKhalieDatabase,
  tenant: Tenant | undefined,
): SubscriptionPlan | undefined {
  if (!tenant) return undefined;
  return db.plans.find((p) => p.id === tenant.planId) ?? db.plans[0];
}

export function isGlobalFeatureEnabled(
  db: KeyKhalieDatabase,
  featureKey: string,
): boolean {
  const item = db.featureCatalog.find((f) => f.key === featureKey);
  return item ? item.globallyEnabled : false;
}

/**
 * Core Access Control check:
 * 1. Global kill-switch (`featureCatalog.globallyEnabled`) always wins.
 * 2. If Platform Admin defined a per-manager `tenant.featureOverrides[featureKey]` boolean, use it.
 * 3. Otherwise fall back to the Tenant's subscription plan setting.
 */
export function hasFeature(
  db: KeyKhalieDatabase,
  tenant: Tenant | undefined,
  featureKey: string,
): boolean {
  if (!tenant || !tenant.isActive) return false;
  if (!isGlobalFeatureEnabled(db, featureKey)) return false;
  const override = tenant.featureOverrides?.[featureKey];
  if (typeof override === 'boolean') return override;
  const plan = getTenantPlan(db, tenant);
  if (!plan) return false;
  return Boolean(plan.features[featureKey]);
}

export function getFeatureGateReason(
  db: KeyKhalieDatabase,
  tenant: Tenant | undefined,
  featureKey: string,
): string | null {
  if (!tenant) return 'کسب‌وکار یافت نشد.';
  const catalogItem = db.featureCatalog.find((f) => f.key === featureKey);
  if (!catalogItem || !catalogItem.globallyEnabled) {
    return 'این قابلیت توسط مدیر اصلی پلتفرم در کل سیستم غیرفعال شده است.';
  }
  const override = tenant.featureOverrides?.[featureKey];
  if (override === false) {
    return 'این قابلیت به‌صورت اختصاصی توسط مدیر سیستم برای کسب‌وکار شما غیرفعال شده است.';
  }
  if (override === true) {
    return null;
  }
  const plan = getTenantPlan(db, tenant);
  if (!plan || !plan.features[featureKey]) {
    return `این قابلیت در پلن فعلی شما (${plan?.name ?? 'نامشخص'}) فعال نیست. برای استفاده، پلن خود را ارتقا دهید.`;
  }
  return null;
}

export interface PlanUsageSummary {
  plan?: SubscriptionPlan;
  limits: PlanLimits;
  servicesUsed: number;
  galleryUsed: number;
  monthlyBookingsUsed: number;
  canAddService: boolean;
  canAddGallery: boolean;
  canAcceptBooking: boolean;
}

export function getPlanUsage(
  db: KeyKhalieDatabase,
  tenant: Tenant | undefined,
): PlanUsageSummary {
  const plan = getTenantPlan(db, tenant);
  const baseLimits: PlanLimits = plan?.limits ?? {
    maxServices: 3,
    maxGalleryItems: 2,
    maxMonthlyBookings: 20,
  };
  const limits: PlanLimits = {
    maxServices:
      typeof tenant?.limitOverrides?.maxServices === 'number'
        ? tenant.limitOverrides.maxServices
        : baseLimits.maxServices,
    maxGalleryItems:
      typeof tenant?.limitOverrides?.maxGalleryItems === 'number'
        ? tenant.limitOverrides.maxGalleryItems
        : baseLimits.maxGalleryItems,
    maxMonthlyBookings:
      typeof tenant?.limitOverrides?.maxMonthlyBookings === 'number'
        ? tenant.limitOverrides.maxMonthlyBookings
        : baseLimits.maxMonthlyBookings,
  };

  if (!tenant) {
    return {
      plan,
      limits,
      servicesUsed: 0,
      galleryUsed: 0,
      monthlyBookingsUsed: 0,
      canAddService: false,
      canAddGallery: false,
      canAcceptBooking: false,
    };
  }

  const monthPrefix = getCurrentMonthPrefix();
  const servicesUsed = db.services.filter((s) => s.tenantId === tenant.id).length;
  const galleryUsed = db.gallery.filter((g) => g.tenantId === tenant.id).length;
  const monthlyBookingsUsed = db.appointments.filter(
    (a) =>
      a.tenantId === tenant.id &&
      a.status !== 'cancelled' &&
      a.date.startsWith(monthPrefix),
  ).length;

  return {
    plan,
    limits,
    servicesUsed,
    galleryUsed,
    monthlyBookingsUsed,
    canAddService: limits.maxServices === -1 || servicesUsed < limits.maxServices,
    canAddGallery:
      hasFeature(db, tenant, 'gallery_portfolio') &&
      (limits.maxGalleryItems === -1 || galleryUsed < limits.maxGalleryItems),
    canAcceptBooking:
      limits.maxMonthlyBookings === -1 || monthlyBookingsUsed < limits.maxMonthlyBookings,
  };
}

export function formatLimitValue(limit: number): string {
  return limit === -1 ? 'نامحدود' : `${limit.toLocaleString('fa-IR')}`;
}

export function getTenantRoot(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  tenantId: string | undefined,
): Tenant | undefined {
  if (!tenantId) return undefined;
  let current = db.tenants.find((t) => t.id === tenantId);
  const visited = new Set<string>();
  while (current?.parentTenantId && !visited.has(current.id)) {
    visited.add(current.id);
    const parent = db.tenants.find((t) => t.id === current!.parentTenantId);
    if (!parent) break;
    current = parent;
  }
  return current;
}

export function getTenantBranchFamily(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  tenantId: string | undefined,
): {
  rootTenant?: Tenant;
  branches: Tenant[];
  approvedBranches: Tenant[];
  pendingBranches: Tenant[];
} {
  const rootTenant = getTenantRoot(db, tenantId);
  if (!rootTenant) {
    return { branches: [], approvedBranches: [], pendingBranches: [] };
  }
  const children = db.tenants.filter((t) => t.parentTenantId === rootTenant.id);
  const branches = [rootTenant, ...children];
  const approvedBranches = branches.filter(
    (b) => b.id === rootTenant.id || b.branchLinkStatus !== 'pending' && b.branchLinkStatus !== 'rejected',
  );
  const pendingBranches = children.filter((b) => b.branchLinkStatus === 'pending');
  return { rootTenant, branches, approvedBranches, pendingBranches };
}

export function getPlatformRoleCatalog(
  db: Pick<KeyKhalieDatabase, 'siteConfig'>,
): BranchRoleDefinition[] {
  const custom = db.siteConfig?.roleDefinitions;
  if (!Array.isArray(custom) || custom.length === 0) {
    return DEFAULT_BRANCH_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] }));
  }
  const merged = new Map<string, BranchRoleDefinition>();
  DEFAULT_BRANCH_ROLES.forEach((def) => {
    merged.set(def.id, { ...def, permissions: [...def.permissions] });
  });
  custom.forEach((role) => {
    if (!role || !role.id || !role.name) return;
    merged.set(role.id, {
      ...role,
      permissions: role.id === 'owner' ? ['*'] : [...(role.permissions ?? [])],
    });
  });
  return Array.from(merged.values());
}

export function getMergedRoleCatalog(
  db: Pick<KeyKhalieDatabase, 'siteConfig' | 'tenants'>,
  tenantId?: string,
): BranchRoleDefinition[] {
  const baseRoles = getPlatformRoleCatalog(db);
  if (!tenantId) return baseRoles;
  const root = getTenantRoot(db, tenantId);
  const tenant = db.tenants.find((t) => t.id === tenantId);
  const brandOverrides = root?.roleDefinitions ?? tenant?.roleDefinitions;
  if (!Array.isArray(brandOverrides) || brandOverrides.length === 0) {
    return baseRoles;
  }
  const merged = new Map<string, BranchRoleDefinition>(
    baseRoles.map((r) => [r.id, { ...r, permissions: [...r.permissions] }]),
  );
  brandOverrides.forEach((role) => {
    if (!role || !role.id || !role.name) return;
    merged.set(role.id, {
      ...role,
      permissions: role.id === 'owner' ? ['*'] : [...(role.permissions ?? [])],
      scope: 'brand',
    });
  });
  return Array.from(merged.values());
}

function findDirectMembership(
  memberships: TenantMembership[] | undefined,
  userId: string,
  tenantId: string,
): TenantMembership | undefined {
  return (memberships ?? []).find((m) => m.userId === userId && m.tenantId === tenantId);
}

function isUserDirectOwnerOfTenant(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants'>,
  user: User,
  tenantId: string,
): boolean {
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (tenant?.ownerUserId === user.id) return true;
  const mem = findDirectMembership(db.memberships, user.id, tenantId);
  if (mem?.role === 'owner') return true;
  return false;
}

export function getUserBranchRole(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants'>,
  user: User | null | undefined,
  tenantId: string | undefined,
): 'admin' | BranchBaseRole | null {
  if (!user || !tenantId || user.isDisabled) return null;
  if (user.role === 'admin') return 'admin';
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (!tenant) return null;

  if (isUserDirectOwnerOfTenant(db, user, tenantId)) {
    return 'owner';
  }

  // Brand root owner inherits full owner privileges on approved child branches
  if (
    tenant.parentTenantId &&
    tenant.branchLinkStatus !== 'rejected' &&
    tenant.branchLinkStatus !== 'pending' &&
    isUserDirectOwnerOfTenant(db, user, tenant.parentTenantId)
  ) {
    return 'owner';
  }

  const mem = findDirectMembership(db.memberships, user.id, tenantId);
  if (mem) {
    return mem.role;
  }

  // Legacy single/multi-tenant manager fallback
  if (user.role === 'manager') {
    if (user.tenantId === tenantId) {
      // Single-branch registered manager owns their tenant when ownerUserId matches or no separate owner exists
      return !tenant.ownerUserId || tenant.ownerUserId === user.id ? 'owner' : 'manager';
    }
    if (Array.isArray(user.tenantIds) && user.tenantIds.includes(tenantId)) {
      return 'manager';
    }
  }

  return null;
}

export function getEffectiveRolePermissions(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants' | 'siteConfig'>,
  user: User | null | undefined,
  tenantId: string | undefined,
): {
  role: 'admin' | BranchBaseRole | null;
  roleDefinition?: BranchRoleDefinition;
  permissions: BranchPermissionKey[];
} {
  const branchRole = getUserBranchRole(db, user, tenantId);
  if (!user || !tenantId || !branchRole) {
    return { role: null, permissions: [] };
  }
  const catalog = getMergedRoleCatalog(db, tenantId);
  if (branchRole === 'admin' || branchRole === 'owner') {
    const ownerDef = catalog.find((r) => r.id === 'owner');
    return { role: branchRole, roleDefinition: ownerDef, permissions: ['*'] };
  }

  const mem = findDirectMembership(db.memberships, user.id, tenantId);
  const targetRoleId = mem?.roleId || branchRole;
  const roleDef =
    catalog.find((r) => r.id === targetRoleId) ??
    catalog.find((r) => r.id === branchRole) ??
    DEFAULT_BRANCH_ROLES.find((r) => r.id === branchRole);

  const permSet = new Set<BranchPermissionKey>(roleDef?.permissions ?? []);
  if (Array.isArray(mem?.permissions)) {
    mem.permissions.forEach((p) => {
      if (p) permSet.add(p as BranchPermissionKey);
    });
  }
  return {
    role: branchRole,
    roleDefinition: roleDef,
    permissions: Array.from(permSet),
  };
}

export function hasBranchPermission(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants' | 'siteConfig'>,
  user: User | null | undefined,
  tenantId: string | undefined,
  permission: BranchPermissionKey,
): boolean {
  const { role, permissions } = getEffectiveRolePermissions(db, user, tenantId);
  if (!role) return false;
  if (role === 'admin' || role === 'owner' || permissions.includes('*')) return true;
  if (permission === 'tab:services' || permission === 'tab:spaces') {
    return permissions.includes(permission) || permissions.includes('tab:services') || permissions.includes('tab:spaces');
  }
  return permissions.includes(permission);
}

export function canUserAccessManagerTab(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants' | 'siteConfig'>,
  user: User | null | undefined,
  tenantId: string | undefined,
  tab: string,
): boolean {
  return hasBranchPermission(db, user, tenantId, `tab:${tab}` as BranchPermissionKey);
}

export function getManageableTenants(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants'>,
  user: User | null | undefined,
): Tenant[] {
  if (!user || user.isDisabled) return [];
  if (user.role === 'admin') return db.tenants;
  return db.tenants.filter((t) => getUserBranchRole(db, user, t.id) !== null);
}

export interface ResolvedBranchMember {
  userId: string;
  user?: User;
  role: BranchBaseRole;
  roleId: string;
  roleName: string;
  permissions: BranchPermissionKey[];
  membershipId?: string;
  isPrimaryOwner: boolean;
  isInheritedOwner?: boolean;
}

export function getBranchMembers(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants' | 'siteConfig' | 'users'>,
  tenantId: string | undefined,
): ResolvedBranchMember[] {
  if (!tenantId) return [];
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (!tenant) return [];
  const catalog = getMergedRoleCatalog(db, tenantId);
  const ownerDef = catalog.find((r) => r.id === 'owner') ?? DEFAULT_BRANCH_ROLES[0];
  const userMap = new Map<string, User>((db.users ?? []).map((u) => [u.id, u]));
  const membersMap = new Map<string, ResolvedBranchMember>();

  if (tenant.ownerUserId) {
    membersMap.set(tenant.ownerUserId, {
      userId: tenant.ownerUserId,
      user: userMap.get(tenant.ownerUserId),
      role: 'owner',
      roleId: 'owner',
      roleName: ownerDef.name,
      permissions: ['*'],
      isPrimaryOwner: true,
    });
  }

  if (
    tenant.parentTenantId &&
    tenant.branchLinkStatus !== 'rejected' &&
    tenant.branchLinkStatus !== 'pending'
  ) {
    const parent = db.tenants.find((t) => t.id === tenant.parentTenantId);
    if (parent?.ownerUserId && !membersMap.has(parent.ownerUserId)) {
      membersMap.set(parent.ownerUserId, {
        userId: parent.ownerUserId,
        user: userMap.get(parent.ownerUserId),
        role: 'owner',
        roleId: 'owner',
        roleName: `${ownerDef.name} (برند مادر)`,
        permissions: ['*'],
        isPrimaryOwner: true,
        isInheritedOwner: true,
      });
    }
  }

  for (const mem of db.memberships ?? []) {
    if (mem.tenantId !== tenantId) continue;
    const isPrimary = Boolean(tenant.ownerUserId && tenant.ownerUserId === mem.userId);
    const targetRoleId = isPrimary ? 'owner' : mem.roleId || mem.role;
    const roleDef =
      catalog.find((r) => r.id === targetRoleId) ??
      catalog.find((r) => r.id === mem.role) ??
      DEFAULT_BRANCH_ROLES.find((r) => r.id === mem.role);
    const effectiveRole: BranchBaseRole = isPrimary ? 'owner' : mem.role;
    const perms: BranchPermissionKey[] =
      effectiveRole === 'owner'
        ? ['*']
        : Array.from(
            new Set([
              ...(roleDef?.permissions ?? []),
              ...((mem.permissions ?? []) as BranchPermissionKey[]),
            ]),
          );
    membersMap.set(mem.userId, {
      userId: mem.userId,
      user: userMap.get(mem.userId),
      role: effectiveRole,
      roleId: targetRoleId,
      roleName: roleDef?.name ?? mem.customRoleName ?? (effectiveRole === 'staff' ? 'همکار / پذیرش شعبه' : 'مدیر شعبه'),
      permissions: perms,
      membershipId: mem.id,
      isPrimaryOwner: isPrimary,
    });
  }

  for (const u of db.users ?? []) {
    if (u.role !== 'manager' || membersMap.has(u.id)) continue;
    const matchesLegacy = u.tenantId === tenantId || (Array.isArray(u.tenantIds) && u.tenantIds.includes(tenantId));
    if (!matchesLegacy) continue;
    const inferredRole: BranchBaseRole =
      u.tenantId === tenantId && !tenant.ownerUserId ? 'owner' : 'manager';
    const roleDef =
      catalog.find((r) => r.id === inferredRole) ??
      DEFAULT_BRANCH_ROLES.find((r) => r.id === inferredRole);
    membersMap.set(u.id, {
      userId: u.id,
      user: u,
      role: inferredRole,
      roleId: inferredRole,
      roleName: roleDef?.name ?? (inferredRole === 'owner' ? ownerDef.name : 'مدیر شعبه'),
      permissions: inferredRole === 'owner' ? ['*'] : [...(roleDef?.permissions ?? [])],
      isPrimaryOwner: inferredRole === 'owner' && !tenant.ownerUserId,
    });
  }

  return Array.from(membersMap.values()).sort((a, b) => {
    const rank = (m: ResolvedBranchMember) =>
      m.isPrimaryOwner ? 0 : m.role === 'owner' ? 1 : m.role === 'manager' ? 2 : 3;
    return rank(a) - rank(b);
  });
}

/**
 * Centralized tenant-management authorization boundary.
 * Supports multi-branch owner inheritance, dynamic custom roles, and granular permissions
 * without breaking legacy `user.tenantId` callers.
 */
export function canUserManageTenant(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants' | 'siteConfig'>,
  user: User | null | undefined,
  tenantId: string | undefined,
  requiredPermission?: BranchPermissionKey,
): boolean {
  if (!user || !tenantId || user.isDisabled) return false;
  const role = getUserBranchRole(db, user, tenantId);
  if (!role) return false;
  if (!requiredPermission) return true;
  return hasBranchPermission(db, user, tenantId, requiredPermission);
}


