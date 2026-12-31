import type {
  KeyKhalieDatabase,
  NotificationCategory,
  NotificationLog,
  NotificationLogType,
  User,
} from '@/src/types/contracts';

export function createSystemNotification(params: {
  tenantId?: string;
  appointmentId?: string;
  recipientRole: 'manager' | 'customer' | 'admin';
  recipientUserId?: string;
  recipientName: string;
  recipientPhone?: string;
  category: NotificationCategory;
  type: NotificationLogType;
  targetView?: string;
  targetId?: string;
  message: string;
  channel?: 'system' | 'sms';
  createdAt?: string;
}): NotificationLog {
  return {
    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tenantId: params.tenantId ?? '',
    appointmentId: params.appointmentId,
    recipientPhone: params.recipientPhone ?? '',
    recipientName: params.recipientName,
    recipientRole: params.recipientRole,
    recipientUserId: params.recipientUserId,
    channel: params.channel ?? 'system',
    category: params.category,
    type: params.type,
    targetView: params.targetView,
    targetId: params.targetId,
    message: params.message,
    status: 'sent',
    isRead: false,
    createdAt: params.createdAt ?? new Date().toISOString(),
  };
}

export function getUnreadNotificationsForAdmin(db: KeyKhalieDatabase): NotificationLog[] {
  return db.notifications.filter(
    (n) =>
      n.channel === 'system' &&
      !n.isRead &&
      n.recipientRole === 'admin',
  );
}

export function getUnreadNotificationsForUser(
  db: KeyKhalieDatabase,
  user: User | null,
  role: 'manager' | 'customer' | 'admin',
  tenantIds?: string[],
): NotificationLog[] {
  if (!user) return [];
  if (role === 'admin') return getUnreadNotificationsForAdmin(db);
  if (role === 'manager') {
    const allowed = new Set(tenantIds ?? []);
    return db.notifications.filter(
      (n) =>
        n.channel === 'system' &&
        !n.isRead &&
        n.recipientRole === 'manager' &&
        (n.recipientUserId === user.id || (n.tenantId && allowed.has(n.tenantId))),
    );
  }
  return db.notifications.filter(
    (n) =>
      n.channel === 'system' &&
      !n.isRead &&
      n.recipientRole === 'customer' &&
      (n.recipientUserId === user.id || (user.phone && n.recipientPhone === user.phone)),
  );
}
