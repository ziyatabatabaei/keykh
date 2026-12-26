import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  MessageSquareCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { User, UserRole } from '@/src/types/contracts';
import { generateSecureCode, hashPassword, verifyPassword } from '@/src/lib/crypto';
import { isWordPressApiEnabled } from '@/src/lib/apiClient';
import { isPreviewSandboxMode } from '@/src/lib/runtimeMode';
import {
  isBlockedDefaultIdentifier,
  isWeakOrDefaultPassword,
} from '@/src/lib/security';
import { toPersianDigits } from '@/src/lib/booking';
import { RegistrationSuccessScreen } from '@/src/components/RegistrationSuccessScreen';
import { OtpInput } from '@/src/components/OtpInput';
import {
  detectIranOperator,
  extractNormalizedIranPhoneInput,
  formatIranMobileDisplay,
  isValidIranMobile,
} from '@/src/lib/phoneFormat';
import { AnimatePresence, m, MotionPortalModal } from '@/src/components/MotionPrimitives';
import { RhythmicPhoneInput } from '@/src/components/RhythmicPhoneInput';
import { ButtonProgressRing, LockProgressEmblem } from '@/src/components/LockProgressEmblem';
import { GravityDropError } from '@/src/components/GravityDropError';
import { KK_EASE_OUT, KK_SPRING_MODAL, KK_SPRING_PILL } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';
import { ValidatedInput } from '@/src/components/ValidatedInputs';
import {
  sanitizeSlugValue,
  validateStrictEmail,
  validateStrictSlug,
} from '@/src/lib/formValidation';

const authStep3dVariants = {
  enter: (dir: 'fwd' | 'bwd') => ({
    opacity: 0,
    x: dir === 'fwd' ? -36 : 36,
    rotateY: dir === 'fwd' ? 8 : -8,
    scale: 0.965,
  }),
  center: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    transition: KK_SPRING_MODAL,
  },
  exit: (dir: 'fwd' | 'bwd') => ({
    opacity: 0,
    x: dir === 'fwd' ? 28 : -28,
    rotateY: dir === 'fwd' ? -6 : 6,
    scale: 0.975,
    transition: { duration: 0.15, ease: KK_EASE_OUT },
  }),
};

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

type RegisterStepKind = 'profile' | 'otp' | 'password' | 'business';

function evaluatePasswordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  const trimmed = pw.trim();
  if (!trimmed) return { score: 0, label: '' };
  if (trimmed.length < 8 || isWeakOrDefaultPassword(trimmed)) {
    return { score: 1, label: 'ضعیف' };
  }
  const hasMixed =
    /[A-Za-z]/.test(trimmed) && /\d/.test(trimmed) && (trimmed.length >= 10 || /[^A-Za-z0-9]/.test(trimmed));
  if (hasMixed) return { score: 3, label: 'عالی' };
  return { score: 2, label: 'مناسب' };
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

  const showcaseConfig =
    mode === 'claim-admin'
      ? {
          eyebrow: 'راه‌اندازی امن',
          heading: 'تعریف مدیر کل سامانه',
          bullets: [
            'تنظیم رمز عبور اختصاصی با رمزنگاری PBKDF2',
            'دسترسی کامل به پلن‌ها، دسته‌بندی‌ها و منوها',
            'قفل خودکار فرم پس از فعال‌سازی اولیه',
          ],
        }
      : mode === 'register' && role === 'manager'
        ? {
            eyebrow: 'ویژه صاحبان کسب‌وکار',
            heading: 'صفحه رزرو اختصاصی خودت را بساز',
            bullets: [
              'آدرس اختصاصی با نام برند روی keykhalie.ir',
              'جلوگیری خودکار از تداخل نوبت‌ها و مدیریت ظرفیت',
              'ارسال پیامک تایید و یادآوری خودکار به مشتریان',
            ],
          }
        : mode === 'register'
          ? {
              eyebrow: 'تجربه سریع مشتری',
              heading: 'در چند ثانیه نوبت آنلاین بگیر',
              bullets: [
                'نمایش ساعت‌های واقعاً آزاد بدون تماس تلفنی',
                'پیگیری وضعیت نوبت و کد رهگیری در پنل شخصی',
                'ذخیره کسب‌وکارهای محبوب برای رزروهای بعدی',
              ],
            }
          : {
              eyebrow: 'ورود یکپارچه',
              heading: 'خوش آمدید به کی خالیه',
              bullets: [
                'مدیریت نوبت‌ها و پیام‌ها با یک حساب واحد',
                'امکان ورود با رمز عبور یا کد یک‌بارمصرف موبایل',
                'دسترسی سریع روی موبایل و دسکتاپ به شکل PWA',
              ],
            };

  return (
    <MotionPortalModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="ورود و ثبت‌نام در کی خالیه"
      backdropClassName="kk-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-4"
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
                  پلتفرم هوشمند مدیریت نوبت، زمان‌بندی ظرفیت و صفحه اختصاصی کسب‌وکارها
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
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 truncate">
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

            {/* LOGIN FLOW */}
            {mode === 'login' && (
              <div className="space-y-2.5 sm:space-y-4">
                {/* Method switcher: Password vs Mobile OTP with morphing pill */}
                <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 sm:pb-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('switch', { pan: 0.15 });
                      setLoginMethod('password');
                      setOtpStage('phone');
                      setStepDir('bwd');
                      setError('');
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
                      setLoginMethod('otp');
                      setOtpStage('phone');
                      setStepDir('fwd');
                      setOtpStatus('idle');
                      setOtpCode('');
                      setError('');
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
                    onSubmit={handleLoginSubmit}
                    className="space-y-3 sm:space-y-4"
                  >
                    <RhythmicPhoneInput
                      label="شماره موبایل یا ایمیل"
                      value={phone}
                      onChange={setPhone}
                      autoComplete="username"
                      allowEmail
                      placeholder="09123456789"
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
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete="current-password"
                          placeholder="رمز عبور خود را وارد کنید"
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
                          onClick={() => setShowPassword((v) => !v)}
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
                    onSubmit={handleStartOtpLogin}
                    className="space-y-4"
                  >
                    <RhythmicPhoneInput
                      label="شماره موبایل ثبت‌شده"
                      value={phone}
                      onChange={setPhone}
                      autoComplete="tel"
                      placeholder="09123456789"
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
                          setStepDir('bwd');
                          setOtpStage('phone');
                          setError('');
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
                            setOtpCode(expectedOtp);
                            verifyOtpLoginCode(expectedOtp);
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
                          setOtpCode(code);
                          if (otpStatus === 'error') {
                            setOtpStatus('idle');
                            setError('');
                          }
                        }}
                        onComplete={(code) => verifyOtpLoginCode(code)}
                        status={otpStatus}
                        shakeSeq={otpShakeSeq}
                        onResend={() => {
                          if (isPreviewSandbox) issueSandboxOtp();
                        }}
                      />
                      <GravityDropError
                        triggerSeq={otpShakeSeq}
                        variant="otp"
                        items={droppedOtpDigits}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => verifyOtpLoginCode(otpCode)}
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
                      onClick={handleGoogleLogin}
                      className="kk-press w-full min-h-[40px] sm:min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.31 7.22 24 12 24z"/>
                        <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.39-1.49-.39-2.24s.14-1.52.39-2.24V6.61H1.18C.43 8.13 0 9.83 0 12s.43 3.87 1.18 5.39l4.09-3.15z"/>
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.22 0 3.17 2.69 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"/>
                      </svg>
                      <span>ورود سریع با گوگل / جیمیل</span>
                    </button>
                  </>
                )}

                <p className="text-[10.5px] sm:text-[11px] leading-4 sm:leading-5 text-slate-500 dark:text-slate-400 text-center">
                  ورود با رمز پیش‌فرض غیرفعال است؛ اگر حساب ندارید ثبت‌نام کنید.
                </p>
              </div>
            )}

            {/* REGISTER FLOW */}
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
                            setRole('customer');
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
                            <div className="text-[10px] opacity-80 truncate">رزرو نوبت سریع</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playUiSound('switch', { pan: -0.15 });
                            setRole('manager');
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
                            <div className="text-[10px] opacity-80 truncate">صفحه و تقویم رزرو</div>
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
                          onChange={(e) => setName(e.target.value)}
                          placeholder="مثال: علی حسینی"
                          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                        />
                      </div>

                      <RhythmicPhoneInput
                        label="شماره موبایل (الزامی)"
                        value={phone}
                        onChange={(nextPhone) => {
                          setRegisterPhoneVerified(false);
                          setPhone(nextPhone);
                        }}
                        autoComplete="tel"
                        placeholder="09123456789"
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
                              setOtpCode(expectedOtp);
                              verifyRegisterOtpCode(expectedOtp);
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
                            setOtpCode(code);
                            if (otpStatus === 'error') {
                              setOtpStatus('idle');
                              setError('');
                            }
                          }}
                          onComplete={(code) => verifyRegisterOtpCode(code)}
                          status={otpStatus}
                          shakeSeq={otpShakeSeq}
                          onResend={() => {
                            issueSandboxOtp();
                          }}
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
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            placeholder="حداقل ۸ کاراکتر غیرساده"
                            dir="ltr"
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-700 dark:focus:border-blue-400 focus:ring-2 focus:ring-teal-600/15 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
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
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="مثال: سالن مدرن آرمان"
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
                            onChange={(e) => setBusinessSlug(sanitizeSlugValue(e.target.value))}
                            placeholder="arman"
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

                <div className="flex items-center gap-2 pt-1">
                  {registerStep > 1 && (
                    <button
                      type="button"
                      onClick={() => {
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
            ) : null}

            {/* INITIAL ADMIN CLAIM (Preview Sandbox Only) */}
            {mode === 'claim-admin' && canClaimInitialAdmin && (
              <form onSubmit={handleClaimAdminSubmit} className="kk-step-forward space-y-4">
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
                    onChange={(e) => setName(e.target.value)}
                    placeholder="نام کامل شما"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <RhythmicPhoneInput
                  label="شماره موبایل مدیر"
                  value={phone}
                  onChange={setPhone}
                  autoComplete="tel"
                  placeholder="09xxxxxxxxx"
                />
                <ValidatedInput
                  kind="email"
                  label="ایمیل (اختیاری)"
                  value={email}
                  onChange={setEmail}
                  placeholder="you@domain.ir"
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    رمز عبور قوی (حداقل ۸ کاراکتر)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="رمز عبور اختصاصی و قوی"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playUiSound('tap');
                      setMode('login');
                      setError('');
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
