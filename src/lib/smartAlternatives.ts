import { generateAvailableSlots, getUpcomingDates, timeToMinutes } from '@/src/lib/booking';
import { BookingResource, Appointment, ServiceItem, Tenant } from '@/src/types/contracts';

export interface SlotTimeAlternative {
  date: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  distanceMinutes: number;
  isSameDay: boolean;
}

export interface SpecialistSlotAlternative {
  resourceId: string;
  resourceName: string;
  specialty?: string;
  startTime: string;
  endTime: string;
}

export interface SmartSlotAlternativesResult {
  timeAlternatives: SlotTimeAlternative[];
  specialistAlternatives: SpecialistSlotAlternative[];
}

export function findSmartSlotAlternatives(params: {
  tenant: Tenant;
  service: ServiceItem | null;
  selectedDate: string;
  targetStartTime?: string | null;
  appointments: Appointment[];
  resources?: BookingResource[];
  selectedResourceId?: string;
  durationMinutes?: number;
  now?: Date;
}): SmartSlotAlternativesResult {
  const {
    tenant,
    service,
    selectedDate,
    targetStartTime,
    appointments,
    resources = [],
    selectedResourceId,
    durationMinutes,
  } = params;

  if (!service) {
    return { timeAlternatives: [], specialistAlternatives: [] };
  }

  const effectiveDuration = Math.max(15, durationMinutes ?? service.durationMinutes);
  const targetMinutes = targetStartTime ? timeToMinutes(targetStartTime) : -1;

  const daySlots = generateAvailableSlots({
    tenant,
    date: selectedDate,
    durationMinutes: effectiveDuration,
    appointments,
    resources,
    resourceId: selectedResourceId || undefined,
    serviceId: service.id,
  }).filter((s) => s.available);

  const timeAlternatives: SlotTimeAlternative[] = [];

  if (daySlots.length > 0) {
    const sortedSameDay = [...daySlots].sort((a, b) => {
      if (targetMinutes < 0) return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      const da = Math.abs(timeToMinutes(a.startTime) - targetMinutes);
      const db = Math.abs(timeToMinutes(b.startTime) - targetMinutes);
      return da - db || timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });
    for (const slot of sortedSameDay.slice(0, 3)) {
      if (targetStartTime && slot.startTime === targetStartTime) continue;
      timeAlternatives.push({
        date: selectedDate,
        dateLabel: 'همین روز',
        startTime: slot.startTime,
        endTime: slot.endTime,
        distanceMinutes:
          targetMinutes >= 0 ? Math.abs(timeToMinutes(slot.startTime) - targetMinutes) : 0,
        isSameDay: true,
      });
    }
  }

  if (timeAlternatives.length < 2) {
    const upcoming = getUpcomingDates(10);
    for (const dayOpt of upcoming) {
      if (dayOpt.iso <= selectedDate) continue;
      const nextSlots = generateAvailableSlots({
        tenant,
        date: dayOpt.iso,
        durationMinutes: effectiveDuration,
        appointments,
        resources,
        resourceId: selectedResourceId || undefined,
        serviceId: service.id,
      }).filter((s) => s.available);
      if (nextSlots.length > 0) {
        const first = nextSlots[0];
        timeAlternatives.push({
          date: dayOpt.iso,
          dateLabel: `${dayOpt.weekdayLabel} ${dayOpt.shortDateLabel}`,
          startTime: first.startTime,
          endTime: first.endTime,
          distanceMinutes: 1440,
          isSameDay: false,
        });
      }
      if (timeAlternatives.length >= 3) break;
    }
  }

  const specialistAlternatives: SpecialistSlotAlternative[] = [];
  if (targetStartTime) {
    const candidateResources = resources.filter(
      (r) =>
        r.tenantId === tenant.id &&
        r.isActive &&
        r.id !== selectedResourceId &&
        (!Array.isArray(r.serviceIds) || r.serviceIds.length === 0 || r.serviceIds.includes(service.id)),
    );
    for (const res of candidateResources) {
      const resSlots = generateAvailableSlots({
        tenant,
        date: selectedDate,
        durationMinutes: effectiveDuration,
        appointments,
        resources,
        resourceId: res.id,
        serviceId: service.id,
      });
      const exactMatch = resSlots.find((s) => s.startTime === targetStartTime && s.available);
      if (exactMatch) {
        specialistAlternatives.push({
          resourceId: res.id,
          resourceName: res.name,
          specialty: res.specialty,
          startTime: exactMatch.startTime,
          endTime: exactMatch.endTime,
        });
      }
      if (specialistAlternatives.length >= 2) break;
    }
  }

  return { timeAlternatives, specialistAlternatives };
}
