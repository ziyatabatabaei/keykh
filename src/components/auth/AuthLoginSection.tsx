import { memo, type FormEvent, type RefObject } from 'react';
import { Eye, EyeOff, KeyRound, MessageSquareCode, Smartphone } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { RhythmicPhoneInput } from '@/src/components/auth/RhythmicPhoneInput';
import { ButtonProgressRing, LockProgressEmblem } from '@/src/components/auth/LockProgressEmblem';
import { OtpInput } from '@/src/components/ui/OtpInput';
import { GravityDropError } from '@/src/components/ui/GravityDropError';
import { toPersianDigits } from '@/src/lib/booking';
import { formatIranMobileDisplay } from '@/src/lib/phoneFormat';
import { KK_SPRING_PILL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';
import { authStep3dVariants } from './authShared';

export interface AuthLoginSectionProps {
  loginMethod: 'password' | 'otp';
  otpStage: 'phone' | 'code';
  stepDir: 'fwd' | 'bwd';
  phone: string;
  password: string;
  showPassword: boolean;
  isSubmitting: boolean;
  isPreviewSandbox: boolean;
  otpCode: string;
  expectedOtp: string;
  otpStatus: 'idle' | 'error' | 'success';
  otpShakeSeq: number;
  droppedOtpDigits: string[];
  pwErrorSeq: number;
  droppedPwCount: number;
  passwordInputRef: RefObject<HTMLInputElement | null>;
  onChangeLoginMethod: (method: 'password' | 'otp') => void;
  onChangeOtpStage: (stage: 'phone' | 'code') => void;
  onChangePhone: (value: string) => void;
  onChangePassword: (value: string) => void;
  onToggleShowPassword: () => void;
  onChangeOtpCode: (code: string) => void;
  onResetOtpError: () => void;
  onClearError: () => void;
  onSubmitPassword: (e: FormEvent) => void;
  onStartOtpLogin: (e: FormEvent) => void;
  onVerifyOtpLogin: (code: string) => void;
  onResendOtp: () => void;
  onGoogleLogin: () => void;
}

export const AuthLoginSection = memo(function AuthLoginSection({
  loginMethod,
  otpStage,
  stepDir,
  phone,
  password,
  showPassword,
  isSubmitting,
  isPreviewSandbox,
  otpCode,
  expectedOtp,
  otpStatus,
  otpShakeSeq,
  droppedOtpDigits,
  pwErrorSeq,
  droppedPwCount,
  passwordInputRef,
  onChangeLoginMethod,
  onChangeOtpStage,
  onChangePhone,
  onChangePassword,
  onToggleShowPassword,
  onChangeOtpCode,
  onResetOtpError,
  onClearError,
  onSubmitPassword,
  onStartOtpLogin,
  onVerifyOtpLogin,
  onResendOtp,
  onGoogleLogin,
}: AuthLoginSectionProps) {
  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Method switcher: Password vs Mobile OTP with morphing pill */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 sm:pb-2.5">
        <button
          type="button"
          onClick={() => {
            playUiSound('switch', { pan: 0.15 });
            onChangeLoginMethod('password');
          }}
          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            loginMethod === 'password'
              ? 'text-teal-800 dark:text-blue-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {loginMethod === 'password' && (
            <m.span
              layoutId="kk-auth-method-pill"
              transition={KK_SPRING_PILL}
              aria-hidden="true"
              className="absolute inset-0 rounded-lg bg-teal-50 dark:bg-blue-950/50 border border-teal-600/30 dark:border-blue-400/35"
            />
          )}
          <KeyRound className="relative z-10 w-3.5 h-3.5" />
          <span className="relative z-10">با رمز عبور</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playUiSound('switch', { pan: -0.15 });
            onChangeLoginMethod('otp');
          }}
          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            loginMethod === 'otp'
              ? 'text-teal-800 dark:text-blue-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {loginMethod === 'otp' && (
            <m.span
              layoutId="kk-auth-method-pill"
              transition={KK_SPRING_PILL}
              aria-hidden="true"
              className="absolute inset-0 rounded-lg bg-teal-50 dark:bg-blue-950/50 border border-teal-600/30 dark:border-blue-400/35"
            />
          )}
          <MessageSquareCode className="relative z-10 w-3.5 h-3.5" />
          <span className="relative z-10">کد پیامکی (OTP)</span>
        </button>
      </div>

      <div style={{ perspective: 960 }}>
        <AnimatePresence mode="wait" custom={stepDir} initial={false}>
          {loginMethod === 'password' ? (
            <m.form
              key="login-pw"
              custom={stepDir}
              variants={authStep3dVariants}
              initial="enter"
              animate="center"
              exit="exit"
              onSubmit={onSubmitPassword}
              className="space-y-3 sm:space-y-4"
            >
              <RhythmicPhoneInput
                label="شماره موبایل یا ایمیل"
                value={phone}
                onChange={onChangePhone}
                autoComplete="username"
                allowEmail
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  رمز عبور
                </label>
                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => onChangePassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:ring-2 focus:ring-teal-600/15 focus:outline-none transition-all"
                    dir="ltr"
                  />
                  <GravityDropError
                    triggerSeq={pwErrorSeq}
                    variant="dots"
                    mask
                    maskCount={droppedPwCount}
                    align="start"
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

              <button
                type="submit"
                disabled={isSubmitting}
                className="kk-btn-sweep kk-tactile w-full min-h-[42px] sm:min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-60 text-white dark:text-slate-950 py-2 sm:py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                {isSubmitting && <ButtonProgressRing />}
                <span>{isSubmitting ? 'در حال بررسی...' : 'ورود به حساب'}</span>
              </button>
            </m.form>
          ) : otpStage === 'phone' ? (
            <m.form
              key="login-otp-phone"
              custom={stepDir}
              variants={authStep3dVariants}
              initial="enter"
              animate="center"
              exit="exit"
              onSubmit={onStartOtpLogin}
              className="space-y-4"
            >
              <RhythmicPhoneInput
                label="شماره موبایل ثبت‌شده"
                value={phone}
                onChange={onChangePhone}
                autoComplete="tel"
              />

              <button
                type="submit"
                className="kk-btn-sweep kk-tactile w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <Smartphone className="w-4 h-4" />
                <span>ارسال کد تایید پیامکی</span>
              </button>
            </m.form>
          ) : (
            <m.div
              key="login-otp-code"
              custom={stepDir}
              variants={authStep3dVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="space-y-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  کد ۵ رقمی به شماره{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-slate-50" dir="ltr">
                    {toPersianDigits(formatIranMobileDisplay(phone, true))}
                  </strong>{' '}
                  ارسال شد
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('switch', { pan: 0.25 });
                    onChangeOtpStage('phone');
                    onClearError();
                  }}
                  className="text-teal-700 dark:text-blue-400 font-bold hover:underline cursor-pointer shrink-0"
                >
                  ویرایش شماره
                </button>
              </div>

              {isPreviewSandbox && expectedOtp && (
                <div className="rounded-xl bg-amber-50/85 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <span>کد آزمایشی پیش‌نمایش:</span>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeOtpCode(expectedOtp);
                      onVerifyOtpLogin(expectedOtp);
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
                  onComplete={(code) => onVerifyOtpLogin(code)}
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

              <button
                type="button"
                onClick={() => onVerifyOtpLogin(otpCode)}
                className="kk-btn-sweep kk-tactile w-full min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 py-2.5 text-sm font-extrabold transition-colors cursor-pointer"
              >
                تایید و ورود سریع
              </button>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {isPreviewSandbox && (
        <>
          <div className="relative flex py-0.5 sm:py-1 items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
            <span className="flex-shrink mx-3 text-[11px] text-slate-400">یا</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
          </div>

          <button
            type="button"
            onClick={onGoogleLogin}
            className="kk-press w-full min-h-[40px] sm:min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.31 7.22 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.39-1.49-.39-2.24s.14-1.52.39-2.24V6.61H1.18C.43 8.13 0 9.83 0 12s.43 3.87 1.18 5.39l4.09-3.15z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.22 0 3.17 2.69 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>ورود سریع با گوگل / جیمیل</span>
          </button>
        </>
      )}

      <p className="text-[10.5px] sm:text-[11px] leading-4 sm:leading-5 text-slate-500 dark:text-slate-400 text-center">
        ورود با رمز پیش‌فرض غیرفعال است؛ اگر حساب ندارید ثبت‌نام کنید.
      </p>
    </div>
  );
});
