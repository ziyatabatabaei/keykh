import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, Check, KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import { User, UserRole } from '@/src/types/contracts';
import { generateSecureCode, hashPassword, verifyPassword } from '@/src/lib/crypto';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isPreviewSandboxMode } from '@/src/lib/runtimeMode';
import {
  isBlockedDefaultIdentifier,
  isWeakOrDefaultPassword,
} from '@/src/lib/security';
import { toPersianDigits } from '@/src/lib/booking';
import { RegistrationSuccessScreen } from '@/src/components/auth/RegistrationSuccessScreen';
import {
  detectIranOperator,
  extractNormalizedIranPhoneInput,
  isValidIranMobile,
} from '@/src/lib/phoneFormat';
import { AnimatePresence, m, MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { KK_EASE_OUT, KK_SPRING_MODAL, KK_SPRING_PILL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';
import { validateStrictEmail, validateStrictSlug } from '@/src/lib/formValidation';
import { AuthClaimAdminSection } from './AuthClaimAdminSection';
import { AuthLoginSection } from './AuthLoginSection';
import { AuthRegisterSection } from './AuthRegisterSection';
import {
  evaluatePasswordStrength,
  getAuthShowcaseConfig,
  type RegisterStepKind,
} from './authShared';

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
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'customer' | 'manager'>('customer');
  const [businessName, setBusinessName] = useState('');
  const [businessSlug, setBusinessSlug] = useState('');
  const [registerStep, setRegisterStep] = useState(1);
  const [stepDir, setStepDir] = useState<'fwd' | 'bwd'>('fwd');
  const [registeredRole, setRegisteredRole] = useState<'customer' | 'manager' | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Interactive OTP state (sandbox preview verification & ready UI for SMS OTP backend)
  const [otpStage, setOtpStage] = useState<'phone' | 'code'>('phone');
  const [otpCode, setOtpCode] = useState('');
  const [expectedOtp, setExpectedOtp] = useState('');
  const [otpStatus, setOtpStatus] = useState<'idle' | 'error' | 'success'>('idle');
  const [otpShakeSeq, setOtpShakeSeq] = useState(0);
  const [droppedOtpDigits, setDroppedOtpDigits] = useState<string[]>([]);
  const [pwErrorSeq, setPwErrorSeq] = useState(0);
  const [droppedPwCount, setDroppedPwCount] = useState(6);
  const [otpCandidate, setOtpCandidate] = useState<User | null>(null);
  const [registerPhoneVerified, setRegisterPhoneVerified] = useState(false);
  const verifyTimerRef = useRef<number | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  const wasOpenRef = useRef(false);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    // Reset fields/mode ONLY on a genuine closed -> open transition so parent
    // re-renders (e.g., mobile keyboard open / viewport resize) NEVER snap
    // the user back from Register to Login or wipe typed inputs.
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      setMode(initialMode);
      setLoginMethod('password');
      setPhone('');
      setPassword('');
      setShowPassword(false);
      setEmail('');
      setName('');
      setRole('customer');
      setBusinessName('');
      setBusinessSlug('');
      setRegisterStep(1);
      setStepDir('fwd');
      setRegisteredRole(null);
      setOtpStage('phone');
      setOtpCode('');
      setExpectedOtp('');
      setOtpStatus('idle');
      setOtpShakeSeq(0);
      setDroppedOtpDigits([]);
      setPwErrorSeq(0);
      setDroppedPwCount(6);
      setOtpCandidate(null);
      setRegisterPhoneVerified(false);
      setError('');
      setIsSubmitting(false);
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
    };
  }, [isOpen, initialMode]);

  // One-time admin claim & role preview switcher are shown ONLY in explicit preview sandbox mode
  // and are strictly excluded in production or WordPress BFF mode.
  const isPreviewSandbox = !isWordPressApiEnabled()
    && (allowPreviewSandbox ?? isPreviewSandboxMode());

  const registerStepsList = useMemo<RegisterStepKind[]>(() => {
    const steps: RegisterStepKind[] = ['profile'];
    if (isPreviewSandbox) {
      steps.push('otp');
    }
    steps.push('password');
    if (role === 'manager') {
      steps.push('business');
    }
    return steps;
  }, [isPreviewSandbox, role]);

  const currentRegisterKind: RegisterStepKind =
    registerStepsList[Math.min(registerStep - 1, registerStepsList.length - 1)] ?? 'profile';

  const operatorBadge = useMemo(() => detectIranOperator(phone), [phone]);
  const pwStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const canClaimInitialAdmin = useMemo(
    () =>
      isPreviewSandbox &&
      Boolean(onClaimAdmin) &&
      !users.some((u) => u.role === 'admin' && !u.id.startsWith('u-admin')),
    [isPreviewSandbox, onClaimAdmin, users],
  );

  const previewAccounts = useMemo(
    () =>
      isPreviewSandbox
        ? users.map((u) => ({
            user: u,
            roleLabel:
              u.role === 'admin'
                ? 'ادمین کل'
                : u.role === 'manager'
                  ? 'مدیر کسب‌وکار'
                  : 'مشتری',
          }))
        : [],
    [isPreviewSandbox, users],
  );

  const handleCloseModal = () => {
    playUiSound('close');
    onClose();
  };

  const issueSandboxOtp = (): string => {
    const code = generateSecureCode('0123456789', 5);
    setExpectedOtp(code);
    setOtpCode('');
    setOtpStatus('idle');
    return code;
  };

  const triggerOtpError = (message: string, wrongCode?: string) => {
    const raw = (wrongCode ?? otpCode).slice(0, 5);
    const digits = raw.length > 0 ? toPersianDigits(raw).split('') : [];
    playUiSound('wrong-code', { force: true });
    setDroppedOtpDigits(digits);
    setOtpCode('');
    setOtpStatus('error');
    setOtpShakeSeq((s) => s + 1);
    setError(message);
  };

  const triggerPasswordError = (message: string) => {
    playUiSound('wrong-code', { force: true });
    setDroppedPwCount(Math.min(12, Math.max(4, password.length)));
    setPassword('');
    setPwErrorSeq((s) => s + 1);
    setError(message);
    window.setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 90);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const normalized = phone.trim();
    if (!normalized || !password) {
      playUiSound('error');
      setError('شماره موبایل یا ایمیل و رمز عبور الزامی است.');
      return;
    }
    if (isBlockedDefaultIdentifier(normalized) || isWeakOrDefaultPassword(password)) {
      triggerPasswordError('ورود با نام کاربری یا رمز عبور پیش‌فرض مجاز نیست. با حساب شخصی خود وارد شوید.');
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
        triggerPasswordError('شماره موبایل/ایمیل یا رمز عبور صحیح نیست.');
        return;
      }
      const ok = await verifyPassword(password, candidate.passwordHash);
      if (!ok) {
        triggerPasswordError('شماره موبایل/ایمیل یا رمز عبور صحیح نیست.');
        return;
      }
      if (candidate.isDisabled) {
        playUiSound('error');
        setError('این حساب کاربری توسط مدیریت غیرفعال شده است.');
        return;
      }
      playUiSound('code-valid', { force: true });
      onLogin(candidate);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartOtpLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isPreviewSandbox) {
      playUiSound('error');
      setError('ورود با کد یک‌بارمصرف پیامکی پس از اتصال سرویس پیامک سرور فعال می‌شود. فعلاً از تب «رمز عبور» وارد شوید.');
      return;
    }
    const cleanPhone = extractNormalizedIranPhoneInput(phone);
    if (!isValidIranMobile(cleanPhone)) {
      playUiSound('error');
      setError('شماره موبایل معتبر (۱۱ رقم با ۰۹) وارد کنید.');
      return;
    }
    const candidate = users.find((u) => u.phone === cleanPhone);
    if (!candidate) {
      playUiSound('error');
      setError('حسابی با این شماره موبایل پیدا نشد. می‌توانید از تب «ثبت‌نام» حساب بسازید.');
      return;
    }
    if (candidate.isDisabled) {
      playUiSound('error');
      setError('این حساب کاربری توسط مدیریت غیرفعال شده است.');
      return;
    }
    setPhone(cleanPhone);
    setOtpCandidate(candidate);
    issueSandboxOtp();
    playUiSound('switch', { pan: -0.25 });
    setStepDir('fwd');
    setOtpStage('code');
  };

  const verifyOtpLoginCode = (codeToCheck: string) => {
    if (!isPreviewSandbox || !otpCandidate) return;
    if (codeToCheck.length < 5) {
      triggerOtpError('هر ۵ رقم کد تایید را وارد کنید.', codeToCheck);
      return;
    }
    if (codeToCheck !== expectedOtp) {
      triggerOtpError('کد واردشده نادرست است. دوباره بررسی کنید.', codeToCheck);
      return;
    }
    setError('');
    setOtpStatus('success');
    playUiSound('code-valid', { force: true });
    verifyTimerRef.current = window.setTimeout(() => {
      onLogin(otpCandidate);
      onClose();
    }, 360);
  };

  const handleGoogleLogin = () => {
    if (!isPreviewSandbox) {
      playUiSound('error');
      setError('ورود با گوگل در محیط سرور نیازمند فعال‌سازی OAuth است.');
      return;
    }
    const gmailUser = users.find((u) => u.email && u.email.endsWith('@gmail.com')) ?? users[0];
    if (gmailUser) {
      onLogin(gmailUser);
      onClose();
    } else {
      playUiSound('error');
      setError('حساب گوگل یا جیمیل نمونه یافت نشد.');
    }
  };

  const totalRegisterSteps = registerStepsList.length;

  const verifyRegisterOtpCode = (codeToCheck: string) => {
    if (!isPreviewSandbox) return;
    if (codeToCheck.length < 5) {
      triggerOtpError('لطفاً هر ۵ رقم کد تایید موبایل را وارد کنید.', codeToCheck);
      return;
    }
    if (codeToCheck !== expectedOtp) {
      triggerOtpError('کد تایید مطابقت ندارد. عدد صحیح نمایش‌داده‌شده را وارد کنید.', codeToCheck);
      return;
    }
    setError('');
    setOtpStatus('success');
    setRegisterPhoneVerified(true);
    playUiSound('code-valid', { force: true });
    verifyTimerRef.current = window.setTimeout(() => {
      setStepDir('fwd');
      setRegisterStep((prev) => {
        const next = Math.min(totalRegisterSteps, prev + 1);
        playUiSound('progress', { progressRatio: next / totalRegisterSteps, pan: -0.22 });
        return next;
      });
    }, 380);
  };

  const handleRegisterNextStep = () => {
    setError('');
    if (currentRegisterKind === 'profile') {
      if (name.trim().length < 2) {
        playUiSound('error');
        setError('لطفاً نام و نام خانوادگی را کامل وارد کنید.');
        return;
      }
      const cleanPhone = extractNormalizedIranPhoneInput(phone);
      if (!isValidIranMobile(cleanPhone)) {
        playUiSound('error');
        setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
        return;
      }
      setPhone(cleanPhone);
      if (isPreviewSandbox && !registerPhoneVerified) {
        issueSandboxOtp();
      }
      setStepDir('fwd');
      setRegisterStep((s) => {
        const next = Math.min(totalRegisterSteps, s + 1);
        playUiSound('progress', { progressRatio: next / totalRegisterSteps, pan: -0.22 });
        return next;
      });
      return;
    }

    if (currentRegisterKind === 'otp') {
      verifyRegisterOtpCode(otpCode);
      return;
    }

    if (currentRegisterKind === 'password' && role === 'manager') {
      if (password.trim().length < 8) {
        playUiSound('error');
        setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
        return;
      }
      if (isWeakOrDefaultPassword(password)) {
        playUiSound('error');
        setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
        return;
      }
      setStepDir('fwd');
      setRegisterStep((s) => {
        const next = Math.min(totalRegisterSteps, s + 1);
        playUiSound('progress', { progressRatio: next / totalRegisterSteps, pan: -0.22 });
        return next;
      });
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
      playUiSound('error');
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (isWeakOrDefaultPassword(password)) {
      playUiSound('error');
      setError('این رمز عبور بیش از حد ساده یا پیش‌فرض است. یک رمز قوی‌تر انتخاب کنید.');
      return;
    }
    if (role === 'manager') {
      if (businessName.trim().length < 2) {
        playUiSound('error');
        setError('نام کسب‌وکار را وارد کنید.');
        return;
      }
      const slugCheck = validateStrictSlug(businessSlug, { required: true, minLength: 3 });
      const cleanSlug = slugCheck.normalized;
      const reserved = new Set([
        'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'plans', 'about', 'contact',
      ]);
      if (!slugCheck.valid || cleanSlug.length > 24 || reserved.has(cleanSlug)) {
        playUiSound('error');
        setError(slugCheck.error ?? 'آدرس انگلیسی ساب‌دامین معتبر نیست یا جزو نام‌های رزروشده است.');
        return;
      }
    }
    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password.trim());
      const result = onRegister({
        name: name.trim(),
        phone: extractNormalizedIranPhoneInput(phone),
        passwordHash,
        role,
        businessName: businessName.trim(),
        businessSlug: businessSlug.trim().toLowerCase(),
        skipRedirect: true,
      });
      if (result.error) {
        playUiSound('error');
        setError(result.error);
        return;
      }
      playUiSound('success');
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
      playUiSound('error');
      setError('نام و نام خانوادگی مدیر را کامل وارد کنید.');
      return;
    }
    const cleanPhone = extractNormalizedIranPhoneInput(phone);
    if (!isValidIranMobile(cleanPhone)) {
      playUiSound('error');
      setError('شماره موبایل معتبر (۱۱ رقم با ۰۹) وارد کنید.');
      return;
    }
    const emailCheck = validateStrictEmail(email, { required: false });
    if (!emailCheck.valid) {
      playUiSound('error');
      setError(emailCheck.error ?? 'نشانی ایمیل معتبر نیست.');
      return;
    }
    if (isBlockedDefaultIdentifier(emailCheck.normalized)) {
      playUiSound('error');
      setError('لطفاً از ایمیل شخصی واقعی استفاده کنید.');
      return;
    }
    if (password.trim().length < 8 || isWeakOrDefaultPassword(password)) {
      playUiSound('error');
      setError('یک رمز عبور قوی (حداقل ۸ کاراکتر، غیرپیش‌فرض) انتخاب کنید.');
      return;
    }
    setIsSubmitting(true);
    try {
      const passwordHash = await hashPassword(password.trim());
      const result = onClaimAdmin({
        name: name.trim(),
        phone: cleanPhone,
        email: emailCheck.normalized || undefined,
        passwordHash,
      });
      if (result.error) {
        playUiSound('error');
        setError(result.error);
        return;
      }
      playUiSound('success');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepLabel =
    currentRegisterKind === 'profile'
      ? 'مشخصات پایه و موبایل'
      : currentRegisterKind === 'otp'
        ? 'تایید شماره موبایل'
        : currentRegisterKind === 'password'
          ? 'تنظیم رمز عبور'
          : 'اطلاعات کسب‌وکار';

  const showcaseConfig = getAuthShowcaseConfig(mode, role);

  return (
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="ورود و ثبت‌نام در کی خالیه"
      backdropClassName="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 backdrop-blur-none sm:backdrop-blur-xs p-3 sm:p-4"
      panelClassName="kk-auth-aura-frame w-full max-w-[392px] sm:max-w-[440px] md:max-w-3xl max-h-[86dvh] sm:max-h-[90vh] flex flex-col"
      variant="modal"
    >
      <div className="kk-auth-aura-inner kk-modal-beam flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden bg-white dark:bg-slate-900">
        {/* Architectural Adaptive Showcase Rail (Desktop & Tablet) */}
        <aside className="hidden md:flex md:w-[37%] shrink-0 flex-col justify-between p-6 text-white bg-gradient-to-br from-teal-800 via-teal-700 to-teal-900 dark:from-[#0F172A] dark:via-[#172554] dark:to-[#090F1E] border-l border-white/10">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-tight text-teal-100 dark:text-blue-200">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{showcaseConfig.eyebrow}</span>
            </div>

            <AnimatePresence mode="wait">
              <m.div
                key={`${mode}-${role}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: KK_SPRING_MODAL }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.14, ease: KK_EASE_OUT } }}
                className="space-y-2"
              >
                <h3 className="text-xl font-black leading-snug text-white">
                  {showcaseConfig.heading}
                </h3>
                <p className="text-xs leading-6 text-teal-100/90 dark:text-slate-300">
                  سامانه مدیریت نوبت، زمان‌بندی ظرفیت و صفحه اختصاصی کسب‌وکارها
                </p>
              </m.div>
            </AnimatePresence>

            <ul className="space-y-3 pt-2 border-t border-white/15">
              {showcaseConfig.bullets.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-xs leading-5 text-white/95 dark:text-slate-200">
                  <span className="mt-0.5 w-4 h-4 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 text-emerald-300 dark:text-blue-300" />
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-white/15 flex items-center justify-between text-[11px] text-teal-100/85 dark:text-slate-400">
            <span className="font-bold">
              {operatorBadge ? `اپراتور: ${operatorBadge.name}` : 'پلتفرم کی خالیه'}
            </span>
            <span className="font-mono-num" dir="ltr">keykhalie.ir</span>
          </div>
        </aside>

        {/* Main Interactive Auth Panel */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
          {/* Pinned Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-teal-50 dark:bg-blue-950/60 border border-teal-600/25 dark:border-blue-400/30 flex items-center justify-center text-teal-700 dark:text-blue-300 shrink-0">
                {mode === 'login' ? (
                  <KeyRound className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : mode === 'claim-admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </span>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 break-words leading-snug">
                {mode === 'login'
                  ? 'ورود به حساب کی خالیه'
                  : mode === 'claim-admin'
                    ? 'راه‌اندازی اولیه حساب مدیر اصلی'
                    : 'ایجاد حساب جدید'}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="بستن پنجره"
              className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:p-6 space-y-2.5 sm:space-y-4">
            {contextMessage && (
              <div className="rounded-xl bg-teal-50/90 dark:bg-blue-950/40 border border-teal-600/25 dark:border-blue-400/30 px-3 py-2 text-[11px] sm:text-xs leading-5 sm:leading-6 text-teal-900 dark:text-blue-200">
                {contextMessage}
              </div>
            )}

            {/* Top Mode Switcher with morphing pill */}
            {mode !== 'claim-admin' && !registeredRole && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('switch', { pan: 0.15 });
                    setMode('login');
                    setOtpStage('phone');
                    setError('');
                  }}
                  className={`relative py-2 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'text-teal-800 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
                  }`}
                >
                  {mode === 'login' && (
                    <m.span
                      layoutId="kk-auth-mode-pill"
                      transition={KK_SPRING_PILL}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">ورود به حساب</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('switch', { pan: -0.15 });
                    setMode('register');
                    setRegisterStep(1);
                    setError('');
                  }}
                  className={`relative py-2 text-xs font-extrabold rounded-lg transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'text-teal-800 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
                  }`}
                >
                  {mode === 'register' && (
                    <m.span
                      layoutId="kk-auth-mode-pill"
                      transition={KK_SPRING_PILL}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">ثبت‌نام سریع</span>
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="kk-shake rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300/80 dark:border-rose-800/70 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            {mode === 'login' && (
              <AuthLoginSection
                loginMethod={loginMethod}
                otpStage={otpStage}
                stepDir={stepDir}
                phone={phone}
                password={password}
                showPassword={showPassword}
                isSubmitting={isSubmitting}
                isPreviewSandbox={isPreviewSandbox}
                otpCode={otpCode}
                expectedOtp={expectedOtp}
                otpStatus={otpStatus}
                otpShakeSeq={otpShakeSeq}
                droppedOtpDigits={droppedOtpDigits}
                pwErrorSeq={pwErrorSeq}
                droppedPwCount={droppedPwCount}
                passwordInputRef={passwordInputRef}
                onChangeLoginMethod={(method) => {
                  setLoginMethod(method);
                  setOtpStage('phone');
                  setStepDir(method === 'password' ? 'bwd' : 'fwd');
                  if (method === 'otp') {
                    setOtpStatus('idle');
                    setOtpCode('');
                  }
                  setError('');
                }}
                onChangeOtpStage={(stage) => {
                  setStepDir(stage === 'phone' ? 'bwd' : 'fwd');
                  setOtpStage(stage);
                }}
                onChangePhone={setPhone}
                onChangePassword={setPassword}
                onToggleShowPassword={() => setShowPassword((v) => !v)}
                onChangeOtpCode={setOtpCode}
                onResetOtpError={() => {
                  setOtpStatus('idle');
                  setError('');
                }}
                onClearError={() => setError('')}
                onSubmitPassword={handleLoginSubmit}
                onStartOtpLogin={handleStartOtpLogin}
                onVerifyOtpLogin={verifyOtpLoginCode}
                onResendOtp={() => {
                  if (isPreviewSandbox) issueSandboxOtp();
                }}
                onGoogleLogin={handleGoogleLogin}
              />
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
              <AuthRegisterSection
                registerStep={registerStep}
                totalRegisterSteps={totalRegisterSteps}
                stepLabel={stepLabel}
                currentRegisterKind={currentRegisterKind}
                stepDir={stepDir}
                role={role}
                name={name}
                phone={phone}
                password={password}
                showPassword={showPassword}
                pwStrength={pwStrength}
                businessName={businessName}
                businessSlug={businessSlug}
                isPreviewSandbox={isPreviewSandbox}
                isSubmitting={isSubmitting}
                otpCode={otpCode}
                expectedOtp={expectedOtp}
                otpStatus={otpStatus}
                otpShakeSeq={otpShakeSeq}
                droppedOtpDigits={droppedOtpDigits}
                onChangeRole={setRole}
                onChangeName={setName}
                onChangePhone={(nextPhone) => {
                  setRegisterPhoneVerified(false);
                  setPhone(nextPhone);
                }}
                onChangePassword={setPassword}
                onToggleShowPassword={() => setShowPassword((v) => !v)}
                onChangeBusinessName={setBusinessName}
                onChangeBusinessSlug={setBusinessSlug}
                onChangeOtpCode={setOtpCode}
                onResetOtpError={() => {
                  setOtpStatus('idle');
                  setError('');
                }}
                onVerifyRegisterOtp={verifyRegisterOtpCode}
                onResendOtp={() => {
                  issueSandboxOtp();
                }}
                onPrevStep={() => {
                  setError('');
                  setStepDir('bwd');
                  setRegisterStep((s) => {
                    const prev = Math.max(1, s - 1);
                    playUiSound('progress', {
                      progressRatio: prev / totalRegisterSteps,
                      pan: 0.22,
                    });
                    return prev;
                  });
                }}
                onSubmit={handleRegisterSubmit}
              />
            ) : null}

            {mode === 'claim-admin' && canClaimInitialAdmin && (
              <AuthClaimAdminSection
                name={name}
                phone={phone}
                email={email}
                password={password}
                isSubmitting={isSubmitting}
                onChangeName={setName}
                onChangePhone={setPhone}
                onChangeEmail={setEmail}
                onChangePassword={setPassword}
                onBack={() => {
                  setMode('login');
                  setError('');
                }}
                onSubmit={handleClaimAdminSubmit}
              />
            )}

            {/* Preview Sandbox Switcher (compact horizontal strip on mobile so login stays compact) */}
            {isPreviewSandbox && previewAccounts.length > 0 && mode === 'login' && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    ورود سریع برای تست (محیط پیش‌نمایش)
                  </span>
                  <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                    در نسخه نهایی حذف می‌شود
                  </span>
                </div>
                <div className="flex sm:grid sm:grid-cols-2 gap-2 overflow-x-auto sm:overflow-y-auto sm:max-h-36 pb-1 sm:pb-0 kk-scrollbar-none">
                  {previewAccounts.map(({ user: acc, roleLabel }) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        onLogin(acc);
                        onClose();
                      }}
                      className="kk-press flex flex-col items-start gap-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-teal-600 dark:hover:border-blue-400 px-3 py-1.5 sm:py-2 text-right transition-colors cursor-pointer shrink-0 min-w-[138px] sm:min-w-0"
                    >
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-50 break-words leading-snug w-full">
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
                    playUiSound('tap');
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
    </MotionPortalModal>
  );
}
