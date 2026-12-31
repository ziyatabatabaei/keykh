import { canUserManageTenant, getPlanUsage, hasFeature } from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import {
  formatJalaliDate,
  generateTrackingCode,
  resolveResourceForBooking,
  toPersianDigits,
} from '@/src/lib/booking';
import { playUiSound } from '@/src/lib/soundEffects';
import { getAppointmentStatusMeta } from '@/src/lib/statusLabels';
import {
  applyWalletRedemption,
  consumePendingWalletRedeem,
} from '@/src/lib/walletCheckout';
import {
  applyWaitlistAutoFillOnCancel,
  applyWalletCreditOnStatusChange,
} from '@/src/hooks/usePlatformGrowthActions';
import type {
  Appointment,
  AppointmentStatus,
  KeyKhalieDatabase,
  NotificationLog,
  ServiceItem,
  User,
} from '@/src/types/contracts';
import type { ToastType } from '@/src/components/ui/ToastHost';

export interface CreateAppointmentPayload {
  tenantId: string;
  service: ServiceItem;
  date: string;
  startTime: string;
  endTime: string;
  resourceId?: string;
  resourceName?: string;
  staffName?: string;
  note?: string;
  paidOnline: boolean;
  paymentMethod?: 'online' | 'in_person' | 'free';
  overridePrice?: number;
  partySize?: number;
  pricingBasis?: 'per_person' | 'per_table';
  durationMinutes?: number;
  depositPercent?: number;
  depositAmount?: number;
  remainingAmount?: number;
  freeCancelHours?: number;
  noShowPenaltyPercent?: number;
  discountCode?: string;
  discountAmount?: number;
  giftCardCode?: string;
  giftCardAmount?: number;
  intakeAnswers?: Record<string, string>;
  manualCustomer?: {
    customerId?: string;
    customerName: string;
    customerPhone: string;
    isManualByManager?: boolean;
  };
}

interface UseAppointmentActionsParams {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  openAuth: (mode?: 'login' | 'register', hint?: string) => void;
  pushToast: (text: string, type?: ToastType) => void;
}

export function useAppointmentActions({
  db,
  updateDb,
  currentUser,
  openAuth,
  pushToast,
}: UseAppointmentActionsParams) {
  const handleCreateAppointment = (
    payload: CreateAppointmentPayload,
  ): Appointment | null => {
    if (!currentUser) {
      openAuth('login', 'برای ثبت نهایی نوبت باید وارد حساب کاربری خود شوید.');
      return null;
    }
    const tenant = db.tenants.find((t) => t.id === payload.tenantId);
    if (!tenant) return null;

    const usage = getPlanUsage(db, tenant);
    if (!usage.canAcceptBooking) {
      pushToast('ظرفیت نوبت ماهانه این کسب‌وکار تکمیل شده است.', 'error');
      return null;
    }

    const effectiveDuration = Math.max(
      15,
      payload.durationMinutes ?? payload.service.durationMinutes,
    );

    const resolution = resolveResourceForBooking({
      tenant,
      date: payload.date,
      startTime: payload.startTime,
      durationMinutes: effectiveDuration,
      appointments: db.appointments,
      resources: db.resources,
      preferredResourceId: payload.resourceId,
      serviceId: payload.service.id,
    });
    if (!resolution.ok) {
      pushToast(resolution.error || 'این ساعت در حال حاضر قابل رزرو نیست.', 'error');
      return null;
    }

    const isAuthorizedManual =
      Boolean(payload.manualCustomer) &&
      canUserManageTenant(db, currentUser, payload.tenantId, 'action:manage_appointments');

    const targetCustomerId = isAuthorizedManual
      ? payload.manualCustomer?.customerId?.trim() || `manual-${Date.now()}`
      : currentUser.id;
    const targetCustomerName = isAuthorizedManual
      ? payload.manualCustomer!.customerName.trim()
      : currentUser.name;
    const targetCustomerPhone = isAuthorizedManual
      ? payload.manualCustomer!.customerPhone.trim()
      : currentUser.phone;

    const nowIso = new Date().toISOString();
    const resolvedName =
      payload.resourceName || resolution.resource?.name || payload.staffName;
    const effectivePrice =
      typeof payload.overridePrice === 'number' && payload.overridePrice >= 0
        ? payload.overridePrice
        : payload.service.price;
    const cleanIntakeAnswers =
      payload.intakeAnswers && Object.keys(payload.intakeAnswers).length > 0
        ? Object.fromEntries(
            Object.entries(payload.intakeAnswers)
              .map(([k, v]) => [k.trim(), v.trim().slice(0, 320)] as const)
              .filter(([k, v]) => Boolean(k) && Boolean(v)),
          )
        : undefined;
    const hasCleanIntake = Boolean(cleanIntakeAnswers && Object.keys(cleanIntakeAnswers).length > 0);
    const appointment: Appointment = {
      id: `a-${Date.now()}`,
      trackingCode: generateTrackingCode(),
      tenantId: payload.tenantId,
      serviceId: payload.service.id,
      serviceName: payload.service.name,
      customerId: targetCustomerId,
      customerName: targetCustomerName,
      customerPhone: targetCustomerPhone,
      isManualByManager: isAuthorizedManual || undefined,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationMinutes: effectiveDuration,
      price: effectivePrice,
      partySize: payload.partySize,
      pricingBasis: payload.pricingBasis,
      depositPercent: payload.depositPercent,
      depositAmount: payload.depositAmount,
      remainingAmount: payload.remainingAmount,
      freeCancelHours: payload.freeCancelHours,
      noShowPenaltyPercent: payload.noShowPenaltyPercent,
      discountCode: payload.discountCode,
      discountAmount: payload.discountAmount,
      giftCardCode: payload.giftCardCode,
      giftCardAmount: payload.giftCardAmount,
      resourceId: resolution.resource?.id ?? payload.resourceId,
      resourceName: resolvedName,
      staffName: resolvedName,
      note: payload.note,
      ...(hasCleanIntake ? { intakeAnswers: cleanIntakeAnswers } : {}),
      status: 'confirmed',
      paymentMethod:
        effectivePrice <= 0
          ? 'free'
          : payload.paidOnline
            ? 'online'
            : payload.paymentMethod === 'in_person'
              ? 'in_person'
              : (payload.paymentMethod ?? 'online'),
      paymentStatus:
        effectivePrice <= 0
          ? 'not_required'
          : payload.paidOnline
            ? 'paid'
            : payload.paymentMethod === 'in_person'
              ? 'pending'
              : 'not_required',
      createdAt: nowIso,
    };

    const smsEnabled = hasFeature(db, tenant, 'sms_reminder');
    const smsLogs: NotificationLog[] = smsEnabled
      ? [
          {
            id: `n-${Date.now()}-1`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'sms',
            type: 'booking_confirmed',
            message: `نوبت شما در ${tenant.name} برای خدمت ${payload.service.name} با کد ${appointment.trackingCode} تایید شد.`,
            status: 'sent',
            isRead: true,
            createdAt: nowIso,
          },
          {
            id: `n-${Date.now()}-2`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'sms',
            type: 'reminder_24h',
            message: `یادآور نوبت ${payload.service.name} در ${tenant.name} (کد ${appointment.trackingCode}).`,
            status: 'scheduled',
            isRead: true,
            createdAt: nowIso,
          },
        ]
      : [];

    const systemAlerts: NotificationLog[] = !isAuthorizedManual
      ? [
          {
            id: `n-mgr-${Date.now()}-3`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: tenant.phone,
            recipientName: tenant.name,
            recipientRole: 'manager',
            channel: 'system',
            type: 'new_booking',
            message: `رزرو جدید از ${targetCustomerName} برای «${payload.service.name}» (${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} · کد ${appointment.trackingCode}).`,
            status: 'sent',
            isRead: false,
            createdAt: nowIso,
          },
        ]
      : [
          {
            id: `n-cust-${Date.now()}-3`,
            tenantId: tenant.id,
            appointmentId: appointment.id,
            recipientPhone: targetCustomerPhone,
            recipientName: targetCustomerName,
            recipientRole: 'customer',
            recipientUserId: appointment.customerId,
            channel: 'system',
            type: 'booking_confirmed',
            message: `رزرو شما توسط ${tenant.name} برای «${payload.service.name}» (${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} · کد ${appointment.trackingCode}) ثبت شد.`,
            status: 'sent',
            isRead: false,
            createdAt: nowIso,
          },
        ];

    const newLogs: NotificationLog[] = [...systemAlerts, ...smsLogs];

    const requestedWalletRedeem = isAuthorizedManual
      ? 0
      : consumePendingWalletRedeem(payload.tenantId);
    const prevWalletsSnapshot = db.customerWallets;
    const prevWalletTxsSnapshot = db.walletTransactions;
    const walletRedeemDesc = `استفاده از کیف پول برای نوبت ${appointment.trackingCode}`;

    const scopeTenantId =
      tenant.parentTenantId &&
      tenant.branchLinkStatus !== 'pending' &&
      tenant.branchLinkStatus !== 'rejected'
        ? tenant.parentTenantId
        : tenant.id;
    const normPhone = targetCustomerPhone.replace(/[^\d]/g, '');
    const syncedPassportFields: Record<string, string> = {};
    if (hasCleanIntake && cleanIntakeAnswers) {
      const fieldsList = payload.service.intakeFields ?? [];
      for (const [key, ansVal] of Object.entries(cleanIntakeAnswers)) {
        const matched = fieldsList.find((f) => f.id === key || f.label === key || f.passportKey === key);
        const targetKey = (matched?.passportKey?.trim() || matched?.label?.trim() || key).slice(0, 64);
        if (targetKey) syncedPassportFields[targetKey] = ansVal.slice(0, 180);
      }
    }
    const shouldSyncPassport = Object.keys(syncedPassportFields).length > 0 && Boolean(normPhone);
    let syncedPassportEntry: KeyKhalieDatabase['servicePassports'] extends (infer U)[] | undefined ? U | null : never = null;

    updateDb((prev) => {
      let nextPassports = prev.servicePassports ?? [];
      if (shouldSyncPassport) {
        const existingIdx = nextPassports.findIndex(
          (p) =>
            p.scopeTenantId === scopeTenantId &&
            p.customerPhone.replace(/[^\d]/g, '') === normPhone,
        );
        if (existingIdx >= 0) {
          const existing = nextPassports[existingIdx];
          syncedPassportEntry = {
            ...existing,
            customerId: existing.customerId || targetCustomerId,
            fields: { ...existing.fields, ...syncedPassportFields },
            updatedAt: nowIso,
            updatedBy: targetCustomerName,
          };
          nextPassports = nextPassports.map((p, idx) => (idx === existingIdx ? syncedPassportEntry! : p));
        } else {
          syncedPassportEntry = {
            id: `sp-${Date.now()}`,
            scopeTenantId,
            customerPhone: targetCustomerPhone,
            customerId: targetCustomerId,
            vertical: tenant.categoryId,
            fields: syncedPassportFields,
            notes: `تکمیل خودکار از پرسشنامه رزرو ${payload.service.name}`,
            updatedAt: nowIso,
            updatedBy: targetCustomerName,
          };
          nextPassports = [syncedPassportEntry, ...nextPassports];
        }
      }
      const nextWaitlist = (prev.waitlist ?? []).map((w) =>
        (w.status === 'waiting' || w.status === 'notified') &&
        w.tenantId === payload.tenantId &&
        w.date === payload.date &&
        w.customerId === targetCustomerId
          ? { ...w, status: 'booked' as const }
          : w,
      );
      const nextBase: KeyKhalieDatabase = {
        ...prev,
        appointments: [appointment, ...prev.appointments],
        notifications: [...newLogs, ...prev.notifications],
        waitlist: nextWaitlist,
        ...(shouldSyncPassport ? { servicePassports: nextPassports } : {}),
        ...(payload.discountCode
          ? {
              discountCodes: (prev.discountCodes ?? []).map((dc) =>
                dc.tenantId === payload.tenantId && dc.code === payload.discountCode
                  ? { ...dc, usedCount: dc.usedCount + 1 }
                  : dc,
              ),
            }
          : {}),
        ...(payload.giftCardCode && (payload.giftCardAmount ?? 0) > 0
          ? {
              giftCards: (prev.giftCards ?? []).map((gf) => {
                if (gf.tenantId !== payload.tenantId || gf.code !== payload.giftCardCode) {
                  return gf;
                }
                const nextBal = Math.max(0, gf.remainingBalance - (payload.giftCardAmount ?? 0));
                return {
                  ...gf,
                  remainingBalance: nextBal,
                  status: nextBal <= 0 ? 'used' : 'active',
                };
              }),
            }
          : {}),
      };
      if (requestedWalletRedeem <= 0) return nextBase;
      return applyWalletRedemption(nextBase, {
        customerId: targetCustomerId,
        tenantId: payload.tenantId,
        amount: requestedWalletRedeem,
        description: walletRedeemDesc,
        appointmentId: appointment.id,
        nowIso,
      }).nextDb;
    });

    if (shouldSyncPassport && syncedPassportEntry && isWordPressApiEnabled()) {
      void apiClient.saveServicePassport(payload.tenantId, syncedPassportEntry).catch(() => undefined);
    }

    if (requestedWalletRedeem > 0 && isWordPressApiEnabled()) {
      void apiClient
        .adjustCustomerWallet(
          payload.tenantId,
          targetCustomerId,
          -requestedWalletRedeem,
          walletRedeemDesc,
        )
        .catch(() => {
          updateDb((prev) => ({
            ...prev,
            customerWallets: prevWalletsSnapshot,
            walletTransactions: prevWalletTxsSnapshot,
          }));
          pushToast('خطا در کسر موجودی کیف پول روی سرور.', 'error');
        });
    }

    if (isWordPressApiEnabled()) {
      void apiClient
        .createAppointment({
          tenantId: payload.tenantId,
          serviceId: payload.service.id,
          resourceId: appointment.resourceId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          staffName: appointment.staffName,
          note: payload.note,
          intakeAnswers: appointment.intakeAnswers,
          paidOnline: payload.paidOnline,
          partySize: payload.partySize,
          ...(isAuthorizedManual
            ? {
                customerName: targetCustomerName,
                customerPhone: targetCustomerPhone,
                isManualByManager: true,
              }
            : {}),
        })
        .catch(() => undefined);
    }

    playUiSound('success');
    pushToast(`نوبت با کد پیگیری ${appointment.trackingCode} ثبت شد.`);
    return appointment;
  };

  const handleUpdateAppointmentStatus = (id: string, status: AppointmentStatus) => {
    if (!currentUser) return;
    const appt = db.appointments.find((a) => a.id === id);
    if (!appt) return;
    const isAdmin = currentUser.role === 'admin';
    const isOwnerManager = canUserManageTenant(
      db,
      currentUser,
      appt.tenantId,
      'action:manage_appointments',
    );
    const isOwnerCustomer = appt.customerId === currentUser.id && status === 'cancelled';
    if (!isAdmin && !isOwnerManager && !isOwnerCustomer) {
      pushToast('شما مجاز به تغییر وضعیت این نوبت نیستید.', 'error');
      return;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    const statusLabel = getAppointmentStatusMeta(status).label;
    const nowIso = new Date().toISOString();
    const isByCustomer = isOwnerCustomer && !isOwnerManager && !isAdmin;
    const alertLog: NotificationLog = {
      id: `n-st-${Date.now()}`,
      tenantId: appt.tenantId,
      appointmentId: appt.id,
      recipientPhone: isByCustomer ? (tenant?.phone ?? '') : appt.customerPhone,
      recipientName: isByCustomer ? (tenant?.name ?? 'مدیر مجموعه') : appt.customerName,
      recipientRole: isByCustomer ? 'manager' : 'customer',
      recipientUserId: isByCustomer ? undefined : appt.customerId,
      channel: 'system',
      type: 'status_changed',
      message: isByCustomer
        ? `مشتری ${appt.customerName} وضعیت رزرو ${appt.trackingCode} (${appt.serviceName}) را به «${statusLabel}» تغییر داد.`
        : `وضعیت رزرو شما (${appt.trackingCode} · ${appt.serviceName}) توسط ${tenant?.name ?? 'کسب‌وکار'} به «${statusLabel}» تغییر کرد.`,
      status: 'sent',
      isRead: false,
      createdAt: nowIso,
    };
    let notifiedWaitlistName: string | null = null;
    let creditedWalletAmount = 0;
    let creditedWalletKind: 'cashback' | 'refund' | null = null;
    updateDb((prev) => {
      let nextDb: KeyKhalieDatabase = {
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
        notifications: [alertLog, ...prev.notifications],
      };
      if (status === 'cancelled' && appt.status !== 'cancelled') {
        const wl = applyWaitlistAutoFillOnCancel(nextDb, appt, nowIso);
        nextDb = wl.nextDb;
        notifiedWaitlistName = wl.notifiedEntry?.customerName ?? null;
      }
      const walletRes = applyWalletCreditOnStatusChange(nextDb, appt, status, nowIso);
      nextDb = walletRes.nextDb;
      creditedWalletAmount = walletRes.creditedAmount;
      creditedWalletKind = walletRes.creditKind;
      return nextDb;
    });
    if (isWordPressApiEnabled()) {
      void apiClient.updateAppointmentStatus(id, status).catch(() => undefined);
    }
    if (notifiedWaitlistName) {
      pushToast(`نفر اول لیست انتظار (${notifiedWaitlistName}) به‌صورت خودکار مطلع شد.`);
    } else if (creditedWalletAmount > 0) {
      pushToast(
        creditedWalletKind === 'refund'
          ? 'مبلغ واجد شرایط به کیف پول مشتری بازگشت داده شد.'
          : 'اعتبار کش‌بک نوبت تکمیل‌شده به کیف پول مشتری اضافه شد.',
      );
    } else {
      pushToast('وضعیت نوبت به‌روزرسانی شد.');
    }
  };

  const handleRescheduleAppointment = (payload: {
    appointmentId: string;
    date: string;
    startTime: string;
    endTime: string;
    resourceId?: string;
    resourceName?: string;
  }): boolean => {
    if (!currentUser) return false;
    const appt = db.appointments.find((a) => a.id === payload.appointmentId);
    if (!appt) return false;
    const isAuthorized =
      canUserManageTenant(db, currentUser, appt.tenantId, 'action:manage_appointments') ||
      appt.customerId === currentUser.id;
    if (!isAuthorized) {
      pushToast('شما مجاز به تغییر زمان این نوبت نیستید.', 'error');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    if (!tenant) return false;

    const resolution = resolveResourceForBooking({
      tenant,
      date: payload.date,
      startTime: payload.startTime,
      durationMinutes: appt.durationMinutes,
      appointments: db.appointments,
      resources: db.resources,
      preferredResourceId: payload.resourceId ?? appt.resourceId,
      serviceId: appt.serviceId,
      excludeAppointmentId: appt.id,
    });
    if (!resolution.ok) {
      pushToast(resolution.error || 'این بازه زمانی برای جابجایی آزاد نیست.', 'error');
      return false;
    }

    const resolvedName = payload.resourceName || resolution.resource?.name || appt.resourceName;
    const isByCustomer = currentUser.role === 'customer';
    const rescheduleLog: NotificationLog = {
      id: `n-rs-${Date.now()}`,
      tenantId: appt.tenantId,
      appointmentId: appt.id,
      recipientPhone: isByCustomer ? tenant.phone : appt.customerPhone,
      recipientName: isByCustomer ? tenant.name : appt.customerName,
      recipientRole: isByCustomer ? 'manager' : 'customer',
      recipientUserId: isByCustomer ? undefined : appt.customerId,
      channel: 'system',
      type: 'status_changed',
      message: isByCustomer
        ? `مشتری ${appt.customerName} زمان رزرو ${appt.trackingCode} را به ${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} منتقل کرد.`
        : `زمان رزرو شما (${appt.trackingCode}) توسط ${tenant.name} به ${formatJalaliDate(payload.date)} ساعت ${toPersianDigits(payload.startTime)} منتقل شد.`,
      status: 'sent',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appt.id
          ? {
              ...a,
              date: payload.date,
              startTime: payload.startTime,
              endTime: payload.endTime,
              resourceId: resolution.resource?.id ?? a.resourceId,
              resourceName: resolvedName,
              staffName: resolvedName ?? a.staffName,
            }
          : a,
      ),
      notifications: [rescheduleLog, ...prev.notifications],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .rescheduleAppointment({
          appointmentId: payload.appointmentId,
          date: payload.date,
          startTime: payload.startTime,
          endTime: payload.endTime,
          resourceId: resolution.resource?.id ?? appt.resourceId,
          resourceName: resolvedName,
        })
        .catch(() => undefined);
    }
    pushToast('زمان جدید نوبت با موفقیت ثبت شد.');
    return true;
  };

  const handleSendAppointmentMessage = (appointmentId: string, rawMessage: string): boolean => {
    if (!currentUser) return false;
    const message = rawMessage.trim();
    if (!message) {
      pushToast('متن پیام را وارد کنید.', 'error');
      return false;
    }
    const appt = db.appointments.find((a) => a.id === appointmentId);
    if (!appt) return false;
    const isAdmin = currentUser.role === 'admin';
    const isOwnerManager = canUserManageTenant(
      db,
      currentUser,
      appt.tenantId,
      'action:manage_appointments',
    );
    const isOwnerCustomer =
      currentUser.role === 'customer' &&
      (appt.customerId === currentUser.id ||
        (Boolean(currentUser.phone) && appt.customerPhone === currentUser.phone));
    if (!isAdmin && !isOwnerManager && !isOwnerCustomer) {
      pushToast('شما مجاز به ارسال پیام برای این رزرو نیستید.', 'error');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === appt.tenantId);
    const isFromCustomer = isOwnerCustomer && !isAdmin && !isOwnerManager;
    const log: NotificationLog = isFromCustomer
      ? {
          id: `n-cmsg-${Date.now()}`,
          tenantId: appt.tenantId,
          appointmentId: appt.id,
          recipientPhone: tenant?.phone ?? '',
          recipientName: tenant?.name ?? 'مدیر کسب‌وکار',
          recipientRole: 'manager',
          channel: 'system',
          type: 'customer_message',
          message: `${currentUser.name || appt.customerName}: ${message}`,
          status: 'sent',
          isRead: false,
          createdAt: new Date().toISOString(),
        }
      : {
          id: `n-msg-${Date.now()}`,
          tenantId: appt.tenantId,
          appointmentId: appt.id,
          recipientPhone: appt.customerPhone,
          recipientName: appt.customerName,
          recipientRole: 'customer',
          recipientUserId: appt.customerId,
          channel: 'system',
          type: 'manager_message',
          message: `${tenant?.name ? `${tenant.name}: ` : ''}${message}`,
          status: 'sent',
          isRead: false,
          createdAt: new Date().toISOString(),
        };
    updateDb((prev) => ({
      ...prev,
      notifications: [log, ...prev.notifications],
    }));
    pushToast(
      isFromCustomer
        ? 'پیام شما برای مدیر کسب‌وکار ارسال شد.'
        : `پیام برای ${appt.customerName} ارسال شد.`,
    );
    return true;
  };

  const handleMarkNotificationsRead = (filter: {
    role: 'manager' | 'customer' | 'admin';
    tenantId?: string;
    tenantIds?: string[];
    userId?: string;
    phone?: string;
    appointmentId?: string;
    notificationId?: string;
  }) => {
    updateDb((prev) => {
      let changed = false;
      const next = prev.notifications.map((n) => {
        if (n.isRead !== false) return n;
        if (filter.notificationId) {
          if (n.id !== filter.notificationId) return n;
          changed = true;
          return { ...n, isRead: true };
        }
        if (n.recipientRole !== filter.role) return n;
        if (filter.appointmentId && n.appointmentId !== filter.appointmentId) return n;
        if (filter.role === 'manager') {
          if (filter.tenantIds?.length && !filter.tenantIds.includes(n.tenantId)) return n;
          if (filter.tenantId && n.tenantId !== filter.tenantId) return n;
        }
        if (filter.role === 'customer') {
          const matchesUser =
            (filter.userId && n.recipientUserId === filter.userId) ||
            (filter.phone && n.recipientPhone === filter.phone);
          if (!matchesUser) return n;
        }
        changed = true;
        return { ...n, isRead: true };
      });
      return changed ? { ...prev, notifications: next } : prev;
    });
  };

  const handleJoinWaitlist = (payload: {
    tenantId: string;
    service: ServiceItem;
    date: string;
    desiredTime: string;
  }): boolean => {
    if (!currentUser) {
      openAuth('login', 'برای ثبت در لیست انتظار وارد حساب کاربری شوید.');
      return false;
    }
    const existing = (db.waitlist ?? []).some(
      (w) =>
        (w.status === 'waiting' || w.status === 'notified') &&
        w.customerId === currentUser.id &&
        w.tenantId === payload.tenantId &&
        w.date === payload.date &&
        w.desiredTime === payload.desiredTime,
    );
    if (existing) {
      pushToast('شما قبلاً برای این ساعت در لیست انتظار ثبت شده‌اید.', 'info');
      return false;
    }
    const tempId = `wl-${Date.now()}`;
    updateDb((prev) => ({
      ...prev,
      waitlist: [
        {
          id: tempId,
          tenantId: payload.tenantId,
          serviceId: payload.service.id,
          serviceName: payload.service.name,
          date: payload.date,
          desiredTime: payload.desiredTime,
          customerId: currentUser.id,
          customerName: currentUser.name,
          customerPhone: currentUser.phone,
          status: 'waiting',
          createdAt: new Date().toISOString(),
        },
        ...(prev.waitlist ?? []),
      ],
    }));
    void apiClient
      .joinWaitlist({
        tenantId: payload.tenantId,
        serviceId: payload.service.id,
        serviceName: payload.service.name,
        date: payload.date,
        desiredTime: payload.desiredTime,
      })
      .then((res) => {
        if (!res?.id) return;
        const serverId = res.id;
        updateDb((prev) => ({
          ...prev,
          waitlist: (prev.waitlist ?? []).map((w) => (w.id === tempId ? { ...w, id: serverId } : w)),
        }));
      })
      .catch(() => undefined);
    pushToast(`ساعت ${payload.desiredTime} در لیست انتظار شما ثبت شد.`);
    return true;
  };

  const handleLeaveWaitlist = (waitlistId: string) => {
    if (!currentUser) return;
    const entry = (db.waitlist ?? []).find((w) => w.id === waitlistId);
    if (!entry) return;
    if (entry.customerId !== currentUser.id && currentUser.role !== 'admin') {
      pushToast('شما مجاز به حذف این درخواست لیست انتظار نیستید.', 'error');
      return;
    }
    const wasNotified = entry.status === 'notified';
    const nowIso = new Date().toISOString();
    let escalatedName: string | null = null;
    updateDb((prev) => {
      const removedDb: KeyKhalieDatabase = {
        ...prev,
        waitlist: (prev.waitlist ?? []).filter((w) => w.id !== waitlistId),
      };
      if (!wasNotified) return removedDb;
      const wl = applyWaitlistAutoFillOnCancel(
        removedDb,
        {
          id: '',
          tenantId: entry.tenantId,
          date: entry.date,
          startTime: entry.desiredTime,
          serviceId: entry.serviceId,
        },
        nowIso,
      );
      escalatedName = wl.notifiedEntry?.customerName ?? null;
      return wl.nextDb;
    });
    void apiClient.leaveWaitlist(waitlistId).catch(() => undefined);
    if (escalatedName) {
      pushToast(`انصراف ثبت شد و فرصت رزرو بلافاصله به نفر بعدی (${escalatedName}) واگذار شد.`);
    } else {
      pushToast('درخواست شما از لیست انتظار حذف شد.');
    }
  };

  return {
    handleCreateAppointment,
    handleUpdateAppointmentStatus,
    handleRescheduleAppointment,
    handleSendAppointmentMessage,
    handleMarkNotificationsRead,
    handleJoinWaitlist,
    handleLeaveWaitlist,
  };
}
