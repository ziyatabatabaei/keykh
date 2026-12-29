import { memo } from 'react';
import {
  Bell,
  CalendarPlus,
  Check,
  ChevronLeft,
  Clock,
  LifeBuoy,
  Lock,
  Phone,
  Plus,
  QrCode,
  X,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { Time24Select } from '@/src/components/ui/Time24Select';
import {
  AnimatedProgressBar,
  RollingNumberTicker,
} from '@/src/components/ui/DataMotionPrimitives';
import {
  canUserAccessManagerTab,
  formatLimitValue,
  getPlanUsage,
  hasFeature,
} from '@/src/lib/access';
import {
  formatJalaliDate,
  getIranDayIndex,
  toPersianDigits,
} from '@/src/lib/booking';
import { getAppointmentStatusMeta } from '@/src/lib/statusLabels';
import { getCategoryTerms } from '@/src/lib/terminology';
import { playUiSound } from '@/src/lib/soundEffects';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';
import type {
  Appointment,
  BookingResource,
  DateScheduleOverride,
  KeyKhalieDatabase,
  NotificationLog,
  Tenant,
  User,
  WorkingDay,
} from '@/src/types/contracts';

interface ManagerOverviewTabProps {
  db: KeyKhalieDatabase;
  currentUser: User | null;
  activeTenant: Tenant;
  usage: ReturnType<typeof getPlanUsage>;
  terms: ReturnType<typeof getCategoryTerms>;
  tenantResources: BookingResource[];
  tenantAppointments: Appointment[];
  todayAppointments: Appointment[];
  todayIso: string;
  todayBookingsCount: number;
  confirmedCount: number;
  demoRevenue: number;
  openTicketsCount: number;
  tenantTicketsCount: number;
  spacesTabLabel: string;
  servicesTabLabel: string;
  managerUnreadAlerts: NotificationLog[];
  unreadApptIds: Set<string>;
  canEditCatalog: boolean;
  canManageAppointments: boolean;
  canSeeAnalytics: boolean;
  canUseQrPoster: boolean;
  canUseOfflineCalendar: boolean;
  hasManualBookingHandler: boolean;
  todayQuickStart: string;
  todayQuickEnd: string;
  setTodayQuickStart: (val: string) => void;
  setTodayQuickEnd: (val: string) => void;
  setDateOverridesDraft: (overrides: Record<string, DateScheduleOverride>) => void;
  setTab: (tab: ManagerTab) => void;
  setApptFilter: (val: 'all' | Appointment['status']) => void;
  setApptDateFilter: (val: string) => void;
  setApptSearch: (val: string) => void;
  setApptPage: (page: number) => void;
  setApptTimeframe: (tf: 'all' | 'unread' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'past') => void;
  setManualBookingOpen: (open: boolean) => void;
  openApptDetailModal: (appt: Appointment) => void;
  onGoToPlans: () => void;
  onUpdateWorkingDays: (
    tenantId: string,
    workingDays: WorkingDay[],
    slotIntervalMinutes: number,
    extras?: {
      bufferMinutes?: number;
      holidayDates?: string[];
      dateOverrides?: Record<string, DateScheduleOverride>;
      bookingWindowDays?: number;
    },
  ) => void;
  onMarkNotificationsRead?: (filter: {
    role: 'manager' | 'customer';
    tenantId?: string;
  }) => void;
}

export const ManagerOverviewTab = memo(function ManagerOverviewTab({
  db,
  currentUser,
  activeTenant,
  usage,
  terms,
  tenantResources,
  tenantAppointments,
  todayAppointments,
  todayIso,
  todayBookingsCount,
  confirmedCount,
  demoRevenue,
  openTicketsCount,
  tenantTicketsCount,
  spacesTabLabel,
  servicesTabLabel,
  managerUnreadAlerts,
  unreadApptIds,
  canEditCatalog,
  canManageAppointments,
  canSeeAnalytics,
  canUseQrPoster,
  canUseOfflineCalendar,
  hasManualBookingHandler,
  todayQuickStart,
  todayQuickEnd,
  setTodayQuickStart,
  setTodayQuickEnd,
  setDateOverridesDraft,
  setTab,
  setApptFilter,
  setApptDateFilter,
  setApptSearch,
  setApptPage,
  setApptTimeframe,
  setManualBookingOpen,
  openApptDetailModal,
  onGoToPlans,
  onUpdateWorkingDays,
  onMarkNotificationsRead,
}: ManagerOverviewTabProps) {
  const todayOverride = activeTenant.dateOverrides?.[todayIso];
  const todayWeekdayRule = activeTenant.workingDays.find(
    (d) => d.dayIndex === getIranDayIndex(todayIso),
  );
  const isTodayHoliday = activeTenant.holidayDates?.includes(todayIso);
  const isTodayOpen = todayOverride
    ? todayOverride.isOpen
    : !isTodayHoliday && Boolean(todayWeekdayRule?.isOpen);
  const effectiveStart =
    todayOverride?.startTime ?? todayWeekdayRule?.startTime ?? todayQuickStart;
  const effectiveEnd =
    todayOverride?.endTime ?? todayWeekdayRule?.endTime ?? todayQuickEnd;

  const applyTodayOverride = (nextOpen: boolean, nextStart: string, nextEnd: string) => {
    const nextOverrides = {
      ...(activeTenant.dateOverrides ?? {}),
      [todayIso]: {
        isOpen: nextOpen,
        startTime: nextStart,
        endTime: nextEnd,
        note: nextOpen ? 'ساعت کاری تنظیم‌شده برای امروز' : 'تعطیلی ثبت‌شده برای امروز',
      },
    };
    setDateOverridesDraft(nextOverrides);
    onUpdateWorkingDays(
      activeTenant.id,
      activeTenant.workingDays,
      activeTenant.slotIntervalMinutes,
      {
        bufferMinutes: activeTenant.bufferMinutes,
        holidayDates: activeTenant.holidayDates,
        dateOverrides: nextOverrides,
        bookingWindowDays: activeTenant.bookingWindowDays,
      },
    );
  };

  return (
    <div className="space-y-6 kk-tab-panel-enter">
      {/* Header row without extra wrapper box */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            خلاصه عملکرد «{activeTenant.name}»
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            پلن فعلی: {usage.plan?.name} · {toPersianDigits(tenantResources.filter((r) => r.isActive).length)}{' '}
            {terms.isCafeOrRestaurant ? 'میز فعال' : terms.isGameNet ? 'سیستم/کنسول فعال' : 'متخصص / فضای فعال'} ·{' '}
            {toPersianDigits(openTicketsCount)} تیکت باز
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('spaces')}
            className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            مدیریت {spacesTabLabel}
          </button>
          <button
            type="button"
            onClick={onGoToPlans}
            className="min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            ارتقای پلن
          </button>
        </div>
      </div>

      {managerUnreadAlerts.length > 0 && (
        <div className="rounded-2xl border border-rose-300/80 dark:border-rose-800/70 bg-rose-50/85 dark:bg-rose-950/35 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 kk-heading-enter">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <span className="mt-0.5 w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 kk-badge-pop">
              <Bell className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-rose-900 dark:text-rose-100">
                {toPersianDigits(managerUnreadAlerts.length)} {terms.noun} یا تغییر جدید برای بررسی دارید
              </div>
              <p className="text-[11.5px] leading-5 text-rose-800/90 dark:text-rose-200/90 break-words">
                {managerUnreadAlerts[0]?.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setApptFilter('all');
                setApptDateFilter('');
                setApptSearch('');
                setApptPage(1);
                if (unreadApptIds.size === 1) {
                  const onlyId = Array.from(unreadApptIds)[0];
                  const target = tenantAppointments.find((a) => a.id === onlyId);
                  setApptTimeframe('all');
                  setTab('appointments');
                  if (target) openApptDetailModal(target);
                } else {
                  setApptTimeframe('unread');
                  setTab('appointments');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap kk-press"
            >
              {unreadApptIds.size === 1 ? 'مشاهده جزئیات و پیام' : 'نمایش موارد جدید'}
            </button>
            {onMarkNotificationsRead && (
              <button
                type="button"
                onClick={() =>
                  onMarkNotificationsRead({ role: 'manager', tenantId: activeTenant.id })
                }
                className="min-h-[36px] rounded-xl border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer whitespace-nowrap"
              >
                خوانده شد
              </button>
            )}
          </div>
        </div>
      )}

      {/* Today Quick Command Bar — fast daily operations */}
      <section
        id="kk-manager-quick-today"
        aria-label="مدیریت سریع امروز"
        className="kk-surface rounded-2xl p-3.5 sm:p-5 space-y-3 scroll-mt-36 lg:scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
              <h2 className="text-[13.5px] sm:text-base font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                مدیریت سریع امروز ({formatJalaliDate(todayIso)})
              </h2>
            </div>
            <p className="text-[11.5px] sm:text-xs text-slate-600 dark:text-slate-300">
              <span
                className={`font-bold ${
                  isTodayOpen
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isTodayOpen
                  ? `باز (${toPersianDigits(effectiveStart)} تا ${toPersianDigits(effectiveEnd)})`
                  : 'امروز تعطیل است'}
              </span>
              <span className="mx-1.5 text-slate-500 dark:text-slate-400">·</span>
              <span className="tabular-nums font-semibold">
                {toPersianDigits(todayBookingsCount)} {terms.noun} امروز
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            {canEditCatalog && (
              <button
                type="button"
                onClick={() => applyTodayOverride(!isTodayOpen, todayQuickStart, todayQuickEnd)}
                className={`kk-press min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap text-center ${
                  isTodayOpen
                    ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                    : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {isTodayOpen ? 'تعطیل کردن امروز' : 'باز کردن امروز'}
              </button>
            )}
            {canUserAccessManagerTab(db, currentUser, activeTenant.id, 'hours') && (
              <button
                type="button"
                onClick={() => setTab('hours')}
                className="kk-press min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 cursor-pointer whitespace-nowrap text-center"
              >
                تنظیم کل هفته
              </button>
            )}
            {canManageAppointments && hasManualBookingHandler && (
              <button
                type="button"
                onClick={() => setManualBookingOpen(true)}
                className="kk-press col-span-2 sm:col-span-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>ثبت نوبت دستی برای مشتری</span>
              </button>
            )}
          </div>
        </div>

        {isTodayOpen && canEditCatalog && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3 text-xs">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                ساعت شروع امروز
              </label>
              <Time24Select
                ariaLabel="ساعت شروع امروز"
                value={todayQuickStart}
                onChange={setTodayQuickStart}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                ساعت پایان امروز
              </label>
              <Time24Select
                ariaLabel="ساعت پایان امروز"
                value={todayQuickEnd}
                onChange={setTodayQuickEnd}
              />
            </div>
            <button
              type="button"
              onClick={() => applyTodayOverride(true, todayQuickStart, todayQuickEnd)}
              className="min-h-[36px] rounded-lg border border-teal-700/40 dark:border-blue-400/40 bg-teal-50 dark:bg-blue-950/35 px-3.5 py-1.5 text-xs font-bold text-teal-800 dark:text-blue-200 hover:bg-teal-100 dark:hover:bg-blue-950/55 cursor-pointer whitespace-nowrap"
            >
              ذخیره ساعت امروز
            </button>
          </div>
        )}
      </section>

      {/* Single Unified KPI Strip — zero nested cards */}
      <section className="kk-surface rounded-2xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800">
        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            setTab('appointments');
          }}
          className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 border-l lg:border-l-0 border-slate-200 dark:border-slate-800"
        >
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            {terms.nounPlural} امروز
          </div>
          <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            <RollingNumberTicker value={todayBookingsCount} playAudio soundPan={0.3} />
          </div>
          <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
            مشاهده تقویم ←
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            setTab('appointments');
          }}
          className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1"
        >
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            تایید و تکمیل‌شده
          </div>
          <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            <RollingNumberTicker value={confirmedCount} soundPan={0.1} />
          </div>
          <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
            مدیریت {terms.nounPlural} ←
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            setTab('spaces');
          }}
          className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 border-l lg:border-l-0 border-slate-200 dark:border-slate-800"
        >
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            {spacesTabLabel}
          </div>
          <div className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 tabular-nums">
            <RollingNumberTicker
              value={tenantResources.filter((r) => r.isActive).length}
              soundPan={-0.1}
            />
          </div>
          <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
            تنظیم ظرفیت و قیمت ←
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            if (canSeeAnalytics) setTab('appointments');
            else onGoToPlans();
          }}
          className="p-3.5 sm:p-5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer space-y-1 min-w-0"
        >
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            درآمد ثبت‌شده
          </div>
          {canSeeAnalytics ? (
            <>
              <div className="pt-0.5 flex flex-wrap items-baseline gap-x-1 text-teal-700 dark:text-emerald-400 leading-tight">
                <RollingNumberTicker
                  value={demoRevenue}
                  formatter={(n) => toPersianDigits(Math.round(n).toLocaleString('en-US'))}
                  soundPan={-0.3}
                  className="text-base sm:text-xl font-black"
                />
                <span className="text-[10.5px] sm:text-xs font-bold opacity-90">
                  تومان
                </span>
              </div>
              <div className="text-[11px] font-semibold text-teal-700 dark:text-blue-400">
                جزئیات {terms.nounPlural} ←
              </div>
            </>
          ) : (
            <div className="pt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Lock className="w-3.5 h-3.5" />
              <span>نیازمند ارتقای پلن</span>
            </div>
          )}
        </button>
      </section>

      {/* Today's Schedule Snapshot */}
      <section
        id="kk-manager-today"
        className="kk-surface rounded-2xl overflow-hidden scroll-mt-36 lg:scroll-mt-24"
      >
        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              برنامه امروز ({formatJalaliDate(todayIso)})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {todayAppointments.length > 0
                ? `${toPersianDigits(todayAppointments.length)} ${terms.noun} فعال برای امروز ثبت شده است.`
                : `امروز هنوز ${terms.noun} فعالی ثبت نشده است.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTab('appointments')}
            className="self-start sm:self-center shrink-0 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            مشاهده لیست کامل {terms.nounPlural} ←
          </button>
        </div>

        {todayAppointments.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {todayAppointments.slice(0, 6).map((appt) => {
              const sMeta = getAppointmentStatusMeta(appt.status);
              return (
                <div
                  key={`today-${appt.id}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => openApptDetailModal(appt)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openApptDetailModal(appt);
                    }
                  }}
                  aria-label={`مشاهده جزئیات ${terms.noun} ${appt.customerName} ساعت ${appt.startTime}`}
                  className="px-4 sm:px-6 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs hover:bg-slate-50/90 dark:hover:bg-slate-800/55 active:bg-slate-100 dark:active:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="font-mono-num font-bold text-teal-800 dark:text-blue-300 bg-teal-50 dark:bg-blue-950/50 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
                      {appt.startTime} – {appt.endTime}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold leading-snug text-slate-900 dark:text-slate-100 break-words">
                        {appt.customerName} · {appt.serviceName}
                      </div>
                      {(appt.resourceName || appt.staffName) && (
                        <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                          {terms.isCafeOrRestaurant ? 'میز' : terms.isGameNet ? 'سیستم' : 'متخصص / فضا'}: {appt.resourceName || appt.staffName}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {appt.customerPhone && (
                      <a
                        href={`tel:${appt.customerPhone}`}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`تماس با ${appt.customerName}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-blue-300 flex items-center justify-center hover:border-teal-600 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <span className={`font-bold whitespace-nowrap ${sMeta.className}`}>
                      {sMeta.label}
                    </span>
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-5 sm:px-6 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            با ثبت دستی یا رزرو آنلاین جدید، برنامه امروز بلافاصله اینجا نمایش داده می‌شود.
          </div>
        )}
      </section>

      {/* Unified Plan Quota + Quick Actions Surface */}
      <section className="kk-surface rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  مصرف سهمیه پلن «{usage.plan?.name}»
                </h2>
                <FieldInfoPopover
                  title="مصرف سهمیه پلن"
                  description="سقف‌ها مستقیماً از تنظیمات پلن در پنل مدیریت خوانده می‌شوند."
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                label: servicesTabLabel,
                used: usage.servicesUsed,
                max: usage.limits.maxServices,
              },
              {
                label: 'تصاویر گالری',
                used: usage.galleryUsed,
                max: usage.limits.maxGalleryItems,
              },
              {
                label: `${terms.nounPlural} ماه جاری`,
                used: usage.monthlyBookingsUsed,
                max: usage.limits.maxMonthlyBookings,
              },
            ].map((q, idx) => {
              const pct =
                q.max === -1
                  ? 18
                  : Math.min(100, Math.round((q.used / Math.max(1, q.max)) * 100));
              const isFull = q.max !== -1 && q.used >= q.max;
              return (
                <div key={q.label} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {q.label}
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        isFull
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {toPersianDigits(q.used)} از {formatLimitValue(q.max)}
                    </span>
                  </div>
                  <AnimatedProgressBar
                    percent={pct}
                    delay={idx * 0.06}
                    pan={idx === 0 ? 0.25 : idx === 2 ? -0.25 : 0}
                    playSoundOnUpdate
                    trackClassName="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                    barClassName={`rounded-full ${
                      isFull ? 'bg-rose-500' : 'bg-teal-700 dark:bg-blue-500'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Hairline Quick Navigation Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-x-reverse divide-slate-200 dark:divide-slate-800">
          <button
            type="button"
            onClick={() => setTab('qr')}
            className="p-4 sm:px-6 text-right flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <QrCode className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                  کد QR و پوستر میز پذیرش
                </div>
                <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                  {canUseQrPoster
                    ? 'آماده دانلود PNG/SVG و چاپ'
                    : 'نیازمند ارتقا به پلن حرفه‌ای'}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-teal-700 dark:text-blue-400 shrink-0">
              {canUseQrPoster ? 'باز کردن ←' : 'ارتقا ←'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => (canUseOfflineCalendar ? setTab('appointments') : onGoToPlans())}
            className="p-4 sm:px-6 text-right flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CalendarPlus className="w-5 h-5 text-teal-700 dark:text-blue-400 shrink-0" />
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-50 break-words">
                  خروجی آفلاین تقویم (.ics)
                </div>
                <div className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 break-words">
                  {canUseOfflineCalendar
                    ? 'فعال برای مشتریان و پنل مدیر'
                    : 'نیازمند ارتقا به پلن حرفه‌ای'}
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-teal-700 dark:text-blue-400 shrink-0">
              {canUseOfflineCalendar ? 'مشاهده ←' : 'ارتقا ←'}
            </span>
          </button>
        </div>

        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="flex items-center gap-2.5 flex-1 min-w-0 text-xs text-slate-600 dark:text-slate-300">
            <LifeBuoy className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
            <span className="min-w-0">
              سوالی درباره چیدمان، پلن یا امکانات پلتفرم دارید؟ مستقیم تیکت پشتیبانی ثبت کنید.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className="self-start sm:self-center shrink-0 text-xs font-bold text-teal-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            ارسال تیکت پشتیبانی ({toPersianDigits(tenantTicketsCount)}) ←
          </button>
        </div>
      </section>

      {/* Feature Checklist in one calm surface */}
      <section className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
          امکانات فعال روی این کسب‌وکار
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y sm:divide-y-0 divide-slate-100 dark:divide-slate-800">
          {db.featureCatalog.map((feat) => {
            const enabled = hasFeature(db, activeTenant, feat.key);
            return (
              <div
                key={feat.key}
                className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 text-xs"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {feat.name}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                    enabled
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {enabled ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  {enabled ? 'فعال' : 'غیرفعال'}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
});
