import { memo, useEffect, useState } from 'react';
import { Building2, Plus, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { IRAN_PROVINCES } from '@/src/lib/geo';
import { sanitizeSlugValue, validateStrictSlug } from '@/src/lib/formValidation';
import { CreateChildBranchPayload } from '@/src/hooks/useBranchActions';
import { Tenant } from '@/src/types/contracts';

interface BranchCreateModalProps {
  isOpen: boolean;
  rootTenant: Tenant;
  onClose: () => void;
  onCreateBranch: (
    payload: CreateChildBranchPayload,
  ) => { ok: boolean; error?: string; createdTenant?: Tenant };
  onSwitchToTenant?: (tenantId: string) => void;
}

export const BranchCreateModal = memo(function BranchCreateModal({
  isOpen,
  rootTenant,
  onClose,
  onCreateBranch,
  onSwitchToTenant,
}: BranchCreateModalProps) {
  const provinceNames = Object.keys(IRAN_PROVINCES);
  const [branchLabel, setBranchLabel] = useState('');
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [slug, setSlug] = useState('');
  const [province, setProvince] = useState(rootTenant.province || 'تهران');
  const [city, setCity] = useState(rootTenant.city || 'تهران');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(rootTenant.phone || '');
  const [cloneServices, setCloneServices] = useState(true);
  const [cloneResources, setCloneResources] = useState(false);
  const [cloneWorkingDays, setCloneWorkingDays] = useState(true);
  const [managerPhone, setManagerPhone] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setBranchLabel('');
    setName('');
    setNameEdited(false);
    setSlug('');
    setProvince(rootTenant.province || 'تهران');
    setCity(rootTenant.city || 'تهران');
    setNeighborhood('');
    setAddress('');
    setPhone(rootTenant.phone || '');
    setCloneServices(true);
    setCloneResources(false);
    setCloneWorkingDays(true);
    setManagerPhone('');
    setError('');
  }, [isOpen, rootTenant.city, rootTenant.phone, rootTenant.province]);

  const citiesForProvince = IRAN_PROVINCES[province] ?? [city || province];

  const handleLabelChange = (val: string) => {
    setBranchLabel(val);
    if (!nameEdited) {
      const clean = val.trim();
      setName(clean ? `${rootTenant.name} (${clean})` : '');
    }
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (branchLabel.trim().length < 2) {
      setError('برچسب یا نام شعبه باید حداقل ۲ کاراکتر باشد.');
      return;
    }
    const resolvedName = (name.trim() || `${rootTenant.name} (${branchLabel.trim()})`).trim();
    const slugCheck = validateStrictSlug(slug, { required: true, minLength: 3 });
    if (!slugCheck.valid) {
      setError(slugCheck.error ?? 'شناسه انگلیسی شعبه معتبر نیست.');
      return;
    }
    if (neighborhood.trim().length < 2) {
      setError('نام محله شعبه را وارد کنید.');
      return;
    }

    const res = onCreateBranch({
      branchLabel: branchLabel.trim(),
      name: resolvedName,
      slug: slugCheck.normalized,
      province,
      city,
      neighborhood: neighborhood.trim(),
      address: address.trim() || undefined,
      phone: phone.trim() || undefined,
      cloneServices,
      cloneResources,
      cloneWorkingDays,
      managerPhone: managerPhone.trim() || undefined,
    });
    if (!res.ok) {
      setError(res.error ?? 'خطا در ثبت شعبه جدید.');
      return;
    }
    if (res.createdTenant && onSwitchToTenant) {
      onSwitchToTenant(res.createdTenant.id);
    }
    onClose();
  };

  return (
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="ثبت شعبه جدید برای برند"
      panelClassName="relative w-full max-w-xl rounded-3xl"
    >
      <form
        data-swipe-ignore="true"
        onSubmit={handleSubmit}
        className="kk-surface rounded-3xl overflow-hidden max-h-[88dvh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-teal-700/12 dark:bg-blue-500/15 text-teal-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 break-words">
                  ثبت شعبه جدید زیرمجموعه
                </h2>
                <FieldInfoPopover
                  title="ساخت شعبه جدید برند"
                  description="شعبه جدید به‌صورت مستقیم زیر نظر شعبه مرکزی ساخته می‌شود، لوگوی برند و تنظیمات پایه را به ارث می‌برد و از طریق سوییچر بالای پنل قابل مدیریت است."
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                متصل به برند مرکزی: {rootTenant.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره ثبت شعبه"
            className="w-9 h-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="br-create-label" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                عنوان کوتاه شعبه (الزامی)
              </label>
              <input
                id="br-create-label"
                type="text"
                value={branchLabel}
                onChange={(e) => handleLabelChange(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                برای مثال: شعبه جردن یا شعبه ۲ غرب
              </span>
            </div>

            <div className="space-y-1">
              <label htmlFor="br-create-name" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                نام کامل صفحه شعبه
              </label>
              <input
                id="br-create-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameEdited(true);
                  setError('');
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="br-create-slug" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                شناسه انگلیسی لینک شعبه (الزامی)
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden" dir="ltr">
                <input
                  id="br-create-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(sanitizeSlugValue(e.target.value));
                    setError('');
                  }}
                  className="flex-1 min-h-[40px] bg-transparent px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                />
                <span className="px-2.5 py-2 text-[11px] text-slate-500 border-l border-slate-200 dark:border-slate-700 font-mono-num">
                  .keykhalie.ir
                </span>
              </div>
            </div>

            <ValidatedInput
              kind="phone"
              label="تلفن تماس شعبه"
              value={phone}
              onChange={setPhone}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">استان</label>
              <SmartSelect
                value={province}
                title="انتخاب استان شعبه"
                searchable
                onChange={(next) => {
                  setProvince(next);
                  setCity(IRAN_PROVINCES[next]?.[0] ?? next);
                }}
                options={provinceNames.map((p) => ({ value: p, label: p }))}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">شهر</label>
              <SmartSelect
                value={city}
                title="انتخاب شهر شعبه"
                searchable
                onChange={setCity}
                options={citiesForProvince.map((c) => ({ value: c, label: c }))}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="br-create-hood" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                محله (الزامی)
              </label>
              <input
                id="br-create-hood"
                type="text"
                value={neighborhood}
                onChange={(e) => {
                  setNeighborhood(e.target.value);
                  setError('');
                }}
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="br-create-addr" className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              نشانی دقیق شعبه (اختیاری)
            </label>
            <input
              id="br-create-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <span>تخصیص مدیر مستقل شعبه (اختیاری)</span>
              <FieldInfoPopover
                title="مدیر مستقل شعبه"
                description="اگر این شعبه مدیر جداگانه دارد، شماره موبایل حساب ثبت‌نام‌شده او را وارد کنید. اگر کاربر قبلاً مشتری بوده باشد، به‌صورت خودکار دسترسی مدیر این شعبه برایش فعال می‌شود."
              />
            </div>
            <ValidatedInput
              kind="phone"
              label="شماره موبایل مدیر شعبه"
              value={managerPhone}
              onChange={setManagerPhone}
            />
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cloneServices}
                onChange={(e) => setCloneServices(e.target.checked)}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
              />
              <span>کپی کردن خدمات فعال شعبه مرکزی</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cloneWorkingDays}
                onChange={(e) => setCloneWorkingDays(e.target.checked)}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
              />
              <span>کپی کردن روزها و ساعات کاری شعبه مرکزی</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={cloneResources}
                onChange={(e) => setCloneResources(e.target.checked)}
                className="w-4 h-4 accent-teal-700 dark:accent-blue-500 rounded"
              />
              <span>کپی کردن متخصص‌ها / فضاها / میزهای شعبه مرکزی</span>
            </label>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ساخت و فعال‌سازی شعبه</span>
          </button>
        </div>
      </form>
    </MotionPortalModal>
  );
});
