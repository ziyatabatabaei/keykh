import { formatPersianPrice } from '@/src/lib/booking';
import type {
  BookingResource,
  PaymentAvailabilityMode,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';

export interface EffectiveServiceTerms {
  price: number;
  durationMinutes: number;
  depositPercent: number;
  freeCancelHours: number;
  noShowPenaltyPercent: number;
  allowInPersonPayment: boolean;
  inPersonLockedByDeposit: boolean;
  inPersonReason: string;
  hasOverride: boolean;
}

export interface ServicePriceRange {
  minPrice: number;
  maxPrice: number;
  hasVariance: boolean;
}

export const PAYMENT_AVAILABILITY_OPTIONS: {
  value: PaymentAvailabilityMode;
  label: string;
  hint: string;
}[] = [
  {
    value: 'inherit',
    label: 'پیش‌فرض (ارث‌بری از سطح بالاتر)',
    hint: 'تابع تنظیمات کسب‌وکار یا خدمت است',
  },
  {
    value: 'enabled',
    label: 'فعال (مجاز برای پرداخت حضوری)',
    hint: 'مشتری می‌تواند مبلغ را در محل پرداخت کند (اگر بیعانه نداشته باشد)',
  },
  {
    value: 'disabled',
    label: 'غیرفعال (فقط پرداخت آنلاین)',
    hint: 'برای این مورد پرداخت حضوری در دسترس نیست',
  },
];

export function resolveInPersonModeLabel(mode?: PaymentAvailabilityMode): string {
  if (mode === 'enabled') return 'پرداخت حضوری: فعال';
  if (mode === 'disabled') return 'پرداخت حضوری: غیرفعال';
  return 'پرداخت حضوری: پیش‌فرض';
}

function applyAvailabilityRule(
  baseAllowed: boolean,
  mode?: PaymentAvailabilityMode,
): boolean {
  if (mode === 'enabled') return true;
  if (mode === 'disabled') return false;
  return baseAllowed;
}

/**
 * Resolves effective booking price, duration, deposit policy, and in-person payment
 * eligibility using priority:
 * resource.serviceOverrides[service.id] -> resource -> service -> tenant.
 *
 * Hard business rule:
 * Whenever depositPercent > 0, in-person payment for the upfront booking step is
 * ALWAYS locked/disabled (remaining balance after online deposit is still paid on site).
 */
export function resolveEffectiveServiceTerms(
  tenant: Pick<Tenant, 'allowInPersonPayment'> | null | undefined,
  service: Pick<
    ServiceItem,
    | 'id'
    | 'price'
    | 'durationMinutes'
    | 'depositPercent'
    | 'freeCancelHours'
    | 'noShowPenaltyPercent'
    | 'allowInPersonPayment'
  > | null | undefined,
  resource?: Pick<
    BookingResource,
    | 'price'
    | 'durationMinutes'
    | 'depositPercent'
    | 'freeCancelHours'
    | 'noShowPenaltyPercent'
    | 'allowInPersonPayment'
    | 'serviceOverrides'
  > | null,
): EffectiveServiceTerms {
  const override = service && resource?.serviceOverrides ? resource.serviceOverrides[service.id] : undefined;

  const price =
    typeof override?.price === 'number' && Number.isFinite(override.price)
      ? Math.max(0, override.price)
      : Math.max(0, service?.price ?? resource?.price ?? 0);

  const durationMinutes =
    typeof override?.durationMinutes === 'number' && override.durationMinutes >= 15
      ? Math.min(720, Math.round(override.durationMinutes))
      : Math.max(15, service?.durationMinutes ?? resource?.durationMinutes ?? 30);

  const rawDeposit =
    typeof override?.depositPercent === 'number'
      ? override.depositPercent
      : typeof resource?.depositPercent === 'number' && resource.depositPercent > 0
        ? resource.depositPercent
        : service?.depositPercent ?? 0;
  const depositPercent = Math.max(0, Math.min(100, Math.round(rawDeposit || 0)));

  const freeCancelHours = Math.max(
    0,
    Math.min(168, Math.round(resource?.freeCancelHours ?? service?.freeCancelHours ?? 0)),
  );
  const noShowPenaltyPercent = Math.max(
    0,
    Math.min(100, Math.round(resource?.noShowPenaltyPercent ?? service?.noShowPenaltyPercent ?? 0)),
  );

  // Tenant default: disabled unless explicitly turned on by manager
  let allowed = Boolean(tenant?.allowInPersonPayment);
  allowed = applyAvailabilityRule(allowed, service?.allowInPersonPayment);
  allowed = applyAvailabilityRule(allowed, resource?.allowInPersonPayment);
  allowed = applyAvailabilityRule(allowed, override?.allowInPersonPayment);

  const inPersonLockedByDeposit = depositPercent > 0 && price > 0;
  if (inPersonLockedByDeposit) {
    return {
      price,
      durationMinutes,
      depositPercent,
      freeCancelHours,
      noShowPenaltyPercent,
      allowInPersonPayment: false,
      inPersonLockedByDeposit: true,
      inPersonReason: 'برای پرداخت بیعانه فقط پرداخت آنلاین فعال است؛ باقی‌مانده در محل تسویه می‌شود.',
      hasOverride: Boolean(override),
    };
  }

  return {
    price,
    durationMinutes,
    depositPercent,
    freeCancelHours,
    noShowPenaltyPercent,
    allowInPersonPayment: price <= 0 ? false : allowed,
    inPersonLockedByDeposit: false,
    inPersonReason:
      price <= 0
        ? 'این مورد رایگان است و نیازی به پرداخت ندارد.'
        : allowed
          ? 'می‌توانید هزینه را حضوری در محل پرداخت کنید.'
          : 'پرداخت حضوری برای این انتخاب غیرفعال است.',
    hasOverride: Boolean(override),
  };
}

export function resolveResourceOnlyInPersonTerms(
  tenant: Pick<Tenant, 'allowInPersonPayment'> | null | undefined,
  resource: Pick<BookingResource, 'allowInPersonPayment' | 'depositPercent'> | null | undefined,
  finalPrice: number,
): { allowInPersonPayment: boolean; inPersonLockedByDeposit: boolean; reason: string } {
  const safePrice = Math.max(0, finalPrice);
  const depositPercent = Math.max(0, Math.min(100, Math.round(resource?.depositPercent ?? 0)));
  if (safePrice <= 0) {
    return {
      allowInPersonPayment: false,
      inPersonLockedByDeposit: false,
      reason: 'این رزرو رایگان است.',
    };
  }
  if (depositPercent > 0) {
    return {
      allowInPersonPayment: false,
      inPersonLockedByDeposit: true,
      reason: 'برای پرداخت بیعانه فقط پرداخت آنلاین فعال است؛ باقی‌مانده در محل تسویه می‌شود.',
    };
  }
  const allowed = applyAvailabilityRule(
    Boolean(tenant?.allowInPersonPayment),
    resource?.allowInPersonPayment,
  );
  return {
    allowInPersonPayment: allowed,
    inPersonLockedByDeposit: false,
    reason: allowed
      ? 'می‌توانید هزینه را حضوری در محل پرداخت کنید.'
      : 'پرداخت حضوری برای این فضا غیرفعال است.',
  };
}

export function getServicePriceRange(
  service: Pick<ServiceItem, 'id' | 'price'>,
  resources: Pick<BookingResource, 'isActive' | 'serviceIds' | 'serviceOverrides'>[],
): ServicePriceRange {
  const prices: number[] = [];
  for (const res of resources) {
    if (!res.isActive) continue;
    const handlesService =
      !res.serviceIds || res.serviceIds.length === 0 || res.serviceIds.includes(service.id);
    if (!handlesService) continue;
    const overridePrice = res.serviceOverrides?.[service.id]?.price;
    const effective =
      typeof overridePrice === 'number' && Number.isFinite(overridePrice)
        ? Math.max(0, overridePrice)
        : Math.max(0, service.price);
    prices.push(effective);
  }
  if (prices.length === 0) {
    const base = Math.max(0, service.price);
    return { minPrice: base, maxPrice: base, hasVariance: false };
  }
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  return {
    minPrice,
    maxPrice,
    hasVariance: maxPrice > minPrice,
  };
}

export function formatServicePriceSummary(
  service: Pick<ServiceItem, 'id' | 'price'>,
  resources: Pick<BookingResource, 'isActive' | 'serviceIds' | 'serviceOverrides'>[],
): string {
  const range = getServicePriceRange(service, resources);
  if (!range.hasVariance) {
    return formatPersianPrice(range.minPrice);
  }
  return `از ${formatPersianPrice(range.minPrice)} تا ${formatPersianPrice(range.maxPrice)}`;
}
