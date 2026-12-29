import { CSSProperties, memo } from 'react';
import {
  ChevronDown,
  Heart,
  Instagram,
  Lock,
  MapPin,
  Phone,
  QrCode,
  Star,
} from 'lucide-react';
import {
  CategoryActionIcon,
  CategoryAmbientBackdrop,
} from '@/src/components/home/CategoryAmbientDecor';
import { MultiMapRoutingButtons } from '@/src/components/booking/MultiMapRoutingButtons';
import { PWAInstallButton } from '@/src/components/layout/PWAInstallButton';
import { isSafeImageSrc, SafeImage } from '@/src/components/ui/SafeImage';
import { ShareBloomButton } from '@/src/components/ui/ShareBloomButton';
import { toPersianDigits } from '@/src/lib/booking';
import { getSafeHeroPalette, hexToRgba } from '@/src/lib/categoryDecor';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { getCategoryTerms } from '@/src/lib/terminology';
import {
  buildTenantManifest,
  cacheTenantManifestResponse,
} from '@/src/lib/tenantPwa';
import type {
  BusinessCategory,
  Tenant,
  ThemePresetId,
} from '@/src/types/contracts';

interface TenantHeroSectionProps {
  tenant: Tenant;
  category?: BusinessCategory;
  presetId: ThemePresetId;
  heroPalette: ReturnType<typeof getSafeHeroPalette>;
  resolvedAccentHex: string;
  ratingSummary: ReturnType<typeof getTenantRatingSummary>;
  terms: ReturnType<typeof getCategoryTerms>;
  instagramHandle: string | null;
  showDirectContact: boolean;
  qrPosterEnabled: boolean;
  isSmUp: boolean;
  showFullMobileHeroInfo: boolean;
  setShowFullMobileHeroInfo: (updater: (v: boolean) => boolean) => void;
  isFavoriteTenant: boolean;
  onToggleFavoriteTenant?: (tenantId: string) => void;
  setShowShareModal: (open: boolean) => void;
  setShowQrModal: (open: boolean) => void;
  onQuickBookClick: () => void;
}

export const TenantHeroSection = memo(function TenantHeroSection({
  tenant,
  category,
  presetId,
  heroPalette,
  resolvedAccentHex,
  ratingSummary,
  terms,
  instagramHandle,
  showDirectContact,
  qrPosterEnabled,
  isSmUp,
  showFullMobileHeroInfo,
  setShowFullMobileHeroInfo,
  isFavoriteTenant,
  onToggleFavoriteTenant,
  setShowShareModal,
  setShowQrModal,
  onQuickBookClick,
}: TenantHeroSectionProps) {
  return (
    <section
      id="kk-tenant-hero"
      className="kk-surface relative rounded-2xl sm:rounded-3xl overflow-hidden"
      style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
    >
      {/* Mobile Compact App-Style Hero */}
      <div className="sm:hidden">
        <div className="relative h-32 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <SafeImage
            src={tenant.coverImage}
            alt={`نمای محیط و خدمات ${tenant.name} در ${tenant.city}، ${tenant.neighborhood}`}
            className="w-full h-full object-cover"
            fallbackLabel={tenant.name}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-slate-950/35 pointer-events-none" />

          <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 backdrop-blur-md text-white px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap shrink-0 ring-1 ring-white/15">
              <CategoryActionIcon presetId={presetId} className="w-3 h-3 shrink-0" />
              <span>{category?.name ?? 'کسب‌وکار'}</span>
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleFavoriteTenant && (
                <button
                  type="button"
                  onClick={() => onToggleFavoriteTenant(tenant.id)}
                  aria-label={isFavoriteTenant ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                  className="w-8 h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <Heart className={`w-3.5 h-3.5 ${isFavoriteTenant ? 'fill-rose-400 text-rose-400' : ''}`} />
                </button>
              )}
              <ShareBloomButton
                variant="overlay"
                url={
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/business/${encodeURIComponent(tenant.slug)}`
                    : `https://keykhalie.ir/business/${encodeURIComponent(tenant.slug)}`
                }
                title={tenant.name}
                onOpenFullModal={() => setShowShareModal(true)}
              />
              {qrPosterEnabled && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  aria-label="نمایش کد QR صفحه"
                  className="w-8 h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <QrCode className="w-3.5 h-3.5" />
                </button>
              )}
              <PWAInstallButton
                variant="compact"
                appearance="minimal"
                compactLabelText="اپ"
                tenantSlug={tenant.slug}
                appName={tenant.name}
                accentColor="#ffffff"
                tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                alwaysVisible
                className="h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 px-2.5 gap-1 text-[10.5px] font-bold"
                onPrepareStandaloneInstall={async () => {
                  const manifest = buildTenantManifest({
                    tenant,
                    categoryName: category?.name,
                    fallbackPreset: category?.themePreset,
                    origin: window.location.origin,
                    isDedicatedSubdomain: window.location.hostname
                      .toLowerCase()
                      .startsWith(`${tenant.slug.toLowerCase()}.`),
                  });
                  await cacheTenantManifestResponse(tenant.slug, manifest);
                }}
              />
            </div>
          </div>
        </div>

        <div
          className="relative px-3.5 pb-3.5 pt-2.5 space-y-2.5"
          style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 -mt-8 relative z-10 rounded-full overflow-hidden ring-[3px] shadow-md bg-white dark:bg-slate-800 shrink-0"
              style={
                heroPalette.isCustomBg
                  ? ({ '--tw-ring-color': heroPalette.avatarRingColor } as CSSProperties)
                  : ({ '--tw-ring-color': '#ffffff' } as CSSProperties)
              }
            >
              {tenant.logoImage && isSafeImageSrc(tenant.logoImage) ? (
                <img
                  src={tenant.logoImage}
                  alt={`لوگو ${tenant.name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-lg font-black"
                  style={heroPalette.primaryBtn}
                >
                  {tenant.logoText}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                {!isSmUp ? (
                  <h1
                    className="text-[17px] font-black text-slate-950 dark:text-slate-50 leading-snug break-words"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  >
                    {tenant.name}
                  </h1>
                ) : (
                  <p
                    className="text-[17px] font-black text-slate-950 dark:text-slate-50 leading-snug break-words"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  >
                    {tenant.name}
                  </p>
                )}
                {ratingSummary.count > 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums shrink-0 ${
                      heroPalette.isDarkBg ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
                    <span
                      className="text-[10.5px] font-medium opacity-75"
                      style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                    >
                      ({toPersianDigits(ratingSummary.count)})
                    </span>
                  </span>
                )}
              </div>
              <div
                className="flex items-start gap-1.5 text-[11px] font-medium leading-4 text-slate-600 dark:text-slate-300 mt-0.5 min-w-0"
                style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
              >
                <MapPin className="w-3 h-3 shrink-0 opacity-80 mt-0.5" />
                <span className="break-words">{tenant.city}، {tenant.neighborhood}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {instagramHandle && tenant.visibleSections.showContact && showDirectContact ? (
              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                aria-label={`صفحه اینستاگرام ${tenant.name}`}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold max-w-[68%] active:scale-95 transition-transform"
                style={
                  heroPalette.isCustomBg
                    ? {
                        borderColor: heroPalette.dividerColor,
                        color: heroPalette.headingColor,
                        backgroundColor: heroPalette.isDarkBg ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.05)',
                      }
                    : {
                        borderColor: hexToRgba(resolvedAccentHex, 0.28),
                        color: heroPalette.iconColor,
                        backgroundColor: hexToRgba(resolvedAccentHex, 0.08),
                      }
                }
              >
                <Instagram className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono-num break-all">@{instagramHandle}</span>
              </a>
            ) : (
              <p
                className="text-xs font-semibold leading-5 text-slate-700 dark:text-slate-200 min-w-0 break-words"
                style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
              >
                {tenant.tagline}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowFullMobileHeroInfo((v) => !v)}
              aria-expanded={showFullMobileHeroInfo}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
              style={{ color: heroPalette.actionLinkColor }}
            >
              <span>{showFullMobileHeroInfo ? 'بستن اطلاعات' : 'اطلاعات بیشتر'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showFullMobileHeroInfo ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {showFullMobileHeroInfo && (
            <div
              className="kk-tab-panel-enter space-y-2 pt-2.5 border-t text-xs"
              style={{
                borderColor: heroPalette.isCustomBg ? heroPalette.dividerColor : undefined,
                color: heroPalette.isCustomBg ? heroPalette.mutedColor : undefined,
              }}
            >
              {tenant.tagline && (
                <p
                  className="text-[12.5px] font-bold leading-5 text-slate-800 dark:text-slate-100"
                  style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
                >
                  {tenant.tagline}
                </p>
              )}
              {tenant.visibleSections.showDescription && (
                <p
                  className="leading-6 text-slate-600 dark:text-slate-300 kk-prose-justify"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  {tenant.description}
                </p>
              )}
              {tenant.visibleSections.showContact && showDirectContact ? (
                <div
                  className="space-y-1.5 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 pt-0.5"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0 mt-0.5" />
                    <span>{tenant.address}</span>
                  </div>
                  {tenant.phone && (
                    <a
                      href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-mono-num hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5 opacity-80 shrink-0" />
                      <span>{toPersianDigits(tenant.phone)}</span>
                    </a>
                  )}
                </div>
              ) : !showDirectContact ? (
                <div className="inline-flex items-center gap-1.5 text-[11px] opacity-80">
                  <Lock className="w-3.5 h-3.5" />
                  <span>نمایش مستقیم اطلاعات تماس در پلن فعلی غیرفعال است.</span>
                </div>
              ) : null}
            </div>
          )}

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onQuickBookClick}
              className="kk-btn-sweep relative flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold shadow-sm active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
              style={heroPalette.primaryBtn}
            >
              <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
              <span>{terms.quickCta}</span>
            </button>

            {tenant.visibleSections.showContact && showDirectContact && (
              <>
                {tenant.phone && (
                  <a
                    href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                    aria-label="تماس تلفنی"
                    style={heroPalette.secondaryBtn}
                    className="w-[42px] h-[42px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
                {typeof tenant.lat === 'number' && typeof tenant.lng === 'number' && (
                  <MultiMapRoutingButtons
                    lat={tenant.lat}
                    lng={tenant.lng}
                    tenantName={tenant.name}
                    address={tenant.address}
                    variant="trigger"
                    compactIconOnly
                    ariaLabel="مسیریابی روی نقشه (نشان، بلد، ویز، گوگل‌مپ)"
                    triggerStyle={
                      heroPalette.isCustomBg
                        ? heroPalette.secondaryBtn
                        : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                    }
                    iconStyle={{
                      color: heroPalette.isCustomBg
                        ? heroPalette.secondaryBtn.color
                        : resolvedAccentHex,
                    }}
                    triggerClassName={`w-[42px] h-[42px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer ${
                      heroPalette.isCustomBg
                        ? ''
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                    }`}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Desktop & Tablet Full Editorial Hero */}
      <div className="hidden sm:block">
        <div className="relative h-56 lg:h-64 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <SafeImage
            src={tenant.coverImage}
            alt={`نمای محیط و خدمات ${tenant.name} در ${tenant.city}، ${tenant.neighborhood}`}
            className="w-full h-full object-cover"
            fallbackLabel={tenant.name}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent pointer-events-none" />
        </div>

        <div
          className="relative px-7 pb-6"
          style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.bgHex } : undefined}
        >
          <CategoryAmbientBackdrop presetId={presetId} accentColor={heroPalette.iconColor} />

          <div className="relative z-10 flex items-end justify-between gap-3 -mt-12 mb-3.5">
            <div
              className="w-24 h-24 rounded-full overflow-hidden ring-4 shadow-lg bg-white dark:bg-slate-800 shrink-0"
              style={
                heroPalette.isCustomBg
                  ? ({ '--tw-ring-color': heroPalette.avatarRingColor } as CSSProperties)
                  : undefined
              }
            >
              {tenant.logoImage && isSafeImageSrc(tenant.logoImage) ? (
                <img
                  src={tenant.logoImage}
                  alt={`لوگو ${tenant.name}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-3xl font-black"
                  style={heroPalette.primaryBtn}
                >
                  {tenant.logoText}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-1 pb-1 shrink-0">
              {onToggleFavoriteTenant && (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteTenant(tenant.id)}
                    aria-label={isFavoriteTenant ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                    className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      heroPalette.isCustomBg
                        ? 'hover:bg-white/15'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 shrink-0 ${isFavoriteTenant ? 'fill-rose-500 text-rose-500' : ''}`}
                    />
                    <span>{isFavoriteTenant ? 'ذخیره‌شده' : 'افزودن به محبوب‌ها'}</span>
                  </button>
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                    style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
                  />
                </>
              )}
              <ShareBloomButton
                variant="inline"
                url={
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/business/${encodeURIComponent(tenant.slug)}`
                    : `https://keykhalie.ir/business/${encodeURIComponent(tenant.slug)}`
                }
                title={tenant.name}
                isCustomBg={heroPalette.isCustomBg}
                headingStyle={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                iconColor={heroPalette.actionLinkColor}
                onOpenFullModal={() => setShowShareModal(true)}
              />
              <span
                aria-hidden="true"
                className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
              />
              {qrPosterEnabled && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  aria-label="نمایش کد QR صفحه"
                  style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    heroPalette.isCustomBg
                      ? 'hover:bg-white/15'
                      : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <QrCode className="w-4 h-4 shrink-0" style={{ color: heroPalette.actionLinkColor }} />
                  <span>کد QR</span>
                </button>
              )}
              {qrPosterEnabled && (
                <span
                  aria-hidden="true"
                  className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0"
                  style={heroPalette.isCustomBg ? { backgroundColor: heroPalette.dividerColor } : undefined}
                />
              )}
              <PWAInstallButton
                variant="compact"
                appearance="minimal"
                tenantSlug={tenant.slug}
                appName={tenant.name}
                accentColor={heroPalette.actionLinkColor}
                tenantSubdomain={`${tenant.slug}.keykhalie.ir`}
                alwaysVisible
                className={heroPalette.isCustomBg ? 'hover:bg-white/15 px-2' : 'px-2'}
                onPrepareStandaloneInstall={async () => {
                  const manifest = buildTenantManifest({
                    tenant,
                    categoryName: category?.name,
                    fallbackPreset: category?.themePreset,
                    origin: window.location.origin,
                    isDedicatedSubdomain: window.location.hostname
                      .toLowerCase()
                      .startsWith(`${tenant.slug.toLowerCase()}.`),
                  });
                  await cacheTenantManifestResponse(tenant.slug, manifest);
                }}
              />
            </div>
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {isSmUp ? (
                  <h1
                    className="text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  >
                    {tenant.name}
                  </h1>
                ) : (
                  <p
                    className="text-3xl font-black text-slate-950 dark:text-slate-50 leading-tight"
                    style={heroPalette.isCustomBg ? { color: heroPalette.headingColor } : undefined}
                  >
                    {tenant.name}
                  </p>
                )}
                {ratingSummary.count > 0 && (
                  <span
                    className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${
                      heroPalette.isDarkBg ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{toPersianDigits(ratingSummary.average.toFixed(1).replace('.', '٫'))}</span>
                    <span
                      className="text-slate-600 dark:text-slate-400 font-medium text-xs"
                      style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                    >
                      ({toPersianDigits(ratingSummary.count)})
                    </span>
                  </span>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
              >
                <span
                  className="inline-flex items-center gap-1.5 whitespace-nowrap"
                  style={{ color: heroPalette.iconColor }}
                >
                  <CategoryActionIcon presetId={presetId} className="w-3.5 h-3.5 shrink-0" />
                  <span>{category?.name ?? 'کسب‌وکار'}</span>
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  <span>{tenant.city}، {tenant.neighborhood}</span>
                </span>
                {instagramHandle && tenant.visibleSections.showContact && showDirectContact && (
                  <a
                    href={`https://instagram.com/${instagramHandle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono-num whitespace-nowrap hover:underline transition-opacity hover:opacity-85"
                    style={{ color: heroPalette.iconColor }}
                    dir="ltr"
                    aria-label={`صفحه اینستاگرام ${tenant.name}`}
                  >
                    <Instagram className="w-3.5 h-3.5 shrink-0" />
                    <span>@{instagramHandle}</span>
                  </a>
                )}
              </div>

              <p
                className="text-[15px] font-semibold leading-6 text-slate-800 dark:text-slate-100"
                style={heroPalette.isCustomBg ? { color: heroPalette.bodyColor } : undefined}
              >
                {tenant.tagline}
              </p>

              {tenant.visibleSections.showDescription && (
                <p
                  className="text-sm leading-6 text-slate-700 dark:text-slate-300 kk-prose-justify"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  {tenant.description}
                </p>
              )}

              {tenant.visibleSections.showContact && showDirectContact ? (
                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    <span>{tenant.address}</span>
                  </span>
                  {tenant.phone && (
                    <a
                      href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-mono-num whitespace-nowrap hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5 opacity-80 shrink-0" />
                      <span>{toPersianDigits(tenant.phone)}</span>
                    </a>
                  )}
                </div>
              ) : !showDirectContact ? (
                <div
                  className="inline-flex items-center gap-1.5 pt-1 text-xs text-slate-600 dark:text-slate-400"
                  style={heroPalette.isCustomBg ? { color: heroPalette.mutedColor } : undefined}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>نمایش مستقیم اطلاعات تماس در پلن فعلی غیرفعال است.</span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:min-w-[230px]">
              <button
                type="button"
                onClick={onQuickBookClick}
                className="kk-btn-sweep relative w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold shadow-sm transition-opacity hover:opacity-92 cursor-pointer"
                style={heroPalette.primaryBtn}
              >
                <CategoryActionIcon presetId={presetId} className="w-4 h-4 shrink-0" />
                <span>{terms.quickCta}</span>
              </button>

              {tenant.visibleSections.showContact && showDirectContact && (
                <div className="grid grid-cols-2 gap-2.5">
                  {tenant.phone && (
                    <a
                      href={`tel:${tenant.phone.replace(/[^\d+]/g, '')}`}
                      style={heroPalette.secondaryBtn}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-88 transition-opacity"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>تماس</span>
                    </a>
                  )}
                  {typeof tenant.lat === 'number' && typeof tenant.lng === 'number' && (
                    <MultiMapRoutingButtons
                      lat={tenant.lat}
                      lng={tenant.lng}
                      tenantName={tenant.name}
                      address={tenant.address}
                      variant="trigger"
                      triggerStyle={
                        heroPalette.isCustomBg
                          ? heroPalette.secondaryBtn
                          : { borderColor: hexToRgba(resolvedAccentHex, 0.35) }
                      }
                      iconStyle={{
                        color: heroPalette.isCustomBg
                          ? heroPalette.secondaryBtn.color
                          : resolvedAccentHex,
                      }}
                      triggerClassName={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-88 transition-opacity cursor-pointer ${
                        heroPalette.isCustomBg
                          ? ''
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
                      }`}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
