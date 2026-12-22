import {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/src/types/contracts';
import { generateSecureCode } from '@/src/lib/crypto';
import { TOPIC_STYLES } from '@/src/lib/topicColors';

export function generateTicketCode(): string {
  return `TK-${generateSecureCode('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 5)}`;
}

export function validateTicketInput(subject: string, message: string): string | null {
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();

  if (cleanSubject.length < 4 || cleanSubject.length > 120) {
    return 'عنوان تیکت باید بین ۴ تا ۱۲۰ کاراکتر باشد.';
  }
  if (cleanMessage.length < 10 || cleanMessage.length > 1500) {
    return 'متن پیام تیکت باید بین ۱۰ تا ۱۵۰۰ کاراکتر باشد.';
  }
  return null;
}

export function validateTicketReply(message: string): string | null {
  const clean = message.trim();
  if (clean.length < 3 || clean.length > 1500) {
    return 'متن پاسخ باید بین ۳ تا ۱۵۰۰ کاراکتر باشد.';
  }
  return null;
}

export function getTicketCategoryLabel(category: TicketCategory): string {
  switch (category) {
    case 'technical':
      return 'فنی و راهنمایی پنل';
    case 'billing':
      return 'پلن و امور مالی';
    case 'feature':
      return 'درخواست قابلیت جدید';
    case 'account':
      return 'اطلاعات کسب‌وکار';
  }
}

export function getTicketPriorityMeta(priority: TicketPriority): {
  label: string;
  badgeClass: string;
} {
  if (priority === 'urgent') {
    return { label: 'فوری', badgeClass: TOPIC_STYLES.rose.numberBox };
  }
  return { label: 'عادی', badgeClass: TOPIC_STYLES.sky.numberBox };
}

export function getTicketStatusMeta(status: TicketStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'open':
      return { label: 'ثبت‌شده (در صف بررسی)', badgeClass: TOPIC_STYLES.amber.numberBox };
    case 'in_progress':
      return { label: 'در حال پیگیری', badgeClass: TOPIC_STYLES.indigo.numberBox };
    case 'answered':
      return { label: 'پاسخ داده‌شده', badgeClass: TOPIC_STYLES.emerald.numberBox };
    case 'closed':
      return { label: 'بسته‌شده', badgeClass: 'border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300' };
  }
}
