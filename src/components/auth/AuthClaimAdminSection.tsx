import { memo, type FormEvent } from 'react';
import { RhythmicPhoneInput } from '@/src/components/auth/RhythmicPhoneInput';
import { ButtonProgressRing } from '@/src/components/auth/LockProgressEmblem';
import { ValidatedInput } from '@/src/components/ui/ValidatedInputs';
import { playUiSound } from '@/src/lib/soundEffects';

export interface AuthClaimAdminSectionProps {
  name: string;
  phone: string;
  email: string;
  password: string;
  isSubmitting: boolean;
  onChangeName: (value: string) => void;
  onChangePhone: (value: string) => void;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onBack: () => void;
  onSubmit: (e: FormEvent) => void;
}

export const AuthClaimAdminSection = memo(function AuthClaimAdminSection({
  name,
  phone,
  email,
  password,
  isSubmitting,
  onChangeName,
  onChangePhone,
  onChangeEmail,
  onChangePassword,
  onBack,
  onSubmit,
}: AuthClaimAdminSectionProps) {
  return (
    <form onSubmit={onSubmit} className="kk-step-forward space-y-4">
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 p-3 text-[11px] leading-5 text-amber-900 dark:text-amber-200">
        این فرم فقط یک بار برای تعریف حساب مدیر اصلی با رمز عبور دلخواه در پیش‌نمایش محلی فعال است و بلافاصله پس از ثبت قفل می‌شود.
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          نام مدیر اصلی
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>
      <RhythmicPhoneInput
        label="شماره موبایل مدیر"
        value={phone}
        onChange={onChangePhone}
        autoComplete="tel"
      />
      <ValidatedInput
        kind="email"
        label="ایمیل (اختیاری)"
        value={email}
        onChange={onChangeEmail}
      />
      <div className="space-y-1.5">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          رمز عبور قوی (حداقل ۸ کاراکتر)
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => onChangePassword(e.target.value)}
          autoComplete="new-password"
          dir="ltr"
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playUiSound('tap');
            onBack();
          }}
          className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          بازگشت
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {isSubmitting && <ButtonProgressRing />}
          <span>{isSubmitting ? 'در حال ثبت...' : 'فعال‌سازی حساب مدیر اصلی'}</span>
        </button>
      </div>
    </form>
  );
});
