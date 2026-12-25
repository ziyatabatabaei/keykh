import { ThemePresetId } from '@/src/types/contracts';

export interface CategoryThemeTokens {
  id: ThemePresetId;
  label: string;
  swatchHex: string;
  accentText: string;
  accentBg: string;
  accentBgHover: string;
  accentBorder: string;
  accentSoft: string;
  surfaceTint: string;
  moodNote: string;
}

export const CATEGORY_THEMES: Record<ThemePresetId, CategoryThemeTokens> = {
  neutral: {
    id: 'neutral',
    label: 'مینیمال اصلی (پیشنهادی)',
    swatchHex: '#0f766e',
    accentText: 'text-teal-700 dark:text-teal-400',
    accentBg: 'bg-teal-700 dark:bg-teal-500',
    accentBgHover: 'hover:bg-teal-800 dark:hover:bg-teal-400',
    accentBorder: 'border-teal-700/35 dark:border-teal-400/40',
    accentSoft: 'bg-teal-50/75 dark:bg-teal-950/35',
    surfaceTint: 'from-teal-700/5 to-transparent dark:from-teal-400/5',
    moodNote: 'چیدمان مینیمال و یکدست با رنگ سازمانی کی خالیه',
  },
  barber: {
    id: 'barber',
    label: 'کلاسیک تیره (نوک‌مدادی و گرافیت)',
    swatchHex: '#0f172a',
    accentText: 'text-slate-900 dark:text-slate-200',
    accentBg: 'bg-slate-900 dark:bg-slate-100',
    accentBgHover: 'hover:bg-slate-800 dark:hover:bg-white',
    accentBorder: 'border-slate-400/60 dark:border-slate-500',
    accentSoft: 'bg-slate-100/90 dark:bg-slate-800/70',
    surfaceTint: 'from-slate-900/5 to-transparent dark:from-slate-400/5',
    moodNote: 'کنتراست بالا و چیدمان تمیز با حس سالن‌های مدرن',
  },
  beauty: {
    id: 'beauty',
    label: 'روشن و لطیف (کوارتز ملایم)',
    swatchHex: '#be185d',
    accentText: 'text-rose-700 dark:text-rose-300',
    accentBg: 'bg-rose-700 dark:bg-rose-500',
    accentBgHover: 'hover:bg-rose-800 dark:hover:bg-rose-400',
    accentBorder: 'border-rose-600/35 dark:border-rose-400/40',
    accentSoft: 'bg-rose-50/75 dark:bg-rose-950/30',
    surfaceTint: 'from-rose-600/5 to-transparent dark:from-rose-400/5',
    moodNote: 'فضای آرام، نورپردازی نرم و نمایش برجسته نمونه‌کارها',
  },
  gamenet: {
    id: 'gamenet',
    label: 'کبالت مدرن (آبی مهندسی)',
    swatchHex: '#1d4ed8',
    accentText: 'text-blue-700 dark:text-blue-400',
    accentBg: 'bg-blue-700 dark:bg-blue-500',
    accentBgHover: 'hover:bg-blue-800 dark:hover:bg-blue-400',
    accentBorder: 'border-blue-600/35 dark:border-blue-400/40',
    accentSoft: 'bg-blue-50/75 dark:bg-blue-950/30',
    surfaceTint: 'from-blue-700/5 to-transparent dark:from-blue-400/5',
    moodNote: 'ساختار دقیق رزرو ساعتی سیستم، کنسول و خدمات مدرن',
  },
  mechanic: {
    id: 'mechanic',
    label: 'فولادی و صنعتی (سنگین و دقیق)',
    swatchHex: '#334155',
    accentText: 'text-slate-700 dark:text-slate-300',
    accentBg: 'bg-slate-800 dark:bg-teal-500',
    accentBgHover: 'hover:bg-slate-700 dark:hover:bg-teal-400',
    accentBorder: 'border-slate-400/50 dark:border-slate-600',
    accentSoft: 'bg-slate-100/80 dark:bg-slate-800/45',
    surfaceTint: 'from-slate-800/5 to-transparent dark:from-slate-400/5',
    moodNote: 'نمایش مستقیم ظرفیت پذیرش، زمان تقریبی و اطلاعات تماس',
  },
  cafe: {
    id: 'cafe',
    label: 'گرم و طبیعی (زمردی و چوب)',
    swatchHex: '#047857',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    accentBg: 'bg-emerald-800 dark:bg-emerald-500',
    accentBgHover: 'hover:bg-emerald-900 dark:hover:bg-emerald-400',
    accentBorder: 'border-emerald-600/35 dark:border-emerald-400/40',
    accentSoft: 'bg-emerald-50/75 dark:bg-emerald-950/30',
    surfaceTint: 'from-emerald-700/5 to-transparent dark:from-emerald-400/5',
    moodNote: 'معرفی فضا، ساعات پذیرایی و رزرو سریع میز و رویداد',
  },
  clinic: {
    id: 'clinic',
    label: 'پزشکی و آرام (سبزآبی روشن)',
    swatchHex: '#0e7490',
    accentText: 'text-teal-700 dark:text-teal-300',
    accentBg: 'bg-teal-700 dark:bg-teal-500',
    accentBgHover: 'hover:bg-teal-800 dark:hover:bg-teal-400',
    accentBorder: 'border-teal-600/35 dark:border-teal-400/40',
    accentSoft: 'bg-teal-50/80 dark:bg-teal-950/35',
    surfaceTint: 'from-teal-700/5 to-transparent dark:from-teal-400/5',
    moodNote: 'محیط آرام، تمیز و قابل اعتماد برای کلینیک، مطب و مراکز درمانی',
  },
  sports: {
    id: 'sports',
    label: 'ورزشی و پرانرژی (کبالت و گرافیت)',
    swatchHex: '#1d4ed8',
    accentText: 'text-blue-700 dark:text-blue-400',
    accentBg: 'bg-blue-700 dark:bg-blue-500',
    accentBgHover: 'hover:bg-blue-800 dark:hover:bg-blue-400',
    accentBorder: 'border-blue-600/35 dark:border-blue-400/40',
    accentSoft: 'bg-blue-50/80 dark:bg-blue-950/35',
    surfaceTint: 'from-blue-700/5 to-transparent dark:from-blue-400/5',
    moodNote: 'مناسب رزرو سانس سالن، زمین پدل، باشگاه و مربی اختصاصی',
  },
};

export const THEME_STORAGE_KEY = 'keykhalie_theme_mode_v1';

export type ColorMode = 'light' | 'dark';

export function loadInitialTheme(): ColorMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function applyTheme(mode: ColorMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.style.colorScheme = mode;
    const themeColor = mode === 'dark' ? '#0a0f1a' : '#0f766e';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', themeColor);
    }
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors
  }
}
