import { lazy, memo, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import type {
  BookingResource,
  GameDeviceType,
  PaymentAvailabilityMode,
  ResourceKind,
  ResourceServiceOverride,
  SeatingZone,
  ServiceItem,
  Tenant,
} from '@/src/types/contracts';
import {
  type CategoryTerms,
  getVerticalResourceConfig,
} from '@/src/lib/terminology';
import { toPersianDigits } from '@/src/lib/booking';
import type { ConfirmDialogState } from '@/src/components/ui/ConfirmDialog';
import { scrollElementBelowStickyChrome } from '@/src/lib/scroll';
import {
  GAME_DEVICE_META,
  type SpaceItemEditorFormProps,
} from '@/src/components/manager/SpaceItemEditorForm';

export { GAME_DEVICE_META };

const SpaceCafeBuilderSection = lazy(() =>
  import('@/src/components/manager/SpaceCafeBuilderSection').then((m) => ({
    default: m.SpaceCafeBuilderSection,
  })),
);

const SpaceGameNetBuilderSection = lazy(() =>
  import('@/src/components/manager/SpaceGameNetBuilderSection').then((m) => ({
    default: m.SpaceGameNetBuilderSection,
  })),
);

const SpaceVerticalResourceSection = lazy(() =>
  import('@/src/components/manager/SpaceVerticalResourceSection').then((m) => ({
    default: m.SpaceVerticalResourceSection,
  })),
);

interface SpaceAndStationManagerProps {
  tenant: Tenant;
  resources: BookingResource[];
  services?: ServiceItem[];
  terms: CategoryTerms;
  canUseCafePlanner: boolean;
  canUseGameNetPlanner: boolean;
  onGoToPlans: () => void;
  onUpdateTenantProfile: (tenant: Tenant) => void;
  onSaveResource: (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => void;
  onQuickAddService?: (name: string) => void;
  onDeleteResource?: (resourceId: string) => void;
  onReplaceZoneTables?: (
    tenantId: string,
    zone: 'indoor' | 'outdoor',
    count: number,
    seatsPerTable: number,
  ) => void;
  onRequestConfirm: (state: ConfirmDialogState) => void;
}

export const SpaceAndStationManager = memo(function SpaceAndStationManager({
  tenant,
  resources,
  services = [],
  terms,
  canUseCafePlanner,
  canUseGameNetPlanner,
  onGoToPlans,
  onUpdateTenantProfile,
  onSaveResource,
  onQuickAddService,
  onDeleteResource,
  onReplaceZoneTables,
  onRequestConfirm,
}: SpaceAndStationManagerProps) {
  const isCafe = terms.isCafeOrRestaurant;
  const isGameNet = terms.isGameNet;
  const verticalConfig = getVerticalResourceConfig(terms.vertical);

  const existingIndoor = useMemo(
    () =>
      resources
        .filter((r) => r.kind === 'table' || r.zone === 'indoor' || r.zone === 'outdoor')
        .filter((r) => (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === 'indoor'),
    [resources],
  );
  const existingOutdoor = useMemo(
    () => resources.filter((r) => r.zone === 'outdoor'),
    [resources],
  );

  const [activeFormScope, setActiveFormScope] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formHighlight, setFormHighlight] = useState(false);
  const editorFormRef = useRef<HTMLFormElement | null>(null);

  const focusFormBelowSticky = useCallback(() => {
    setFormHighlight(true);
    window.setTimeout(() => {
      scrollElementBelowStickyChrome(editorFormRef.current, { focusInput: true, extraPadding: 18 });
    }, 60);
    window.setTimeout(() => setFormHighlight(false), 1400);
  }, []);

  const [name, setName] = useState('');
  const [tableCode, setTableCode] = useState('');
  const [seats, setSeats] = useState('4');
  const [capacity, setCapacity] = useState('1');
  const [price, setPrice] = useState('150000');
  const [pricingBasis, setPricingBasis] = useState<'per_table' | 'per_person'>('per_table');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [bookingMode, setBookingMode] = useState<'online_and_walkin' | 'online_only'>('online_and_walkin');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [genericKind, setGenericKind] = useState<ResourceKind>(verticalConfig.defaultKind);
  const [useCustomKind, setUseCustomKind] = useState(false);
  const [customKindLabel, setCustomKindLabel] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [depositPercent, setDepositPercent] = useState('0');
  const [freeCancelHours, setFreeCancelHours] = useState('0');
  const [noShowPenaltyPercent, setNoShowPenaltyPercent] = useState('0');
  const [allowInPersonPayment, setAllowInPersonPayment] = useState<PaymentAvailabilityMode>('inherit');
  const [serviceOverrides, setServiceOverrides] = useState<Record<string, ResourceServiceOverride>>({});

  const resetForm = useCallback(() => {
    setActiveFormScope(null);
    setEditingId(null);
    setName('');
    setTableCode('');
    setSeats('4');
    setCapacity('1');
    setPrice('150000');
    setPricingBasis('per_table');
    setDiscountPercent('0');
    setDurationMinutes('90');
    setMinOrderAmount('');
    setBookingMode('online_and_walkin');
    setDescription('');
    setAmenities([]);
    setGenericKind(verticalConfig.defaultKind);
    setUseCustomKind(false);
    setCustomKindLabel('');
    setSpecialty('');
    setServiceIds([]);
    setDepositPercent('0');
    setFreeCancelHours('0');
    setNoShowPenaltyPercent('0');
    setAllowInPersonPayment('inherit');
    setServiceOverrides({});
  }, [verticalConfig.defaultKind]);

  const openEditResource = useCallback(
    (res: BookingResource, scope: string) => {
      setActiveFormScope(scope);
      setEditingId(res.id);
      setName(res.name);
      setTableCode(res.tableCode ?? '');
      setSeats(String(res.seats ?? res.capacity ?? 2));
      setCapacity(String(res.capacity ?? 1));
      setPrice(String(res.price ?? 0));
      setPricingBasis(res.pricingBasis === 'per_person' ? 'per_person' : 'per_table');
      setDiscountPercent(String(res.discountPercent ?? 0));
      setDurationMinutes(String(res.durationMinutes ?? (isGameNet ? 120 : 90)));
      setMinOrderAmount(res.minOrderAmount ? String(res.minOrderAmount) : '');
      setBookingMode(res.bookingMode ?? 'online_and_walkin');
      setDescription(res.description ?? '');
      setAmenities(res.amenities ?? []);
      setGenericKind(res.kind);
      setUseCustomKind(Boolean(res.customKindLabel?.trim()));
      setCustomKindLabel(res.customKindLabel ?? '');
      setSpecialty(res.specialty ?? '');
      setServiceIds(res.serviceIds ?? []);
      setDepositPercent(String(res.depositPercent ?? 0));
      setFreeCancelHours(String(res.freeCancelHours ?? 0));
      setNoShowPenaltyPercent(String(res.noShowPenaltyPercent ?? 0));
      setAllowInPersonPayment(res.allowInPersonPayment ?? 'inherit');
      setServiceOverrides(res.serviceOverrides ?? {});
      focusFormBelowSticky();
    },
    [focusFormBelowSticky, isGameNet],
  );

  const openNewForCafeZone = useCallback(
    (zone: SeatingZone) => {
      const countInZone = zone === 'outdoor' ? existingOutdoor.length : existingIndoor.length;
      setEditingId(null);
      setActiveFormScope(zone);
      setName(`میز ${zone === 'outdoor' ? 'فضای باز' : 'سالن'} ${toPersianDigits(countInZone + 1)}`);
      setTableCode(`${zone === 'outdoor' ? 'O' : 'I'}${countInZone + 1}`);
      setSeats(zone === 'outdoor' ? '2' : '4');
      setCapacity('1');
      setPrice('150000');
      setPricingBasis('per_table');
      setDiscountPercent('0');
      setDurationMinutes('90');
      setMinOrderAmount('');
      setBookingMode('online_and_walkin');
      setDescription('');
      setAmenities(zone === 'outdoor' ? ['فضای سبز'] : ['پریز برق']);
      focusFormBelowSticky();
    },
    [existingIndoor.length, existingOutdoor.length, focusFormBelowSticky],
  );

  const openNewForGameDevice = useCallback(
    (device: GameDeviceType) => {
      const meta = GAME_DEVICE_META.find((d) => d.id === device) ?? GAME_DEVICE_META[0];
      const count = resources.filter((r) => r.deviceType === device).length;
      setEditingId(null);
      setActiveFormScope(device);
      setName(`${meta.shortLabel} شماره ${toPersianDigits(count + 1)}`);
      setTableCode(`${meta.prefix}-${count + 1}`);
      setSeats(String(meta.defaultSeats));
      setCapacity('1');
      setPrice(String(meta.defaultPrice));
      setPricingBasis(device === 'pc' ? 'per_person' : 'per_table');
      setDiscountPercent('0');
      setDurationMinutes('120');
      setMinOrderAmount('');
      setBookingMode('online_and_walkin');
      setDescription('');
      setAmenities(device === 'pc' ? ['مانیتور ۲۴۰ هرتز'] : ['۲ دسته اصلی']);
      focusFormBelowSticky();
    },
    [focusFormBelowSticky, resources],
  );

  const handleSaveItem = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (name.trim().length < 2) return;
      const seatsNum = Math.max(1, Math.min(20, parseInt(seats, 10) || 1));
      const capNum = Math.max(1, Math.min(50, parseInt(capacity, 10) || 1));
      const priceNum = Math.max(0, parseInt(price, 10) || 0);
      const discNum = Math.max(0, Math.min(90, parseInt(discountPercent, 10) || 0));
      const durNum = Math.max(15, Math.min(720, parseInt(durationMinutes, 10) || 90));
      const minOrderNum = minOrderAmount.trim() ? Math.max(0, parseInt(minOrderAmount, 10) || 0) : undefined;
      const depNum = Math.max(0, Math.min(100, parseInt(depositPercent, 10) || 0));
      const cancelHrsNum = Math.max(0, Math.min(168, parseInt(freeCancelHours, 10) || 0));
      const noShowNum = Math.max(0, Math.min(100, parseInt(noShowPenaltyPercent, 10) || 0));
      const existing = editingId ? resources.find((r) => r.id === editingId) : undefined;

      if (isCafe && (activeFormScope === 'indoor' || activeFormScope === 'outdoor')) {
        onSaveResource(tenant.id, {
          ...(editingId ? { id: editingId } : {}),
          name: name.trim(),
          kind: existing?.kind === 'room' ? 'room' : 'table',
          capacity: 1,
          zone: activeFormScope,
          seats: seatsNum,
          tableCode: tableCode.trim() || undefined,
          price: priceNum,
          pricingBasis,
          discountPercent: discNum,
          durationMinutes: durNum,
          minOrderAmount: minOrderNum,
          bookingMode,
          description: description.trim() || undefined,
          amenities: amenities.length > 0 ? amenities : undefined,
          depositPercent: depNum > 0 ? depNum : undefined,
          freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
          noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
          allowInPersonPayment: allowInPersonPayment === 'inherit' ? undefined : allowInPersonPayment,
          serviceIds: existing?.serviceIds,
          isActive: existing ? existing.isActive : true,
        });
        resetForm();
        return;
      }

      if (isGameNet && activeFormScope && activeFormScope !== 'generic') {
        const dev = activeFormScope as GameDeviceType;
        onSaveResource(tenant.id, {
          ...(editingId ? { id: editingId } : {}),
          name: name.trim(),
          kind: dev === 'ps5' || dev === 'ps4' || dev === 'vr' ? (existing?.kind ?? 'room') : 'system',
          deviceType: dev,
          capacity: capNum,
          seats: seatsNum,
          tableCode: tableCode.trim() || undefined,
          price: priceNum,
          pricingBasis,
          discountPercent: discNum,
          durationMinutes: durNum,
          bookingMode,
          description: description.trim() || undefined,
          amenities: amenities.length > 0 ? amenities : undefined,
          depositPercent: depNum > 0 ? depNum : undefined,
          freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
          noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
          allowInPersonPayment: allowInPersonPayment === 'inherit' ? undefined : allowInPersonPayment,
          serviceIds: existing?.serviceIds,
          isActive: existing ? existing.isActive : true,
        });
        resetForm();
        return;
      }

      const priceNumVertical =
        verticalConfig.supportsDedicatedPricing && price.trim() !== ''
          ? Math.max(0, parseInt(price, 10) || 0)
          : existing?.price;

      onSaveResource(tenant.id, {
        ...(editingId ? { id: editingId } : {}),
        name: name.trim(),
        specialty: specialty.trim() || undefined,
        kind: genericKind,
        customKindLabel: useCustomKind && customKindLabel.trim() ? customKindLabel.trim() : undefined,
        capacity: capNum,
        tableCode: tableCode.trim() || undefined,
        ...(verticalConfig.supportsSeats ? { seats: seatsNum } : {}),
        ...(verticalConfig.supportsDedicatedPricing
          ? {
              price: priceNumVertical && priceNumVertical > 0 ? priceNumVertical : undefined,
              pricingBasis,
              discountPercent: discNum > 0 ? discNum : undefined,
              durationMinutes: durNum,
            }
          : {}),
        bookingMode,
        description: description.trim() || undefined,
        amenities: amenities.length > 0 ? amenities : undefined,
        serviceIds: serviceIds.length > 0 ? serviceIds : undefined,
        depositPercent: depNum > 0 ? depNum : undefined,
        freeCancelHours: cancelHrsNum > 0 ? cancelHrsNum : undefined,
        noShowPenaltyPercent: noShowNum > 0 ? noShowNum : undefined,
        allowInPersonPayment: allowInPersonPayment === 'inherit' ? undefined : allowInPersonPayment,
        serviceOverrides: Object.keys(serviceOverrides).length > 0 ? serviceOverrides : undefined,
        isActive: existing ? existing.isActive : true,
      });
      resetForm();
    },
    [
      activeFormScope,
      allowInPersonPayment,
      amenities,
      bookingMode,
      capacity,
      customKindLabel,
      depositPercent,
      description,
      discountPercent,
      durationMinutes,
      editingId,
      freeCancelHours,
      genericKind,
      isCafe,
      isGameNet,
      minOrderAmount,
      name,
      noShowPenaltyPercent,
      onSaveResource,
      price,
      pricingBasis,
      resetForm,
      resources,
      seats,
      serviceIds,
      serviceOverrides,
      specialty,
      tableCode,
      tenant.id,
      useCustomKind,
      verticalConfig.supportsDedicatedPricing,
      verticalConfig.supportsSeats,
    ],
  );

  const applyQuickPreset = useCallback(
    (preset: (typeof verticalConfig.quickPresets)[number]) => {
      const sameKindCount = resources.filter((r) => r.kind === preset.kind).length;
      setEditingId(null);
      setActiveFormScope('generic');
      setName(`${preset.label} ${toPersianDigits(sameKindCount + 1)}`);
      setGenericKind(preset.kind);
      setSpecialty(preset.specialty);
      setTableCode(`${preset.codePrefix}-${sameKindCount + 1}`);
      setCapacity('1');
      setSeats(verticalConfig.supportsSeats ? '4' : '1');
      setAmenities(preset.amenities);
      setServiceIds([]);
      setDescription('');
      setDepositPercent('0');
      setFreeCancelHours('0');
      setNoShowPenaltyPercent('0');
      focusFormBelowSticky();
    },
    [focusFormBelowSticky, resources, verticalConfig.supportsSeats],
  );

  const editorFormProps: Omit<SpaceItemEditorFormProps, 'submitLabel' | 'amenityChoices' | 'showMinOrder'> = {
    editorFormRef,
    formHighlight,
    isCafe,
    editingId,
    terms,
    name,
    setName,
    tableCode,
    setTableCode,
    seats,
    setSeats,
    capacity,
    setCapacity,
    price,
    setPrice,
    pricingBasis,
    setPricingBasis,
    discountPercent,
    setDiscountPercent,
    durationMinutes,
    setDurationMinutes,
    minOrderAmount,
    setMinOrderAmount,
    bookingMode,
    setBookingMode,
    description,
    setDescription,
    amenities,
    setAmenities,
    depositPercent,
    setDepositPercent,
    freeCancelHours,
    setFreeCancelHours,
    noShowPenaltyPercent,
    setNoShowPenaltyPercent,
    allowInPersonPayment,
    setAllowInPersonPayment,
    onSubmit: handleSaveItem,
    onCancel: resetForm,
  };

  return (
    <Suspense fallback={<div className="kk-surface rounded-2xl h-48 animate-pulse" />}>
      {isCafe ? (
        <SpaceCafeBuilderSection
          tenant={tenant}
          existingIndoor={existingIndoor}
          existingOutdoor={existingOutdoor}
          canUseCafePlanner={canUseCafePlanner}
          activeFormScope={activeFormScope}
          onGoToPlans={onGoToPlans}
          onUpdateTenantProfile={onUpdateTenantProfile}
          onSaveResource={onSaveResource}
          onDeleteResource={onDeleteResource}
          onReplaceZoneTables={onReplaceZoneTables}
          onRequestConfirm={onRequestConfirm}
          onOpenNewForZone={openNewForCafeZone}
          onOpenEditResource={openEditResource}
          editorFormProps={editorFormProps}
        />
      ) : isGameNet ? (
        <SpaceGameNetBuilderSection
          tenant={tenant}
          resources={resources}
          canUseGameNetPlanner={canUseGameNetPlanner}
          activeFormScope={activeFormScope}
          onGoToPlans={onGoToPlans}
          onUpdateTenantProfile={onUpdateTenantProfile}
          onSaveResource={onSaveResource}
          onDeleteResource={onDeleteResource}
          onRequestConfirm={onRequestConfirm}
          onOpenNewForDevice={openNewForGameDevice}
          onOpenEditResource={openEditResource}
          editorFormProps={editorFormProps}
        />
      ) : (
        <SpaceVerticalResourceSection
          tenant={tenant}
          resources={resources}
          services={services}
          verticalConfig={verticalConfig}
          editorFormRef={editorFormRef}
          formHighlight={formHighlight}
          editingId={editingId}
          setActiveFormScope={setActiveFormScope}
          name={name}
          setName={setName}
          tableCode={tableCode}
          setTableCode={setTableCode}
          genericKind={genericKind}
          setGenericKind={setGenericKind}
          useCustomKind={useCustomKind}
          setUseCustomKind={setUseCustomKind}
          customKindLabel={customKindLabel}
          setCustomKindLabel={setCustomKindLabel}
          specialty={specialty}
          setSpecialty={setSpecialty}
          capacity={capacity}
          setCapacity={setCapacity}
          seats={seats}
          setSeats={setSeats}
          price={price}
          setPrice={setPrice}
          pricingBasis={pricingBasis}
          setPricingBasis={setPricingBasis}
          durationMinutes={durationMinutes}
          setDurationMinutes={setDurationMinutes}
          bookingMode={bookingMode}
          setBookingMode={setBookingMode}
          description={description}
          setDescription={setDescription}
          serviceIds={serviceIds}
          setServiceIds={setServiceIds}
          amenities={amenities}
          setAmenities={setAmenities}
          depositPercent={depositPercent}
          setDepositPercent={setDepositPercent}
          freeCancelHours={freeCancelHours}
          setFreeCancelHours={setFreeCancelHours}
          noShowPenaltyPercent={noShowPenaltyPercent}
          setNoShowPenaltyPercent={setNoShowPenaltyPercent}
          allowInPersonPayment={allowInPersonPayment}
          setAllowInPersonPayment={setAllowInPersonPayment}
          serviceOverrides={serviceOverrides}
          setServiceOverrides={setServiceOverrides}
          onSaveItem={handleSaveItem}
          onResetForm={resetForm}
          onApplyQuickPreset={applyQuickPreset}
          onOpenEditResource={openEditResource}
          onQuickAddService={onQuickAddService}
          onSaveResource={onSaveResource}
          onDeleteResource={onDeleteResource}
          onRequestConfirm={onRequestConfirm}
        />
      )}
    </Suspense>
  );
});
