import { memo, useEffect, useState } from 'react';
import { Check, Upload } from 'lucide-react';
import { User } from '@/src/types/contracts';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { uploadMediaFile } from '@/src/lib/mediaStorage';

export interface CustomerProfileTabProps {
  currentUser: User;
  onUpdateProfile: (patch: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
    bio?: string;
    birthDate?: string;
    avatarImage?: string;
  }) => void;
}

export const CustomerProfileTab = memo(function CustomerProfileTab({
  currentUser,
  onUpdateProfile,
}: CustomerProfileTabProps) {
  const [nameDraft, setNameDraft] = useState(currentUser.name);
  const [phoneDraft, setPhoneDraft] = useState(currentUser.phone);
  const [emailDraft, setEmailDraft] = useState(currentUser.email ?? '');
  const [cityDraft, setCityDraft] = useState(currentUser.city ?? '');
  const [birthDateDraft, setBirthDateDraft] = useState(currentUser.birthDate ?? '');
  const [bioDraft, setBioDraft] = useState(currentUser.bio ?? '');
  const [avatarDraft, setAvatarDraft] = useState(currentUser.avatarImage ?? '');
  const [profileImageError, setProfileImageError] = useState<string | null>(null);
  const [profileSavedFlash, setProfileSavedFlash] = useState(false);

  useEffect(() => {
    setNameDraft(currentUser.name);
    setPhoneDraft(currentUser.phone);
    setEmailDraft(currentUser.email ?? '');
    setCityDraft(currentUser.city ?? '');
    setBirthDateDraft(currentUser.birthDate ?? '');
    setBioDraft(currentUser.bio ?? '');
    setAvatarDraft(currentUser.avatarImage ?? '');
    setProfileImageError(null);
  }, [
    currentUser.id,
    currentUser.name,
    currentUser.phone,
    currentUser.email,
    currentUser.city,
    currentUser.birthDate,
    currentUser.bio,
    currentUser.avatarImage,
  ]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim().length < 2) return;
    onUpdateProfile({
      name: nameDraft.trim(),
      phone: phoneDraft.trim(),
      email: emailDraft.trim(),
      city: cityDraft.trim(),
      birthDate: birthDateDraft.trim(),
      bio: bioDraft.trim(),
      avatarImage: avatarDraft,
    });
    setProfileSavedFlash(true);
    window.setTimeout(() => setProfileSavedFlash(false), 2400);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileImageError(null);
    try {
      const uploaded = await uploadMediaFile(file, {
        tenantId: currentUser.id,
        kind: 'logo',
        altText: `تصویر پروفایل ${currentUser.name}`,
      });
      setAvatarDraft(uploaded.url);
    } catch (err) {
      setProfileImageError(err instanceof Error ? err.message : 'آپلود تصویر پروفایل انجام نشد.');
    }
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="kk-surface rounded-2xl p-4 sm:p-6 space-y-5 kk-tab-panel-enter"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          {avatarDraft && isSafeImageSrc(avatarDraft) ? (
            <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
              <SafeImage src={avatarDraft} alt={nameDraft || currentUser.name} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-full bg-teal-700/12 dark:bg-blue-500/15 border border-teal-700/30 dark:border-blue-400/35 text-teal-800 dark:text-blue-300 flex items-center justify-center text-xl font-extrabold shrink-0">
              {(nameDraft || currentUser.name).trim().slice(0, 1) || 'ک'}
            </div>
          )}
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              تصویر پروفایل کاربری
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-5">
              این تصویر کنار نظرات ثبت‌شده شما در پروفایل کسب‌وکارها نمایش داده می‌شود.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>آپلود تصویر</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </label>
          {avatarDraft && (
            <button
              type="button"
              onClick={() => setAvatarDraft('')}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              حذف عکس
            </button>
          )}
        </div>
      </div>

      {profileImageError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
        >
          {profileImageError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
            نام و نام خانوادگی
          </label>
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            روی کارت نوبت و پرونده شما در مجموعه نمایش داده می‌شود.
          </p>
        </div>
        <ValidatedInput
          kind="phone"
          label="شماره موبایل"
          required
          value={phoneDraft}
          onChange={setPhoneDraft}
          helperText="برای ارسال یادآور پیامکی و هماهنگی تغییرات نوبت."
        />
        <ValidatedInput
          kind="email"
          label="ایمیل (اختیاری)"
          value={emailDraft}
          onChange={setEmailDraft}
          helperText="برای دریافت رسید و اطلاع‌رسانی تغییر وضعیت رزرو."
        />
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
            شهر سکونت (اختیاری)
          </label>
          <input
            type="text"
            value={cityDraft}
            onChange={(e) => setCityDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            جهت پیشنهاد سریع‌تر کسب‌وکارهای نزدیک به شما.
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
            تاریخ تولد (اختیاری)
          </label>
          <input
            type="text"
            value={birthDateDraft}
            onChange={(e) => setBirthDateDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            برای دریافت هدیه یا تخفیف روز تولد از مجموعه‌ها.
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
            توضیح کوتاه / یادداشت شخصی
          </label>
          <input
            type="text"
            value={bioDraft}
            onChange={(e) => setBioDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            توضیح کوتاه پروفایل شما در پنل کاربری.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        {profileSavedFlash && (
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            اطلاعات حساب ذخیره شد
          </span>
        )}
        <button
          type="submit"
          className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 py-2.5 px-6 text-sm font-semibold cursor-pointer"
        >
          ذخیره اطلاعات حساب
        </button>
      </div>
    </form>
  );
});
