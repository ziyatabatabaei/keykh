import { SiteThemePaletteConfig, ThemePresetId } from '@/src/types/contracts';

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

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(value?: string): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return hexA;
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    r1 + (r2 - r1) * w,
    g1 + (g2 - g1) * w,
    b1 + (b2 - b1) * w,
  );
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return 1;
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function buildLightScale(baseHex: string): Record<string, string> {
  return {
    '50': mixHex(baseHex, '#ffffff', 0.92),
    '100': mixHex(baseHex, '#ffffff', 0.84),
    '200': mixHex(baseHex, '#ffffff', 0.68),
    '300': mixHex(baseHex, '#ffffff', 0.48),
    '400': mixHex(baseHex, '#ffffff', 0.24),
    '500': mixHex(baseHex, '#ffffff', 0.08),
    '600': mixHex(baseHex, '#000000', 0.04),
    '700': baseHex,
    '800': mixHex(baseHex, '#000000', 0.2),
    '900': mixHex(baseHex, '#000000', 0.36),
    '950': mixHex(baseHex, '#000000', 0.62),
  };
}

function buildDarkScale(baseHex: string): Record<string, string> {
  return {
    '50': mixHex(baseHex, '#ffffff', 0.86),
    '100': mixHex(baseHex, '#ffffff', 0.72),
    '200': mixHex(baseHex, '#ffffff', 0.56),
    '300': mixHex(baseHex, '#ffffff', 0.38),
    '400': mixHex(baseHex, '#ffffff', 0.18),
    '500': baseHex,
    '600': mixHex(baseHex, '#000000', 0.16),
    '700': mixHex(baseHex, '#000000', 0.32),
    '800': mixHex(baseHex, '#000000', 0.48),
    '900': mixHex(baseHex, '#000000', 0.62),
    '950': mixHex(baseHex, '#000000', 0.78),
  };
}

const PALETTE_STYLE_TAG_ID = 'kk-custom-palette-vars';

export function applySitePalette(
  palette?: SiteThemePaletteConfig,
  mode?: ColorMode,
): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(PALETTE_STYLE_TAG_ID);
  if (
    !palette ||
    !isValidHexColor(palette.lightPrimary) ||
    !isValidHexColor(palette.lightBackground) ||
    !isValidHexColor(palette.lightSurface) ||
    !isValidHexColor(palette.lightText) ||
    !isValidHexColor(palette.darkPrimary) ||
    !isValidHexColor(palette.darkBackground) ||
    !isValidHexColor(palette.darkSurface) ||
    !isValidHexColor(palette.darkText)
  ) {
    existing?.remove();
    return;
  }

  const lightScale = buildLightScale(palette.lightPrimary);
  const darkScale = buildDarkScale(palette.darkPrimary);
  const lightMuted = mixHex(palette.lightSurface, palette.lightBackground, 0.52);
  const darkMuted = mixHex(palette.darkSurface, '#ffffff', 0.05);

  const scaleCss = (scale: Record<string, string>) =>
    Object.entries(scale)
      .map(([stop, hex]) => `  --color-teal-${stop}: ${hex};`)
      .join('\n');

  const cssText = `:root {
  --kk-bg-light: ${palette.lightBackground};
  --kk-surface-light: ${palette.lightSurface};
  --kk-surface-muted-light: ${lightMuted};
  --kk-bg-dark: ${palette.darkBackground};
  --kk-surface-dark: ${palette.darkSurface};
  --kk-surface-muted-dark: ${darkMuted};
${scaleCss(lightScale)}
}
body {
  color: ${palette.lightText};
}
html.dark {
${scaleCss(darkScale)}
}
html.dark body {
  color: ${palette.darkText};
}`;

  const tag =
    (existing as HTMLStyleElement | null) || document.createElement('style');
  tag.id = PALETTE_STYLE_TAG_ID;
  tag.textContent = cssText;
  if (!existing) {
    document.head.appendChild(tag);
  }

  if (mode) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        mode === 'dark' ? palette.darkBackground : palette.lightPrimary,
      );
    }
  }
}

const SCOPED_BRAND_STYLE_TAG_ID = 'kk-scoped-brand-accent';

/**
 * Ensures a business corporate color stays WCAG AA legible against light (#FFFFFF)
 * or dark (#0F172A) surfaces before generating a 10-shade tonal scale.
 */
export function ensureReadableAccentForMode(rawHex: string, mode: ColorMode): string {
  const fallback = mode === 'dark' ? '#3b82f6' : '#0f766e';
  if (!isValidHexColor(rawHex)) return fallback;
  let candidate = rawHex.trim();
  const bg = mode === 'dark' ? '#0f172a' : '#ffffff';
  for (let i = 0; i < 10 && getContrastRatio(candidate, bg) < 4.5; i++) {
    candidate = mixHex(candidate, mode === 'dark' ? '#ffffff' : '#000000', 0.12);
  }
  return candidate;
}

/**
 * Dynamically scopes the active business's corporate brand color onto `--color-teal-*`
 * so header, drawer, mobile bottom bar, floating support, sidebar, tabs, and badges
 * all reflect that business's identity while inside its public page or Manager Panel.
 * Passing `null`/`undefined` removes the override immediately and restores KeyKhalie's default palette.
 */
export function applyScopedBrandAccent(
  accentHex?: string | null,
  mode: ColorMode = 'light',
): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(SCOPED_BRAND_STYLE_TAG_ID);
  if (!accentHex || !isValidHexColor(accentHex)) {
    existing?.remove();
    return;
  }

  const lightPrimary = ensureReadableAccentForMode(accentHex, 'light');
  const darkPrimary = ensureReadableAccentForMode(accentHex, 'dark');
  const lightScale = buildLightScale(lightPrimary);
  const darkScale = buildDarkScale(darkPrimary);

  const scaleCss = (scale: Record<string, string>) =>
    Object.entries(scale)
      .map(([stop, hex]) => `  --color-teal-${stop}: ${hex};`)
      .join('\n');

  const cssText = `:root {
${scaleCss(lightScale)}
}
html.dark {
${scaleCss(darkScale)}
}`;

  const tag =
    (existing as HTMLStyleElement | null) || document.createElement('style');
  tag.id = SCOPED_BRAND_STYLE_TAG_ID;
  tag.textContent = cssText;
  if (!existing) {
    document.head.appendChild(tag);
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', mode === 'dark' ? '#0a0f1a' : lightPrimary);
  }
}

export function loadInitialTheme(): ColorMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function applyTheme(
  mode: ColorMode,
  palette?: SiteThemePaletteConfig,
): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.style.colorScheme = mode;
    const themeColor =
      mode === 'dark'
        ? palette && isValidHexColor(palette.darkBackground)
          ? palette.darkBackground
          : '#0a0f1a'
        : palette && isValidHexColor(palette.lightPrimary)
          ? palette.lightPrimary
          : '#0f766e';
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
