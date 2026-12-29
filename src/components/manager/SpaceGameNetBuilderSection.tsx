import { memo, useState } from 'react';
import { Gamepad2, Lock, Monitor, Plus, Trash2 } from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { NumericInput } from '@/src/components/ui/ValidatedInputs';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { ResourceQrLinkButton } from '@/src/components/tenant/ResourceQrLinkButton';
import type { BookingResource, GameDeviceType, Tenant } from '@/src/types/contracts';
import { computeResourcePricing } from '@/src/lib/terminology';
import { formatPersianPrice, toPersianDigits } from '@/src/lib/booking';
import { formatPolicyShortSummary } from '@/src/lib/bookingPolicy';
import {
  GAME_DEVICE_META,
  GAMENET_AMENITY_OPTIONS,
  SpaceItemEditorForm,
  type SpaceItemEditorFormProps,
} from '@/src/components/manager/SpaceItemEditorForm';

interface SpaceGameNetBuilderSectionProps {
  tenant: Tenant;
  resources: BookingResource[];
  canUseGameNetPlanner: boolean;
  activeFormScope: string | null;
  onGoToPlans: () => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onSaveResource: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onDeleteResource?: (resourceId: string) => void;
  onRequestConfirm: (state: ConfirmDialogState) => void;
  onOpenNewForDevice: (device: GameDeviceType) => void;
  onOpenEditResource: (res: BookingResource, scope: string) => void;
  editorFormProps: Omit<SpaceItemEditorFormProps, 'submitLabel' | 'amenityChoices' | 'showMinOrder'>;
}

export const SpaceGameNetBuilderSection = memo(function SpaceGameNetBuilderSection({
  tenant,
  resources,
  canUseGameNetPlanner,
  activeFormScope,
  onGoToPlans,
  onUpdateTenantProfile,
  onSaveResource,
  onDeleteResource,
  onRequestConfirm,
  onOpenNewForDevice,
  onOpenEditResource,
  editorFormProps,
}: SpaceGameNetBuilderSectionProps) {
  const [deviceGenCount, setDeviceGenCount] = useState<Record<string, string>>({});
  const enabledDevices: GameDeviceType[] = tenant.gameNetConfig?.enabledDevices ?? ['pc', 'ps5'];

  const toggleDevice = (devId: GameDeviceType) => {
    const next = enabledDevices.includes(devId)
      ? enabledDevices.filter((d) => d !== devId)
      : [...enabledDevices, devId];
    onUpdateTenantProfile({
      ...tenant,
      gameNetConfig: {
        enabledDevices: next,
        hasPc: next.includes('pc'),
        hasConsole: next.some((d) => d !== 'pc'),
      },
    });
  };

  const handleBatchGenerateDevice = (devId: GameDeviceType) => {
    const meta = GAME_DEVICE_META.find((d) => d.id === devId);
    if (!meta) return;
    const count = Math.max(1, Math.min(20, parseInt(deviceGenCount[devId] ?? '1', 10) || 1));
    const existingCount = resources.filter((r) => r.deviceType === devId).length;
    for (let i = 1; i <= count; i += 1) {
      onSaveResource(tenant.id, {
        name: `${meta.shortLabel} شماره ${toPersianDigits(existingCount + i)}`,
        tableCode: `${meta.prefix}-${existingCount + i}`,
        kind: devId === 'pc' ? 'system' : 'room',
        deviceType: devId,
        capacity: 1,
        seats: meta.defaultSeats,
        price: meta.defaultPrice,
        pricingBasis: devId === 'pc' ? 'per_person' : 'per_table',
        durationMinutes: 120,
        isActive: true,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 min-w-0">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          مدیریت کنسول‌ها، PC و ایستگاه‌های بازی
        </h1>
        <FieldInfoPopover
          title="مدیریت کنسول‌ها و ایستگاه‌ها"
          description="اول مشخص کنید چه کنسول‌هایی یا PC در مجموعه دارید، سپس تعداد، قیمت (کل دستگاه یا هر نفر)، تخفیف و مدت زمان هر کدام را جداگانه تنظیم کنید."
        />
      </div>

      {!canUseGameNetPlanner && (
        <div className="kk-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 text-xs">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                قابلیت مدیریت تفکیکی کنسول و PC در پلن فعلی غیرفعال است
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-6 kk-prose-justify">
                برای فعال‌سازی مدیریت دسته‌ای دستگاه‌ها و قیمت‌گذاری مجزای هر کنسول، پلن خود را ارتقا دهید.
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

      <div className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          ۱. دستگاه‌های موجود در گیم‌نت را انتخاب کنید
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {GAME_DEVICE_META.map((dev) => {
            const checked = enabledDevices.includes(dev.id);
            return (
              <label
                key={dev.id}
                className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors ${
                  checked
                    ? 'border-teal-700/60 dark:border-blue-400/60 bg-teal-50/70 dark:bg-blue-950/30 text-teal-900 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDevice(dev.id)}
                  className="accent-teal-600 w-4 h-4 shrink-0"
                />
                {dev.id === 'pc' ? (
                  <Monitor className="w-4 h-4 shrink-0" />
                ) : (
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                )}
                <span className="break-words">{dev.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="kk-surface rounded-2xl p-5 sm:p-6 divide-y divide-slate-200 dark:divide-slate-800">
        {GAME_DEVICE_META.filter((d) => enabledDevices.includes(d.id)).map((dev) => {
          const devStations = resources.filter((r) => r.deviceType === dev.id);
          return (
            <section key={dev.id} className="py-5 first:pt-0 last:pb-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    {dev.id === 'pc' ? (
                      <Monitor className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                    ) : (
                      <Gamepad2 className="w-4 h-4 text-teal-700 dark:text-blue-400" />
                    )}
                    <span>{dev.label}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(devStations.length)} ایستگاه ثبت‌شده
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <NumericInput
                    min={1}
                    max={20}
                    value={deviceGenCount[dev.id] ?? '1'}
                    onValueChange={(next) =>
                      setDeviceGenCount((prev) => ({ ...prev, [dev.id]: next }))
                    }
                    ariaLabel={`تعداد ${dev.shortLabel} جدید`}
                    wrapperClassName="w-20"
                    inputClassName="w-full min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-center text-xs font-bold font-mono-num tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleBatchGenerateDevice(dev.id)}
                    className="min-h-[38px] rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-teal-700 cursor-pointer whitespace-nowrap"
                  >
                    افزودن سریع تعدادی
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNewForDevice(dev.id)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن {dev.shortLabel} با جزئیات</span>
                  </button>
                </div>
              </div>

              {activeFormScope === dev.id && (
                <SpaceItemEditorForm
                  {...editorFormProps}
                  submitLabel={`افزودن ایستگاه ${dev.shortLabel}`}
                  amenityChoices={GAMENET_AMENITY_OPTIONS}
                  showMinOrder={false}
                />
              )}

              {devStations.length > 0 && (
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {devStations.map((st) => {
                    const pricing = computeResourcePricing({
                      price: st.price,
                      pricingBasis: st.pricingBasis,
                      discountPercent: st.discountPercent,
                      seats: st.seats ?? 1,
                    });
                    return (
                      <div
                        key={st.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {st.tableCode && (
                              <span className="font-mono-num text-[11px] font-bold text-teal-800 dark:text-blue-300">
                                {st.tableCode}
                              </span>
                            )}
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                              {st.name}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">·</span>
                            <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                              {toPersianDigits(st.seats ?? 1)} نفر · {toPersianDigits(st.durationMinutes ?? 120)} دقیقه
                            </span>
                          </div>
                          <div className="text-[11.5px] text-slate-600 dark:text-slate-300 tabular-nums">
                            {st.price && st.price > 0 ? (
                              <>
                                <strong className="text-slate-900 dark:text-slate-100">
                                  {formatPersianPrice(pricing.discountedUnitPrice)}
                                </strong>{' '}
                                {pricing.basis === 'per_person' ? 'به‌ازای هر نفر/دسته' : 'کل دستگاه'}
                                {pricing.hasDiscount && (
                                  <span className="text-emerald-700 dark:text-emerald-400 font-bold mr-1.5">
                                    ({toPersianDigits(pricing.discountPercent)}٪ تخفیف)
                                  </span>
                                )}
                              </>
                            ) : (
                              'قیمت تعیین نشده'
                            )}
                          </div>
                          {(st.description || st.amenities?.length) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {st.description}
                              {st.description && st.amenities?.length ? ' · ' : ''}
                              {st.amenities?.join('، ')}
                            </p>
                          )}
                          {(() => {
                            const policyText = formatPolicyShortSummary(st);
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
                            resourceId={st.id}
                            resourceName={st.name}
                          />
                          <button
                            type="button"
                            onClick={() => onOpenEditResource(st, dev.id)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold text-teal-700 dark:text-blue-400 cursor-pointer"
                          >
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveResource(tenant.id, { ...st, isActive: !st.isActive })}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            {st.isActive ? 'غیرفعال' : 'فعال'}
                          </button>
                          {onDeleteResource && (
                            <button
                              type="button"
                              aria-label={`حذف ${st.name}`}
                              onClick={() =>
                                onRequestConfirm({
                                  title: 'حذف ایستگاه بازی',
                                  message: `آیا از حذف «${st.name}» مطمئن هستید؟`,
                                  confirmLabel: 'حذف',
                                  tone: 'danger',
                                  onConfirm: () => onDeleteResource(st.id),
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
            </section>
          );
        })}
      </div>
    </div>
  );
});
