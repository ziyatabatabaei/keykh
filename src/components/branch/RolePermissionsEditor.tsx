import { memo, useEffect, useMemo, useState } from 'react';
import { Check, Lock, Plus, RotateCcw, Shield, Trash2 } from 'lucide-react';
import {
  DEFAULT_BRANCH_ROLES,
  MANAGER_PERMISSION_CATALOG,
} from '@/src/lib/access';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { playUiSound } from '@/src/lib/soundEffects';
import { toPersianDigits } from '@/src/lib/booking';
import {
  BranchBaseRole,
  BranchPermissionKey,
  BranchRoleDefinition,
} from '@/src/types/contracts';

interface RolePermissionsEditorProps {
  scope: 'platform' | 'brand';
  roles: BranchRoleDefinition[];
  canEdit?: boolean;
  onSaveRoles: (roles: BranchRoleDefinition[]) => void;
}

const GROUPS: readonly (typeof MANAGER_PERMISSION_CATALOG)[number]['group'][] = [
  'عملیات روزانه',
  'رشد و مالی',
  'خدمات و چیدمان',
  'برند و شعب',
  'عملیات تخصصی',
];

function cloneRoles(roles: BranchRoleDefinition[]): BranchRoleDefinition[] {
  return roles.map((r) => ({
    ...r,
    permissions: [...r.permissions],
  }));
}

export const RolePermissionsEditor = memo(function RolePermissionsEditor({
  scope,
  roles,
  canEdit = true,
  onSaveRoles,
}: RolePermissionsEditorProps) {
  const [draftRoles, setDraftRoles] = useState<BranchRoleDefinition[]>(() => cloneRoles(roles));
  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => roles[1]?.id ?? roles[0]?.id ?? 'manager');
  const [isAddingRole, setIsAddingRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRoleBase, setNewRoleBase] = useState<Exclude<BranchBaseRole, 'owner'>>('staff');
  const [formError, setFormError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftRoles(cloneRoles(roles));
    setDirty(false);
  }, [roles]);

  const activeRole = useMemo(
    () => draftRoles.find((r) => r.id === selectedRoleId) ?? draftRoles[0],
    [draftRoles, selectedRoleId],
  );

  const isOwnerRole = activeRole?.id === 'owner' || activeRole?.baseRole === 'owner';

  const togglePermission = (permKey: Exclude<BranchPermissionKey, '*'>) => {
    if (!canEdit || !activeRole || isOwnerRole) return;
    playUiSound('tap');
    setDraftRoles((prev) =>
      prev.map((role) => {
        if (role.id !== activeRole.id) return role;
        const has = role.permissions.includes(permKey);
        const nextPerms = has
          ? role.permissions.filter((p) => p !== permKey)
          : [...role.permissions, permKey];
        return { ...role, permissions: nextPerms };
      }),
    );
    setDirty(true);
    setSavedNotice(false);
  };

  const applyPresetToActive = (preset: 'all' | 'daily' | 'default') => {
    if (!canEdit || !activeRole || isOwnerRole) return;
    playUiSound('tap');
    let nextPerms: BranchPermissionKey[] = [];
    if (preset === 'all') {
      nextPerms = MANAGER_PERMISSION_CATALOG.map((p) => p.key);
    } else if (preset === 'daily') {
      nextPerms = ['tab:overview', 'tab:appointments', 'tab:customers', 'tab:account', 'tab:tickets', 'action:manage_appointments'];
    } else {
      const def = DEFAULT_BRANCH_ROLES.find((d) => d.id === activeRole.baseRole) ?? DEFAULT_BRANCH_ROLES[2];
      nextPerms = [...def.permissions];
    }
    setDraftRoles((prev) =>
      prev.map((r) => (r.id === activeRole.id ? { ...r, permissions: nextPerms } : r)),
    );
    setDirty(true);
    setSavedNotice(false);
  };

  const handleCreateRole = () => {
    if (!canEdit) return;
    const cleanName = newRoleName.trim();
    if (cleanName.length < 2) {
      setFormError('نام نقش باید حداقل ۲ کاراکتر باشد.');
      return;
    }
    const baseTemplate = DEFAULT_BRANCH_ROLES.find((d) => d.id === newRoleBase) ?? DEFAULT_BRANCH_ROLES[2];
    const slugSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const newId = `role-${newRoleBase}-${slugSuffix}`;
    const created: BranchRoleDefinition = {
      id: newId,
      name: cleanName.slice(0, 48),
      description: newRoleDesc.trim() ? newRoleDesc.trim().slice(0, 160) : undefined,
      baseRole: newRoleBase,
      permissions: [...baseTemplate.permissions],
      isSystem: false,
      scope,
    };
    setDraftRoles((prev) => [...prev, created]);
    setSelectedRoleId(newId);
    setNewRoleName('');
    setNewRoleDesc('');
    setFormError('');
    setIsAddingRole(false);
    setDirty(true);
    setSavedNotice(false);
    playUiSound('open');
  };

  const handleDeleteRole = (roleId: string) => {
    if (!canEdit) return;
    const target = draftRoles.find((r) => r.id === roleId);
    if (!target || target.isSystem) return;
    playUiSound('delete');
    const next = draftRoles.filter((r) => r.id !== roleId);
    setDraftRoles(next);
    if (selectedRoleId === roleId) {
      setSelectedRoleId(next[1]?.id ?? next[0]?.id ?? 'manager');
    }
    setDirty(true);
    setSavedNotice(false);
  };

  const handleSave = () => {
    if (!canEdit) return;
    onSaveRoles(cloneRoles(draftRoles));
    setDirty(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <section className="kk-surface rounded-2xl overflow-hidden divide-y divide-slate-200/80 dark:divide-slate-800">
      <div className="p-5 sm:p-6 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50">
              {scope === 'platform'
                ? 'تنظیم نقش‌ها و سطوح دسترسی کل پلتفرم'
                : 'نقش‌ها و سطوح دسترسی اختصاصی برند'}
            </h2>
            <FieldInfoPopover
              title="نحوه کار سطوح دسترسی"
              description={
                scope === 'platform'
                  ? 'الگوی پیش‌فرض نقش‌های همه کسب‌وکارها را تعیین کنید و نقش‌های جدید بسازید. مالک هر برند چندشعبه‌ای نیز می‌تواند برای مجموعه خود دسترسی‌های اختصاصی تعریف کند.'
                  : 'تعیین کنید هر نقش (مثل مدیر شعبه، پذیرش یا نقش‌های جدیدی که می‌سازید) به کدام بخش‌ها و عملیات پنل مدیریت دسترسی داشته باشد.'
              }
            />
          </div>
          <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
            {scope === 'platform'
              ? 'نقش‌های پایه و سفارشی را برای همه کسب‌وکارهای کی خالیه مدیریت و ویرایش کنید.'
              : 'نقش‌های اختصاصی تیم خود (مانند حسابدار، منشی یا سرپرست شیفت) را اضافه یا محدود کنید.'}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => {
              setIsAddingRole((v) => !v);
              setFormError('');
              playUiSound('tap');
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAddingRole ? 'بستن فرم نقش جدید' : 'افزودن نقش جدید'}</span>
          </button>
        )}
      </div>

      {isAddingRole && canEdit && (
        <div className="p-5 bg-slate-50/70 dark:bg-slate-950/40 space-y-3.5">
          <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
            تعریف نقش جدید
          </div>
          {formError && (
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor={`new-role-name-${scope}`} className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                عنوان نقش
              </label>
              <input
                id={`new-role-name-${scope}`}
                type="text"
                value={newRoleName}
                onChange={(e) => {
                  setNewRoleName(e.target.value);
                  setFormError('');
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                سطح پایه نقش
              </label>
              <SmartSelect
                value={newRoleBase}
                title="انتخاب سطح پایه نقش"
                onChange={(val) => setNewRoleBase(val as Exclude<BranchBaseRole, 'owner'>)}
                options={[
                  { value: 'staff', label: 'همکار / پذیرش (دسترسی محدود پایه)' },
                  { value: 'manager', label: 'مدیر شعبه (دسترسی عملیاتی کامل)' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor={`new-role-desc-${scope}`} className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                توضیح کوتاه (اختیاری)
              </label>
              <input
                id={`new-role-desc-${scope}`}
                type="text"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddingRole(false)}
              className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleCreateRole}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ایجاد نقش و تنظیم دسترسی‌ها</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200/80 dark:divide-slate-800">
        {/* Role list */}
        <div className="lg:col-span-4 divide-y divide-slate-100 dark:divide-slate-800">
          {draftRoles.map((role) => {
            const isSelected = role.id === activeRole?.id;
            const permCount = role.permissions.includes('*')
              ? MANAGER_PERMISSION_CATALOG.length
              : role.permissions.length;
            return (
              <div
                key={role.id}
                className={`flex items-center justify-between gap-2 px-4 py-3 transition-colors ${
                  isSelected
                    ? 'bg-teal-50/75 dark:bg-blue-950/35'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('tap');
                    setSelectedRoleId(role.id);
                  }}
                  className="flex-1 min-w-0 text-right space-y-0.5 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-50 break-words">
                      {role.name}
                    </span>
                    <span className="text-[10.5px] font-semibold text-teal-700 dark:text-blue-400">
                      {role.isSystem ? 'پایه' : 'سفارشی'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {role.id === 'owner'
                      ? 'دسترسی کامل بدون محدودیت'
                      : `${toPersianDigits(permCount)} مجوز فعال از ${toPersianDigits(MANAGER_PERMISSION_CATALOG.length)}`}
                  </div>
                </button>
                {canEdit && !role.isSystem && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRole(role.id)}
                    aria-label={`حذف نقش ${role.name}`}
                    className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Permission Matrix */}
        {activeRole && (
          <div className="lg:col-span-8 p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                {canEdit && !activeRole.isSystem ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor={`edit-role-name-${activeRole.id}`} className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        نام نقش
                      </label>
                      <input
                        id={`edit-role-name-${activeRole.id}`}
                        type="text"
                        value={activeRole.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRoles((prev) =>
                            prev.map((r) => (r.id === activeRole.id ? { ...r, name: val } : r)),
                          );
                          setDirty(true);
                          setSavedNotice(false);
                        }}
                        className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor={`edit-role-desc-${activeRole.id}`} className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        توضیحات نقش
                      </label>
                      <input
                        id={`edit-role-desc-${activeRole.id}`}
                        type="text"
                        value={activeRole.description ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRoles((prev) =>
                            prev.map((r) => (r.id === activeRole.id ? { ...r, description: val } : r)),
                          );
                          setDirty(true);
                          setSavedNotice(false);
                        }}
                        className="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        {activeRole.name}
                      </h3>
                      {isOwnerRole && <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                    </div>
                    {activeRole.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
                        {activeRole.description}
                      </p>
                    )}
                  </>
                )}
              </div>

              {canEdit && !isOwnerRole && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyPresetToActive('all')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
                  >
                    انتخاب همه
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetToActive('daily')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
                  >
                    فقط عملیات روزانه
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetToActive('default')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>پیش‌فرض</span>
                  </button>
                </div>
              )}
            </div>

            {isOwnerRole && (
              <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200 leading-5">
                نقش «مالک کل برند» به‌صورت پیش‌فرض به تمام بخش‌ها، شعب و تنظیمات امنیتی دسترسی کامل دارد و قابل محدودشدن نیست.
              </div>
            )}

            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {GROUPS.map((group) => {
                const perms = MANAGER_PERMISSION_CATALOG.filter((p) => p.group === group);
                return (
                  <div key={group} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="text-[11.5px] font-extrabold text-teal-800 dark:text-blue-400">
                      {group}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {perms.map((perm) => {
                        const checked = isOwnerRole || activeRole.permissions.includes(perm.key);
                        const disabled = !canEdit || isOwnerRole;
                        return (
                          <label
                            key={perm.key}
                            className={`flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors ${
                              disabled
                                ? 'opacity-80 cursor-default'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={disabled}
                              onChange={() => togglePermission(perm.key)}
                              className="mt-0.5 w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded shrink-0"
                            />
                            <span className="min-w-0 space-y-0.5">
                              <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                {perm.label}
                              </span>
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-5">
                                {perm.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {canEdit && (
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {dirty ? 'تغییرات ذخیره نشده است.' : savedNotice ? 'تغییرات نقش‌ها اعمال و ذخیره شد.' : 'برای اعمال روی اعضای تیم، دکمه ذخیره را بزنید.'}
                </span>
                <button
                  type="button"
                  onClick={handleSave}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>ذخیره تغییرات نقش‌ها و دسترسی‌ها</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
});
