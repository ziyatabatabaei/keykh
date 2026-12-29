import { getTenantRoot } from '@/src/lib/access';
import { evaluateCancellationPolicy } from '@/src/lib/bookingPolicy';
import type {
  Appointment,
  CustomerWallet,
  KeyKhalieDatabase,
  ServiceItem,
  SmsCreditPack,
  WaitlistEntry,
} from '@/src/types/contracts';

export const SMS_CREDIT_PACKS: SmsCreditPack[] = [
  {
    id: 'sms-500',
    title: 'بسته پایه ۵۰۰ پیامک',
    credits: 500,
    priceToman: 240000,
  },
  {
    id: 'sms-1500',
    title: 'بسته رشد ۱۵۰۰ پیامک',
    credits: 1500,
    priceToman: 640000,
    badge: 'محبوب',
  },
  {
    id: 'sms-5000',
    title: 'بسته حرفه‌ای ۵۰۰۰ پیامک',
    credits: 5000,
    priceToman: 1850000,
    badge: 'به‌صرفه',
  },
];

function parseTimeToMinutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function isWalletSharedForTenant(db: KeyKhalieDatabase, tenantId: string): boolean {
  const root = getTenantRoot(db, tenantId);
  if (!root || root.businessStructure !== 'multi_branch') return false;
  const rootGrowth = db.tenantGrowth?.find((g) => g.tenantId === root.id);
  const localGrowth = db.tenantGrowth?.find((g) => g.tenantId === tenantId);
  return Boolean(rootGrowth?.loyalty?.shareWalletAcrossBranches || localGrowth?.loyalty?.shareWalletAcrossBranches);
}

export function resolveWalletScopeTenantId(
  db: KeyKhalieDatabase,
  tenantId: string,
  forceShared?: boolean,
): string {
  const root = getTenantRoot(db, tenantId);
  const shared = forceShared ?? isWalletSharedForTenant(db, tenantId);
  if (shared && root && root.businessStructure === 'multi_branch') {
    return root.id;
  }
  return tenantId;
}

export function getCustomerWalletForTenant(
  db: KeyKhalieDatabase,
  customerId: string,
  tenantId: string,
): CustomerWallet | null {
  if (!customerId || !tenantId) return null;
  const scopeTenantId = resolveWalletScopeTenantId(db, tenantId);
  return (
    db.customerWallets?.find(
      (w) => w.customerId === customerId && w.scopeTenantId === scopeTenantId,
    ) ?? null
  );
}

export function getCustomerWalletBalance(
  db: KeyKhalieDatabase,
  customerId: string,
  tenantId: string,
): number {
  return getCustomerWalletForTenant(db, customerId, tenantId)?.balance ?? 0;
}

export function computeCashbackAmount(price: number, cashbackPercent?: number): number {
  const pct = Math.max(0, Math.min(50, Number(cashbackPercent) || 0));
  const amount = Math.max(0, Math.round(Number(price) || 0));
  if (pct <= 0 || amount <= 0) return 0;
  return Math.round((amount * pct) / 100);
}

export function computeEligibleRefundAmount(
  appt: Appointment,
  nowMs: number = Date.now(),
): number {
  if (appt.paymentStatus !== 'paid') return 0;
  const paidBase =
    typeof appt.depositAmount === 'number' && appt.depositAmount > 0
      ? appt.depositAmount
      : Math.max(0, Math.round(appt.price || 0));
  if (paidBase <= 0) return 0;

  const evalPolicy = evaluateCancellationPolicy({
    date: appt.date,
    startTime: appt.startTime,
    freeCancelHours: appt.freeCancelHours,
    noShowPenaltyPercent: appt.noShowPenaltyPercent,
    paidAmount: paidBase,
    price: appt.price,
    now: new Date(nowMs),
  });
  if (evalPolicy.canCancelFree) return paidBase;
  const penaltyPct = Math.max(0, Math.min(100, evalPolicy.penaltyPercent ?? 0));
  return Math.max(0, Math.round((paidBase * (100 - penaltyPct)) / 100));
}

export function findNextWaitlistMatch(
  db: KeyKhalieDatabase,
  cancelledAppt: Appointment,
): WaitlistEntry | null {
  const entries = (db.waitlist ?? [])
    .filter(
      (w) =>
        w.status === 'waiting' &&
        w.tenantId === cancelledAppt.tenantId &&
        w.date === cancelledAppt.date,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  if (entries.length === 0) return null;
  const exactService = entries.find((e) => e.serviceId === cancelledAppt.serviceId);
  return exactService ?? entries[0];
}

export function getLastRepeatableBooking(
  db: KeyKhalieDatabase,
  customerId: string,
  tenantId?: string,
): Appointment | null {
  if (!customerId) return null;
  const matches = db.appointments
    .filter(
      (a) =>
        a.customerId === customerId &&
        a.status !== 'cancelled' &&
        a.status !== 'no_show' &&
        (!tenantId || a.tenantId === tenantId),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return matches[0] ?? null;
}

export function isSlotInGoldenHour(
  service: Pick<
    ServiceItem,
    'isGoldenHour' | 'goldenHourDiscountPercent' | 'goldenHourStartTime' | 'goldenHourEndTime'
  > | null | undefined,
  startTime?: string | null,
): boolean {
  if (!service?.isGoldenHour) return false;
  const pct = Math.max(0, Math.min(90, Number(service.goldenHourDiscountPercent) || 0));
  if (pct <= 0) return false;
  const slotMin = parseTimeToMinutes(startTime ?? undefined);
  const startMin = parseTimeToMinutes(service.goldenHourStartTime);
  const endMin = parseTimeToMinutes(service.goldenHourEndTime);
  if (slotMin === null || startMin === null || endMin === null) {
    return false;
  }
  if (endMin > startMin) {
    return slotMin >= startMin && slotMin < endMin;
  }
  return slotMin >= startMin || slotMin < endMin;
}

export function computeGoldenHourPrice(
  basePrice: number,
  service: Pick<
    ServiceItem,
    'isGoldenHour' | 'goldenHourDiscountPercent' | 'goldenHourStartTime' | 'goldenHourEndTime'
  > | null | undefined,
  startTime?: string | null,
): {
  isApplied: boolean;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
} {
  const safePrice = Math.max(0, Math.round(Number(basePrice) || 0));
  if (!isSlotInGoldenHour(service, startTime)) {
    return {
      isApplied: false,
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: safePrice,
    };
  }
  const pct = Math.max(0, Math.min(90, Math.round(Number(service?.goldenHourDiscountPercent) || 0)));
  const discountAmount = Math.round((safePrice * pct) / 100);
  return {
    isApplied: discountAmount > 0,
    discountPercent: pct,
    discountAmount,
    finalPrice: Math.max(0, safePrice - discountAmount),
  };
}

export function buildResourceQrUrl(slug: string, resourceId: string): string {
  const cleanSlug = encodeURIComponent(slug.trim());
  const cleanId = encodeURIComponent(resourceId.trim());
  return `https://${cleanSlug}.keykhalie.ir?resource=${cleanId}`;
}

export function buildRepeatBookingQuery(serviceId?: string, resourceId?: string): string {
  const params = new URLSearchParams();
  if (serviceId) params.set('repeatService', serviceId);
  if (resourceId) params.set('resource', resourceId);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
