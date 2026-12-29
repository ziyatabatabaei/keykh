import {
  Appointment,
  CustomerCrmRecord,
  CustomerLedgerEntry,
  CustomerTag,
  ReviewItem,
} from '@/src/types/contracts';
import { ResourceVertical } from '@/src/lib/terminology';

export const CUSTOMER_TAG_META: Record<
  CustomerTag,
  { label: string; className: string; dotClass: string; hint: string }
> = {
  vip: {
    label: 'ویژه (VIP)',
    className:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    dotClass: 'bg-amber-500',
    hint: 'مشتری با ارزش خرید بالا یا اولویت ویژه',
  },
  regular: {
    label: 'وفادار',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    dotClass: 'bg-emerald-500',
    hint: 'مراجعات منظم و سابقه موفق',
  },
  new: {
    label: 'تازه‌وارد',
    className:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    dotClass: 'bg-slate-400',
    hint: 'اولین مراجعه یا آشنایی جدید',
  },
  sensitive: {
    label: 'نیازمند توجه خاص',
    className:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
    dotClass: 'bg-blue-500',
    hint: 'دارای حساسیت، ترجیح ویژه یا توضیح مهم قبل از پذیرش',
  },
  risk: {
    label: 'در معرض لغو / عدم حضور',
    className:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
    dotClass: 'bg-rose-500',
    hint: 'سابقه کنسلی دیرهنگام یا عدم حضور',
  },
};

export const CUSTOMER_TAG_ORDER: CustomerTag[] = [
  'vip',
  'regular',
  'sensitive',
  'new',
  'risk',
];

export type CustomerSortKey = 'recent' | 'spent' | 'visits' | 'risk';

export type CustomerFilterKey = 'all' | CustomerTag | 'has_notes';

export interface CustomerSummary {
  tenantId: string;
  phone: string;
  name: string;
  displayNameOverride?: string;
  totalVisits: number;
  completedVisits: number;
  upcomingVisits: number;
  cancelledVisits: number;
  noShowVisits: number;
  totalSpent: number;
  lastVisitDate?: string;
  nextVisitDate?: string;
  favoriteServiceName?: string;
  autoSegment: 'vip' | 'regular' | 'new' | 'risk';
  tags: CustomerTag[];
  notes: string;
  birthDate: string;
  ledgerBalance: number;
  ledgerEntries: CustomerLedgerEntry[];
  updatedAt?: string;
  appointments: Appointment[];
  reviews: ReviewItem[];
  averageRating: number | null;
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function toLatinDigits(value: string): string {
  let out = '';
  for (const ch of value) {
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx >= 0) {
      out += String(pIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx >= 0) {
      out += String(aIdx);
      continue;
    }
    out += ch;
  }
  return out;
}

export function normalizeCustomerPhone(raw: string): string {
  const cleaned = toLatinDigits(String(raw ?? '')).replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.startsWith('0098')) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith('98') && digits.length >= 12) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.length === 10 && digits.startsWith('9')) {
    digits = `0${digits}`;
  }
  return digits.slice(0, 15);
}

export function getCrmNotePlaceholder(vertical: ResourceVertical): {
  label: string;
  helper: string;
  placeholder: string;
} {
  switch (vertical) {
    case 'barber_beauty':
      return {
        label: 'یادداشت داخلی و ترجیحات استایل',
        helper: 'فقط برای شما نمایش داده می‌شود؛ مثلاً مدل اصلاح، فرمول رنگ یا حساسیت پوستی.',
        placeholder: 'مثلاً فید کوتاه شماره ۱ کنار گوش، حساسیت به تیغ خشک...',
      };
    case 'mechanic':
      return {
        label: 'پرونده خودرو و یادداشت فنی',
        helper: 'فقط برای تیم شما نمایش داده می‌شود؛ مثلاً مدل خودرو، پلاک، روغن مصرفی و کیلومتر.',
        placeholder: 'مثلاً دنا پلاس توربو، روغن ۵W30، سرویس بعدی روی ۶۰ هزار کیلومتر...',
      };
    case 'cafe':
      return {
        label: 'ترجیحات پذیرایی و میز محبوب',
        helper: 'فقط برای مدیریت نمایش داده می‌شود؛ مثلاً میز کنار پنجره، حساسیت غذایی یا مناسبت.',
        placeholder: 'مثلاً میز A2 کنار پنجره را ترجیح می‌دهد، لاته با شیر جو...',
      };
    case 'gamenet':
      return {
        label: 'یادداشت سیستم و ترجیحات بازیکن',
        helper: 'فقط برای مدیریت نمایش داده می‌شود؛ مثلاً کنسول/PC محبوب، دسته اضافه یا پکیج همیشگی.',
        placeholder: 'مثلاً همیشه PC-02 می‌خواهد، علاقه‌مند به رزرو شبانه گروهی...',
      };
    case 'clinic':
      return {
        label: 'یادداشت پیگیری و نکات پذیرش',
        helper: 'از ثبت اطلاعات محرمانه درمانی خودداری کنید؛ صرفاً نکات هماهنگی پذیرش را بنویسید.',
        placeholder: 'مثلاً ترجیح نوبت عصر، نیازمند هماهنگی همراه...',
      };
    default:
      return {
        label: 'یادداشت داخلی پرونده مشتری',
        helper: 'این یادداشت کاملاً خصوصی است و فقط در پنل مدیریت شما نمایش داده می‌شود.',
        placeholder: 'مثلاً سلیقه، توضیحات پیگیری یا ترجیح ساعت مراجعه...',
      };
  }
}

export function computeLedgerBalance(entries?: CustomerLedgerEntry[]): number {
  if (!Array.isArray(entries) || entries.length === 0) return 0;
  return entries.reduce((sum, entry) => {
    const amt = Math.max(0, Math.round(Number(entry.amount) || 0));
    return sum + (entry.type === 'credit' ? amt : -amt);
  }, 0);
}

export function sanitizeCrmRecord(input: CustomerCrmRecord): CustomerCrmRecord {
  const allowedTags = new Set<CustomerTag>(CUSTOMER_TAG_ORDER);
  const cleanTags = Array.isArray(input.tags)
    ? Array.from(new Set(input.tags.filter((t): t is CustomerTag => allowedTags.has(t))))
    : [];
  const cleanPhone = normalizeCustomerPhone(input.phone);
  const stripControl = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

  const cleanLedger: CustomerLedgerEntry[] = Array.isArray(input.ledgerEntries)
    ? input.ledgerEntries
        .filter((e) => e && (e.type === 'debit' || e.type === 'credit') && Number(e.amount) > 0)
        .slice(0, 120)
        .map((e, idx) => ({
          id: e.id ? stripControl(String(e.id)).slice(0, 64) : `led-${Date.now()}-${idx}`,
          type: e.type,
          amount: Math.min(2_000_000_000, Math.max(1, Math.round(Number(e.amount) || 0))),
          note: e.note ? stripControl(String(e.note)).slice(0, 180) : e.type === 'debit' ? 'ثبت بدهی' : 'پرداخت / بستانکاری',
          createdAt: e.createdAt || new Date().toISOString(),
          ...(e.createdBy ? { createdBy: stripControl(String(e.createdBy)).slice(0, 60) } : {}),
        }))
    : [];
  const ledgerBalance = computeLedgerBalance(cleanLedger);

  return {
    tenantId: stripControl(input.tenantId).slice(0, 80),
    phone: cleanPhone,
    ...(input.name && stripControl(input.name)
      ? { name: stripControl(input.name).slice(0, 80) }
      : {}),
    tags: cleanTags,
    notes: input.notes ? stripControl(input.notes).slice(0, 800) : '',
    birthDate: input.birthDate ? stripControl(input.birthDate).slice(0, 30) : '',
    ...(cleanLedger.length > 0 ? { ledgerEntries: cleanLedger, ledgerBalance } : { ledgerEntries: [], ledgerBalance: 0 }),
    updatedAt: input.updatedAt || new Date().toISOString(),
  };
}

export function buildCustomerSummaries(params: {
  tenantId: string;
  appointments: Appointment[];
  reviews?: ReviewItem[];
  crmRecords?: CustomerCrmRecord[];
  todayIso: string;
}): CustomerSummary[] {
  const { tenantId, appointments, reviews = [], crmRecords = [], todayIso } = params;
  const tenantAppts = appointments.filter((a) => a.tenantId === tenantId);
  const tenantReviews = reviews.filter((r) => r.tenantId === tenantId);
  const reviewByApptId = new Map<string, ReviewItem[]>();
  for (const rev of tenantReviews) {
    const arr = reviewByApptId.get(rev.appointmentId) ?? [];
    arr.push(rev);
    reviewByApptId.set(rev.appointmentId, arr);
  }

  const crmByPhone = new Map<string, CustomerCrmRecord>();
  for (const rec of crmRecords) {
    if (rec.tenantId !== tenantId) continue;
    const key = normalizeCustomerPhone(rec.phone);
    if (key) {
      crmByPhone.set(key, rec);
    }
  }

  const grouped = new Map<string, Appointment[]>();
  for (const appt of tenantAppts) {
    const key = normalizeCustomerPhone(appt.customerPhone) || appt.customerPhone.trim();
    if (!key) continue;
    const list = grouped.get(key) ?? [];
    list.push(appt);
    grouped.set(key, list);
  }

  // Ensure CRM records saved even before/outside active booking list appear
  for (const key of crmByPhone.keys()) {
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
  }

  const summaries: CustomerSummary[] = [];

  for (const [phone, appts] of grouped.entries()) {
    const sorted = [...appts].sort((a, b) =>
      `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`),
    );
    const crm = crmByPhone.get(phone);
    const baseName = sorted[0]?.customerName?.trim() || crm?.name?.trim() || 'مشتری';
    const displayNameOverride = crm?.name?.trim() || undefined;
    const name = displayNameOverride || baseName;

    let completedVisits = 0;
    let upcomingVisits = 0;
    let cancelledVisits = 0;
    let noShowVisits = 0;
    let totalSpent = 0;
    let lastVisitDate: string | undefined;
    let nextVisitDate: string | undefined;
    const serviceCounts = new Map<string, number>();
    const matchedReviews: ReviewItem[] = [];

    for (const appt of sorted) {
      if (appt.serviceName) {
        serviceCounts.set(appt.serviceName, (serviceCounts.get(appt.serviceName) ?? 0) + 1);
      }
      const linkedRevs = reviewByApptId.get(appt.id);
      if (linkedRevs) {
        matchedReviews.push(...linkedRevs);
      }
      if (appt.status === 'cancelled') {
        cancelledVisits += 1;
        continue;
      }
      if (appt.status === 'no_show') {
        noShowVisits += 1;
        continue;
      }
      if (appt.status === 'completed') {
        completedVisits += 1;
        totalSpent += Math.max(0, Number(appt.price) || 0);
        if (!lastVisitDate || appt.date > lastVisitDate) {
          lastVisitDate = appt.date;
        }
      } else {
        if (appt.date >= todayIso) {
          upcomingVisits += 1;
          if (!nextVisitDate || appt.date < nextVisitDate) {
            nextVisitDate = appt.date;
          }
        } else if (!lastVisitDate || appt.date > lastVisitDate) {
          lastVisitDate = appt.date;
        }
        if (appt.paymentStatus === 'paid') {
          totalSpent += Math.max(0, Number(appt.depositAmount ?? appt.price) || 0);
        }
      }
    }

    if (!lastVisitDate && sorted.length > 0) {
      lastVisitDate = sorted[0].date;
    }

    let favoriteServiceName: string | undefined;
    let maxCount = 0;
    for (const [svcName, cnt] of serviceCounts.entries()) {
      if (cnt > maxCount) {
        maxCount = cnt;
        favoriteServiceName = svcName;
      }
    }

    const totalVisits = sorted.length;
    const effectiveCompleted = completedVisits + upcomingVisits;

    let autoSegment: CustomerSummary['autoSegment'] = 'new';
    if (noShowVisits >= 1 || cancelledVisits >= 2) {
      autoSegment = 'risk';
    } else if (totalSpent >= 1_500_000 || completedVisits >= 3) {
      autoSegment = 'vip';
    } else if (effectiveCompleted >= 2) {
      autoSegment = 'regular';
    }

    const averageRating =
      matchedReviews.length > 0
        ? Math.round(
            (matchedReviews.reduce((sum, r) => sum + r.rating, 0) / matchedReviews.length) * 10,
          ) / 10
        : null;

    summaries.push({
      tenantId,
      phone,
      name,
      displayNameOverride,
      totalVisits,
      completedVisits,
      upcomingVisits,
      cancelledVisits,
      noShowVisits,
      totalSpent,
      lastVisitDate,
      nextVisitDate,
      favoriteServiceName,
      autoSegment,
      tags: crm?.tags ? [...crm.tags] : [],
      notes: crm?.notes ?? '',
      birthDate: crm?.birthDate ?? '',
      ledgerEntries: crm?.ledgerEntries ? [...crm.ledgerEntries] : [],
      ledgerBalance: crm?.ledgerEntries ? computeLedgerBalance(crm.ledgerEntries) : (crm?.ledgerBalance ?? 0),
      updatedAt: crm?.updatedAt,
      appointments: sorted,
      reviews: matchedReviews,
      averageRating,
    });
  }

  return summaries;
}

export function filterAndSortCustomers(
  customers: CustomerSummary[],
  opts: {
    query?: string;
    filter?: CustomerFilterKey;
    sortBy?: CustomerSortKey;
  },
): CustomerSummary[] {
  const q = toLatinDigits((opts.query ?? '').trim().toLowerCase());
  const filter = opts.filter ?? 'all';
  const sortBy = opts.sortBy ?? 'recent';

  const filtered = customers.filter((c) => {
    if (filter === 'has_notes' && !c.notes.trim()) {
      return false;
    }
    if (filter !== 'all' && filter !== 'has_notes') {
      const hasExplicitTag = c.tags.includes(filter);
      const matchesAuto = c.autoSegment === filter;
      if (!hasExplicitTag && !matchesAuto) return false;
    }
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.notes.toLowerCase().includes(q) ||
      (c.favoriteServiceName?.toLowerCase().includes(q) ?? false)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'spent':
        return b.totalSpent - a.totalSpent || b.totalVisits - a.totalVisits;
      case 'visits':
        return b.totalVisits - a.totalVisits || b.totalSpent - a.totalSpent;
      case 'risk':
        return (
          b.noShowVisits * 3 +
          b.cancelledVisits -
          (a.noShowVisits * 3 + a.cancelledVisits) ||
          b.totalVisits - a.totalVisits
        );
      default:
        return (b.lastVisitDate ?? '').localeCompare(a.lastVisitDate ?? '') || b.totalVisits - a.totalVisits;
    }
  });
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCrmCsv(customers: CustomerSummary[]): string {
  const header = [
    'نام مشتری',
    'شماره موبایل',
    'بخش‌بندی',
    'برچسب‌ها',
    'کل مراجعات',
    'تکمیل شده',
    'عدم حضور',
    'لغو شده',
    'ارزش خرید (تومان)',
    'مانده حساب بدهکار/بستانکار (تومان)',
    'آخرین مراجعه',
    'خدمت پرتکرار',
    'یادداشت داخلی',
  ];
  const rows = customers.map((c) => [
    escapeCsvCell(c.name),
    escapeCsvCell(c.phone),
    escapeCsvCell(CUSTOMER_TAG_META[c.autoSegment].label),
    escapeCsvCell(c.tags.map((t) => CUSTOMER_TAG_META[t].label).join(' | ')),
    escapeCsvCell(c.totalVisits),
    escapeCsvCell(c.completedVisits),
    escapeCsvCell(c.noShowVisits),
    escapeCsvCell(c.cancelledVisits),
    escapeCsvCell(c.totalSpent),
    escapeCsvCell(c.ledgerBalance),
    escapeCsvCell(c.lastVisitDate ?? ''),
    escapeCsvCell(c.favoriteServiceName ?? ''),
    escapeCsvCell(c.notes),
  ]);
  return `\uFEFF${[header.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
}
