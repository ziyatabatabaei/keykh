import { Appointment, BookingResource, Tenant } from '@/src/types/contracts';
import { generateSecureCode } from '@/src/lib/crypto';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatPersianPrice(amount: number): string {
  if (amount <= 0) return 'رایگان';
  return `${toPersianDigits(amount.toLocaleString('en-US'))} تومان`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isTimeRangeOverlapping(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && endA > startB;
}

/**
 * Maps JavaScript Date.getDay() (0 = Sunday ... 6 = Saturday)
 * to Iran week index (0 = Saturday ... 6 = Friday).
 */
export function getIranDayIndex(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const jsDay = dateObj.getDay();
  return (jsDay + 1) % 7;
}

export interface DateOption {
  iso: string;
  weekdayLabel: string;
  shortDateLabel: string;
  isToday: boolean;
}

export function getUpcomingDates(days = 10): DateOption[] {
  const results: DateOption[] = [];
  const today = new Date();
  const weekdayFmt = new Intl.DateTimeFormat('fa-IR', { weekday: 'short' });
  const dayMonthFmt = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'short' });

  for (let i = 0; i < days; i += 1) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    results.push({
      iso,
      weekdayLabel: i === 0 ? 'امروز' : i === 1 ? 'فردا' : weekdayFmt.format(dt),
      shortDateLabel: dayMonthFmt.format(dt),
      isToday: i === 0,
    });
  }
  return results;
}

export function formatJalaliDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
  availableResourceIds?: string[];
  remainingCapacity?: number;
}

export function getTenantActiveResources(
  tenant: Pick<Tenant, 'id'>,
  resources?: BookingResource[],
  serviceId?: string,
): BookingResource[] {
  const list = (resources ?? []).filter((r) => r.tenantId === tenant.id && r.isActive);
  const filtered = serviceId
    ? list.filter((r) => !r.serviceIds || r.serviceIds.length === 0 || r.serviceIds.includes(serviceId))
    : list;

  if (filtered.length > 0) {
    return filtered;
  }

  // Backward-compatible virtual single-capacity resource when tenant has no explicit resources
  return [
    {
      id: `${tenant.id}-default-res`,
      tenantId: tenant.id,
      name: 'ظرفیت عمومی مجموعه',
      kind: 'staff',
      capacity: 1,
      isActive: true,
    },
  ];
}

export function countOverlappingBookingsForResource(params: {
  bookings: Appointment[];
  resource: BookingResource;
  startMin: number;
  endMin: number;
  bufferMinutes: number;
  excludeAppointmentId?: string;
  isVirtualDefault?: boolean;
}): number {
  const {
    bookings,
    resource,
    startMin,
    endMin,
    bufferMinutes,
    excludeAppointmentId,
    isVirtualDefault,
  } = params;

  let count = 0;
  for (const booking of bookings) {
    if (excludeAppointmentId && booking.id === excludeAppointmentId) continue;

    const matchesResource = isVirtualDefault
      ? true
      : booking.resourceId === resource.id ||
        (!booking.resourceId &&
          booking.staffName &&
          booking.staffName.trim() === resource.name.trim()) ||
        (!booking.resourceId && !booking.staffName);

    if (!matchesResource) continue;

    const bStart = timeToMinutes(booking.startTime);
    const bEnd = timeToMinutes(booking.endTime) + bufferMinutes;
    const reqEnd = endMin + bufferMinutes;

    if (isTimeRangeOverlapping(startMin, reqEnd, bStart, bEnd)) {
      count += 1;
    }
  }
  return count;
}

export function generateAvailableSlots(params: {
  tenant: Tenant;
  date: string;
  durationMinutes: number;
  appointments: Appointment[];
  resources?: BookingResource[];
  resourceId?: string;
  serviceId?: string;
  excludeAppointmentId?: string;
}): TimeSlot[] {
  const {
    tenant,
    date,
    durationMinutes,
    appointments,
    resources,
    resourceId,
    serviceId,
    excludeAppointmentId,
  } = params;

  const dateOverride = tenant.dateOverrides?.[date];
  if (dateOverride && !dateOverride.isOpen) {
    return [];
  }
  if (!dateOverride && tenant.holidayDates?.includes(date)) {
    return [];
  }

  const dayIndex = getIranDayIndex(date);
  const workingDay = tenant.workingDays.find((d) => d.dayIndex === dayIndex);

  if (!dateOverride && (!workingDay || !workingDay.isOpen)) {
    return [];
  }

  const effectiveStartTime = dateOverride?.startTime || workingDay?.startTime || '09:00';
  const effectiveEndTime = dateOverride?.endTime || workingDay?.endTime || '20:00';
  const effectiveBreakStart = dateOverride
    ? dateOverride.breakStart
    : workingDay?.breakStart;
  const effectiveBreakEnd = dateOverride
    ? dateOverride.breakEnd
    : workingDay?.breakEnd;

  const startMin = timeToMinutes(effectiveStartTime);
  const endMin = timeToMinutes(effectiveEndTime);
  const step = Math.max(15, tenant.slotIntervalMinutes || 30);
  const bufferMinutes = Math.max(0, tenant.bufferMinutes ?? 0);

  const hasBreak = Boolean(effectiveBreakStart && effectiveBreakEnd);
  const breakStartMin = hasBreak ? timeToMinutes(effectiveBreakStart as string) : 0;
  const breakEndMin = hasBreak ? timeToMinutes(effectiveBreakEnd as string) : 0;

  const activeBookings = appointments.filter(
    (a) =>
      a.tenantId === tenant.id &&
      a.date === date &&
      a.status !== 'cancelled' &&
      (!excludeAppointmentId || a.id !== excludeAppointmentId),
  );

  const allResources = getTenantActiveResources(tenant, resources, serviceId);
  const isVirtualDefault =
    allResources.length === 1 && allResources[0].id === `${tenant.id}-default-res`;
  const targetResources = resourceId
    ? allResources.filter((r) => r.id === resourceId)
    : allResources;

  if (targetResources.length === 0) {
    return [];
  }

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: TimeSlot[] = [];

  for (let t = startMin; t + durationMinutes <= endMin; t += step) {
    const slotEnd = t + durationMinutes;
    const isPastToday = date === todayIso && t <= currentMinutes + 15;
    const hitsBreak =
      hasBreak &&
      breakEndMin > breakStartMin &&
      isTimeRangeOverlapping(t, slotEnd, breakStartMin, breakEndMin);

    let totalRemaining = 0;
    const freeResourceIds: string[] = [];

    if (!isPastToday && !hitsBreak) {
      for (const res of targetResources) {
        const cap = Math.max(1, res.capacity || 1);
        const used = countOverlappingBookingsForResource({
          bookings: activeBookings,
          resource: res,
          startMin: t,
          endMin: slotEnd,
          bufferMinutes,
          excludeAppointmentId,
          isVirtualDefault,
        });
        if (used < cap) {
          freeResourceIds.push(res.id);
          totalRemaining += cap - used;
        }
      }
    }

    const available = !isPastToday && !hitsBreak && freeResourceIds.length > 0;
    slots.push({
      startTime: minutesToTime(t),
      endTime: minutesToTime(slotEnd),
      available,
      reason: isPastToday
        ? 'زمان گذشته'
        : hitsBreak
          ? 'زمان استراحت'
          : !available
            ? 'رزرو شده'
            : undefined,
      availableResourceIds: freeResourceIds,
      remainingCapacity: totalRemaining,
    });
  }

  return slots;
}

export function resolveResourceForBooking(params: {
  tenant: Tenant;
  date: string;
  startTime: string;
  durationMinutes: number;
  appointments: Appointment[];
  resources?: BookingResource[];
  preferredResourceId?: string;
  serviceId?: string;
  excludeAppointmentId?: string;
}): { ok: boolean; resource?: BookingResource; error?: string } {
  const slots = generateAvailableSlots({
    tenant: params.tenant,
    date: params.date,
    durationMinutes: params.durationMinutes,
    appointments: params.appointments,
    resources: params.resources,
    resourceId: params.preferredResourceId,
    serviceId: params.serviceId,
    excludeAppointmentId: params.excludeAppointmentId,
  });

  const matched = slots.find((s) => s.startTime === params.startTime);
  if (!matched || !matched.available || !matched.availableResourceIds?.length) {
    return {
      ok: false,
      error: matched?.reason === 'زمان استراحت'
        ? 'بازه انتخابی با زمان استراحت تداخل دارد.'
        : 'این ساعت برای متخصص یا فضای انتخاب‌شده در دسترس نیست. لطفاً ساعت یا گزینه دیگری انتخاب کنید.',
    };
  }

  const allRes = getTenantActiveResources(params.tenant, params.resources, params.serviceId);
  const chosenId = params.preferredResourceId && matched.availableResourceIds.includes(params.preferredResourceId)
    ? params.preferredResourceId
    : matched.availableResourceIds[0];

  const chosen = allRes.find((r) => r.id === chosenId) ?? allRes[0];
  return { ok: true, resource: chosen };
}

export function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `KK-${generateSecureCode(chars, 5)}`;
}

export function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getCurrentMonthPrefix(): string {
  return getTodayIso().slice(0, 7);
}
