import { memo, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Store, User as UserIcon } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { RhythmicPhoneInput } from '@/src/components/auth/RhythmicPhoneInput';
import { ButtonProgressRing, LockProgressEmblem } from '@/src/components/auth/LockProgressEmblem';
import { OtpInput } from '@/src/components/ui/OtpInput';
import { GravityDropError } from '@/src/components/ui/GravityDropError';
import { toPersianDigits } from '@/src/lib/booking';
import { sanitizeSlugValue } from '@/src/lib/formValidation';
import { formatIranMobileDisplay } from '@/src/lib/phoneFormat';
import { playUiSound } from '@/src/lib/soundEffects';
import { authStep3dVariants, type RegisterStepKind } from './authShared';

export interface AuthRegisterSectionProps {
  registerStep: number;
  totalRegisterSteps: number;
  stepLabel: string;
  currentRegisterKind: RegisterStepKind;
  stepDir: 'fwd' | 'bwd';
  role: 'customer' | 'manager';
  name: string;
  phone: string;
  password: string;
  showPassword: boolean;
  pwStrength: { score: 0 | 1 | 2 | 3; label: string };
  businessName: string;
  businessSlug: string;
  isPreviewSandbox: boolean;
  isSubmitting: boolean;
  otpCode: string;
  expectedOtp: string;
  otpStatus: 'idle' | 'error' | 'success';
  otpShakeSeq: number;
  droppedOtpDigits: string[];
  onChangeRole: (role: 'customer' | 'manager') => void;
  onChangeName: (value: string) => void;
  onChangePhone: (value: string) => void;
  onChangePassword: (value: string) => void;
  onToggleShowPassword: () => void;
  onChangeBusinessName: (value: string) => void;
  onChangeBusinessSlug: (value: string) => void;
  onChangeOtpCode: (code: string) => void;
  onResetOtpError: () => void;
  onVerifyRegisterOtp: (code: string) => void;
  onResendOtp: () => void;
  onPrevStep: () => void;
  onSubmit: (e: FormEvent) => void;
}

export const AuthRegisterSection = memo(function AuthRegisterSection({
  registerStep,
  totalRegisterSteps,
  stepLabel,
  currentRegisterKind,
  stepDir,
  role,
  name,
  phone,
  password,
  showPassword,
  pwStrength,
  businessName,
  businessSlug,
  isPreviewSandbox,
  isSubmitting,
  otpCode,
  expectedOtp,
  otpStatus,
  otpShakeSeq,
  droppedOtpDigits,
  onChangeRole,
  onChangeName,
  onChangePhone,
  onChangePassword,
  onToggleShowPassword,
  onChangeBusinessName,
  onChangeBusinessSlug,
  onChangeOtpCode,
  onResetOtpError,
  onVerifyRegisterOtp,
  onResendOtp,
  onPrevStep,
  onSubmit,
}: AuthRegisterSectionProps) {
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState('');
  const isFinalStep = registerStep >= totalRegisterSteps;

  const handleFormSubmit = (e: FormEvent) => {
    if (isFinalStep && !acceptedTerms) {
      e.preventDefault();
      playUiSound('error');
      setTermsError('برای تکمیل ثبت‌نام، پذیرش قوانین و مقررات و حریم خصوصی الزامی است.');
      return;
    }
    setTermsError('');
    onSubmit(e);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {/* Step progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span>
            مرحله {toPersianDigits(registerStep)} از {toPersianDigits(totalRegisterSteps)}
          </span>
          <span className="text-teal-700 dark:text-blue-400">{stepLabel}</span>
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: totalRegisterSteps }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i < registerStep
                  ? 'bg-teal-700 dark:bg-blue-500'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Animated 3D Step Body */}
      <div style={{ perspective: 960 }}>
        <AnimatePresence mode="wait" custom={stepDir} initial={false}>
          <m.div
            key={`reg-step-${currentRegisterKind}`}
            custom={stepDir}
            variants={authStep3dVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="space-y-4"
          >
            {currentRegisterKind === 'profile' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('switch', { pan: 0.15 });
                      onChangeRole('customer');
                    }}
                    className={`kk-press rounded-xl border p-3 text-right transition-all cursor-pointer flex items-center gap-2.5 ${
                      role === 'customer'
                        ? 'border-teal-700 dark:border-blue-400 bg-teal-50/85 dark:bg-blue-950/45 text-teal-900 dark:text-blue-200 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <UserIcon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold">حساب مشتری</div>
                      <div className="text-[10px] opacity-80 break-words leading-snug">رزرو نوبت سریع</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('switch', { pan: -0.15 });
                      onChangeRole('manager');
                    }}
                    className={`kk-press rounded-xl border p-3 text-right transition-all cursor-pointer flex items-center gap-2.5 ${
                      role === 'manager'
                        ? 'border-teal-700 dark:border-blue-400 bg-teal-50/85 dark:bg-blue-950/45 text-teal-900 dark:text-blue-200 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Store className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold">مدیر کسب‌وکار</div>
                      <div className="text-[10px] opacity-80 break-words leading-snug">صفحه و تقویم رزرو</div>
                    </div>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    نام و نام خانوادگی (الزامی)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => onChangeName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                  />
                </div>

                <RhythmicPhoneInput
                  label="شماره موبایل (الزامی)"
                  value={phone}
                  onChange={onChangePhone}
                  autoComplete="tel"
                />
              </>
            )}

            {currentRegisterKind === 'otp' && isPreviewSandbox && (
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    کد ۵ رقمی ارسال‌شده به شماره زیر را وارد کنید
                  </p>
                  <p className="text-xs font-mono-num font-black text-teal-700 dark:text-blue-300" dir="ltr">
                    {toPersianDigits(formatIranMobileDisplay(phone))}
                  </p>
                </div>

                {expectedOtp && (
                  <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                    <span>کد آزمایشی پیش‌نمایش:</span>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeOtpCode(expectedOtp);
                        onVerifyRegisterOtp(expectedOtp);
                      }}
                      className="font-black font-mono-num tracking-[0.22em] px-2 py-0.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-300/80 dark:border-amber-600/60 hover:scale-105 transition-transform cursor-pointer"
                      dir="ltr"
                      title="کلیک برای پرکردن سریع کد آزمایشی"
                    >
                      {toPersianDigits(expectedOtp)}
                    </button>
                  </div>
                )}

                <div className="flex justify-center">
                  <LockProgressEmblem filledCount={otpCode.length} total={5} status={otpStatus} />
                </div>

                <div className="relative">
                  <OtpInput
                    length={5}
                    value={otpCode}
                    onChange={(code) => {
                      onChangeOtpCode(code);
                      if (otpStatus === 'error') {
                        onResetOtpError();
                      }
                    }}
                    onComplete={(code) => onVerifyRegisterOtp(code)}
                    status={otpStatus}
                    shakeSeq={otpShakeSeq}
                    onResend={onResendOtp}
                  />
                  <GravityDropError
                    triggerSeq={otpShakeSeq}
                    variant="otp"
                    items={droppedOtpDigits}
                  />
                </div>
              </div>
            )}

            {currentRegisterKind === 'password' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    رمز عبور مطمئن انتخاب کنید (الزامی)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => onChangePassword(e.target.value)}
                      autoComplete="new-password"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={onToggleShowPassword}
                      aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {pwStrength.score > 0 && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((lvl) => (
                        <span
                          key={lvl}
                          className={`h-1 rounded-full transition-colors duration-300 ${
                            pwStrength.score >= lvl
                              ? pwStrength.score === 1
                                ? 'bg-rose-500'
                                : pwStrength.score === 2
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      قدرت رمز عبور: {pwStrength.label}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  بقیه تنظیمات را پس از ساخت حساب داخل پنل تکمیل می‌کنید.
                </p>
              </div>
            )}

            {currentRegisterKind === 'business' && role === 'manager' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    نام کسب‌وکار (الزامی)
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => onChangeBusinessName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    آدرس اختصاصی ساب‌دامین (الزامی)
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden focus-within:border-teal-700 dark:focus-within:border-blue-400" dir="ltr">
                    <input
                      type="text"
                      value={businessSlug}
                      onChange={(e) => onChangeBusinessSlug(sanitizeSlugValue(e.target.value))}
                      className="flex-1 bg-transparent px-3 py-2.5 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <span className="px-3 py-2.5 text-xs text-slate-500 border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num">
                      .keykhalie.ir
                    </span>
                  </div>
                </div>
              </>
            )}
          </m.div>
        </AnimatePresence>
      </div>

      {isFinalStep && (
        <div className="space-y-1.5 pt-1">
          <label className="flex items-start gap-2.5 text-[11px] leading-5 text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (e.target.checked) setTermsError('');
              }}
              className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 dark:text-blue-500 focus:ring-teal-600 cursor-pointer shrink-0"
            />
            <span className="break-words">
              <a
                href="/page/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-teal-700 dark:text-blue-400 hover:underline"
              >
                قوانین و مقررات
              </a>{' '}
              و{' '}
              <a
                href="/page/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-teal-700 dark:text-blue-400 hover:underline"
              >
                سیاست حریم خصوصی
              </a>{' '}
              کی خالیه را مطالعه کرده و می‌پذیرم.
            </span>
          </label>
          {termsError && (
            <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              {termsError}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        {registerStep > 1 && (
          <button
            type="button"
            onClick={onPrevStep}
            className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>مرحله قبل</span>
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="kk-btn-sweep kk-tactile flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-60 text-white dark:text-slate-950 py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
        >
          {isSubmitting && <ButtonProgressRing />}
          <span>
            {isSubmitting
              ? 'در حال ثبت...'
              : currentRegisterKind === 'otp'
                ? 'تایید کد و ادامه'
                : registerStep < totalRegisterSteps
                  ? 'مرحله بعد'
                  : role === 'manager'
                    ? 'ثبت‌نام و ساخت صفحه'
                    : 'تکمیل ثبت‌نام'}
          </span>
        </button>
      </div>
    </form>
  );
});
