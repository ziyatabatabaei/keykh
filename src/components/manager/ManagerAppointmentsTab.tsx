import { lazy, memo, Suspense } from 'react';
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageSquare,
  Plus,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { InkStampBadge } from '@/src/components/ui/InkStampBadge';
import { SwipeActionRow, type SwipeActionItem } from '@/src/components/ui/SwipeActionRow';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import {
  formatJalaliDate,
  formatPersianPrice,
  generateAvailableSlots,
  getUpcomingDates,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta, getPaymentStatusMeta } from '@/src/lib/statusLabels';
import { downloadAppointmentIcs } from '@/src/lib/calendarExport';
import { getCategoryTerms } from '@/src/lib/terminology';
import type { Phase6ActionsApi } from '@/src/hooks/usePlatformGrowthActions';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';
import type {
  Appointment,
  AppointmentStatus,
  NotificationLog,
  Tenant,
  WalkInQueueEntry,
} from '@/src/types/contracts';

const WalkInLiveQueueCard = lazy(() =>
  import('@/src/components/growth/WalkInLiveQueueCard').then((m) => ({
    default: m.WalkInLiveQueueCard,
  })),
);

interface ManagerAppointmentsTabProps {
  activeTenant: Tenant;
  terms: ReturnType<typeof getCategoryTerms>;
  managerUnreadAlerts: NotificationLog[];
  unreadApptIds: Set<string>;
  tenantAppointments: Appointment[];
  filteredAppts: Appointment[];
  pagedAppts: Appointment[];
  apptSearch: string;
  setApptSearch: (val: string) => void;
  apptFilter: 'all' | AppointmentStatus;
  setApptFilter: (val: 'all' | AppointmentStatus) => void;
  apptDateFilter: string;
  setApptDateFilter: (val: string) => void;
  apptTimeframe: 'all' | 'unread' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'past';
  setApptTimeframe: (tf: 'all' | 'unread' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'past') => void;
  apptSort: 'newest' | 'soonest';
  setApptSort: (sort: 'newest' | 'soonest') => void;
  apptPage: number;
  setApptPage: (updater: number | ((p: number) => number)) => void;
  apptPageSize: number;
  pageStartIndex: number;
  safeApptPage: number;
  totalApptPages: number;
  canManageAppointments: boolean;
  canUseOfflineCalendar: boolean;
  canUseWalkInQueue?: boolean;
  hasManualBookingHandler: boolean;
  walkInQueue?: WalkInQueueEntry[];
  phase6Actions?: Phase6ActionsApi;
  onGoToPlans?: () => void;
  upcomingDates: ReturnType<typeof getUpcomingDates>;
  rescheduleTarget: Appointment | null;
  setRescheduleTarget: (appt: Appointment | null) => void;
  rescheduleDate: string;
  setRescheduleDate: (date: string) => void;
  rescheduleSlot: { startTime: string; endTime: string } | null;
  setRescheduleSlot: (slot: { startTime: string; endTime: string } | null) => void;
  rescheduleSlots: ReturnType<typeof generateAvailableSlots>;
  setManualBookingOpen: (open: boolean) => void;
  openApptDetailModal: (appt: Appointment) => void;
  setConfirmDialog: (state: ConfirmDialogState | null) => void;
  setCrmJumpPhone: (val: { phone: string; nonce: number }) => void;
  setTab: (tab: ManagerTab) => void;
  onUpdateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  onRescheduleAppointment?: (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }) => boolean;
}

export const ManagerAppointmentsTab = memo(function ManagerAppointmentsTab({
  activeTenant,
  terms,
  managerUnreadAlerts,
  unreadApptIds,
  tenantAppointments,
  filteredAppts,
  pagedAppts,
  apptSearch,
  setApptSearch,
  apptFilter,
  setApptFilter,
  apptDateFilter,
  setApptDateFilter,
  apptTimeframe,
  setApptTimeframe,
  apptSort,
  setApptSort,
  setApptPage,
  apptPageSize,
  pageStartIndex,
  safeApptPage,
  totalApptPages,
  canManageAppointments,
  canUseOfflineCalendar,
  canUseWalkInQueue = true,
  hasManualBookingHandler,
  walkInQueue = [],
  phase6Actions,
  onGoToPlans,
  upcomingDates,
  rescheduleTarget,
  setRescheduleTarget,
  rescheduleDate,
  setRescheduleDate,
  rescheduleSlot,
  setRescheduleSlot,
  rescheduleSlots,
  setManualBookingOpen,
  openApptDetailModal,
  setConfirmDialog,
  setCrmJumpPhone,
  setTab,
  onUpdateAppointmentStatus,
  onRescheduleAppointment,
}: ManagerAppointmentsTabProps) {
  return (
    <div className="space-y-3.5 kk-tab-panel-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50">
              مدیریت {terms.nounPlural} دریافتی
            </h1>
            {managerUnreadAlerts.length > 0 && (
              <span className="inline-flex items-center rounded-full bg-rose-600 text-white px-2 py-0.5 text-[11px] font-bold tabular-nums kk-badge-pop">
                {toPersianDigits(managerUnreadAlerts.length)} جدید
              </span>
            )}
          </div>
          <span className="md:hidden text-xs font-bold text-teal-700 dark:text-blue-400 tabular-nums whitespace-nowrap">
            {toPersianDigits(filteredAppts.length)} مورد
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={apptSearch}
                onChange={(e) => {
                  setApptSearch(e.target.value);
                  setApptPage(1);
                }}
                className="w-full min-h-[40px] sm:min-h-0 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pr-8 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
              />
            </div>
            {canManageAppointments && hasManualBookingHandler && (
              <button
                type="button"
                onClick={() => setManualBookingOpen(true)}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1 rounded-xl sm:rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 kk-press"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{terms.isCafeOrRestaurant ? 'رزرو دستی' : 'نوبت دستی'}</span>
              </button>
            )}
            {canManageAppointments && phase6Actions && (
              <button
                type="button"
                onClick={() => {
                  if (typeof document !== 'undefined') {
                    document
                      .getElementById('kk-walk-in-queue-section')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1 rounded-xl sm:rounded-lg border border-teal-600/35 dark:border-blue-400/35 bg-teal-50/75 dark:bg-blue-950/40 text-teal-800 dark:text-blue-300 px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 hover:bg-teal-100/80 dark:hover:bg-blue-950/60 transition-colors"
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span>صف زنده حضوری</span>
              </button>
            )}
          </div>

          {/* Desktop status select */}
          <div className="hidden md:block min-w-[145px]">
            <SmartSelect
              compact
              value={apptFilter}
              title="فیلتر وضعیت نوبت‌ها"
              onChange={(val) => {
                setApptFilter(val as 'all' | AppointmentStatus);
                setApptPage(1);
              }}
              options={[
                { value: 'all', label: 'همه وضعیت‌ها' },
                { value: 'pending', label: 'در انتظار تایید' },
                { value: 'confirmed', label: 'تایید شده' },
                { value: 'completed', label: 'تکمیل شده' },
                { value: 'no_show', label: 'عدم حضور (No-Show)' },
                { value: 'cancelled', label: 'لغو شده' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Timeframe + date picker + sort bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={`بازه زمانی ${terms.nounPlural}`}
          className="flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5"
        >
          {(
            [
              { key: 'all', label: 'همه زمان‌ها' },
              { key: 'unread', label: 'جدید / پیام‌دار' },
              { key: 'today', label: 'امروز' },
              { key: 'tomorrow', label: 'فردا' },
              { key: 'week', label: 'این هفته' },
              { key: 'upcoming', label: 'پیش‌رو' },
              { key: 'past', label: 'گذشته' },
            ] as const
          ).map((tf) => {
            const active = !apptDateFilter && apptTimeframe === tf.key;
            const isUnreadChip = tf.key === 'unread';
            return (
              <button
                key={tf.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setApptDateFilter('');
                  setApptTimeframe(tf.key);
                  setApptPage(1);
                }}
                className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? isUnreadChip
                      ? 'bg-rose-600 text-white border-transparent'
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-transparent'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-teal-600'
                }`}
              >
                <span>{tf.label}</span>
                {isUnreadChip && unreadApptIds.size > 0 && (
                  <span
                    className={`min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-black font-mono-num inline-flex items-center justify-center ${
                      active ? 'bg-white/25 text-white' : 'bg-rose-600 text-white kk-badge-pop'
                    }`}
                  >
                    {toPersianDigits(unreadApptIds.size)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <input
              type="date"
              aria-label="فیلتر بر اساس تاریخ دقیق"
              value={apptDateFilter}
              onChange={(e) => {
                setApptDateFilter(e.target.value);
                setApptPage(1);
              }}
              className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11.5px] text-slate-800 dark:text-slate-100 font-mono-num"
            />
            {apptDateFilter && (
              <button
                type="button"
                onClick={() => {
                  setApptDateFilter('');
                  setApptPage(1);
                }}
                aria-label="پاک کردن فیلتر تاریخ"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="min-w-[132px]">
            <SmartSelect
              compact
              ariaLabel="مرتب‌سازی نوبت‌ها"
              title="مرتب‌سازی نوبت‌ها"
              value={apptSort}
              onChange={(val) => {
                setApptSort(val as 'newest' | 'soonest');
                setApptPage(1);
              }}
              options={[
                { value: 'newest', label: 'جدیدترین ثبت' },
                { value: 'soonest', label: 'نزدیک‌ترین زمان' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Mobile 1-tap status filter bar with live counts */}
      <div
        role="tablist"
        aria-label={`فیلتر وضعیت ${terms.nounPlural}`}
        className="md:hidden flex items-center gap-1.5 overflow-x-auto kk-scrollbar-none pb-0.5"
      >
        {(
          [
            { key: 'all', label: 'همه' },
            { key: 'pending', label: 'در انتظار' },
            { key: 'confirmed', label: 'تاییدشده' },
            { key: 'completed', label: 'تکمیل‌شده' },
            { key: 'no_show', label: 'عدم حضور' },
            { key: 'cancelled', label: 'لغو‌شده' },
          ] as Array<{ key: 'all' | AppointmentStatus; label: string }>
        ).map((chip) => {
          const count =
            chip.key === 'all'
              ? tenantAppointments.length
              : tenantAppointments.filter((a) => a.status === chip.key).length;
          const active = apptFilter === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setApptFilter(chip.key);
                setApptPage(1);
              }}
              className={`min-h-[34px] shrink-0 rounded-xl border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-transparent'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`text-[10.5px] font-mono-num ${
                  active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {toPersianDigits(count)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="kk-surface rounded-2xl overflow-hidden">
        {filteredAppts.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {terms.noun}ی با این فیلتر وجود ندارد.
          </div>
        ) : (
          <>
            {/* Compact 2-line mobile rows */}
            <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 kk-stagger">
              {pagedAppts.map((appt) => {
                const sMeta = getAppointmentStatusMeta(appt.status);
                const isUnread = unreadApptIds.has(appt.id);
                const swipeActions: SwipeActionItem[] = [];
                if (canManageAppointments && (appt.status === 'pending' || appt.status === 'pending_payment')) {
                  swipeActions.push({
                    id: 'confirm',
                    label: 'تایید',
                    tone: 'emerald',
                    onAction: () => onUpdateAppointmentStatus(appt.id, 'confirmed'),
                  });
                }
                if (canManageAppointments && (appt.status === 'confirmed' || appt.status === 'pending')) {
                  swipeActions.push({
                    id: 'complete',
                    label: 'تکمیل',
                    tone: 'teal',
                    onAction: () => onUpdateAppointmentStatus(appt.id, 'completed'),
                  });
                }
                if (canManageAppointments && appt.status !== 'cancelled' && appt.status !== 'completed') {
                  swipeActions.push({
                    id: 'cancel',
                    label: 'لغو',
                    tone: 'rose',
                    onAction: () =>
                      setConfirmDialog({
                        title: 'تایید لغو نوبت',
                        message: `نوبت «${appt.trackingCode}» لغو شود؟`,
                        confirmLabel: 'لغو نوبت',
                        tone: 'danger',
                        onConfirm: () => onUpdateAppointmentStatus(appt.id, 'cancelled'),
                      }),
                  });
                }
                return (
                  <SwipeActionRow key={`mob-${appt.id}`} actions={swipeActions}>
                    <button
                      type="button"
                      onClick={() => openApptDetailModal(appt)}
                      className={`w-full text-right px-3.5 py-2.5 min-h-[62px] flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        isUnread
                          ? 'bg-rose-50/70 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isUnread && (
                              <span
                                aria-label="جدید"
                                className="inline-flex items-center rounded-md bg-rose-600 text-white px-1.5 py-0.5 text-[9.5px] font-extrabold shrink-0 kk-badge-pop"
                              >
                                جدید
                              </span>
                            )}
                            <span className="text-[13px] font-extrabold leading-snug text-slate-950 dark:text-slate-50 break-words">
                              {appt.customerName}
                            </span>
                          </div>
                          <InkStampBadge status={appt.status} label={sMeta.label} compact />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                          <span className="break-words">{appt.serviceName}</span>
                          <span className="font-mono-num whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-300 font-semibold">
                            {toPersianDigits(appt.startTime)} · {formatJalaliDate(appt.date)}
                          </span>
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    </button>
                  </SwipeActionRow>
                );
              })}
            </div>

            {/* Desktop table view */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[880px] text-sm text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 whitespace-nowrap">کد</th>
                    <th className="py-3 px-4 min-w-[160px]">مشتری</th>
                    <th className="py-3 px-4 min-w-[220px]">خدمت</th>
                    <th className="py-3 px-4 whitespace-nowrap min-w-[125px]">زمان</th>
                    <th className="py-3 px-4 whitespace-nowrap">پرداخت</th>
                    <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                    <th className="py-3 px-4 min-w-[200px]">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedAppts.map((appt) => {
                    const sMeta = getAppointmentStatusMeta(appt.status);
                    const pMeta = getPaymentStatusMeta(appt.paymentStatus);
                    const isUnread = unreadApptIds.has(appt.id);
                    const unitLabel = terms.isCafeOrRestaurant
                      ? 'میز'
                      : terms.isGameNet
                        ? 'سیستم'
                        : 'متخصص / فضا';
                    return (
                      <tr
                        key={appt.id}
                        className={
                          isUnread
                            ? 'bg-rose-50/50 dark:bg-rose-950/15 hover:bg-rose-50/80 dark:hover:bg-rose-950/25'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                        }
                      >
                        <td className="py-3 px-4 font-mono-num text-xs whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-rose-600 shrink-0 kk-badge-pop"
                                title="رزرو یا پیام جدید"
                              />
                            )}
                            <span>{appt.trackingCode}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 min-w-[160px]">
                          <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {appt.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num whitespace-nowrap">
                            {appt.customerPhone}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCrmJumpPhone({ phone: appt.customerPhone, nonce: Date.now() });
                              setTab('customers');
                            }}
                            className="mt-1 inline-block whitespace-nowrap text-[11px] font-semibold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            پرونده مشتری ←
                          </button>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 min-w-[220px] leading-5">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{appt.serviceName}</div>
                          {(appt.resourceName || appt.staffName) && (
                            <div className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                              {unitLabel}: {appt.resourceName || appt.staffName}
                            </div>
                          )}
                          {appt.note && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{appt.note}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap min-w-[125px]">
                          <div>{formatJalaliDate(appt.date)}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                            {appt.startTime} – {appt.endTime}
                          </div>
                        </td>
                        <td className={`py-3 px-4 text-xs whitespace-nowrap ${pMeta.className}`}>
                          <div>{pMeta.label}</div>
                          {appt.depositAmount !== undefined && appt.depositAmount > 0 && (appt.remainingAmount ?? 0) > 0 && (
                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              بیعانه: {formatPersianPrice(appt.depositAmount)} · باقی‌مانده: {formatPersianPrice(appt.remainingAmount ?? 0)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <InkStampBadge status={appt.status} label={sMeta.label} />
                        </td>
                        <td className="py-3 px-4 min-w-[200px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openApptDetailModal(appt)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap kk-press ${
                                isUnread
                                  ? 'border-rose-400 dark:border-rose-700 bg-rose-600 text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-teal-600'
                              }`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>جزئیات و پیام</span>
                            </button>
                            {canManageAppointments && (
                              <div className="min-w-[136px]">
                                <SmartSelect
                                  compact
                                  value={appt.status}
                                  title={`تغییر وضعیت ${terms.noun} ${appt.trackingCode}`}
                                  onChange={(val) => {
                                    const nextStatus = val as AppointmentStatus;
                                    const nextMeta = getAppointmentStatusMeta(nextStatus);
                                    setConfirmDialog({
                                      title: 'تایید تغییر وضعیت نوبت',
                                      message: `وضعیت نوبت «${appt.trackingCode}» به «${nextMeta.label}» تغییر کند؟`,
                                      confirmLabel: 'ثبت وضعیت جدید',
                                      tone: nextStatus === 'cancelled' ? 'danger' : 'default',
                                      onConfirm: () =>
                                        onUpdateAppointmentStatus(appt.id, nextStatus),
                                    });
                                  }}
                                  options={[
                                    { value: 'pending', label: 'در انتظار تایید' },
                                    { value: 'confirmed', label: 'تایید شده' },
                                    { value: 'completed', label: 'تکمیل شده' },
                                    { value: 'no_show', label: 'عدم حضور (No-Show)' },
                                    { value: 'cancelled', label: 'لغو شده' },
                                  ]}
                                />
                              </div>
                            )}
                            {canManageAppointments && onRescheduleAppointment && appt.status !== 'cancelled' && appt.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleTarget(appt);
                                  setRescheduleDate(
                                    upcomingDates.some((d) => d.iso === appt.date)
                                      ? appt.date
                                      : upcomingDates[0]?.iso ?? appt.date,
                                  );
                                  setRescheduleSlot(null);
                                }}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                              >
                                جابجایی ساعت
                              </button>
                            )}
                            {canUseOfflineCalendar && appt.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadAppointmentIcs({
                                    appointment: appt,
                                    tenant: activeTenant,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                <span>تقویم (.ics)</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination bar */}
            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600 dark:text-slate-300">
              <span className="tabular-nums">
                نمایش {toPersianDigits(pageStartIndex + 1)} تا{' '}
                {toPersianDigits(Math.min(pageStartIndex + apptPageSize, filteredAppts.length))}{' '}
                از {toPersianDigits(filteredAppts.length)} مورد
              </span>
              {totalApptPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeApptPage <= 1}
                    onClick={() => setApptPage((p) => Math.max(1, p - 1))}
                    className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span>قبلی</span>
                  </button>
                  <span className="px-2 font-bold tabular-nums">
                    صفحه {toPersianDigits(safeApptPage)} از {toPersianDigits(totalApptPages)}
                  </span>
                  <button
                    type="button"
                    disabled={safeApptPage >= totalApptPages}
                    onClick={() => setApptPage((p) => Math.min(totalApptPages, p + 1))}
                    className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>بعدی</span>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {rescheduleTarget && onRescheduleAppointment && (
        <div className="kk-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                جابجایی زمان نوبت {rescheduleTarget.trackingCode} · {rescheduleTarget.customerName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {rescheduleTarget.serviceName} ({toPersianDigits(rescheduleTarget.durationMinutes)} دقیقه)
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setRescheduleTarget(null);
                setRescheduleSlot(null);
              }}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              بستن
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {upcomingDates.map((d) => (
              <button
                key={d.iso}
                type="button"
                onClick={() => {
                  setRescheduleDate(d.iso);
                  setRescheduleSlot(null);
                }}
                className={`flex flex-col items-center rounded-xl border px-3 py-1.5 min-w-[70px] shrink-0 text-xs cursor-pointer ${
                  rescheduleDate === d.iso
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px]">{d.weekdayLabel}</span>
                <span className="tabular-nums">{d.shortDateLabel}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {rescheduleSlots
              .filter((s) => s.available)
              .map((slot) => (
                <button
                  key={slot.startTime}
                  type="button"
                  onClick={() =>
                    setRescheduleSlot({ startTime: slot.startTime, endTime: slot.endTime })
                  }
                  className={`rounded-lg border py-2 text-xs font-mono-num font-semibold cursor-pointer ${
                    rescheduleSlot?.startTime === slot.startTime
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {slot.startTime}
                </button>
              ))}
          </div>

          <button
            type="button"
            disabled={!rescheduleSlot}
            onClick={() => {
              if (!rescheduleSlot) return;
              const ok = onRescheduleAppointment({
                appointmentId: rescheduleTarget.id,
                date: rescheduleDate,
                startTime: rescheduleSlot.startTime,
                endTime: rescheduleSlot.endTime,
                resourceId: rescheduleTarget.resourceId,
                resourceName: rescheduleTarget.resourceName,
              });
              if (ok) {
                setRescheduleTarget(null);
                setRescheduleSlot(null);
              }
            }}
            className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-45 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
          >
            ذخیره زمان جدید
          </button>
        </div>
      )}

      {canManageAppointments && phase6Actions && (
        <div id="kk-walk-in-queue-section" className="scroll-mt-32 pt-2">
          {canUseWalkInQueue ? (
            <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
              <WalkInLiveQueueCard
                tenant={activeTenant}
                queueEntries={walkInQueue}
                phase6Actions={phase6Actions}
              />
            </Suspense>
          ) : (
            <section className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>صف زنده حضوری (Walk-In) در پلن فعلی قفل است</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                  برای صدور شماره نوبت دیجیتال حضوری، فراخوانی نفر بعدی و لینک زنده صف، پلن اشتراک خود را ارتقا دهید.
                </p>
              </div>
              {onGoToPlans && (
                <button
                  type="button"
                  onClick={onGoToPlans}
                  className="min-h-[38px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  مشاهده و ارتقای پلن
                </button>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
});
