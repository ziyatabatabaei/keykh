import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { User, UserRole } from '@/src/types/contracts';
import { hashPassword, verifyPassword } from '@/src/lib/crypto';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isPreviewSandboxMode } from '@/src/lib/runtimeMode';
import {
  isBlockedDefaultIdentifier,
  isWeakOrDefaultPassword,
} from '@/src/lib/security';
import { toPersianDigits } from '@/src/lib/booking';
import { RegistrationSuccessScreen } from '@/src/components/RegistrationSuccessScreen';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  contextMessage?: string;
  allowPreviewSandbox?: boolean;
  users: User[];
  onClose: () => void;
  onLogin: (user: User) => void;
  onClaimAdmin?: (payload: {
    name: string;
    phone: string;
    email?: string;
    passwordHash: string;
  }) => { error?: string };
  onRegister: (payload: {
    name: string;
    phone: string;
    passwordHash: string;
    role: Exclude<UserRole, 'admin'>;
    businessName?: string;
    businessSlug?: string;
    skipRedirect?: boolean;
  }) => { error?: string };
  onEnterPanel?: (role: Exclude<UserRole, 'admin'>) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  contextMessage,
  allowPreviewSandbox,
  users,
  onClose,
  onLogin,
  onClaimAdmin,
  onRegister,
  onEnterPanel,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'claim-admin'>(initialMode);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'customer' | 'manager'>('customer');
  const [businessName, setBusinessName] = useState('');
  const [businessSlug, setBusinessSlug] = useState('');
  const [registerStep, setRegisterStep] = useState(1);
  const [registeredRole, setRegisteredRole] = useState<'customer' | 'manager' | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setPhone('');
    setPassword('');
    setEmail('');
    setName('');
    setRole('customer');
    setBusinessName('');
    setBusinessSlug('');
    setRegisterStep(1);
    setRegisteredRole(null);
    setError('');
    setIsSubmitting(false);
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // One-time admin claim & role preview switcher are shown ONLY in explicit preview sandbox mode
  // and are strictly excluded in production or WordPress BFF mode.
  const isPreviewSandbox = !isWordPressApiEnabled()
    && (allowPreviewSandbox ?? isPreviewSandboxMode());
  const canClaimInitialAdmin =
    isPreviewSandbox &&
    Boolean(onClaimAdmin) &&
    !users.some((u) => u.role === 'admin' && !u.id.startsWith('u-admin'));

  const previewAccounts = isPreviewSandbox
    ? users.map((u) => ({
        user: u,
        roleLabel:
          u.role === 'admin'
            ? 'ادمین کل'
            : u.role === 'manager'
              ? 'مدیر کسب‌وکار'
              : 'مشتری',
      }))
    : [];

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const normalized = phone.trim();
    if (!normalized || !password) {
      setError('شماره موبایل یا ایمیل و رمز عبور الزامی است.');
      return;
    }
    if (isBlockedDefaultIdentifier(normalized) || isWeakOrDefaultPassword(password)) {
      setError('ورود با نام کاربری یا رمز عبور پیش‌فرض مجاز نیست. با حساب شخصی خود وارد شوید.');
      return;
    }

    setIsSubmitting(true);
    try {
      const candidate = users.find(
        (u) =>
          u.phone === normalized ||
          (u.email && u.email.toLowerCase() === normalized.toLowerCase()),
      );
      if (!candidate) {
        setError('شماره موبایل/ایمیل یا رمز عبور صحیح نیست.');
        return;
      }
      const ok = await verifyPassword(password, candidate.passwordHash);
      if (!ok) {
        setError('شماره موبایل/ایمیل یا رمز عبور صحیح نیست.');
        return;
      }
      if (candidate.isDisabled) {
        setError('این حساب کاربری توسط مدیریت غیرفعال شده است.');
        return;
      }
      onLogin(candidate);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    if (!isPreviewSandbox) {
      setError('ورود با گوگل در محیط سرور نیازمند فعال‌سازی OAuth است.');
      return;
    }
    const gmailUser = users.find((u) => u.email && u.email.endsWith('@gmail.com')) ?? users[0];
    if (gmailUser) {
      onLogin(gmailUser);
      onClose();
    } else {
      setError('حساب گوگل یا جیمیل نمونه یافت نشد.');
    }
  };

  const totalRegisterSteps = role === 'manager' ? 3 : 2;

  const handleRegisterNextStep = () => {
    setError('');
    if (registerStep === 1) {
      if (name.trim().length < 2) {
        setError('لطفاً نام و نام خانوادگی را کامل وارد کنید.');
        return;
      }
      if (!/^09\d{9}$/.test(phone.trim())) {
        setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
        return;
      }
      setRegisterStep(2);
      return;
    }
    if (registerStep === 2 && role === 'manager') {
      if (password.trim().length < 8) {
        setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
        return;
      }
      if (isWeakOrDefaultPassword(password)) {
        setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
        return;
      }
      setRegisterStep(3);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (registerStep < totalRegisterSteps) {
      handleRegisterNextStep();
      return;
    }
    setError('');
    if (password.trim().length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (isWeakOrDefaultPassword(password)) {
      setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
      return;
    }
    if (role === 'manager') {
      if (businessName.trim().length < 2) {
        setError('نام کسب‌وکار را وارد کنید.');
        return;
      }
      const cleanSlug = businessSlug.trim().toLowerCase();
      const reserved = new Set([
        'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'plans', 'about', 'contact',
      ]);
      if (!/^[a-z0-9][a-z0-9-]{2,23}$/.test(cleanSlug) || reserved.has(cleanSlug)) {
        setError('آدرس انگلیسی ساب‌دامین معتبر نیست یا جزو نام‌های رزروشده است.');
        return;
      }
    }
    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password.trim());
      const result = onRegister({
        name: name.trim(),
        phone: phone.trim(),
        passwordHash,
        role,
        businessName: businessName.trim(),
        businessSlug: businessSlug.trim().toLowerCase(),
        skipRedirect: true,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setRegisteredRole(role);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClaimAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPreviewSandbox || !onClaimAdmin || isSubmitting) return;
    setError('');
    if (name.trim().length < 2) {
      setError('نام و نام خانوادگی مدیر را کامل وارد کنید.');
      return;
    }
    if (!/^09\d{9}$/.test(phone.trim())) {
      setError('شماره موبایل معتبر (۱۱ رقم با ۰۹) وارد کنید.');
      return;
    }
    if (isBlockedDefaultIdentifier(email.trim())) {
      setError('لطفاً از ایمیل شخصی واقعی استفاده کنید.');
      return;
    }
    if (password.trim().length < 8 || isWeakOrDefaultPassword(password)) {
      setError('یک رمز عبور قوی (حداقل ۸ کاراکتر، غیرپیش‌فرض) انتخاب کنید.');
      return;
    }
    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password.trim());
      const result = onClaimAdmin({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        passwordHash,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="kk-modal-pop w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {mode === 'login'
              ? 'ورود به حساب کی خالیه'
              : mode === 'claim-admin'
                ? 'راه‌اندازی اولیه حساب مدیر اصلی'
                : 'ایجاد حساب جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {contextMessage && (
            <div className="rounded-lg bg-teal-50 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800/60 px-3.5 py-2.5 text-xs leading-6 text-teal-800 dark:text-teal-200">
              {contextMessage}
            </div>
          )}

          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              ثبت‌نام
            </button>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شماره موبایل یا ایمیل
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="username"
                  placeholder="مثال: 09xxxxxxxxx"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  رمز عبور
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="رمز عبور خود را وارد کنید"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
                  dir="ltr"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 disabled:opacity-60 text-white dark:text-slate-950 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting ? 'در حال بررسی...' : 'ورود به حساب'}
              </button>

              {isPreviewSandbox && (
                <>
                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                    <span className="flex-shrink mx-3 text-[11px] text-slate-400">یا</span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.31 7.22 24 12 24z"/>
                      <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.39-1.49-.39-2.24s.14-1.52.39-2.24V6.61H1.18C.43 8.13 0 9.83 0 12s.43 3.87 1.18 5.39l4.09-3.15z"/>
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.22 0 3.17 2.69 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"/>
                    </svg>
                    <span>ورود سریع با گوگل / جیمیل</span>
                  </button>
                </>
              )}

              <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400 text-center">
                ورود با نام‌های کاربری یا رمزهای پیش‌فرض غیرفعال است. اگر حساب ندارید از تب «ثبت‌نام» حساب شخصی بسازید.
              </p>
            </form>
          )}

          {mode === 'register' && registeredRole ? (
            <RegistrationSuccessScreen
              title={
                registeredRole === 'manager'
                  ? 'صفحه کسب‌وکار شما ساخته شد!'
                  : 'حساب کاربری شما آماده است!'
              }
              subtitle={
                registeredRole === 'manager'
                  ? `آدرس اختصاصی ${businessSlug.trim().toLowerCase()}.keykhalie.ir فعال شد.`
                  : 'اکنون می‌توانید در چند ثانیه نوبت خود را رزرو و پیگیری کنید.'
              }
              hint={
                registeredRole === 'manager'
                  ? 'سایر اطلاعات تکمیلی مثل لوگو، گالری تصاویر، ساعات کاری و چیدمان صفحه را هر زمان خواستید داخل پنل مدیریت کامل کنید.'
                  : 'اطلاعات تکمیلی حساب شما همیشه از داخل پنل مشتری قابل ویرایش است.'
              }
              buttonLabel={
                registeredRole === 'manager' ? 'ورود به پنل مدیریت' : 'ورود به پنل مشتری'
              }
              onContinue={() => {
                const next = registeredRole;
                onClose();
                onEnterPanel?.(next);
              }}
            />
          ) : mode === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              {/* Step progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span>
                    مرحله {toPersianDigits(registerStep)} از {toPersianDigits(totalRegisterSteps)}
                  </span>
                  <span className="text-teal-700 dark:text-blue-400">
                    {registerStep === 1
                      ? 'مشخصات پایه'
                      : registerStep === 2
                        ? 'تنظیم رمز عبور'
                        : 'اطلاعات کسب‌وکار'}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {Array.from({ length: totalRegisterSteps }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i < registerStep
                          ? 'bg-teal-700 dark:bg-blue-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {registerStep === 1 && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('customer')}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        role === 'customer'
                          ? 'border-teal-600 bg-teal-50 dark:bg-blue-950/40 text-teal-800 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      حساب مشتری
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('manager')}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                        role === 'manager'
                          ? 'border-teal-600 bg-teal-50 dark:bg-blue-950/40 text-teal-800 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      مدیر کسب‌وکار
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      نام و نام خانوادگی (الزامی)
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: علی حسینی"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      شماره موبایل (الزامی)
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09xxxxxxxxx"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </>
              )}

              {registerStep === 2 && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    رمز عبور مطمئن انتخاب کنید (الزامی)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="حداقل ۸ کاراکتر غیرساده"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    بقیه تنظیمات را پس از ساخت حساب داخل پنل تکمیل می‌کنید.
                  </p>
                </div>
              )}

              {registerStep === 3 && role === 'manager' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      نام کسب‌وکار (الزامی)
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="مثال: سالن مدرن آرمان"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      آدرس اختصاصی ساب‌دامین (الزامی)
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden" dir="ltr">
                      <input
                        type="text"
                        value={businessSlug}
                        onChange={(e) => setBusinessSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        placeholder="arman"
                        className="flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                      <span className="px-3 py-2.5 text-xs text-slate-500 border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono-num">
                        .keykhalie.ir
                      </span>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 pt-1">
                {registerStep > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setRegisterStep((s) => Math.max(1, s - 1));
                    }}
                    className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    مرحله قبل
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 min-h-[42px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 disabled:opacity-60 text-white dark:text-slate-950 py-2.5 text-sm font-bold transition-colors cursor-pointer"
                >
                  {isSubmitting
                    ? 'در حال ثبت...'
                    : registerStep < totalRegisterSteps
                      ? 'مرحله بعد'
                      : role === 'manager'
                        ? 'ثبت‌نام و ساخت صفحه'
                        : 'تکمیل ثبت‌نام'}
                </button>
              </div>
            </form>
          ) : null}

          {mode === 'claim-admin' && canClaimInitialAdmin && (
            <form onSubmit={handleClaimAdminSubmit} className="space-y-4">
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-300/70 dark:border-amber-700/60 p-3 text-[11px] leading-5 text-amber-900 dark:text-amber-200">
                این فرم فقط یک بار برای تعریف حساب مدیر اصلی با رمز عبور دلخواه در پیش‌نمایش محلی فعال است و بلافاصله پس از ثبت قفل می‌شود.
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  نام مدیر اصلی
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام کامل شما"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  شماره موبایل مدیر
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xxxxxxxxx"
                  dir="ltr"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ایمیل (اختیاری)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.ir"
                  dir="ltr"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  رمز عبور قوی (حداقل ۸ کاراکتر)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="رمز عبور اختصاصی و قوی"
                  dir="ltr"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting ? 'در حال ثبت...' : 'فعال‌سازی حساب مدیر اصلی'}
              </button>
            </form>
          )}

          {isPreviewSandbox && previewAccounts.length > 0 && mode === 'login' && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  ورود سریع برای تست (فقط محیط پیش‌نمایش)
                </span>
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  در نسخه نهایی حذف می‌شود
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pl-0.5">
                {previewAccounts.map(({ user: acc, roleLabel }) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onLogin(acc);
                      onClose();
                    }}
                    className="flex flex-col items-start gap-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-teal-600 dark:hover:border-blue-400 px-3 py-2 text-right transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-50 truncate w-full">
                      {acc.name}
                    </span>
                    <span className="text-[10px] font-medium text-teal-700 dark:text-blue-300">
                      {roleLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {canClaimInitialAdmin && mode !== 'claim-admin' && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('claim-admin');
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>راه‌اندازی اولیه حساب مدیر اصلی (یک‌بارمصرف در پیش‌نمایش)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
