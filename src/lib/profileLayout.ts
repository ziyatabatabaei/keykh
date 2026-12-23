import { ProfileSectionKey, TenantVisibleSections } from '@/src/types/contracts';

export const DEFAULT_PROFILE_SECTION_ORDER: ProfileSectionKey[] = [
  'services',
  'gallery',
  'hours',
  'reviews',
];

export interface ProfileSectionMeta {
  key: ProfileSectionKey;
  label: string;
  hint: string;
  visibilityKey?: keyof TenantVisibleSections;
  requiresProFeature?: boolean;
}

export const PROFILE_SECTION_META: Record<ProfileSectionKey, ProfileSectionMeta> = {
  services: {
    key: 'services',
    label: 'فهرست خدمات و تعرفه',
    hint: 'بخش اصلی انتخاب خدمت برای رزرو نوبت',
  },
  gallery: {
    key: 'gallery',
    label: 'نمونه‌کارها و گالری تصاویر',
    hint: 'عکس‌های فضای کار یا نمونه کارهای انجام‌شده',
    visibilityKey: 'showGallery',
    requiresProFeature: true,
  },
  hours: {
    key: 'hours',
    label: 'ساعات کاری هفتگی',
    hint: 'زمان باز و بسته بودن در هر روز هفته',
    visibilityKey: 'showHours',
  },
  reviews: {
    key: 'reviews',
    label: 'امتیاز و نظرات مشتریان',
    hint: 'نظرات تاییدشده مشتریانی که نوبتشان تکمیل شده است',
  },
};

const VALID_KEYS = new Set<ProfileSectionKey>(DEFAULT_PROFILE_SECTION_ORDER);

/**
 * Strictly validates and completes a tenant's profileSectionOrder against the allowlist,
 * stripping unknown keys and appending any missing sections in default order.
 */
export function normalizeProfileSectionOrder(raw?: readonly string[] | null): ProfileSectionKey[] {
  const result: ProfileSectionKey[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && VALID_KEYS.has(item as ProfileSectionKey)) {
        const key = item as ProfileSectionKey;
        if (!result.includes(key)) {
          result.push(key);
        }
      }
    }
  }
  for (const fallback of DEFAULT_PROFILE_SECTION_ORDER) {
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }
  return result;
}
