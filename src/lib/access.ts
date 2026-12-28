import {
  KeyKhalieDatabase,
  PlanLimits,
  SubscriptionPlan,
  Tenant,
  User,
} from '@/src/types/contracts';
import { getCurrentMonthPrefix } from './booking';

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

/**
 * Centralized tenant-management authorization boundary.
 * Ready for future multi-branch / multi-manager memberships without duplicating
 * scattered `user.tenantId === tenantId` checks across components.
 */
export function canUserManageTenant(
  db: Pick<KeyKhalieDatabase, 'memberships' | 'tenants'>,
  user: User | null | undefined,
  tenantId: string | undefined,
): boolean {
  if (!user || !tenantId || user.isDisabled) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'manager') return false;
  if (user.tenantId === tenantId) return true;
  if (Array.isArray(user.tenantIds) && user.tenantIds.includes(tenantId)) return true;
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (tenant?.ownerUserId === user.id) return true;
  return (db.memberships ?? []).some(
    (m) =>
      m.userId === user.id &&
      m.tenantId === tenantId &&
      (m.role === 'owner' || m.role === 'manager'),
  );
}
