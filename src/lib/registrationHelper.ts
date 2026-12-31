import { DEFAULT_WORKING_DAYS, GENERATED_IMAGES } from '@/src/data/defaults';
import { IRAN_CITY_PRESETS } from '@/src/lib/geo';
import { extractNormalizedIranPhoneInput } from '@/src/lib/phoneFormat';
import { generateSecureId } from '@/src/lib/crypto';
import { createSystemNotification } from '@/src/lib/notifications';
import type {
  BookingResource,
  KeyKhalieDatabase,
  ResourceKind,
  Tenant,
  TenantMembership,
  User,
  UserRole,
} from '@/src/types/contracts';
import { findBrandRootByInviteCode } from '@/src/hooks/useBranchActions';

export type BusinessRegistrationMode = 'single' | 'multi_branch_root' | 'attach_existing';
export type BranchAttachPath = 'existing_owner' | 'invite_code' | 'pending_brand';

export interface RegisterUserOrBusinessPayload {
  name: string;
  phone: string;
  passwordHash: string;
  role: Exclude<UserRole, 'admin'>;
  businessName?: string;
  businessSlug?: string;
  categoryId?: string;
  province?: string;
  city?: string;
  neighborhood?: string;
  address?: string;
  tagline?: string;
  branchInviteCode?: string;
  branchLabel?: string;
  registrationMode?: BusinessRegistrationMode;
  attachPath?: BranchAttachPath;
  parentTenantId?: string;
  existingOwnerVerifiedUserId?: string;
  skipRedirect?: boolean;
}

function inferResourceKind(preset?: string): ResourceKind {
  if (preset === 'gamenet') return 'system';
  if (preset === 'cafe') return 'table';
  if (preset === 'mechanic') return 'bay';
  return 'staff';
}

export interface RegistrationExecutionResult {
  error?: string;
  nextUserId?: string;
  createdTenant?: Tenant;
  toastText?: string;
  shouldRedirectManager?: boolean;
  updater?: (prev: KeyKhalieDatabase) => KeyKhalieDatabase;
}

export function buildRegistrationMutation(
  db: KeyKhalieDatabase,
  payload: RegisterUserOrBusinessPayload,
): RegistrationExecutionResult {
  const safeRole: 'customer' | 'manager' =
    payload.role === 'manager' ? 'manager' : 'customer';
  const cleanPhone = extractNormalizedIranPhoneInput(payload.phone) || payload.phone.trim();
  const existingUser = db.users.find(
    (u) => (extractNormalizedIranPhoneInput(u.phone) || u.phone.trim()) === cleanPhone,
  );
  const nowIso = new Date().toISOString();

  if (safeRole === 'customer') {
    if (existingUser) {
      return { error: 'این شماره موبایل قبلاً ثبت شده است.' };
    }
    const userId = generateSecureId('u');
    const newCustomer: User = {
      id: userId,
      name: payload.name,
      phone: cleanPhone,
      passwordHash: payload.passwordHash,
      role: 'customer',
      createdAt: nowIso,
    };
    return {
      nextUserId: userId,
      toastText: `حساب کاربری ${newCustomer.name} ایجاد شد.`,
      updater: (prev) => ({
        ...prev,
        users: [...prev.users, newCustomer],
      }),
    };
  }

  // Manager / Business registration path
  const slug = (payload.businessSlug ?? '').trim().toLowerCase();
  if (!slug || db.tenants.some((t) => t.slug.toLowerCase() === slug)) {
    return { error: 'این آدرس ساب‌دامین قبلاً انتخاب شده یا معتبر نیست.' };
  }

  const mode: BusinessRegistrationMode =
    payload.registrationMode ??
    (payload.branchInviteCode?.trim() ? 'attach_existing' : 'single');
  const attachPath: BranchAttachPath =
    payload.attachPath ??
    (payload.existingOwnerVerifiedUserId
      ? 'existing_owner'
      : payload.branchInviteCode?.trim()
        ? 'invite_code'
        : 'pending_brand');

  const isExistingOwnerFlow =
    mode === 'attach_existing' &&
    attachPath === 'existing_owner' &&
    Boolean(payload.existingOwnerVerifiedUserId);

  if (isExistingOwnerFlow) {
    if (!existingUser || existingUser.id !== payload.existingOwnerVerifiedUserId) {
      return { error: 'تایید هویت مالک موجود انجام نشده است. لطفاً رمز عبور صحیح وارد کنید.' };
    }
    if (existingUser.isDisabled) {
      return { error: 'این حساب کاربری مسدود شده است.' };
    }
  } else if (existingUser) {
    // Auto-promote existing customer account cleanly when using valid invite code or adding branch
    if (existingUser.isDisabled) {
      return { error: 'این حساب کاربری مسدود شده است.' };
    }
    if (existingUser.role === 'manager' && !payload.branchInviteCode?.trim()) {
      return {
        error:
          'این شماره قبلاً به‌عنوان مدیر ثبت شده است. از گزینه «افزودن شعبه برای مجموعه فعال — مالک موجود» استفاده کنید.',
      };
    }
  }

  const chosenCity = payload.city ?? 'تهران';
  const cityPreset = IRAN_CITY_PRESETS.find((c) => c.name === chosenCity);
  const chosenCat = db.categories.find((c) => c.id === payload.categoryId) ?? db.categories[0];
  const cleanLabel = payload.branchLabel?.trim().slice(0, 60);

  let branchFields: Partial<Tenant> = {};
  let membershipRole: 'owner' | 'manager' = 'owner';
  let membershipPerms: string[] = ['*'];
  let rootToPromoteId: string | undefined;
  let toastExtra = '';

  if (mode === 'multi_branch_root') {
    branchFields = {
      businessStructure: 'multi_branch',
      isPrimaryBranch: true,
      branchLabel: cleanLabel || 'شعبه مرکزی',
    };
  } else if (mode === 'attach_existing') {
    if (attachPath === 'invite_code') {
      const matchedRoot = findBrandRootByInviteCode(db, payload.branchInviteCode ?? '');
      if (!matchedRoot) {
        return { error: 'کد دعوت برند واردشده معتبر نیست یا برند مادر فعال نیست.' };
      }
      branchFields = {
        businessStructure: 'multi_branch',
        parentTenantId: matchedRoot.id,
        branchLinkStatus: 'approved',
        isPrimaryBranch: false,
        ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
      };
      membershipRole = 'manager';
      membershipPerms = [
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
      ];
      rootToPromoteId = matchedRoot.id;
      toastExtra = ` و به برند «${matchedRoot.name}» متصل شد`;
    } else if (attachPath === 'existing_owner') {
      const targetRoot = db.tenants.find((t) => t.id === payload.parentTenantId && !t.parentTenantId);
      if (!targetRoot) {
        return { error: 'برند مادر انتخاب‌شده یافت نشد.' };
      }
      const userOwnsRoot =
        existingUser &&
        (targetRoot.ownerUserId === existingUser.id ||
          (db.memberships ?? []).some(
            (m) => m.tenantId === targetRoot.id && m.userId === existingUser.id && m.role === 'owner',
          ));
      if (!userOwnsRoot && existingUser?.role !== 'admin') {
        return { error: 'حساب تاییدشده مالک اصلی این برند نیست.' };
      }
      branchFields = {
        businessStructure: 'multi_branch',
        parentTenantId: targetRoot.id,
        branchLinkStatus: 'approved',
        isPrimaryBranch: false,
        ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
      };
      membershipRole = 'owner';
      membershipPerms = ['*'];
      rootToPromoteId = targetRoot.id;
      toastExtra = ` و به‌عنوان شعبه رسمی «${targetRoot.name}» فعال شد`;
    } else {
      const targetRoot = db.tenants.find((t) => t.id === payload.parentTenantId && !t.parentTenantId);
      if (!targetRoot) {
        return { error: 'لطفاً مجموعه مادر مورد نظر را از لیست انتخاب کنید.' };
      }
      branchFields = {
        businessStructure: 'multi_branch',
        parentTenantId: targetRoot.id,
        branchLinkStatus: 'pending',
        isPrimaryBranch: false,
        ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
      };
      membershipRole = 'owner';
      membershipPerms = ['*'];
      toastExtra = ` و درخواست اتصال آن برای «${targetRoot.name}» ثبت شد`;
    }
  } else {
    branchFields = {
      businessStructure: 'single',
    };
  }

  const userId = existingUser ? existingUser.id : generateSecureId('u');
  const tenantId = generateSecureId('t');
  const parentRoot = branchFields.parentTenantId
    ? db.tenants.find((t) => t.id === branchFields.parentTenantId)
    : undefined;
  const tenantOwnerId =
    attachPath === 'invite_code' && parentRoot?.ownerUserId ? parentRoot.ownerUserId : userId;

  const newTenant: Tenant = {
    id: tenantId,
    slug,
    name: payload.businessName ?? 'کسب‌وکار جدید',
    tagline: payload.tagline ?? parentRoot?.tagline ?? 'رزرو آنلاین سریع و بدون معطلی',
    categoryId: parentRoot?.categoryId ?? chosenCat?.id ?? 'cat-barber',
    planId: parentRoot?.planId ?? 'free',
    ownerUserId: tenantOwnerId,
    province: payload.province ?? cityPreset?.province ?? 'تهران',
    city: chosenCity,
    neighborhood: payload.neighborhood ?? 'مرکز شهر',
    address: payload.address ?? 'آدرس خود را از پنل مدیر تکمیل کنید',
    lat: cityPreset?.lat ?? 35.7219,
    lng: cityPreset?.lng ?? 51.3347,
    phone: cleanPhone,
    description: 'صفحه اختصاصی کسب‌وکار در پلتفرم کی خالیه.',
    coverImage: parentRoot?.coverImage ?? chosenCat?.coverImage ?? GENERATED_IMAGES.heroStudio,
    logoText: (payload.businessName ?? 'ک').trim().charAt(0) || 'ک',
    slotIntervalMinutes: 30,
    bufferMinutes: 0,
    holidayDates: [],
    workingDays: DEFAULT_WORKING_DAYS.map((d) => ({ ...d })),
    visibleSections: { showDescription: true, showGallery: true, showHours: true, showContact: true },
    ...branchFields,
    isActive: true,
    createdAt: nowIso,
  };

  const defaultResource: BookingResource = {
    id: generateSecureId('res'),
    tenantId,
    name: `${(payload.name || newTenant.name).trim()} (ظرفیت اصلی)`,
    kind: inferResourceKind(chosenCat?.themePreset),
    capacity: 1,
    isActive: true,
  };

  const membershipsToAdd: TenantMembership[] = [
    {
      id: generateSecureId('mem'),
      userId,
      tenantId,
      role: membershipRole,
      roleId: membershipRole,
      permissions: membershipPerms,
      createdAt: nowIso,
    },
  ];
  if (tenantOwnerId !== userId) {
    membershipsToAdd.push({
      id: generateSecureId('mem'),
      userId: tenantOwnerId,
      tenantId,
      role: 'owner',
      roleId: 'owner',
      permissions: ['*'],
      createdAt: nowIso,
    });
  }

  return {
    nextUserId: userId,
    createdTenant: newTenant,
    shouldRedirectManager: !payload.skipRedirect,
    toastText: `کسب‌وکار «${newTenant.name}» روی ${slug}.keykhalie.ir ساخته شد${toastExtra}.`,
    updater: (prev) => {
      const nextUsers = existingUser
        ? prev.users.map((u) => {
            if (u.id !== existingUser.id && u.id !== tenantOwnerId) return u;
            const prevIds = u.tenantIds ?? (u.tenantId ? [u.tenantId] : []);
            const nextIds = Array.from(new Set([...prevIds, tenantId]));
            if (u.id === existingUser.id) {
              return {
                ...u,
                role: u.role === 'customer' ? 'manager' : u.role,
                tenantId: u.tenantId || tenantId,
                tenantIds: nextIds,
              };
            }
            return { ...u, tenantIds: nextIds };
          })
        : [
            ...prev.users,
            {
              id: userId,
              name: payload.name,
              phone: cleanPhone,
              passwordHash: payload.passwordHash,
              role: 'manager' as const,
              tenantId,
              tenantIds: [tenantId],
              createdAt: nowIso,
            },
          ];

      const nextTenants = prev.tenants
        .map((t) =>
          rootToPromoteId && t.id === rootToPromoteId
            ? { ...t, businessStructure: 'multi_branch' as const, isPrimaryBranch: true }
            : t,
        )
        .concat(newTenant);

      const newTenantAlert = createSystemNotification({
        tenantId,
        recipientRole: 'admin',
        recipientName: 'مدیر پلتفرم',
        category: 'system',
        type: 'tenant_registered',
        targetView: 'admin',
        targetId: tenantId,
        message: `کسب‌وکار جدید «${newTenant.name}» (${slug}.keykhalie.ir) در ${newTenant.city} ثبت‌نام کرد.`,
      });

      return {
        ...prev,
        users: nextUsers,
        tenants: nextTenants,
        memberships: [...(prev.memberships ?? []), ...membershipsToAdd],
        resources: [...(prev.resources ?? []), defaultResource],
        notifications: [newTenantAlert, ...prev.notifications],
      };
    },
  };
}
