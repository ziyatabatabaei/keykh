import {
  Appointment,
  BookingResource,
  BusinessCategory,
  KeyKhalieDatabase,
  ReviewItem,
  Tenant,
} from '@/src/types/contracts';

export interface TenantRatingSummary {
  average: number;
  count: number;
}

export function getTenantRatingSummary(
  reviews: ReviewItem[] | undefined,
  tenantId: string,
): TenantRatingSummary {
  const list = (reviews ?? []).filter((r) => r.tenantId === tenantId);
  if (list.length === 0) return { average: 0, count: 0 };
  const sum = list.reduce((acc, r) => acc + Math.max(1, Math.min(5, Math.round(r.rating))), 0);
  return {
    average: Math.round((sum / list.length) * 10) / 10,
    count: list.length,
  };
}

/**
 * Counts how many active (confirmed/pending) bookings at the same tenant & date
 * start strictly earlier than the given appointment.
 */
export function getQueueAheadCount(
  appointments: Appointment[],
  target: Pick<Appointment, 'id' | 'tenantId' | 'date' | 'startTime' | 'status'>,
): number | null {
  if (target.status !== 'confirmed' && target.status !== 'pending') {
    return null;
  }
  return appointments.filter(
    (a) =>
      a.id !== target.id &&
      a.tenantId === target.tenantId &&
      a.date === target.date &&
      (a.status === 'confirmed' || a.status === 'pending') &&
      a.startTime < target.startTime,
  ).length;
}

export function validateReviewInput(rating: number, comment: string): string | null {
  const rounded = Math.round(rating);
  if (!Number.isFinite(rounded) || rounded < 1 || rounded > 5) {
    return 'لطفاً امتیاز بین ۱ تا ۵ ستاره انتخاب کنید.';
  }
  const clean = comment.trim();
  if (clean.length < 4) {
    return 'لطفاً نظر کوتاه خود را (حداقل ۴ کاراکتر) بنویسید.';
  }
  if (clean.length > 500) {
    return 'متن نظر نباید بیشتر از ۵۰۰ کاراکتر باشد.';
  }
  return null;
}

const DEFAULT_SPECIALISTS_BY_THEME: Record<string, string[]> = {
  barber: ['رادین محمدی', 'آرمین شریفی', 'پارسا حسینی'],
  beauty: ['نگار احمدی', 'الهام رضایی', 'سمانه نادری'],
  gamenet: ['اپراتور سالن اصلی', 'مسئول اتاق VIP'],
  mechanic: ['استاد بهرام کریمی', 'مهندس سپهر جلالی'],
  cafe: ['میز پنجره آرام', 'میز گروهی ۴ نفره', 'بخش مطالعه'],
  neutral: ['متخصص اول', 'متخصص دوم'],
};

export function getTenantSpecialists(
  tenant: Tenant,
  category?: BusinessCategory,
  resources?: BookingResource[],
): string[] {
  const activeResources = (resources ?? []).filter(
    (r) => r.tenantId === tenant.id && r.isActive,
  );
  if (activeResources.length > 0) {
    return activeResources.map((r) => r.name);
  }
  if (tenant.staffMembers && tenant.staffMembers.length > 0) {
    return tenant.staffMembers;
  }
  return (
    DEFAULT_SPECIALISTS_BY_THEME[category?.themePreset ?? 'neutral'] ??
    DEFAULT_SPECIALISTS_BY_THEME.neutral
  );
}

export function getTenantBookingResources(
  db: Pick<KeyKhalieDatabase, 'resources'>,
  tenant: Tenant,
  category?: BusinessCategory,
): BookingResource[] {
  const fromDb = (db.resources ?? []).filter(
    (r) => r.tenantId === tenant.id && r.isActive,
  );
  if (fromDb.length > 0) return fromDb;

  const fallbackNames = getTenantSpecialists(tenant, category);
  const kind: BookingResource['kind'] =
    category?.themePreset === 'gamenet'
      ? 'system'
      : category?.themePreset === 'cafe'
        ? 'table'
        : category?.themePreset === 'mechanic'
          ? 'bay'
          : 'staff';

  return fallbackNames.map((name, idx) => ({
    id: `${tenant.id}-fallback-res-${idx + 1}`,
    tenantId: tenant.id,
    name,
    kind,
    capacity: 1,
    isActive: true,
  }));
}
