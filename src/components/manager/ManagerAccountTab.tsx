import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Upload, UserCheck } from 'lucide-react';
import type { KeyKhalieDatabase, User } from '@/src/types/contracts';
import { uploadMediaFile } from '@/src/lib/mediaStorage';
import { toPersianDigits } from '@/src/lib/booking';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';

const ManagerPersonalBookingsCard = lazy(() =>
  import('@/src/components/manager/ManagerPersonalBookingsCard').then((m) => ({
    default: m.ManagerPersonalBookingsCard,
  })),
);

interface ManagerAccountTabProps {
  db?: Pick<KeyKhalieDatabase, 'appointments' | 'tenants' | 'waitlist'>;
  currentUser: User;
  onUpdateUserProfile?: (patch: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
    bio?: string;
    birthDate?: string;
    specialtyTitle?: string;
    avatarImage?: string;
  }) => void;
  onOpenTenant?: (slug: string) => void;
  onCancelPersonalAppointment?: (appointmentId: string) => void;
  onLeaveWaitlist?: (waitlistId: string) => void;
  onOpenCustomerPanel?: () => void;
}

export function ManagerAccountTab({
  db,
  currentUser,
  onUpdateUserProfile,
  onOpenTenant,
  onCancelPersonalAppointment,
  onLeaveWaitlist,
  onOpenCustomerPanel,
}: ManagerAccountTabProps) {
  const personalActiveCount = useMemo(
    () =>
      (db?.appointments ?? []).filter(
        (a) =>
          a.customerId === currentUser.id &&
          (a.status === 'pending' || a.status === 'confirmed'),
      ).length,
    [currentUser.id, db?.appointments],
  );
  const personalTotalCount = useMemo(
    () =>
      (db?.appointments ?? []).filter((a) => a.customerId === currentUser.id).length,
    [currentUser.id, db?.appointments],
  );

  const [subTab, setSubTab] = useState<'bookings' | 'profile'>(() =>
    personalActiveCount > 0 || !onUpdateUserProfile ? 'bookings' : 'profile',
  );
  const [mgrNameDraft, setMgrNameDraft] = useState(currentUser.name);
  const [mgrPhoneDraft, setMgrPhoneDraft] = useState(currentUser.phone);
  const [mgrEmailDraft, setMgrEmailDraft] = useState(currentUser.email ?? '');
  const [mgrCityDraft, setMgrCityDraft] = useState(currentUser.city ?? '');
  const [mgrBirthDateDraft, setMgrBirthDateDraft] = useState(currentUser.birthDate ?? '');
  const [mgrSpecialtyDraft, setMgrSpecialtyDraft] = useState(currentUser.specialtyTitle ?? '');
  const [mgrBioDraft, setMgrBioDraft] = useState(currentUser.bio ?? '');
  const [mgrAvatarDraft, setMgrAvatarDraft] = useState(currentUser.avatarImage ?? '');
  const [mgrProfileError, setMgrProfileError] = useState<string | null>(null);
  const [mgrProfileSavedFlash, setMgrProfileSavedFlash] = useState(false);

  useEffect(() => {
    setMgrNameDraft(currentUser.name);
    setMgrPhoneDraft(currentUser.phone);
    setMgrEmailDraft(currentUser.email ?? '');
    setMgrCityDraft(currentUser.city ?? '');
    setMgrBirthDateDraft(currentUser.birthDate ?? '');
    setMgrSpecialtyDraft(currentUser.specialtyTitle ?? '');
    setMgrBioDraft(currentUser.bio ?? '');
    setMgrAvatarDraft(currentUser.avatarImage ?? '');
  }, [currentUser.id]);

  return (
    <div className="space-y-5 kk-tab-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
            حساب و نوبت‌های شخصی من
          </h1>
          <FieldInfoPopover
            title="حساب شخصی مدیر"
            description="در این بخش می‌توانید هم مشخصات فردی خودتان را ویرایش کنید و هم تمام نوبت‌هایی را که با همین حساب از سایر کسب‌وکارها گرفته‌اید ببینید و مدیریت کنید."
          />
        </div>

        {db && onUpdateUserProfile && (
          <div
            data-swipe-ignore="true"
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900 p-1 gap-1"
          >
            <button
              type="button"
              onClick={() => setSubTab('bookings')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'bookings'
                  ? 'bg-white dark:bg-slate-800 text-teal-800 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span>نوبت‌های شخصی من</span>
              {personalTotalCount > 0 && (
                <span className="rounded-full bg-teal-700/12 dark:bg-blue-500/20 text-teal-800 dark:text-blue-300 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums">
                  {toPersianDigits(personalActiveCount > 0 ? personalActiveCount : personalTotalCount)}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('profile')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'profile'
                  ? 'bg-white dark:bg-slate-800 text-teal-800 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>پروفایل شخصی</span>
            </button>
          </div>
        )}
      </div>

      {db && (subTab === 'bookings' || !onUpdateUserProfile) && (
        <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
          <ManagerPersonalBookingsCard
            db={db}
            currentUser={currentUser}
            onOpenTenant={onOpenTenant}
            onCancelAppointment={onCancelPersonalAppointment}
            onLeaveWaitlist={onLeaveWaitlist}
            onOpenCustomerPanel={onOpenCustomerPanel}
          />
        </Suspense>
      )}

      {onUpdateUserProfile && subTab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (mgrNameDraft.trim().length < 2) return;
            onUpdateUserProfile({
              name: mgrNameDraft.trim(),
              phone: mgrPhoneDraft.trim(),
              email: mgrEmailDraft.trim(),
              city: mgrCityDraft.trim(),
              birthDate: mgrBirthDateDraft.trim(),
              specialtyTitle: mgrSpecialtyDraft.trim(),
              bio: mgrBioDraft.trim(),
              avatarImage: mgrAvatarDraft,
            });
            setMgrProfileSavedFlash(true);
            window.setTimeout(() => setMgrProfileSavedFlash(false), 2400);
          }}
          className="kk-surface rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              {mgrAvatarDraft && isSafeImageSrc(mgrAvatarDraft) ? (
                <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                  <SafeImage
                    src={mgrAvatarDraft}
                    alt={mgrNameDraft || currentUser.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-teal-700/12 dark:bg-blue-500/15 border border-teal-700/30 dark:border-blue-400/35 text-teal-800 dark:text-blue-300 flex items-center justify-center text-xl font-extrabold shrink-0">
                  {(mgrNameDraft || currentUser.name).trim().slice(0, 1) || 'م'}
                </div>
              )}
              <div className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                  پروفایل شخصی مدیر مجموعه
                </h2>
                <FieldInfoPopover
                  title="اطلاعات فردی مدیر"
                  description="مشخصات فردی، تصویر پرسنلی دایره‌ای و عنوان تخصصی شما به‌صورت مستقل از برند کسب‌وکار ذخیره می‌شود."
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>آپلود تصویر مدیر</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setMgrProfileError(null);
                    try {
                      const uploaded = await uploadMediaFile(f, {
                        tenantId: currentUser.id,
                        kind: 'logo',
                        altText: `تصویر ${mgrNameDraft || currentUser.name}`,
                      });
                      setMgrAvatarDraft(uploaded.url);
                    } catch (err) {
                      setMgrProfileError(
                        err instanceof Error ? err.message : 'آپلود تصویر پروفایل انجام نشد.',
                      );
                    }
                  }}
                />
              </label>
              {mgrAvatarDraft && (
                <button
                  type="button"
                  onClick={() => setMgrAvatarDraft('')}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  حذف عکس
                </button>
              )}
            </div>
          </div>

          {mgrProfileError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              {mgrProfileError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                نام و نام خانوادگی مدیر
              </label>
              <input
                type="text"
                value={mgrNameDraft}
                onChange={(e) => setMgrNameDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                شماره موبایل مدیر
              </label>
              <input
                type="tel"
                inputMode="tel"
                dir="ltr"
                value={mgrPhoneDraft}
                onChange={(e) => setMgrPhoneDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                عنوان شغلی / تخصص (اختیاری)
              </label>
              <input
                type="text"
                value={mgrSpecialtyDraft}
                onChange={(e) => setMgrSpecialtyDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <ValidatedInput
              kind="email"
              label="ایمیل (اختیاری)"
              value={mgrEmailDraft}
              onChange={setMgrEmailDraft}
            />
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                شهر (اختیاری)
              </label>
              <input
                type="text"
                value={mgrCityDraft}
                onChange={(e) => setMgrCityDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                تاریخ تولد (اختیاری)
              </label>
              <input
                type="text"
                value={mgrBirthDateDraft}
                onChange={(e) => setMgrBirthDateDraft(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              معرفی کوتاه یا بیوگرافی مدیر (اختیاری)
            </label>
            <input
              type="text"
              value={mgrBioDraft}
              onChange={(e) => setMgrBioDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            {mgrProfileSavedFlash && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                پروفایل شخصی ذخیره شد
              </span>
            )}
            <button
              type="submit"
              className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              ذخیره پروفایل شخصی مدیر
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
