import { useCallback } from 'react';
import { canUserManageTenant } from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { generateSecureId } from '@/src/lib/crypto';
import { createSystemNotification } from '@/src/lib/notifications';
import {
  computeCashbackAmount,
  computeEligibleRefundAmount,
  DEFAULT_WAITLIST_OFFER_MINUTES,
  findNextWaitlistMatch,
  resolveWalletScopeTenantId,
  SMS_CREDIT_PACKS,
} from '@/src/lib/phase4Helpers';
import {
  planDayDelayCascade,
  resolvePassportScopeTenantId,
} from '@/src/lib/phase5Helpers';
import {
  computeZeroWaitCompensation,
  DEFAULT_ZERO_WAIT_MINUTES,
  getNextWalkInTicketNumber,
} from '@/src/lib/phase6Helpers';
import { normalizeCustomerPhone } from '@/src/lib/customerCrm';
import { createDefaultSmsRules, DEFAULT_LOYALTY_CONFIG } from '@/src/lib/marketingAndOffers';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';
import type { ToastType } from '@/src/components/ui/ToastHost';
import type {
  Appointment,
  AppointmentStatus,
  CustomerOnWaySignal,
  CustomerWallet,
  KeyKhalieDatabase,
  NotificationLog,
  ServicePassportEntry,
  TenantGrowthConfig,
  User,
  WaitlistEntry,
  WalkInQueueEntry,
  WalkInQueueStatus,
  WalletTransaction,
} from '@/src/types/contracts';

export interface Phase6ActionsApi {
  handleCheckInAppointment: (appointmentId: string) => { ok: boolean; error?: string };
  handleStartAppointmentService: (
    appointmentId: string,
    thresholdMinutes?: number,
  ) => { ok: boolean; error?: string; compensationAmount?: number };
  handleAddWalkInTicket: (
    tenantId: string,
    payload: { customerName: string; customerPhone?: string; serviceName?: string },
  ) => { ok: boolean; error?: string; entry?: WalkInQueueEntry };
  handleUpdateWalkInStatus: (
    tenantId: string,
    ticketId: string,
    status: WalkInQueueStatus,
  ) => { ok: boolean; error?: string };
}

interface UsePlatformGrowthActionsArgs {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
}

function extractGrowthErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return fallback;
}

export function applyWaitlistAutoFillOnCancel(
  prev: KeyKhalieDatabase,
  cancelledAppt: Pick<Appointment, 'id' | 'tenantId' | 'date' | 'startTime' | 'serviceId'>,
  nowIso: string = new Date().toISOString(),
  excludeIds?: Set<string>,
): { nextDb: KeyKhalieDatabase; notifiedEntry: WaitlistEntry | null } {
  const match = findNextWaitlistMatch(prev, cancelledAppt, excludeIds);
  if (!match) {
    return { nextDb: prev, notifiedEntry: null };
  }

  const nowMs = Date.parse(nowIso) || Date.now();
  const offerExpiresAt = new Date(nowMs + DEFAULT_WAITLIST_OFFER_MINUTES * 60_000).toISOString();
  const tenant = prev.tenants.find((t) => t.id === cancelledAppt.tenantId);
  const waitlistLog = createSystemNotification({
    tenantId: cancelledAppt.tenantId, appointmentId: cancelledAppt.id || `waitlist-${match.id}`,
    recipientPhone: match.customerPhone, recipientName: match.customerName, recipientRole: 'customer', recipientUserId: match.customerId,
    category: 'waitlist', type: 'waitlist_opened', targetView: 'tenant', targetId: tenant?.slug ?? cancelledAppt.tenantId, createdAt: nowIso,
    message: `یک زمان در تاریخ ${cancelledAppt.date} ساعت ${cancelledAppt.startTime} برای «${tenant?.name ?? 'کسب‌وکار'}» (${match.serviceName}) آزاد شد. تا ${toPersianDigits(DEFAULT_WAITLIST_OFFER_MINUTES)} دقیقه آینده برای رزرو سریع اقدام کنید؛ در غیر این صورت نوبت خودکار به نفر بعدی واگذار می‌شود.`,
  });

  const updatedEntry: WaitlistEntry = {
    ...match,
    status: 'notified',
    notifiedAt: nowIso,
    offerExpiresAt,
  };

  return {
    notifiedEntry: updatedEntry,
    nextDb: {
      ...prev,
      waitlist: (prev.waitlist ?? []).map((w) => (w.id === match.id ? updatedEntry : w)),
      notifications: [waitlistLog, ...prev.notifications],
    },
  };
}

export function applyWalletCreditOnStatusChange(
  prev: KeyKhalieDatabase,
  appt: Appointment,
  nextStatus: AppointmentStatus,
  nowIso: string = new Date().toISOString(),
): {
  nextDb: KeyKhalieDatabase;
  creditedAmount: number;
  creditKind: 'cashback' | 'refund' | null;
} {
  if (appt.status === nextStatus) {
    return { nextDb: prev, creditedAmount: 0, creditKind: null };
  }

  let delta = 0;
  let txType: WalletTransaction['type'] | null = null;
  let description = '';

  if (nextStatus === 'completed') {
    const rootGrowth = prev.tenantGrowth?.find((g) => g.tenantId === resolveWalletScopeTenantId(prev, appt.tenantId));
    const localGrowth = prev.tenantGrowth?.find((g) => g.tenantId === appt.tenantId);
    const loyaltyCfg = localGrowth?.loyalty ?? rootGrowth?.loyalty;
    if (loyaltyCfg?.enabled && (loyaltyCfg.cashbackPercent ?? 0) > 0) {
      delta = computeCashbackAmount(appt.price, loyaltyCfg.cashbackPercent);
      txType = 'cashback';
      description = `کش‌بک نوبت تکمیل‌شده (${appt.trackingCode})`;
    }
  } else if (nextStatus === 'cancelled') {
    const refund = computeEligibleRefundAmount(appt, Date.parse(nowIso) || Date.now());
    if (refund > 0) {
      delta = refund;
      txType = 'refund';
      description = `بازگشت بیعانه/مبلغ نوبت لغوشده (${appt.trackingCode}) به کیف پول`;
    }
  }

  if (!txType || delta <= 0) {
    return { nextDb: prev, creditedAmount: 0, creditKind: null };
  }

  // Prevent duplicate cashback/refund for the same appointment & type
  const alreadyCredited = (prev.walletTransactions ?? []).some(
    (tx) => tx.appointmentId === appt.id && tx.type === txType,
  );
  if (alreadyCredited) {
    return { nextDb: prev, creditedAmount: 0, creditKind: null };
  }

  const scopeTenantId = resolveWalletScopeTenantId(prev, appt.tenantId);
  const existingWallet = prev.customerWallets?.find(
    (w) => w.customerId === appt.customerId && w.scopeTenantId === scopeTenantId,
  );
  const walletId = existingWallet?.id ?? `wal-${appt.customerId}-${scopeTenantId}`;

  const nextWallet: CustomerWallet = existingWallet
    ? {
        ...existingWallet,
        balance: existingWallet.balance + delta,
        totalEarned: existingWallet.totalEarned + delta,
        updatedAt: nowIso,
      }
    : {
        id: walletId,
        customerId: appt.customerId,
        scopeTenantId,
        balance: delta,
        totalEarned: delta,
        totalSpent: 0,
        updatedAt: nowIso,
      };

  const tx: WalletTransaction = {
    id: generateSecureId('wtx'),
    walletId,
    customerId: appt.customerId,
    tenantId: appt.tenantId,
    type: txType,
    amount: delta,
    description,
    appointmentId: appt.id,
    createdAt: nowIso,
  };

  const walletLog = createSystemNotification({
    tenantId: appt.tenantId, appointmentId: appt.id, recipientRole: 'customer', recipientUserId: appt.customerId,
    recipientName: appt.customerName, recipientPhone: appt.customerPhone, category: 'wallet', type: 'wallet_updated',
    targetView: 'wallet', targetId: walletId, createdAt: nowIso,
    message: txType === 'refund' ? `مبلغ ${formatPersianPrice(delta)} بابت بازگشت وجه نوبت (${appt.trackingCode}) به کیف پول شما واریز شد.` : `مبلغ ${formatPersianPrice(delta)} کش‌بک وفاداری بابت نوبت (${appt.trackingCode}) به کیف پول شما واریز شد.`,
  });

  return {
    creditedAmount: delta,
    creditKind: txType === 'refund' ? 'refund' : 'cashback',
    nextDb: {
      ...prev,
      customerWallets: existingWallet
        ? (prev.customerWallets ?? []).map((w) => (w.id === walletId ? nextWallet : w))
        : [nextWallet, ...(prev.customerWallets ?? [])],
      walletTransactions: [tx, ...(prev.walletTransactions ?? [])],
      notifications: [walletLog, ...prev.notifications],
    },
  };
}

export function applyZeroWaitCheckInCompensation(
  prev: KeyKhalieDatabase,
  appt: Appointment,
  serviceStartedAtIso: string,
  thresholdMinutes: number = DEFAULT_ZERO_WAIT_MINUTES,
): {
  nextDb: KeyKhalieDatabase;
  waitMinutes: number;
  compensationAmount: number;
  duplicateBlocked: boolean;
} {
  const evalResult = computeZeroWaitCompensation(appt, serviceStartedAtIso, thresholdMinutes);
  const markerDesc = `جبران ضمانت بدون معطلی (${appt.trackingCode})`;
  const alreadyCompensated = (prev.walletTransactions ?? []).some(
    (tx) =>
      tx.appointmentId === appt.id &&
      tx.type === 'refund' &&
      tx.description.includes('بدون معطلی'),
  );

  const compensationAmount =
    evalResult.exceeded && evalResult.compensationAmount > 0 && !alreadyCompensated
      ? evalResult.compensationAmount
      : 0;

  const updatedAppointments = prev.appointments.map((item) =>
    item.id === appt.id
      ? {
          ...item,
          serviceStartedAt: serviceStartedAtIso,
          zeroWaitThresholdMinutes: evalResult.thresholdMinutes,
          waitDelayMinutes: evalResult.waitMinutes,
          ...(compensationAmount > 0
            ? { compensationAmount }
            : alreadyCompensated && item.compensationAmount
              ? { compensationAmount: item.compensationAmount }
              : {}),
        }
      : item,
  );

  if (compensationAmount <= 0) {
    return {
      nextDb: { ...prev, appointments: updatedAppointments },
      waitMinutes: evalResult.waitMinutes,
      compensationAmount: 0,
      duplicateBlocked: alreadyCompensated,
    };
  }

  const scopeTenantId = resolveWalletScopeTenantId(prev, appt.tenantId);
  const existingWallet = prev.customerWallets?.find(
    (w) => w.customerId === appt.customerId && w.scopeTenantId === scopeTenantId,
  );
  const walletId = existingWallet?.id ?? `wal-${appt.customerId}-${scopeTenantId}`;
  const nextWallet: CustomerWallet = existingWallet
    ? {
        ...existingWallet,
        balance: existingWallet.balance + compensationAmount,
        totalEarned: existingWallet.totalEarned + compensationAmount,
        updatedAt: serviceStartedAtIso,
      }
    : {
        id: walletId,
        customerId: appt.customerId,
        scopeTenantId,
        balance: compensationAmount,
        totalEarned: compensationAmount,
        totalSpent: 0,
        updatedAt: serviceStartedAtIso,
      };

  const tx: WalletTransaction = {
    id: generateSecureId('wtx-zw'),
    walletId,
    customerId: appt.customerId,
    tenantId: appt.tenantId,
    type: 'refund',
    amount: compensationAmount,
    description: `${markerDesc} — ${toPersianDigits(evalResult.waitMinutes)} دقیقه انتظار`,
    appointmentId: appt.id,
    createdAt: serviceStartedAtIso,
  };

  const log = createSystemNotification({
    tenantId: appt.tenantId, appointmentId: appt.id, recipientPhone: appt.customerPhone, recipientName: appt.customerName,
    recipientRole: 'customer', recipientUserId: appt.customerId, category: 'wallet', type: 'wallet_updated',
    targetView: 'wallet', targetId: walletId, createdAt: serviceStartedAtIso,
    message: `با پوزش بابت ${toPersianDigits(evalResult.waitMinutes)} دقیقه معطلی، مبلغ ${formatPersianPrice(compensationAmount)} به عنوان جبران ضمانت بدون معطلی به کیف پول شما واریز شد.`,
  });

  return {
    waitMinutes: evalResult.waitMinutes,
    compensationAmount,
    duplicateBlocked: false,
    nextDb: {
      ...prev,
      appointments: updatedAppointments,
      customerWallets: existingWallet
        ? (prev.customerWallets ?? []).map((w) => (w.id === walletId ? nextWallet : w))
        : [nextWallet, ...(prev.customerWallets ?? [])],
      walletTransactions: [tx, ...(prev.walletTransactions ?? [])],
      notifications: [log, ...prev.notifications],
    },
  };
}

function buildDefaultGrowthConfig(tenantId: string, nowIso: string): TenantGrowthConfig {
  return {
    tenantId,
    finance: {
      fixedMonthlyCost: 0,
      variableCostPercent: 10,
      staffCommissionPercent: 30,
    },
    smsRules: createDefaultSmsRules(),
    loyalty: DEFAULT_LOYALTY_CONFIG,
    nfcStand: {
      standTitle: 'رزرو آنلاین بدون معطلی',
      tagline: 'اسکن کنید و سریع نوبت بگیرید',
      ctaLabel: 'مشاهده ساعت‌های آزاد',
      cardTheme: 'accent',
      includeQrFallback: true,
    },
    smsCredits: 100,
    smsCreditsTotalPurchased: 100,
    updatedAt: nowIso,
  };
}

export function usePlatformGrowthActions({
  db,
  updateDb,
  currentUser,
  pushToast,
}: UsePlatformGrowthActionsArgs) {
  const handlePurchaseSmsCredits = useCallback(
    (tenantId: string, packId: string): { ok: boolean; error?: string } => {
      if (!currentUser) {
        pushToast('برای خرید بسته پیامک وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'tab:marketing');
      if (!canManage) {
        pushToast('شما دسترسی خرید اعتبار پیامک برای این شعبه را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }

      const pack = SMS_CREDIT_PACKS.find((p) => p.id === packId);
      if (!pack) {
        pushToast('بسته پیامک انتخاب‌شده معتبر نیست.', 'error');
        return { ok: false, error: 'بسته نامعتبر.' };
      }

      const prevGrowth = db.tenantGrowth?.find((g) => g.tenantId === tenantId);
      const nowIso = new Date().toISOString();

      updateDb((prev) => {
        const current =
          prev.tenantGrowth?.find((g) => g.tenantId === tenantId) ??
          buildDefaultGrowthConfig(tenantId, nowIso);
        const nextCredits = (current.smsCredits ?? 100) + pack.credits;
        const nextTotal = (current.smsCreditsTotalPurchased ?? 100) + pack.credits;
        const nextRecord: TenantGrowthConfig = {
          ...current,
          smsCredits: nextCredits,
          smsCreditsTotalPurchased: nextTotal,
          updatedAt: nowIso,
        };
        const exists = Boolean(prev.tenantGrowth?.some((g) => g.tenantId === tenantId));
        return {
          ...prev,
          tenantGrowth: exists
            ? (prev.tenantGrowth ?? []).map((g) => (g.tenantId === tenantId ? nextRecord : g))
            : [nextRecord, ...(prev.tenantGrowth ?? [])],
        };
      });

      if (isWordPressApiEnabled()) {
        void apiClient.purchaseSmsCredits(tenantId, packId).catch((err) => {
          updateDb((prev) => ({
            ...prev,
            tenantGrowth: prevGrowth
              ? (prev.tenantGrowth ?? []).map((g) => (g.tenantId === tenantId ? prevGrowth : g))
              : (prev.tenantGrowth ?? []).filter((g) => g.tenantId !== tenantId),
          }));
          pushToast(
            extractGrowthErrorMessage(err, 'خطا در ثبت خرید اعتبار پیامک روی سرور.'),
            'error',
          );
        });
      }

      playUiSound('success');
      pushToast(`اعتبار ${pack.title} (شبیه‌سازی پیش‌نمایش) به پنل اضافه شد.`);
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleAdjustCustomerWallet = useCallback(
    (
      tenantId: string,
      customerId: string,
      delta: number,
      description: string,
    ): { ok: boolean; error?: string } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'tab:marketing');
      if (!canManage) {
        pushToast('شما دسترسی تعدیل کیف پول مشتری را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }

      const roundedDelta = Math.round(delta);
      if (!Number.isFinite(roundedDelta) || roundedDelta === 0) {
        return { ok: false, error: 'مبلغ نامعتبر است.' };
      }

      const prevWallets = db.customerWallets ?? [];
      const prevTxs = db.walletTransactions ?? [];
      const nowIso = new Date().toISOString();
      const scopeTenantId = resolveWalletScopeTenantId(db, tenantId);
      const existing = prevWallets.find(
        (w) => w.customerId === customerId && w.scopeTenantId === scopeTenantId,
      );
      const nextBalance = Math.max(0, (existing?.balance ?? 0) + roundedDelta);
      const effectiveDelta = nextBalance - (existing?.balance ?? 0);
      if (effectiveDelta === 0) {
        return { ok: false, error: 'موجودی کافی برای کسر وجود ندارد.' };
      }

      const walletId = existing?.id ?? `wal-${customerId}-${scopeTenantId}`;
      const nextWallet: CustomerWallet = {
        id: walletId,
        customerId,
        scopeTenantId,
        balance: nextBalance,
        totalEarned: (existing?.totalEarned ?? 0) + Math.max(0, effectiveDelta),
        totalSpent: (existing?.totalSpent ?? 0) + Math.max(0, -effectiveDelta),
        updatedAt: nowIso,
      };
      const tx: WalletTransaction = {
        id: generateSecureId('wtx'),
        walletId,
        customerId,
        tenantId,
        type: effectiveDelta > 0 ? 'manual_credit' : 'manual_debit',
        amount: effectiveDelta,
        description:
          description.trim() ||
          `${effectiveDelta > 0 ? 'شارژ' : 'کسر'} دستی (${formatPersianPrice(Math.abs(effectiveDelta))})`,
        createdAt: nowIso,
      };

      const targetCustomer = db.users.find((u) => u.id === customerId);
      const targetTenant = db.tenants.find((t) => t.id === tenantId);
      const manualWalletLog = createSystemNotification({
        tenantId, recipientRole: 'customer', recipientUserId: customerId,
        recipientName: targetCustomer?.name ?? 'مشتری', recipientPhone: targetCustomer?.phone ?? '',
        category: 'wallet', type: 'wallet_updated', targetView: 'wallet', targetId: walletId,
        message: `موجودی کیف پول شما در «${targetTenant?.name ?? 'کسب‌وکار'}» به میزان ${formatPersianPrice(Math.abs(effectiveDelta))} ${effectiveDelta > 0 ? 'افزایش' : 'کاهش'} یافت (${tx.description}).`,
      });

      updateDb((prev) => ({
        ...prev,
        customerWallets: existing
          ? (prev.customerWallets ?? []).map((w) => (w.id === walletId ? nextWallet : w))
          : [nextWallet, ...(prev.customerWallets ?? [])],
        walletTransactions: [tx, ...(prev.walletTransactions ?? [])],
        notifications: [manualWalletLog, ...prev.notifications],
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .adjustCustomerWallet(tenantId, customerId, effectiveDelta, tx.description)
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              customerWallets: prevWallets,
              walletTransactions: prevTxs,
            }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در به‌روزرسانی کیف پول مشتری روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast('موجودی کیف پول مشتری به‌روزرسانی شد.');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleSaveServicePassport = useCallback(
    (
      tenantId: string,
      payload: {
        customerPhone: string;
        customerId?: string;
        vertical: string;
        fields: Record<string, string>;
        notes: string;
      },
    ): { ok: boolean; error?: string } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'tab:customers');
      if (!canManage) {
        pushToast('شما دسترسی ویرایش پاسپورت خدمت را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }
      const normalized = normalizeCustomerPhone(payload.customerPhone);
      if (!normalized) {
        return { ok: false, error: 'شماره مشتری معتبر نیست.' };
      }

      const prevPassports = db.servicePassports ?? [];
      const scopeTenantId = resolvePassportScopeTenantId(db, tenantId);
      const existing = prevPassports.find(
        (p) => p.scopeTenantId === scopeTenantId && normalizeCustomerPhone(p.customerPhone) === normalized,
      );
      const nowIso = new Date().toISOString();
      const entry: ServicePassportEntry = {
        id: existing?.id ?? `psp-${scopeTenantId}-${normalized}`,
        scopeTenantId,
        customerPhone: normalized,
        customerId: payload.customerId ?? existing?.customerId,
        vertical: payload.vertical,
        fields: payload.fields,
        notes: payload.notes,
        updatedAt: nowIso,
        updatedBy: currentUser.name,
      };

      updateDb((prev) => ({
        ...prev,
        servicePassports: existing
          ? (prev.servicePassports ?? []).map((p) => (p.id === entry.id ? entry : p))
          : [entry, ...(prev.servicePassports ?? [])],
      }));

      if (isWordPressApiEnabled()) {
        void apiClient.saveServicePassport(tenantId, entry).catch((err) => {
          updateDb((prev) => ({ ...prev, servicePassports: prevPassports }));
          pushToast(
            extractGrowthErrorMessage(err, 'خطا در ذخیره پاسپورت خدمت روی سرور.'),
            'error',
          );
        });
      }

      playUiSound('success');
      pushToast('پاسپورت خدمت مشتری ذخیره شد.');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleShiftDaySchedule = useCallback(
    (tenantId: string, date: string, fromStartTime: string, delayMinutes: number) => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return;
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_appointments');
      if (!canManage) {
        pushToast('شما دسترسی جابجایی برنامه روزانه را ندارید.', 'error');
        return;
      }

      const plan = planDayDelayCascade(db, tenantId, date, fromStartTime, delayMinutes);
      if (plan.length === 0) {
        pushToast('نوبت فعالی برای جابجایی در این بازه پیدا نشد.');
        return;
      }

      const prevAppointments = db.appointments;
      const prevNotifications = db.notifications;
      const planMap = new Map(plan.map((item) => [item.appointmentId, item]));
      const nowIso = new Date().toISOString();
      const tenant = db.tenants.find((t) => t.id === tenantId);

      const newLogs: NotificationLog[] = plan.map((item) => ({
        id: generateSecureId('n-dly'),
        tenantId,
        appointmentId: item.appointmentId,
        recipientPhone: item.customerPhone,
        recipientName: item.customerName,
        recipientRole: 'customer',
        recipientUserId: item.customerId,
        channel: 'system',
        type: 'status_changed',
        message: `با پوزش، نوبت شما در «${tenant?.name ?? 'کسب‌وکار'}» (${item.trackingCode}) با ${toPersianDigits(delayMinutes)} دقیقه تاخیر از ساعت ${toPersianDigits(item.oldStartTime)} به ساعت ${toPersianDigits(item.newStartTime)} منتقل شد.`,
        status: 'sent',
        isRead: false,
        createdAt: nowIso,
      }));

      updateDb((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => {
          const shift = planMap.get(a.id);
          return shift ? { ...a, startTime: shift.newStartTime, endTime: shift.newEndTime } : a;
        }),
        notifications: [...newLogs, ...prev.notifications],
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .triggerDelayCascade(tenantId, { date, fromStartTime, delayMinutes })
          .catch((err) => {
            updateDb((prev) => ({
              ...prev,
              appointments: prevAppointments,
              notifications: prevNotifications,
            }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در اعمال تاخیر زنده روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(
        `${toPersianDigits(plan.length)} نوبت با تاخیر ${toPersianDigits(delayMinutes)} دقیقه جابجا و اعلان برای مشتریان ثبت شد.`,
      );
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleSendOnWaySignal = useCallback(
    (tenantId: string, desiredTime: string, etaMinutes: number) => {
      const tenant = db.tenants.find((t) => t.id === tenantId);
      if (!tenant) return;
      const nowIso = new Date().toISOString();
      const signal: CustomerOnWaySignal = {
        id: generateSecureId('onw'),
        tenantId,
        customerId: currentUser?.id,
        customerName: currentUser?.name ?? 'مشتری مهمان',
        customerPhone: currentUser?.phone,
        desiredTime,
        etaMinutes: Math.max(5, Math.min(120, Math.round(etaMinutes))),
        createdAt: nowIso,
      };
      const alertLog: NotificationLog = {
        id: generateSecureId('n-onw'),
        tenantId,
        appointmentId: signal.id,
        recipientPhone: tenant.phone,
        recipientName: tenant.name,
        recipientRole: 'manager',
        channel: 'system',
        type: 'status_changed',
        message: `«دارم میام!» — ${signal.customerName} اعلام کرد حدود ${toPersianDigits(signal.etaMinutes)} دقیقه دیگر برای ساعت ${toPersianDigits(desiredTime)} به مجموعه می‌رسد.`,
        status: 'sent',
        isRead: false,
        createdAt: nowIso,
      };
      updateDb((prev) => ({
        ...prev,
        onWaySignals: [signal, ...(prev.onWaySignals ?? [])].slice(0, 100),
        notifications: [alertLog, ...prev.notifications],
      }));
      playUiSound('success');
      pushToast(`اطلاع «دارم میام!» برای «${tenant.name}» ارسال شد.`);
    },
    [currentUser, db.tenants, pushToast, updateDb],
  );

  const handleCheckInAppointment = useCallback(
    (appointmentId: string): { ok: boolean; error?: string } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const appt = db.appointments.find((a) => a.id === appointmentId);
      if (!appt) {
        pushToast('نوبت مورد نظر یافت نشد.', 'error');
        return { ok: false, error: 'نوبت نامعتبر.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments');
      if (!canManage) {
        pushToast('شما دسترسی ثبت ورود مشتری را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }

      const prevAppointments = db.appointments;
      const nowIso = new Date().toISOString();
      updateDb((prev) => ({
        ...prev,
        appointments: prev.appointments.map((item) =>
          item.id === appointmentId
            ? {
                ...item,
                checkedInAt: item.checkedInAt ?? nowIso,
                zeroWaitThresholdMinutes: item.zeroWaitThresholdMinutes ?? DEFAULT_ZERO_WAIT_MINUTES,
              }
            : item,
        ),
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .checkInAppointment(appt.tenantId, appointmentId, {
            phase: 'check_in',
            timestamp: nowIso,
          })
          .catch((err) => {
            updateDb((prev) => ({ ...prev, appointments: prevAppointments }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در ثبت ورود مشتری روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`ورود «${appt.customerName}» ثبت شد و تایمر ضمانت بدون معطلی فعال گردید.`);
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleStartAppointmentService = useCallback(
    (
      appointmentId: string,
      thresholdMinutes: number = DEFAULT_ZERO_WAIT_MINUTES,
    ): { ok: boolean; error?: string; compensationAmount?: number } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const appt = db.appointments.find((a) => a.id === appointmentId);
      if (!appt) {
        pushToast('نوبت مورد نظر یافت نشد.', 'error');
        return { ok: false, error: 'نوبت نامعتبر.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments');
      if (!canManage) {
        pushToast('شما دسترسی ثبت شروع سرویس را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }
      if (!appt.checkedInAt) {
        pushToast('ابتدا ورود مشتری (QR) را ثبت کنید.', 'error');
        return { ok: false, error: 'ورود ثبت نشده است.' };
      }

      const prevSnapshot = {
        appointments: db.appointments,
        customerWallets: db.customerWallets,
        walletTransactions: db.walletTransactions,
        notifications: db.notifications,
      };
      const nowIso = new Date().toISOString();
      const computed = applyZeroWaitCheckInCompensation(db, appt, nowIso, thresholdMinutes);

      updateDb((prev) =>
        applyZeroWaitCheckInCompensation(prev, appt, nowIso, thresholdMinutes).nextDb,
      );

      if (isWordPressApiEnabled()) {
        void apiClient
          .checkInAppointment(appt.tenantId, appointmentId, {
            phase: 'start',
            timestamp: nowIso,
            thresholdMinutes,
          })
          .catch((err) => {
            updateDb((prev) => ({ ...prev, ...prevSnapshot }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در ثبت شروع سرویس روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      if (computed.compensationAmount > 0) {
        pushToast(
          `شروع سرویس ثبت شد. به‌علت ${toPersianDigits(computed.waitMinutes)} دقیقه انتظار، ${formatPersianPrice(computed.compensationAmount)} جبران به کیف پول مشتری واریز شد.`,
        );
      } else {
        pushToast(`شروع سرویس با انتظار ${toPersianDigits(computed.waitMinutes)} دقیقه ثبت شد.`);
      }
      return { ok: true, compensationAmount: computed.compensationAmount };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleAddWalkInTicket = useCallback(
    (
      tenantId: string,
      payload: { customerName: string; customerPhone?: string; serviceName?: string },
    ): { ok: boolean; error?: string; entry?: WalkInQueueEntry } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_appointments');
      if (!canManage) {
        pushToast('شما دسترسی مدیریت صف حضوری این شعبه را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }
      const cleanName = payload.customerName.trim();
      if (!cleanName) {
        return { ok: false, error: 'نام مشتری الزامی است.' };
      }

      const prevQueue = db.walkInQueue ?? [];
      const entry: WalkInQueueEntry = {
        id: generateSecureId('wkq'),
        tenantId,
        number: getNextWalkInTicketNumber(prevQueue, tenantId),
        customerName: cleanName,
        customerPhone: payload.customerPhone?.trim() || undefined,
        serviceName: payload.serviceName?.trim() || undefined,
        status: 'waiting',
        createdAt: new Date().toISOString(),
      };

      updateDb((prev) => ({
        ...prev,
        walkInQueue: [entry, ...(prev.walkInQueue ?? [])],
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .mutateWalkInQueue(tenantId, {
            action: 'add',
            customerName: entry.customerName,
            customerPhone: entry.customerPhone,
            serviceName: entry.serviceName,
          })
          .catch((err) => {
            updateDb((prev) => ({ ...prev, walkInQueue: prevQueue }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در صدور نوبت صف حضوری روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      pushToast(`شماره ${toPersianDigits(entry.number)} برای «${entry.customerName}» صادر شد.`);
      return { ok: true, entry };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleUpdateWalkInStatus = useCallback(
    (
      tenantId: string,
      ticketId: string,
      status: WalkInQueueStatus,
    ): { ok: boolean; error?: string } => {
      if (!currentUser) {
        pushToast('لطفاً ابتدا وارد حساب کاربری شوید.', 'error');
        return { ok: false, error: 'احراز هویت نشده است.' };
      }
      const canManage =
        currentUser.role === 'admin' ||
        canUserManageTenant(db, currentUser, tenantId, 'action:manage_appointments');
      if (!canManage) {
        pushToast('شما دسترسی تغییر وضعیت صف حضوری را ندارید.', 'error');
        return { ok: false, error: 'عدم دسترسی.' };
      }

      const prevQueue = db.walkInQueue ?? [];
      updateDb((prev) => ({
        ...prev,
        walkInQueue: (prev.walkInQueue ?? []).map((item) =>
          item.id === ticketId && item.tenantId === tenantId ? { ...item, status } : item,
        ),
      }));

      if (isWordPressApiEnabled()) {
        void apiClient
          .mutateWalkInQueue(tenantId, { action: 'status', ticketId, status })
          .catch((err) => {
            updateDb((prev) => ({ ...prev, walkInQueue: prevQueue }));
            pushToast(
              extractGrowthErrorMessage(err, 'خطا در به‌روزرسانی وضعیت صف حضوری روی سرور.'),
              'error',
            );
          });
      }

      playUiSound('success');
      return { ok: true };
    },
    [currentUser, db, pushToast, updateDb],
  );

  const phase6Actions: Phase6ActionsApi = {
    handleCheckInAppointment,
    handleStartAppointmentService,
    handleAddWalkInTicket,
    handleUpdateWalkInStatus,
  };

  return {
    handlePurchaseSmsCredits,
    handleAdjustCustomerWallet,
    handleSaveServicePassport,
    handleShiftDaySchedule,
    handleSendOnWaySignal,
    phase6Actions,
  };
}
