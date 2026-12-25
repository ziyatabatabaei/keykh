import { BusinessCategory, ResourceKind } from '@/src/types/contracts';

export type ResourceVertical =
  | 'cafe'
  | 'gamenet'
  | 'barber_beauty'
  | 'mechanic'
  | 'clinic'
  | 'sports_coworking'
  | 'general';

export interface VerticalResourceConfig {
  vertical: ResourceVertical;
  managerTitle: string;
  managerSubtitle: string;
  tabLabel: string;
  addButtonLabel: string;
  emptyText: string;
  nameLabel: string;
  namePlaceholder: string;
  codeLabel: string;
  codePlaceholder: string;
  specialtyLabel: string;
  specialtyPlaceholder: string;
  capacityLabel: string;
  capacityHelper: string;
  defaultKind: ResourceKind;
  kindOptions: { value: ResourceKind; label: string }[];
  amenityLabel: string;
  amenityPresets: string[];
  supportsDedicatedPricing: boolean;
  supportsSeats: boolean;
  seatsLabel: string;
  descriptionPlaceholder: string;
  quickPresets: { label: string; kind: ResourceKind; specialty: string; codePrefix: string; amenities: string[] }[];
}

export interface CategoryTerms {
  /** Short singular noun used in phrases: "نوبت" | "رزرو" | "پذیرش" */
  noun: string;
  /** Plural noun: "نوبت‌ها" | "رزروها" | "پذیرش‌ها" */
  nounPlural: string;
  /** Whether this business uses table/seating reservation terminology */
  isReservationBusiness: boolean;
  /** Whether this business is a cafe/restaurant with graphical seating support */
  isCafeOrRestaurant: boolean;
  /** Whether this business is a gamenet / gaming center */
  isGameNet: boolean;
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
  /** Singular item name e.g. "میز", "ایستگاه / کنسول", "خدمت" */
  itemSingular: string;
  /** Manager button label e.g. "افزودن میز", "افزودن کنسول / سیستم", "افزودن خدمت" */
  addItemLabel: string;
  /** Manager form edit heading */
  editItemLabel: string;
  /** Manager tab/section heading */
  manageItemsTitle: string;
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
  /** Detected vertical driving specialized space/resource management UI */
  vertical: ResourceVertical;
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

export function isGameNetCategory(category?: Pick<BusinessCategory, 'themePreset' | 'slug' | 'name'>): boolean {
  if (!category) return false;
  if (category.themePreset === 'gamenet') return true;
  const slug = (category.slug ?? '').toLowerCase();
  const name = category.name ?? '';
  return (
    slug.includes('gamenet') ||
    slug.includes('game') ||
    name.includes('گیم‌نت') ||
    name.includes('گیم نت') ||
    name.includes('مرکز بازی')
  );
}

export function detectResourceVertical(
  category?: Pick<BusinessCategory, 'themePreset' | 'slug' | 'name'>,
): ResourceVertical {
  if (isCafeCategory(category)) return 'cafe';
  if (isGameNetCategory(category)) return 'gamenet';
  const preset = category?.themePreset;
  const slug = (category?.slug ?? '').toLowerCase();
  const name = category?.name ?? '';

  if (
    preset === 'mechanic' ||
    slug.includes('mechanic') ||
    slug.includes('auto') ||
    slug.includes('car') ||
    slug.includes('repair') ||
    name.includes('تعمیر') ||
    name.includes('مکانیک') ||
    name.includes('خودرو') ||
    name.includes('کارواش') ||
    name.includes('اتوسرویس')
  ) {
    return 'mechanic';
  }

  if (
    preset === 'clinic' ||
    slug.includes('clinic') ||
    slug.includes('medical') ||
    slug.includes('doctor') ||
    slug.includes('dental') ||
    slug.includes('physio') ||
    name.includes('کلینیک') ||
    name.includes('مطب') ||
    name.includes('دندان') ||
    name.includes('پزشک') ||
    name.includes('درمان') ||
    name.includes('فیزیو') ||
    name.includes('روان')
  ) {
    return 'clinic';
  }

  if (
    preset === 'sports' ||
    slug.includes('sport') ||
    slug.includes('gym') ||
    slug.includes('padel') ||
    slug.includes('cowork') ||
    slug.includes('studio') ||
    slug.includes('space') ||
    name.includes('باشگاه') ||
    name.includes('ورزش') ||
    name.includes('پدل') ||
    name.includes('فوتسال') ||
    name.includes('استخر') ||
    name.includes('کوورک') ||
    name.includes('فضای کار') ||
    name.includes('استودیو')
  ) {
    return 'sports_coworking';
  }

  if (
    preset === 'barber' ||
    preset === 'beauty' ||
    slug.includes('barber') ||
    slug.includes('beauty') ||
    slug.includes('salon') ||
    name.includes('آرایش') ||
    name.includes('پیرایش') ||
    name.includes('زیبایی') ||
    name.includes('سالن') ||
    name.includes('ناخن')
  ) {
    return 'barber_beauty';
  }

  return 'general';
}

export function getVerticalResourceConfig(vertical: ResourceVertical): VerticalResourceConfig {
  switch (vertical) {
    case 'barber_beauty':
      return {
        vertical,
        managerTitle: 'مدیریت متخصص‌ها، صندلی‌ها و کابین‌ها',
        managerSubtitle:
          'هر متخصص، صندلی اصلاح یا کابین زیبایی را با تخصص، کد اختصاصی، خدمات مجاز، امکانات و قوانین بیعانه ثبت کنید.',
        tabLabel: 'متخصص‌ها و صندلی‌ها',
        addButtonLabel: 'افزودن متخصص / کابین',
        emptyText: 'هنوز متخصص یا صندلی ثبت نشده است؛ نوبت‌ها روی ظرفیت عمومی (۱ نفر همزمان) قرار می‌گیرند.',
        nameLabel: 'نام متخصص یا کابین',
        namePlaceholder: 'مثلاً رادین کریمی یا کابین VIP',
        codeLabel: 'کد صندلی / کابین',
        codePlaceholder: 'مثلاً B1 یا CAB-2',
        specialtyLabel: 'تخصص / مهارت اصلی',
        specialtyPlaceholder: 'مثلاً مستر فید، رنگ و لایت، فیشیال پوست',
        capacityLabel: 'ظرفیت همزمان',
        capacityHelper: 'برای متخصص یا صندلی تکی ۱ بگذارید؛ برای کابین گروهی بیشتر.',
        defaultKind: 'staff',
        kindOptions: [
          { value: 'staff', label: 'متخصص / استایلیست' },
          { value: 'room', label: 'کابین / اتاق خصوصی' },
          { value: 'bay', label: 'صندلی / ایستگاه کار' },
          { value: 'system', label: 'دستگاه زیبایی / لیزر' },
        ],
        amenityLabel: 'ویژگی‌ها و امکانات (اختیاری)',
        amenityPresets: ['اتاق VIP', 'ابزار استریل', 'مشاوره قبل کار', 'نور استاندارد', 'صندلی کودک', 'پذیرایی رایگان', 'نوبت خصوصی'],
        supportsDedicatedPricing: false,
        supportsSeats: false,
        seatsLabel: 'ظرفیت نفر',
        descriptionPlaceholder: 'مثلاً سابقه ۶ ساله در فید کلاسیک و اصلاح داماد...',
        quickPresets: [
          { label: 'صندلی اصلاح', kind: 'staff', specialty: 'اصلاح و استایل', codePrefix: 'CH', amenities: ['ابزار استریل'] },
          { label: 'کابین پوست / VIP', kind: 'room', specialty: 'فیشیال و مراقبت پوست', codePrefix: 'CAB', amenities: ['اتاق VIP', 'نوبت خصوصی'] },
        ],
      };
    case 'mechanic':
      return {
        vertical,
        managerTitle: 'مدیریت جایگاه‌ها، جک‌ها و لاین‌های پذیرش',
        managerSubtitle:
          'لاین‌های سرویس، جک‌های هیدرولیک و ایستگاه‌های دیاگ را همراه با تخصص فنی، ظرفیت خودرو و سرویس‌های مجاز مدیریت کنید.',
        tabLabel: 'جایگاه‌های پذیرش',
        addButtonLabel: 'افزودن جایگاه / لاین',
        emptyText: 'هنوز جایگاه پذیرش ثبت نشده است؛ پذیرش خودرو روی ظرفیت عمومی انجام می‌شود.',
        nameLabel: 'نام جایگاه یا متخصص فنی',
        namePlaceholder: 'مثلاً جایگاه ۱ (دیاگ و برق)',
        codeLabel: 'کد لاین / جک',
        codePlaceholder: 'مثلاً BAY-1',
        specialtyLabel: 'کاربری / تخصص فنی',
        specialtyPlaceholder: 'مثلاً دیاگ و برق، تعویض روغن، جلوبندی و ترمز',
        capacityLabel: 'ظرفیت همزمان خودرو',
        capacityHelper: 'تعداد خودرویی که همزمان در این جایگاه پذیرش می‌شوند.',
        defaultKind: 'bay',
        kindOptions: [
          { value: 'bay', label: 'جایگاه / جک سرویس' },
          { value: 'staff', label: 'استادکار / متخصص فنی' },
          { value: 'system', label: 'دستگاه دیاگ / بالانس' },
          { value: 'room', label: 'اتاق رنگ / دیتیلینگ' },
        ],
        amenityLabel: 'تجهیزات و امکانات جایگاه (اختیاری)',
        amenityPresets: ['جک هیدرولیک', 'دستگاه دیاگ', 'بالانس کامپیوتری', 'تنظیم فرمان لیزری', 'پارکینگ شبانه', 'سالن انتظار', 'کارواش پس از سرویس'],
        supportsDedicatedPricing: false,
        supportsSeats: false,
        seatsLabel: 'ظرفیت',
        descriptionPlaceholder: 'مثلاً مناسب خودروهای داخلی، چینی و وارداتی...',
        quickPresets: [
          { label: 'جایگاه دیاگ', kind: 'bay', specialty: 'دیاگ و برق خودرو', codePrefix: 'DIAG', amenities: ['دستگاه دیاگ'] },
          { label: 'لاین جک و سرویس', kind: 'bay', specialty: 'سرویس دوره‌ای و جلوبندی', codePrefix: 'BAY', amenities: ['جک هیدرولیک'] },
        ],
      };
    case 'clinic':
      return {
        vertical,
        managerTitle: 'مدیریت پزشکان، مشاوران و اتاق‌های معاینه',
        managerSubtitle:
          'پزشکان، درمانگران و اتاق‌های معاینه را با حوزه تخصص، خدمات قابل ارائه، امکانات و قوانین لغو نوبت تنظیم کنید.',
        tabLabel: 'پزشکان و اتاق‌ها',
        addButtonLabel: 'افزودن پزشک / اتاق',
        emptyText: 'هنوز پزشک یا اتاق معاینه‌ای تعریف نشده است.',
        nameLabel: 'نام پزشک، درمانگر یا اتاق',
        namePlaceholder: 'مثلاً دکتر مریم حسینی یا اتاق ۲',
        codeLabel: 'شماره اتاق / طبقه',
        codePlaceholder: 'مثلاً RM-201',
        specialtyLabel: 'تخصص / حوزه درمان',
        specialtyPlaceholder: 'مثلاً دندانپزشکی زیبایی، پوست و مو، فیزیوتراپی',
        capacityLabel: 'ظرفیت همزمان پذیرش',
        capacityHelper: 'معمولاً ۱ برای ویزیت اختصاصی.',
        defaultKind: 'staff',
        kindOptions: [
          { value: 'staff', label: 'پزشک / مشاور' },
          { value: 'room', label: 'اتاق معاینه / مشاوره' },
          { value: 'system', label: 'دستگاه درمانی / تصویربرداری' },
        ],
        amenityLabel: 'امکانات و شرایط پذیرش (اختیاری)',
        amenityPresets: ['پذیرش بیمه تکمیلی', 'اتاق ایزوله', 'مشاوره آنلاین', 'دستگاه دیجیتال', 'دسترسی ویلچر', 'نوبت اورژانسی'],
        supportsDedicatedPricing: false,
        supportsSeats: false,
        seatsLabel: 'ظرفیت نفر',
        descriptionPlaceholder: 'مثلاً نظام پزشکی معتبر، معاینه اولیه با پرونده الکترونیک...',
        quickPresets: [
          { label: 'اتاق معاینه', kind: 'room', specialty: 'ویزیت و معاینه عمومی', codePrefix: 'RM', amenities: ['اتاق ایزوله'] },
          { label: 'پزشک متخصص', kind: 'staff', specialty: 'مشاوره تخصصی', codePrefix: 'DR', amenities: ['مشاوره آنلاین'] },
        ],
      };
    case 'sports_coworking':
      return {
        vertical,
        managerTitle: 'مدیریت زمین‌ها، سالن‌ها و فضاهای کار اشتراکی',
        managerSubtitle:
          'زمین‌های ورزشی، میزهای کار اشتراکی، اتاق‌های جلسه و مربیان را با ظرفیت نفر، قیمت اختصاصی و تجهیزات تعریف کنید.',
        tabLabel: 'فضاها و زمین‌ها',
        addButtonLabel: 'افزودن فضا / زمین',
        emptyText: 'هنوز فضا، زمین یا میزی ثبت نشده است.',
        nameLabel: 'نام زمین، اتاق یا میز کار',
        namePlaceholder: 'مثلاً زمین پدل ۱ یا اتاق جلسه شیشه‌ای',
        codeLabel: 'کد فضا / شماره',
        codePlaceholder: 'مثلاً C1 یا DESK-A',
        specialtyLabel: 'نوع فضا / کاربری',
        specialtyPlaceholder: 'مثلاً پدل روباز، کار اشتراکی آرام، اتاق ارائه ۱۰ نفره',
        capacityLabel: 'تعداد رزرو همزمان',
        capacityHelper: 'برای زمین/اتاق اختصاصی ۱ و برای میز اشتراکی تعداد صندلی آزاد.',
        defaultKind: 'room',
        kindOptions: [
          { value: 'room', label: 'اتاق جلسه / سالن' },
          { value: 'table', label: 'میز کار اشتراکی / صندلی' },
          { value: 'bay', label: 'زمین / کورت ورزشی' },
          { value: 'staff', label: 'مربی / منتور' },
        ],
        amenityLabel: 'امکانات و تجهیزات فضا (اختیاری)',
        amenityPresets: ['نورپردازی شبانه', 'وای‌فای پرسرعت', 'تخته وایت‌برد', 'ویدئو پروژکتور', 'رختکن و دوش', 'پارکینگ', 'پریز برق اختصاصی', 'کافی‌بار'],
        supportsDedicatedPricing: true,
        supportsSeats: true,
        seatsLabel: 'ظرفیت نفرات فضا',
        descriptionPlaceholder: 'مثلاً کفپوش استاندارد، مناسب تمرین و مسابقه دوستانه...',
        quickPresets: [
          { label: 'اتاق جلسه', kind: 'room', specialty: 'جلسه و کار تیمی', codePrefix: 'MTG', amenities: ['وای‌فای پرسرعت', 'تخته وایت‌برد'] },
          { label: 'زمین / کورت', kind: 'bay', specialty: 'سانس ورزشی اختصاصی', codePrefix: 'CRT', amenities: ['نورپردازی شبانه', 'رختکن و دوش'] },
        ],
      };
    default:
      return {
        vertical: 'general',
        managerTitle: 'مدیریت متخصص‌ها، فضاها و پرسنل',
        managerSubtitle:
          'متخصصان، اتاق‌ها یا جایگاه‌های رزرو را با تخصص، ظرفیت همزمان، خدمات مجاز و قوانین لغو تعریف کنید.',
        tabLabel: 'متخصص‌ها و فضاها',
        addButtonLabel: 'افزودن متخصص / فضا',
        emptyText: 'هنوز متخصص یا فضای مستقلی ثبت نشده و ظرفیت عمومی (۱ نفر همزمان) فعال است.',
        nameLabel: 'نام متخصص، اتاق یا جایگاه',
        namePlaceholder: 'مثلاً اتاق مشاوره ۱ یا کارشناس ارشد',
        codeLabel: 'کد کوتاه (اختیاری)',
        codePlaceholder: 'مثلاً R1 یا S1',
        specialtyLabel: 'تخصص / کاربری (اختیاری)',
        specialtyPlaceholder: 'مثلاً مشاوره تخصصی یا کاربری اصلی فضا',
        capacityLabel: 'ظرفیت همزمان',
        capacityHelper: 'تعداد رزروی که همزمان روی این متخصص یا فضا پذیرش می‌شود.',
        defaultKind: 'staff',
        kindOptions: [
          { value: 'staff', label: 'متخصص / پرسنل' },
          { value: 'room', label: 'اتاق / کابین' },
          { value: 'bay', label: 'جایگاه پذیرش / سرویس' },
          { value: 'system', label: 'دستگاه / سیستم' },
          { value: 'table', label: 'میز / سالن' },
        ],
        amenityLabel: 'امکانات و ویژگی‌ها (اختیاری)',
        amenityPresets: ['فضای VIP', 'پریز برق', 'وای‌فای', 'پارکینگ', 'دسترسی آسان', 'مشاوره اولیه'],
        supportsDedicatedPricing: false,
        supportsSeats: false,
        seatsLabel: 'تعداد نفر',
        descriptionPlaceholder: 'توضیح کوتاه برای نمایش هنگام انتخاب توسط مشتری...',
        quickPresets: [],
      };
  }
}

export function getCategoryTerms(
  category?: Pick<
    BusinessCategory,
    'themePreset' | 'slug' | 'name' | 'bookingNoun' | 'bookingVerb' | 'serviceLabel'
  >,
): CategoryTerms {
  const isCafe = isCafeCategory(category);
  const isGameNet = isGameNetCategory(category);
  const preset = category?.themePreset;
  const customNoun = category?.bookingNoun?.trim();

  const noun =
    customNoun ||
    (isCafe
      ? 'رزرو'
      : isGameNet
        ? 'رزرو'
        : preset === 'mechanic'
          ? 'پذیرش'
          : 'نوبت');

  const isReservationBusiness = noun === 'رزرو' || isCafe || isGameNet;
  const nounPlural =
    noun === 'رزرو' ? 'رزروها' : noun === 'پذیرش' ? 'پذیرش‌ها' : 'نوبت‌ها';

  const serviceLabel =
    category?.serviceLabel?.trim() ||
    (isCafe ? 'فضا و میز' : isGameNet ? 'سیستم و کنسول' : 'خدمات');
  const bookingVerb =
    category?.bookingVerb?.trim() ||
    (isCafe ? 'رزرو میز' : isGameNet ? 'رزرو سیستم و کنسول' : `رزرو ${noun}`);

  const itemSingular = isCafe
    ? 'میز'
    : isGameNet
      ? 'کنسول / سیستم'
      : preset === 'mechanic'
        ? 'سرویس فنی'
        : 'خدمت';

  const addItemLabel = isCafe
    ? 'افزودن میز جدید'
    : isGameNet
      ? 'افزودن کنسول / سیستم جدید'
      : preset === 'mechanic'
        ? 'افزودن سرویس جدید'
        : 'افزودن خدمت جدید';

  const editItemLabel = isCafe
    ? 'ویرایش اطلاعات میز'
    : isGameNet
      ? 'ویرایش کنسول / سیستم'
      : preset === 'mechanic'
        ? 'ویرایش سرویس فنی'
        : 'ویرایش خدمت انتخاب‌شده';

  const manageItemsTitle = isCafe
    ? 'مدیریت فضا و میزها'
    : isGameNet
      ? 'مدیریت کنسول‌ها، PC و پکیج‌ها'
      : preset === 'mechanic'
        ? 'مدیریت سرویس‌های فنی'
        : 'مدیریت خدمات';

  return {
    noun,
    nounPlural,
    isReservationBusiness,
    isCafeOrRestaurant: isCafe,
    isGameNet,
    bookingVerb,
    quickCta: isCafe
      ? 'رزرو سریع میز'
      : isGameNet
        ? 'رزرو سریع سیستم'
        : noun === 'رزرو'
          ? preset === 'sports'
            ? 'رزرو سریع سانس'
            : 'رزرو سریع آنلاین'
          : `رزرو سریع ${noun}`,
    submitLabel: isCafe ? 'ثبت نهایی رزرو میز' : isGameNet ? 'ثبت نهایی رزرو بازی' : `ثبت نهایی ${noun}`,
    loginSubmitLabel: isCafe ? 'ورود و ثبت رزرو میز' : isGameNet ? 'ورود و ثبت رزرو بازی' : `ورود و ثبت نهایی ${noun}`,
    confirmedTitle: `${noun} شما ثبت شد`,
    bookAnotherLabel: `ثبت ${noun} دیگر`,
    serviceLabel,
    itemSingular,
    addItemLabel,
    editItemLabel,
    manageItemsTitle,
    loginHint: `مشاهده پروفایل آزاد است؛ برای ثبت ${noun} باید وارد حساب شوید.`,
    afterBookingReviewHint: `هنوز نظری ثبت نشده است. پس از حداقل یک ${noun} می‌توانید تجربه خود را ثبت کنید.`,
    requireBookingForReview: `ثبت نظر برای مشتریانی فعال است که حداقل یک بار از این مجموعه ${noun} گرفته باشند.`,
    monthlyQuotaLabel: `ظرفیت ${noun} ماهانه این کسب‌وکار در پلن فعلی تکمیل شده است.`,
    slotIntervalLabel: `گام ${noun}:`,
    bufferLabel: `بافر بین ${nounPlural}:`,
    resourcePickerLabel: isCafe
      ? 'انتخاب میز (فضای بسته یا باز)'
      : isGameNet
        ? 'انتخاب کنسول / سیستم بازی'
        : preset === 'mechanic'
          ? 'انتخاب جایگاه پذیرش'
          : preset === 'clinic'
            ? 'انتخاب پزشک یا اتاق معاینه (اختیاری)'
            : preset === 'sports'
              ? 'انتخاب زمین، سالن یا مربی'
              : 'انتخاب متخصص یا فضا (اختیاری)',
    vertical: detectResourceVertical(category),
  };
}

export interface ComputedResourcePrice {
  unitPrice: number;
  discountPercent: number;
  discountedUnitPrice: number;
  basis: 'per_person' | 'per_table';
  seats: number;
  baseTotal: number;
  finalTotal: number;
  hasDiscount: boolean;
}

/**
 * Computes transparent table/station total price considering per_person vs per_table basis
 * and optional percentage discount.
 */
export function computeResourcePricing(input: {
  price?: number;
  pricingBasis?: 'per_person' | 'per_table';
  discountPercent?: number;
  seats?: number;
  fallbackPrice?: number;
}): ComputedResourcePrice {
  const unitPrice = Math.max(0, Math.round(input.price ?? input.fallbackPrice ?? 0));
  const basis = input.pricingBasis === 'per_person' ? 'per_person' : 'per_table';
  const seats = Math.max(1, Math.min(20, Math.round(input.seats ?? 1)));
  const discountPercent = Math.max(0, Math.min(90, Math.round(input.discountPercent ?? 0)));
  const discountedUnitPrice = Math.round(unitPrice * (1 - discountPercent / 100));
  const multiplier = basis === 'per_person' ? seats : 1;
  const baseTotal = unitPrice * multiplier;
  const finalTotal = discountedUnitPrice * multiplier;

  return {
    unitPrice,
    discountPercent,
    discountedUnitPrice,
    basis,
    seats,
    baseTotal,
    finalTotal,
    hasDiscount: discountPercent > 0 && unitPrice > 0,
  };
}
