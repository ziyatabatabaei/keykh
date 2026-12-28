import { NavMenuItem, ThemePresetId, WorkingDay } from '@/src/types/contracts';

export const CATEGORY_THEME_OPTIONS: { value: ThemePresetId; label: string }[] = [
  { value: 'neutral', label: 'عمومی مینیمال (Neutral)' },
  { value: 'barber', label: 'آرایشگاه مردانه (Barber)' },
  { value: 'beauty', label: 'سالن زیبایی (Beauty)' },
  { value: 'gamenet', label: 'گیم‌نت و سرگرمی (GameNet)' },
  { value: 'mechanic', label: 'تعمیرگاه و اتوسرویس (Mechanic)' },
  { value: 'cafe', label: 'کافه و رستوران (Cafe)' },
  { value: 'clinic', label: 'کلینیک و پزشکی (Clinic)' },
  { value: 'sports', label: 'ورزشی و فضای اشتراکی (Sports)' },
];

export const GENERATED_IMAGES = {
  heroStudio: '/images/hero-studio.webp',
  barber: '/images/biz-barber.webp',
  beauty: '/images/biz-beauty.webp',
  gamenet: '/images/biz-gamenet.webp',
  mechanic: '/images/biz-mechanic.webp',
  cafe: '/images/biz-cafe.webp',
  clinic: '/images/biz-clinic.webp',
  sports: '/images/biz-sports.webp',
} as const;

export const EDITORIAL_IMAGES = {
  heroMobileBackdrop: '/images/hero-mobile-backdrop.webp',
  howStepDiscover: '/images/how-step-discover.webp',
  howStepSchedule: '/images/how-step-schedule.webp',
  howStepConfirmed: '/images/how-step-confirmed.webp',
  plansBanner: '/images/plans-editorial-banner.webp',
  contactStudio: '/images/contact-studio-scene.webp',
} as const;

export const GRAPHICS_3D = {
  stepMap: '/images/3d-step-map.webp',
  stepService: '/images/3d-step-service.webp',
  stepCalendar: '/images/3d-step-calendar.webp',
  stepTicket: '/images/3d-step-ticket.webp',
  lockDeposit: '/images/3d-lock-deposit.webp',
  loyaltySms: '/images/3d-loyalty-sms.webp',
  nfcStand: '/images/3d-nfc-stand.webp',
  pwaSupport: '/images/3d-pwa-support.webp',
  plansGrowth: '/images/3d-plans-growth.webp',
  storeLaunch: '/images/3d-store-launch.webp',
} as const;

export interface VisualMediaAssetOption {
  value: string;
  label: string;
  group: 'سه‌بعدی اختصاصی' | 'عکاسی تحریریه' | 'تصاویر اصناف';
  alt: string;
}

export const VISUAL_MEDIA_LIBRARY: VisualMediaAssetOption[] = [
  { value: GRAPHICS_3D.stepMap, label: 'سه‌بعدی: جستجو روی نقشه و محله', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی جستجوی کسب‌وکارها روی نقشه محلی' },
  { value: GRAPHICS_3D.stepService, label: 'سه‌بعدی: انتخاب خدمت و متخصص', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی انتخاب خدمت، قیمت و متخصص' },
  { value: GRAPHICS_3D.stepCalendar, label: 'سه‌بعدی: تقویم و ساعت آزاد', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی تقویم رزرو و انتخاب ساعت آزاد' },
  { value: GRAPHICS_3D.stepTicket, label: 'سه‌بعدی: بلیت رزرو، QR و پیامک یادآور', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی تایید نوبت با کد پیگیری و یادآور' },
  { value: GRAPHICS_3D.lockDeposit, label: 'سه‌بعدی: قفل ضدتداخل و بیعانه امن', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی سپر ضدتداخل نوبت و پرداخت بیعانه' },
  { value: GRAPHICS_3D.loyaltySms, label: 'سه‌بعدی: پیامک، باشگاه وفاداری و هدیه', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی پیامک یادآور و باشگاه مشتریان' },
  { value: GRAPHICS_3D.nfcStand, label: 'سه‌بعدی: استند NFC و اسکن QR', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی استند رومیزی NFC و کد QR رزرو' },
  { value: GRAPHICS_3D.pwaSupport, label: 'سه‌بعدی: وب‌اپلیکیشن و پشتیبانی تیکتی', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی نصب وب‌اپلیکیشن و پشتیبانی سریع' },
  { value: GRAPHICS_3D.plansGrowth, label: 'سه‌بعدی: بنر پلن‌ها و رشد کسب‌وکار', group: 'سه‌بعدی اختصاصی', alt: 'بنر سه‌بعدی رشد درآمد و مدیریت نوبت کسب‌وکارها' },
  { value: GRAPHICS_3D.storeLaunch, label: 'سه‌بعدی: راه‌اندازی ویترین کسب‌وکار', group: 'سه‌بعدی اختصاصی', alt: 'تصویر سه‌بعدی ساخت صفحه اختصاصی کسب‌وکار' },
  { value: EDITORIAL_IMAGES.heroMobileBackdrop, label: 'تحریریه: پس‌زمینه هیرو موبایل', group: 'عکاسی تحریریه', alt: 'فضای مدرن نوبت‌دهی آنلاین در نور گرم' },
  { value: EDITORIAL_IMAGES.howStepDiscover, label: 'تحریریه: کشف محلی در خیابان', group: 'عکاسی تحریریه', alt: 'کشف کسب‌وکارهای محلی در سطح شهر' },
  { value: EDITORIAL_IMAGES.howStepSchedule, label: 'تحریریه: هماهنگی زمان با گوشی', group: 'عکاسی تحریریه', alt: 'برنامه‌ریزی و انتخاب زمان آزاد با موبایل' },
  { value: EDITORIAL_IMAGES.howStepConfirmed, label: 'تحریریه: پذیرش و تایید نوبت', group: 'عکاسی تحریریه', alt: 'میز پذیرش مدرن و تایید نهایی نوبت' },
  { value: EDITORIAL_IMAGES.plansBanner, label: 'تحریریه: بنر مدیریت استودیو', group: 'عکاسی تحریریه', alt: 'فضای کاری مدرن مدیریت کسب‌وکار' },
  { value: EDITORIAL_IMAGES.contactStudio, label: 'تحریریه: استودیو پشتیبانی و تماس', group: 'عکاسی تحریریه', alt: 'فضای استودیو پشتیبانی کی خالیه' },
  { value: GENERATED_IMAGES.barber, label: 'صنف: آرایشگاه مردانه', group: 'تصاویر اصناف', alt: 'فضای داخلی آرایشگاه مردانه مدرن' },
  { value: GENERATED_IMAGES.beauty, label: 'صنف: سالن زیبایی', group: 'تصاویر اصناف', alt: 'محیط آرام سالن زیبایی و مراقبت پوست' },
  { value: GENERATED_IMAGES.gamenet, label: 'صنف: گیم‌نت و بازی', group: 'تصاویر اصناف', alt: 'سالن گیم‌نت مجهز با نورپردازی حرفه‌ای' },
  { value: GENERATED_IMAGES.cafe, label: 'صنف: کافه و رستوران', group: 'تصاویر اصناف', alt: 'فضای دنج و مدرن کافه' },
  { value: GENERATED_IMAGES.mechanic, label: 'صنف: تعمیرگاه خودرو', group: 'تصاویر اصناف', alt: 'تعمیرگاه و اتوسرویس مجهز' },
  { value: GENERATED_IMAGES.clinic, label: 'صنف: کلینیک و مطب', group: 'تصاویر اصناف', alt: 'فضای تمیز و حرفه‌ای کلینیک' },
  { value: GENERATED_IMAGES.sports, label: 'صنف: سالن ورزشی', group: 'تصاویر اصناف', alt: 'مجموعه ورزشی مدرن' },
];

export function resolveRoadmapStepImage(step: {
  imageUrl?: string;
  title?: string;
  description?: string;
  iconName?: string;
}): { src: string; alt: string } {
  const custom = (step.imageUrl || '').trim();
  if (
    custom &&
    (custom.startsWith('/images/') ||
      custom.startsWith('https://') ||
      custom.startsWith('data:image/'))
  ) {
    const matched = VISUAL_MEDIA_LIBRARY.find((a) => a.value === custom);
    return {
      src: custom,
      alt: matched?.alt || step.title || 'تصویر مرحله رزرو آنلاین',
    };
  }

  const haystack = `${step.title || ''} ${step.description || ''}`.toLowerCase();
  if (/نقشه|محله|آدرس|جستجو|مسیریابی|نزدیک|پین|کشف|موقعیت/.test(haystack)) {
    return { src: GRAPHICS_3D.stepMap, alt: step.title || 'جستجو روی نقشه و محله' };
  }
  if (/خدمت|متخصص|قیمت|تعرفه|پزشک|آرایشگر|سرویس|لیست|مقایسه/.test(haystack)) {
    return { src: GRAPHICS_3D.stepService, alt: step.title || 'انتخاب خدمت و متخصص' };
  }
  if (/ساعت|تقویم|زمان|آزاد|بازه|روز|شیفت|برنامه|انتظار/.test(haystack)) {
    return { src: GRAPHICS_3D.stepCalendar, alt: step.title || 'انتخاب ساعت آزاد در تقویم' };
  }
  if (/بیعانه|تداخل|قفل|پرداخت|امنی|لغو|ضمانت|کنسلی/.test(haystack)) {
    return { src: GRAPHICS_3D.lockDeposit, alt: step.title || 'قفل ضدتداخل و پرداخت امن' };
  }
  if (/کد|پیگیری|پیامک|یادآور|تایید|قطعی|رسید|بلیط|بلیت/.test(haystack)) {
    return { src: GRAPHICS_3D.stepTicket, alt: step.title || 'صدور کد پیگیری و یادآور' };
  }
  if (/تخفیف|باشگاه|امتیاز|وفاداری|هدیه|گیفت|جایزه/.test(haystack)) {
    return { src: GRAPHICS_3D.loyaltySms, alt: step.title || 'باشگاه مشتریان و یادآور' };
  }
  if (/nfc|qr|اسکن|استند|پوستر/.test(haystack)) {
    return { src: GRAPHICS_3D.nfcStand, alt: step.title || 'استند NFC و اسکن کد QR' };
  }
  if (/اپلیکیشن|وب‌اپ|pwa|پشتیبانی|تیکت|تماس/.test(haystack)) {
    return { src: GRAPHICS_3D.pwaSupport, alt: step.title || 'وب‌اپلیکیشن و پشتیبانی تیکتی' };
  }
  if (/ثبت|راه‌اندازی|ویترین|ساخت|شروع/.test(haystack)) {
    return { src: GRAPHICS_3D.storeLaunch, alt: step.title || 'راه‌اندازی صفحه کسب‌وکار' };
  }

  switch (step.iconName) {
    case 'map-pin':
    case 'compass':
      return { src: GRAPHICS_3D.stepMap, alt: step.title || 'جستجو روی نقشه' };
    case 'scissors':
    case 'star':
      return { src: GRAPHICS_3D.stepService, alt: step.title || 'انتخاب خدمت' };
    case 'calendar-check':
      return { src: GRAPHICS_3D.stepCalendar, alt: step.title || 'انتخاب زمان آزاد' };
    case 'bell':
      return { src: GRAPHICS_3D.loyaltySms, alt: step.title || 'یادآور پیامکی' };
    case 'sparkles':
      return { src: GRAPHICS_3D.storeLaunch, alt: step.title || 'تجربه رزرو آنلاین' };
    case 'check-circle':
    default:
      return { src: GRAPHICS_3D.stepTicket, alt: step.title || 'تایید نهایی نوبت' };
  }
}

export function resolveCategoryShortName(category: {
  shortName?: string;
  name: string;
  slug?: string;
  id?: string;
}): string {
  const explicit = (category.shortName ?? '').trim();
  if (explicit) return explicit;
  const key = `${category.id ?? ''} ${category.slug ?? ''} ${category.name}`.toLowerCase();
  if (key.includes('barber') || key.includes('آرایشگاه')) return 'آرایشگاه';
  if (key.includes('beauty') || key.includes('زیبایی')) return 'زیبایی';
  if (key.includes('gamenet') || key.includes('game') || key.includes('گیم')) return 'گیم‌نت';
  if (key.includes('mechanic') || key.includes('تعمیر')) return 'تعمیرگاه';
  if (key.includes('cafe') || key.includes('کافه')) return 'کافه';
  if (key.includes('clinic') || key.includes('کلینیک') || key.includes('مطب')) return 'کلینیک';
  if (key.includes('sport') || key.includes('ورزش')) return 'ورزشی';
  const cleaned = category.name.trim();
  const firstPart = cleaned.split(/\s+و\s+|\s+/)[0] ?? cleaned;
  return firstPart || cleaned;
}

export const STREET_IMAGES = {
  barber: '/images/street-barber.webp',
  beauty: '/images/street-beauty.webp',
  gamenet: '/images/street-gamenet.webp',
  mechanic: '/images/street-mechanic.webp',
  cafe: '/images/street-cafe.webp',
  clinic: '/images/street-clinic.webp',
  sports: '/images/street-sports.webp',
} as const;

export const STREET_ELEVATION_IMAGES = {
  barber: '/images/street-elev-barber.webp',
  beauty: '/images/street-elev-beauty.webp',
  gamenet: '/images/street-elev-gamenet.webp',
  mechanic: '/images/street-elev-mechanic.webp',
  cafe: '/images/street-elev-cafe.webp',
  clinic: '/images/street-elev-clinic.webp',
  sports: '/images/street-elev-sports.webp',
} as const;

export const STREET_PROP_IMAGES = {
  lamp: '/images/street-prop-lamp.webp',
  tree: '/images/street-prop-tree.webp',
  bench: '/images/street-prop-bench.webp',
  bike: '/images/street-prop-bike.webp',
  bistro: '/images/street-prop-bistro.webp',
  planter: '/images/street-prop-planter.webp',
} as const;

export const DEFAULT_WORKING_DAYS: WorkingDay[] = [
  { dayIndex: 0, dayName: 'شنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 1, dayName: 'یکشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 2, dayName: 'دوشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 3, dayName: 'سه‌شنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 4, dayName: 'چهارشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 5, dayName: 'پنجشنبه', isOpen: true, startTime: '10:00', endTime: '18:00' },
  { dayIndex: 6, dayName: 'جمعه', isOpen: false, startTime: '10:00', endTime: '16:00' },
];

export const DEFAULT_NAV_MENU: NavMenuItem[] = [
  {
    id: 'nav-businesses',
    label: 'کسب‌وکارها',
    actionType: 'view',
    target: 'businesses',
    isVisible: true,
    children: [
      {
        id: 'sub-barber',
        label: 'آرایشگاه مردانه',
        description: 'اصلاح کلاسیک، فید و استایل اختصاصی',
        actionType: 'category',
        target: 'cat-barber',
        iconName: 'scissors',
        isVisible: true,
      },
      {
        id: 'sub-beauty',
        label: 'سالن زیبایی زنانه',
        description: 'رنگ و لایت، پوست و خدمات تخصصی',
        actionType: 'category',
        target: 'cat-beauty',
        iconName: 'sparkles',
        isVisible: true,
      },
      {
        id: 'sub-gamenet',
        label: 'گیم‌نت و مرکز بازی',
        description: 'رزرو سیستم VIP و اتاق کنسول',
        actionType: 'category',
        target: 'cat-gamenet',
        iconName: 'gamepad',
        isVisible: true,
      },
      {
        id: 'sub-mechanic',
        label: 'تعمیرگاه و مکانیکی',
        description: 'سرویس دوره‌ای، دیاگ و پذیرش نوبت‌دار',
        actionType: 'category',
        target: 'cat-mechanic',
        iconName: 'wrench',
        isVisible: true,
      },
      {
        id: 'sub-cafe',
        label: 'کافه و رستوران',
        description: 'رزرو میز مطالعه، جلسه و دورهمی',
        actionType: 'category',
        target: 'cat-cafe',
        iconName: 'coffee',
        isVisible: true,
      },
      {
        id: 'sub-clinic',
        label: 'کلینیک و مطب',
        description: 'نوبت‌دهی پزشک، دندانپزشکی و مشاوره تخصصی',
        actionType: 'category',
        target: 'cat-clinic',
        iconName: 'stethoscope',
        isVisible: true,
      },
      {
        id: 'sub-sports',
        label: 'سالن ورزشی',
        description: 'رزرو سانس سالن، زمین پدل و مربی اختصاصی',
        actionType: 'category',
        target: 'cat-sports',
        iconName: 'dumbbell',
        isVisible: true,
      },
    ],
  },
  {
    id: 'nav-plans',
    label: 'امکانات و پلن‌ها',
    actionType: 'view',
    target: 'plans',
    isVisible: true,
    children: [
      {
        id: 'sub-plans-compare',
        label: 'مقایسه پلن‌های اشتراک',
        description: 'مشاهده تعرفه و محدودیت‌های هر پلن',
        actionType: 'view',
        target: 'plans',
        iconName: 'layers',
        isVisible: true,
      },
      {
        id: 'sub-demo-tenant',
        label: 'نمونه صفحه اختصاصی',
        description: 'پیش‌نمایش پروفایل کامل یک کسب‌وکار',
        actionType: 'tenant',
        target: 'barber',
        iconName: 'grid',
        isVisible: true,
      },
    ],
  },
  {
    id: 'nav-panels',
    label: 'پنل‌ها',
    actionType: 'view',
    target: 'manager',
    isVisible: true,
    children: [
      {
        id: 'sub-customer',
        label: 'پنل مشتری',
        description: 'پیگیری و مدیریت نوبت‌های ثبت‌شده',
        actionType: 'view',
        target: 'customer',
        iconName: 'user',
        isVisible: true,
      },
      {
        id: 'sub-manager',
        label: 'پنل مدیر کسب‌وکار',
        description: 'مدیریت خدمات، ساعات کاری و گالری',
        actionType: 'view',
        target: 'manager',
        iconName: 'layers',
        isVisible: true,
      },
      {
        id: 'sub-admin',
        label: 'پنل ادمین کل',
        description: 'کنترل پلن‌ها، امکانات و منوهای سایت',
        actionType: 'view',
        target: 'admin',
        iconName: 'shield',
        isVisible: true,
      },
    ],
  },
  {
    id: 'nav-articles',
    label: 'مقالات',
    actionType: 'view',
    target: 'articles',
    isVisible: true,
    children: [],
  },
  {
    id: 'nav-about',
    label: 'درباره ما',
    actionType: 'view',
    target: 'about',
    isVisible: true,
    children: [],
  },
  {
    id: 'nav-contact',
    label: 'تماس با ما',
    actionType: 'view',
    target: 'contact',
    isVisible: true,
    children: [],
  },
];
