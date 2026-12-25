import {
  Appointment,
  BookingResource,
  TenantFinanceConfig,
} from '@/src/types/contracts';

export type AnalyticsRangeKey = '7d' | '30d' | '90d' | 'all';

export interface RevenueBreakdownItem {
  id: string;
  name: string;
  bookingsCount: number;
  completedCount: number;
  revenue: number;
  sharePercent: number;
}

export interface HourlyLoadBucket {
  hour: number;
  label: string;
  count: number;
}

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
  bookings: number;
}

export interface TenantRevenueAnalytics {
  totalBookings: number;
  completedBookings: number;
  confirmedUpcomingBookings: number;
  cancelledBookings: number;
  noShowBookings: number;
  grossRevenue: number;
  onlineDepositsCollected: number;
  discountsGiven: number;
  lostNoShowRevenue: number;
  lostCancelledRevenue: number;
  variableCost: number;
  staffCommission: number;
  fixedCost: number;
  netProfit: number;
  profitMarginPercent: number;
  averageTicketValue: number;
  noShowRatePercent: number;
  cancelRatePercent: number;
  completionRatePercent: number;
  byService: RevenueBreakdownItem[];
  byResource: RevenueBreakdownItem[];
  hourlyLoad: HourlyLoadBucket[];
  dailySeries: DailyRevenuePoint[];
}

export const DEFAULT_FINANCE_CONFIG: TenantFinanceConfig = {
  fixedMonthlyCost: 0,
  variableCostPercent: 12,
  staffCommissionPercent: 30,
};

export function normalizeFinanceConfig(
  raw?: Partial<TenantFinanceConfig>,
): TenantFinanceConfig {
  const clamp = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  };
  return {
    fixedMonthlyCost: clamp(raw?.fixedMonthlyCost, 0, 5_000_000_000, 0),
    variableCostPercent: clamp(raw?.variableCostPercent, 0, 90, DEFAULT_FINANCE_CONFIG.variableCostPercent),
    staffCommissionPercent: clamp(raw?.staffCommissionPercent, 0, 90, DEFAULT_FINANCE_CONFIG.staffCommissionPercent),
  };
}

function getRangeCutoffIso(range: AnalyticsRangeKey, todayIso: string): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const base = new Date(`${todayIso}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) return null;
  base.setUTCDate(base.getUTCDate() - (days - 1));
  return base.toISOString().slice(0, 10);
}

export function computeTenantAnalytics(params: {
  tenantId: string;
  appointments: Appointment[];
  resources?: BookingResource[];
  finance?: Partial<TenantFinanceConfig>;
  range: AnalyticsRangeKey;
  todayIso: string;
}): TenantRevenueAnalytics {
  const { tenantId, appointments, finance, range, todayIso } = params;
  const cfg = normalizeFinanceConfig(finance);
  const cutoff = getRangeCutoffIso(range, todayIso);

  const scoped = appointments.filter((a) => {
    if (a.tenantId !== tenantId) return false;
    if (cutoff && a.date < cutoff) return false;
    return true;
  });

  let completedBookings = 0;
  let confirmedUpcomingBookings = 0;
  let cancelledBookings = 0;
  let noShowBookings = 0;
  let grossRevenue = 0;
  let onlineDepositsCollected = 0;
  let discountsGiven = 0;
  let lostNoShowRevenue = 0;
  let lostCancelledRevenue = 0;

  const serviceMap = new Map<string, { name: string; bookings: number; completed: number; revenue: number }>();
  const resourceMap = new Map<string, { name: string; bookings: number; completed: number; revenue: number }>();
  const hourCounts = new Map<number, number>();
  const dayMap = new Map<string, { revenue: number; bookings: number }>();

  for (const appt of scoped) {
    const price = Math.max(0, Number(appt.price) || 0);
    const discount = Math.max(0, (Number(appt.discountAmount) || 0) + (Number(appt.giftCardAmount) || 0));
    const netBookingValue = Math.max(0, price);

    const svcEntry = serviceMap.get(appt.serviceId) ?? {
      name: appt.serviceName || 'خدمت',
      bookings: 0,
      completed: 0,
      revenue: 0,
    };
    svcEntry.bookings += 1;

    const resKey = appt.resourceId || appt.staffName || '__general__';
    const resName = appt.resourceName || appt.staffName || 'ظرفیت عمومی';
    const resEntry = resourceMap.get(resKey) ?? {
      name: resName,
      bookings: 0,
      completed: 0,
      revenue: 0,
    };
    resEntry.bookings += 1;

    const hourNum = Number(String(appt.startTime || '').split(':')[0]);
    if (Number.isInteger(hourNum) && hourNum >= 0 && hourNum <= 23) {
      hourCounts.set(hourNum, (hourCounts.get(hourNum) ?? 0) + 1);
    }

    const dayEntry = dayMap.get(appt.date) ?? { revenue: 0, bookings: 0 };
    dayEntry.bookings += 1;

    if (appt.status === 'cancelled') {
      cancelledBookings += 1;
      lostCancelledRevenue += netBookingValue;
    } else if (appt.status === 'no_show') {
      noShowBookings += 1;
      lostNoShowRevenue += netBookingValue;
    } else if (appt.status === 'completed') {
      completedBookings += 1;
      grossRevenue += netBookingValue;
      discountsGiven += discount;
      svcEntry.completed += 1;
      svcEntry.revenue += netBookingValue;
      resEntry.completed += 1;
      resEntry.revenue += netBookingValue;
      dayEntry.revenue += netBookingValue;
      if (appt.paymentStatus === 'paid') {
        onlineDepositsCollected += Math.max(0, Number(appt.depositAmount ?? netBookingValue) || 0);
      }
    } else {
      confirmedUpcomingBookings += 1;
      if (appt.paymentStatus === 'paid') {
        const paidNow = Math.max(0, Number(appt.depositAmount ?? netBookingValue) || 0);
        grossRevenue += paidNow;
        onlineDepositsCollected += paidNow;
        discountsGiven += discount;
        svcEntry.revenue += paidNow;
        resEntry.revenue += paidNow;
        dayEntry.revenue += paidNow;
      }
    }

    serviceMap.set(appt.serviceId, svcEntry);
    resourceMap.set(resKey, resEntry);
    dayMap.set(appt.date, dayEntry);
  }

  // Prorate fixed monthly cost proportionally to selected range
  const fixedCostMultiplier =
    range === '7d' ? 7 / 30 : range === '90d' ? 3 : range === 'all' ? 1 : 1;
  const fixedCost = Math.round(cfg.fixedMonthlyCost * fixedCostMultiplier);
  const variableCost = Math.round((grossRevenue * cfg.variableCostPercent) / 100);
  const staffCommission = Math.round((grossRevenue * cfg.staffCommissionPercent) / 100);
  const netProfit = grossRevenue - variableCost - staffCommission - fixedCost;
  const profitMarginPercent =
    grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0;

  const realizedBookings = completedBookings + confirmedUpcomingBookings;
  const totalBookings = scoped.length;
  const averageTicketValue =
    completedBookings > 0
      ? Math.round(grossRevenue / completedBookings)
      : realizedBookings > 0
        ? Math.round(grossRevenue / realizedBookings)
        : 0;
  const noShowRatePercent =
    totalBookings > 0 ? Math.round((noShowBookings / totalBookings) * 1000) / 10 : 0;
  const cancelRatePercent =
    totalBookings > 0 ? Math.round((cancelledBookings / totalBookings) * 1000) / 10 : 0;
  const completionRatePercent =
    totalBookings > 0 ? Math.round((completedBookings / totalBookings) * 1000) / 10 : 0;

  const toBreakdown = (
    map: Map<string, { name: string; bookings: number; completed: number; revenue: number }>,
  ): RevenueBreakdownItem[] =>
    Array.from(map.entries())
      .map(([id, v]) => ({
        id,
        name: v.name,
        bookingsCount: v.bookings,
        completedCount: v.completed,
        revenue: v.revenue,
        sharePercent: grossRevenue > 0 ? Math.round((v.revenue / grossRevenue) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.bookingsCount - a.bookingsCount);

  const hourlyLoad: HourlyLoadBucket[] = [];
  for (let h = 9; h <= 22; h += 1) {
    hourlyLoad.push({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      count: hourCounts.get(h) ?? 0,
    });
  }

  const dailySeries: DailyRevenuePoint[] = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, val]) => ({
      date,
      revenue: val.revenue,
      bookings: val.bookings,
    }));

  return {
    totalBookings,
    completedBookings,
    confirmedUpcomingBookings,
    cancelledBookings,
    noShowBookings,
    grossRevenue,
    onlineDepositsCollected,
    discountsGiven,
    lostNoShowRevenue,
    lostCancelledRevenue,
    variableCost,
    staffCommission,
    fixedCost,
    netProfit,
    profitMarginPercent,
    averageTicketValue,
    noShowRatePercent,
    cancelRatePercent,
    completionRatePercent,
    byService: toBreakdown(serviceMap),
    byResource: toBreakdown(resourceMap),
    hourlyLoad,
    dailySeries,
  };
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildAnalyticsCsv(analytics: TenantRevenueAnalytics, tenantName: string): string {
  const rows: (string | number)[][] = [
    ['گزارش مالی کسب‌وکار', tenantName],
    ['درآمد ناخالص (تومان)', analytics.grossRevenue],
    ['بیعانه آنلاین دریافتی (تومان)', analytics.onlineDepositsCollected],
    ['هزینه متغیر مصرفی (تومان)', analytics.variableCost],
    ['پورسانت پرسنل (تومان)', analytics.staffCommission],
    ['هزینه ثابت (تومان)', analytics.fixedCost],
    ['سود خالص تخمینی (تومان)', analytics.netProfit],
    ['حاشیه سود (%)', analytics.profitMarginPercent],
    ['زیان ناشی از عدم حضور (تومان)', analytics.lostNoShowRevenue],
    ['زیان ناشی از لغو (تومان)', analytics.lostCancelledRevenue],
    [],
    ['تفکیک بر اساس خدمت', 'تعداد رزرو', 'تکمیل شده', 'درآمد (تومان)', 'سهم (%)'],
    ...analytics.byService.map((s) => [
      s.name,
      s.bookingsCount,
      s.completedCount,
      s.revenue,
      s.sharePercent,
    ]),
  ];
  return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}`;
}
