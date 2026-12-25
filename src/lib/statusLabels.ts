import { AppointmentStatus, PaymentStatus } from '@/src/types/contracts';

export function getAppointmentStatusMeta(status: AppointmentStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'confirmed':
      return {
        label: 'تایید شده',
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'completed':
      return {
        label: 'تکمیل شده',
        className: 'text-slate-600 dark:text-slate-300',
      };
    case 'pending':
      return {
        label: 'در انتظار تایید',
        className: 'text-amber-700 dark:text-amber-400',
      };
    case 'pending_payment':
      return {
        label: 'در انتظار پرداخت',
        className: 'text-amber-700 dark:text-amber-400',
      };
    case 'cancelled':
      return {
        label: 'لغو شده',
        className: 'text-rose-700 dark:text-rose-400',
      };
    case 'no_show':
      return {
        label: 'عدم حضور (No-Show)',
        className: 'text-rose-700 dark:text-rose-400',
      };
  }
}

export function getPaymentStatusMeta(status: PaymentStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'paid':
      return {
        label: 'پرداخت شده',
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'pending':
      return {
        label: 'در انتظار پرداخت',
        className: 'text-amber-700 dark:text-amber-400',
      };
    case 'failed':
      return {
        label: 'ناموفق',
        className: 'text-rose-700 dark:text-rose-400',
      };
    case 'not_required':
      return {
        label: 'پرداخت در محل',
        className: 'text-slate-500 dark:text-slate-400',
      };
  }
}
