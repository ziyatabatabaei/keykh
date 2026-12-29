import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Copy,
  Check,
  Download,
  FileText,
  Phone,
  Search,
  Sparkles,
  Star,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartMultiSelect, SmartSelect } from '@/src/components/ui/SmartSelectField';
import {
  Appointment,
  CustomerCrmRecord,
  CustomerTag,
  ReviewItem,
  ServicePassportEntry,
  Tenant,
} from '@/src/types/contracts';

const ServicePassportEditor = lazy(() =>
  import('@/src/components/growth/ServicePassportEditor').then((m) => ({
    default: m.ServicePassportEditor,
  })),
);
const CustomerLedgerBox = lazy(() =>
  import('@/src/components/manager/CustomerLedgerBox').then((m) => ({
    default: m.CustomerLedgerBox,
  })),
);
import {
  buildCrmCsv,
  buildCustomerSummaries,
  CUSTOMER_TAG_META,
  CUSTOMER_TAG_ORDER,
  CustomerFilterKey,
  CustomerSortKey,
  CustomerSummary,
  filterAndSortCustomers,
  getCrmNotePlaceholder,
  normalizeCustomerPhone,
  sanitizeCrmRecord,
} from '@/src/lib/customerCrm';
import {
  formatJalaliDate,
  formatPersianPrice,
  getTodayIso,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta } from '@/src/lib/statusLabels';
import { ResourceVertical } from '@/src/lib/terminology';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface CustomerCrmTabProps {
  tenant: Tenant;
  vertical: ResourceVertical;
  appointments: Appointment[];
  reviews?: ReviewItem[];
  crmRecords?: CustomerCrmRecord[];
  initialSelectedPhone?: { phone: string; nonce: number } | null;
  onSaveCustomerCrm?: (record: CustomerCrmRecord) => void;
  servicePassports?: ServicePassportEntry[];
  onSaveServicePassport?: (payload: {
    customerPhone: string;
    customerId?: string;
    vertical: string;
    fields: Record<string, string>;
    notes: string;
  }) => void;
}

const FILTER_OPTIONS: { key: CustomerFilterKey; label: string }[] = [
  { key: 'all', label: 'همه' },
  { key: 'vip', label: 'ویژه (VIP)' },
  { key: 'regular', label: 'وفادار' },
  { key: 'new', label: 'تازه‌وارد' },
  { key: 'sensitive', label: 'توجه خاص' },
  { key: 'risk', label: 'نیازمند پیگیری' },
  { key: 'has_notes', label: 'دارای یادداشت' },
];

export function CustomerCrmTab({
  tenant,
  vertical,
  appointments,
  reviews = [],
  crmRecords = [],
  initialSelectedPhone,
  onSaveCustomerCrm,
  servicePassports,
  onSaveServicePassport,
}: CustomerCrmTabProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const noteMeta = useMemo(() => getCrmNotePlaceholder(vertical), [vertical]);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CustomerFilterKey>('all');
  const [sortBy, setSortBy] = useState<CustomerSortKey>('recent');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  // Drawer editable draft state
  const [draftName, setDraftName] = useState('');
  const [draftBirthDate, setDraftBirthDate] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftTags, setDraftTags] = useState<CustomerTag[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

  const customers = useMemo(
    () =>
      buildCustomerSummaries({
        tenantId: tenant.id,
        appointments,
        reviews,
        crmRecords,
        todayIso,
      }),
    [tenant.id, appointments, reviews, crmRecords, todayIso],
  );

  const visibleCustomers = useMemo(
    () => filterAndSortCustomers(customers, { query, filter, sortBy }),
    [customers, query, filter, sortBy],
  );

  const kpis = useMemo(() => {
    const vipCount = customers.filter(
      (c) => c.autoSegment === 'vip' || c.tags.includes('vip'),
    ).length;
    const riskCount = customers.filter(
      (c) => c.autoSegment === 'risk' || c.tags.includes('risk') || c.noShowVisits > 0,
    ).length;
    const totalLtv = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    return {
      total: customers.length,
      vipCount,
      riskCount,
      totalLtv,
    };
  }, [customers]);

  const selectedCustomer: CustomerSummary | undefined = useMemo(
    () =>
      selectedPhone
        ? customers.find((c) => normalizeCustomerPhone(c.phone) === selectedPhone)
        : undefined,
    [customers, selectedPhone],
  );

  // Open specific customer drawer when jumped from Appointments tab
  useEffect(() => {
    if (!initialSelectedPhone?.phone) return;
    const norm = normalizeCustomerPhone(initialSelectedPhone.phone);
    if (norm) {
      setSelectedPhone(norm);
    }
  }, [initialSelectedPhone]);

  // Sync drawer draft when selected customer changes
  useEffect(() => {
    if (!selectedCustomer) return;
    setDraftName(selectedCustomer.displayNameOverride ?? '');
    setDraftBirthDate(selectedCustomer.birthDate);
    setDraftNotes(selectedCustomer.notes);
    setDraftTags(selectedCustomer.tags);
    setSavedNotice(false);
  }, [selectedCustomer?.phone, selectedCustomer?.updatedAt]);

  // Close drawer with Escape
  useEffect(() => {
    if (!selectedPhone) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPhone(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhone]);

  const toggleDraftTag = (tag: CustomerTag) => {
    setDraftTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
    setSavedNotice(false);
  };

  const saveWithLedger = (nextEntries: typeof selectedCustomer extends undefined ? never : NonNullable<typeof selectedCustomer>['ledgerEntries']) => {
    if (!selectedCustomer || !onSaveCustomerCrm) return;
    const clean = sanitizeCrmRecord({
      tenantId: tenant.id,
      phone: selectedCustomer.phone,
      name: draftName,
      tags: draftTags,
      notes: draftNotes,
      birthDate: draftBirthDate,
      ledgerEntries: nextEntries,
      updatedAt: new Date().toISOString(),
    });
    if (!clean.phone) return;
    onSaveCustomerCrm(clean);
    setSavedNotice(true);
  };

  const handleSaveProfile = () => {
    if (!selectedCustomer) return;
    saveWithLedger(selectedCustomer.ledgerEntries);
  };

  const handleCopyPhone = (phone: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(phone).catch(() => undefined);
    }
    setCopiedPhone(phone);
    window.setTimeout(() => setCopiedPhone((cur) => (cur === phone ? null : cur)), 1800);
  };

  const handleExportCsv = () => {
    const csv = buildCrmCsv(visibleCustomers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `customers-${tenant.slug}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderBadgeRow = (c: CustomerSummary) => {
    const displayTags = Array.from(new Set<CustomerTag>([c.autoSegment, ...c.tags])).slice(0, 3);
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {displayTags.map((tag) => {
          const meta = CUSTOMER_TAG_META[tag];
          return (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${meta.className}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
              {meta.label}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header without redundant outer wrapper */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            مشتریان و پرونده‌ها (CRM)
          </h1>
          <FieldInfoPopover
            title="مشتریان و پرونده‌ها (CRM)"
            description={`سوابق مراجعه، ارزش خرید، برچسب‌های رفتاری و یادداشت‌های خصوصی مشتریان «${tenant.name}».`}
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={visibleCustomers.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-700 dark:hover:border-blue-400 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>خروجی CSV</span>
        </button>
      </div>

      {/* Unified KPI summary strip (one kk-surface box with hairline dividers) */}
      <section
        aria-label="شاخص‌های کلیدی مشتریان"
        className="kk-surface rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200/80 dark:divide-slate-800 overflow-hidden"
      >
        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Users className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
            <span>کل مشتریان</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            {toPersianDigits(kpis.total)}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>ویژه (VIP)</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums">
            {toPersianDigits(kpis.vipCount)}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>نیازمند پیگیری</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-700 dark:text-rose-400 tabular-nums">
            {toPersianDigits(kpis.riskCount)}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Star className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>مجموع ارزش خرید</span>
          </div>
          <div className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums break-words leading-snug">
            {formatPersianPrice(kpis.totalLtv)}
          </div>
        </div>
      </section>

      {/* Main CRM Surface */}
      <section className="kk-surface rounded-2xl overflow-hidden">
        {/* Controls bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="جستجوی مشتری بر اساس نام، شماره یا یادداشت"
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-blue-400"
              />
            </div>

            <div className="sm:w-56 shrink-0">
              <SmartSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as CustomerSortKey)}
                title="مرتب‌سازی مشتریان"
                ariaLabel="مرتب‌سازی مشتریان"
                options={[
                  { value: 'recent', label: 'مرتب‌سازی: آخرین مراجعه' },
                  { value: 'spent', label: 'مرتب‌سازی: بیشترین خرید' },
                  { value: 'visits', label: 'مرتب‌سازی: بیشترین مراجعه' },
                  { value: 'risk', label: 'مرتب‌سازی: بیشترین عدم حضور / لغو' },
                ]}
              />
            </div>
          </div>

          {/* Filter strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key)}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Customer rows */}
        {visibleCustomers.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <UserRound className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {customers.length === 0
                ? 'هنوز مشتری ثبت‌شده‌ای وجود ندارد.'
                : 'مشتری مطابق این فیلتر پیدا نشد.'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              با ثبت اولین نوبت یا رزرو، پرونده هر مشتری به‌صورت خودکار اینجا ساخته می‌شود.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 min-w-[200px]">مشتری</th>
                    <th className="py-3 px-4 min-w-[140px]">بخش و برچسب</th>
                    <th className="py-3 px-4 whitespace-nowrap">مراجعات</th>
                    <th className="py-3 px-4 whitespace-nowrap">ارزش خرید</th>
                    <th className="py-3 px-4 whitespace-nowrap">آخرین مراجعه</th>
                    <th className="py-3 px-4 whitespace-nowrap">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleCustomers.map((c) => (
                    <tr
                      key={c.phone}
                      onClick={() => setSelectedPhone(normalizeCustomerPhone(c.phone))}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-teal-50 dark:bg-blue-950/50 text-teal-800 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {c.name.slice(0, 1)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                              {c.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono-num" dir="ltr">
                              {c.phone}
                            </div>
                            {c.notes && (
                              <div className="text-[11px] text-teal-700 dark:text-blue-400 max-w-[240px] mt-0.5 flex items-start gap-1">
                                <FileText className="w-3 h-3 shrink-0 mt-0.5" />
                                <span className="break-words leading-snug">{c.notes}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">{renderBadgeRow(c)}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {toPersianDigits(c.totalVisits)} مراجعه
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {toPersianDigits(c.completedVisits)} تکمیل
                          {c.noShowVisits > 0 && (
                            <span className="text-rose-600 dark:text-rose-400 font-semibold">
                              {' '}· {toPersianDigits(c.noShowVisits)} عدم حضور
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        <div>{formatPersianPrice(c.totalSpent)}</div>
                        {c.ledgerBalance !== 0 && (
                          <div className={`text-[10.5px] font-bold ${c.ledgerBalance < 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            {c.ledgerBalance < 0 ? `بدهکار ${formatPersianPrice(Math.abs(c.ledgerBalance))}` : `بستانکار ${formatPersianPrice(c.ledgerBalance)}`}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-slate-700 dark:text-slate-300">
                          {c.lastVisitDate ? formatJalaliDate(c.lastVisitDate) : '—'}
                        </div>
                        {c.favoriteServiceName && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words max-w-[180px] leading-snug">
                            {c.favoriteServiceName}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPhone(normalizeCustomerPhone(c.phone));
                          }}
                          className="text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          باز کردن پرونده ←
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked hairline list */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {visibleCustomers.map((c) => (
                <button
                  key={c.phone}
                  type="button"
                  onClick={() => setSelectedPhone(normalizeCustomerPhone(c.phone))}
                  className="w-full p-4 text-right space-y-2.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-teal-50 dark:bg-blue-950/50 text-teal-800 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                        {c.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num" dir="ltr">
                          {c.phone}
                        </div>
                      </div>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="text-xs font-black text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatPersianPrice(c.totalSpent)}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {toPersianDigits(c.totalVisits)} مراجعه
                        {c.ledgerBalance !== 0 && (
                          <span className={`font-bold ${c.ledgerBalance < 0 ? ' text-rose-700 dark:text-rose-400' : ' text-emerald-700 dark:text-emerald-400'}`}>
                            {' '}· {c.ledgerBalance < 0 ? `بدهکار ${formatPersianPrice(Math.abs(c.ledgerBalance))}` : `بستانکار ${formatPersianPrice(c.ledgerBalance)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {renderBadgeRow(c)}
                  {c.notes && (
                    <div className="text-[11px] text-teal-700 dark:text-blue-400 break-words leading-snug">
                      یادداشت: {c.notes}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Customer Profile Drawer Portal */}
      <MotionPortalModal
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedPhone(null)}
        role="dialog"
        variant="drawer-left"
        openSound="drawer-open"
        closeSound="drawer-close"
        ariaLabel={selectedCustomer ? `پرونده مشتری ${selectedCustomer.name}` : 'پرونده مشتری'}
        backdropClassName="kk-modal-backdrop fixed inset-0 z-[80] flex justify-start bg-slate-950/50 backdrop-blur-[2px]"
        panelClassName="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
      >
        {selectedCustomer ? (
          <>
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 font-black text-base flex items-center justify-center shrink-0">
                    {selectedCustomer.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-50 break-words leading-snug">
                      {selectedCustomer.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <a
                        href={`tel:${selectedCustomer.phone}`}
                        className="inline-flex items-center gap-1 text-teal-700 dark:text-blue-400 font-semibold font-mono-num hover:underline"
                        dir="ltr"
                      >
                        <Phone className="w-3 h-3" />
                        {selectedCustomer.phone}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(selectedCustomer.phone)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {copiedPhone === selectedCustomer.phone ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>کپی</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('drawer-close');
                    setSelectedPhone(null);
                  }}
                  aria-label="بستن پرونده مشتری"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800">
                {/* Summary Stats Strip */}
                <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200/70 dark:divide-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                  <div className="p-3 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">مراجعه</div>
                    <div className="text-sm font-black text-slate-900 dark:text-slate-50 tabular-nums">
                      {toPersianDigits(selectedCustomer.totalVisits)}
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">عدم حضور</div>
                    <div
                      className={`text-sm font-black tabular-nums ${
                        selectedCustomer.noShowVisits > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-900 dark:text-slate-50'
                      }`}
                    >
                      {toPersianDigits(selectedCustomer.noShowVisits)}
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">امتیاز</div>
                    <div className="text-sm font-black text-amber-600 dark:text-amber-400 tabular-nums">
                      {selectedCustomer.averageRating !== null
                        ? toPersianDigits(selectedCustomer.averageRating)
                        : '—'}
                    </div>
                  </div>
                  <div className="p-3 text-center">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">ارزش خرید</div>
                    <div className="text-[11px] font-black text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatPersianPrice(selectedCustomer.totalSpent)}
                    </div>
                  </div>
                </div>

                {/* Editable CRM Notes & Tags */}
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      اطلاعات و یادداشت داخلی
                    </h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      خصوصی (فقط مدیر)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="crm-name-override"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        نام ترجیحی مشتری (اختیاری)
                      </label>
                      <input
                        id="crm-name-override"
                        type="text"
                        value={draftName}
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          setSavedNotice(false);
                        }}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-blue-400"
                      />
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        اگر خالی باشد، نام آخرین نوبت نمایش داده می‌شود.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="crm-birthdate"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        تاریخ تولد / مناسبت
                      </label>
                      <input
                        id="crm-birthdate"
                        type="text"
                        value={draftBirthDate}
                        onChange={(e) => {
                          setDraftBirthDate(e.target.value);
                          setSavedNotice(false);
                        }}
                        className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-blue-400"
                      />
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        برای تبریک یا ارسال پیشنهادهای مناسبتی آینده.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        برچسب‌های دستی مشتری
                      </label>
                      <FieldInfoPopover
                        title="برچسب‌های دستی مشتری"
                        description="بخش‌بندی خودکار بر اساس سوابق مراجعه محاسبه می‌شود؛ از این فهرست می‌توانید برچسب‌های دلخواه نیز به پرونده مشتری اضافه کنید."
                      />
                    </div>
                    <SmartMultiSelect
                      values={draftTags}
                      onChange={(vals) => {
                        setDraftTags(vals as CustomerTag[]);
                        setSavedNotice(false);
                      }}
                      title="انتخاب برچسب‌های مشتری"
                      emptySummary="بدون برچسب دستی (بخش‌بندی خودکار)"
                      options={CUSTOMER_TAG_ORDER.map((tag) => ({
                        value: tag,
                        label: CUSTOMER_TAG_META[tag].label,
                        hint: CUSTOMER_TAG_META[tag].hint,
                      }))}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="crm-notes"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {noteMeta.label}
                    </label>
                    <textarea
                      id="crm-notes"
                      rows={4}
                      maxLength={800}
                      value={draftNotes}
                      onChange={(e) => {
                        setDraftNotes(e.target.value);
                        setSavedNotice(false);
                      }}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-teal-700 dark:focus:border-blue-400"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {noteMeta.helper}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      disabled={!onSaveCustomerCrm}
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      ذخیره پرونده مشتری
                    </button>
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        ذخیره شد
                      </span>
                    )}
                  </div>

                  <Suspense fallback={<div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />}>
                    <ServicePassportEditor
                      tenantId={tenant.id}
                      isMultiBranch={tenant.businessStructure === 'multi_branch' || Boolean(tenant.parentTenantId)}
                      vertical={vertical}
                      customerPhone={selectedCustomer.phone}
                      existingPassport={(() => {
                        const scopeId =
                          tenant.branchLinkStatus === 'approved' && tenant.parentTenantId
                            ? tenant.parentTenantId
                            : tenant.id;
                        const norm = normalizeCustomerPhone(selectedCustomer.phone);
                        return (
                          (servicePassports ?? []).find(
                            (p) =>
                              p.scopeTenantId === scopeId &&
                              normalizeCustomerPhone(p.customerPhone) === norm,
                          ) ?? null
                        );
                      })()}
                      onSavePassport={onSaveServicePassport}
                    />
                  </Suspense>
                  <Suspense fallback={<div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />}>
                    <CustomerLedgerBox
                      customerName={selectedCustomer.name}
                      ledgerBalance={selectedCustomer.ledgerBalance}
                      ledgerEntries={selectedCustomer.ledgerEntries}
                      onAddEntry={onSaveCustomerCrm ? (entry) => saveWithLedger([entry, ...selectedCustomer.ledgerEntries]) : undefined}
                      onRemoveEntry={onSaveCustomerCrm ? (entryId) => saveWithLedger(selectedCustomer.ledgerEntries.filter((x) => x.id !== entryId)) : undefined}
                    />
                  </Suspense>
                </div>

                {/* Booking History */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                      <span>تاریخچه مراجعات ({toPersianDigits(selectedCustomer.appointments.length)})</span>
                    </h3>
                    {selectedCustomer.favoriteServiceName && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 break-words text-left max-w-[200px] leading-snug">
                        پرتکرار: {selectedCustomer.favoriteServiceName}
                      </span>
                    )}
                  </div>

                  {selectedCustomer.appointments.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      هنوز نوبتی برای این شماره ثبت نشده است.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedCustomer.appointments.map((appt) => {
                        const sMeta = getAppointmentStatusMeta(appt.status);
                        return (
                          <div key={appt.id} className="py-3 space-y-1">
                            <div className="flex items-start justify-between gap-2 text-xs">
                              <div className="font-bold text-slate-900 dark:text-slate-100">
                                {appt.serviceName}
                              </div>
                              <span className={`font-semibold whitespace-nowrap ${sMeta.className}`}>
                                {sMeta.label}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                {formatJalaliDate(appt.date)} ·{' '}
                                <span className="font-mono-num" dir="ltr">
                                  {appt.startTime}–{appt.endTime}
                                </span>
                                {appt.resourceName ? ` · ${appt.resourceName}` : ''}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                                {formatPersianPrice(appt.price)}
                              </span>
                            </div>
                            {appt.note && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                توضیح مشتری: {appt.note}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Reviews linked to customer */}
                {selectedCustomer.reviews.length > 0 && (
                  <div className="p-5 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>نظرات ثبت‌شده ({toPersianDigits(selectedCustomer.reviews.length)})</span>
                    </h3>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedCustomer.reviews.map((rev) => (
                        <div key={rev.id} className="py-2.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 font-bold">
                            <span>امتیاز: {toPersianDigits(rev.rating)} از ۵</span>
                            <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              {formatJalaliDate(rev.createdAt.slice(0, 10))}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                            {rev.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
          </>
        ) : null}
      </MotionPortalModal>
    </div>
  );
}
