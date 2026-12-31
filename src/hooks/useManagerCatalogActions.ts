import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { canUserManageTenant, getPlanUsage, hasFeature } from '@/src/lib/access';
import { apiClient, isWordPressApiEnabled } from '@/src/lib/apiClient';
import { DEFAULT_FINANCE_CONFIG } from '@/src/lib/analyticsEngine';
import { toPersianDigits } from '@/src/lib/booking';
import { createDefaultSmsRules, DEFAULT_LOYALTY_CONFIG } from '@/src/lib/marketingAndOffers';
import { DEFAULT_NFC_STAND_CONFIG } from '@/src/lib/nfcStand';
import type { ToastType } from '@/src/components/ui/ToastHost';
import type {
  BookingResource,
  CustomerCrmRecord,
  DiscountCode,
  GalleryAlbum,
  GalleryItemType,
  GiftCard,
  KeyKhalieDatabase,
  LoyaltyConfig,
  NfcStandConfig,
  ServiceItem,
  ServicePackage,
  SmsAutomationRule,
  Tenant,
  TenantFinanceConfig,
  TenantGrowthConfig,
  User,
} from '@/src/types/contracts';

interface UseManagerCatalogActionsArgs {
  db: KeyKhalieDatabase;
  setDb: Dispatch<SetStateAction<KeyKhalieDatabase>>;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
}

export function useManagerCatalogActions({
  db,
  setDb,
  updateDb,
  currentUser,
  pushToast,
}: UseManagerCatalogActionsArgs) {
  const canManageTenantId = useCallback(
    (
      tenantId: string,
      permission: import('@/src/types/contracts').BranchPermissionKey = 'action:edit_catalog',
    ) => canUserManageTenant(db, currentUser, tenantId, permission),
    [db, currentUser],
  );

  const handleAddService = (tenantId: string, data: Omit<ServiceItem, 'id' | 'tenantId'>) => {
    if (!canManageTenantId(tenantId)) {
      pushToast('شما مجاز به افزودن خدمت برای این کسب‌وکار نیستید.', 'error');
      return;
    }
    const tenant = db.tenants.find((t) => t.id === tenantId);
    const usage = getPlanUsage(db, tenant);
    if (!usage.canAddService) {
      pushToast('سقف تعداد خدمات در پلن فعلی تکمیل شده است.', 'error');
      return;
    }
    const newSvc: ServiceItem = {
      ...data,
      id: `s-${Date.now()}`,
      tenantId,
    };
    updateDb((prev) => ({ ...prev, services: [...prev.services, newSvc] }));
    if (isWordPressApiEnabled()) {
      void apiClient.saveService(newSvc).catch(() => undefined);
    }
    pushToast(`خدمت «${newSvc.name}» اضافه شد.`);
  };

  const handleUpdateService = (service: ServiceItem) => {
    if (!canManageTenantId(service.tenantId)) {
      pushToast('شما مجاز به ویرایش این خدمت نیستید.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === service.id ? service : s)),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.saveService(service).catch(() => undefined);
    }
    pushToast('اطلاعات خدمت ذخیره شد.');
  };

  const handleDeleteService = (serviceId: string) => {
    const existing = db.services.find((s) => s.id === serviceId);
    if (!existing) return;
    if (!canManageTenantId(existing.tenantId)) {
      pushToast('شما مجاز به حذف این خدمت نیستید.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== serviceId),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.deleteService(serviceId).catch(() => undefined);
    }
    pushToast('خدمت حذف شد.', 'info');
  };

  const handleSaveResource = (
    tenantId: string,
    resource: Omit<BookingResource, 'id' | 'tenantId'> & { id?: string },
  ) => {
    if (!canManageTenantId(tenantId)) {
      pushToast('مجاز به ویرایش منابع این کسب‌وکار نیستید.', 'error');
      return;
    }
    const isEdit = Boolean(resource.id);
    const saved: BookingResource = {
      id: resource.id ?? `res-${Date.now()}`,
      tenantId,
      name: resource.name,
      specialty: resource.specialty?.trim() || undefined,
      kind: resource.kind,
      capacity: Math.max(1, resource.capacity),
      serviceIds: resource.serviceIds,
      zone: resource.zone,
      seats: resource.seats,
      tableCode: resource.tableCode,
      price: typeof resource.price === 'number' ? Math.max(0, resource.price) : undefined,
      pricingBasis: resource.pricingBasis,
      discountPercent:
        typeof resource.discountPercent === 'number'
          ? Math.max(0, Math.min(90, resource.discountPercent))
          : undefined,
      durationMinutes:
        typeof resource.durationMinutes === 'number' && resource.durationMinutes >= 15
          ? Math.min(720, resource.durationMinutes)
          : undefined,
      description: resource.description?.trim() || undefined,
      amenities:
        Array.isArray(resource.amenities) && resource.amenities.length > 0
          ? resource.amenities
          : undefined,
      minOrderAmount:
        typeof resource.minOrderAmount === 'number' && resource.minOrderAmount > 0
          ? resource.minOrderAmount
          : undefined,
      deviceType: resource.deviceType,
      bookingMode: resource.bookingMode,
      depositPercent:
        typeof resource.depositPercent === 'number' && resource.depositPercent > 0
          ? Math.min(100, Math.round(resource.depositPercent))
          : undefined,
      freeCancelHours:
        typeof resource.freeCancelHours === 'number' && resource.freeCancelHours > 0
          ? Math.min(168, Math.round(resource.freeCancelHours))
          : undefined,
      noShowPenaltyPercent:
        typeof resource.noShowPenaltyPercent === 'number' && resource.noShowPenaltyPercent > 0
          ? Math.min(100, Math.round(resource.noShowPenaltyPercent))
          : undefined,
      allowInPersonPayment:
        resource.allowInPersonPayment === 'enabled' || resource.allowInPersonPayment === 'disabled'
          ? resource.allowInPersonPayment
          : undefined,
      serviceOverrides:
        resource.serviceOverrides && Object.keys(resource.serviceOverrides).length > 0
          ? resource.serviceOverrides
          : undefined,
      customKindLabel: resource.customKindLabel?.trim() || undefined,
      isActive: resource.isActive,
    };
    updateDb((prev) => ({
      ...prev,
      resources: isEdit
        ? (prev.resources ?? []).map((r) => (r.id === saved.id ? saved : r))
        : [...(prev.resources ?? []), saved],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .saveResource(isEdit ? saved : { ...resource, tenantId })
        .catch(() => undefined);
    }
    pushToast(isEdit ? 'تغییرات ذخیره شد.' : `«${saved.name}» اضافه شد.`);
  };

  const handleDeleteResource = (resourceId: string) => {
    const existing = (db.resources ?? []).find((r) => r.id === resourceId);
    if (!existing || !canManageTenantId(existing.tenantId)) return;
    updateDb((prev) => ({
      ...prev,
      resources: (prev.resources ?? []).filter((r) => r.id !== resourceId),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.deleteResource(resourceId).catch(() => undefined);
    }
    pushToast('مورد انتخاب‌شده حذف شد.', 'info');
  };

  const handleReplaceZoneTables = (
    tenantId: string,
    zone: 'indoor' | 'outdoor',
    count: number,
    seatsPerTable: number,
  ) => {
    if (!canManageTenantId(tenantId)) {
      pushToast('مجاز به ویرایش میزهای این کسب‌وکار نیستید.', 'error');
      return;
    }
    const safeCount = Math.max(0, Math.min(30, Math.floor(count)));
    const safeSeats = Math.max(1, Math.min(20, Math.floor(seatsPerTable)));
    const prefix = zone === 'outdoor' ? 'O' : 'I';
    const zoneLabel = zone === 'outdoor' ? 'تراس' : 'سالن';
    const now = Date.now();

    const prevResources = db.resources ?? [];
    const existingZoneTables = prevResources.filter(
      (r) =>
        r.tenantId === tenantId &&
        r.kind === 'table' &&
        (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === zone,
    );

    const nextZoneTables: BookingResource[] = [];
    for (let i = 0; i < safeCount; i += 1) {
      const existing = existingZoneTables[i];
      const num = i + 1;
      nextZoneTables.push({
        id: existing?.id ?? `res-${now}-${zone}-${num}`,
        tenantId,
        name: existing?.name || `میز ${zoneLabel} ${toPersianDigits(num)}`,
        kind: 'table',
        capacity: 1,
        zone,
        seats: safeSeats,
        tableCode: existing?.tableCode || `${prefix}${num}`,
        serviceIds: existing?.serviceIds,
        isActive: existing ? existing.isActive : true,
      });
    }

    const removedTables = existingZoneTables.slice(safeCount);

    updateDb((prev) => ({
      ...prev,
      resources: [
        ...(prev.resources ?? []).filter(
          (r) =>
            !(
              r.tenantId === tenantId &&
              r.kind === 'table' &&
              (r.zone === 'outdoor' ? 'outdoor' : 'indoor') === zone
            ),
        ),
        ...nextZoneTables,
      ],
    }));

    if (isWordPressApiEnabled()) {
      for (const rem of removedTables) {
        void apiClient.deleteResource(rem.id).catch(() => undefined);
      }
      for (const tbl of nextZoneTables) {
        const isExisting = existingZoneTables.some((e) => e.id === tbl.id);
        void apiClient
          .saveResource(
            isExisting
              ? tbl
              : {
                  tenantId: tbl.tenantId,
                  name: tbl.name,
                  kind: tbl.kind,
                  capacity: tbl.capacity,
                  zone: tbl.zone,
                  seats: tbl.seats,
                  tableCode: tbl.tableCode,
                  isActive: tbl.isActive,
                },
          )
          .catch(() => undefined);
      }
    }

    const spaceTitle = zone === 'outdoor' ? 'فضای باز' : 'فضای بسته';
    pushToast(
      safeCount > 0
        ? `چیدمان ${spaceTitle} به‌روزرسانی شد (${toPersianDigits(safeCount)} میز ${toPersianDigits(safeSeats)} نفره).`
        : `تمام میزهای ${spaceTitle} حذف شدند.`,
    );
  };

  const handleAddGalleryItem = (
    tenantId: string,
    payload: {
      title: string;
      caption: string;
      imageUrl: string;
      images?: string[];
      galleryType?: 'gallery' | 'portfolio';
      serviceName?: string;
      albumId?: string;
    },
  ) => {
    if (!canManageTenantId(tenantId)) {
      pushToast('شما مجاز به ویرایش گالری این کسب‌وکار نیستید.', 'error');
      return;
    }
    const tenant = db.tenants.find((t) => t.id === tenantId);
    const usage = getPlanUsage(db, tenant);
    if (!usage.canAddGallery) {
      pushToast('سقف تصاویر گالری در پلن فعلی پر شده یا این قابلیت غیرفعال است.', 'error');
      return;
    }
    const galleryType: GalleryItemType =
      payload.galleryType === 'portfolio' ? 'portfolio' : 'gallery';
    const serviceName =
      galleryType === 'portfolio' && payload.serviceName?.trim()
        ? payload.serviceName.trim()
        : undefined;
    const albumId =
      galleryType === 'gallery' && payload.albumId?.trim()
        ? payload.albumId.trim()
        : undefined;
    const uniqueImages = Array.from(
      new Set([payload.imageUrl, ...(payload.images ?? [])].filter((u) => Boolean(u && u.trim()))),
    );
    const coverUrl = uniqueImages[0] ?? payload.imageUrl;
    const newItem = {
      id: `g-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      tenantId,
      albumId,
      title: payload.title,
      caption: payload.caption,
      imageUrl: coverUrl,
      ...(galleryType === 'portfolio' && uniqueImages.length > 0 ? { images: uniqueImages } : {}),
      galleryType,
      serviceName,
      isVisible: true,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      gallery: [newItem, ...prev.gallery],
    }));
    if (isWordPressApiEnabled()) {
      void apiClient
        .addGalleryItem({
          tenantId,
          albumId,
          title: payload.title,
          caption: payload.caption,
          imageUrl: coverUrl,
          images: galleryType === 'portfolio' && uniqueImages.length > 0 ? uniqueImages : undefined,
          galleryType,
          serviceName,
          isVisible: true,
        })
        .catch(() => undefined);
    }
    pushToast(
      galleryType === 'portfolio' ? 'نمونه‌کار با موفقیت ثبت شد.' : 'تصویر به گالری محیط اضافه شد.',
    );
  };

  const handleSaveGalleryAlbum = (
    tenantId: string,
    payload: {
      id?: string;
      title: string;
      description?: string;
      coverImage?: string;
      isVisible?: boolean;
    },
  ) => {
    if (!canManageTenantId(tenantId)) {
      pushToast('شما مجاز به مدیریت آلبوم‌های این کسب‌وکار نیستید.', 'error');
      return;
    }
    const tenant = db.tenants.find((t) => t.id === tenantId);
    if (!hasFeature(db, tenant, 'multi_gallery_albums')) {
      pushToast('ساخت آلبوم‌های متعدد نیازمند پلن حرفه‌ای یا رشد است.', 'error');
      return;
    }
    const title = payload.title.trim();
    if (!title) return;
    updateDb((prev) => {
      const currentAlbums = prev.galleryAlbums ?? [];
      if (payload.id) {
        return {
          ...prev,
          galleryAlbums: currentAlbums.map((a) =>
            a.id === payload.id && a.tenantId === tenantId
              ? {
                  ...a,
                  title,
                  description: payload.description?.trim() || undefined,
                  coverImage: payload.coverImage || a.coverImage,
                  isVisible: payload.isVisible ?? a.isVisible,
                }
              : a,
          ),
        };
      }
      const nextSort =
        currentAlbums
          .filter((a) => a.tenantId === tenantId)
          .reduce((m, a) => Math.max(m, a.sortOrder ?? 0), 0) + 1;
      const newAlbum: GalleryAlbum = {
        id: `alb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        tenantId,
        title,
        description: payload.description?.trim() || undefined,
        coverImage: payload.coverImage || undefined,
        sortOrder: nextSort,
        isVisible: payload.isVisible ?? true,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        galleryAlbums: [...currentAlbums, newAlbum],
      };
    });
    pushToast(payload.id ? 'آلبوم گالری ویرایش شد.' : 'آلبوم جدید با موفقیت ساخته شد.');
  };

  const handleDeleteGalleryAlbum = (tenantId: string, albumId: string) => {
    if (!canManageTenantId(tenantId)) return;
    updateDb((prev) => ({
      ...prev,
      galleryAlbums: (prev.galleryAlbums ?? []).filter(
        (a) => !(a.id === albumId && a.tenantId === tenantId),
      ),
      gallery: prev.gallery.map((g) =>
        g.tenantId === tenantId && g.albumId === albumId ? { ...g, albumId: undefined } : g,
      ),
    }));
    pushToast('آلبوم حذف شد و تصاویر آن به حالت عمومی منتقل شدند.');
  };

  const handleUpdateGalleryItemAlbum = (itemId: string, albumId?: string) => {
    const existing = db.gallery.find((g) => g.id === itemId);
    if (!existing || !canManageTenantId(existing.tenantId)) return;
    updateDb((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g) =>
        g.id === itemId ? { ...g, albumId: albumId || undefined } : g,
      ),
    }));
    pushToast('آلبوم تصویر به‌روزرسانی شد.');
  };

  const handleUpdateGalleryItemImages = (itemId: string, nextImages: string[]) => {
    const existing = db.gallery.find((g) => g.id === itemId);
    if (!existing || !canManageTenantId(existing.tenantId)) return;
    const clean = Array.from(new Set(nextImages.map((u) => u.trim()).filter(Boolean))).slice(0, 12);
    if (clean.length === 0) {
      pushToast('هر نمونه‌کار باید حداقل یک تصویر داشته باشد.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g) =>
        g.id === itemId ? { ...g, imageUrl: clean[0], images: clean } : g,
      ),
    }));
    pushToast(`تصاویر نمونه‌کار به‌روزرسانی شد (${toPersianDigits(clean.length)} عکس).`);
  };

  const handleToggleGalleryVisibility = (id: string) => {
    const existing = db.gallery.find((g) => g.id === id);
    if (!existing || !canManageTenantId(existing.tenantId)) return;
    updateDb((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g) => (g.id === id ? { ...g, isVisible: !g.isVisible } : g)),
    }));
  };

  const handleDeleteGalleryItem = (id: string) => {
    const existing = db.gallery.find((g) => g.id === id);
    if (!existing || !canManageTenantId(existing.tenantId)) return;
    updateDb((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((g) => g.id !== id),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.deleteGalleryItem(id).catch(() => undefined);
    }
    pushToast('تصویر از گالری حذف شد.', 'info');
  };

  const handleUpdateTenantProfile = (updated: Tenant) => {
    if (!canManageTenantId(updated.id)) {
      pushToast('شما مجاز به ویرایش این کسب‌وکار نیستید.', 'error');
      return;
    }
    updateDb((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === updated.id ? updated : t)),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.updateTenant(updated).catch(() => undefined);
    }
    pushToast('ظاهر و تنظیمات کسب‌وکار ذخیره شد.');
  };

  const handleSaveCustomerCrm = (record: CustomerCrmRecord) => {
    if (!canManageTenantId(record.tenantId, 'tab:customers')) {
      pushToast('شما مجاز به ویرایش پرونده مشتریان این کسب‌وکار نیستید.', 'error');
      return;
    }
    updateDb((prev) => {
      const existing = prev.customerCrm ?? [];
      const idx = existing.findIndex(
        (r) => r.tenantId === record.tenantId && r.phone === record.phone,
      );
      const next =
        idx >= 0
          ? existing.map((r, i) => (i === idx ? record : r))
          : [...existing, record];
      return { ...prev, customerCrm: next };
    });
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantCustomerCrm(record.tenantId, record).catch(() => undefined);
    }
    pushToast('پرونده مشتری با موفقیت ذخیره شد.');
  };

  const handleHydrateTenantCrm = useCallback(
    (tenantId: string) => {
      if (!isWordPressApiEnabled() || !canManageTenantId(tenantId, 'tab:customers')) return;
      void apiClient
        .fetchTenantCrm(tenantId)
        .then((records) => {
          if (!records) return;
          setDb((prev) => {
            const others = (prev.customerCrm ?? []).filter((r) => r.tenantId !== tenantId);
            return { ...prev, customerCrm: [...others, ...records] };
          });
        })
        .catch(() => undefined);
    },
    [canManageTenantId, setDb],
  );

  const upsertTenantGrowth = (
    tenantId: string,
    patch: Partial<TenantGrowthConfig>,
    successMsg: string,
    requiredPermission: import('@/src/types/contracts').BranchPermissionKey = 'action:edit_catalog',
  ) => {
    if (!canManageTenantId(tenantId, requiredPermission)) {
      pushToast('شما مجاز به ویرایش این تنظیمات نیستید.', 'error');
      return;
    }
    let nextRecord: TenantGrowthConfig | null = null;
    updateDb((prev) => {
      const list = prev.tenantGrowth ?? [];
      const cur = list.find((g) => g.tenantId === tenantId) ?? {
        tenantId,
        finance: DEFAULT_FINANCE_CONFIG,
        smsRules: createDefaultSmsRules(),
        loyalty: DEFAULT_LOYALTY_CONFIG,
        nfcStand: DEFAULT_NFC_STAND_CONFIG,
        updatedAt: new Date().toISOString(),
      };
      nextRecord = { ...cur, ...patch, updatedAt: new Date().toISOString() };
      const exists = list.some((g) => g.tenantId === tenantId);
      return {
        ...prev,
        tenantGrowth: exists
          ? list.map((g) => (g.tenantId === tenantId ? nextRecord! : g))
          : [...list, nextRecord!],
      };
    });
    if (isWordPressApiEnabled() && nextRecord) {
      void apiClient.saveTenantGrowth(tenantId, { growth: nextRecord }).catch(() => undefined);
    }
    pushToast(successMsg);
  };

  const handleHydrateTenantGrowth = useCallback(
    (tenantId: string) => {
      if (
        !isWordPressApiEnabled() ||
        (!canManageTenantId(tenantId, 'tab:analytics') &&
          !canManageTenantId(tenantId, 'tab:marketing') &&
          !canManageTenantId(tenantId, 'tab:offers') &&
          !canManageTenantId(tenantId, 'tab:branches'))
      ) {
        return;
      }
      void apiClient
        .fetchTenantGrowth(tenantId)
        .then((res) => {
          if (!res) return;
          setDb((prev) => ({
            ...prev,
            ...(res.growth
              ? {
                  tenantGrowth: [
                    ...(prev.tenantGrowth ?? []).filter((g) => g.tenantId !== tenantId),
                    res.growth,
                  ],
                }
              : {}),
            ...(Array.isArray(res.discountCodes)
              ? {
                  discountCodes: [
                    ...(prev.discountCodes ?? []).filter((d) => d.tenantId !== tenantId),
                    ...res.discountCodes,
                  ],
                }
              : {}),
            ...(Array.isArray(res.servicePackages)
              ? {
                  servicePackages: [
                    ...(prev.servicePackages ?? []).filter((p) => p.tenantId !== tenantId),
                    ...res.servicePackages,
                  ],
                }
              : {}),
            ...(Array.isArray(res.giftCards)
              ? {
                  giftCards: [
                    ...(prev.giftCards ?? []).filter((g) => g.tenantId !== tenantId),
                    ...res.giftCards,
                  ],
                }
              : {}),
          }));
        })
        .catch(() => undefined);
    },
    [canManageTenantId, setDb],
  );

  const handleSaveFinanceConfig = (tenantId: string, finance: TenantFinanceConfig) =>
    upsertTenantGrowth(tenantId, { finance }, 'تنظیمات محاسبه سود و هزینه ذخیره شد.', 'tab:analytics');

  const handleSaveSmsAndLoyalty = (
    tenantId: string,
    payload: { smsRules: SmsAutomationRule[]; loyalty: LoyaltyConfig },
  ) => upsertTenantGrowth(tenantId, payload, 'تنظیمات اتوماسیون پیامک و وفاداری ذخیره شد.', 'tab:marketing');

  const handleSaveNfcAndBranch = (
    tenantId: string,
    payload: { nfcStand: NfcStandConfig; branchLabel?: string },
  ) => upsertTenantGrowth(tenantId, payload, 'تنظیمات استند NFC و شعبه ذخیره شد.', 'tab:branches');

  const handleSaveDiscountCode = (item: DiscountCode) => {
    if (!canManageTenantId(item.tenantId, 'tab:offers')) return;
    let nextList: DiscountCode[] = [];
    updateDb((prev) => {
      const existing = prev.discountCodes ?? [];
      const exists = existing.some((d) => d.id === item.id);
      const updated = exists
        ? existing.map((d) => (d.id === item.id ? item : d))
        : [item, ...existing];
      nextList = updated.filter((d) => d.tenantId === item.tenantId);
      return { ...prev, discountCodes: updated };
    });
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(item.tenantId, { discountCodes: nextList }).catch(() => undefined);
    }
    pushToast('کد تخفیف ذخیره شد.');
  };

  const handleDeleteDiscountCode = (id: string) => {
    const target = (db.discountCodes ?? []).find((d) => d.id === id);
    if (!target || !canManageTenantId(target.tenantId, 'tab:offers')) return;
    const nextList = (db.discountCodes ?? []).filter(
      (d) => d.tenantId === target.tenantId && d.id !== id,
    );
    updateDb((prev) => ({
      ...prev,
      discountCodes: (prev.discountCodes ?? []).filter((d) => d.id !== id),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(target.tenantId, { discountCodes: nextList }).catch(() => undefined);
    }
    pushToast('کد تخفیف حذف شد.', 'info');
  };

  const handleSaveServicePackage = (item: ServicePackage) => {
    if (!canManageTenantId(item.tenantId, 'tab:offers')) return;
    let nextList: ServicePackage[] = [];
    updateDb((prev) => {
      const existing = prev.servicePackages ?? [];
      const exists = existing.some((p) => p.id === item.id);
      const updated = exists
        ? existing.map((p) => (p.id === item.id ? item : p))
        : [item, ...existing];
      nextList = updated.filter((p) => p.tenantId === item.tenantId);
      return { ...prev, servicePackages: updated };
    });
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(item.tenantId, { servicePackages: nextList }).catch(() => undefined);
    }
    pushToast('پکیج خدماتی ذخیره شد.');
  };

  const handleDeleteServicePackage = (id: string) => {
    const target = (db.servicePackages ?? []).find((p) => p.id === id);
    if (!target || !canManageTenantId(target.tenantId, 'tab:offers')) return;
    const nextList = (db.servicePackages ?? []).filter(
      (p) => p.tenantId === target.tenantId && p.id !== id,
    );
    updateDb((prev) => ({
      ...prev,
      servicePackages: (prev.servicePackages ?? []).filter((p) => p.id !== id),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(target.tenantId, { servicePackages: nextList }).catch(() => undefined);
    }
    pushToast('پکیج خدماتی حذف شد.', 'info');
  };

  const handleSaveGiftCard = (item: GiftCard) => {
    if (!canManageTenantId(item.tenantId, 'tab:offers')) return;
    let nextList: GiftCard[] = [];
    updateDb((prev) => {
      const existing = prev.giftCards ?? [];
      const exists = existing.some((g) => g.id === item.id);
      const updated = exists
        ? existing.map((g) => (g.id === item.id ? item : g))
        : [item, ...existing];
      nextList = updated.filter((g) => g.tenantId === item.tenantId);
      return { ...prev, giftCards: updated };
    });
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(item.tenantId, { giftCards: nextList }).catch(() => undefined);
    }
    pushToast('گیفت‌کارت صادر و ذخیره شد.');
  };

  const handleDeleteGiftCard = (id: string) => {
    const target = (db.giftCards ?? []).find((g) => g.id === id);
    if (!target || !canManageTenantId(target.tenantId, 'tab:offers')) return;
    const nextList = (db.giftCards ?? []).filter(
      (g) => g.tenantId === target.tenantId && g.id !== id,
    );
    updateDb((prev) => ({
      ...prev,
      giftCards: (prev.giftCards ?? []).filter((g) => g.id !== id),
    }));
    if (isWordPressApiEnabled()) {
      void apiClient.saveTenantGrowth(target.tenantId, { giftCards: nextList }).catch(() => undefined);
    }
    pushToast('گیفت‌کارت حذف شد.', 'info');
  };

  return {
    canManageTenantId,
    handleAddService,
    handleUpdateService,
    handleDeleteService,
    handleSaveResource,
    handleDeleteResource,
    handleReplaceZoneTables,
    handleAddGalleryItem,
    handleSaveGalleryAlbum,
    handleDeleteGalleryAlbum,
    handleUpdateGalleryItemAlbum,
    handleUpdateGalleryItemImages,
    handleToggleGalleryVisibility,
    handleDeleteGalleryItem,
    handleUpdateTenantProfile,
    handleSaveCustomerCrm,
    handleHydrateTenantCrm,
    handleHydrateTenantGrowth,
    handleSaveFinanceConfig,
    handleSaveSmsAndLoyalty,
    handleSaveNfcAndBranch,
    handleSaveDiscountCode,
    handleDeleteDiscountCode,
    handleSaveServicePackage,
    handleDeleteServicePackage,
    handleSaveGiftCard,
    handleDeleteGiftCard,
  };
}
