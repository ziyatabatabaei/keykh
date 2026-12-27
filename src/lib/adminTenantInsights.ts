import { getPlanUsage } from '@/src/lib/access';
import { getIranDayIndex, getTodayIso, toPersianDigits } from '@/src/lib/booking';
import {
  BusinessCategory,
  KeyKhalieDatabase,
  PlanLimits,
  SubscriptionPlan,
  Tenant,
  User,
} from '@/src/types/contracts';

export interface TenantBookingStats {
  total: number;
  pending: number;
  pendingPayment: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  noShow: number;
  paidOnline: number;
  manualCount: number;
  totalRevenue: number;
  paidRevenue: number;
  completionRate: number;
  cancellationRate: number;
  lastBookingDate: string | null;
}

export interface TenantStorageStats {
  galleryCount: number;
  portfolioCount: number;
  albumCount: number;
  hasLogo: boolean;
  hasCover: boolean;
  mediaAssetsCount: number;
  /** Exact decoded bytes for inline base64 data URLs (uploads saved locally in preview) */
  inlineBytes: number;
  /** Exact bytes reported by mediaAssets records (e.g. from WordPress Media Library) */
  reportedBytes: number;
  /** Sum of locally measurable bytes (inlineBytes + reportedBytes) */
  measuredBytes: number;
  /** Number of unique image URLs hosted externally/statically whose byte size needs backend metering */
  externalUrlCount: number;
  /** Number of inline data-URL assets */
  inlineAssetCount: number;
  /** Human-readable Persian storage label */
  storageLabel: string;
  quotaGalleryUsed: number;
  quotaGalleryMax: number;
  quotaGalleryPercent: number;
}

export interface TenantRetentionStats {
  uniqueCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
  avgRevenuePerCustomer: number;
  avgTicketValue: number;
  inactiveCustomers30d: number;
}

export interface TenantPeakScheduleStats {
  busiestDayIndex: number | null;
  busiestDayLabel: string | null;
  busiestDayCount: number;
  busiestHourRange: string | null;
  busiestHourCount: number;
  weekdayCounts: number[];
}

export interface TenantTopServiceStat {
  serviceId: string;
  serviceName: string;
  count: number;
  revenue: number;
  sharePercent: number;
}

export interface TenantFinanceExtras {
  totalDiscountsGiven: number;
  giftCardRedeemed: number;
  giftCardRemainingLiability: number;
  onlinePaidSharePercent: number;
  manualSharePercent: number;
}

export interface TenantReadinessStats {
  profileScore: number;
  completedChecks: number;
  totalChecks: number;
  missingItems: string[];
  quotaAlerts: string[];
}

export interface TenantAdminInsights {
  tenant: Tenant;
  owner: User | undefined;
  category: BusinessCategory | undefined;
  plan: SubscriptionPlan | undefined;
  limits: PlanLimits;
  booking: TenantBookingStats;
  storage: TenantStorageStats;
  retention: TenantRetentionStats;
  schedule: TenantPeakScheduleStats;
  topServices: TenantTopServiceStat[];
  finance: TenantFinanceExtras;
  readiness: TenantReadinessStats;
  servicesCount: number;
  activeServicesCount: number;
  resourcesCount: number;
  crmCustomersCount: number;
  reviewsCount: number;
  avgRating: number;
  totalTicketsCount: number;
  openTicketsCount: number;
  answeredTicketsCount: number;
  discountCodesCount: number;
  packagesCount: number;
  giftCardsCount: number;
  customChannelsCount: number;
  dateOverridesCount: number;
  holidayDatesCount: number;
  workingDaysOpenCount: number;
  monthlyBookingsUsed: number;
  monthlyBookingsPercent: number;
  servicesPercent: number;
  featureOverrideCount: number;
  limitOverrideCount: number;
}

/**
 * Computes exact decoded byte size for base64 data URLs and UTF-8 bytes for text data URLs.
 * Returns 0 for regular http/https/relative URLs (needs backend metering).
 */
export function estimateMediaBytes(src: string | undefined | null): number {
  if (!src || typeof src !== 'string') return 0;
  const trimmed = src.trim();
  if (!trimmed.startsWith('data:')) return 0;
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx < 0) return 0;
  const header = trimmed.slice(0, commaIdx).toLowerCase();
  const payload = trimmed.slice(commaIdx + 1);
  if (!payload) return 0;

  if (header.includes(';base64')) {
    const clean = payload.replace(/\s+/g, '');
    let padding = 0;
    if (clean.endsWith('==')) padding = 2;
    else if (clean.endsWith('=')) padding = 1;
    return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  }
  return new TextEncoder().encode(decodeURIComponent(payload)).length;
}

export function formatStorageBytes(bytes: number): string {
  const safe = Math.max(0, Math.round(bytes));
  if (safe === 0) return `${toPersianDigits(0)} کیلوبایت`;
  if (safe < 1024) return `${toPersianDigits(safe)} بایت`;
  const kb = safe / 1024;
  if (kb < 1024) {
    const rounded = kb < 10 ? kb.toFixed(1) : Math.round(kb).toString();
    return `${toPersianDigits(rounded)} کیلوبایت`;
  }
  const mb = kb / 1024;
  const rounded = mb < 10 ? mb.toFixed(2) : mb.toFixed(1);
  return `${toPersianDigits(rounded)} مگابایت`;
}

function calcPercent(used: number, max: number): number {
  if (max < 0) return 0;
  if (max === 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / max) * 100));
}

const IRAN_WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
] as const;

function daysBetweenIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromMs = Date.UTC(fy, fm - 1, fd);
  const toMs = Date.UTC(ty, tm - 1, td);
  return Math.floor((toMs - fromMs) / 86_400_000);
}

function formatHourBucketRange(hour: number): string {
  const start = String(Math.max(0, Math.min(23, hour))).padStart(2, '0');
  const end = String(Math.max(0, Math.min(24, hour + 2))).padStart(2, '0');
  return `${toPersianDigits(`${start}:00`)} تا ${toPersianDigits(`${end}:00`)}`;
}

export function computeTenantAdminInsights(
  db: KeyKhalieDatabase,
  tenant: Tenant,
  referenceDateIso?: string,
): TenantAdminInsights {
  const refIso = referenceDateIso || getTodayIso();
  const owner = db.users.find((u) => u.id === tenant.ownerUserId);
  const category = db.categories.find((c) => c.id === tenant.categoryId);
  const usage = getPlanUsage(db, tenant);

  const appts = db.appointments.filter((a) => a.tenantId === tenant.id);
  let pending = 0;
  let pendingPayment = 0;
  let confirmed = 0;
  let completed = 0;
  let cancelled = 0;
  let noShow = 0;
  let paidOnline = 0;
  let activeOnlinePaid = 0;
  let activeBookingsCount = 0;
  let manualCount = 0;
  let totalRevenue = 0;
  let paidRevenue = 0;
  let totalDiscountsGiven = 0;
  let giftCardRedeemed = 0;
  let lastBookingDate: string | null = null;

  const customerMap = new Map<string, { count: number; lastDate: string }>();
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const hourBucketCounts = new Map<number, number>();
  const serviceStatsMap = new Map<
    string,
    { serviceId: string; serviceName: string; count: number; revenue: number }
  >();

  for (const a of appts) {
    if (a.status === 'pending') pending += 1;
    else if (a.status === 'pending_payment') pendingPayment += 1;
    else if (a.status === 'confirmed') confirmed += 1;
    else if (a.status === 'completed') completed += 1;
    else if (a.status === 'cancelled') cancelled += 1;
    else if (a.status === 'no_show') noShow += 1;

    const isActiveBooking = a.status !== 'cancelled' && a.status !== 'no_show';
    const price = Math.max(0, Number(a.price) || 0);

    if (a.paymentStatus === 'paid') {
      paidOnline += 1;
      paidRevenue += price;
      if (isActiveBooking) activeOnlinePaid += 1;
    }
    if (a.isManualByManager) manualCount += 1;

    if (isActiveBooking) {
      activeBookingsCount += 1;
      totalRevenue += price;
      totalDiscountsGiven += Math.max(0, Number(a.discountAmount) || 0);
      giftCardRedeemed += Math.max(0, Number(a.giftCardAmount) || 0);

      // Customer retention tracking
      const custKey = (a.customerId || a.customerPhone || a.customerName || '').trim();
      if (custKey) {
        const existing = customerMap.get(custKey);
        if (existing) {
          existing.count += 1;
          if (a.date > existing.lastDate) existing.lastDate = a.date;
        } else {
          customerMap.set(custKey, { count: 1, lastDate: a.date });
        }
      }

      // Weekday & 2-hour peak buckets
      if (/^\d{4}-\d{2}-\d{2}$/.test(a.date)) {
        const dayIdx = getIranDayIndex(a.date);
        if (dayIdx >= 0 && dayIdx < 7) weekdayCounts[dayIdx] += 1;
      }
      const hourNum = parseInt(a.startTime.split(':')[0] || '', 10);
      if (Number.isFinite(hourNum) && hourNum >= 0 && hourNum <= 23) {
        const bucketStart = Math.floor(hourNum / 2) * 2;
        hourBucketCounts.set(bucketStart, (hourBucketCounts.get(bucketStart) ?? 0) + 1);
      }

      // Service popularity & revenue
      const svcKey = a.serviceId || a.serviceName;
      if (svcKey) {
        const existingSvc = serviceStatsMap.get(svcKey);
        if (existingSvc) {
          existingSvc.count += 1;
          existingSvc.revenue += price;
        } else {
          serviceStatsMap.set(svcKey, {
            serviceId: a.serviceId || svcKey,
            serviceName: a.serviceName || 'خدمت',
            count: 1,
            revenue: price,
          });
        }
      }
    }

    if (!lastBookingDate || a.date > lastBookingDate) {
      lastBookingDate = a.date;
    }
  }

  const total = appts.length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const cancellationRate =
    total > 0 ? Math.round(((cancelled + noShow) / total) * 100) : 0;

  // Retention metrics
  const uniqueCustomers = customerMap.size;
  let repeatCustomers = 0;
  let inactiveCustomers30d = 0;
  for (const cust of customerMap.values()) {
    if (cust.count >= 2) repeatCustomers += 1;
    if (cust.lastDate && daysBetweenIso(cust.lastDate, refIso) >= 30) {
      inactiveCustomers30d += 1;
    }
  }
  const repeatRate =
    uniqueCustomers > 0 ? Math.round((repeatCustomers / uniqueCustomers) * 100) : 0;
  const avgRevenuePerCustomer =
    uniqueCustomers > 0 ? Math.round(totalRevenue / uniqueCustomers) : 0;
  const avgTicketValue =
    activeBookingsCount > 0 ? Math.round(totalRevenue / activeBookingsCount) : 0;

  // Peak schedule metrics
  let busiestDayIndex: number | null = null;
  let busiestDayCount = 0;
  for (let i = 0; i < 7; i += 1) {
    if (weekdayCounts[i] > busiestDayCount) {
      busiestDayCount = weekdayCounts[i];
      busiestDayIndex = i;
    }
  }
  let busiestBucket: number | null = null;
  let busiestHourCount = 0;
  for (const [bucket, count] of hourBucketCounts.entries()) {
    if (count > busiestHourCount) {
      busiestHourCount = count;
      busiestBucket = bucket;
    }
  }

  // Top 3 services sorted by revenue desc, then booking count desc
  const topServices: TenantTopServiceStat[] = Array.from(serviceStatsMap.values())
    .sort((a, b) => (b.revenue !== a.revenue ? b.revenue - a.revenue : b.count - a.count))
    .slice(0, 3)
    .map((svc) => ({
      ...svc,
      sharePercent:
        totalRevenue > 0
          ? Math.round((svc.revenue / totalRevenue) * 100)
          : activeBookingsCount > 0
            ? Math.round((svc.count / activeBookingsCount) * 100)
            : 0,
    }));

  // Media & storage accounting
  const tenantGallery = db.gallery.filter((g) => g.tenantId === tenant.id);
  const portfolioItems = tenantGallery.filter((g) => g.galleryType === 'portfolio');
  const galleryItems = tenantGallery.filter((g) => g.galleryType !== 'portfolio');
  const tenantAlbums = (db.galleryAlbums ?? []).filter((al) => al.tenantId === tenant.id);
  const tenantMediaAssets = (db.mediaAssets ?? []).filter((m) => m.tenantId === tenant.id);

  const uniqueSources = new Set<string>();
  const addSource = (src: string | undefined | null) => {
    const s = src?.trim();
    if (s) uniqueSources.add(s);
  };
  addSource(tenant.logoImage);
  addSource(tenant.coverImage);
  tenantGallery.forEach((g) => addSource(g.imageUrl));
  tenantAlbums.forEach((al) => addSource(al.coverImage));

  let inlineBytes = 0;
  let inlineAssetCount = 0;
  let externalUrlCount = 0;
  const assetUrls = new Set(tenantMediaAssets.map((m) => m.url.trim()));

  for (const src of uniqueSources) {
    if (src.startsWith('data:')) {
      inlineBytes += estimateMediaBytes(src);
      inlineAssetCount += 1;
    } else if (!assetUrls.has(src)) {
      externalUrlCount += 1;
    }
  }

  const reportedBytes = tenantMediaAssets.reduce(
    (sum, asset) => sum + Math.max(0, Number(asset.sizeBytes) || 0),
    0,
  );
  const measuredBytes = inlineBytes + reportedBytes;

  const tenantServices = db.services.filter((s) => s.tenantId === tenant.id);
  const tenantResources = (db.resources ?? []).filter((r) => r.tenantId === tenant.id);
  const tenantCrm = (db.customerCrm ?? []).filter((c) => c.tenantId === tenant.id);
  const tenantReviews = (db.reviews ?? []).filter((r) => r.tenantId === tenant.id);
  const avgRating =
    tenantReviews.length > 0
      ? Math.round(
          (tenantReviews.reduce((sum, r) => sum + r.rating, 0) / tenantReviews.length) * 10,
        ) / 10
      : 0;
  const tenantTickets = (db.tickets ?? []).filter((tk) => tk.tenantId === tenant.id);
  const openTicketsCount = tenantTickets.filter(
    (tk) => tk.status === 'open' || tk.status === 'in_progress',
  ).length;
  const answeredTicketsCount = tenantTickets.filter(
    (tk) => tk.replies.some((rep) => rep.senderRole === 'admin') || tk.status === 'answered' || tk.status === 'closed',
  ).length;

  const tenantGiftCards = (db.giftCards ?? []).filter((g) => g.tenantId === tenant.id);
  const giftCardRemainingLiability = tenantGiftCards
    .filter((g) => g.status === 'active')
    .reduce((sum, g) => sum + Math.max(0, Number(g.remainingBalance) || 0), 0);

  const onlinePaidSharePercent =
    activeBookingsCount > 0 ? Math.round((activeOnlinePaid / activeBookingsCount) * 100) : 0;
  const manualSharePercent = total > 0 ? Math.round((manualCount / total) * 100) : 0;

  const activeServicesCount = tenantServices.filter((s) => s.isActive).length;
  const workingDaysOpenCount = tenant.workingDays.filter((d) => d.isOpen).length;
  const monthlyBookingsPercent = calcPercent(
    usage.monthlyBookingsUsed,
    usage.limits.maxMonthlyBookings,
  );
  const servicesPercent = calcPercent(usage.servicesUsed, usage.limits.maxServices);
  const quotaGalleryPercent = calcPercent(usage.galleryUsed, usage.limits.maxGalleryItems);

  // Profile completeness checklist (8 core items)
  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: Boolean(tenant.logoImage?.trim()), label: 'لوگو' },
    { ok: Boolean(tenant.coverImage?.trim()), label: 'تصویر کاور' },
    { ok: (tenant.description?.trim().length ?? 0) >= 20, label: 'توضیحات معرفی' },
    { ok: Boolean(tenant.phone?.trim()), label: 'شماره تماس' },
    { ok: Boolean(tenant.address?.trim()), label: 'نشانی کامل' },
    { ok: workingDaysOpenCount > 0, label: 'ساعات کاری فعال' },
    { ok: activeServicesCount > 0, label: 'حداقل یک خدمت فعال' },
    { ok: tenantGallery.length > 0, label: 'تصویر گالری یا نمونه‌کار' },
  ];
  const completedChecks = checks.filter((c) => c.ok).length;
  const profileScore = Math.round((completedChecks / checks.length) * 100);
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);

  // Proactive upgrade signals (>= 80% of finite quota)
  const quotaAlerts: string[] = [];
  if (usage.limits.maxMonthlyBookings > 0 && monthlyBookingsPercent >= 80) {
    quotaAlerts.push(`رزرو ماهانه (${toPersianDigits(monthlyBookingsPercent)}٪)`);
  }
  if (usage.limits.maxServices > 0 && servicesPercent >= 80) {
    quotaAlerts.push(`تعداد خدمات (${toPersianDigits(servicesPercent)}٪)`);
  }
  if (usage.limits.maxGalleryItems > 0 && quotaGalleryPercent >= 80) {
    quotaAlerts.push(`تصاویر گالری (${toPersianDigits(quotaGalleryPercent)}٪)`);
  }

  return {
    tenant,
    owner,
    category,
    plan: usage.plan,
    limits: usage.limits,
    booking: {
      total,
      pending,
      pendingPayment,
      confirmed,
      completed,
      cancelled,
      noShow,
      paidOnline,
      manualCount,
      totalRevenue,
      paidRevenue,
      completionRate,
      cancellationRate,
      lastBookingDate,
    },
    storage: {
      galleryCount: galleryItems.length,
      portfolioCount: portfolioItems.length,
      albumCount: tenantAlbums.length,
      hasLogo: Boolean(tenant.logoImage?.trim()),
      hasCover: Boolean(tenant.coverImage?.trim()),
      mediaAssetsCount: tenantMediaAssets.length,
      inlineBytes,
      reportedBytes,
      measuredBytes,
      externalUrlCount,
      inlineAssetCount,
      storageLabel: formatStorageBytes(measuredBytes),
      quotaGalleryUsed: usage.galleryUsed,
      quotaGalleryMax: usage.limits.maxGalleryItems,
      quotaGalleryPercent,
    },
    retention: {
      uniqueCustomers,
      repeatCustomers,
      repeatRate,
      avgRevenuePerCustomer,
      avgTicketValue,
      inactiveCustomers30d,
    },
    schedule: {
      busiestDayIndex,
      busiestDayLabel: busiestDayIndex !== null ? IRAN_WEEKDAYS[busiestDayIndex] : null,
      busiestDayCount,
      busiestHourRange: busiestBucket !== null ? formatHourBucketRange(busiestBucket) : null,
      busiestHourCount,
      weekdayCounts,
    },
    topServices,
    finance: {
      totalDiscountsGiven,
      giftCardRedeemed,
      giftCardRemainingLiability,
      onlinePaidSharePercent,
      manualSharePercent,
    },
    readiness: {
      profileScore,
      completedChecks,
      totalChecks: checks.length,
      missingItems,
      quotaAlerts,
    },
    servicesCount: tenantServices.length,
    activeServicesCount,
    resourcesCount: tenantResources.length,
    crmCustomersCount: tenantCrm.length,
    reviewsCount: tenantReviews.length,
    avgRating,
    totalTicketsCount: tenantTickets.length,
    openTicketsCount,
    answeredTicketsCount,
    discountCodesCount: (db.discountCodes ?? []).filter((d) => d.tenantId === tenant.id).length,
    packagesCount: (db.servicePackages ?? []).filter((p) => p.tenantId === tenant.id).length,
    giftCardsCount: tenantGiftCards.length,
    customChannelsCount: tenant.customChannels?.length ?? 0,
    dateOverridesCount: Object.keys(tenant.dateOverrides ?? {}).length,
    holidayDatesCount: tenant.holidayDates?.length ?? 0,
    workingDaysOpenCount,
    monthlyBookingsUsed: usage.monthlyBookingsUsed,
    monthlyBookingsPercent,
    servicesPercent,
    featureOverrideCount: Object.keys(tenant.featureOverrides ?? {}).length,
    limitOverrideCount: Object.keys(tenant.limitOverrides ?? {}).length,
  };
}
