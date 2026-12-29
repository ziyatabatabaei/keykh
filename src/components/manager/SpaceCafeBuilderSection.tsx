import { memo, useState } from 'react';
import {
  Check,
  Edit3,
  Home,
  Lock,
  Plus,
  Trash2,
  Trees,
  Users,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { ResourceQrLinkButton } from '@/src/components/tenant/ResourceQrLinkButton';
import type { BookingResource, SeatingZone, Tenant } from '@/src/types/contracts';
import { computeResourcePricing } from '@/src/lib/terminology';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import {
  CAFE_AMENITY_OPTIONS,
  SpaceItemEditorForm,
  type SpaceItemEditorFormProps,
} from '@/src/components/manager/SpaceItemEditorForm';

interface SpaceCafeBuilderSectionProps {
  tenant: Tenant;
  existingIndoor: BookingResource[];
  existingOutdoor: BookingResource[];
  canUseCafePlanner: boolean;
  activeFormScope: string | null;
  onGoToPlans: () => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onSaveResource: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onDeleteResource?: (resourceId: string) => void;
  onReplaceZoneTables?: (
    tenantId: string,
    zone: 'indoor' | 'outdoor',
    count: number,
    seatsPerTable: number,
  ) => void;
  onRequestConfirm: (state: ConfirmDialogState) => void;
  onOpenNewForZone: (zone: SeatingZone) => void;
  onOpenEditResource: (res: BookingResource, scope: string) => void;
  editorFormProps: Omit<SpaceItemEditorFormProps, 'submitLabel' | 'amenityChoices' | 'showMinOrder'>;
}

export const SpaceCafeBuilderSection = memo(function SpaceCafeBuilderSection({
  tenant,
  existingIndoor,
  existingOutdoor,
  canUseCafePlanner,
  activeFormScope,
  onGoToPlans,
  onUpdateTenantProfile,
  onSaveResource,
  onDeleteResource,
  onReplaceZoneTables,
  onRequestConfirm,
  onOpenNewForZone,
  onOpenEditResource,
  editorFormProps,
}: SpaceCafeBuilderSectionProps) {
  const [indoorGenCount, setIndoorGenCount] = useState(String(existingIndoor.length > 0 ? existingIndoor.length : 4));
  const [indoorGenSeats, setIndoorGenSeats] = useState(String(existingIndoor[0]?.seats ?? 4));
  const [outdoorGenCount, setOutdoorGenCount] = useState(String(existingOutdoor.length > 0 ? existingOutdoor.length : 2));
  const [outdoorGenSeats, setOutdoorGenSeats] = useState(String(existingOutdoor[0]?.seats ?? 2));

  const hasIndoor = tenant.seatingConfig?.hasIndoor ?? true;
  const hasOutdoor = tenant.seatingConfig?.hasOutdoor ?? false;

  const renderCafeZone = (zone: SeatingZone) => {
    const isOutdoor = zone === 'outdoor';
    const enabled = isOutdoor ? hasOutdoor : hasIndoor;
    const zoneTables = isOutdoor ? existingOutdoor : existingIndoor;
    const countVal = isOutdoor ? outdoorGenCount : indoorGenCount;
    const seatsVal = isOutdoor ? outdoorGenSeats : indoorGenSeats;
    const setCount = isOutdoor ? setOutdoorGenCount : setIndoorGenCount;
    const setSeatsGen = isOutdoor ? setOutdoorGenSeats : setIndoorGenSeats;
    const title = isOutdoor ? 'فضای باز (تراس / حیاط)' : 'فضای بسته (سالن داخلی)';
    const helper = isOutdoor
      ? 'تراس، حیاط یا روف‌گاردن را فعال کنید و میزها را با قیمت، تخفیف و تعداد نفر ثبت کنید.'
      : 'سالن اصلی و میزهای سرپوشیده را با ظرفیت، قیمت کل میز یا نفرمحور و توضیحات مدیریت کنید.';

    return (
      <section className="py-5 first:pt-0 last:pb-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <label className="inline-flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) =>
                  onUpdateTenantProfile({
                    ...tenant,
                    seatingConfig: {
                      hasIndoor: isOutdoor ? hasIndoor : e.target.checked,
                      hasOutdoor: isOutdoor ? e.target.checked : hasOutdoor,
                    },
                  })
                }
                className="accent-teal-600 w-4 h-4 cursor-pointer"
              />
              {isOutdoor ? (
                <Trees className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              ) : (
                <Home className="w-4 h-4 text-teal-700 dark:text-blue-400" />
              )}
              <span>{title}</span>
              <FieldInfoPopover title={title} description={helper} />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {enabled ? `${toPersianDigits(zoneTables.length)} میز` : 'غیرفعال'}
            </span>
            {enabled && (
              <button
                type="button"
                onClick={() => onOpenNewForZone(zone)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز سالن داخلی'}</span>
              </button>
            )}
          </div>
        </div>

        {enabled && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end pb-3 border-b border-slate-200/80 dark:border-slate-800">
              <NumericInput
                label={`ساخت سریع: تعداد میز در ${isOutdoor ? 'فضای باز' : 'فضای بسته'}`}
                min={0}
                max={30}
                value={countVal}
                onValueChange={(next) => setCount(next)}
                suffix="میز"
              />
              <NumericInput
                label="ظرفیت پیش‌فرض هر میز (نفر)"
                min={1}
                max={20}
                value={seatsVal}
                onValueChange={(next) => setSeatsGen(next)}
                suffix="نفر"
              />
              <button
                type="button"
                onClick={() => {
                  if (!onReplaceZoneTables) return;
                  onReplaceZoneTables(
                    tenant.id,
                    zone,
                    Math.max(0, Math.min(30, parseInt(countVal, 10) || 0)),
                    Math.max(1, Math.min(20, parseInt(seatsVal, 10) || 2)),
                  );
                }}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700 dark:hover:border-blue-400 px-3.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>اعمال چیدمان این فضا</span>
              </button>
            </div>

            {activeFormScope === zone && (
              <SpaceItemEditorForm
                {...editorFormProps}
                submitLabel={isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز فضای بسته'}
                amenityChoices={CAFE_AMENITY_OPTIONS}
                showMinOrder
              />
            )}

            {zoneTables.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                هنوز میزی برای این فضا ثبت نشده است. از دکمه «{isOutdoor ? 'افزودن میز فضای باز' : 'افزودن میز سالن داخلی'}» یا ساخت سریع بالا استفاده کنید.
              </p>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {zoneTables.map((tbl) => {
                  const pricing = computeResourcePricing({
                    price: tbl.price,
                    pricingBasis: tbl.pricingBasis,
                    discountPercent: tbl.discountPercent,
                    seats: tbl.seats ?? 2,
                  });
                  return (
                    <div
                      key={tbl.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {tbl.tableCode && (
                            <span className="font-mono-num text-[11px] font-bold text-teal-800 dark:text-blue-300">
                              {tbl.tableCode}
                            </span>
                          )}
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                            {tbl.name}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            <Users className="w-3 h-3" />
                            {toPersianDigits(tbl.seats ?? 2)} نفره
                          </span>
                          {tbl.durationMinutes && (
                            <>
                              <span className="text-slate-500 dark:text-slate-400">·</span>
                              <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                                {toPersianDigits(tbl.durationMinutes)} دقیقه
                              </span>
                            </>
                          )}
                          {!tbl.isActive && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              (غیرفعال)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                          {tbl.price && tbl.price > 0 ? (
                            <span>
                              {pricing.hasDiscount && (
                                <span className="line-through text-slate-500 dark:text-slate-400 ml-1.5">
                                  {formatPersianPrice(pricing.unitPrice)}
                                </span>
                              )}
                              <strong className="text-slate-900 dark:text-slate-100">
                                {formatPersianPrice(pricing.discountedUnitPrice)}
                              </strong>{' '}
                              {pricing.basis === 'per_person' ? 'به‌ازای هر نفر' : 'برای کل میز'}
                              {pricing.basis === 'per_person' && (
                                <span className="text-teal-700 dark:text-blue-400 font-bold mr-1.5">
                                  (کل: {formatPersianPrice(pricing.finalTotal)})
                                </span>
                              )}
                              {pricing.hasDiscount && (
                                <span className="text-emerald-700 dark:text-emerald-400 font-bold mr-1.5">
                                  {toPersianDigits(pricing.discountPercent)}٪ تخفیف
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">قیمت رزرو تعیین نشده (رایگان / استعلام در محل)</span>
                          )}
                          {tbl.minOrderAmount && tbl.minOrderAmount > 0 && (
                            <span>حداقل سفارش: {formatPersianPrice(tbl.minOrderAmount)}</span>
                          )}
                        </div>
                        {(tbl.description || (tbl.amenities && tbl.amenities.length > 0)) && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tbl.description}
                            {tbl.description && tbl.amenities?.length ? ' · ' : ''}
                            {tbl.amenities?.join('، ')}
                          </p>
                        )}
                        {(() => {
                          const policyText = formatPolicyShortSummary(tbl);
                          if (!policyText) return null;
                          return (
                            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              {policyText}
                            </p>
                          );
                        })()}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <ResourceQrLinkButton
                          tenantName={tenant.name}
                          tenantSlug={tenant.slug}
                          resourceId={tbl.id}
                          resourceName={tbl.name}
                        />
                        <button
                          type="button"
                          onClick={() => onOpenEditResource(tbl, zone)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-teal-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>ویرایش</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveResource(tenant.id, { ...tbl, isActive: !tbl.isActive })}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          {tbl.isActive ? 'غیرفعال' : 'فعال'}
                        </button>
                        {onDeleteResource && (
                          <button
                            type="button"
                            aria-label={`حذف ${tbl.name}`}
                            onClick={() =>
                              onRequestConfirm({
                                title: 'حذف میز',
                                message: `آیا از حذف «${tbl.name}» مطمئن هستید؟`,
                                confirmLabel: 'حذف میز',
                                tone: 'danger',
                                onConfirm: () => onDeleteResource(tbl.id),
                              })
                            }
                            className="rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            مدیریت فضا و میزها
          </h1>
          <FieldInfoPopover
            title="مدیریت فضا و میزها"
            description="ابتدا فضاهای فعال مجموعه را مشخص کنید، سپس میزها را با ظرفیت، مبنای قیمت (کل میز یا هر نفر)، تخفیف و توضیحات ثبت نمایید."
          />
        </div>
      </div>

      {!canUseCafePlanner && (
        <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 text-xs">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                قابلیت چیدمان حرفه‌ای فضای باز/بسته در پلن فعلی غیرفعال است
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-6 kk-prose-justify">
                با ارتقا به پلن حرفه‌ای یا رشد، تفکیک فضای داخلی/بیرونی، قیمت‌گذاری نفرمحور یا کل میز و انتخاب تعاملی میز روی پروفایل فعال می‌شود.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToPlans}
            className="self-start sm:self-center shrink-0 whitespace-nowrap rounded-xl bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 px-4 py-2 font-bold cursor-pointer"
          >
            ارتقای پلن
          </button>
        </div>
      )}

      <div className="kk-surface rounded-2xl p-5 sm:p-6 divide-y divide-slate-200 dark:divide-slate-800">
        {renderCafeZone('indoor')}
        {renderCafeZone('outdoor')}
      </div>
    </div>
  );
});
