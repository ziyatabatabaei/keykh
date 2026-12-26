import { MobileNavIconName, ThemePresetId } from '@/src/types/contracts';

/**
 * Shared curated menu icons (used in both Header Menu & Mobile Sticky Bottom Bar)
 * plus subtle category-specific ambient decoration metadata for tenant storefronts.
 */
export const MENU_ICON_OPTIONS: { value: MobileNavIconName; label: string }[] = [
  { value: 'home', label: 'خانه' },
  { value: 'store', label: 'کسب‌وکارها / فروشگاه' },
  { value: 'map-pin', label: 'نقشه / مکان' },
  { value: 'calendar-check', label: 'نوبت‌ها / تقویم' },
  { value: 'search', label: 'جستجو' },
  { value: 'phone', label: 'تماس / تلفن' },
  { value: 'life-buoy', label: 'پشتیبانی / تیکت' },
  { value: 'user', label: 'پروفایل / حساب' },
  { value: 'sparkles', label: 'ویژه / جدید' },
  { value: 'compass', label: 'قطب‌نما / راهنما' },
];

export type AmbientGlyphName =
  | 'gamepad'
  | 'joystick'
  | 'cpu'
  | 'scissors'
  | 'sparkles'
  | 'flower'
  | 'heart'
  | 'wrench'
  | 'car'
  | 'cog'
  | 'coffee'
  | 'cup-soda'
  | 'utensils'
  | 'stethoscope'
  | 'activity'
  | 'shield-plus'
  | 'dumbbell'
  | 'trophy'
  | 'timer'
  | 'calendar'
  | 'clock'
  | 'compass';

export interface CategoryDecorMeta {
  presetId: ThemePresetId;
  actionGlyph: AmbientGlyphName;
  ambientGlyphs: [AmbientGlyphName, AmbientGlyphName, AmbientGlyphName];
  recommendedHex: string;
}

export const CATEGORY_DECOR_MAP: Record<ThemePresetId, CategoryDecorMeta> = {
  gamenet: {
    presetId: 'gamenet',
    actionGlyph: 'gamepad',
    ambientGlyphs: ['gamepad', 'joystick', 'cpu'],
    recommendedHex: '#2563EB',
  },
  barber: {
    presetId: 'barber',
    actionGlyph: 'scissors',
    ambientGlyphs: ['scissors', 'sparkles', 'clock'],
    recommendedHex: '#0F172A',
  },
  beauty: {
    presetId: 'beauty',
    actionGlyph: 'sparkles',
    ambientGlyphs: ['sparkles', 'flower', 'heart'],
    recommendedHex: '#BE185D',
  },
  mechanic: {
    presetId: 'mechanic',
    actionGlyph: 'wrench',
    ambientGlyphs: ['wrench', 'car', 'cog'],
    recommendedHex: '#334155',
  },
  cafe: {
    presetId: 'cafe',
    actionGlyph: 'coffee',
    ambientGlyphs: ['coffee', 'cup-soda', 'utensils'],
    recommendedHex: '#047857',
  },
  clinic: {
    presetId: 'clinic',
    actionGlyph: 'stethoscope',
    ambientGlyphs: ['stethoscope', 'shield-plus', 'activity'],
    recommendedHex: '#0F766E',
  },
  sports: {
    presetId: 'sports',
    actionGlyph: 'dumbbell',
    ambientGlyphs: ['dumbbell', 'trophy', 'timer'],
    recommendedHex: '#1D4ED8',
  },
  neutral: {
    presetId: 'neutral',
    actionGlyph: 'calendar',
    ambientGlyphs: ['calendar', 'clock', 'compass'],
    recommendedHex: '#0F766E',
  },
};

export const SUGGESTED_HEX_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#0F766E', label: 'سبزآبی کی‌خالیه' },
  { hex: '#2563EB', label: 'آبی گیم‌نت و مدرن' },
  { hex: '#0F172A', label: 'گرافیت آرایشگاه' },
  { hex: '#BE185D', label: 'رز سالن زیبایی' },
  { hex: '#047857', label: 'زمردی کافه و سلامت' },
  { hex: '#7C3AED', label: 'بنفش خلاقانه' },
  { hex: '#334155', label: 'فولادی خودرویی' },
  { hex: '#B45309', label: 'کهربایی گرم' },
];

export const HERO_BG_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#FDF2F8', label: 'صورتی ملایم' },
  { hex: '#BE185D', label: 'رز عمیق' },
  { hex: '#0F172A', label: 'سرمه‌ای تیره' },
  { hex: '#EFF6FF', label: 'آبی یخی' },
  { hex: '#064E3B', label: 'سبز یشمی' },
  { hex: '#ECFDF5', label: 'نعنایی روشن' },
  { hex: '#FFFBEB', label: 'کرم گرم' },
  { hex: '#18181B', label: 'ذغالی مدرن' },
  { hex: '#F5F3FF', label: 'یاسی روشن' },
];

export function isValidHexColor(value?: string | null): value is string {
  if (!value) return false;
  return /^#(?:[0-9a-fA-F]{6})$/.test(value.trim());
}

/** Strips URL prefix / `@` and keeps only valid Instagram username characters. */
export function normalizeInstagramHandle(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .split(/[/?#]/)[0]
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._]/g, '');
  if (cleaned.length < 1 || cleaned.length > 30) return null;
  return cleaned;
}

/** WCAG 2.1 relative luminance for `#RRGGBB` colors. */
export function getRelativeLuminance(hex: string): number {
  const clean = hex.trim().replace('#', '');
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(clean.slice(0, 2), 16) || 0);
  const g = toLinear(parseInt(clean.slice(2, 4), 16) || 0);
  const b = toLinear(parseInt(clean.slice(4, 6), 16) || 0);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return 1;
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (bright + 0.05) / (dark + 0.05);
}

/** Computes a readable white/dark text color for any custom `#RRGGBB` brand accent button. */
export function getContrastTextForHex(hex: string): '#FFFFFF' | '#0F172A' {
  if (!isValidHexColor(hex)) return '#FFFFFF';
  const whiteRatio = getContrastRatio('#FFFFFF', hex);
  const darkRatio = getContrastRatio('#0F172A', hex);
  return darkRatio > whiteRatio ? '#0F172A' : '#FFFFFF';
}

export function hexToRgba(hex: string, alpha: number): string {
  if (!isValidHexColor(hex)) return `rgba(15, 118, 110, ${alpha})`;
  const clean = hex.trim().replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveTenantAccentHex(
  accentOverride?: string | null,
  themePresetOverride?: ThemePresetId | null,
  fallbackPreset?: ThemePresetId | null,
): string {
  if (isValidHexColor(accentOverride)) return accentOverride.trim();
  const preset = themePresetOverride ?? fallbackPreset ?? 'neutral';
  return CATEGORY_DECOR_MAP[preset]?.recommendedHex ?? '#0F766E';
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const a = hexA.trim().replace('#', '');
  const b = hexB.trim().replace('#', '');
  const t = Math.max(0, Math.min(1, ratioB));
  const mix = (idx: number) => {
    const va = parseInt(a.slice(idx, idx + 2), 16) || 0;
    const vb = parseInt(b.slice(idx, idx + 2), 16) || 0;
    return Math.round(va + (vb - va) * t)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`.toUpperCase();
}

/**
 * Ensures any tenant brand accent color has crisp WCAG contrast on dark surfaces (#0F172A / #060A13).
 * Near-black/charcoal accents (e.g. barber #0F172A, mechanic #334155) lift to crisp luminous slate,
 * while chromatic brand accents (teal, blue, emerald, rose, amber) lighten cleanly preserving hue.
 */
export function ensureReadableAccentOnDark(
  hex: string,
  darkSurfaceHex = '#0F172A',
  minContrast = 5.2,
): string {
  const safe = isValidHexColor(hex) ? hex.trim().toUpperCase() : '#60A5FA';
  if (getContrastRatio(safe, darkSurfaceHex) >= minContrast) {
    return safe;
  }
  const clean = safe.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  // Near-neutral dark colors (e.g. barber #0F172A, mechanic #334155) lift toward cool luminous slate
  const targetMix = spread <= 40 ? '#CBD5E1' : '#FFFFFF';
  for (let step = 1; step <= 18; step += 1) {
    const candidate = mixHex(safe, targetMix, step * 0.05);
    if (getContrastRatio(candidate, darkSurfaceHex) >= minContrast) {
      return candidate;
    }
  }
  return targetMix;
}

export interface SafeHeroPalette {
  isCustomBg: boolean;
  bgHex?: string;
  isDarkBg: boolean;
  headingColor: string;
  bodyColor: string;
  mutedColor: string;
  iconColor: string;
  dividerColor: string;
  avatarRingColor: string;
  actionLinkColor: string;
  primaryBtn: {
    backgroundColor: string;
    color: string;
    borderColor: string;
  };
  secondaryBtn: {
    backgroundColor: string;
    color: string;
    borderColor: string;
  };
}

/**
 * Resolves WCAG-safe colors for the business profile hero section so custom
 * background colors (e.g., deep pink, navy, pastel rose) and dark mode surfaces
 * never clash with headings, metadata links, or CTA buttons.
 */
export function getSafeHeroPalette(
  heroBgHex: string | null | undefined,
  accentHex: string,
  isDarkMode = false,
): SafeHeroPalette {
  const safeAccent = isValidHexColor(accentHex) ? accentHex.trim() : '#0F766E';
  if (!isValidHexColor(heroBgHex)) {
    const effectiveAccent = isDarkMode ? ensureReadableAccentOnDark(safeAccent) : safeAccent;
    const accentText = getContrastTextForHex(effectiveAccent);
    return {
      isCustomBg: false,
      isDarkBg: isDarkMode,
      headingColor: '',
      bodyColor: '',
      mutedColor: '',
      iconColor: effectiveAccent,
      dividerColor: '',
      avatarRingColor: '',
      actionLinkColor: effectiveAccent,
      primaryBtn: {
        backgroundColor: effectiveAccent,
        color: accentText,
        borderColor: effectiveAccent,
      },
      secondaryBtn: {
        backgroundColor: hexToRgba(effectiveAccent, isDarkMode ? 0.16 : 0.1),
        color: effectiveAccent,
        borderColor: hexToRgba(effectiveAccent, isDarkMode ? 0.48 : 0.42),
      },
    };
  }

  const bg = heroBgHex.trim();
  const isDarkBg = getRelativeLuminance(bg) < 0.42;
  const accentVsBg = getContrastRatio(safeAccent, bg);
  const accentIsReadable = accentVsBg >= 3.0;

  let primaryBg = safeAccent;
  let primaryText: string = getContrastTextForHex(safeAccent);
  let primaryBorder = safeAccent;

  // If the brand button blends into the hero background, flip to crisp white/dark high-contrast fill
  if (!accentIsReadable) {
    if (isDarkBg) {
      primaryBg = '#FFFFFF';
      primaryText = getContrastRatio(safeAccent, '#FFFFFF') >= 4.5 ? safeAccent : '#0F172A';
      primaryBorder = 'rgba(255,255,255,0.9)';
    } else {
      primaryBg = '#0F172A';
      primaryText = '#FFFFFF';
      primaryBorder = '#0F172A';
    }
  } else if (isDarkBg && accentVsBg < 4.5) {
    primaryBorder = 'rgba(255,255,255,0.65)';
  }

  return {
    isCustomBg: true,
    bgHex: bg,
    isDarkBg,
    headingColor: isDarkBg ? '#FFFFFF' : '#0F172A',
    bodyColor: isDarkBg ? 'rgba(255,255,255,0.92)' : '#1E293B',
    mutedColor: isDarkBg ? 'rgba(255,255,255,0.82)' : '#334155',
    iconColor: isDarkBg ? '#FFFFFF' : accentIsReadable ? safeAccent : '#0F172A',
    dividerColor: isDarkBg ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.18)',
    avatarRingColor: bg,
    actionLinkColor: isDarkBg ? '#FFFFFF' : accentIsReadable ? safeAccent : '#0F172A',
    primaryBtn: {
      backgroundColor: primaryBg,
      color: primaryText,
      borderColor: primaryBorder,
    },
    secondaryBtn: isDarkBg
      ? {
          backgroundColor: 'rgba(255,255,255,0.16)',
          color: '#FFFFFF',
          borderColor: 'rgba(255,255,255,0.42)',
        }
      : {
          backgroundColor: 'rgba(255,255,255,0.88)',
          color: getContrastRatio(safeAccent, '#FFFFFF') >= 4.5 ? safeAccent : '#0F172A',
          borderColor: hexToRgba(accentIsReadable ? safeAccent : '#0F172A', 0.35),
        },
  };
}
