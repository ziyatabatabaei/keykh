import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react';
import { Bell, Check, Pencil, Search, Shield, Users, X } from 'lucide-react';
import {
  Appointment,
  NotificationLog,
  SiteConfig,
  Tenant,
  TenantMembership,
  User,
  UserRole,
} from '@/src/types/contracts';
import { getMergedRoleCatalog, getPlatformRoleCatalog } from '@/src/lib/access';
import type { BranchActionsApi } from '@/src/hooks/useBranchActions';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { playUiSound } from '@/src/lib/soundEffects';

const RolePermissionsEditor = lazy(() =>
  import('@/src/components/branch/RolePermissionsEditor').then((m) => ({
    default: m.RolePermissionsEditor,
  })),
);

interface AdminUsersTabProps {
  users: User[];
  tenants: Tenant[];
  memberships?: TenantMembership[];
  appointments: Appointment[];
  notifications: NotificationLog[];
  siteConfig?: SiteConfig;
  branchActions?: BranchActionsApi;
  onUpdateSiteConfig?: (siteConfig: SiteConfig) => void;
  onAdminUpdateUser?: (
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
  ) => Promise<{ error?: string }>;
  onEditModalOpenChange?: (isOpen: boolean) => void;
}

export const AdminUsersTab = memo(function AdminUsersTab({
  users,
  tenants,
  memberships = [],
  appointments,
  notifications,
  siteConfig,
  branchActions,
  onUpdateSiteConfig,
  onAdminUpdateUser,
  onEditModalOpenChange,
}: AdminUsersTabProps) {
  const [subTab, setSubTab] = useState<'users' | 'roles'>('users');
  const [userSearch, setUserSearch] = useState('');
  const platformRoles = useMemo(
    () => getPlatformRoleCatalog({ siteConfig }),
    [siteConfig],
  );
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserCity, setEditUserCity] = useState('');
  const [editUserBio, setEditUserBio] = useState('');
  const [editUserSpecialty, setEditUserSpecialty] = useState('');
  const [editUserRole, setEditUserRole] = useState<UserRole>('customer');
  const [editUserTenantId, setEditUserTenantId] = useState('');
  const [editUserDisabled, setEditUserDisabled] = useState(false);
  const [editUserAdminNote, setEditUserAdminNote] = useState('');
  const [editUserNewPassword, setEditUserNewPassword] = useState('');
  const [editUserError, setEditUserError] = useState('');
  const [editUserSaving, setEditUserSaving] = useState(false);
  const [assignTenantId, setAssignTenantId] = useState('');
  const [assignRoleId, setAssignRoleId] = useState('manager');

  useEffect(() => {
    onEditModalOpenChange?.(Boolean(editingUser));
  }, [editingUser, onEditModalOpenChange]);

  useEffect(() => {
    return () => {
      onEditModalOpenChange?.(false);
    };
  }, [onEditModalOpenChange]);

  const openEditUserModal = (target: User) => {
    setEditingUser(target);
    setEditUserName(target.name);
    setEditUserPhone(target.phone);
    setEditUserEmail(target.email ?? '');
    setEditUserCity(target.city ?? '');
    setEditUserBio(target.bio ?? '');
    setEditUserSpecialty(target.specialtyTitle ?? '');
    setEditUserRole(target.role);
    setEditUserTenantId(target.tenantId ?? '');
    setEditUserDisabled(Boolean(target.isDisabled));
    setEditUserAdminNote(target.adminNote ?? '');
    setEditUserNewPassword('');
    setEditUserError('');
    setAssignTenantId('');
    setAssignRoleId('manager');
  };

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !onAdminUpdateUser || editUserSaving) return;
    setEditUserError('');
    setEditUserSaving(true);
    try {
      const res = await onAdminUpdateUser(editingUser.id, {
        name: editUserName,
        phone: editUserPhone,
        email: editUserEmail || undefined,
        city: editUserCity || undefined,
        bio: editUserBio || undefined,
        specialtyTitle: editUserSpecialty || undefined,
        role: editUserRole,
        tenantId: editUserRole === 'manager' ? editUserTenantId || undefined : undefined,
        isDisabled: editUserDisabled,
        adminNote: editUserAdminNote || undefined,
        newPassword: editUserNewPassword || undefined,
      });
      if (res.error) {
        setEditUserError(res.error);
        return;
      }
      setEditingUser(null);
    } finally {
      setEditUserSaving(false);
    }
  };

  const q = userSearch.trim().toLowerCase();
  const qDigits = userSearch.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim();
  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userStatusFilter === 'active' && u.isDisabled) return false;
    if (userStatusFilter === 'disabled' && !u.isDisabled) return false;
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.phone.includes(qDigits) ||
      (u.email?.toLowerCase().includes(q) ?? false) ||
      (u.city?.toLowerCase().includes(q) ?? false)
    );
  });
  const roleLabel = (r: UserRole) =>
    r === 'admin' ? 'ادمین کل' : r === 'manager' ? 'مدیر کسب‌وکار' : 'مشتری';
  const getUserBookingCount = (u: User) =>
    appointments.filter((a) => a.customerId === u.id || a.customerPhone === u.phone).length;
  const getTenantName = (tenantId?: string) =>
    tenantId ? tenants.find((t) => t.id === tenantId)?.name : undefined;
  const getUserBranchSummaries = (u: User) => {
    const map = new Map<string, { tenantId: string; tenantName: string; roleId: string; roleName: string; isOwner: boolean }>();
    for (const m of memberships) {
      if (m.userId !== u.id) continue;
      const t = tenants.find((item) => item.id === m.tenantId);
      if (!t) continue;
      const catalog = getMergedRoleCatalog({ siteConfig, tenants }, t.id);
      const roleDef = catalog.find((r) => r.id === (m.roleId || m.role));
      map.set(t.id, {
        tenantId: t.id,
        tenantName: t.branchLabel ? `${t.name} (${t.branchLabel})` : t.name,
        roleId: m.roleId || m.role,
        roleName: roleDef?.name ?? m.customRoleName ?? (m.role === 'owner' ? 'مالک کل برند' : m.role === 'staff' ? 'همکار / پذیرش' : 'مدیر شعبه'),
        isOwner: t.ownerUserId === u.id,
      });
    }
    for (const t of tenants) {
      if (t.ownerUserId === u.id && !map.has(t.id)) {
        map.set(t.id, {
          tenantId: t.id,
          tenantName: t.branchLabel ? `${t.name} (${t.branchLabel})` : t.name,
          roleId: 'owner',
          roleName: 'مالک کل برند',
          isOwner: true,
        });
      }
    }
    if (u.role === 'manager' && u.tenantId && !map.has(u.tenantId)) {
      const name = getTenantName(u.tenantId);
      if (name) {
        map.set(u.tenantId, {
          tenantId: u.tenantId,
          tenantName: name,
          roleId: 'manager',
          roleName: 'مدیر شعبه',
          isOwner: false,
        });
      }
    }
    return Array.from(map.values());
  };

  return (
    <>
      <div key="admin-users" className="space-y-6 kk-tab-panel-enter">
        <div
          role="tablist"
          aria-label="مدیریت کاربران و سطوح دسترسی"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'users'}
            onClick={() => {
              playUiSound('tap');
              setSubTab('users');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'users'
                ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>کاربران و پیامک‌ها ({toPersianDigits(users.length)})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'roles'}
            onClick={() => {
              playUiSound('tap');
              setSubTab('roles');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'roles'
                ? 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>نقش‌ها و سطوح دسترسی پلتفرم ({toPersianDigits(platformRoles.length)})</span>
          </button>
        </div>

        {subTab === 'roles' && siteConfig && onUpdateSiteConfig && (
          <Suspense fallback={<div className="kk-surface rounded-2xl h-56 animate-pulse" />}>
            <RolePermissionsEditor
              scope="platform"
              roles={platformRoles}
              canEdit
              onSaveRoles={(nextRoles) => {
                onUpdateSiteConfig({
                  ...siteConfig,
                  roleDefinitions: nextRoles,
                });
              }}
            />
          </Suspense>
        )}

        {subTab === 'users' && (
        <div className="space-y-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                مدیریت کاربران ثبت‌شده ({toPersianDigits(filteredUsers.length)} از {toPersianDigits(users.length)})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اطلاعات هویتی، نقش، کسب‌وکار متصل، وضعیت فعال/غیرفعال و رمز عبور کاربران را به‌صورت کامل ویرایش کنید.
              </p>
            </div>
          </div>

          {/* Search & filters */}
          <div className="kk-surface rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                aria-label="جستجوی کاربر"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-9 pl-8 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => setUserSearch('')}
                  aria-label="پاک‌کردن جستجو"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="sm:col-span-3">
              <SmartSelect
                value={userRoleFilter}
                ariaLabel="فیلتر نقش کاربری"
                title="فیلتر نقش کاربری"
                onChange={(val) => setUserRoleFilter(val as 'all' | UserRole)}
                options={[
                  { value: 'all', label: 'همه نقش‌ها' },
                  { value: 'customer', label: 'مشتری' },
                  { value: 'manager', label: 'مدیر کسب‌وکار' },
                  { value: 'admin', label: 'ادمین کل' },
                ]}
              />
            </div>
            <div className="sm:col-span-3">
              <SmartSelect
                value={userStatusFilter}
                ariaLabel="فیلتر وضعیت حساب"
                title="فیلتر وضعیت حساب"
                onChange={(val) =>
                  setUserStatusFilter(val as 'all' | 'active' | 'disabled')
                }
                options={[
                  { value: 'all', label: 'همه وضعیت‌ها' },
                  { value: 'active', label: 'فقط فعال' },
                  { value: 'disabled', label: 'فقط غیرفعال / مسدود' },
                ]}
              />
            </div>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden kk-surface rounded-2xl divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
            {filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                کاربری مطابق فیلترهای انتخابی یافت نشد.
              </div>
            ) : (
              filteredUsers.map((u) => {
                const branchSummaries = getUserBranchSummaries(u);
                const linkedName = branchSummaries[0]?.tenantName ?? getTenantName(u.tenantId);
                const bookingCount = getUserBookingCount(u);
                return (
                  <div key={`mob-u-${u.id}`} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-sm leading-snug text-slate-900 dark:text-slate-100 break-words">
                          {u.name}
                        </div>
                        <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                          {u.phone}{u.email ? ` · ${u.email}` : ''}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          u.isDisabled
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {u.isDisabled ? 'مسدود' : 'فعال'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-teal-700 dark:text-blue-400">{roleLabel(u.role)}</span>
                      {u.city && <span>{u.city}</span>}
                      {linkedName && (
                        <span>
                          {branchSummaries.length > 1
                            ? `${toPersianDigits(branchSummaries.length)} شعبه (${branchSummaries[0].roleName})`
                            : `مجموعه: ${linkedName}${branchSummaries[0] ? ` (${branchSummaries[0].roleName})` : ''}`}
                        </span>
                      )}
                      <span>{toPersianDigits(bookingCount)} رزرو/نوبت</span>
                    </div>
                    {onAdminUpdateUser && (
                      <button
                        type="button"
                        onClick={() => openEditUserModal(u)}
                        className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-teal-600 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ویرایش کامل کاربر</span>
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block kk-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto" data-swipe-ignore="true">
              <table className="w-full min-w-[780px] text-sm text-right">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 min-w-[170px]">کاربر</th>
                    <th className="py-3 px-4 whitespace-nowrap">موبایل / ایمیل</th>
                    <th className="py-3 px-4 min-w-[150px]">نقش و کسب‌وکار</th>
                    <th className="py-3 px-4 whitespace-nowrap">فعالیت</th>
                    <th className="py-3 px-4 whitespace-nowrap">وضعیت</th>
                    <th className="py-3 px-4 text-left whitespace-nowrap">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        کاربری مطابق فیلترهای انتخابی یافت نشد.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const branchSummaries = getUserBranchSummaries(u);
                      const linkedName = branchSummaries[0]?.tenantName ?? getTenantName(u.tenantId);
                      const bookingCount = getUserBookingCount(u);
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-slate-100">{u.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {u.city || 'شهر ثبت‌نشده'}
                              {u.specialtyTitle ? ` · ${u.specialtyTitle}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-mono-num text-xs text-slate-700 dark:text-slate-200">{u.phone}</div>
                            {u.email && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">{u.email}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="font-semibold text-teal-700 dark:text-blue-400">{roleLabel(u.role)}</div>
                            {linkedName && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                                {branchSummaries.length > 1
                                  ? `${linkedName} و ${toPersianDigits(branchSummaries.length - 1)} شعبه دیگر`
                                  : `${linkedName}${branchSummaries[0] ? ` · ${branchSummaries[0].roleName}` : ''}`}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {toPersianDigits(bookingCount)} رزرو
                          </td>
                          <td className="py-3 px-4 text-xs font-bold">
                            <span
                              className={
                                u.isDisabled
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }
                            >
                              {u.isDisabled ? 'مسدود' : 'فعال'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-left">
                            {onAdminUpdateUser && (
                              <button
                                type="button"
                                onClick={() => openEditUserModal(u)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-600 cursor-pointer whitespace-nowrap"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>ویرایش کامل</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              صف یادآورها و پیامک‌های آزمایشی ({toPersianDigits(notifications.length)})
            </h2>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                هنوز یادآوری ثبت نشده است.
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {n.recipientName}{' '}
                      <span className="font-mono-num text-slate-500 dark:text-slate-400 font-normal">
                        ({n.recipientPhone})
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{n.message}</p>
                  </div>
                  <span
                    className={`font-semibold whitespace-nowrap ${
                      n.status === 'sent'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {n.status === 'sent' ? 'ارسال‌شده (آزمایشی)' : 'زمان‌بندی‌شده'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        </div>
        )}
      </div>

      {editingUser && (
        <div
          className="kk-modal-backdrop fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kk-admin-edit-user-title"
          onClick={() => {
            playUiSound('close');
            setEditingUser(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative kk-modal-pop kk-popup-halo w-full max-w-2xl max-h-[90vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
          >
            <span aria-hidden="true" className="kk-popup-aura-ring" />
            <form
              onSubmit={handleSaveEditedUser}
              className="kk-popup-inner-stagger flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="space-y-0.5">
                  <h3
                    id="kk-admin-edit-user-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-50"
                  >
                    ویرایش کامل حساب کاربر
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    شناسه: <span className="font-mono-num">{editingUser.id}</span> · تاریخ عضویت:{' '}
                    {formatJalaliDate(editingUser.createdAt.slice(0, 10))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('close');
                    setEditingUser(null);
                  }}
                  aria-label="بستن پنجره ویرایش کاربر"
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {editUserError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:text-rose-200"
                >
                  {editUserError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    نام و نام خانوادگی
                  </label>
                  <input
                    type="text"
                    required
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    شماره موبایل (۱۱ رقم با ۰۹)
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono-num text-slate-900 dark:text-slate-100"
                  />
                </div>

                <ValidatedInput
                  kind="email"
                  label="ایمیل (اختیاری)"
                  value={editUserEmail}
                  onChange={setEditUserEmail}
                />

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    شهر سکونت یا فعالیت
                  </label>
                  <input
                    type="text"
                    value={editUserCity}
                    onChange={(e) => setEditUserCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    نقش کاربری در پلتفرم
                  </label>
                  <SmartSelect
                    value={editUserRole}
                    title="انتخاب نقش کاربری"
                    onChange={(val) => setEditUserRole(val as UserRole)}
                    options={[
                      { value: 'customer', label: 'مشتری' },
                      { value: 'manager', label: 'مدیر کسب‌وکار' },
                      { value: 'admin', label: 'ادمین کل' },
                    ]}
                  />
                </div>

                {editUserRole === 'manager' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      کسب‌وکار اصلی متصل به مدیر
                    </label>
                    <SmartSelect
                      searchable
                      value={editUserTenantId}
                      title="انتخاب کسب‌وکار متصل به مدیر"
                      onChange={setEditUserTenantId}
                      options={[
                        { value: '', label: 'بدون اتصال به کسب‌وکار' },
                        ...tenants.map((t) => ({
                          value: t.id,
                          label: `${t.name} (${t.city})`,
                          keywords: t.slug,
                        })),
                      ]}
                    />
                  </div>
                )}

                {editingUser.role !== 'admin' && branchActions?.handleUpsertBranchMember && (
                  <div className="sm:col-span-2 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      دسترسی شعب و نقش‌های اختصاصی کاربر
                    </div>
                    {(() => {
                      const liveEditingUser = users.find((x) => x.id === editingUser.id) ?? editingUser;
                      const assigned = getUserBranchSummaries(liveEditingUser);
                      const roleCatalogForAssign = getMergedRoleCatalog(
                        { siteConfig, tenants },
                        assignTenantId || undefined,
                      );
                      return (
                        <div className="space-y-3">
                          {assigned.length > 0 && (
                            <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                              {assigned.map((item) => {
                                const tenantCatalog = getMergedRoleCatalog(
                                  { siteConfig, tenants },
                                  item.tenantId,
                                );
                                return (
                                  <div
                                    key={`umem-${item.tenantId}`}
                                    className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-bold text-slate-900 dark:text-slate-100 break-words">
                                        {item.tenantName}
                                      </div>
                                      {item.isOwner && (
                                        <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                                          مالک اصلی برند
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      {item.isOwner ? (
                                        <span className="font-bold text-amber-700 dark:text-amber-300">
                                          {item.roleName}
                                        </span>
                                      ) : (
                                        <>
                                          <div className="min-w-[155px]">
                                            <SmartSelect
                                              compact
                                              value={item.roleId}
                                              title={`نقش در ${item.tenantName}`}
                                              onChange={(nextRoleId) => {
                                                const res = branchActions.handleUpsertBranchMember(
                                                  item.tenantId,
                                                  { userId: editingUser.id, roleId: nextRoleId },
                                                );
                                                if (!res.ok && res.error) setEditUserError(res.error);
                                              }}
                                              options={tenantCatalog.map((r) => ({
                                                value: r.id,
                                                label: r.name,
                                              }))}
                                            />
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const res = branchActions.handleRemoveBranchMember(
                                                item.tenantId,
                                                editingUser.id,
                                              );
                                              if (!res.ok && res.error) setEditUserError(res.error);
                                            }}
                                            className="rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                                          >
                                            حذف
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                            <div className="sm:col-span-5">
                              <SmartSelect
                                searchable
                                compact
                                value={assignTenantId}
                                title="انتخاب شعبه جدید برای کاربر"
                                onChange={setAssignTenantId}
                                options={[
                                  { value: '', label: 'انتخاب شعبه یا کسب‌وکار' },
                                  ...tenants.map((t) => ({
                                    value: t.id,
                                    label: t.branchLabel ? `${t.name} (${t.branchLabel})` : t.name,
                                    keywords: `${t.slug} ${t.city}`,
                                  })),
                                ]}
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <SmartSelect
                                compact
                                value={assignRoleId}
                                title="انتخاب نقش در شعبه"
                                onChange={setAssignRoleId}
                                options={roleCatalogForAssign.map((r) => ({
                                  value: r.id,
                                  label: r.name,
                                }))}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <button
                                type="button"
                                disabled={!assignTenantId}
                                onClick={() => {
                                  if (!assignTenantId) return;
                                  setEditUserError('');
                                  const res = branchActions.handleUpsertBranchMember(
                                    assignTenantId,
                                    { userId: editingUser.id, roleId: assignRoleId },
                                  );
                                  if (!res.ok) {
                                    setEditUserError(res.error ?? 'خطا در تخصیص نقش.');
                                  } else {
                                    setAssignTenantId('');
                                  }
                                }}
                                className="w-full min-h-[36px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
                              >
                                افزودن دسترسی
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    عنوان تخصصی یا سِمَت (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={editUserSpecialty}
                    onChange={(e) => setEditUserSpecialty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    معرفی کوتاه کاربر (اختیاری)
                  </label>
                  <textarea
                    rows={2}
                    value={editUserBio}
                    onChange={(e) => setEditUserBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    بازنشانی رمز عبور (اختیاری)
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    value={editUserNewPassword}
                    onChange={(e) => setEditUserNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    رمز جدید پیش از ذخیره با الگوریتم امن PBKDF2-SHA256 هش می‌شود.
                  </p>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    یادداشت داخلی ادمین (فقط برای مدیریت)
                  </label>
                  <textarea
                    rows={2}
                    value={editUserAdminNote}
                    onChange={(e) => setEditUserAdminNote(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editUserDisabled}
                  onChange={(e) => setEditUserDisabled(e.target.checked)}
                  className="accent-rose-600 w-4 h-4"
                />
                <span>مسدود / غیرفعال‌کردن این حساب کاربری (امکان ورود مسدود می‌شود)</span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={editUserSaving}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 dark:bg-teal-600 text-white px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editUserSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات کاربر'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
});
