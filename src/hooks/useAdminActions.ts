import { canUserManageTenant } from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { createSystemNotification } from '@/src/lib/notifications';
import { toPersianDigits } from '@/src/lib/booking';
import { hashPassword } from '@/src/lib/crypto';
import { validateStrictSlug } from '@/src/lib/formValidation';
import { generateTicketCode, validateTicketInput, validateTicketReply } from '@/src/lib/tickets';
import type { ToastType } from '@/src/components/ui/ToastHost';
import type {
  BusinessCategory,
  FeatureCatalogItem,
  KeyKhalieDatabase,
  NavActionType,
  NavMenuItem,
  NavSubMenuItem,
  PlanLimits,
  SiteConfig,
  SubscriptionPlan,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
} from '@/src/types/contracts';

interface UseAdminActionsArgs {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
  openAuth: (mode?: 'login' | 'register', message?: string) => void;
}

export function useAdminActions({
  db,
  updateDb,
  currentUser,
  pushToast,
  openAuth,
}: UseAdminActionsArgs) {
  const handleUpdateTenantOverrides = (
    tenantId: string,
    featureOverrides: Record<string, boolean>,
    limitOverrides: Partial<PlanLimits>,
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId ? { ...t, featureOverrides, limitOverrides } : t,
      ),
    }));
    pushToast('تنظیمات اختصاصی قابلیت‌ها و سهمیه برای این مدیر ذخیره شد.');
  };

  const handleUpdateSiteConfig = (siteConfig: SiteConfig) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      siteConfig,
    }));
    pushToast('تنظیمات محتوا و ساختار سایت ذخیره شد.');
  };

  const handleSubmitContactMessage = (payload: {
    name: string;
    phone: string;
    email?: string;
    subject: string;
    message: string;
  }): { ok: boolean; error?: string } => {
    if (payload.name.trim().length < 2) {
      return { ok: false, error: 'لطفاً نام خود را کامل وارد کنید.' };
    }
    if (payload.phone.trim().length < 8) {
      return { ok: false, error: 'شماره تماس معتبر وارد کنید.' };
    }
    if (payload.subject.trim().length < 3) {
      return { ok: false, error: 'موضوع پیام نباید کمتر از ۳ کاراکتر باشد.' };
    }
    if (payload.message.trim().length < 10) {
      return { ok: false, error: 'متن پیام باید حداقل ۱۰ کاراکتر باشد.' };
    }
    updateDb((prev) => ({
      ...prev,
      contactMessages: [
        {
          id: `cm-${Date.now()}`,
          name: payload.name.trim(),
          phone: payload.phone.trim(),
          email: payload.email?.trim() || undefined,
          subject: payload.subject.trim(),
          message: payload.message.trim(),
          status: 'new',
          createdAt: new Date().toISOString(),
        },
        ...(prev.contactMessages ?? []),
      ],
    }));
    pushToast('پیام شما با موفقیت ارسال شد و در صندوق مدیریت ثبت گردید.');
    return { ok: true };
  };

  const handleMarkContactMessageReviewed = (messageId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      contactMessages: (prev.contactMessages ?? []).map((m) =>
        m.id === messageId ? { ...m, status: 'reviewed' } : m,
      ),
    }));
    pushToast('وضعیت پیام به «بررسی‌شده» تغییر یافت.', 'info');
  };

  const handleChangeTenantPlan = (tenantId: string, planId: string) => {
    if (!canUserManageTenant(db, currentUser, tenantId)) {
      pushToast('مجاز به تغییر پلن این کسب‌وکار نیستید.', 'error');
      return;
    }
    const plan = db.plans.find((p) => p.id === planId);
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, planId } : t)),
    }));
    pushToast(`پلن کسب‌وکار به «${plan?.name ?? planId}» تغییر کرد.`);
  };

  const handleToggleTenantActive = (tenantId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, isActive: !t.isActive } : t)),
    }));
    pushToast('وضعیت فعال بودن کسب‌وکار تغییر کرد.', 'info');
  };

  const handleToggleTenantVerified = (tenantId: string) => {
    if (currentUser?.role !== 'admin') return;
    const target = db.tenants.find((t) => t.id === tenantId);
    if (!target) return;
    const nextVerified = !target.isVerifiedByAdmin;
    const verifyAlert = createSystemNotification({
      tenantId,
      recipientRole: 'manager',
      recipientUserId: target.ownerUserId,
      recipientName: target.name,
      category: 'system',
      type: 'system_alert',
      targetView: 'overview',
      message: nextVerified
        ? `نشان تایید اصالت (تیک آبی) برای «${target.name}» فعال شد.`
        : `نشان تایید اصالت از «${target.name}» برداشته شد.`,
    });
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId ? { ...t, isVerifiedByAdmin: nextVerified } : t,
      ),
      notifications: [verifyAlert, ...prev.notifications],
    }));
    if (isWordPressApiEnabled()) {
      const prevVerified = Boolean(target.isVerifiedByAdmin);
      void apiClient.toggleTenantVerified(tenantId, nextVerified).catch((err) => {
        updateDb((prev) => ({
          ...prev,
          tenants: prev.tenants.map((t) =>
            t.id === tenantId ? { ...t, isVerifiedByAdmin: prevVerified } : t,
          ),
        }));
        pushToast(
          err instanceof Error && err.message.trim()
            ? err.message
            : 'خطا در ثبت نشان تایید روی سرور؛ وضعیت قبلی بازگردانده شد.',
          'error',
        );
      });
    }
    pushToast(
      nextVerified
        ? `نشان تایید پلتفرم برای «${target.name}» فعال شد.`
        : `نشان تایید پلتفرم از «${target.name}» برداشته شد.`,
      nextVerified ? 'success' : 'info',
    );
  };

  const handleUpdateTenantDomainStatus = (
    tenantId: string,
    status: 'pending_dns' | 'active' | 'unconfigured',
  ) => {
    if (currentUser?.role !== 'admin') return;
    const target = db.tenants.find((t) => t.id === tenantId);
    if (!target || !target.customDomain) return;
    const prevStatus = target.customDomainStatus ?? 'pending_dns';
    const domainAlert = createSystemNotification({
      tenantId,
      recipientRole: 'manager',
      recipientUserId: target.ownerUserId,
      recipientName: target.name,
      category: 'domain',
      type: 'domain_event',
      targetView: 'profile',
      message:
        status === 'active'
          ? `دامنه اختصاصی «${target.customDomain}» تایید و فعال شد.`
          : status === 'pending_dns'
            ? `دامنه «${target.customDomain}» در انتظار بررسی مجدد DNS قرار گرفت.`
            : `وضعیت دامنه «${target.customDomain}» به تنظیم‌نشده تغییر کرد.`,
    });
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId ? { ...t, customDomainStatus: status } : t,
      ),
      notifications: [domainAlert, ...prev.notifications],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .updateTenant({
          ...target,
          customDomainStatus: status,
        })
        .catch((err: unknown) => {
          updateDb((prev) => ({
            ...prev,
            tenants: prev.tenants.map((t) =>
              t.id === tenantId ? { ...t, customDomainStatus: prevStatus } : t,
            ),
          }));
          pushToast(
            err instanceof Error && err.message.trim()
              ? err.message
              : 'خطا در به‌روزرسانی وضعیت دامنه اختصاصی روی سرور.',
            'error',
          );
        });
    }
    pushToast(
      status === 'active'
        ? `دامنه اختصاصی «${target.customDomain}» تایید و فعال شد.`
        : status === 'pending_dns'
          ? `دامنه «${target.customDomain}» به حالت انتظار DNS بازگشت.`
          : `دامنه «${target.customDomain}» غیرفعال شد.`,
      status === 'active' ? 'success' : 'info',
    );
  };

  const handleAddCategory = (cat: Omit<BusinessCategory, 'id'>) => {
    if (currentUser?.role !== 'admin') return;
    const slugCheck = validateStrictSlug(cat.slug, { required: true, minLength: 2 });
    if (!slugCheck.valid) {
      pushToast(slugCheck.error || 'اسلاگ انگلیسی معتبر نیست.', 'error');
      return;
    }
    if (db.categories.some((c) => c.slug === slugCheck.normalized)) {
      pushToast('این اسلاگ دسته‌بندی قبلاً وجود دارد.', 'error');
      return;
    }
    const created: BusinessCategory = {
      ...cat,
      name: cat.name.trim(),
      shortName: cat.shortName?.trim() || undefined,
      slug: slugCheck.normalized,
      description: cat.description.trim() || `خدمات تخصصی ${cat.name.trim()}`,
      serviceLabel: cat.serviceLabel.trim() || 'خدمت',
      bookingNoun: cat.bookingNoun?.trim() || 'نوبت',
      bookingVerb: cat.bookingVerb.trim() || 'رزرو نوبت',
      id: `cat-${Date.now()}`,
    };
    const nextCategories = [...db.categories, created];
    updateDb((prev) => ({
      ...prev,
      categories: [...prev.categories, created],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateCategories(nextCategories).catch(() => undefined);
    }
    pushToast(`دسته‌بندی «${created.name}» اضافه شد.`);
  };

  const handleToggleCategoryActive = (catId: string) => {
    if (currentUser?.role !== 'admin') return;
    const nextCategories = db.categories.map((c) =>
      c.id === catId ? { ...c, isActive: !c.isActive } : c,
    );
    updateDb((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === catId ? { ...c, isActive: !c.isActive } : c,
      ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateCategories(nextCategories).catch(() => undefined);
    }
  };

  const handleUpdateCategory = (
    catId: string,
    patch: Partial<Omit<BusinessCategory, 'id'>>,
  ): { error?: string } => {
    if (currentUser?.role !== 'admin') {
      return { error: 'فقط ادمین کل مجاز به ویرایش دسته‌بندی است.' };
    }
    const existing = db.categories.find((c) => c.id === catId);
    if (!existing) {
      return { error: 'دسته‌بندی مورد نظر یافت نشد.' };
    }

    let normalizedName = existing.name;
    if (patch.name !== undefined) {
      normalizedName = patch.name.trim();
      if (normalizedName.length < 2) {
        return { error: 'نام دسته‌بندی باید حداقل ۲ کاراکتر باشد.' };
      }
    }

    let normalizedSlug = existing.slug;
    if (patch.slug !== undefined) {
      const slugCheck = validateStrictSlug(patch.slug, { required: true, minLength: 2 });
      if (!slugCheck.valid) {
        return { error: slugCheck.error || 'اسلاگ انگلیسی معتبر نیست.' };
      }
      normalizedSlug = slugCheck.normalized;
      if (db.categories.some((c) => c.id !== catId && c.slug === normalizedSlug)) {
        return { error: 'این اسلاگ قبلاً برای دسته‌بندی دیگری ثبت شده است.' };
      }
    }

    const normalizedPatch: Partial<BusinessCategory> = {
      ...patch,
      ...(patch.name !== undefined ? { name: normalizedName } : {}),
      ...(patch.slug !== undefined ? { slug: normalizedSlug } : {}),
      ...(patch.shortName !== undefined
        ? { shortName: patch.shortName.trim() || undefined }
        : {}),
      ...(patch.description !== undefined
        ? { description: patch.description.trim() }
        : {}),
      ...(patch.serviceLabel !== undefined
        ? { serviceLabel: patch.serviceLabel.trim() || existing.serviceLabel }
        : {}),
      ...(patch.bookingNoun !== undefined
        ? { bookingNoun: patch.bookingNoun.trim() || 'نوبت' }
        : {}),
      ...(patch.bookingVerb !== undefined
        ? { bookingVerb: patch.bookingVerb.trim() || existing.bookingVerb }
        : {}),
      ...(patch.coverImage !== undefined
        ? { coverImage: patch.coverImage.trim() || existing.coverImage }
        : {}),
      ...('streetImage' in patch
        ? { streetImage: patch.streetImage?.trim() || undefined }
        : {}),
    };

    const nextCategories = db.categories.map((c) =>
      c.id === catId ? { ...c, ...normalizedPatch } : c,
    );
    updateDb((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === catId ? { ...c, ...normalizedPatch } : c,
      ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateCategories(nextCategories).catch(() => undefined);
    }
    pushToast(`دسته‌بندی «${normalizedName}» با موفقیت به‌روزرسانی شد.`);
    return {};
  };

  const handleUpdateCategoryImage = (
    catId: string,
    streetImage: string | undefined,
  ) => {
    if (currentUser?.role !== 'admin') return;
    const nextCategories = db.categories.map((c) =>
      c.id === catId
        ? {
            ...c,
            streetImage,
            ...(streetImage ? { coverImage: streetImage } : {}),
          }
        : c,
    );
    updateDb((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === catId
          ? {
              ...c,
              streetImage,
              ...(streetImage ? { coverImage: streetImage } : {}),
            }
          : c,
      ),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateCategories(nextCategories).catch(() => undefined);
    }
    pushToast(
      streetImage
        ? 'تصویر ویترین دسته‌بندی با موفقیت ذخیره شد.'
        : 'تصویر دسته‌بندی به حالت پیش‌فرض بازگردانی شد.',
    );
  };

  const handleToggleGlobalFeature = (featureKey: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      featureCatalog: prev.featureCatalog.map((f) =>
        f.key === featureKey ? { ...f, globallyEnabled: !f.globallyEnabled } : f,
      ),
    }));
    pushToast('وضعیت سراسری قابلیت به‌روزرسانی شد.', 'info');
  };

  const handleAddFeatureCatalogItem = (item: FeatureCatalogItem) => {
    if (currentUser?.role !== 'admin') return;
    if (db.featureCatalog.some((f) => f.key === item.key)) {
      pushToast('این کلید قابلیت در کاتالوگ وجود دارد.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      featureCatalog: [...prev.featureCatalog, item],
      plans: prev.plans.map((p) => ({
        ...p,
        features: { ...p.features, [item.key]: false },
      })),
    }));
    pushToast(`قابلیت «${item.name}» به کاتالوگ اضافه شد.`);
  };

  const handleUpdatePlan = (updatedPlan: SubscriptionPlan) => {
    if (currentUser?.role !== 'admin') return;
    const nextPlans = db.plans.map((p) => (p.id === updatedPlan.id ? updatedPlan : p));
    updateDb((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === updatedPlan.id ? updatedPlan : p)),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updatePlans(nextPlans).catch(() => undefined);
    }
  };

  const handleCreatePlan = (newPlan: SubscriptionPlan) => {
    if (currentUser?.role !== 'admin') return;
    if (db.plans.some((p) => p.id === newPlan.id)) {
      pushToast('شناسه این پلن قبلاً ثبت شده است.', 'error');
      return;
    }
    const nextPlans = [...db.plans, newPlan];
    updateDb((prev) => ({
      ...prev,
      plans: [...prev.plans, newPlan],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updatePlans(nextPlans).catch(() => undefined);
    }
    pushToast(`پلن «${newPlan.name}» با موفقیت اضافه شد.`);
  };

  const handleDeletePlan = (planId: string) => {
    if (currentUser?.role !== 'admin') return;
    const assignedTenants = db.tenants.filter((t) => t.planId === planId);
    if (assignedTenants.length > 0) {
      pushToast(
        `ابتدا پلن ${toPersianDigits(assignedTenants.length)} کسب‌وکار فعال روی این پلن را تغییر دهید.`,
        'error',
      );
      return;
    }
    const nextPlans = db.plans.filter((p) => p.id !== planId);
    updateDb((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== planId),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updatePlans(nextPlans).catch(() => undefined);
    }
    pushToast('پلن اشتراک حذف شد.', 'info');
  };

  const handleAdminUpdateUser = async (
    userId: string,
    patch: {
      name: string;
      phone: string;
      email?: string;
      city?: string;
      bio?: string;
      specialtyTitle?: string;
      role: UserRole;
      tenantId?: string;
      isDisabled?: boolean;
      adminNote?: string;
      newPassword?: string;
    },
  ): Promise<{ error?: string }> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { error: 'فقط ادمین کل مجاز به ویرایش حساب کاربران است.' };
    }
    const targetUser = db.users.find((u) => u.id === userId);
    if (!targetUser) {
      return { error: 'کاربر مورد نظر یافت نشد.' };
    }
    const cleanName = patch.name.trim();
    const cleanPhone = patch.phone.trim();
    const cleanEmail = patch.email?.trim() || undefined;
    if (cleanName.length < 2) {
      return { error: 'نام کاربر باید حداقل ۲ کاراکتر باشد.' };
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      return { error: 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.' };
    }
    const phoneConflict = db.users.some((u) => u.id !== userId && u.phone === cleanPhone);
    if (phoneConflict) {
      return { error: 'این شماره موبایل برای کاربر دیگری ثبت شده است.' };
    }
    if (cleanEmail) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);
      if (!emailOk) {
        return { error: 'فرمت ایمیل وارد‌شده معتبر نیست.' };
      }
      const emailConflict = db.users.some(
        (u) => u.id !== userId && u.email && u.email.toLowerCase() === cleanEmail.toLowerCase(),
      );
      if (emailConflict) {
        return { error: 'این ایمیل برای کاربر دیگری ثبت شده است.' };
      }
    }
    if (userId === currentUser.id && patch.isDisabled) {
      return { error: 'امکان غیرفعال‌کردن حساب ادمین فعلی خودتان وجود ندارد.' };
    }
    if (userId === currentUser.id && patch.role !== 'admin') {
      return { error: 'امکان تغییر نقش حساب ادمین فعلی خودتان وجود ندارد.' };
    }
    let nextPasswordHash = targetUser.passwordHash;
    const rawNewPassword = patch.newPassword?.trim() ?? '';
    if (rawNewPassword.length > 0) {
      if (rawNewPassword.length < 6) {
        return { error: 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.' };
      }
      nextPasswordHash = await hashPassword(rawNewPassword);
    }
    const linkedTenantId =
      patch.role === 'manager' ? patch.tenantId?.trim() || undefined : undefined;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              name: cleanName,
              phone: cleanPhone,
              email: cleanEmail,
              city: patch.city?.trim() || undefined,
              bio: patch.bio?.trim() || undefined,
              specialtyTitle: patch.specialtyTitle?.trim() || undefined,
              role: patch.role,
              tenantId: linkedTenantId,
              tenantIds: linkedTenantId
                ? Array.from(new Set([...(u.tenantIds ?? []), linkedTenantId]))
                : u.tenantIds,
              isDisabled: Boolean(patch.isDisabled),
              adminNote: patch.adminNote?.trim() || undefined,
              passwordHash: nextPasswordHash,
            }
          : u,
      ),
    }));
    pushToast(`اطلاعات کاربر «${cleanName}» با موفقیت به‌روزرسانی شد.`);
    return {};
  };

  const handleAddNavItem = (
    label: string,
    actionType: NavActionType,
    target: string,
    extra?: { iconName?: NavMenuItem['iconName']; customIconUrl?: string },
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: [
        ...prev.navMenu,
        {
          id: `nav-${Date.now()}`,
          label,
          actionType,
          target,
          iconName: extra?.iconName || undefined,
          customIconUrl: extra?.customIconUrl?.trim() || undefined,
          isVisible: true,
          children: [],
        },
      ],
    }));
    pushToast(`منوی «${label}» به هدر اضافه شد.`);
  };

  const handleToggleNavItem = (menuId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: prev.navMenu.map((m) =>
        m.id === menuId ? { ...m, isVisible: !m.isVisible } : m,
      ),
    }));
  };

  const handleUpdateNavItem = (
    menuId: string,
    patch: {
      label: string;
      actionType: NavActionType;
      target: string;
      iconName?: NavMenuItem['iconName'];
      customIconUrl?: string;
    },
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: prev.navMenu.map((m) =>
        m.id === menuId
          ? {
              ...m,
              label: patch.label,
              actionType: patch.actionType,
              target: patch.target,
              iconName: patch.iconName || undefined,
              customIconUrl: patch.customIconUrl?.trim() || undefined,
            }
          : m,
      ),
    }));
    pushToast(`منوی «${patch.label}» به‌روزرسانی شد.`);
  };

  const handleDeleteNavItem = (menuId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: prev.navMenu.filter((m) => m.id !== menuId),
    }));
    pushToast('منو از هدر حذف شد.', 'info');
  };

  const handleAddSubMenuItem = (
    menuId: string,
    sub: Omit<NavSubMenuItem, 'id' | 'isVisible'>,
  ) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: prev.navMenu.map((m) =>
        m.id === menuId
          ? {
              ...m,
              children: [
                ...m.children,
                {
                  ...sub,
                  id: `sub-${Date.now()}`,
                  isVisible: true,
                },
              ],
            }
          : m,
      ),
    }));
    pushToast(`زیرمنوی «${sub.label}» اضافه شد.`);
  };

  const handleDeleteSubMenuItem = (menuId: string, subId: string) => {
    if (currentUser?.role !== 'admin') return;
    updateDb((prev) => ({
      ...prev,
      navMenu: prev.navMenu.map((m) =>
        m.id === menuId
          ? { ...m, children: m.children.filter((c) => c.id !== subId) }
          : m,
      ),
    }));
  };

  const handleCreateTicket = (payload: {
    tenantId: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    message: string;
  }): boolean => {
    if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin')) {
      openAuth('login', 'فقط مدیران کسب‌وکار می‌توانند تیکت پشتیبانی ثبت کنند.');
      return false;
    }
    if (!canUserManageTenant(db, currentUser, payload.tenantId)) {
      pushToast('امکان ثبت تیکت برای کسب‌وکار دیگر وجود ندارد.', 'error');
      return false;
    }
    const tenant = db.tenants.find((t) => t.id === payload.tenantId);
    if (!tenant) return false;
    const validationErr = validateTicketInput(payload.subject, payload.message);
    if (validationErr) {
      pushToast(validationErr, 'error');
      return false;
    }
    const nowIso = new Date().toISOString();
    const ticketCode = generateTicketCode();
    const ticketAlert = createSystemNotification({
      tenantId: tenant.id,
      recipientRole: 'admin',
      recipientName: tenant.name,
      category: 'ticket',
      type: 'ticket_created',
      targetView: 'tickets',
      targetId: ticketCode,
      message: `تیکت جدید ${ticketCode} از «${tenant.name}»: ${payload.subject.trim()}`,
    });
    updateDb((prev) => ({
      ...prev,
      tickets: [
        {
          id: `tk-${Date.now()}`,
          ticketCode,
          tenantId: tenant.id,
          tenantName: tenant.name,
          managerUserId: currentUser.id,
          managerName: currentUser.name,
          subject: payload.subject.trim(),
          category: payload.category,
          priority: payload.priority,
          status: 'open',
          createdAt: nowIso,
          updatedAt: nowIso,
          replies: [
            {
              id: `tkr-${Date.now()}`,
              senderRole: 'manager',
              senderName: currentUser.name,
              message: payload.message.trim(),
              createdAt: nowIso,
            },
          ],
        },
        ...(prev.tickets ?? []),
      ],
      notifications: [ticketAlert, ...prev.notifications],
    }));
    pushToast(`تیکت شما با کد ${ticketCode} برای تیم کی خالیه ثبت شد.`);
    return true;
  };

  const handleReplyTicket = (ticketId: string, message: string): boolean => {
    if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin')) {
      return false;
    }
    const ticket = (db.tickets ?? []).find((t) => t.id === ticketId);
    if (!ticket) return false;
    if (!canUserManageTenant(db, currentUser, ticket.tenantId)) {
      pushToast('دسترسی به این تیکت مجاز نیست.', 'error');
      return false;
    }
    const err = validateTicketReply(message);
    if (err) {
      pushToast(err, 'error');
      return false;
    }
    const nowIso = new Date().toISOString();
    const senderRole: 'manager' | 'admin' = currentUser.role === 'admin' ? 'admin' : 'manager';
    const replyAlert = createSystemNotification({
      tenantId: ticket.tenantId,
      recipientRole: senderRole === 'admin' ? 'manager' : 'admin',
      recipientUserId: senderRole === 'admin' ? ticket.managerUserId : undefined,
      recipientName: senderRole === 'admin' ? ticket.managerName : ticket.tenantName,
      category: 'ticket',
      type: 'ticket_replied',
      targetView: 'tickets',
      targetId: ticket.id,
      message:
        senderRole === 'admin'
          ? `پاسخ پشتیبانی برای تیکت «${ticket.subject}» ثبت شد.`
          : `پاسخ جدید از «${ticket.tenantName}» روی تیکت «${ticket.subject}».`,
    });
    updateDb((prev) => ({
      ...prev,
      tickets: (prev.tickets ?? []).map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: senderRole === 'admin' ? 'answered' : 'open',
              updatedAt: nowIso,
              replies: [
                ...t.replies,
                {
                  id: `tkr-${Date.now()}`,
                  senderRole,
                  senderName: senderRole === 'admin' ? 'پشتیبانی کی خالیه' : currentUser.name,
                  message: message.trim(),
                  createdAt: nowIso,
                },
              ],
            }
          : t,
      ),
      notifications: [replyAlert, ...prev.notifications],
    }));
    pushToast(
      senderRole === 'admin' ? 'پاسخ پشتیبانی برای مدیر ارسال شد.' : 'پیام شما به تیکت اضافه شد.',
    );
    return true;
  };

  const handleUpdateTicketStatus = (ticketId: string, status: TicketStatus) => {
    if (!currentUser || (currentUser.role !== 'manager' && currentUser.role !== 'admin')) {
      return;
    }
    const ticket = (db.tickets ?? []).find((t) => t.id === ticketId);
    if (!ticket) return;
    if (currentUser.role === 'manager') {
      if (!canUserManageTenant(db, currentUser, ticket.tenantId) || status !== 'closed') return;
    }
    const statusAlert =
      currentUser.role === 'admin'
        ? createSystemNotification({
            tenantId: ticket.tenantId,
            recipientRole: 'manager',
            recipientUserId: ticket.managerUserId,
            recipientName: ticket.managerName,
            category: 'ticket',
            type: 'ticket_replied',
            targetView: 'tickets',
            targetId: ticket.id,
            message: `وضعیت تیکت «${ticket.subject}» توسط پشتیبانی به «${status === 'closed' ? 'بسته' : status === 'answered' ? 'پاسخ‌داده‌شده' : 'باز'}» تغییر کرد.`,
          })
        : null;
    updateDb((prev) => ({
      ...prev,
      tickets: (prev.tickets ?? []).map((t) =>
        t.id === ticketId ? { ...t, status, updatedAt: new Date().toISOString() } : t,
      ),
      ...(statusAlert ? { notifications: [statusAlert, ...prev.notifications] } : {}),
    }));
    pushToast('وضعیت تیکت به‌روزرسانی شد.', 'info');
  };

  return {
    handleUpdateTenantOverrides,
    handleUpdateSiteConfig,
    handleSubmitContactMessage,
    handleMarkContactMessageReviewed,
    handleChangeTenantPlan,
    handleToggleTenantActive,
    handleToggleTenantVerified,
    handleUpdateTenantDomainStatus,
    handleAddCategory,
    handleToggleCategoryActive,
    handleUpdateCategory,
    handleUpdateCategoryImage,
    handleToggleGlobalFeature,
    handleAddFeatureCatalogItem,
    handleUpdatePlan,
    handleCreatePlan,
    handleDeletePlan,
    handleAdminUpdateUser,
    handleAddNavItem,
    handleToggleNavItem,
    handleUpdateNavItem,
    handleDeleteNavItem,
    handleAddSubMenuItem,
    handleDeleteSubMenuItem,
    handleCreateTicket,
    handleReplyTicket,
    handleUpdateTicketStatus,
  };
}
