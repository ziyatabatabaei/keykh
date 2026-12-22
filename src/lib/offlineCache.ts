import { Appointment } from '@/src/types/contracts';

const OFFLINE_APPOINTMENTS_KEY = 'keykhalie_offline_appointments_v1';

export interface CachedAppointmentSummary {
  id: string;
  trackingCode: string;
  tenantName: string;
  tenantSlug: string;
  serviceName: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  status: Appointment['status'];
}

export interface CachedAppointmentsPayload {
  userId: string;
  savedAt: string;
  items: CachedAppointmentSummary[];
}

/**
 * Stores a lightweight, read-only snapshot of the current customer's latest appointments
 * and tracking codes so they remain viewable offline or on weak mobile signal.
 */
export function cacheCustomerAppointments(
  userId: string,
  appointments: Appointment[],
  tenantLookup: (tenantId: string) => { name: string; slug: string } | undefined,
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const items: CachedAppointmentSummary[] = appointments
      .filter((a) => a.customerId === userId)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`))
      .slice(0, 15)
      .map((a) => {
        const tenant = tenantLookup(a.tenantId);
        return {
          id: a.id,
          trackingCode: a.trackingCode,
          tenantName: tenant?.name ?? 'کسب‌وکار',
          tenantSlug: tenant?.slug ?? '',
          serviceName: a.serviceName,
          date: a.date,
          startTime: a.startTime,
          endTime: a.endTime,
          price: a.price,
          status: a.status,
        };
      });

    const payload: CachedAppointmentsPayload = {
      userId,
      savedAt: new Date().toISOString(),
      items,
    };
    window.localStorage.setItem(OFFLINE_APPOINTMENTS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadCachedCustomerAppointments(
  userId?: string,
): CachedAppointmentsPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_APPOINTMENTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedAppointmentsPayload>;
    if (!parsed || !Array.isArray(parsed.items) || !parsed.userId) return null;
    if (userId && parsed.userId !== userId) return null;
    return {
      userId: parsed.userId,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      items: parsed.items,
    };
  } catch {
    return null;
  }
}

export function clearCachedCustomerAppointments(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(OFFLINE_APPOINTMENTS_KEY);
  } catch {
    // Ignore storage errors
  }
}
