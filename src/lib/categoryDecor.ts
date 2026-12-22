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

export function isValidHexColor(value?: string | null): value is string {
  if (!value) return false;
  return /^#(?:[0-9a-fA-F]{6})$/.test(value.trim());
}

/** Computes a readable white/dark text color for any custom `#RRGGBB` brand accent button. */
export function getContrastTextForHex(hex: string): '#FFFFFF' | '#0F172A' {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}
