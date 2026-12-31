import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { createSystemNotification } from '@/src/lib/notifications';
import { validateReviewInput } from '@/src/lib/reviews';
import type {
  ArticleComment,
  KeyKhalieDatabase,
  User,
} from '@/src/types/contracts';
import type { ToastType } from '@/src/components/ui/ToastHost';

interface UseCommunityActionsParams {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
}

export function useCommunityActions({
  db,
  updateDb,
  currentUser,
  pushToast,
}: UseCommunityActionsParams) {
  const handleSubmitReview = (payload: {
    appointmentId: string;
    tenantId: string;
    rating: number;
    comment: string;
  }): boolean => {
    if (!currentUser) return false;
    const appt = db.appointments.find(
      (a) =>
        a.id === payload.appointmentId &&
        a.customerId === currentUser.id &&
        a.status === 'completed',
    );
    if (!appt) {
      pushToast('ثبت امتیاز فقط برای نوبت‌های تکمیل‌شده خودتان مجاز است.', 'error');
      return false;
    }
    const validationErr = validateReviewInput(payload.rating, payload.comment);
    if (validationErr) {
      pushToast(validationErr, 'error');
      return false;
    }
    if ((db.reviews ?? []).some((r) => r.appointmentId === payload.appointmentId)) {
      pushToast('برای این نوبت قبلاً امتیاز ثبت شده است.', 'info');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === payload.tenantId);
    const reviewAlert = createSystemNotification({
      tenantId: payload.tenantId,
      appointmentId: payload.appointmentId,
      recipientRole: 'manager',
      recipientUserId: tenant?.ownerUserId,
      recipientName: currentUser.name,
      category: 'review',
      type: 'review_added',
      targetView: 'overview',
      targetId: payload.appointmentId,
      message: `${currentUser.name} امتیاز ${Math.round(payload.rating)} ستاره و نظر جدید ثبت کرد: «${payload.comment.trim().slice(0, 90)}»`,
    });
    updateDb((prev) => ({
      ...prev,
      reviews: [
        {
          id: `rev-${Date.now()}`,
          tenantId: payload.tenantId,
          appointmentId: payload.appointmentId,
          customerId: currentUser.id,
          customerName: currentUser.name,
          rating: Math.round(payload.rating),
          comment: payload.comment.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(prev.reviews ?? []),
      ],
      notifications: [reviewAlert, ...prev.notifications],
    }));
    pushToast('ممنون! امتیاز و نظر شما با موفقیت ثبت شد.');
    return true;
  };

  /** Direct review submission from TenantProfileView: allows customers with >= 1 non-cancelled booking */
  const handleSubmitTenantReview = (payload: {
    tenantId: string;
    appointmentId?: string;
    rating: number;
    comment: string;
  }): boolean => {
    if (!currentUser) return false;
    const eligible = db.appointments.filter(
      (a) =>
        a.tenantId === payload.tenantId &&
        a.customerId === currentUser.id &&
        a.status !== 'cancelled',
    );
    if (eligible.length === 0) {
      pushToast(
        'ثبت نظر فقط برای مشتریانی فعال است که حداقل یک بار از این مجموعه رزرو یا نوبت گرفته‌اند.',
        'error',
      );
      return false;
    }
    const validationErr = validateReviewInput(payload.rating, payload.comment);
    if (validationErr) {
      pushToast(validationErr, 'error');
      return false;
    }
    const chosenAppt =
      eligible.find((a) => a.id === payload.appointmentId) ?? eligible[0];
    const tenant = db.tenants.find((t) => t.id === payload.tenantId);
    const reviewAlert = createSystemNotification({
      tenantId: payload.tenantId,
      appointmentId: chosenAppt.id,
      recipientRole: 'manager',
      recipientUserId: tenant?.ownerUserId,
      recipientName: currentUser.name,
      category: 'review',
      type: 'review_added',
      targetView: 'overview',
      targetId: chosenAppt.id,
      message: `${currentUser.name} امتیاز ${Math.round(payload.rating)} ستاره و نظر جدید ثبت کرد: «${payload.comment.trim().slice(0, 90)}»`,
    });
    updateDb((prev) => ({
      ...prev,
      reviews: [
        {
          id: `rev-${Date.now()}`,
          tenantId: payload.tenantId,
          appointmentId: chosenAppt.id,
          customerId: currentUser.id,
          customerName: currentUser.name,
          rating: Math.round(payload.rating),
          comment: payload.comment.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(prev.reviews ?? []),
      ],
      notifications: [reviewAlert, ...prev.notifications],
    }));
    pushToast('ممنون! نظر و امتیاز شما ثبت شد و در پروفایل نمایش داده می‌شود.');
    return true;
  };

  const handleDeleteReview = (reviewId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      reviews: (prev.reviews ?? []).filter((r) => r.id !== reviewId),
    }));
    pushToast('نظر مشتری حذف شد.', 'info');
  };

  const handleAddArticleComment = (payload: {
    articleId: string;
    authorName: string;
    content: string;
  }): boolean => {
    const cleanName = payload.authorName.trim();
    const cleanContent = payload.content.trim();
    if (cleanName.length < 2) {
      pushToast('لطفاً نام خود را وارد کنید.', 'error');
      return false;
    }
    if (cleanContent.length < 4 || cleanContent.length > 800) {
      pushToast('متن دیدگاه باید بین ۴ تا ۸۰۰ کاراکتر باشد.', 'error');
      return false;
    }
    const newComment: ArticleComment = {
      id: `ac-${Date.now()}`,
      articleId: payload.articleId,
      authorName: cleanName,
      authorId: currentUser?.id,
      content: cleanContent,
      createdAt: new Date().toISOString(),
      status: 'approved',
    };
    updateDb((prev) => ({
      ...prev,
      articleComments: [newComment, ...(prev.articleComments ?? [])],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .submitArticleComment({
          articleId: payload.articleId,
          authorName: cleanName,
          content: cleanContent,
        })
        .catch(() => undefined);
    }
    pushToast('دیدگاه شما ثبت شد.');
    return true;
  };

  const handleModerateArticleComment = (
    commentId: string,
    action: 'approved' | 'pending' | 'delete',
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      articleComments:
        action === 'delete'
          ? (prev.articleComments ?? []).filter((c) => c.id !== commentId)
          : (prev.articleComments ?? []).map((c) =>
              c.id === commentId ? { ...c, status: action } : c,
            ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.moderateArticleComment(commentId, action).catch(() => undefined);
    }
    pushToast(
      action === 'delete'
        ? 'دیدگاه حذف شد.'
        : action === 'approved'
          ? 'دیدگاه تأیید شد.'
          : 'دیدگاه به صف بررسی منتقل شد.',
      'info',
    );
  };

  return {
    handleSubmitReview,
    handleSubmitTenantReview,
    handleDeleteReview,
    handleAddArticleComment,
    handleModerateArticleComment,
  };
}
