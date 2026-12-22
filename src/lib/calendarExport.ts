import { Appointment, Tenant } from '@/src/types/contracts';

/**
 * Strips CR/LF and escapes RFC 5545 special delimiters so ICS output cannot be injected.
 */
export function sanitizeIcsText(value: string): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

function toIcsDateTime(isoDate: string, hhmm: string): string {
  const datePart = isoDate.replace(/[^0-9]/g, '').slice(0, 8);
  const [hRaw = '09', mRaw = '00'] = hhmm.split(':');
  const hh = hRaw.replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2);
  const mm = mRaw.replace(/[^0-9]/g, '').padStart(2, '0').slice(0, 2);
  return `${datePart}T${hh}${mm}00`;
}

function formatUtcStamp(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

/**
 * Generates an RFC 5545 standard `.ics` calendar invite with 60-minute pre-appointment alarm.
 * Works 100% offline in browser, Android/iOS Calendar, Google Calendar, and Outlook.
 */
export function buildAppointmentIcs(opts: {
  appointment: Appointment;
  tenant?: Pick<Tenant, 'name' | 'slug' | 'address' | 'city' | 'phone'>;
}): string {
  const { appointment, tenant } = opts;
  const businessName = tenant?.name || 'کسب‌وکار کی خالیه';
  const summary = sanitizeIcsText(`${appointment.serviceName} - ${businessName}`);
  const location = sanitizeIcsText(
    tenant?.address || (tenant?.city ? `${tenant.city} - ${businessName}` : businessName),
  );
  const descParts = [
    `کد پیگیری: ${appointment.trackingCode}`,
    `مجموعه: ${businessName}`,
    `خدمت: ${appointment.serviceName}`,
    appointment.resourceName || appointment.staffName
      ? `متخصص/منبع: ${appointment.resourceName || appointment.staffName}`
      : '',
    tenant?.phone ? `تلفن: ${tenant.phone}` : '',
    tenant?.slug ? `لینک صفحه: https://${tenant.slug}.keykhalie.ir` : '',
  ].filter(Boolean);

  const description = sanitizeIcsText(descParts.join(' | '));
  const dtStart = toIcsDateTime(appointment.date, appointment.startTime);
  const dtEnd = toIcsDateTime(appointment.date, appointment.endTime);
  const dtStamp = formatUtcStamp();
  const uid = `${appointment.trackingCode || appointment.id}@keykhalie.ir`.replace(/[^a-zA-Z0-9@._-]/g, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KeyKhalie//Offline Booking Calendar//FA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${sanitizeIcsText(`یادآور نوبت در ${businessName} (${appointment.startTime})`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function downloadAppointmentIcs(opts: {
  appointment: Appointment;
  tenant?: Pick<Tenant, 'name' | 'slug' | 'address' | 'city' | 'phone'>;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const icsContent = buildAppointmentIcs(opts);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const safeCode = (opts.appointment.trackingCode || 'booking').replace(/[^a-zA-Z0-9_-]/g, '');
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `keykhalie-${safeCode}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
