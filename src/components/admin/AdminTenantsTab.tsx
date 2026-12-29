import { Fragment, memo, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  ExternalLink,
  Eye,
  GitBranch,
  HardDrive,
  LifeBuoy,
  Search,
} from 'lucide-react';
import type { KeyKhalieDatabase, PlanLimits, Tenant } from '@/src/types/contracts';
import { computeTenantAdminInsights, formatStorageBytes } from '@/src/lib/adminTenantInsights';
import { computeBranchHealthDiagnostics } from '@/src/lib/branchDiagnostics';
import { formatLimitValue } from '@/src/lib/access';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';

type BranchLinkFilter = 'all' | 'single' | 'multi_root' | 'approved_child' | 'pending_link' | 'rejected_link';

interface AdminTenantsTabProps {
  db: KeyKhalieDatabase;
  expandedTenantOverrideId: string | null;
  setExpandedTenantOverrideId: (id: string | null) => void;
  onOpenInsights: (tenantId: string) => void;
  onOpenBranchActions?: (tenantId: string) => void;
  onEnterSupportPanel?: (tenantId: string) => void;
  onOpenTenant: (slug: string) => void;
  onChangeTenantPlan: (tenantId: string, planId: string) => void;
  onToggleTenantActive: (tenantId: string) => void;
  onUpdateTenantOverrides: (
    tenantId: string,
    featureOverrides: Record<string, boolean>,
    limitOverrides: Partial<PlanLimits>,
  ) => void;
  setConfirmDialog: (dialog: ConfirmDialogState | null) => void;
}

export const AdminTenantsTab = memo(function AdminTenantsTab({
  db,
  expandedTenantOverrideId,
  setExpandedTenantOverrideId,
  onOpenInsights,
  onOpenBranchActions,
  onEnterSupportPanel,
  onOpenTenant,
  onChangeTenantPlan,
  onToggleTenantActive,
  onUpdateTenantOverrides,
  setConfirmDialog,
}: AdminTenantsTabProps) {
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [tenantPlanFilter, setTenantPlanFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState<BranchLinkFilter>('all');
  const [tenantSort, setTenantSort] = useState<'newest' | 'bookings' | 'storage' | 'revenue'>('newest');

  const tenantMap = useMemo(
    () => new Map(db.tenants.map((t) => [t.id, t])),
    [db.tenants],
  );

  const pendingLinkCount = useMemo(
    () => db.tenants.filter((t) => t.parentTenantId && t.branchLinkStatus === 'pending').length,
    [db.tenants],
  );

  const tenantRows = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    const qDigits = tenantSearch
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();

    return db.tenants
      .map((t) => ({
        insights: computeTenantAdminInsights(db, t),
        health: computeBranchHealthDiagnostics(db, t),
      }))
      .filter(({ insights }) => {
        const t = insights.tenant;
        if (tenantStatusFilter === 'active' && !t.isActive) return false;
        if (tenantStatusFilter === 'inactive' && t.isActive) return false;
        if (tenantPlanFilter !== 'all' && t.planId !== tenantPlanFilter) return false;
        if (branchFilter === 'single' && (t.businessStructure === 'multi_branch' || t.parentTenantId)) return false;
        if (branchFilter === 'multi_root' && (t.parentTenantId || t.businessStructure !== 'multi_branch')) return false;
        if (branchFilter === 'approved_child' && !(t.parentTenantId && t.branchLinkStatus === 'approved')) return false;
        if (branchFilter === 'pending_link' && !(t.parentTenantId && t.branchLinkStatus === 'pending')) return false;
        if (branchFilter === 'rejected_link' && !(t.parentTenantId && t.branchLinkStatus === 'rejected')) return false;
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q) ||
          t.city.toLowerCase().includes(q) ||
          (insights.owner?.name.toLowerCase().includes(q) ?? false) ||
          (insights.owner?.phone.includes(qDigits) ?? false) ||
          t.phone.includes(qDigits)
        );
      })
      .sort((a, b) => {
        if (tenantSort === 'bookings') return b.insights.booking.total - a.insights.booking.total;
        if (tenantSort === 'storage') {
          return (
            b.insights.storage.measuredBytes - a.insights.storage.measuredBytes ||
            b.insights.storage.quotaGalleryUsed - a.insights.storage.quotaGalleryUsed
          );
        }
        if (tenantSort === 'revenue') return b.insights.booking.totalRevenue - a.insights.booking.totalRevenue;
        // Group child branches next to parent when default newest sort is selected
        const aGroup = a.insights.tenant.parentTenantId ?? a.insights.tenant.id;
        const bGroup = b.insights.tenant.parentTenantId ?? b.insights.tenant.id;
        if (aGroup !== bGroup) {
          const aRoot = tenantMap.get(aGroup) ?? a.insights.tenant;
          const bRoot = tenantMap.get(bGroup) ?? b.insights.tenant;
          return bRoot.createdAt.localeCompare(aRoot.createdAt);
        }
        const aIsRoot = !a.insights.tenant.parentTenantId ? 0 : 1;
        const bIsRoot = !b.insights.tenant.parentTenantId ? 0 : 1;
        if (aIsRoot !== bIsRoot) return aIsRoot - bIsRoot;
        return b.insights.tenant.createdAt.localeCompare(a.insights.tenant.createdAt);
      });
  }, [branchFilter, db, tenantMap, tenantPlanFilter, tenantSearch, tenantSort, tenantStatusFilter]);

  const totalBookingsFiltered = tenantRows.reduce((s, r) => s + r.insights.booking.total, 0);
  const totalMeasuredBytesFiltered = tenantRows.reduce((s, r) => s + r.insights.storage.measuredBytes, 0);
  const totalRevenueFiltered = tenantRows.reduce((s, r) => s + r.insights.booking.totalRevenue, 0);

  return (
    <div key="admin-tenants" className="space-y-4 kk-tab-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            مدیریت کسب‌وکارها، شعب و پشتیبانی مستقیم
          </h1>
          <FieldInfoPopover
            title="مدیریت کامل کسب‌وکارها و شعب"
            description="شعب زیرمجموعه بلافاصله زیر برند مادر نمایش داده می‌شوند. از دکمه پشتیبانی می‌توانید مستقیماً وارد پنل آن شعبه شوید و از بخش ساختار و شعب انتقال مالکیت، اتصال یا جداسازی را انجام دهید."
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {pendingLinkCount > 0 && (
            <button
              type="button"
              onClick={() => setBranchFilter('pending_link')}
              className="rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 px-2.5 py-1 font-bold cursor-pointer"
            >
              {toPersianDigits(pendingLinkCount)} درخواست اتصال منتظر بررسی
            </button>
          )}
          <span>
            {toPersianDigits(tenantRows.length)} کسب‌وکار · {toPersianDigits(totalBookingsFiltered)} رزرو · {formatStorageBytes(totalMeasuredBytesFiltered)} · {formatPersianPrice(totalRevenueFiltered)}
          </span>
        </div>
      </div>

      <div className="kk-surface rounded-2xl overflow-hidden">
        <div
          data-swipe-ignore="true"
          className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center"
        >
          <div className="relative lg:col-span-3">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tenantSearch}
              onChange={(e) => setTenantSearch(e.target.value)}
              aria-label="جستجوی کسب‌وکار، مالک یا شهر"
              className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-9 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-blue-400 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <SmartSelect
              compact
              value={tenantStatusFilter}
              title="وضعیت کسب‌وکار"
              onChange={(val) => setTenantStatusFilter(val as 'all' | 'active' | 'inactive')}
              options={[
                { value: 'all', label: 'همه وضعیت‌ها' },
                { value: 'active', label: 'فقط فعال' },
                { value: 'inactive', label: 'فقط مسدود' },
              ]}
            />
          </div>
          <div className="lg:col-span-3">
            <SmartSelect
              compact
              value={branchFilter}
              title="ساختار شعبه و وضعیت اتصال"
              onChange={(val) => setBranchFilter(val as BranchLinkFilter)}
              options={[
                { value: 'all', label: 'همه ساختارها' },
                { value: 'single', label: 'مستقل تک‌شعبه‌ای' },
                { value: 'multi_root', label: 'برند مرکزی چندشعبه‌ای' },
                { value: 'approved_child', label: 'شعبه تاییدشده' },
                { value: 'pending_link', label: 'در انتظار تایید اتصال' },
                { value: 'rejected_link', label: 'اتصال ردشده' },
              ]}
            />
          </div>
          <div className="lg:col-span-2">
            <SmartSelect
              compact
              value={tenantPlanFilter}
              title="فیلتر پلن"
              onChange={setTenantPlanFilter}
              options={[
                { value: 'all', label: 'همه پلن‌ها' },
                ...db.plans.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          </div>
          <div className="lg:col-span-2">
            <SmartSelect
              compact
              value={tenantSort}
              title="مرتب‌سازی کسب‌وکارها"
              onChange={(val) => setTenantSort(val as 'newest' | 'bookings' | 'storage' | 'revenue')}
              options={[
                { value: 'newest', label: 'درختی / جدیدترین' },
                { value: 'bookings', label: 'بیشترین رزرو' },
                { value: 'storage', label: 'بیشترین فضا' },
                { value: 'revenue', label: 'بیشترین فروش' },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto" data-swipe-ignore="true">
          <table className="w-full min-w-[1020px] text-sm text-right">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-5 min-w-[230px]">کسب‌وکار / ساختار شعب</th>
                <th className="py-3 px-3 whitespace-nowrap">صنف</th>
                <th className="py-3 px-3 min-w-[135px] whitespace-nowrap">پلن</th>
                <th className="py-3 px-3 whitespace-nowrap">رزرو / سلامت</th>
                <th className="py-3 px-3 whitespace-nowrap">فضا</th>
                <th className="py-3 px-3 whitespace-nowrap">وضعیت</th>
                <th className="py-3 px-3 whitespace-nowrap">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenantRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-5 text-center text-xs text-slate-500 dark:text-slate-400">
                    کسب‌وکاری با فیلترهای انتخاب‌شده پیدا نشد.
                  </td>
                </tr>
              ) : (
                tenantRows.map(({ insights, health }) => {
                  const t = insights.tenant;
                  const cat = insights.category;
                  const overrideExpanded = expandedTenantOverrideId === t.id;
                  const featOverrideCount = insights.featureOverrideCount;
                  const limitOverrideCount = insights.limitOverrideCount;
                  const parent = t.parentTenantId ? tenantMap.get(t.parentTenantId) : undefined;
                  const childCount = db.tenants.filter(
                    (c) => c.parentTenantId === t.id && c.branchLinkStatus !== 'rejected',
                  ).length;

                  return (
                    <Fragment key={t.id}>
                      <tr className={t.parentTenantId ? 'bg-slate-50/40 dark:bg-slate-950/25 hover:bg-slate-100/50 dark:hover:bg-slate-800/35' : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'}>
                        <td className={`py-3.5 px-5 ${t.parentTenantId ? 'pr-9' : ''}`}>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
                            {t.parentTenantId && (
                              <GitBranch className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span>{t.name}</span>
                            {t.isVerifiedByAdmin && (
                              <BadgeCheck className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                            /business/{t.slug}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                            {t.parentTenantId ? (
                              <span className={t.branchLinkStatus === 'pending' ? 'text-amber-700 dark:text-amber-300 font-bold' : t.branchLinkStatus === 'rejected' ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-teal-700 dark:text-blue-400 font-semibold'}>
                                شعبه «{parent?.name ?? 'برند'}»
                                {t.branchLinkStatus === 'pending' ? ' (منتظر تایید)' : t.branchLinkStatus === 'rejected' ? ' (ردشده)' : ''}
                              </span>
                            ) : t.businessStructure === 'multi_branch' ? (
                              <span className="text-teal-700 dark:text-blue-400 font-semibold">
                                برند مرکزی ({toPersianDigits(childCount + 1)} شعبه)
                              </span>
                            ) : null}
                            {insights.owner?.name && <span>· مالک: {insights.owner.name}</span>}
                            {t.city && <span>· {t.city}</span>}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {cat?.name ?? '—'}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="min-w-[125px]">
                            <SmartSelect
                              compact
                              value={t.planId}
                              title={`تغییر پلن اشتراک «${t.name}»`}
                              onChange={(val) => onChangeTenantPlan(t.id, val)}
                              options={db.plans.map((p) => ({ value: p.id, label: p.name }))}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                          <div className="font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                            {toPersianDigits(insights.booking.total)} رزرو
                          </div>
                          {health.issues.length > 0 ? (
                            <div className={`inline-flex items-center gap-1 text-[10.5px] font-bold ${health.criticalCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>{toPersianDigits(health.issues.length)} هشدار سلامت</span>
                            </div>
                          ) : (
                            <div className="text-[10.5px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              وضعیت سالم
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            <HardDrive className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                            <span>{insights.storage.storageLabel}</span>
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {toPersianDigits(insights.storage.quotaGalleryUsed)} / {formatLimitValue(insights.storage.quotaGalleryMax)} عکس
                          </div>
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: t.isActive ? 'غیرفعال‌سازی کسب‌وکار' : 'فعال‌سازی کسب‌وکار',
                                message: t.isActive
                                  ? `صفحه نوبت‌دهی «${t.name}» موقتاً مسدود می‌شود. مطمئن هستید؟`
                                  : `صفحه نوبت‌دهی «${t.name}» دوباره فعال می‌شود. ادامه می‌دهید؟`,
                                confirmLabel: t.isActive ? 'مسدودسازی' : 'فعال‌سازی',
                                tone: t.isActive ? 'danger' : 'default',
                                onConfirm: () => onToggleTenantActive(t.id),
                              })
                            }
                            className={`text-xs font-semibold cursor-pointer ${
                              t.isActive
                                ? 'text-emerald-700 dark:text-emerald-400 hover:underline'
                                : 'text-rose-600 dark:text-rose-400 hover:underline'
                            }`}
                          >
                            {t.isActive ? 'فعال' : 'مسدود'}
                          </button>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenInsights(t.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>جزئیات</span>
                            </button>
                            {onEnterSupportPanel && (
                              <button
                                type="button"
                                onClick={() => onEnterSupportPanel(t.id)}
                                title="ورود به پنل و ویرایش (پشتیبانی)"
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 px-2 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                <LifeBuoy className="w-3.5 h-3.5" />
                                <span>پشتیبانی</span>
                              </button>
                            )}
                            {onOpenBranchActions && (
                              <button
                                type="button"
                                onClick={() => onOpenBranchActions(t.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700 cursor-pointer whitespace-nowrap"
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                                <span>شعب</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setExpandedTenantOverrideId(overrideExpanded ? null : t.id)}
                              className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                overrideExpanded
                                  ? 'border-teal-700 bg-teal-700 text-white dark:border-blue-400 dark:bg-blue-500 dark:text-slate-950'
                                  : featOverrideCount + limitOverrideCount > 0
                                    ? 'border-teal-600/50 bg-teal-50 dark:bg-blue-950/35 text-teal-800 dark:text-blue-200'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {overrideExpanded ? 'بستن' : featOverrideCount + limitOverrideCount > 0 ? `سفارشی (${toPersianDigits(featOverrideCount + limitOverrideCount)})` : 'سهمیه'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenTenant(t.slug)}
                              aria-label={`باز کردن صفحه عمومی ${t.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2 py-1.5 text-[11px] font-medium text-teal-700 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {overrideExpanded && (
                        <tr key={`${t.id}-override`} className="bg-slate-50/80 dark:bg-slate-950/60">
                          <td colSpan={7} className="p-5 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                                تنظیم اختصاصی قابلیت‌ها و سهمیه برای «{t.name}»
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'بازگردانی سهمیه به پیش‌فرض پلن',
                                    message: `تمام تنظیمات اختصاصی «${t.name}» حذف شده و به مقادیر پلن بازمی‌گردد. ادامه می‌دهید؟`,
                                    confirmLabel: 'بازگردانی',
                                    tone: 'danger',
                                    onConfirm: () => onUpdateTenantOverrides(t.id, {}, {}),
                                  })
                                }
                                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                              >
                                بازگردانی همه به پیش‌فرض پلن
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {db.featureCatalog.map((feat) => {
                                const ov = t.featureOverrides?.[feat.key];
                                const selectVal = ov === true ? 'enable' : ov === false ? 'disable' : 'inherit';
                                return (
                                  <div
                                    key={feat.key}
                                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="font-semibold leading-snug text-slate-800 dark:text-slate-200 break-words">
                                      {feat.name}
                                    </span>
                                    <div className="w-[130px] shrink-0">
                                      <SmartSelect
                                        compact
                                        value={selectVal}
                                        title={`وضعیت «${feat.name}» برای ${t.name}`}
                                        onChange={(val) => {
                                          const nextFeat = { ...(t.featureOverrides ?? {}) };
                                          if (val === 'inherit') delete nextFeat[feat.key];
                                          else nextFeat[feat.key] = val === 'enable';
                                          onUpdateTenantOverrides(t.id, nextFeat, t.limitOverrides ?? {});
                                        }}
                                        options={[
                                          { value: 'inherit', label: 'مطابق پلن' },
                                          { value: 'enable', label: 'فعال اختصاصی' },
                                          { value: 'disable', label: 'غیرفعال اختصاصی' },
                                        ]}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                              {(
                                [
                                  { key: 'maxServices', label: 'سقف خدمات اختصاصی (خالی = پیش‌فرض)' },
                                  { key: 'maxGalleryItems', label: 'سقف گالری اختصاصی (-۱ = نامحدود)' },
                                  { key: 'maxMonthlyBookings', label: 'سقف نوبت ماهانه اختصاصی' },
                                ] as const
                              ).map((field) => {
                                const val = t.limitOverrides?.[field.key];
                                return (
                                  <NumericInput
                                    key={field.key}
                                    label={field.label}
                                    min={-1}
                                    value={val !== undefined ? val : ''}
                                    onValueChange={(str, num) => {
                                      if (str === '-') return;
                                      const nextLimits: Partial<PlanLimits> = { ...(t.limitOverrides ?? {}) };
                                      if (str === '') delete nextLimits[field.key];
                                      else nextLimits[field.key] = Math.max(-1, num);
                                      onUpdateTenantOverrides(t.id, t.featureOverrides ?? {}, nextLimits);
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});
