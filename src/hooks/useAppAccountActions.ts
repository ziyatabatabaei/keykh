import { Dispatch, MutableRefObject, SetStateAction, useCallback } from 'react';
import {
  AppView,
  DateScheduleOverride,
  KeyKhalieDatabase,
  User,
  WorkingDay,
} from '@/src/types/contracts';
import { generateSecureId } from '@/src/lib/crypto';
import { canUserManageTenant } from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { playUiSound } from '@/src/lib/soundEffects';
import {
  buildRegistrationMutation,
  type RegisterUserOrBusinessPayload,
} from '@/src/lib/registrationHelper';
import { clearCachedCustomerAppointments } from '@/src/lib/offlineCache';
import type { RouteState } from '@/src/lib/routing';
import type { ToastType } from '@/src/components/ui/ToastHost';

export interface UseAppAccountActionsParams {
  db: KeyKhalieDatabase;
  setDb: Dispatch<SetStateAction<KeyKhalieDatabase>>;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  activeView: AppView;
  isSandboxRuntime: boolean;
  sandboxHydratedRef: MutableRefObject<boolean>;
  setCurrentUserId: Dispatch<SetStateAction<string | null>>;
  setActiveView: Dispatch<SetStateAction<AppView>>;
  onClearManagerTabRequest: () => void;
  navigate: (view: AppView) => void;
  syncBrowserUrl: (route: RouteState) => void;
  openAuth: (mode?: 'login' | 'register', message?: string) => void;
  pushToast: (text: string, type?: ToastType) => void;
}

export function useAppAccountActions({
  db,
  setDb,
  updateDb,
  currentUser,
  activeView,
  isSandboxRuntime,
  sandboxHydratedRef,
  setCurrentUserId,
  setActiveView,
  onClearManagerTabRequest,
  navigate,
  syncBrowserUrl,
  openAuth,
  pushToast,
}: UseAppAccountActionsParams) {
  const handleLogin = useCallback(
    (user: User) => {
      playUiSound('success');
      setCurrentUserId(user.id);
      onClearManagerTabRequest();
      pushToast(`خوش آمدید، ${user.name}`);
    },
    [onClearManagerTabRequest, pushToast, setCurrentUserId],
  );

  const handleLogout = useCallback(() => {
    setCurrentUserId(null);
    onClearManagerTabRequest();
    clearCachedCustomerAppointments();
    if (isWordPressApiEnabled()) {
      void apiClient.logout();
    }
    pushToast('از حساب کاربری خارج شدید.', 'info');
    if (activeView === 'customer' || activeView === 'manager' || activeView === 'admin') {
      navigate('home');
    }
  }, [activeView, navigate, onClearManagerTabRequest, pushToast, setCurrentUserId]);

  const handleClaimAdmin = useCallback(
    (payload: {
      name: string;
      phone: string;
      email?: string;
      passwordHash: string;
    }): { error?: string } => {
      if (!isSandboxRuntime) {
        return { error: 'این قابلیت در محیط سرور زنده غیرفعال است.' };
      }
      const alreadyClaimed = db.users.some(
        (u) => u.role === 'admin' && !u.id.startsWith('u-admin'),
      );
      if (alreadyClaimed) {
        return { error: 'حساب مدیر اصلی قبلاً فعال شده است.' };
      }
      if (db.users.some((u) => u.phone === payload.phone)) {
        return { error: 'این شماره موبایل قبلاً ثبت شده است.' };
      }
      const adminId = generateSecureId('adm');
      const newAdmin: User = {
        id: adminId,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        email: payload.email?.trim() || undefined,
        passwordHash: payload.passwordHash,
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        users: [...prev.users, newAdmin],
      }));
      setCurrentUserId(adminId);
      setActiveView('admin');
      syncBrowserUrl({ view: 'admin' });
      pushToast(`حساب مدیر اصلی (${newAdmin.name}) فعال شد.`);
      return {};
    },
    [db.users, isSandboxRuntime, pushToast, setActiveView, setCurrentUserId, syncBrowserUrl, updateDb],
  );

  const handleRegister = useCallback(
    (payload: RegisterUserOrBusinessPayload): { error?: string } => {
      const res = buildRegistrationMutation(db, payload);
      if (res.error || !res.updater || !res.nextUserId) {
        return { error: res.error ?? 'خطا در ثبت اطلاعات.' };
      }
      updateDb(res.updater);
      setCurrentUserId(res.nextUserId);
      if (res.shouldRedirectManager) {
        setActiveView('manager');
        syncBrowserUrl({ view: 'manager' });
      }
      playUiSound('success');
      if (res.toastText) pushToast(res.toastText);
      return {};
    },
    [db, pushToast, setActiveView, setCurrentUserId, syncBrowserUrl, updateDb],
  );

  const handleUpdateWorkingDays = useCallback(
    (
      tenantId: string,
      days: WorkingDay[],
      interval: number,
      options?: {
        bufferMinutes?: number;
        holidayDates?: string[];
        dateOverrides?: Record<string, DateScheduleOverride>;
        bookingWindowDays?: number;
      },
    ) => {
      if (!canUserManageTenant(db, currentUser, tenantId, 'action:edit_catalog')) {
        pushToast('شما مجاز به تغییر تقویم کاری این کسب‌وکار نیستید.', 'error');
        return;
      }
      updateDb((prev) => ({
        ...prev,
        tenants: prev.tenants.map((t) =>
          t.id === tenantId
            ? {
                ...t,
                workingDays: days,
                slotIntervalMinutes: interval,
                ...(typeof options?.bufferMinutes === 'number'
                  ? { bufferMinutes: options.bufferMinutes }
                  : {}),
                ...(Array.isArray(options?.holidayDates)
                  ? { holidayDates: options.holidayDates }
                  : {}),
                ...(options?.dateOverrides !== undefined
                  ? { dateOverrides: options.dateOverrides }
                  : {}),
                ...(typeof options?.bookingWindowDays === 'number'
                  ? { bookingWindowDays: options.bookingWindowDays }
                  : {}),
              }
            : t,
        ),
      }));
      pushToast('ساعات کاری و تنظیمات تقویم با موفقیت ذخیره شد.', 'success');
      if (isWordPressApiEnabled()) {
        void apiClient
          .updateWorkingDays(
            tenantId,
            days,
            interval,
            options?.bufferMinutes,
            options?.holidayDates,
            options?.dateOverrides,
            options?.bookingWindowDays,
          )
          .catch(() => undefined);
      }
    },
    [currentUser, db, pushToast, updateDb],
  );

  const handleUpdateUserProfile = useCallback(
    (patch: {
      name?: string;
      phone?: string;
      email?: string;
      city?: string;
      bio?: string;
      birthDate?: string;
      specialtyTitle?: string;
      avatarImage?: string;
    }) => {
      if (!currentUser) return;
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                name: patch.name !== undefined ? patch.name : u.name,
                phone: patch.phone !== undefined ? patch.phone : u.phone,
                email: patch.email !== undefined ? (patch.email || undefined) : u.email,
                city: patch.city !== undefined ? (patch.city || undefined) : u.city,
                bio: patch.bio !== undefined ? (patch.bio || undefined) : u.bio,
                birthDate:
                  patch.birthDate !== undefined ? (patch.birthDate || undefined) : u.birthDate,
                specialtyTitle:
                  patch.specialtyTitle !== undefined
                    ? patch.specialtyTitle || undefined
                    : u.specialtyTitle,
                avatarImage:
                  patch.avatarImage !== undefined
                    ? (patch.avatarImage || undefined)
                    : u.avatarImage,
              }
            : u,
        ),
      }));
      if (isWordPressApiEnabled()) {
        void apiClient.updateUserProfile(patch).catch(() => undefined);
      }
      pushToast('اطلاعات شخصی حساب با موفقیت ذخیره شد.');
    },
    [currentUser, pushToast, updateDb],
  );

  const handleToggleFavoriteTenant = useCallback(
    (tenantId: string) => {
      if (!currentUser) {
        openAuth('login', 'برای ذخیره کسب‌وکارهای محبوب و دسترسی سریع‌تر وارد حساب شوید.');
        return;
      }
      const existingFavs = currentUser.favoriteTenantIds ?? [];
      const exists = existingFavs.includes(tenantId);
      const nextFavs = exists
        ? existingFavs.filter((id) => id !== tenantId)
        : [tenantId, ...existingFavs];
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, favoriteTenantIds: nextFavs } : u,
        ),
      }));
      if (isWordPressApiEnabled()) {
        void apiClient.updateUserProfile({ favoriteTenantIds: nextFavs }).catch(() => undefined);
      }
      pushToast(
        exists ? 'کسب‌وکار از فهرست محبوب شما حذف شد.' : 'کسب‌وکار به فهرست دسترسی سریع اضافه شد.',
        exists ? 'info' : 'success',
      );
    },
    [currentUser, openAuth, pushToast, updateDb],
  );

  const handleResetDemo = useCallback(() => {
    if (!isSandboxRuntime) return;
    void import('@/src/lib/repository').then(({ resetDatabase }) => {
      const fresh = resetDatabase();
      sandboxHydratedRef.current = true;
      setDb(fresh);
      setCurrentUserId(null);
      onClearManagerTabRequest();
      clearCachedCustomerAppointments();
      setActiveView('home');
      syncBrowserUrl({ view: 'home' });
      pushToast('داده‌های نمونه به حالت اولیه بازگردانده شدند.', 'info');
    });
  }, [
    isSandboxRuntime,
    onClearManagerTabRequest,
    pushToast,
    sandboxHydratedRef,
    setActiveView,
    setCurrentUserId,
    setDb,
    syncBrowserUrl,
  ]);

  return {
    handleLogin,
    handleLogout,
    handleClaimAdmin,
    handleRegister,
    handleUpdateWorkingDays,
    handleUpdateUserProfile,
    handleToggleFavoriteTenant,
    handleResetDemo,
  };
}
