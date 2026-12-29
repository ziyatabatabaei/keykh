import { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  HardDrive,
  LifeBuoy,
  MapPin,
  Phone,
  Repeat,
  Sliders,
  Star,
  Tag,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { KeyKhalieDatabase, Tenant } from '@/src/types/contracts';
import { computeTenantAdminInsights } from '@/src/lib/adminTenantInsights';
import { computeBranchHealthDiagnostics, getTenantTeamSummary } from '@/src/lib/branchDiagnostics';
import { formatLimitValue, getTenantBranchFamily } from '@/src/lib/access';
import {
  formatJalaliDate,
  formatPersianPrice,
  toPersianDigits,
} from '@/src/lib/booking';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/ui/DataMotionPrimitives';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { AdminDomainApprovalRow } from '@/src/components/admin/AdminDomainApprovalRow';

interface AdminTenantInsightsModalProps {
  db: KeyKhalieDatabase;
  tenant: Tenant | null;
  onClose: () => void;
  onOpenTenant: (slug: string) => void;
  onJumpToOverrides: (tenantId: string) => void;
  onToggleTenantVerified?: (tenantId: string) => void;
  onUpdateTenantDomainStatus?: (
    tenantId: string,
    status: 'pending_dns' | 'active' | 'unconfigured',
  ) => void;
  onReviewBranchLink?: (childTenantId: string, decision: 'approved' | 'rejected') => void;
  onEnterSupportPanel?: (tenantId: string) => void;
  onOpenBranchActions?: (tenantId: string) => void;
}

export function AdminTenantInsightsModal({
  db,
  tenant,
  onClose,
  onOpenTenant,
  onJumpToOverrides,
  onToggleTenantVerified,
  onUpdateTenantDomainStatus,
  onReviewBranchLink,
  onEnterSupportPanel,
  onOpenBranchActions,
}: AdminTenantInsightsModalProps) {
  const insights = useMemo(
    () => (tenant ? computeTenantAdminInsights(db, tenant) : null),
    [db, tenant],
  );
  const health = useMemo(
    () => (tenant ? computeBranchHealthDiagnostics(db, tenant) : null),
    [db, tenant],
  );
  const teamSummary = useMemo(
    () => (tenant ? getTenantTeamSummary(db, tenant) : []),
    [db, tenant],
  );
  const branchFamily = useMemo(
    () => (tenant ? getTenantBranchFamily(db, tenant.id) : null),
    [db, tenant],
  );
  const parentBrand = useMemo(
    () =>
      tenant?.parentTenantId
        ? db.tenants.find((t) => t.id === tenant.parentTenantId) ?? null
        : null,
    [db.tenants, tenant?.parentTenantId],
  );

  return (
    <MotionPortalModal
      isOpen={Boolean(tenant && insights)}
      onClose={onClose}
      ariaLabel={tenant ? `جزئیات و آمار کسب‌وکار ${tenant.name}` : 'جزئیات کسب‌وکار'}
      panelClassName="relative w-full max-w-3xl rounded-3xl"
    >
      {insights && tenant && (
        <div
          data-swipe-ignore="true"
          className="kk-surface rounded-3xl overflow-hidden max-h-[88dvh] flex flex-col"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {tenant.logoImage ? (
                <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                  <SafeImage
                    src={tenant.logoImage}
                    alt={tenant.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-xl bg-teal-700/12 dark:bg-blue-500/15 text-teal-800 dark:text-blue-300 flex items-center justify-center font-black text-sm shrink-0">
                  {tenant.logoText || tenant.name.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h2 className="text-base sm:text-lg font-black leading-snug text-slate-900 dark:text-slate-50 break-words">
                    {tenant.name}
                  </h2>
                  {tenant.isVerifiedByAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-blue-950/50 px-2 py-0.5 text-[10.5px] font-bold text-teal-800 dark:text-blue-300 shrink-0">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>تایید پلتفرم</span>
                    </span>
                  )}
                  <span
                    className={`shrink-0 text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                      tenant.isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    {tenant.isActive ? 'فعال' : 'مسدود'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-num" dir="ltr">
                  /business/{tenant.slug}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن جزئیات کسب‌وکار"
              className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable body — clean hairline dividers, zero nested boxes */}
          <div className="overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800">
            {/* 0. Proactive quota upgrade alert (only when >= 80% of a finite limit) */}
            {insights.readiness.quotaAlerts.length > 0 && (
              <section className="px-5 py-3 bg-amber-50/80 dark:bg-amber-950/30 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-bold min-w-0">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="break-words leading-5">
                    نزدیک سقف سهمیه (پیشنهاد ارتقا): {insights.readiness.quotaAlerts.join('، ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToOverrides(tenant.id);
                    onClose();
                  }}
                  className="shrink-0 font-extrabold text-amber-900 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap"
                >
                  تنظیم سهمیه
                </button>
              </section>
            )}

            {/* 1. Profile & Contact */}
            <section className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                <span>مشخصات پایه، مالک و تماس</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2.5 text-xs">
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 block">صنف / دسته‌بندی</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {insights.category?.name ?? '—'}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 block">پلن فعلی</span>
                  <span className="font-bold text-teal-700 dark:text-blue-400">
                    {insights.plan?.name ?? '—'}
                    {insights.featureOverrideCount + insights.limitOverrideCount > 0 && (
                      <span className="text-[10.5px] text-slate-500 dark:text-slate-400 font-medium mr-1">
                        ({toPersianDigits(insights.featureOverrideCount + insights.limitOverrideCount)} سفارشی)
                      </span>
                    )}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <UserIcon className="w-3 h-3" /> مالک حساب
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {insights.owner?.name ?? 'نامشخص'}
                    {insights.owner?.phone ? (
                      <span className="font-mono-num text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1.5">
                        ({toPersianDigits(insights.owner.phone)})
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> تلفن کسب‌وکار
                  </span>
                  <span className="font-bold font-mono-num text-slate-900 dark:text-slate-100">
                    {toPersianDigits(tenant.phone || 'ثبت‌نشده')}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 block">ایمیل مالک / پیج</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 break-all" dir="ltr">
                    {insights.owner?.email || tenant.instagram || '—'}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 block">روزهای کاری و استثنا</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {toPersianDigits(insights.workingDaysOpenCount)} روز فعال
                    {insights.dateOverridesCount > 0 ? ` · ${toPersianDigits(insights.dateOverridesCount)} روز خاص` : ''}
                    {insights.holidayDatesCount > 0 ? ` · ${toPersianDigits(insights.holidayDatesCount)} تعطیل` : ''}
                  </span>
                </div>
                <div className="space-y-0.5 sm:col-span-2 lg:col-span-3">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> نشانی کامل
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 leading-5">
                    {[tenant.province, tenant.city, tenant.neighborhood, tenant.address]
                      .filter(Boolean)
                      .join('، ') || 'ثبت‌نشده'}
                  </span>
                </div>
              </div>
            </section>

            {/* 1b. Brand Verification & Multi-Branch Governance */}
            <section className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/55 dark:bg-slate-950/35 text-xs">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100">
                  <GitBranch className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>ساختار شعب و نشان تایید اصالت پلتفرم</span>
                </div>
                <div className="text-slate-600 dark:text-slate-300 leading-5">
                  {tenant.parentTenantId
                    ? `شعبه زیرمجموعه «${parentBrand?.name ?? 'برند مادر'}»${tenant.branchLabel ? ` (${tenant.branchLabel})` : ''} · وضعیت اتصال: ${
                        tenant.branchLinkStatus === 'pending'
                          ? 'در انتظار تایید'
                          : tenant.branchLinkStatus === 'rejected'
                            ? 'ردشده'
                            : 'تاییدشده'
                      }`
                    : tenant.businessStructure === 'multi_branch'
                      ? `شعبه مرکزی برند چندشعبه‌ای (${toPersianDigits(branchFamily?.branches.length ?? 1)} شعبه فعال)${
                          tenant.branchInviteCode ? ` · کد دعوت: ${tenant.branchInviteCode}` : ''
                        }`
                      : 'کسب‌وکار مستقل تک‌شعبه‌ای'}
                </div>
                {teamSummary.length > 0 && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                    تیم مدیریتی:{' '}
                    {teamSummary.map((m) => `${m.name} (${m.roleLabel})`).join(' · ')}
                  </div>
                )}
                {tenant.customDomain && onUpdateTenantDomainStatus && (
                  <AdminDomainApprovalRow
                    tenant={tenant}
                    onUpdateDomainStatus={onUpdateTenantDomainStatus}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {tenant.parentTenantId &&
                  tenant.branchLinkStatus === 'pending' &&
                  onReviewBranchLink && (
                    <>
                      <button
                        type="button"
                        onClick={() => onReviewBranchLink(tenant.id, 'approved')}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تایید اتصال شعبه</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReviewBranchLink(tenant.id, 'rejected')}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>رد درخواست</span>
                      </button>
                    </>
                  )}
                {onToggleTenantVerified && (
                  <button
                    type="button"
                    onClick={() => onToggleTenantVerified(tenant.id)}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      tenant.isVerifiedByAdmin
                        ? 'border border-teal-700 bg-teal-50 dark:bg-blue-950/50 text-teal-800 dark:text-blue-300 dark:border-blue-400'
                        : 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950'
                    }`}
                  >
                    <BadgeCheck className="w-4 h-4" />
                    <span>
                      {tenant.isVerifiedByAdmin ? 'نشان تایید فعال (لغو)' : 'اعطای نشان تایید پلتفرم'}
                    </span>
                  </button>
                )}
              </div>
            </section>

            {/* 1c. Health Diagnostics */}
            {health && !health.isHealthy && (
              <section className="px-5 py-3.5 bg-rose-50/60 dark:bg-rose-950/25 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>عیب‌یابی سلامت شعبه ({toPersianDigits(health.issues.length)} مورد)</span>
                  </div>
                  {onEnterSupportPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEnterSupportPanel(tenant.id);
                      }}
                      className="text-[11px] font-extrabold text-rose-900 dark:text-rose-200 hover:underline cursor-pointer"
                    >
                      ورود و اصلاح در پنل
                    </button>
                  )}
                </div>
                <ul className="space-y-1 text-[11px] text-rose-800 dark:text-rose-300">
                  {health.issues.map((issue) => (
                    <li key={issue.code}>
                      <strong>{issue.title}:</strong> {issue.description}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 2. Booking Statistics */}
            <section className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <CalendarDays className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>آمار رزروها و درآمد ثبت‌شده</span>
                </div>
                {insights.booking.lastBookingDate && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    آخرین رزرو: {formatJalaliDate(insights.booking.lastBookingDate)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">کل رزروها</div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-50 font-mono-num">
                    <RollingNumberTicker value={insights.booking.total} />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">تکمیل‌شده</div>
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 font-mono-num">
                    <RollingNumberTicker value={insights.booking.completed} />
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
                      ({toPersianDigits(insights.booking.completionRate)}٪)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">در انتظار / تایید</div>
                  <div className="text-xl font-black text-teal-700 dark:text-blue-400 font-mono-num">
                    {toPersianDigits(insights.booking.pending + insights.booking.pendingPayment + insights.booking.confirmed)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">لغو / عدم حضور</div>
                  <div className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono-num">
                    {toPersianDigits(insights.booking.cancelled + insights.booking.noShow)}
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
                      ({toPersianDigits(insights.booking.cancellationRate)}٪)
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-5 gap-y-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">گردش مالی کل (غیرلغو)</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatPersianPrice(insights.booking.totalRevenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">پرداخت‌شده آنلاین</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {toPersianDigits(insights.booking.paidOnline)} نوبت ({formatPersianPrice(insights.booking.paidRevenue)})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">ثبت دستی توسط مدیر</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {toPersianDigits(insights.booking.manualCount)} نوبت
                  </span>
                </div>
              </div>

              {/* Monthly quota bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    سهمیه رزرو ماه جاری
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-300">
                    {toPersianDigits(insights.monthlyBookingsUsed)} از {formatLimitValue(insights.limits.maxMonthlyBookings)}
                  </span>
                </div>
                <AnimatedProgressBar
                  percent={insights.limits.maxMonthlyBookings < 0 ? 10 : insights.monthlyBookingsPercent}
                  barClassName={
                    insights.monthlyBookingsPercent >= 85
                      ? 'bg-rose-600 dark:bg-rose-500 rounded-full'
                      : 'bg-teal-700 dark:bg-blue-500 rounded-full'
                  }
                />
              </div>
            </section>

            {/* 3. Storage & Media Usage */}
            <section className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <HardDrive className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>مصرف فضا و رسانه‌های آپلودشده</span>
                  <FieldInfoPopover
                    title="نحوه محاسبه مصرف فضا"
                    description="حجم تصاویر آپلودشده مستقیم (Base64) و فایل‌های ثبت‌شده در کتابخانه رسانه دقیقاً محاسبه می‌شود. تصاویری که فقط با لینک خارجی یا فایل ثابت دمو متصل هستند تا زمان اتصال به هاست وردپرس بدون حجم دیسک نمایش داده می‌شوند."
                  />
                </div>
                <span className="text-xs font-black text-teal-800 dark:text-blue-300 font-mono-num">
                  {insights.storage.storageLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">تصاویر گالری</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.storage.galleryCount)} عکس
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">نمونه‌کارها</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.storage.portfolioCount)} مورد
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">آلبوم‌ها و هویت بصری</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100">
                    {toPersianDigits(insights.storage.albumCount)} آلبوم
                    {insights.storage.hasLogo ? ' · لوگو' : ''}
                    {insights.storage.hasCover ? ' · کاور' : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">فایل‌های اندازه‌گیری‌شده</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.storage.inlineAssetCount + insights.storage.mediaAssetsCount)} آپلود
                    {insights.storage.externalUrlCount > 0 && (
                      <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                        (+{toPersianDigits(insights.storage.externalUrlCount)} لینک)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    سهمیه تعداد تصاویر گالری و نمونه‌کار
                  </span>
                  <span className="font-mono-num text-slate-600 dark:text-slate-300">
                    {toPersianDigits(insights.storage.quotaGalleryUsed)} از {formatLimitValue(insights.storage.quotaGalleryMax)}
                  </span>
                </div>
                <AnimatedProgressBar
                  percent={insights.storage.quotaGalleryMax < 0 ? 10 : insights.storage.quotaGalleryPercent}
                  barClassName={
                    insights.storage.quotaGalleryPercent >= 85
                      ? 'bg-amber-500 dark:bg-amber-400 rounded-full'
                      : 'bg-teal-700 dark:bg-blue-500 rounded-full'
                  }
                />
              </div>

              {insights.storage.externalUrlCount > 0 && (
                <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  توجه: در حالت پیش‌نمایش محلی، حجم دقیق برای فایل‌های آپلودی/Base64 و `mediaAssets` نمایش داده می‌شود. پس از اتصال به وردپرس، مصرف واقعی دیسک همه فایل‌ها از سمت سرور گزارش خواهد شد.
                </p>
              )}
            </section>

            {/* 4. Services, CRM, Reviews, Offers & Tickets */}
            <section className="p-5 space-y-3">
              <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                وضعیت خدمات، مشتریان، امتیازها و پشتیبانی
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 block">خدمات فعال / کل</span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.activeServicesCount)} / {toPersianDigits(insights.servicesCount)}
                  </span>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    سقف: {formatLimitValue(insights.limits.maxServices)}
                  </div>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Users className="w-3 h-3" /> منابع / CRM
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.resourcesCount)} منبع · {toPersianDigits(insights.crmCustomersCount)} مشتری
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-500" /> نظرات و امتیاز
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {insights.reviewsCount > 0 ? `${toPersianDigits(insights.avgRating)} ★` : '—'} ({toPersianDigits(insights.reviewsCount)})
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> تخفیف و پکیج
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 font-mono-num">
                    {toPersianDigits(insights.discountCodesCount)} کد · {toPersianDigits(insights.packagesCount)} پکیج · {toPersianDigits(insights.giftCardsCount)} گیفت
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <LifeBuoy className="w-3 h-3" /> تیکت پشتیبانی
                  </span>
                  <span className={`font-extrabold font-mono-num ${insights.openTicketsCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'}`}>
                    {toPersianDigits(insights.openTicketsCount)} باز از {toPersianDigits(insights.totalTicketsCount)}
                  </span>
                  {insights.totalTicketsCount > 0 && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      پاسخ‌داده‌شده: {toPersianDigits(insights.answeredTicketsCount)}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 5. Customer Retention & Financial Behavior */}
            <section className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <Repeat className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>بازگشت مشتری و رفتار مالی</span>
                  <FieldInfoPopover
                    title="محاسبه بازگشت مشتری و مالی"
                    description="بر اساس رزروهای غیرلغو و غیرعدم‌حضور ثبت‌شده محاسبه می‌شود. مانده گیفت‌کارت مجموع موجودی مصرف‌نشده کارت‌های فعال است."
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 font-mono-num">
                  {toPersianDigits(insights.retention.uniqueCustomers)} مشتری یکتا
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">نرخ بازگشت مشتری</div>
                  <div className="text-lg font-black text-teal-700 dark:text-blue-400 font-mono-num">
                    {toPersianDigits(insights.retention.repeatRate)}٪
                    <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                      ({toPersianDigits(insights.retention.repeatCustomers)} نفر)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">میانگین خرید هر مشتری</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                    {formatPersianPrice(insights.retention.avgRevenuePerCustomer)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">میانگین هر نوبت</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
                    {formatPersianPrice(insights.retention.avgTicketValue)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">کم‌فعال (۳۰+ روز)</div>
                  <div
                    className={`text-lg font-black font-mono-num ${
                      insights.retention.inactiveCustomers30d > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-900 dark:text-slate-50'
                    }`}
                  >
                    {toPersianDigits(insights.retention.inactiveCustomers30d)} نفر
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">سهم پرداخت آنلاین</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono-num">
                    {toPersianDigits(insights.finance.onlinePaidSharePercent)}٪
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">سهم ثبت دستی</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 font-mono-num">
                    {toPersianDigits(insights.finance.manualSharePercent)}٪
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">جمع تخفیف‌ها</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatPersianPrice(insights.finance.totalDiscountsGiven)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">مانده گیفت فعال</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatPersianPrice(insights.finance.giftCardRemainingLiability)}
                  </span>
                </div>
              </div>
            </section>

            {/* 6. Peak Schedule & Top Services */}
            <section className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <Clock className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>شلوغ‌ترین روزها و بازه ساعت</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">اوج هفته: </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {insights.schedule.busiestDayLabel
                        ? `${insights.schedule.busiestDayLabel} (${toPersianDigits(insights.schedule.busiestDayCount)})`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">اوج ساعت: </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 font-mono-num">
                      {insights.schedule.busiestHourRange ?? '—'}
                    </span>
                  </div>
                </div>
                {(() => {
                  const labels = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
                  const maxVal = Math.max(1, ...insights.schedule.weekdayCounts);
                  return (
                    <div className="grid grid-cols-7 gap-1.5 items-end pt-1">
                      {insights.schedule.weekdayCounts.map((cnt, idx) => {
                        const heightPct = cnt > 0 ? Math.max(14, Math.round((cnt / maxVal) * 100)) : 6;
                        const isPeak = insights.schedule.busiestDayIndex === idx && cnt > 0;
                        return (
                          <div key={labels[idx]} className="flex flex-col items-center gap-1">
                            <div className="w-full h-12 flex items-end justify-center">
                              <div
                                title={`${labels[idx]}: ${toPersianDigits(cnt)} رزرو`}
                                style={{ height: `${heightPct}%` }}
                                className={`w-full max-w-[22px] rounded-t-md transition-all ${
                                  isPeak
                                    ? 'bg-teal-700 dark:bg-blue-500'
                                    : cnt > 0
                                      ? 'bg-teal-700/35 dark:bg-blue-500/35'
                                      : 'bg-slate-200 dark:bg-slate-800'
                                }`}
                              />
                            </div>
                            <span
                              className={`text-[10px] font-bold ${
                                isPeak
                                  ? 'text-teal-800 dark:text-blue-300'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {labels[idx]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <Award className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>پرفروش‌ترین خدمات</span>
                </div>
                {insights.topServices.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    هنوز رزرو فعالی برای رتبه‌بندی خدمات ثبت نشده است.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {insights.topServices.map((svc, idx) => (
                      <div key={svc.serviceId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                            {toPersianDigits(idx + 1)}. {svc.serviceName}
                          </span>
                          <span className="shrink-0 text-[11px] text-slate-600 dark:text-slate-300 font-mono-num">
                            {toPersianDigits(svc.count)} رزرو · {toPersianDigits(svc.sharePercent)}٪
                          </span>
                        </div>
                        <AnimatedProgressBar
                          percent={svc.sharePercent}
                          barClassName="bg-teal-700 dark:bg-blue-500 rounded-full"
                        />
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatPersianPrice(svc.revenue)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 7. Profile Completeness Score */}
            <section className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <span>امتیاز تکمیل پروفایل</span>
                </div>
                <span className="text-xs font-black font-mono-num text-slate-900 dark:text-slate-50">
                  {toPersianDigits(insights.readiness.profileScore)}٪ ({toPersianDigits(insights.readiness.completedChecks)} از {toPersianDigits(insights.readiness.totalChecks)})
                </span>
              </div>
              <AnimatedProgressBar
                percent={insights.readiness.profileScore}
                barClassName={
                  insights.readiness.profileScore === 100
                    ? 'bg-emerald-600 dark:bg-emerald-500 rounded-full'
                    : insights.readiness.profileScore >= 60
                      ? 'bg-teal-700 dark:bg-blue-500 rounded-full'
                      : 'bg-amber-500 dark:bg-amber-400 rounded-full'
                }
              />
              {insights.readiness.missingItems.length > 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
                  موارد ناقص: {insights.readiness.missingItems.join('، ')}
                </p>
              ) : (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                  تمام اطلاعات پایه پروفایل این کسب‌وکار تکمیل است.
                </p>
              )}
            </section>
          </div>

          {/* Footer actions */}
          <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-50/70 dark:bg-slate-950/40">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTenant(tenant.slug);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>باز کردن صفحه عمومی</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onJumpToOverrides(tenant.id);
                  onClose();
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>سهمیه و قابلیت</span>
              </button>
              {onEnterSupportPanel && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEnterSupportPanel(tenant.id);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-400/80 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 cursor-pointer whitespace-nowrap"
                >
                  <LifeBuoy className="w-3.5 h-3.5" />
                  <span>ورود به پنل و ویرایش (پشتیبانی)</span>
                </button>
              )}
              {onOpenBranchActions && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBranchActions(tenant.id);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer whitespace-nowrap"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>مدیریت ساختار و شعب</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </MotionPortalModal>
  );
}
