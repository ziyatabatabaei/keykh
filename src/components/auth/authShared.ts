import { isWeakOrDefaultPassword } from '@/src/lib/security';
import { KK_EASE_OUT, KK_SPRING_MODAL } from '@/src/lib/motionTokens';

export type RegisterStepKind = 'profile' | 'otp' | 'password' | 'business';

export const authStep3dVariants = {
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

export function evaluatePasswordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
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

export function getAuthShowcaseConfig(
  mode: 'login' | 'register' | 'claim-admin',
  role: 'customer' | 'manager',
): { eyebrow: string; heading: string; bullets: string[] } {
  if (mode === 'claim-admin') {
    return {
      eyebrow: 'راه‌اندازی امن',
      heading: 'تعریف مدیر کل سامانه',
      bullets: [
        'تنظیم رمز عبور اختصاصی با رمزنگاری PBKDF2',
        'دسترسی کامل به پلن‌ها، دسته‌بندی‌ها و منوها',
        'قفل خودکار فرم پس از فعال‌سازی اولیه',
      ],
    };
  }
  if (mode === 'register' && role === 'manager') {
    return {
      eyebrow: 'ویژه صاحبان کسب‌وکار',
      heading: 'صفحه رزرو اختصاصی خودت را بساز',
      bullets: [
        'آدرس اختصاصی با نام برند روی keykhalie.ir',
        'جلوگیری خودکار از تداخل نوبت‌ها و مدیریت ظرفیت',
        'ارسال پیامک تایید و یادآوری خودکار به مشتریان',
      ],
    };
  }
  if (mode === 'register') {
    return {
      eyebrow: 'تجربه سریع مشتری',
      heading: 'در چند ثانیه نوبت آنلاین بگیر',
      bullets: [
        'نمایش ساعت‌های واقعاً آزاد بدون تماس تلفنی',
        'پیگیری وضعیت نوبت و کد رهگیری در پنل شخصی',
        'ذخیره کسب‌وکارهای محبوب برای رزروهای بعدی',
      ],
    };
  }
  return {
    eyebrow: 'ورود به حساب',
    heading: 'خوش آمدید به کی خالیه',
    bullets: [
      'مدیریت نوبت‌ها و پیام‌ها با یک حساب واحد',
      'امکان ورود با رمز عبور یا کد یک‌بارمصرف موبایل',
      'دسترسی سریع روی موبایل و دسکتاپ به شکل PWA',
    ],
  };
}
