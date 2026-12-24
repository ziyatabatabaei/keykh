import { BusinessCategory } from '@/src/types/contracts';

export interface CategoryTerms {
  /** Short singular noun used in phrases: "نوبت" | "رزرو" | "پذیرش" */
  noun: string;
  /** Plural noun: "نوبت‌ها" | "رزروها" | "پذیرش‌ها" */
  nounPlural: string;
  /** Whether this business uses table/seating reservation terminology */
  isReservationBusiness: boolean;
  /** Whether this business is a cafe/restaurant with graphical seating support */
  isCafeOrRestaurant: boolean;
  /** Booking panel title / verb e.g. "رزرو میز" or "رزرو نوبت اصلاح" */
  bookingVerb: string;
  /** Primary hero button CTA */
  quickCta: string;
  /** Confirm button when logged in */
  submitLabel: string;
  /** Confirm button when guest */
  loginSubmitLabel: string;
  /** Confirmation heading */
  confirmedTitle: string;
  /** Register another button */
  bookAnotherLabel: string;
  /** Service label heading e.g. "میز و فضا" or "خدمت" */
  serviceLabel: string;
  /** Login note under booking button */
  loginHint: string;
  /** Empty review hint */
  afterBookingReviewHint: string;
  /** Eligible review label */
  requireBookingForReview: string;
  /** Monthly quota warning */
  monthlyQuotaLabel: string;
  /** Step interval label in manager panel */
  slotIntervalLabel: string;
  /** Buffer label in manager panel */
  bufferLabel: string;
  /** Resource picker label */
  resourcePickerLabel: string;
}

export function isCafeCategory(category?: Pick<BusinessCategory, 'themePreset' | 'slug' | 'name'>): boolean {
  if (!category) return false;
  if (category.themePreset === 'cafe') return true;
  const slug = (category.slug ?? '').toLowerCase();
  const name = category.name ?? '';
  return (
    slug.includes('cafe') ||
    slug.includes('coffee') ||
    slug.includes('restaurant') ||
    name.includes('کافه') ||
    name.includes('رستوران') ||
    name.includes('کافی')
  );
}

export function getCategoryTerms(
  category?: Pick<
    BusinessCategory,
    'themePreset' | 'slug' | 'name' | 'bookingNoun' | 'bookingVerb' | 'serviceLabel'
  >,
): CategoryTerms {
  const isCafe = isCafeCategory(category);
  const preset = category?.themePreset;
  const customNoun = category?.bookingNoun?.trim();

  const noun =
    customNoun ||
    (isCafe
      ? 'رزرو'
      : preset === 'gamenet'
        ? 'رزرو'
        : preset === 'mechanic'
          ? 'پذیرش'
          : 'نوبت');

  const isReservationBusiness = noun === 'رزرو' || isCafe || preset === 'gamenet';
  const nounPlural =
    noun === 'رزرو' ? 'رزروها' : noun === 'پذیرش' ? 'پذیرش‌ها' : 'نوبت‌ها';

  const serviceLabel = category?.serviceLabel?.trim() || (isCafe ? 'میز و فضا' : 'خدمات');
  const bookingVerb =
    category?.bookingVerb?.trim() || (isCafe ? 'رزرو میز' : `رزرو ${noun}`);

  return {
    noun,
    nounPlural,
    isReservationBusiness,
    isCafeOrRestaurant: isCafe,
    bookingVerb,
    quickCta: isCafe ? 'رزرو سریع میز' : `رزرو سریع ${noun}`,
    submitLabel: isCafe ? 'ثبت نهایی رزرو میز' : `ثبت نهایی ${noun}`,
    loginSubmitLabel: isCafe ? 'ورود و ثبت رزرو میز' : `ورود و ثبت نهایی ${noun}`,
    confirmedTitle: `${noun} شما ثبت شد`,
    bookAnotherLabel: `ثبت ${noun} دیگر`,
    serviceLabel,
    loginHint: `مشاهده پروفایل آزاد است؛ برای ثبت ${noun} باید وارد حساب شوید.`,
    afterBookingReviewHint: `هنوز نظری ثبت نشده است. پس از حداقل یک ${noun} می‌توانید تجربه خود را ثبت کنید.`,
    requireBookingForReview: `ثبت نظر برای مشتریانی فعال است که حداقل یک بار از این مجموعه ${noun} گرفته باشند.`,
    monthlyQuotaLabel: `ظرفیت ${noun} ماهانه این کسب‌وکار در پلن فعلی تکمیل شده است.`,
    slotIntervalLabel: `گام ${noun}:`,
    bufferLabel: `بافر بین ${nounPlural}:`,
    resourcePickerLabel: isCafe
      ? 'انتخاب میز (فضای بسته یا باز)'
      : 'انتخاب متخصص / منبع رزرو (اختیاری)',
  };
}
