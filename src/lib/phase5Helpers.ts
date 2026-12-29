import { getTenantRoot } from '@/src/lib/access';
import { generateAvailableSlots } from '@/src/lib/booking';
import { normalizeCustomerPhone } from '@/src/lib/customerCrm';
import type {
  Appointment,
  KeyKhalieDatabase,
  ServicePassportEntry,
  Tenant,
  User,
} from '@/src/types/contracts';

export interface PassportFieldTemplate {
  key: string;
  label: string;
}

export const PASSPORT_FIELD_TEMPLATES: Record<string, PassportFieldTemplate[]> = {
  barber_beauty: [
    { key: 'cut_spec', label: 'مدل / شماره ماشین' },
    { key: 'color_formula', label: 'فرمول رنگ / مواد' },
    { key: 'sensitivity', label: 'حساسیت پوست یا مو' },
  ],
  clinic: [
    { key: 'follow_up', label: 'پیگیری جلسه بعد' },
    { key: 'allergy', label: 'حساسیت دارویی / نکته مهم' },
    { key: 'plan', label: 'خلاصه برنامه درمانی' },
  ],
  mechanic: [
    { key: 'vehicle_plate', label: 'خودرو و پلاک' },
    { key: 'oil_spec', label: 'نوع روغن / فیلتر مصرفی' },
    { key: 'mileage', label: 'کیلومتر آخرین سرویس' },
  ],
  cafe_restaurant: [
    { key: 'favorite_zone', label: 'فضای محبوب (سالن/تراس)' },
    { key: 'dietary', label: 'ترجیح غذایی / حساسیت' },
    { key: 'favorite_order', label: 'سفارش همیشگی' },
  ],
  gamenet: [
    { key: 'device_pref', label: 'دستگاه / کنسول محبوب' },
    { key: 'peripheral', label: 'تنظیمات یا تجهیزات دلخواه' },
    { key: 'team_size', label: 'تعداد نفرات معمول' },
  ],
  sports_coworking: [
    { key: 'level', label: 'سطح بازی / نوع سانس' },
    { key: 'space_pref', label: 'زمین / میز دلخواه' },
    { key: 'equipment', label: 'نیاز به تجهیزات' },
  ],
  generic: [
    { key: 'preference', label: 'ترجیح اصلی مشتری' },
    { key: 'requirement', label: 'نیاز خاص یا یادداشت فنی' },
    { key: 'next_hint', label: 'پیشنهاد برای مراجعه بعدی' },
  ],
};

export function getPassportTemplatesForVertical(vertical: string): PassportFieldTemplate[] {
  return PASSPORT_FIELD_TEMPLATES[vertical] ?? PASSPORT_FIELD_TEMPLATES.generic;
}

export function resolvePassportScopeTenantId(db: KeyKhalieDatabase, tenantId: string): string {
  const root = getTenantRoot(db, tenantId);
  if (root && root.businessStructure === 'multi_branch') {
    return root.id;
  }
  return tenantId;
}

export function findServicePassport(
  db: KeyKhalieDatabase,
  tenantId: string,
  phone: string,
): ServicePassportEntry | null {
  const normalized = normalizeCustomerPhone(phone);
  if (!normalized) return null;
  const scopeId = resolvePassportScopeTenantId(db, tenantId);
  return (
    (db.servicePassports ?? []).find(
      (p) => p.scopeTenantId === scopeId && normalizeCustomerPhone(p.customerPhone) === normalized,
    ) ?? null
  );
}

export function getCustomerPassports(
  db: KeyKhalieDatabase,
  user: User | null,
): ServicePassportEntry[] {
  if (!user) return [];
  const normPhone = normalizeCustomerPhone(user.phone);
  return (db.servicePassports ?? [])
    .filter(
      (p) =>
        p.customerId === user.id ||
        (normPhone && normalizeCustomerPhone(p.customerPhone) === normPhone),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function parseHhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function shiftTimeMinutes(hhmm: string, deltaMinutes: number): string {
  const base = parseHhmmToMinutes(hhmm);
  const clamped = Math.max(0, Math.min(23 * 60 + 59, base + Math.round(deltaMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export interface DelayCascadePlanItem {
  appointmentId: string;
  trackingCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  oldStartTime: string;
  oldEndTime: string;
  newStartTime: string;
  newEndTime: string;
}

export function planDayDelayCascade(
  db: KeyKhalieDatabase,
  tenantId: string,
  date: string,
  fromStartTime: string,
  delayMinutes: number,
): DelayCascadePlanItem[] {
  const safeDelay = Math.max(5, Math.min(120, Math.round(delayMinutes)));
  const fromMin = parseHhmmToMinutes(fromStartTime);

  return db.appointments
    .filter(
      (a) =>
        a.tenantId === tenantId &&
        a.date === date &&
        (a.status === 'confirmed' || a.status === 'pending') &&
        parseHhmmToMinutes(a.startTime) >= fromMin,
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map((a: Appointment) => ({
      appointmentId: a.id,
      trackingCode: a.trackingCode,
      customerId: a.customerId,
      customerName: a.customerName,
      customerPhone: a.customerPhone,
      oldStartTime: a.startTime,
      oldEndTime: a.endTime,
      newStartTime: shiftTimeMinutes(a.startTime, safeDelay),
      newEndTime: shiftTimeMinutes(a.endTime, safeDelay),
    }));
}

export interface LiveFreeSlotCandidate {
  tenant: Tenant;
  categoryName: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  startTime: string;
  endTime: string;
  minutesAway: number;
}

export function computeLiveFreeNowRadar(
  db: KeyKhalieDatabase,
  windowMinutes: 30 | 60 | 90 = 60,
  now: Date = new Date(),
  cityFilter?: string,
  categoryId?: string,
): LiveFreeSlotCandidate[] {
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const catMap = new Map(db.categories.map((c) => [c.id, c.name]));
  const results: LiveFreeSlotCandidate[] = [];

  for (const tenant of db.tenants) {
    if (!tenant.isActive) continue;
    if (cityFilter && cityFilter !== 'all' && tenant.city !== cityFilter) continue;
    if (categoryId && categoryId !== 'all' && tenant.categoryId !== categoryId) continue;

    const service = db.services.find((s) => s.tenantId === tenant.id && s.isActive);
    if (!service) continue;

    const slots = generateAvailableSlots({
      tenant,
      date: todayIso,
      durationMinutes: service.durationMinutes,
      appointments: db.appointments,
      resources: db.resources,
      serviceId: service.id,
    });

    const match = slots.find((slot) => {
      if (!slot.available) return false;
      const startMin = parseHhmmToMinutes(slot.startTime);
      const diff = startMin - nowMinutes;
      return diff >= 0 && diff <= windowMinutes;
    });

    if (match) {
      results.push({
        tenant,
        categoryName: catMap.get(tenant.categoryId) ?? 'کسب‌وکار',
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        startTime: match.startTime,
        endTime: match.endTime,
        minutesAway: Math.max(0, parseHhmmToMinutes(match.startTime) - nowMinutes),
      });
    }
  }

  return results.sort((a, b) => a.minutesAway - b.minutesAway);
}
