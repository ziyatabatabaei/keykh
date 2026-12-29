import { useMemo } from 'react';
import { ArrowLeft, CalendarClock, Clock, History } from 'lucide-react';
import { KeyKhalieDatabase, User } from '@/src/types/contracts';
import { toPersianDigits } from '@/src/lib/booking';
import { normalizeCustomerPhone } from '@/src/lib/customerCrm';
import { playUiSound } from '@/src/lib/soundEffects';
import { SafeImage } from '@/src/components/ui/SafeImage';

interface HomePersonalActivityStripProps {
  db: KeyKhalieDatabase;
  currentUser?: User | null;
  recentTenantSlugs?: string[];
  onOpenCustomerAppointment?: (appointmentId?: string, tenantSlug?: string) => void;
  onOpenTenant: (slug: string) => void;
}

function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatRelativeDayLabel(dateIso: string, todayIso: string): string {
  const target = Date.parse(`${dateIso}T00:00:00`);
  const today = Date.parse(`${todayIso}T00:00:00`);
  if (!Number.isFinite(target) || !Number.isFinite(today)) return dateIso;
  const diffDays = Math.round((target - today) / 86_400_000);
  if (diffDays <= 0) return 'امروز';
  if (diffDays === 1) return 'فردا';
  return `${toPersianDigits(diffDays)} روز دیگر`;
}

/**
 * Top-of-page personal activity strip shown strictly for logged-in users
 * who have an upcoming appointment and/or recently viewed businesses.
 */
export function HomePersonalActivityStrip({
  db,
  currentUser,
  recentTenantSlugs,
  onOpenCustomerAppointment,
  onOpenTenant,
}: HomePersonalActivityStripProps) {
  const activeTenants = useMemo(
    () => db.tenants.filter((t) => t.isActive),
    [db.tenants],
  );

  const nextAppointment = useMemo(() => {
    if (!currentUser) return null;
    const todayIso = getLocalTodayIso();
    const userPhoneNorm = currentUser.phone ? normalizeCustomerPhone(currentUser.phone) : '';
    const upcoming = db.appointments
      .filter((appt) => {
        if (appt.status !== 'pending' && appt.status !== 'confirmed') return false;
        if (!appt.date || appt.date < todayIso) return false;
        if (appt.customerId && appt.customerId === currentUser.id) return true;
        if (userPhoneNorm && appt.customerPhone) {
          return normalizeCustomerPhone(appt.customerPhone) === userPhoneNorm;
        }
        return false;
      })
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
    const first = upcoming[0];
    if (!first) return null;
    const tenant = activeTenants.find((t) => t.id === first.tenantId);
    if (!tenant) return null;
    return {
      appt: first,
      tenant,
      serviceName: first.serviceName || 'خدمت رزروشده',
      dayLabel: formatRelativeDayLabel(first.date, todayIso),
    };
  }, [activeTenants, currentUser, db.appointments]);

  const recentTenants = useMemo(() => {
    if (!currentUser || !recentTenantSlugs || recentTenantSlugs.length === 0) return [];
    const bySlug = new Map(activeTenants.map((t) => [t.slug, t]));
    const items: typeof activeTenants = [];
    for (const slug of recentTenantSlugs) {
      const tenant = bySlug.get(slug);
      if (tenant) items.push(tenant);
      if (items.length >= 3) break;
    }
    return items;
  }, [activeTenants, currentUser, recentTenantSlugs]);

  if (!currentUser || (!nextAppointment && recentTenants.length === 0)) {
    return null;
  }

  return (
    <section
      aria-label="فعالیت‌های اخیر شما"
      className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-2.5 sm:pt-3 pb-1"
    >
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-3.5 shadow-xs">
        <div
          className={`grid grid-cols-1 gap-3 ${
            nextAppointment && recentTenants.length > 0 ? 'lg:grid-cols-12 lg:gap-0' : ''
          }`}
        >
          {nextAppointment && (
            <div
              className={
                recentTenants.length > 0 ? 'lg:col-span-5 lg:pl-4 min-w-0' : 'min-w-0'
              }
            >
              <button
                type="button"
                onClick={() => {
                  playUiSound('tap');
                  onOpenCustomerAppointment?.(
                    nextAppointment.appt.id,
                    nextAppointment.tenant.slug,
                  );
                }}
                className="group w-full min-w-0 flex items-center justify-between gap-3 rounded-xl bg-teal-50/75 dark:bg-blue-950/35 hover:bg-teal-50 dark:hover:bg-blue-950/55 px-3 py-2 text-right transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
              >
                <span className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-9 h-9 rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 inline-flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 flex-1 flex flex-col">
                    <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-teal-800 dark:text-blue-300 whitespace-nowrap">
                      <span>نوبت بعدی من</span>
                      <span aria-hidden="true">·</span>
                      <span>{nextAppointment.dayLabel}</span>
                    </span>
                    <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug">
                      {nextAppointment.tenant.name} — {nextAppointment.serviceName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>ساعت {toPersianDigits(nextAppointment.appt.startTime)}</span>
                    </span>
                  </span>
                </span>
                <span className="w-7 h-7 rounded-full bg-white/90 dark:bg-slate-900/90 text-teal-800 dark:text-blue-300 inline-flex items-center justify-center shrink-0 group-hover:-translate-x-0.5 transition-transform">
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          )}

          {recentTenants.length > 0 && (
            <div
              className={`min-w-0 flex flex-col justify-center gap-2 ${
                nextAppointment
                  ? 'lg:col-span-7 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-r border-slate-200/80 dark:border-slate-800 lg:pr-4'
                  : ''
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                <History className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
                <span>آخرین بازدیدهای شما</span>
              </div>
              <div
                data-swipe-ignore="true"
                className="flex items-center gap-2 overflow-x-auto kk-scrollbar-none pb-0.5"
              >
                {recentTenants.map((tenant) => (
                  <button
                    key={tenant.id}
                    type="button"
                    onClick={() => {
                      playUiSound('tap');
                      onOpenTenant(tenant.slug);
                    }}
                    className="group shrink-0 min-w-[152px] max-w-[220px] flex items-center gap-2 rounded-xl bg-slate-50/95 dark:bg-slate-800/75 hover:bg-teal-50/70 dark:hover:bg-blue-950/45 px-2.5 py-1.5 text-right transition-colors cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:focus-visible:ring-blue-400"
                  >
                    <span className="w-9 h-9 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                      <SafeImage
                        src={tenant.logoImage || tenant.coverImage || ''}
                        alt={tenant.name}
                        className="w-full h-full object-cover"
                        fallbackLabel={tenant.name}
                      />
                    </span>
                    <span className="min-w-0 flex-1 flex flex-col">
                      <span className="text-[11.5px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {tenant.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                        {tenant.city}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
