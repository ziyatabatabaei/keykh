import {
  AboutPageConfig,
  BookingBoardConfig,
  ContactPageConfig,
  CustomPage,
  FooterConfigRecord,
  GuideArticleRecord,
  HeaderConfig,
  HeroBookingScenarioRecord,
  HomeSectionConfig,
  HomeTextConfig,
  ManagerTestimonial,
  MobileNavByRole,
  MobileNavItem,
  PanelMenusConfig,
  RoadmapConfig,
  SiteConfig,
  SiteMediaSlotsConfig,
  SiteThemePaletteConfig,
} from '@/src/types/contracts';
import { EDITORIAL_IMAGES, GENERATED_IMAGES, GRAPHICS_3D } from '@/src/data/defaults';

/**
 * Modular, CMS-ready Landing Content Catalog.
 * Used as baseline defaults for SiteConfig and seamlessly editable from Admin CMS or Headless WordPress.
 */

export const DEFAULT_ARTICLE_IMAGE = '/images/hero-studio.webp';

export type FeatureSceneId =
  | 'profile'
  | 'calendar'
  | 'smart_slot'
  | 'analytics'
  | 'reminder'
  | 'map_search'
  | 'modular';

export interface PlatformFeatureTab {
  id: string;
  orderLabel: string;
  title: string;
  shortSubtitle: string;
  description: string;
  highlights: string[];
  sceneId: FeatureSceneId;
  imageUrl?: string;
  enabled: boolean;
}

export type FaqAudience = 'all' | 'customer' | 'business';

export interface FaqEntry {
  id: string;
  audience: Exclude<FaqAudience, 'all'>;
  question: string;
  answer: string;
  enabled: boolean;
}

export type SupportChannel = {
  id: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  type: 'phone' | 'email' | 'telegram' | 'ticket';
  enabled: boolean;
};

export interface StreetShowcaseConfig {
  triggerKicker: string;
  triggerTitle: string;
  triggerButtonLabel: string;
  expandedKicker: string;
  expandedTitle: string;
  expandedSubtitle: string;
  closeButtonLabel: string;
  hoverCursorText: string;
}

export const STREET_SHOWCASE_CONFIG: StreetShowcaseConfig = {
  triggerKicker: 'لیست اصناف و کسب‌وکارها',
  triggerTitle: 'همه خدمات شهر در یک نما',
  triggerButtonLabel: 'باز کردن لیست کسب‌وکارها',
  expandedKicker: 'خیابان دیجیتال کی خالیه',
  expandedTitle: 'هر کسب‌وکاری که بخوای، توی یه خیابون',
  expandedSubtitle:
    'روی هر ویترین مکث کن تا با جزئیات کامل رنگی شود؛ با کلیک روی آن مستقیم به کسب‌وکارهای همان بخش می‌روی.',
  closeButtonLabel: 'جمع کردن ویترین',
  hoverCursorText: 'برای مشاهده کسب‌وکارهای این بخش کلیک کنید',
};

export const PLATFORM_FEATURE_TABS: PlatformFeatureTab[] = [
  {
    id: 'feat-profile',
    orderLabel: '۰۱',
    title: 'ویترین و نمونه‌کار اختصاصی',
    shortSubtitle: 'صفحه برندشده بدون نیاز به طراحی سایت',
    description:
      'هر مجموعه یک صفحه مستقل با آدرس کوتاه اختصاصی دارد که خدمات، تعرفه‌های شفاف، نمونه‌کارهای تخصصی و گالری فضا را به زیبایی نمایش می‌دهد.',
    highlights: [
      'تفکیک حرفه‌ای نمونه‌کارها از گالری محیط و تجهیزات',
      'لوگو، رنگ برند و ترتیب دلخواه بخش‌های صفحه',
      'نمایش نظرات تاییدشده و امتیاز مشتریان واقعی',
    ],
    sceneId: 'profile',
    imageUrl: GENERATED_IMAGES.barber,
    enabled: true,
  },
  {
    id: 'feat-calendar',
    orderLabel: '۰۲',
    title: 'تقویم منعطف و مدیریت روز',
    shortSubtitle: 'کنترل آنی ساعات کاری، تعطیلی امروز و شیفت‌ها',
    description:
      'برنامه کاری کل هفته را یک‌بار تنظیم کنید و هر روز با یک کلیک ساعت شروع، استراحت میانی یا تعطیلی فوری همان روز را بدون تماس لغو یا تغییر دهید.',
    highlights: [
      'تعطیلی یا تغییر ساعت فوری برای امروز و روزهای پیش‌رو',
      'ثبت نوبت دستی برای مشتریان حضوری یا تلفنی',
      'انتخاب گرافیکی میز، جایگاه یا متخصص توسط مشتری',
    ],
    sceneId: 'calendar',
    imageUrl: GRAPHICS_3D.stepCalendar,
    enabled: true,
  },
  {
    id: 'feat-slots',
    orderLabel: '۰۳',
    title: 'ضد تداخل و قوانین بیعانه',
    shortSubtitle: 'صفر درصد هم‌پوشانی با حفاظت از کنسلی لحظه‌آخری',
    description:
      'بازه رزروشده بلافاصله قفل می‌شود، زمان تنفس بین نوبت‌ها محاسبه می‌گردد و با بیعانه درصدی و مهلت لغو رایگان، از صندلی یا میزهای خالی جلوگیری می‌شود.',
    highlights: [
      'بیعانه آنلاین درصدی و مهلت لغو رایگان قابل تنظیم',
      'بافر استراحت بین نوبت‌ها و لیست انتظار ساعات پر',
      'ذخیره مستقیم نوبت در تقویم گوشی (.ics)',
    ],
    sceneId: 'smart_slot',
    imageUrl: GRAPHICS_3D.lockDeposit,
    enabled: true,
  },
  {
    id: 'feat-analytics',
    orderLabel: '۰۴',
    title: 'تحلیل درآمد و پرونده مشتری (CRM)',
    shortSubtitle: 'شناخت دقیق مشتریان وفادار و سود خالص مجموعه',
    description:
      'گزارش درآمد واقعی، ساعات شلوغ روز، نرخ عدم حضور و پرونده اختصاصی هر مشتری شامل سوابق مراجعه، برچسب VIP و یادداشت خصوصی در اختیار مدیر است.',
    highlights: [
      'پرونده کامل مشتری با سابقه نوبت‌ها و یادداشت محرمانه',
      'محاسبه سود پس از هزینه‌های ثابت و پورسانت پرسنل',
      'خروجی اکسل امن و نمودار پرتقاضاترین خدمات',
    ],
    sceneId: 'analytics',
    imageUrl: GRAPHICS_3D.plansGrowth,
    enabled: true,
  },
  {
    id: 'feat-reminder',
    orderLabel: '۰۵',
    title: 'پیامک خودکار، باشگاه مشتریان و آفرها',
    shortSubtitle: 'یادآور پیامکی خودکار، کد تخفیف و کارت هدیه',
    description:
      'یادآور ۲۴ ساعت قبل، پیام بازگشت مشتریان قدیمی، امتیاز وفاداری، کد تخفیف اختصاصی و کارت هدیه دیجیتال باعث افزایش مراجعه مجدد بدون نیاز به پیگیری دستی می‌شود.',
    highlights: [
      'سناریوهای آماده یادآور نوبت و نظرخواهی پس از مراجعه',
      'ساخت کد تخفیف درصدی/ریالی و پکیج‌های چندجلسه‌ای',
      'باشگاه امتیازدهی خودکار برای مشتریان همیشگی',
    ],
    sceneId: 'reminder',
    imageUrl: GRAPHICS_3D.loyaltySms,
    enabled: true,
  },
  {
    id: 'feat-map',
    orderLabel: '۰۶',
    title: 'کشف محلی، نقشه و استند NFC',
    shortSubtitle: 'جذب مشتری از روی نقشه و اسکن فوری روی میز پذیرش',
    description:
      'مشتریان اطراف شما از روی نقشه و جستجوی محله پیدایتان می‌کنند و مشتریان حضوری با لمس استند NFC یا اسکن QR مستقیم وارد صفحه رزرو یا نوبت بعدی می‌شوند.',
    highlights: [
      'جستجوی فوری روی نقشه بر اساس محله، صنف و شهر',
      'ساخت استند چاپی NFC و پوستر QR اختصاصی در پنل',
      'ذخیره سریع کسب‌وکارهای محبوب در پنل مشتری',
    ],
    sceneId: 'map_search',
    imageUrl: GRAPHICS_3D.nfcStand,
    enabled: true,
  },
  {
    id: 'feat-modular',
    orderLabel: '۰۷',
    title: 'وب‌اپلیکیشن سریع و پشتیبانی تیکتی',
    shortSubtitle: 'نصب‌پذیر روی گوشی بدون نیاز به اپ‌استور',
    description:
      'تجربه‌ای سریع و موبایل‌محور برای مشتری و مدیر؛ همراه با دسترسی فوری به تیکت پشتیبانی تخصصی و تنظیم ماژول‌ها متناسب با رشد کسب‌وکار.',
    highlights: [
      'نصب مستقیم وب‌اپ اختصاصی روی صفحه اصلی گوشی (PWA)',
      'ارتباط مستقیم و تیکتی با پشتیبانی فنی در پنل مدیر',
      'مدیریت سطوح دسترسی و همه شعب در یک پنل',
    ],
    sceneId: 'modular',
    imageUrl: GRAPHICS_3D.pwaSupport,
    enabled: true,
  },
];

export const DEFAULT_SITE_MEDIA_SLOTS: SiteMediaSlotsConfig = {
  heroMobileBackdrop: EDITORIAL_IMAGES.heroMobileBackdrop,
  plansBanner: GRAPHICS_3D.plansGrowth,
  contactStudio: EDITORIAL_IMAGES.contactStudio,
  registerVisual: GRAPHICS_3D.storeLaunch,
};

export const DEFAULT_HERO_SCENARIOS: HeroBookingScenarioRecord[] = [
  {
    id: 'barber',
    businessName: 'پیرایش رادین',
    categoryLabel: 'آرایشگاه مردانه',
    serviceName: 'اصلاح مو و استایل',
    duration: '۴۵ دقیقه',
    priceLabel: '۳۸۰٬۰۰۰ تومان',
    dayLabel: 'سه‌شنبه ۲۴ دی',
    image: GENERATED_IMAGES.barber,
    imageAlt: 'فضای داخلی مدرن آرایشگاه مردانه پیرایش رادین',
    slots: [
      { time: '۱۶:۰۰', busy: true },
      { time: '۱۷:۰۰' },
      { time: '۱۷:۴۵' },
      { time: '۱۸:۳۰', busy: true },
    ],
    selectedSlotIndex: 1,
    icon: 'scissors',
    enabled: true,
  },
  {
    id: 'beauty',
    businessName: 'استودیو نگار',
    categoryLabel: 'سالن زیبایی',
    serviceName: 'فیشیال تخصصی پوست',
    duration: '۶۰ دقیقه',
    priceLabel: '۷۲۰٬۰۰۰ تومان',
    dayLabel: 'چهارشنبه ۲۵ دی',
    image: GENERATED_IMAGES.beauty,
    imageAlt: 'محیط آرام و روشن سالن زیبایی استودیو نگار',
    slots: [
      { time: '۱۰:۳۰' },
      { time: '۱۲:۰۰', busy: true },
      { time: '۱۴:۳۰' },
      { time: '۱۶:۰۰' },
    ],
    selectedSlotIndex: 2,
    icon: 'sparkles',
    enabled: true,
  },
  {
    id: 'gamenet',
    businessName: 'آرنا ایکس',
    categoryLabel: 'گیم‌نت و بازی',
    serviceName: 'اتاق VIP کنسول',
    duration: '۹۰ دقیقه',
    priceLabel: '۲۹۰٬۰۰۰ تومان',
    dayLabel: 'امشب',
    image: GENERATED_IMAGES.gamenet,
    imageAlt: 'سالن بازی مجهز گیم‌نت آرنا ایکس با نورپردازی حرفه‌ای',
    slots: [
      { time: '۱۹:۰۰', busy: true },
      { time: '۲۰:۳۰' },
      { time: '۲۲:۰۰' },
      { time: '۲۳:۳۰' },
    ],
    selectedSlotIndex: 1,
    icon: 'gamepad',
    enabled: true,
  },
  {
    id: 'cafe',
    businessName: 'کافه برشته',
    categoryLabel: 'کافه و رستوران',
    serviceName: 'میز دونفره فضای باز',
    duration: '۱۲۰ دقیقه',
    priceLabel: 'رایگان',
    dayLabel: 'پنج‌شنبه ۲۶ دی',
    image: GENERATED_IMAGES.cafe,
    imageAlt: 'فضای دنج و معماری داخلی کافه برشته',
    slots: [
      { time: '۱۸:۰۰', busy: true },
      { time: '۱۹:۳۰', busy: true },
      { time: '۲۰:۰۰' },
      { time: '۲۱:۳۰' },
    ],
    selectedSlotIndex: 2,
    icon: 'coffee',
    enabled: true,
  },
  {
    id: 'mechanic',
    businessName: 'اتوسرویس تیک',
    categoryLabel: 'تعمیرگاه خودرو',
    serviceName: 'دیاگ و تعویض روغن',
    duration: '۶۰ دقیقه',
    priceLabel: '۶۵۰٬۰۰۰ تومان',
    dayLabel: 'شنبه ۲۸ دی',
    image: GENERATED_IMAGES.mechanic,
    imageAlt: 'کارگاه مرتب و مدرن اتوسرویس تیک',
    slots: [
      { time: '۰۹:۰۰' },
      { time: '۱۰:۱۵', busy: true },
      { time: '۱۱:۳۰' },
      { time: '۱۳:۰۰' },
    ],
    selectedSlotIndex: 0,
    icon: 'wrench',
    enabled: true,
  },
];

export const DEFAULT_BOOKING_BOARD_CONFIG: BookingBoardConfig = {
  eyebrow: 'نمایش زنده و شفاف نوبت',
  title: 'تجربه رزرو شفاف در کی خالیه',
  subtitle: 'از انتخاب ساعت آزاد تا قفل ضدتداخل و صدور بلیت دیجیتال با کد پیگیری.',
  ctaLabel: 'مشاهده کسب‌وکارهای آزاد',
  lockBadgeLabel: 'قفل آنی بدون تداخل',
  confirmedBadgeLabel: 'نوبت قطعی شد',
  highlights: [
    'انتخاب مستقیم بازه آزاد واقعی',
    'قفل لحظه‌ای و جلوگیری از رزرو تکراری',
    'بلیت دیجیتال با کد پیگیری و یادآور',
  ],
  stories: [
    {
      id: 'board-barber',
      tag: 'آرایشگاه مردانه',
      businessName: 'پیرایش رادین',
      serviceName: 'اصلاح مو و فید تخصصی',
      duration: '۴۵ دقیقه',
      priceLabel: '۳۸۰٬۰۰۰ تومان',
      dayLabel: 'امروز',
      freeSlotTime: '۱۷:۳۰',
      busySlots: ['۱۶:۰۰', '۱۶:۴۵'],
      trackingCode: 'KK-4821',
      imageUrl: GENERATED_IMAGES.barber,
      imageAlt: 'بلیت رزرو دیجیتال آرایشگاه مردانه پیرایش رادین',
      accentColor: '#0F766E',
      enabled: true,
    },
    {
      id: 'board-beauty',
      tag: 'سالن زیبایی',
      businessName: 'استودیو نگار',
      serviceName: 'فیشیال تخصصی پوست',
      duration: '۶۰ دقیقه',
      priceLabel: '۷۲۰٬۰۰۰ تومان',
      dayLabel: 'فردا',
      freeSlotTime: '۱۴:۳۰',
      busySlots: ['۱۰:۳۰', '۱۲:۰۰'],
      trackingCode: 'KK-5910',
      imageUrl: GENERATED_IMAGES.beauty,
      imageAlt: 'بلیت رزرو دیجیتال سالن زیبایی استودیو نگار',
      accentColor: '#0F766E',
      enabled: true,
    },
    {
      id: 'board-cafe',
      tag: 'کافه و رستوران',
      businessName: 'کافه برشته',
      serviceName: 'میز دونفره فضای باز',
      duration: '۱۲۰ دقیقه',
      priceLabel: 'رایگان',
      dayLabel: 'پنج‌شنبه',
      freeSlotTime: '۱۹:۰۰',
      busySlots: ['۱۷:۳۰', '۱۸:۰۰'],
      trackingCode: 'KK-7304',
      imageUrl: GENERATED_IMAGES.cafe,
      imageAlt: 'بلیت رزرو دیجیتال میز کافه برشته',
      accentColor: '#3B82F6',
      enabled: true,
    },
    {
      id: 'board-gamenet',
      tag: 'گیم‌نت و بازی',
      businessName: 'آرنا ایکس',
      serviceName: 'اتاق VIP کنسول',
      duration: '۹۰ دقیقه',
      priceLabel: '۲۹۰٬۰۰۰ تومان',
      dayLabel: 'امشب',
      freeSlotTime: '۲۱:۰۰',
      busySlots: ['۱۹:۰۰', '۲۰:۰۰'],
      trackingCode: 'KK-8152',
      imageUrl: GENERATED_IMAGES.gamenet,
      imageAlt: 'بلیت رزرو دیجیتال اتاق VIP گیم‌نت آرنا ایکس',
      accentColor: '#3B82F6',
      enabled: true,
    },
  ],
};

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: 'faq-c-1',
    audience: 'customer',
    question: 'برای دیدن کسب‌وکارها و ساعت‌های خالی باید ثبت‌نام کنم؟',
    answer:
      'خیر. بدون ثبت‌نام می‌توانید همه کسب‌وکارها، خدمات، تصاویر، موقعیت روی نقشه و ساعات آزاد را بررسی کنید و فقط هنگام ثبت نهایی نوبت وارد حساب شوید.',
    enabled: true,
  },
  {
    id: 'faq-c-2',
    audience: 'customer',
    question: 'نوبت من چطور قطعی می‌شود و چطور یادم نمی‌رود؟',
    answer:
      'بلافاصله بعد از انتخاب خدمت و ساعت آزاد، یک کد پیگیری اختصاصی صادر می‌شود. برای مجموعه‌های دارای سرویس پیامک، تاییدیه و یادآور پیش از ساعت نوبت هم خودکار زمان‌بندی می‌شود.',
    enabled: true,
  },
  {
    id: 'faq-c-3',
    audience: 'customer',
    question: 'اگر نتوانم در ساعت رزروشده حاضر شوم چه کار کنم؟',
    answer:
      'از بخش «نوبت‌های من» می‌توانید وضعیت رزرو را ببینید و در صورت نیاز آن را لغو کنید تا آن بازه زمانی دوباره برای سایر مشتریان آزاد شود.',
    enabled: true,
  },
  {
    id: 'faq-c-4',
    audience: 'customer',
    question: 'استفاده از سایت برای مشتریان هزینه‌ای دارد؟',
    answer:
      'خیر. جستجو، مقایسه، بررسی نقشه و ثبت نوبت برای مشتریان کاملاً رایگان است و تنها هزینه خود خدمت در مجموعه انتخابی محاسبه می‌شود.',
    enabled: true,
  },
  {
    id: 'faq-b-1',
    audience: 'business',
    question: 'چطور کسب‌وکار خودم را در کی خالیه ثبت کنم؟',
    answer:
      'وارد صفحه «ثبت کسب‌وکار» شوید و نام مجموعه، صنف، استان، شهر و محله را وارد کنید. صفحه اختصاصی و پنل مدیریت ساعات کاری و خدمات شما همان لحظه ساخته می‌شود.',
    enabled: true,
  },
  {
    id: 'faq-b-2',
    audience: 'business',
    question: 'آیا ممکن است دو نفر هم‌زمان یک ساعت را رزرو کنند؟',
    answer:
      'خیر. تقویم هماهنگی به‌صورت لحظه‌ای ساعت‌های رزروشده را قفل می‌کند تا هیچ هم‌پوشانی یا تداخلی در صف مشتریان به وجود نیاید.',
    enabled: true,
  },
  {
    id: 'faq-b-3',
    audience: 'business',
    question: 'چطور آمار درآمد و نوبت‌های مجموعه را پیگیری کنم؟',
    answer:
      'در پنل مدیریت کسب‌وکار، گزارش کامل نوبت‌های تاییدشده، تکمیل‌شده، لغو‌شده و مجموع درآمد به تفکیک خدمات به‌صورت دقیق نمایش داده می‌شود.',
    enabled: true,
  },
  {
    id: 'faq-b-4',
    audience: 'business',
    question: 'آیا می‌توانم ظاهر صفحه و امکانات مجموعه‌ام را شخصی‌سازی کنم؟',
    answer:
      'بله. در پنل مدیریت می‌توانید رنگ‌بندی، لوگو، تصویر شاخص و گالری نمونه‌کارهای کسب‌وکار خودتان را تغییر دهید و بخش‌های دلخواه را فعال یا غیرفعال کنید.',
    enabled: true,
  },
  {
    id: 'faq-b-5',
    audience: 'business',
    question: 'مدیران کسب‌وکار چطور می‌توانند به تیم پشتیبانی کی خالیه پیام یا تیکت بدهند؟',
    answer:
      'داخل «پنل مدیر کسب‌وکار» بخش اختصاصی «تیکت و پشتیبانی» قرار دارد. با ثبت تیکت، یک کد پیگیری اختصاصی دریافت می‌کنید و پاسخ تیم پشتیبانی را مستقیماً در همان گفتگو می‌بینید.',
    enabled: true,
  },
];

export const SUPPORT_CHANNELS: SupportChannel[] = [
  {
    id: 'sup-ticket',
    label: 'ارسال تیکت پشتیبانی مدیران',
    value: 'ثبت مستقیم در پنل مدیریت',
    hint: 'پیگیری فوری فنی، پلن و درخواست قابلیت',
    href: '#manager-tickets',
    type: 'ticket',
    enabled: true,
  },
  {
    id: 'sup-phone',
    label: 'تماس با پشتیبانی',
    value: '۰۲۱-۹۱۰۰۰۰۰۰',
    hint: 'شنبه تا پنجشنبه، ۹ تا ۲۱',
    href: 'tel:+982191000000',
    type: 'phone',
    enabled: true,
  },
  {
    id: 'sup-email',
    label: 'ایمیل پشتیبانی',
    value: 'support@keykhalie.ir',
    hint: 'پاسخ‌گویی در کمتر از ۲ ساعت کاری',
    href: 'mailto:support@keykhalie.ir',
    type: 'email',
    enabled: true,
  },
  {
    id: 'sup-telegram',
    label: 'پیام سریع در تلگرام',
    value: 'پشتیبانی آنلاین',
    hint: 'راهنمایی فوری برای ثبت و رزرو',
    href: '#kk-support-contact',
    type: 'telegram',
    enabled: true,
  },
];

export interface HowItWorksStep {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  enabled: boolean;
}

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    id: 'step-search',
    stepNumber: '۰۱',
    title: 'جستجو روی نقشه یا محله',
    description: 'نزدیک‌ترین کسب‌وکار متناسب با صنف و محدوده‌ات را سریع پیدا کن.',
    enabled: true,
  },
  {
    id: 'step-service',
    stepNumber: '۰۲',
    title: 'انتخاب خدمت و متخصص',
    description: 'قیمت شفاف، مدت‌زمان، نظرات مشتریان قبلی و متخصص دلخواه را ببین.',
    enabled: true,
  },
  {
    id: 'step-slot',
    stepNumber: '۰۳',
    title: 'انتخاب ساعت آزاد واقعی',
    description: 'بدون تماس تلفنی بازه خالی را انتخاب کن یا در لیست انتظار ثبت شو.',
    enabled: true,
  },
  {
    id: 'step-confirm',
    stepNumber: '۰۴',
    title: 'کد پیگیری و یادآور',
    description: 'نوبتت فوری ثبت می‌شود و وضعیت صف و یادآور پیامکی برایت آماده است.',
    enabled: true,
  },
];

export const DEFAULT_MOBILE_NAV: MobileNavItem[] = [
  {
    id: 'mnav-home',
    label: 'خانه',
    iconName: 'home',
    actionType: 'view',
    target: 'home',
    isVisible: true,
  },
  {
    id: 'mnav-businesses',
    label: 'کسب‌وکارها',
    iconName: 'store',
    actionType: 'view',
    target: 'businesses',
    isVisible: true,
  },
  {
    id: 'mnav-search',
    label: 'جستجو',
    iconName: 'search',
    actionType: 'search',
    target: 'search',
    isVisible: true,
  },
  {
    id: 'mnav-map',
    label: 'نقشه',
    iconName: 'map-pin',
    actionType: 'map',
    target: 'kk-nearby-map',
    isVisible: true,
  },
  {
    id: 'mnav-panel',
    label: 'ورود',
    iconName: 'user',
    actionType: 'panel_or_auth',
    target: 'customer',
    isVisible: true,
  },
];

export const DEFAULT_MOBILE_NAV_BY_ROLE: MobileNavByRole = {
  guest: DEFAULT_MOBILE_NAV.map((i) => ({ ...i })),
  customer: [
    {
      id: 'mnav-c-home',
      label: 'خانه',
      iconName: 'home',
      actionType: 'view',
      target: 'home',
      isVisible: true,
    },
    {
      id: 'mnav-c-businesses',
      label: 'کسب‌وکارها',
      iconName: 'store',
      actionType: 'view',
      target: 'businesses',
      isVisible: true,
    },
    {
      id: 'mnav-c-search',
      label: 'جستجو',
      iconName: 'search',
      actionType: 'search',
      target: 'search',
      isVisible: true,
    },
    {
      id: 'mnav-c-favorites',
      label: 'محبوب‌ها',
      iconName: 'heart',
      actionType: 'customer_tab',
      target: 'favorites',
      isVisible: true,
    },
    {
      id: 'mnav-c-panel',
      label: 'پنل من',
      iconName: 'user',
      actionType: 'view',
      target: 'customer',
      isVisible: true,
    },
  ],
  manager: [
    {
      id: 'mnav-m-home',
      label: 'صفحه اصلی',
      iconName: 'home',
      actionType: 'view',
      target: 'home',
      isVisible: true,
    },
    {
      id: 'mnav-m-bookings',
      label: 'نوبت‌ها',
      iconName: 'calendar-check',
      actionType: 'manager_page',
      target: 'appointments',
      isVisible: true,
    },
    {
      id: 'mnav-m-today',
      label: 'مدیریت امروز',
      iconName: 'clock',
      actionType: 'quick_today',
      target: 'today',
      isVisible: true,
    },
    {
      id: 'mnav-m-search',
      label: 'جستجو',
      iconName: 'search',
      actionType: 'search',
      target: 'search',
      isVisible: true,
    },
    {
      id: 'mnav-m-panel',
      label: 'مدیریت',
      iconName: 'settings',
      actionType: 'manager_page',
      target: 'overview',
      isVisible: true,
    },
  ],
  admin: [
    {
      id: 'mnav-a-home',
      label: 'سایت',
      iconName: 'home',
      actionType: 'view',
      target: 'home',
      isVisible: true,
    },
    {
      id: 'mnav-a-overview',
      label: 'داشبورد',
      iconName: 'layout-grid',
      actionType: 'admin_tab',
      target: 'overview',
      isVisible: true,
    },
    {
      id: 'mnav-a-users',
      label: 'کاربران',
      iconName: 'users',
      actionType: 'admin_tab',
      target: 'users',
      isVisible: true,
    },
    {
      id: 'mnav-a-tickets',
      label: 'تیکت‌ها',
      iconName: 'ticket',
      actionType: 'admin_tab',
      target: 'tickets',
      isVisible: true,
    },
    {
      id: 'mnav-a-cms',
      label: 'ظاهر سایت',
      iconName: 'sparkles',
      actionType: 'admin_tab',
      target: 'cms',
      isVisible: true,
    },
  ],
};

export const DEFAULT_HOME_LAYOUT: HomeSectionConfig[] = [
  {
    id: 'hero',
    label: 'بخش اصلی (هیرو)',
    description: 'تیتر آغازین، توضیح کوتاه و دکمه‌های شروع سریع',
    enabled: true,
  },
  {
    id: 'map_directory',
    label: 'جستجو و نقشه زنده کسب‌وکارها',
    description: 'فیلتر سریع، لیست و پین‌های تعاملی نقشه در یک نما',
    enabled: true,
  },
  {
    id: 'animated_board',
    label: 'ویترین متحرک اصناف',
    description: 'نوار تصویری متحرک برای نمایش دسته‌بندی‌های اصلی',
    enabled: true,
  },
  {
    id: 'street_showcase',
    label: 'خیابان دیجیتال کی خالیه',
    description: 'معرفی بصری و تعاملی ویترین‌های مختلف در یک خیابان',
    enabled: true,
  },
  {
    id: 'how_it_works',
    label: 'مسیر ۴ مرحله‌ای رزرو',
    description: 'راهنمای قدم‌به‌قدم نحوه انتخاب خدمت تا دریافت کد پیگیری',
    enabled: true,
  },
  {
    id: 'features_showcase',
    label: 'معرفی امکانات پلتفرم',
    description: 'تب‌های تعاملی معرفی قابلیت‌های مدیریت و رزرو',
    enabled: true,
  },
  {
    id: 'showcase_tenants',
    label: 'کسب‌وکارهای محبوب',
    description: 'نمایش برترین کسب‌وکارها بر اساس امتیاز، نشان تایید و محبوبیت نزد مشتریان',
    enabled: true,
  },
  {
    id: 'faq',
    label: 'سوالات پرتکرار',
    description: 'پاسخ سوالات رایج مشتریان و مدیران کسب‌وکار',
    enabled: true,
  },
  {
    id: 'guides',
    label: 'راهنما و مقالات کاربردی',
    description: 'جدیدترین نوشته‌ها و نکات رشد رزرو آنلاین',
    enabled: true,
  },
  {
    id: 'final_cta',
    label: 'دعوت به اقدام پایانی',
    description: 'دو مسیر پایانی برای مشتریان و صاحبان کسب‌وکار',
    enabled: true,
  },
];

export const DEFAULT_SITE_THEME_PALETTE: SiteThemePaletteConfig = {
  presetId: 'keykhalie-classic',
  lightPrimary: '#0f766e',
  lightBackground: '#ebeff6',
  lightSurface: '#ffffff',
  lightText: '#0f172a',
  darkPrimary: '#3b82f6',
  darkBackground: '#060a13',
  darkSurface: '#0f172a',
  darkText: '#f1f5f9',
};

export interface ThemePalettePreset extends SiteThemePaletteConfig {
  label: string;
  description: string;
}

export const THEME_PALETTE_PRESETS: ThemePalettePreset[] = [
  {
    ...DEFAULT_SITE_THEME_PALETTE,
    label: 'کلاسیک کی خالیه',
    description: 'سبزآبی تیره در روز و آبی کبالت در شب با کنتراست استاندارد',
  },
  {
    presetId: 'emerald-editorial',
    label: 'زمردی آرام',
    description: 'مناسب تجربه‌ای گرم، طبیعی و مینیمال با سبز زمردی',
    lightPrimary: '#047857',
    lightBackground: '#edf2ef',
    lightSurface: '#ffffff',
    lightText: '#0f172a',
    darkPrimary: '#10b981',
    darkBackground: '#06110e',
    darkSurface: '#0d1d18',
    darkText: '#f1f5f9',
  },
  {
    presetId: 'cobalt-studio',
    label: 'آبی مهندسی',
    description: 'حس دقیق، رسمی و فناوری‌محور در هر دو حالت روشن و تیره',
    lightPrimary: '#1d4ed8',
    lightBackground: '#edf1f8',
    lightSurface: '#ffffff',
    lightText: '#0f172a',
    darkPrimary: '#60a5fa',
    darkBackground: '#060b16',
    darkSurface: '#0e172a',
    darkText: '#f8fafc',
  },
  {
    presetId: 'burgundy-luxury',
    label: 'زرشکی لوکس',
    description: 'پالت متمایز و شیک مناسب برندهای زیبایی و سالن‌های خاص',
    lightPrimary: '#9f1239',
    lightBackground: '#f4eef0',
    lightSurface: '#ffffff',
    lightText: '#18181b',
    darkPrimary: '#fb7185',
    darkBackground: '#12080d',
    darkSurface: '#1f1017',
    darkText: '#fafaf9',
  },
  {
    presetId: 'slate-minimal',
    label: 'گرافیت خنثی',
    description: 'طراحی تمام‌مینیمال و مونوکروم با تمرکز کامل بر محتوا و تصاویر',
    lightPrimary: '#334155',
    lightBackground: '#eef0f4',
    lightSurface: '#ffffff',
    lightText: '#0f172a',
    darkPrimary: '#94a3b8',
    darkBackground: '#09090b',
    darkSurface: '#141418',
    darkText: '#f4f4f5',
  },
];

export const DEFAULT_ROADMAP_CONFIG: RoadmapConfig = {
  eyebrow: 'مسیر رزرو سریع',
  outcomeTitle: 'نتیجه نهایی: نوبت شما بدون معطلی قطعی شد!',
  outcomeSubtitle:
    'کد پیگیری اختصاصی صادر می‌شود، جایگاه شما در صف زنده شفاف است و یادآور خودکار پیامکی قبل از ساعت رزرو برایتان آماده می‌شود.',
  outcomeBadge: 'نوبت آماده و تاییدشده',
  outcomeCtaLabel: 'مشاهده کسب‌وکارها و رزرو نوبت',
  outcomeCtaTarget: 'businesses',
  steps: [
    {
      id: 'step-search',
      stepNumber: '۰۱',
      title: 'جستجو روی نقشه یا محله',
      description: 'نزدیک‌ترین کسب‌وکار متناسب با صنف و محدوده‌ات را سریع پیدا کن.',
      iconName: 'map-pin',
      imageUrl: GRAPHICS_3D.stepMap,
      enabled: true,
    },
    {
      id: 'step-service',
      stepNumber: '۰۲',
      title: 'انتخاب خدمت و متخصص',
      description: 'قیمت شفاف، مدت‌زمان، نظرات مشتریان قبلی و متخصص دلخواه را ببین.',
      iconName: 'scissors',
      imageUrl: GRAPHICS_3D.stepService,
      enabled: true,
    },
    {
      id: 'step-slot',
      stepNumber: '۰۳',
      title: 'انتخاب ساعت آزاد واقعی',
      description: 'بدون تماس تلفنی بازه خالی را انتخاب کن یا در لیست انتظار ثبت شو.',
      iconName: 'calendar-check',
      imageUrl: GRAPHICS_3D.stepCalendar,
      enabled: true,
    },
    {
      id: 'step-confirm',
      stepNumber: '۰۴',
      title: 'کد پیگیری و یادآور',
      description: 'نوبتت فوری ثبت می‌شود و وضعیت صف و یادآور پیامکی برایت آماده است.',
      iconName: 'check-circle',
      imageUrl: GRAPHICS_3D.stepTicket,
      enabled: true,
    },
  ],
};

export type GuideArticle = GuideArticleRecord;

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'guide-no-show',
    slug: 'reduce-no-shows-online-booking',
    category: 'مدیریت نوبت',
    categories: ['مدیریت نوبت', 'رشد کسب‌وکار'],
    tags: ['نوبت‌دهی آنلاین', 'پیامک یادآور', 'کاهش کنسلی'],
    authorName: 'تحریریه کی خالیه',
    publishedAt: '2026-12-10T09:00:00.000Z',
    readMinutes: 3,
    readTime: '۳ دقیقه مطالعه',
    title: 'چطور نوبت‌دهی آنلاین و یادآور خودکار، کنسلی‌ها را کمتر می‌کند؟',
    excerpt:
      'وقتی ساعت رزرو به شکل شفاف قفل می‌شود و پیامک یادآوری ارسال می‌گردد، تعداد فراموشی نوبت‌ها به‌طور محسوسی کاهش می‌یابد.',
    featuredImage: '/images/biz-barber.webp',
    paragraphs: [
      'بیشترین دلیل خالی ماندن ناگهانی صندلی یا میز در سالن‌ها، کافه‌ها و مراکز خدماتی، تماس‌های هماهنگ‌نشده و فراموش‌شدن ساعت دقیق رزرو توسط مشتری است.',
      'در کی خالیه، مشتری دقیقاً همان ساعتی را انتخاب می‌کند که در تقویم واقعی آزاد است؛ سپس بلافاصله کد پیگیری می‌گیرد و پیش از زمان مراجعه پیامک یادآور برایش ارسال می‌شود.',
      'اگر مشتری نتواند حاضر شود، با یک کلیک از پنل خود نوبت یا رزرو را لغو می‌کند تا آن بازه زمانی بلافاصله برای سایر متقاضیان یا لیست انتظار آزاد شود.',
      'برای کسب‌وکارهایی که خدمات طولانی یا چندمرحله‌ای دارند، درج توضیح شفاف زمان‌بندی کنار مدت خدمت باعث می‌شود مراجعان بدون سردرگمی و با آمادگی کامل در مجموعه حاضر شوند.',
    ],
    enabled: true,
  },
  {
    id: 'guide-local-seo',
    slug: 'local-seo-map-discovery',
    category: 'رشد کسب‌وکار',
    categories: ['رشد کسب‌وکار', 'سئو محلی'],
    tags: ['نقشه محلی', 'سئو', 'صفحه اختصاصی'],
    authorName: 'تیم رشد کی خالیه',
    publishedAt: '2026-12-12T11:30:00.000Z',
    readMinutes: 4,
    readTime: '۴ دقیقه مطالعه',
    title: 'نقش صفحه اختصاصی و موقعیت نقشه در جذب مشتری محلی',
    excerpt:
      'نمایش قیمت شفاف، نمونه‌کارها، امتیاز مشتریان قبلی و پین دقیق روی نقشه باعث می‌شود کاربر سریع‌تر تصمیم به رزرو بگیرد.',
    featuredImage: '/images/biz-beauty.webp',
    paragraphs: [
      'مشتریان امروز پیش از تماس گرفتن، به دنبال دیدن تعرفه شفاف، نظرات تأییدشده دیگران و نزدیک‌ترین مسیر دسترسی به مجموعه هستند.',
      'داشتن یک صفحه اختصاصی سریع با آدرس کوتاه که همه این اطلاعات را یک‌جا نشان دهد، نرخ تبدیل بازدیدکننده به نوبت یا رزرو قطعی را به شکل چشمگیری بالا می‌برد.',
      'به‌علاوه، ثبت موقعیت دقیق روی نقشه باعث می‌شود کاربرانی که در اطراف شما به دنبال خدمت هستند، مستقیماً شما را در اولویت اول ببینند.',
      'قرار دادن کد QR صفحه رزرو روی میز پذیرش یا استوری اینستاگرام نیز به مشتریان همیشگی کمک می‌کند بدون جستجوی مجدد، مستقیم وارد تقویم آزاد شما شوند.',
    ],
    enabled: true,
  },
  {
    id: 'guide-queue-ux',
    slug: 'live-queue-waitlist-benefits',
    category: 'تجربه مشتری',
    categories: ['تجربه مشتری', 'مدیریت نوبت'],
    tags: ['صف زنده', 'لیست انتظار', 'رضایت مشتری'],
    authorName: 'واحد تجربه کاربری',
    publishedAt: '2026-12-15T14:00:00.000Z',
    readMinutes: 3,
    readTime: '۳ دقیقه مطالعه',
    title: 'مزایای صف زنده و لیست انتظار در ساعت‌های شلوغ روز',
    excerpt:
      'وقتی کاربر وضعیت صف و امکان ثبت در لیست انتظار را می‌بیند، بدون سردرگمی منتظر می‌ماند یا ساعت آزاد بعدی را رزرو می‌کند.',
    featuredImage: '', // Intentional empty to verify automatic fallback to DEFAULT_ARTICLE_IMAGE
    paragraphs: [
      'در پنجشنبه‌ها و ساعت‌های اوج، پر شدن کامل تقویم یک اتفاق عادی است؛ اما از دست دادن مشتری به این دلیل کاملاً قابل پیشگیری است.',
      'با فعال‌بودن لیست انتظار روی ساعت‌های پر، مشتریان می‌توانند فقط با یک کلیک درخواست اطلاع‌رسانی ثبت کنند تا در صورت لغو یا جابه‌جایی، بلافاصله در اولویت قرار بگیرند.',
      'نمایش شفاف موقعیت در صف داخل پنل مشتری نیز اضطراب معطلی را از بین می‌برد و اعتماد به برند شما را بیشتر می‌کند.',
      'این شفافیت به‌خصوص برای کافه‌ها و سالن‌های پرمراجعه باعث افزایش بازگشت مشتری در مراجعات بعدی می‌شود.',
    ],
    enabled: true,
  },
  {
    id: 'guide-branding-page',
    slug: 'storefront-branding-cafe-seating',
    category: 'هویت بصری',
    categories: ['هویت بصری', 'تجربه مشتری'],
    tags: ['کافه و رستوران', 'انتخاب میز', 'برندسازی'],
    authorName: 'تحریریه کی خالیه',
    publishedAt: '2026-12-18T16:15:00.000Z',
    readMinutes: 3,
    readTime: '۳ دقیقه مطالعه',
    title: 'شخصی‌سازی ویترین، لوگو و چیدمان میزها برای افزایش اعتماد مشتریان',
    excerpt:
      'انتخاب پالت رنگی متناسب با فضای مجموعه، عکس‌های واقعی و نمایش گرافیکی میزهای فضای باز و بسته، حس حرفه‌ای‌بودن را در چند ثانیه منتقل می‌کند.',
    featuredImage: '/images/biz-cafe.webp',
    paragraphs: [
      'نخستین برخورد مشتری با مجموعه شما در فضای آنلاین، ظاهر صفحه اختصاصی و شفافیت خدمات یا میزهای قابل رزرو است.',
      'در پنل مدیر کی خالیه می‌توانید لوگو، تصویر کاور شاخص، رنگ‌بندی اختصاصی و گالری نمونه‌کارهای واقعی را متناسب با سلیقه برندتان تنظیم کنید.',
      'برای کافه‌ها و رستوران‌ها، تفکیک گرافیکی میزهای فضای بسته و فضای باز به مشتری اجازه می‌دهد دقیقاً همان میزی را که دوست دارد بدون تماس رزرو کند.',
      'این هماهنگی بصری در کنار امتیازهای تاییدشده، مشتری جدید را با اطمینان بیشتری به سمت ثبت رزرو هدایت می‌کند.',
    ],
    enabled: true,
  },
];

export const MANAGER_TESTIMONIALS: ManagerTestimonial[] = [
  {
    id: 'tm-1',
    managerName: 'رادین کریمی',
    businessName: 'آرایشگاه مردانه رادین',
    city: 'تهران · جردن',
    roleLabel: 'مدیر سالن پیرایش',
    quote:
      'قبلاً وسط کار مدام مجبور بودیم جواب تلفن بدهیم و نوبت‌ها روی کاغذ قاطی می‌شد. الان مشتری‌ها مستقیم ساعت خالی را می‌بینند و تداخل نوبت به صفر رسیده است.',
    rating: 5,
    enabled: true,
  },
  {
    id: 'tm-2',
    managerName: 'نگار فرهادی',
    businessName: 'سالن زیبایی نگار',
    city: 'اصفهان · چهارباغ بالا',
    roleLabel: 'بنیان‌گذار استودیو زیبایی',
    quote:
      'شخصی‌سازی رنگ صفحه، گالری نمونه‌کار و پیامک یادآوری خودکار باعث شده کنسلی‌های لحظه‌آخری خیلی کم شود و مراجعان دقیقاً سر ساعت حاضر شوند.',
    rating: 5,
    enabled: true,
  },
  {
    id: 'tm-3',
    managerName: 'آرش ناصری',
    businessName: 'گیم‌نت آرنا پلاس',
    city: 'تهران · سعادت‌آباد',
    roleLabel: 'مدیر مجموعه بازی',
    quote:
      'بازیکنان قبل از حرکت وضعیت سیستم‌های VIP و اتاق کنسول را می‌بینند و رزرو ساعتی می‌زنند. مدیریت سهمیه و پشتیبانی تیکتی هم کارمان را خیلی سریع کرده است.',
    rating: 5,
    enabled: true,
  },
];

export const SHOWCASE_TENANT_SLUGS: string[] = ['barber', 'beauty', 'cafe'];

export type FooterServiceAction =
  | 'businesses'
  | 'register-business'
  | 'plans'
  | 'faq'
  | 'map'
  | 'street'
  | 'ticket'
  | 'about'
  | 'contact';

export type FooterServiceItem = FooterConfigRecord['customerServices'][number];
export type FooterContentConfig = FooterConfigRecord;

export const FOOTER_CONTENT: FooterConfigRecord = {
  aboutTitle: 'درباره کی خالیه',
  aboutHeading: 'نوبت‌گیری بدون تماس، مدیریت منظم کسب‌وکار',
  aboutDescription:
    'کی خالیه پلی میان زمان آزاد کسب‌وکارهای محلی و برنامه‌ریزی دقیق مشتریان است. به‌جای تماس‌های بی‌پاسخ و انتظار در صف، هر مجموعه صفحه اختصاصی خود را دارد و مشتریان در چند ثانیه نزدیک‌ترین ساعت خالی را روی نقشه پیدا و رزرو می‌کنند.',
  aboutNote: 'ساخته‌شده برای اصناف خدماتی ایران با پشتیبانی مستقیم و تیکتی',
  customerServicesTitle: 'خدمات برای مشتریان',
  customerServices: [
    {
      id: 'fc-map',
      label: 'جستجوی کسب‌وکارها روی نقشه',
      description: 'پیداکردن نزدیک‌ترین مرکز آزاد اطراف شما',
      action: 'map',
      enabled: true,
    },
    {
      id: 'fc-directory',
      label: 'مقایسه اصناف و نظرات واقعی',
      description: 'مشاهده تعرفه‌ها، نمونه‌کارها و امتیاز مشتریان',
      action: 'businesses',
      enabled: true,
    },
    {
      id: 'fc-street',
      label: 'نوبت فوری و کد پیگیری اختصاصی',
      description: 'رزرو ۲۴ ساعته با یادآور خودکار و لیست انتظار',
      action: 'street',
      enabled: true,
    },
    {
      id: 'fc-contact',
      label: 'تماس و پشتیبانی مشتریان',
      description: 'ارسال پیام یا مشاهده راه‌های ارتباطی مستقیم',
      action: 'contact',
      enabled: true,
    },
  ],
  managerServicesTitle: 'خدمات برای مدیر کسب‌وکار',
  managerServices: [
    {
      id: 'fm-register',
      label: 'ساخت صفحه اختصاصی کسب‌وکار',
      description: 'آدرس اختصاصی و شخصی‌سازی ظاهر ویترین',
      action: 'register-business',
      enabled: true,
    },
    {
      id: 'fm-plans',
      label: 'تقویم کاری، خدمات و آمار درآمد',
      description: 'جلوگیری از تداخل نوبت‌ها و گزارش شفاف مالی',
      action: 'plans',
      enabled: true,
    },
    {
      id: 'fm-about',
      label: 'درباره ما و تجربه مدیران موفق',
      description: 'آشنایی با امکانات و نظرات صاحبان کسب‌وکار',
      action: 'about',
      enabled: true,
    },
    {
      id: 'fm-ticket',
      label: 'ارسال تیکت پشتیبانی مستقیم به ما',
      description: 'پیگیری اختصاصی فنی، ارتقای پلن و درخواست قابلیت',
      action: 'ticket',
      enabled: true,
    },
  ],
  bottomTagline: 'پلتفرم جامع نوبت‌دهی آنلاین و ویترین محلی کسب‌وکارها · کی خالیه',
};

export const DEFAULT_HEADER_CONFIG: HeaderConfig = {
  brandFirst: 'کی',
  brandSecond: 'خالیه',
  brandTagline: 'رزرو آنلاین بدون معطلی',
  primaryCtaLabel: 'مشاهده کسب‌وکارها',
  primaryCtaAction: 'view',
  primaryCtaTarget: 'businesses',
  secondaryCtaLabel: 'ثبت کسب‌وکار',
  secondaryCtaAction: 'view',
  secondaryCtaTarget: 'register-business',
  showSecondaryCta: true,
  loginCtaLabel: 'ورود',
  panelCtaLabel: 'ورود به پنل',
};

export const DEFAULT_HOME_TEXT_CONFIG: HomeTextConfig = {
  heroKickerPrefix: 'نوبت آنلاین بدون تماس برای',
  heroTitleLine1: 'همه‌جا پره؟',
  heroTitleAccent: 'اینجا می‌بینی کی خالیه!',
  heroSubtitle:
    'خدمات و نمونه‌کارها رو ببین، ساعت آزاد رو انتخاب کن و با چند کلیک ساده نوبتت رو قطعی کن. سریع، شفاف و بدون معطلی پشت خط.',
  heroPrimaryBtn: 'مشاهده کسب‌وکارها',
  heroSecondaryBtn: 'کسب‌وکارم رو ثبت کنم',
  mapSectionTitle: 'جستجو و لیست کسب‌وکارها روی نقشه',
  mapSectionSubtitle:
    'بر اساس نوع کسب‌وکار، نام، خدمت، استان یا شهر جستجو کن تا لیست و نزدیک‌ترین پین‌های نقشه هم‌زمان به‌روز شوند.',
  stepsTitle: 'رزرو نوبت فقط در ۴ قدم ساده',
  stepsSubtitle: 'بدون معطلی پشت خط و کاملاً شفاف از جستجو تا کد پیگیری',
  featuresTitle: 'ساده برای مشتری، دقیق برای صاحب کار',
  featuresSubtitle:
    'ویژگی‌ها به‌صورت پیوسته و خودکار نمایش داده می‌شوند؛ با کلیک روی هر بخش می‌توانی مستقیم همان قسمت را ببینی.',
  showcaseTitle: 'کسب‌وکارهای محبوب',
  showcaseSubtitle:
    'مجموعه‌های پرتقاضا و تایید‌شده بر اساس امتیاز واقعی مشتریان، نشان‌دار بودن و انتخاب در محبوب‌ها.',
  guidesTitle: 'راهنما و مقالات کاربردی',
  guidesSubtitle:
    'مطالب کوتاه و عملی برای مدیریت بهتر زمان و رشد رزرو آنلاین کسب‌وکارها',
  faqTitle: 'سوالات پرتکرار',
  faqSubtitle: 'پاسخ سوالات رایج مشتریان و صاحبان کسب‌وکار را بر اساس نقشت ببین.',
  finalCtaTitle: 'الان کدوم کار رو می‌خوای انجام بدی؟',
  finalCtaSubtitle: 'مسیرت رو انتخاب کن تا مستقیم وارد بخش مورد نظرت بشی.',
};

export const DEFAULT_ABOUT_PAGE_CONFIG: AboutPageConfig = {
  kicker: 'داستان و مأموریت کی خالیه',
  title: 'درباره کی خالیه؛ پایان انتظار و تماس‌های بی‌پاسخ',
  lead: 'کی خالیه برای ساده کردن ارتباط روزمره میان مشتریان و کسب‌وکارهای خدماتی ایران ساخته شده است؛ جایی که زمان آزاد واقعی، شفافیت قیمت و احترام به وقت مشتری در مرکز تجربه قرار دارد.',
  storyHeading: 'چرا کی خالیه را ساختیم؟',
  storyParagraphs: [
    'هر روز هزاران نفر برای گرفتن یک نوبت ساده آرایشگاه، سالن زیبایی، گیم‌نت، کافه یا تعمیرگاه بارها تماس می‌گیرند یا پشت در مغازه‌ها معطل می‌مانند؛ در حالی که شاید چند کوچه آن‌طرف‌تر همان ساعت خالی بوده است.',
    'از سوی دیگر، صاحبان کسب‌وکارها وسط انجام کار مجبور به پاسخ‌گویی به تماس‌ها و ثبت نوبت‌ها در دفترچه هستند. کی خالیه این دو نیاز را با یک ویترین اختصاصی، تقویم بدون تداخل و نقشه محلی به هم متصل می‌کند.',
  ],
  featuresHeading: 'ویژگی‌های کلیدی پلتفرم',
  featuresSubtitle: 'ابزارهایی که برای نظم، سرعت و رشد واقعی کسب‌وکارها طراحی شده‌اند.',
  businessesHeading: 'کسب‌وکارهای فعال در کی خالیه',
  businessesSubtitle: 'نمونه‌ای از اصنافی که همین حالا نوبت‌های خود را آنلاین مدیریت می‌کنند.',
  testimonialsHeading: 'نظرات مدیران کسب‌وکار درباره کی خالیه',
  testimonialsSubtitle: 'تجربه واقعی صاحبان کسب‌وکارهایی که به کی خالیه اعتماد کرده‌اند.',
};

export const DEFAULT_CONTACT_PAGE_CONFIG: ContactPageConfig = {
  kicker: 'ارتباط مستقیم و پشتیبانی',
  title: 'تماس با ما و پشتیبانی کی خالیه',
  subtitle:
    'سوالی درباره ثبت کسب‌وکار، شخصی‌سازی صفحه، انتخاب پلن یا ثبت نوبت دارید؟ از طریق راه‌های ارتباطی زیر یا فرم پیام مستقیم با ما در ارتباط باشید.',
  channelsHeading: 'راه‌های ارتباطی سریع',
  formHeading: 'ارسال پیام مستقیم به تیم کی خالیه',
  formSubtitle: 'پیام شما مستقیماً در صندوق مدیریت ثبت می‌شود و در کوتاه‌ترین زمان پاسخ داده خواهد شد.',
  officeAddress: 'تهران، بلوار نلسون ماندلا، کوچه ناهید شرقی، استودیو کی خالیه',
  workingHoursText: 'شنبه تا پنجشنبه، ساعت ۹ تا ۲۱',
};

export const DEFAULT_PANEL_MENUS: PanelMenusConfig = {
  manager: {
    groups: [
      { id: 'daily', title: 'عملیات روزانه', order: 0 },
      { id: 'growth', title: 'رشد و فروش', order: 1 },
      { id: 'setup', title: 'چیدمان و خدمات', order: 2 },
      { id: 'brand', title: 'ویترین و برند', order: 3 },
      { id: 'account', title: 'حساب کاربری', order: 4 },
      { id: 'support', title: 'پشتیبانی', order: 5 },
    ],
    items: [
      { id: 'overview', label: 'خلاصه و سهمیه', groupId: 'daily', visible: true, order: 0 },
      { id: 'appointments', label: 'نوبت‌ها و رزروها', groupId: 'daily', visible: true, order: 1 },
      { id: 'customers', label: 'مشتریان (CRM)', groupId: 'daily', visible: true, order: 2 },
      { id: 'analytics', label: 'گزارش سود و درآمد', groupId: 'growth', visible: true, order: 0 },
      { id: 'marketing', label: 'پیامک و وفاداری', groupId: 'growth', visible: true, order: 1 },
      { id: 'offers', label: 'تخفیف، پکیج و گیفت', groupId: 'growth', visible: true, order: 2 },
      { id: 'spaces', label: 'متخصص‌ها و فضاها', groupId: 'setup', visible: true, order: 0 },
      { id: 'services', label: 'خدمات و تعرفه‌ها', groupId: 'setup', visible: true, order: 1 },
      { id: 'hours', label: 'ساعات کاری و تقویم', groupId: 'setup', visible: true, order: 2 },
      { id: 'profile', label: 'ظاهر و پروفایل', groupId: 'brand', visible: true, order: 0 },
      { id: 'gallery', label: 'گالری و نمونه‌کار', groupId: 'brand', visible: true, order: 1 },
      { id: 'contact', label: 'راه‌های ارتباطی', groupId: 'brand', visible: true, order: 2 },
      { id: 'qr', label: 'QR، استند NFC و لینک‌ها', groupId: 'brand', visible: true, order: 3 },
      { id: 'branches', label: 'ساختار، شعب و تیم', groupId: 'brand', visible: true, order: 4 },
      { id: 'account', label: 'پروفایل شخصی من', groupId: 'account', visible: true, order: 0 },
      { id: 'tickets', label: 'تیکت و پشتیبانی', groupId: 'support', visible: true, order: 0 },
    ],
  },
  customer: {
    groups: [{ id: 'main', title: 'بخش‌های پنل مشتری', order: 0 }],
    items: [
      { id: 'appointments', label: 'نوبت‌های من', groupId: 'main', visible: true, order: 0 },
      { id: 'wallet', label: 'کیف پول', groupId: 'main', visible: true, order: 1 },
      { id: 'passport', label: 'پاسپورت و انتظار', groupId: 'main', visible: true, order: 2 },
      { id: 'favorites', label: 'محبوب‌ها', groupId: 'main', visible: true, order: 3 },
      { id: 'profile', label: 'پروفایل', groupId: 'main', visible: true, order: 4 },
    ],
  },
};

export function cloneDefaultPanelMenus(): PanelMenusConfig {
  return {
    manager: {
      groups: DEFAULT_PANEL_MENUS.manager.groups.map((g) => ({ ...g })),
      items: DEFAULT_PANEL_MENUS.manager.items.map((i) => ({ ...i })),
    },
    customer: {
      groups: DEFAULT_PANEL_MENUS.customer.groups.map((g) => ({ ...g })),
      items: DEFAULT_PANEL_MENUS.customer.items.map((i) => ({ ...i })),
    },
  };
}

export function createDefaultSiteConfig(): SiteConfig {
  return {
    header: { ...DEFAULT_HEADER_CONFIG },
    home: { ...DEFAULT_HOME_TEXT_CONFIG },
    homeLayout: DEFAULT_HOME_LAYOUT.map((s) => ({ ...s })),
    themePalette: { ...DEFAULT_SITE_THEME_PALETTE },
    aboutPage: {
      ...DEFAULT_ABOUT_PAGE_CONFIG,
      storyParagraphs: [...DEFAULT_ABOUT_PAGE_CONFIG.storyParagraphs],
    },
    contactPage: { ...DEFAULT_CONTACT_PAGE_CONFIG },
    footer: {
      ...FOOTER_CONTENT,
      customerServices: FOOTER_CONTENT.customerServices.map((s) => ({ ...s })),
      managerServices: FOOTER_CONTENT.managerServices.map((s) => ({ ...s })),
    },
    articles: GUIDE_ARTICLES.map((a) => ({
      ...a,
      paragraphs: [...a.paragraphs],
    })),
    testimonials: MANAGER_TESTIMONIALS.map((t) => ({ ...t })),
    supportChannels: SUPPORT_CHANNELS.map((c) => ({ ...c })),
    mobileNav: DEFAULT_MOBILE_NAV.map((item) => ({ ...item })),
    mobileNavByRole: {
      guest: DEFAULT_MOBILE_NAV_BY_ROLE.guest.map((item) => ({ ...item })),
      customer: DEFAULT_MOBILE_NAV_BY_ROLE.customer.map((item) => ({ ...item })),
      manager: DEFAULT_MOBILE_NAV_BY_ROLE.manager.map((item) => ({ ...item })),
      admin: DEFAULT_MOBILE_NAV_BY_ROLE.admin.map((item) => ({ ...item })),
    },
    panelMenus: cloneDefaultPanelMenus(),
    roadmap: {
      ...DEFAULT_ROADMAP_CONFIG,
      steps: DEFAULT_ROADMAP_CONFIG.steps.map((s) => ({ ...s })),
    },
    featureTabs: PLATFORM_FEATURE_TABS.map((t) => ({
      ...t,
      highlights: [...t.highlights],
    })),
    bookingBoard: {
      ...DEFAULT_BOOKING_BOARD_CONFIG,
      highlights: [...DEFAULT_BOOKING_BOARD_CONFIG.highlights],
      stories: DEFAULT_BOOKING_BOARD_CONFIG.stories.map((s) => ({
        ...s,
        busySlots: [...s.busySlots],
      })),
    },
    heroScenarios: DEFAULT_HERO_SCENARIOS.map((sc) => ({
      ...sc,
      slots: sc.slots.map((sl) => ({ ...sl })),
    })),
    mediaSlots: { ...DEFAULT_SITE_MEDIA_SLOTS },
    pageMeta: {
      home: {
        title: 'کی خالیه | رزرو آنلاین نوبت و کشف کسب‌وکارهای آزاد',
        subtitle: 'جستجو روی نقشه، مقایسه خدمات و ثبت نوبت آنلاین',
        seoTitle: 'کی خالیه | رزرو آنلاین نوبت آرایشگاه، کافه و خدمات',
        metaDescription:
          'در «کی خالیه» خدمات، قیمت و ساعت‌های خالی نزدیک‌ترین کسب‌وکارها را ببینید و بدون تماس و معطلی، آنلاین نوبت خود را قطعی کنید.',
      },
      businesses: {
        title: 'فهرست کسب‌وکارهای فعال',
        subtitle: 'جستجو، فیلتر صنف و شهر، و مشاهده ساعات آزاد',
        seoTitle: 'فهرست کسب‌وکارهای فعال و رزرو نوبت آنلاین | کی خالیه',
        metaDescription:
          'مشاهده و مقایسه کسب‌وکارهای فعال در کی خالیه بر اساس شهر، استان، محله و صنف، همراه با تعرفه خدمات و رزرو فوری آنلاین نوبت.',
      },
      plans: {
        title: 'پلن‌های اشتراک و امکانات',
        subtitle: 'مقایسه شفاف تعرفه‌ها و قابلیت‌های پلتفرم',
        seoTitle: 'پلن‌های اشتراک، تعرفه‌ها و امکانات رزرو | کی خالیه',
        metaDescription:
          'مقایسه شفاف پلن‌های رایگان، حرفه‌ای و رشد کی خالیه برای مدیریت نوبت‌دهی آنلاین، صفحه اختصاصی کسب‌وکار، تقویم کاری و گزارش‌ها.',
      },
      'register-business': {
        title: 'ثبت کسب‌وکار جدید در کی خالیه',
        subtitle: 'ساخت صفحه اختصاصی نوبت‌دهی در چند دقیقه',
        seoTitle: 'ثبت رایگان کسب‌وکار و صفحه نوبت‌دهی آنلاین | کی خالیه',
        metaDescription:
          'کسب‌وکار خود را در کی خالیه ثبت کنید تا صفحه اختصاصی با تقویم رزرو آنلاین، نمایش قیمت خدمات، گالری و دریافت تیکت پشتیبانی داشته باشید.',
      },
      about: {
        title: 'درباره ما',
        subtitle: 'آشنایی با کی خالیه، ویژگی‌ها و نظرات مدیران کسب‌وکار',
        seoTitle: 'درباره کی خالیه | سامانه نوبت‌دهی آنلاین اصناف',
        metaDescription:
          'با پلتفرم نوبت‌دهی آنلاین کی خالیه، امکانات تخصصی مدیریت زمان برای کسب‌وکارها و تجربه واقعی مدیران از رشد رزرو آنلاین آشنا شوید.',
      },
      contact: {
        title: 'تماس با ما',
        subtitle: 'راه‌های ارتباطی مستقیم و ارسال پیام به تیم پشتیبانی',
        seoTitle: 'تماس با کی خالیه | پشتیبانی، مشاوره و ارتباط مستقیم',
        metaDescription:
          'شماره تماس، ایمیل رسمی، ارسال تیکت سریع مدیران و فرم ارتباط مستقیم با تیم پشتیبانی کی خالیه برای پاسخ‌گویی به سوالات و همکاری با اصناف.',
      },
    },
    customPages: DEFAULT_CUSTOM_PAGES.map((p) => ({
      ...p,
      sections: p.sections.map((s) => ({ ...s })),
    })),
  };
}

export const LEGAL_CONTENT_REVISION = '2026-12-29T12:00:00.000Z';

export const DEFAULT_CUSTOM_PAGES: CustomPage[] = [
  {
    id: 'cp-legal-terms',
    slug: 'terms',
    title: 'قوانین و مقررات استفاده',
    subtitle:
      'چارچوب کامل حقوقی و عملیاتی استفاده از پلتفرم رزرو آنلاین، مدیریت نوبت، کیف پول داخلی و پنل کسب‌وکارهای کی خالیه برای مشتریان و صاحبان مجموعه',
    metaDescription:
      'متن کامل قوانین و مقررات استفاده از سامانه رزرو آنلاین کی خالیه شامل حساب کاربری، نوبت‌دهی، بیعانه، کیف پول، صف حضوری، چندشعبه‌ای، نظرات و حل اختلاف.',
    sections: [
      {
        id: 'terms-1',
        heading: 'تعاریف، دامنه شمول و پذیرش قوانین',
        body: '«کی خالیه» بستر آنلاین جستجوی محلی، نمایش زمان آزاد واقعی و مدیریت نوبت‌دهی برای اصناف خدماتی است. «مشتری» به کاربری گفته می‌شود که از سامانه برای بررسی خدمات و ثبت نوبت استفاده می‌کند و «کسب‌وکار» یا «مدیر» به مجموعه ارائه‌دهنده خدمت و اعضای دارای دسترسی در پنل مدیریت اطلاق می‌شود. ایجاد حساب کاربری، ثبت نوبت، فعال‌سازی صف حضوری یا راه‌اندازی صفحه اختصاصی به معنای مطالعه، آگاهی و پذیرش کامل این قوانین است.',
      },
      {
        id: 'terms-2',
        heading: 'حساب کاربری، ورود پیامکی و امنیت دسترسی',
        body: 'برای ثبت نوبت، دسترسی به کیف پول، ذخیره محبوب‌ها و مدیریت کسب‌وکار لازم است نام واقعی و شماره موبایل معتبر ثبت شود. کد تایید یک‌بارمصرف (OTP) و رمز عبور فقط متعلق به صاحب حساب است و هرگونه فعالیت انجام‌شده از طریق حساب تایید‌شده، بر عهده کاربر صاحب حساب خواهد بود. در حساب‌های چندشعبه‌ای، مدیر اصلی مسئول تعریف دقیق نقش‌ها و سطح دسترسی پرسنل و لغو دسترسی همکاران جداشده است.',
      },
      {
        id: 'terms-3',
        heading: 'نقش واسط فنی کی خالیه و مسئولیت کیفیت خدمت',
        body: 'کی خالیه زیرساخت نرم‌افزاری نمایش اطلاعات، قفل ضدتداخل زمان، صدور کد پیگیری، یادآور، مدیریت صف و گزارش‌دهی را فراهم می‌کند و طرف مستقیم قرارداد ارائه خدمت حضوری نیست. کیفیت اجرایی خدمت، رعایت استانداردهای بهداشتی و ایمنی، اخذ مجوزهای صنفی معتبر، تطابق قیمت دریافتی با تعرفه اعلام‌شده و نحوه برخورد با مشتری تماماً بر عهده کسب‌وکار ارائه‌دهنده است.',
      },
      {
        id: 'terms-4',
        heading: 'تعهدات کسب‌وکارها و شفافیت پیش از رزرو',
        body: 'کسب‌وکارها موظف‌اند ساعات کاری هفتگی، تعطیلات رسمی، تغییرات فوری همان روز، مدت‌زمان دقیق هر خدمت، زمان تنفس بین نوبت‌ها، یادداشت آمادگی پیش از مراجعه، تعرفه شفاف (در صورت نمایش قیمت)، درصد بیعانه و مهلت مجاز لغو یا جابه‌جایی را پیش از ثبت نهایی به مشتری نمایش دهند. درج قیمت‌های گمراه‌کننده، تصاویر غیرواقعی یا متعلق به دیگران بدون مجوز، و رد کردن بی‌دلیل نوبت‌های تایید‌شده خلاف مقررات همکاری است.',
      },
      {
        id: 'terms-5',
        heading: 'قواعد نوبت آنلاین، رزرو گروهی، صف حضوری و رادار «الان کی خالیه»',
        body: 'ثبت نوبت آنلاین با صدور کد پیگیری اختصاصی، بازه انتخابی را در تقویم قفل می‌کند. در رزروهای گروهی و کنارهمی (۱ تا ۸ نفر)، انتخاب میز کافه، اتاق یا ایستگاه بازی بر اساس ظرفیت اعلام‌شده توسط مجموعه انجام می‌شود. دکمه «دارم میام!» در رادار زنده «الان چه کسی خالیه؟» صرفاً برای اطلاع‌رسانی زمان رسیدن تقریبی به مجموعه است و تا پیش از ثبت نهایی رزرو، جایگزین نوبت قطعی نمی‌شود. شماره‌های صف حضوری/NFC نیز مطابق ترتیب و اولویت اعلام‌شده در صفحه صف زنده پیگیری می‌شوند.',
      },
      {
        id: 'terms-6',
        heading: 'بیعانه، کد تخفیف، پکیج، کارت هدیه و کیف پول داخلی',
        body: 'در خدماتی که بیعانه آنلاین فعال دارند، جزئیات مبلغ قابل پرداخت و شرط استرداد پیش از تایید نهایی به مشتری نشان داده می‌شود. اعتبار کیف پول داخلی، کش‌بک و جبران «ضمانت بدون معطلی» به همان کسب‌وکار یا شعب تاییدشده همان برند اختصاص دارد و قابل انتقال به برند دیگر یا تبدیل مستقیم به وجه نقد خارج از شرایط اعلام‌شده نیست. استفاده از کدهای تخفیف، پکیج‌های چندجلسه‌ای و کارت هدیه تابع تاریخ انقضا، سقف مصرف و شرایط تعریف‌شده در زمان صدور است.',
      },
      {
        id: 'terms-7',
        heading: 'نظرات تایید‌شده، محتوای کاربران و استفاده منصفانه',
        body: 'ثبت دیدگاه و امتیاز تنها برای مشتریانی که نوبت واقعی ثبت‌شده در مجموعه دارند مجاز است و باید مبتنی بر تجربه واقعی، محترمانه و بدون محتوای توهین‌آمیز، تبلیغاتی یا افشای اطلاعات خصوصی دیگران باشد. ثبت نوبت‌های ساختگی، ایجاد حساب‌های جعلی، تلاش برای دست‌کاری رتبه‌بندی، استخراج غیرمجاز داده‌ها یا هرگونه حمله فنی به سامانه ممنوع است و می‌تواند منجر به مسدودسازی موقت یا دائم حساب شود.',
      },
      {
        id: 'terms-8',
        heading: 'پلن‌های اشتراک، مالکیت فکری و محدودیت مسئولیت',
        body: 'امکانات و سقف‌های هر پلن (تعداد خدمات، تصاویر گالری، نوبت ماهانه و قابلیت‌های فعال) مطابق صفحه پلن‌ها و تعرفه‌ها ارائه می‌شود و ممکن است با اطلاع‌رسانی قبلی به‌روز شود. نام تجاری، طراحی رابط کاربری، ساختار فنی و کدهای سامانه متعلق به کی خالیه است؛ همچنین هر کسب‌وکار مالک محتوا، لوگو و تصاویر مجاز بارگذاری‌شده خود باقی می‌ماند. کی خالیه در قبال قطعی‌های خارج از کنترل شبکه، خطای اپراتورهای پیامک یا اختلالات قهری مسئولیت جبران خسارت غیرمستقیم نخواهد داشت.',
      },
      {
        id: 'terms-9',
        heading: 'به‌روزرسانی قوانین، شکایات و حل اختلاف',
        body: 'ممکن است مفاد این سند با توسعه قابلیت‌های جدید یا الزامات قانونی اصلاح شود؛ تاریخ آخرین به‌روزرسانی همواره در بالای همین صفحه درج می‌گردد و ادامه استفاده از خدمات به معنای پذیرش نسخه جدید است. در صورت بروز اختلاف میان مشتری و کسب‌وکار، طرفین می‌توانند ابتدا از طریق تماس با پشتیبانی یا ثبت تیکت همراه با کد پیگیری موضوع را جهت بررسی دوستانه و ثبت مستندات در اختیار تیم کی خالیه قرار دهند.',
      },
    ],
    isPublished: true,
    showInHeader: false,
    updatedAt: LEGAL_CONTENT_REVISION,
  },
  {
    id: 'cp-legal-privacy',
    slug: 'privacy',
    title: 'سیاست حریم خصوصی و حفاظت از داده‌ها',
    subtitle:
      'توضیح شفاف و دقیق درباره اینکه چه اطلاعاتی در کی خالیه دریافت می‌شود، چطور ذخیره و محافظت می‌شود، چه کسانی به آن دسترسی دارند و شما چه حقوقی روی داده‌های خود دارید',
    metaDescription:
      'سیاست جامع حفظ حریم خصوصی کی خالیه: انواع داده‌های دریافتی، موقعیت مکانی، پاسپورت خدمت، چندشعبه‌ای، پیامک و OTP، امنیت، عدم فروش اطلاعات و حق حذف حساب.',
    sections: [
      {
        id: 'privacy-1',
        heading: 'اصول کلی و داده‌هایی که جمع‌آوری می‌کنیم',
        body: 'کی خالیه بر اصل حداقل‌گرایی داده پایبند است و تنها اطلاعاتی را دریافت می‌کند که برای ارائه دقیق خدمت ضروری‌اند: (الف) اطلاعات هویتی و تماس شامل نام و نام خانوادگی، شماره موبایل و ایمیل اختیاری؛ (ب) اطلاعات رزرو و تعامل شامل خدمت انتخابی، متخصص/میز/ایستگاه، تاریخ و ساعت، کد پیگیری، یادداشت مشتری و تاریخچه لغو یا حضور؛ (پ) اطلاعات مالی غیرحساس شامل مبلغ بیعانه، اعتبار کیف پول، کش‌بک، کد تخفیف و سوابق پکیج یا کارت هدیه؛ (ت) ترجیحات شخصی مانند کسب‌وکارهای محبوب، تم روشن/تیره و یادداشت‌های پاسپورت خدمت.',
      },
      {
        id: 'privacy-2',
        heading: 'هدف پردازش داده‌ها',
        body: 'داده‌های شما صرفاً برای موارد زیر استفاده می‌شوند: ایجاد و احراز هویت حساب کاربری، نمایش نزدیک‌ترین کسب‌وکارها، ثبت و جلوگیری از تداخل نوبت‌ها، ارسال تاییدیه و یادآور، اعلام تاخیر زنده زنجیره‌ای یا آزاد شدن ساعت در لیست انتظار، محاسبه کش‌بک و جبران ضمانت بدون معطلی، پشتیبانی تیکتی، بهبود عملکرد فنی و جلوگیری از سوءاستفاده و نوبت‌های ساختگی.',
      },
      {
        id: 'privacy-3',
        heading: 'موقعیت مکانی و نقشه زنده',
        body: 'دسترسی به موقعیت جغرافیایی (GPS) تنها با اجازه صریح مرورگر یا دستگاه شما و صرفاً برای مرتب‌سازی نزدیک‌ترین کسب‌وکارها و تخمین فاصله در نقشه و رادار «الان چه کسی خالیه؟» انجام می‌شود. شما می‌توانید هر لحظه این مجوز را از تنظیمات مرورگر خود غیرفعال کنید و همچنان با انتخاب دستی استان، شهر و محله از تمام امکانات سامانه بهره ببرید.',
      },
      {
        id: 'privacy-4',
        heading: 'پاسپورت خدمت، CRM و اشتراک‌گذاری بین شعب یک برند',
        body: 'در کسب‌وکارهای تک‌شعبه‌ای، مشخصات و سوابق رزرو شما فقط در همان مجموعه در دسترس است. در برندهای چندشعبه‌ای تایید‌شده، اطلاعات پاسپورت خدمت (مثل فرمول رنگ، الگوی اصلاح، ترجیحات فنی یا سوابق اعلام‌شده توسط خود شما) و موجودی کیف پول داخلی ممکن است صرفاً میان شعب تایید‌شده همان برند به اشتراک گذاشته شود تا در مراجعه به شعبه دیگر تجربه هماهنگی داشته باشید. یادداشت‌های محرمانه CRM توسط مدیر مجموعه ثبت می‌شوند و در هیچ صفحه عمومی نمایش داده نمی‌شوند.',
      },
      {
        id: 'privacy-5',
        heading: 'اطلاعات نمایش‌داده‌شده در صف زنده و بخش‌های عمومی',
        body: 'برای حفظ حریم خصوصی مراجعان، در صفحات عمومی «صف زنده حضوری/NFC» شماره موبایل و مشخصات کامل مشتریان هرگز نمایش داده نمی‌شود و فقط شماره صف یا عنوان خلاصه شده و وضعیت انتظار قابل مشاهده است. همچنین در بخش نظرات عمومی، شماره تماس یا اطلاعات حساب کاربری شما منتشر نمی‌شود.',
      },
      {
        id: 'privacy-6',
        heading: 'پیامک‌های خدماتی، OTP و ارتباطات بازاریابی',
        body: 'ارسال پیامک‌های حیاتی مانند کد ورود یک‌بارمصرف (OTP)، تایید نوبت، یادآور پیش از مراجعه، اطلاع‌رسانی تاخیر یا آزاد شدن ساعت لیست انتظار بخشی از فرایند فنی خدمت است. پیامک‌های کمپین بازاریابی و تخفیف فقط در چارچوب قوانین ارسال پیامک و توسط کسب‌وکارهایی که مشتری نزد آن‌ها سابقه ثبت‌شده دارد ارسال می‌گردند و کاربر می‌تواند از طریق پشتیبانی یا تنظیمات مجموعه درخواست عدم دریافت پیام‌های تبلیغاتی را ثبت کند.',
      },
      {
        id: 'privacy-7',
        heading: 'امنیت فنی، حافظه محلی مرورگر و عدم فروش اطلاعات',
        body: 'رمزهای عبور به‌صورت هش‌شده امن ذخیره می‌شوند و کلیدهای ارتباطی یا اطلاعات حساس در لایه سرور محافظت می‌گردند. برای سرعت بیشتر، نگهداری حالت روشن/تیره، وضعیت نشست و کارکرد آفلاین وب‌اپ (PWA)، از حافظه محلی مرورگر (localStorage و کش کنترل‌شده سرویس‌ورکر) استفاده می‌شود. کی خالیه تحت هیچ شرایطی شماره تماس، ایمیل یا سوابق شخصی کاربران را به شرکت‌های تبلیغاتی و اشخاص ثالث نمی‌فروشد یا اجاره نمی‌دهد.',
      },
      {
        id: 'privacy-8',
        heading: 'حقوق شما، مدت نگهداری و درخواست حذف حساب',
        body: 'شما در هر زمان حق دارید به اطلاعات حساب خود دسترسی داشته باشید، مشخصات پروفایل و فهرست محبوب‌ها را ویرایش کنید، درباره دلیل ثبت هر داده سوال بپرسید یا درخواست حذف حساب کاربری و سوابق غیرالزامی خود را از طریق صفحه «تماس با ما» یا پشتیبانی تیکتی ثبت نمایید. اطلاعات حساب پس از درخواست تایید‌شده حذف می‌شوند، مگر مواردی که نگهداری محدود آن‌ها برای تکمیل تعهدات مالی باز یا الزامات قانونی ضروری باشد.',
      },
    ],
    isPublished: true,
    showInHeader: false,
    updatedAt: LEGAL_CONTENT_REVISION,
  },
  {
    id: 'cp-legal-refund',
    slug: 'refund-policy',
    title: 'شرایط لغو نوبت، جابه‌جایی و استرداد بیعانه',
    subtitle:
      'قواعد شفاف و قدم‌به‌قدم برای لغو یا تغییر ساعت نوبت، محاسبه بیعانه، بازگشت وجه به کیف پول برند، ضمانت بدون معطلی و نحوه پیگیری اختلافات مالی',
    metaDescription:
      'شرایط کامل لغو نوبت، جابه‌جایی زمان، استرداد بیعانه، اعتبار کیف پول داخلی، ضمانت بدون معطلی، پکیج‌ها، کارت هدیه و رسیدگی به اختلافات در کی خالیه.',
    sections: [
      {
        id: 'refund-1',
        heading: 'شفافیت قوانین پیش از تایید نهایی رزرو',
        body: 'هر کسب‌وکار می‌تواند درصد بیعانه و حداقل زمان مجاز لغو یا جابه‌جایی رایگان (مثلاً ۲، ۶ یا ۲۴ ساعت پیش از شروع نوبت) را به تفکیک هر خدمت، میز یا ایستگاه بازی تعیین کند. پیش از ثبت نهایی رزرو و پرداخت، مبلغ کل، مبلغ بیعانه و مهلت لغو رایگان به‌صورت واضح نمایش داده می‌شود.',
      },
      {
        id: 'refund-2',
        heading: 'لغو یا جابه‌جایی در مهلت مجاز (بدون جریمه)',
        body: 'اگر مشتری پیش از پایان مهلت اعلام‌شده در صفحه کسب‌وکار از بخش «نوبت‌های من» اقدام به لغو یا تغییر زمان کند، بازه زمانی آزاد شده و هیچ جریمه‌ای کسر نمی‌شود. در صورت پرداخت بیعانه، کل مبلغ بیعانه مطابق سیاست همان مجموعه به اعتبار کیف پول داخلی مشتری نزد آن برند یا به حساب مبدا بازگردانده می‌شود.',
      },
      {
        id: 'refund-3',
        heading: 'لغو دیرهنگام و عدم حضور (No-Show)',
        body: 'لغو پس از پایان مهلت رایگان یا عدم حضور در زمان مقرر بدون هماهنگی با مجموعه، موجب از دست رفتن زمان رزروشده کسب‌وکار می‌شود؛ بنابراین امکان کسر تمام یا بخشی از بیعانه مطابق قانون نمایش‌داده‌شده پیش از رزرو وجود خواهد داشت. در موارد اضطراری موجه، تصمیم نهایی برای بازگرداندن اعتبار یا جابه‌جایی نوبت با هماهنگی مستقیم مدیر مجموعه است.',
      },
      {
        id: 'refund-4',
        heading: 'لغو از سوی کسب‌وکار، تعطیلی اضطراری یا تاخیر زنجیره‌ای',
        body: 'چنانچه کسب‌وکار به هر دلیل (مانند تعطیلی فوری روزانه، مشکل فنی یا نبود متخصص) نوبت تایید‌شده را لغو کند، ۱۰۰ درصد مبلغ بیعانه یا اعتبار استفاده‌شده از کیف پول بدون هیچ کسری به مشتری بازگردانده می‌شود. در صورت اعلام تاخیر زنجیره‌ای (+۱۵/+۳۰/+۴۵ دقیقه) که با برنامه مشتری هم‌خوانی نداشته باشد، مشتری می‌تواند بدون جریمه درخواست جابه‌جایی یا لغو دهد.',
      },
      {
        id: 'refund-5',
        heading: 'بازگشت بیعانه و نحوه استفاده از اعتبار کیف پول برند',
        body: 'در صورت استرداد به کیف پول داخلی، اعتبار بلافاصله در حساب مشتری داخل همان برند ثبت می‌شود و در رزرو بعدی (هم در همان شعبه و هم در شعب تاییدشده همان برند) به‌صورت مستقیم قابل کسر از مبلغ قابل پرداخت است. در صورت درخواست بازگشت بانکی وجه در تراکنش‌های درگاه زنده، پردازش مطابق چرخه پایا/شاپرک و پس از تایید مجموعه انجام خواهد شد.',
      },
      {
        id: 'refund-6',
        heading: 'ضمانت بدون معطلی و جبران خودکار تاخیر',
        body: 'در کسب‌وکارهایی که قابلیت «ضمانت بدون معطلی» را فعال کرده‌اند، پس از ثبت ورود مشتری (Check-in QR)، اگر زمان انتظار واقعی از سقف دقیقه اعلام‌شده عبور کند و تاخیر منتسب به مجموعه باشد، مبلغ جبران تعریف‌شده به‌طور خودکار به‌عنوان اعتبار کیف پول داخلی همان برند برای مشتری منظور می‌شود.',
      },
      {
        id: 'refund-7',
        heading: 'پکیج‌های چندجلسه‌ای، کارت هدیه و کدهای تخفیف',
        body: 'کدهای تخفیف مصرف‌شده در یک نوبت لغو‌شده ممکن است در صورت انقضا یا محدودیت یک‌بارمصرف قابل فعال‌سازی مجدد نباشند؛ تنها مبلغ واقعی پرداخت‌شده توسط مشتری ملاک استرداد است. پکیج‌های چندجلسه‌ای و کارت‌های هدیه دیجیتال مطابق شرایط مدت اعتبار و تعداد جلسات باقی‌مانده قابل استفاده در مجموعه صادرکننده هستند و مبلغ جلسات استفاده‌شده کسر می‌شود.',
      },
      {
        id: 'refund-8',
        heading: 'نحوه ثبت اعتراض و پیگیری اختلافات',
        body: 'اگر در خصوص بازگشت بیعانه، مبلغ کسرشده، عدم ارائه خدمت یا اختلاف در زمان انتظار نیاز به بررسی داشتید، کد پیگیری نوبت خود را از بخش «نوبت‌های من» برداشته و همراه با توضیح مختصر از طریق صفحه «تماس با ما» یا پشتیبانی تیکتی ثبت کنید. تیم کی خالیه مستندات ثبت‌شده در تقویم و لاگ وضعیت نوبت را بررسی و در تعامل با مدیر مجموعه موضوع را پیگیری خواهد کرد.',
      },
    ],
    isPublished: true,
    showInHeader: false,
    updatedAt: LEGAL_CONTENT_REVISION,
  },
  {
    id: 'cp-terms',
    slug: 'collaboration-guide',
    title: 'راهنمای همکاری با اصناف',
    subtitle:
      'استانداردهای کیفیت، نظم تقویم، صداقت اطلاعات و اصول تجربه برتر مشتری برای تمام کسب‌وکارها و برندهای فعال در کی خالیه',
    metaDescription:
      'راهنمای جامع همکاری اصناف در کی خالیه: تایید اصالت، شفافیت تعرفه، مدیریت تقویم واقعی، صف حضوری NFC، استاندارد تصاویر، بازاریابی مسئولانه و مدیریت شعب.',
    sections: [
      {
        id: 'collab-1',
        heading: 'استانداردهای پذیرش، اطلاعات واقعی و نشان تایید اصالت',
        body: 'هر کسب‌وکار باید با نام واقعی مجموعه، صنف صحیح، نشانی دقیق، شماره تماس فعال و پین درست روی نقشه ثبت شود. پس از بررسی صحت اطلاعات، نشانی و هویت فعالیت مجموعه توسط تیم مدیریت، «نشان تایید اصالت (تیک آبی)» روی کارت دایرکتوری، نقشه و صفحه اختصاصی نمایش داده می‌شود.',
      },
      {
        id: 'collab-2',
        heading: 'شفافیت خدمات، تعرفه‌ها، زمان تنفس و قوانین لغو',
        body: 'تعریف دقیق مدت‌زمان هر خدمت، هزینه شفاف (در پلن‌های دارای نمایش قیمت)، زمان تنفس بین نوبت‌ها و یادداشت آمادگی پیش از مراجعه باعث می‌شود مشتریان با اطمینان و بدون سوالات تکراری رزرو کنند. در صورت فعال کردن بیعانه، تعیین مهلت لغو رایگان منصفانه و نمایش روشن آن پیش از پرداخت الزامی است.',
      },
      {
        id: 'collab-3',
        heading: 'به‌روز بودن تقویم واقعی، نوبت دستی و صف حضوری',
        body: 'موفقیت یک صفحه نوبت‌دهی در گرو اعتماد مشتری به ساعت‌های آزاد آن است. مدیران موظف‌اند مرخصی‌ها و تعطیلات رسمی را ثبت کنند، تغییرات اضطراری همان روز را از بخش مدیریت سریع ساعت کاری اعمال نمایند و نوبت‌های تلفنی یا حضوری را در همان تقویم وارد کنند تا تداخل و انتظار بی‌مورد رخ ندهد.',
      },
      {
        id: 'collab-4',
        heading: 'استاندارد تصاویر، گالری آلبومی و تجهیزات پذیرش',
        body: 'استفاده از عکس‌های واقعی، واضح و باکیفیت از فضا، تجهیزات، میزها، سیستم‌ها و نمونه‌کارها تاثیر مستقیمی بر نرخ تبدیل دارد. انتشار عکس یا اطلاعات شخصی مشتریان بدون اجازه مستقیم آن‌ها ممنوع است. نصب پوستر کد QR یا استند لمسی NFC روی میز پذیرش به مشتریان حضوری کمک می‌کند در چند ثانیه نوبت بعدی یا شماره صف زنده خود را دریافت کنند.',
      },
      {
        id: 'collab-5',
        heading: 'رفتار حرفه‌ای، اطلاع‌رسانی تاخیر و ضمانت بدون معطلی',
        body: 'در ساعت‌های شلوغ، استفاده از ابزار «تاخیر زنده زنجیره‌ای» و اعلام به‌موقع تغییرات به مشتریان، رضایت و اعتبار برند را حفظ می‌کند. مجموعه‌هایی که «ضمانت بدون معطلی» را فعال می‌کنند باید فرایند چک‌این QR هنگام ورود مشتری و سقف انتظار اعلام‌شده را به‌دقت رعایت نمایند.',
      },
      {
        id: 'collab-6',
        heading: 'استفاده مسئولانه از CRM، پاسپورت خدمت و پیامک',
        body: 'اطلاعات مشتریان در پرونده CRM، سابقه مراجعات و پاسپورت خدمت محرمانه هستند و فقط برای بهبود کیفیت ارائه خدمت همان مجموعه مجاز به استفاده است. در ارسال کمپین‌های پیامکی بازگشت و اطلاع‌رسانی تخفیف ساعت طلایی، رعایت اعتدال، پرهیز از ارسال پیام‌های آزاردهنده و احترام به درخواست لغو دریافت تبلیغات ضروری است.',
      },
      {
        id: 'collab-7',
        heading: 'مدیریت چندشعبه‌ای، دسترسی تیمی و پشتیبانی تیکتی',
        body: 'برندهای چندشعبه‌ای می‌توانند شعب جدید را با کد دعوت متصل کنند، خدمات پایه را همگام‌سازی نمایند و دسترسی پرسنل را بر اساس نقش‌های تخصصی محدود نگه دارند. تیم پشتیبانی کی خالیه در تمام مراحل راه‌اندازی صفحه، شخصی‌سازی ظاهر، تنظیم پلن و پیگیری درخواست‌های فنی از طریق بخش «تیکت و پشتیبانی» در پنل مدیریت پاسخ‌گو است.',
      },
    ],
    isPublished: true,
    showInHeader: false,
    updatedAt: LEGAL_CONTENT_REVISION,
  },
];

/**
 * Ensures all canonical legal/guide pages always exist in persisted or WordPress-hydrated
 * databases without overwriting pages that an Admin has edited after LEGAL_CONTENT_REVISION.
 */
export function mergeMissingCustomPages(existing?: CustomPage[]): {
  pages: CustomPage[];
  changed: boolean;
} {
  if (!Array.isArray(existing) || existing.length === 0) {
    return {
      pages: DEFAULT_CUSTOM_PAGES.map((p) => ({
        ...p,
        sections: p.sections.map((s) => ({ ...s })),
      })),
      changed: true,
    };
  }

  let changed = false;
  const revisionMs = Date.parse(LEGAL_CONTENT_REVISION);
  const next = existing.map((page) => {
    const canonical = DEFAULT_CUSTOM_PAGES.find((d) => d.slug === page.slug);
    if (!canonical) return page;
    const pageMs = Date.parse(page.updatedAt || '');
    const isOutdatedStarter =
      page.id === canonical.id &&
      (Number.isNaN(pageMs) || pageMs < revisionMs) &&
      page.sections.length < canonical.sections.length;
    if (isOutdatedStarter) {
      changed = true;
      return {
        ...canonical,
        sections: canonical.sections.map((s) => ({ ...s })),
      };
    }
    return page;
  });

  for (const canonical of DEFAULT_CUSTOM_PAGES) {
    if (!next.some((p) => p.slug === canonical.slug)) {
      next.push({
        ...canonical,
        sections: canonical.sections.map((s) => ({ ...s })),
      });
      changed = true;
    }
  }

  return { pages: next, changed };
}
