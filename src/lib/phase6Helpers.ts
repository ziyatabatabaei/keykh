import {
  countOverlappingBookingsForResource,
  getTenantActiveResources,
  timeToMinutes,
} from '@/src/lib/booking';
import type {
  Appointment,
  BookingResource,
  KeyKhalieDatabase,
  WalkInQueueEntry,
} from '@/src/types/contracts';

export const DEFAULT_ZERO_WAIT_MINUTES = 15;
export const DEFAULT_ZERO_WAIT_COMPENSATION_PERCENT = 15;

export interface ZeroWaitEvaluation {
  waitMinutes: number;
  thresholdMinutes: number;
  exceeded: boolean;
  compensationAmount: number;
}

/**
 * Computes wait duration between check-in and service start, plus automatic wallet compensation
 * when wait exceeds the zero-wait threshold.
 */
export function computeZeroWaitCompensation(
  appt: Pick<Appointment, 'checkedInAt' | 'price' | 'zeroWaitThresholdMinutes'>,
  serviceStartedAtIso: string,
  thresholdMinutes?: number,
  compensationPercent: number = DEFAULT_ZERO_WAIT_COMPENSATION_PERCENT,
): ZeroWaitEvaluation {
  const safeThreshold = Math.max(
    1,
    Math.min(120, Math.round(thresholdMinutes ?? appt.zeroWaitThresholdMinutes ?? DEFAULT_ZERO_WAIT_MINUTES)),
  );
  if (!appt.checkedInAt) {
    return { waitMinutes: 0, thresholdMinutes: safeThreshold, exceeded: false, compensationAmount: 0 };
  }
  const checkInMs = Date.parse(appt.checkedInAt);
  const startMs = Date.parse(serviceStartedAtIso);
  if (!Number.isFinite(checkInMs) || !Number.isFinite(startMs) || startMs <= checkInMs) {
    return { waitMinutes: 0, thresholdMinutes: safeThreshold, exceeded: false, compensationAmount: 0 };
  }

  const waitMinutes = Math.round((startMs - checkInMs) / 60000);
  const exceeded = waitMinutes > safeThreshold;
  if (!exceeded || appt.price <= 0 || compensationPercent <= 0) {
    return { waitMinutes, thresholdMinutes: safeThreshold, exceeded, compensationAmount: 0 };
  }

  const raw = Math.round((appt.price * compensationPercent) / 100);
  const rounded = Math.max(1000, Math.round(raw / 1000) * 1000);
  return {
    waitMinutes,
    thresholdMinutes: safeThreshold,
    exceeded: true,
    compensationAmount: Math.min(appt.price, rounded),
  };
}

export interface AdjacentGroupMatch {
  available: boolean;
  partySize: number;
  resources: BookingResource[];
  totalFreeCapacity: number;
  mode: 'resources' | 'seats';
  missingCount: number;
}

/**
 * Checks whether parallel/adjacent resources or seats can accommodate a group booking (1..8)
 * at a given date, start time, and duration.
 */
export function findAdjacentAvailableGroup(
  db: KeyKhalieDatabase,
  tenantId: string,
  date: string,
  startTime: string,
  durationMinutes: number,
  partySize: number,
): AdjacentGroupMatch {
  const safeParty = Math.max(1, Math.min(8, Math.round(partySize)));
  const tenant = db.tenants.find((t) => t.id === tenantId);
  if (!tenant || !/^\d{2}:\d{2}$/.test(startTime) || durationMinutes <= 0) {
    return {
      available: false,
      partySize: safeParty,
      resources: [],
      totalFreeCapacity: 0,
      mode: 'resources',
      missingCount: safeParty,
    };
  }

  const activeBookings = db.appointments.filter(
    (a) =>
      a.tenantId === tenantId &&
      a.date === date &&
      a.status !== 'cancelled' &&
      a.status !== 'no_show',
  );
  const resources = getTenantActiveResources(tenant, db.resources);
  const isVirtualDefault =
    resources.length === 1 && resources[0].id === `${tenant.id}-default-res`;
  const bufferMinutes = tenant.bufferMinutes ?? 0;
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + durationMinutes;

  const freeResources: Array<{ resource: BookingResource; freeCapacity: number; seatCount: number }> = [];
  for (const resource of resources) {
    const used = countOverlappingBookingsForResource({
      bookings: activeBookings,
      resource,
      startMin,
      endMin,
      bufferMinutes,
      isVirtualDefault,
    });
    const freeCapacity = Math.max(0, (resource.capacity || 1) - used);
    if (freeCapacity > 0) {
      freeResources.push({
        resource,
        freeCapacity,
        seatCount: resource.seats && resource.seats > 1 ? resource.seats : 1,
      });
    }
  }

  // Prefer contiguous/same-zone resources sorted by zone then tableCode/name
  freeResources.sort((a, b) => {
    const zoneCmp = (a.resource.zone ?? '').localeCompare(b.resource.zone ?? '', 'fa');
    if (zoneCmp !== 0) return zoneCmp;
    const codeA = a.resource.tableCode ?? a.resource.name;
    const codeB = b.resource.tableCode ?? b.resource.name;
    return codeA.localeCompare(codeB, 'fa', { numeric: true });
  });

  const hasSeatBasedResources = freeResources.some((item) => item.seatCount > 1);
  if (hasSeatBasedResources) {
    const totalSeats = freeResources.reduce((sum, item) => sum + item.seatCount * item.freeCapacity, 0);
    const chosen: BookingResource[] = [];
    let accumulated = 0;
    for (const item of freeResources) {
      if (accumulated >= safeParty) break;
      chosen.push(item.resource);
      accumulated += item.seatCount * item.freeCapacity;
    }
    return {
      available: totalSeats >= safeParty,
      partySize: safeParty,
      resources: chosen,
      totalFreeCapacity: totalSeats,
      mode: 'seats',
      missingCount: Math.max(0, safeParty - totalSeats),
    };
  }

  const totalFreeCapacity = freeResources.reduce((sum, item) => sum + item.freeCapacity, 0);
  const chosen: BookingResource[] = [];
  let accumulated = 0;
  for (const item of freeResources) {
    if (accumulated >= safeParty) break;
    chosen.push(item.resource);
    accumulated += item.freeCapacity;
  }
  return {
    available: totalFreeCapacity >= safeParty,
    partySize: safeParty,
    resources: chosen,
    totalFreeCapacity,
    mode: 'resources',
    missingCount: Math.max(0, safeParty - totalFreeCapacity),
  };
}

/**
 * Returns the next sequential walk-in queue ticket number for a specific branch/tenant.
 */
export function getNextWalkInTicketNumber(
  queue: WalkInQueueEntry[] | undefined,
  tenantId: string,
): number {
  const maxNum = (queue ?? []).reduce(
    (max, item) => (item.tenantId === tenantId && item.number > max ? item.number : max),
    0,
  );
  return maxNum + 1;
}
