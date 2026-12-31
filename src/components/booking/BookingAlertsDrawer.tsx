import { useMemo } from 'react';
import {
  BadgeCheck,
  Bell,
  Building2,
  CalendarCheck,
  CheckCheck,
  ChevronLeft,
  Globe,
  LifeBuoy,
  MessageSquare,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Appointment, NotificationLog, Tenant } from '@/src/types/contracts';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface BookingAlertsDrawerProps {
  isOpen: boolean;
  role: 'manager' | 'customer' | 'admin';
  alerts: NotificationLog[];
  appointments: Appointment[];
  tenants: Tenant[];
  onClose: () => void;
  onSelectAlert: (alert: NotificationLog) => void;
  onMarkAllRead: () => void;
  onViewAll: () => void;
}

function getAlertMeta(type: NotificationLog['type'], role: 'manager' | 'customer' | 'admin') {
  switch (type) {
    case 'customer_message':
      return {
        label: 'پیام جدید از مشتری',
        tone: 'text-emerald-700 dark:text-emerald-400',
        icon: <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      };
    case 'manager_message':
      return {
        label: 'پیام از مدیر کسب‌وکار',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <MessageSquare className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'new_booking':
      return {
        label: 'رزرو آنلاین جدید',
        tone: 'text-rose-700 dark:text-rose-400',
        icon: <Sparkles className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
      };
    case 'booking_confirmed':
      return {
        label: role === 'customer' ? 'ثبت و تایید رزرو' : 'تایید رزرو',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <CalendarCheck className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'review_added':
      return {
        label: 'ثبت نظر و امتیاز جدید',
        tone: 'text-amber-700 dark:text-amber-400',
        icon: <Star className="w-4 h-4 text-amber-500 fill-amber-400" />,
      };
    case 'ticket_created':
      return {
        label: 'تیکت پشتیبانی جدید',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <LifeBuoy className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'ticket_replied':
      return {
        label: 'پاسخ یا تغییر وضعیت تیکت',
        tone: 'text-emerald-700 dark:text-emerald-400',
        icon: <LifeBuoy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      };
    case 'wallet_updated':
      return {
        label: 'به‌روزرسانی کیف پول',
        tone: 'text-emerald-700 dark:text-emerald-400',
        icon: <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      };
    case 'waitlist_opened':
      return {
        label: 'آزاد شدن ساعت لیست انتظار',
        tone: 'text-amber-700 dark:text-amber-400',
        icon: <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      };
    case 'branch_event':
      return {
        label: 'رویداد شعبه و برند',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <Building2 className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'domain_event':
      return {
        label: 'وضعیت دامنه اختصاصی',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <Globe className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'team_event':
      return {
        label: 'تغییرات تیم و دسترسی',
        tone: 'text-slate-700 dark:text-slate-300',
        icon: <Users className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
      };
    case 'tenant_registered':
      return {
        label: 'ثبت کسب‌وکار جدید',
        tone: 'text-emerald-700 dark:text-emerald-400',
        icon: <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      };
    case 'loyalty_event':
      return {
        label: 'امتیاز و باشگاه وفاداری',
        tone: 'text-amber-700 dark:text-amber-400',
        icon: <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      };
    case 'system_alert':
      return {
        label: 'اعلان سیستمی',
        tone: 'text-teal-700 dark:text-blue-400',
        icon: <BadgeCheck className="w-4 h-4 text-teal-700 dark:text-blue-400" />,
      };
    case 'status_changed':
    default:
      return {
        label: 'تغییر وضعیت رزرو',
        tone: 'text-amber-700 dark:text-amber-400',
        icon: <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      };
  }
}

export function BookingAlertsDrawer({
  isOpen,
  role,
  alerts,
  appointments,
  tenants,
  onClose,
  onSelectAlert,
  onMarkAllRead,
  onViewAll,
}: BookingAlertsDrawerProps) {
  const sortedAlerts = useMemo(
    () => (isOpen ? [...alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []),
    [alerts, isOpen],
  );

  const appointmentsById = useMemo(
    () => new Map(appointments.map((a) => [a.id, a])),
    [appointments],
  );

  const tenantsById = useMemo(
    () => new Map(tenants.map((t) => [t.id, t])),
    [tenants],
  );

  return (
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      variant="sheet"
      openSound="notification"
      closeSound="drawer-close"
      ariaLabel="مرکز اعلان‌های پلتفرم"
      backdropClassName="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-none sm:backdrop-blur-xs"
      panelClassName="w-full sm:max-w-md max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold leading-snug text-slate-950 dark:text-slate-50 break-words">
              مرکز اعلان‌ها و رویدادها
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {sortedAlerts.length > 0
                ? `${toPersianDigits(sortedAlerts.length)} اعلان خوانده‌نشده — روی هر مورد بزنید تا بخش مربوطه باز شود`
                : 'همه اعلان‌ها بررسی شده‌اند'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playUiSound('drawer-close');
            onClose();
          }}
          aria-label="بستن اعلان‌ها"
          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable alert items */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {sortedAlerts.length === 0 ? (
          <div className="py-10 px-6 text-center space-y-2">
            <CheckCheck className="w-9 h-9 mx-auto text-emerald-600 dark:text-emerald-400 opacity-85" />
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              اعلان جدیدی ندارید
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {role === 'admin'
                ? 'ثبت کسب‌وکار جدید، تیکت، درخواست شعبه و دامنه اختصاصی اینجا اطلاع‌رسانی می‌شوند.'
                : role === 'manager'
                  ? 'رزرو جدید، نظر مشتری، پاسخ تیکت، وضعیت دامنه، شعب و پیام‌ها اینجا نمایش داده می‌شوند.'
                  : 'وضعیت رزروها، لیست انتظار، کیف پول، وفاداری و پیام‌ها اینجا اطلاع‌رسانی می‌شوند.'}
            </p>
          </div>
        ) : (
          sortedAlerts.map((alert) => {
            const appt = alert.appointmentId ? appointmentsById.get(alert.appointmentId) : undefined;
            const tenant = alert.tenantId ? tenantsById.get(alert.tenantId) : undefined;
            const meta = getAlertMeta(alert.type, role);
            const title =
              role === 'admin'
                ? tenant?.name || alert.recipientName || 'مدیریت پلتفرم'
                : role === 'manager'
                  ? appt?.customerName || tenant?.name || alert.recipientName || 'اعلان جدید'
                  : tenant?.name || 'کی خالیه';

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => onSelectAlert(alert)}
                className="w-full text-right px-4 sm:px-5 py-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              >
                <span className="mt-0.5 w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-extrabold ${meta.tone}`}>
                      {meta.label}
                    </span>
                    <span className="text-[10.5px] font-mono-num text-slate-400 shrink-0">
                      {alert.createdAt.slice(11, 16) || alert.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="text-[13px] font-extrabold text-slate-900 dark:text-slate-50 break-words leading-snug">
                    {title}
                    {appt?.trackingCode ? (
                      <span className="mr-1.5 text-[10.5px] font-mono-num font-semibold text-slate-400">
                        {appt.trackingCode}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 break-words leading-5">
                    {alert.message}
                  </p>
                  {appt && (
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                      {appt.serviceName} · {formatJalaliDate(appt.date)} ساعت{' '}
                      <span className="font-mono-num">{toPersianDigits(appt.startTime)}</span>
                    </div>
                  )}
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-400 mt-3 shrink-0" aria-hidden="true" />
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onViewAll}
          className="flex-1 min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer kk-press"
        >
          {role === 'admin'
            ? 'رفتن به پنل مدیریت پلتفرم'
            : role === 'manager'
              ? 'رفتن به پیشخوان کسب‌وکار'
              : 'مشاهده پنل کاربری من'}
        </button>
        {sortedAlerts.length > 0 && (
          <button
            type="button"
            onClick={() => {
              playUiSound('tap');
              onMarkAllRead();
            }}
            className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap"
          >
            همه خوانده شد
          </button>
        )}
      </div>
    </MotionPortalModal>
  );
}
