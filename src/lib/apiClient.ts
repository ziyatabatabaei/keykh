import {
  Appointment,
  AppointmentStatus,
  ArticleComment,
  AuditLogEntry,
  BookingResource,
  BranchRoleDefinition,
  BusinessCategory,
  BusinessStructure,
  ContactMessage,
  CustomerCrmRecord,
  DateScheduleOverride,
  DiscountCode,
  FeatureCatalogItem,
  GalleryItem,
  GiftCard,
  KeyKhalieDatabase,
  ReviewItem,
  ServiceItem,
  ServicePackage,
  SiteConfig,
  SubscriptionPlan,
  SupportTicket,
  Tenant,
  TenantGrowthConfig,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  User,
  UserRole,
  WorkingDay,
} from '@/src/types/contracts';
import { normalizeProfileSectionOrder } from '@/src/lib/profileLayout';
import { getTenantRatingSummary } from '@/src/lib/reviews';
import { calculateDistanceKm } from './geo';
import { getPublicUseNextBff } from './env';
import { isProductionMode, resolveAppRuntimeMode } from './runtimeMode';
import {
  getConfiguredWpBaseUrl,
  mergeWpBootstrapWithFallback,
  sanitizeBranchRoleDefinitions,
  sanitizeCustomChannels,
  WpBootstrapPayload,
} from './wpRepository';

export type ApiDriverMode = 'wordpress-bff' | 'preview-sandbox';

export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 500, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

export interface ApiClientConfig {
  mode: ApiDriverMode;
  basePath: string;
  wpBaseUrl: string;
}

/**
 * Resolves the active API driver mode.
 * - In Next.js production or configured WP REST env: uses 'wordpress-bff' (/api/kk/* or WP REST).
 * - In standalone Vite preview without WP URL configured: falls back cleanly to 'preview-sandbox'.
 */
export function resolveApiDriverConfig(): ApiClientConfig {
  const wpBaseUrl = getConfiguredWpBaseUrl();
  const useNextBff = getPublicUseNextBff();
  const runtimeMode = resolveAppRuntimeMode({ wpBaseUrl, useNextBff });

  if (useNextBff) {
    return {
      mode: 'wordpress-bff',
      basePath: '/api/kk',
      wpBaseUrl,
    };
  }

  if (wpBaseUrl && runtimeMode === 'production') {
    return {
      mode: 'wordpress-bff',
      basePath: `${wpBaseUrl}/wp-json/kk/v1`,
      wpBaseUrl,
    };
  }

  if (runtimeMode === 'production') {
    return {
      mode: 'wordpress-bff',
      basePath: '/api/kk',
      wpBaseUrl: '',
    };
  }

  return {
    mode: 'preview-sandbox',
    basePath: '/api/kk',
    wpBaseUrl: '',
  };
}

export function isWordPressApiEnabled(): boolean {
  return isProductionMode() || resolveApiDriverConfig().mode === 'wordpress-bff';
}

async function requestJson<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const config = resolveApiDriverConfig();
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${config.basePath}${normalizedPath}`;

  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = (parsed ?? {}) as { error?: string; message?: string; code?: string };
    throw new ApiClientError(
      errObj.error || errObj.message || `خطای ارتباط با سرور (${res.status})`,
      res.status,
      errObj.code,
    );
  }

  return parsed as T;
}

export interface LoginPayload {
  phone: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  password: string;
  role: Exclude<UserRole, 'admin'>;
  businessName?: string;
  businessSlug?: string;
  categoryId?: string;
  province?: string;
  city?: string;
  neighborhood?: string;
  address?: string;
  tagline?: string;
}

export interface CreateAppointmentRequest {
  tenantId: string;
  serviceId: string;
  resourceId?: string;
  date: string;
  startTime: string;
  endTime: string;
  staffName?: string;
  note?: string;
  paidOnline: boolean;
  customerName?: string;
  customerPhone?: string;
  isManualByManager?: boolean;
  partySize?: number;
  intakeAnswers?: Record<string, string>;
}

export interface RescheduleAppointmentRequest {
  appointmentId: string;
  date: string;
  startTime: string;
  endTime: string;
  resourceId?: string;
  resourceName?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export interface TenantsPageQuery {
  page?: number;
  pageSize?: number;
  categoryId?: string;
  province?: string;
  city?: string;
  query?: string;
  openOnly?: boolean;
  offersOnly?: boolean;
  sortMode?: 'recommended' | 'top_rated' | 'services' | 'nearest';
  center?: { lat: number; lng: number } | null;
  todayDayIndex?: number;
}

export interface AppointmentsPageQuery {
  page?: number;
  pageSize?: number;
  tenantId?: string;
  customerId?: string;
  customerPhone?: string;
  status?: AppointmentStatus | 'all';
  date?: string;
  search?: string;
}

function resolveTodayIranDayIndex(override?: number): number {
  if (typeof override === 'number' && override >= 0 && override <= 6) {
    return override;
  }
  const jsDay = new Date().getDay();
  return jsDay === 6 ? 0 : jsDay + 1;
}

export function queryTenantsPage(
  db: KeyKhalieDatabase,
  query: TenantsPageQuery = {},
): PaginatedResult<Tenant> {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, Math.floor(query.pageSize ?? 12)));
  const q = (query.query ?? '').trim().toLowerCase();
  const todayIndex = resolveTodayIranDayIndex(query.todayDayIndex);

  const categoryById = new Map(db.categories.map((c) => [c.id, c]));
  const serviceMetaByTenant = new Map<string, { count: number; searchText: string }>();
  for (const s of db.services) {
    if (!s.isActive) continue;
    const prev = serviceMetaByTenant.get(s.tenantId);
    if (prev) {
      prev.count += 1;
      prev.searchText += ` ${s.name.toLowerCase()}`;
    } else {
      serviceMetaByTenant.set(s.tenantId, {
        count: 1,
        searchText: s.name.toLowerCase(),
      });
    }
  }

  const activeOfferTenantIds = new Set<string>();
  if (query.offersOnly) {
    (db.discountCodes ?? []).forEach((d) => {
      if (d.isActive) activeOfferTenantIds.add(d.tenantId);
    });
    (db.servicePackages ?? []).forEach((p) => {
      if (p.isActive) activeOfferTenantIds.add(p.tenantId);
    });
  }

  let filtered = db.tenants
    .filter((t) => t.isActive)
    .filter((t) => !query.categoryId || query.categoryId === 'all' || t.categoryId === query.categoryId)
    .filter((t) => !query.province || query.province === 'all' || t.province === query.province)
    .filter((t) => !query.city || query.city === 'all' || t.city === query.city)
    .filter(
      (t) =>
        !query.openOnly ||
        t.workingDays.some((d) => d.dayIndex === todayIndex && d.isOpen),
    )
    .filter((t) => !query.offersOnly || activeOfferTenantIds.has(t.id))
    .filter((t) => {
      if (!q) return true;
      const cat = categoryById.get(t.categoryId);
      const svcMeta = serviceMetaByTenant.get(t.id);
      return (
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.neighborhood.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        (t.province?.toLowerCase().includes(q) ?? false) ||
        t.address.toLowerCase().includes(q) ||
        (cat?.name.toLowerCase().includes(q) ?? false) ||
        (svcMeta?.searchText.includes(q) ?? false)
      );
    });

  if (query.sortMode === 'top_rated') {
    const ratingMap = new Map(
      filtered.map((t) => [t.id, getTenantRatingSummary(db.reviews, t.id)]),
    );
    filtered = [...filtered].sort((a, b) => {
      const ra = ratingMap.get(a.id);
      const rb = ratingMap.get(b.id);
      const avgDiff = (rb?.average ?? 0) - (ra?.average ?? 0);
      if (avgDiff !== 0) return avgDiff;
      return (rb?.count ?? 0) - (ra?.count ?? 0);
    });
  } else if (query.sortMode === 'services') {
    filtered = [...filtered].sort(
      (a, b) =>
        (serviceMetaByTenant.get(b.id)?.count ?? 0) -
        (serviceMetaByTenant.get(a.id)?.count ?? 0),
    );
  } else if (query.sortMode === 'nearest' && query.center) {
    const center = query.center;
    filtered = [...filtered].sort((a, b) => {
      const distA =
        typeof a.lat === 'number' && typeof a.lng === 'number'
          ? calculateDistanceKm(center, { lat: a.lat, lng: a.lng })
          : Number.POSITIVE_INFINITY;
      const distB =
        typeof b.lat === 'number' && typeof b.lng === 'number'
          ? calculateDistanceKm(center, { lat: b.lat, lng: b.lng })
          : Number.POSITIVE_INFINITY;
      return distA - distB;
    });
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
    hasMore: start + items.length < total,
  };
}

export function queryAppointmentsPage(
  db: KeyKhalieDatabase,
  query: AppointmentsPageQuery = {},
): PaginatedResult<Appointment> {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, Math.floor(query.pageSize ?? 20)));
  const q = (query.search ?? '').trim().toLowerCase();

  const filtered = db.appointments
    .filter((a) => !query.tenantId || a.tenantId === query.tenantId)
    .filter((a) => !query.customerId || a.customerId === query.customerId)
    .filter((a) => !query.customerPhone || a.customerPhone === query.customerPhone)
    .filter((a) => !query.status || query.status === 'all' || a.status === query.status)
    .filter((a) => !query.date || a.date === query.date)
    .filter((a) => {
      if (!q) return true;
      return (
        a.customerName.toLowerCase().includes(q) ||
        a.customerPhone.toLowerCase().includes(q) ||
        a.trackingCode.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
    hasMore: start + items.length < total,
  };
}

/**
 * API-first transport boundary for KeyKhalie frontend.
 * Pages & App state call this adapter rather than coupling directly to storage engines.
 */
export const apiClient = {
  getConfig(): ApiClientConfig {
    return resolveApiDriverConfig();
  },

  async fetchTenantsPage(
    query: TenantsPageQuery = {},
    signal?: AbortSignal,
  ): Promise<PaginatedResult<Tenant>> {
    if (!isWordPressApiEnabled()) {
      const { loadDatabase } = await import('./repository');
      return queryTenantsPage(loadDatabase(), query);
    }

    const params = new URLSearchParams();
    params.set('page', String(Math.max(1, query.page ?? 1)));
    params.set('pageSize', String(Math.max(1, query.pageSize ?? 12)));
    if (query.categoryId && query.categoryId !== 'all') params.set('categoryId', query.categoryId);
    if (query.province && query.province !== 'all') params.set('province', query.province);
    if (query.city && query.city !== 'all') params.set('city', query.city);
    if (query.query?.trim()) params.set('q', query.query.trim());
    if (query.openOnly) params.set('openOnly', '1');
    if (query.sortMode && query.sortMode !== 'recommended') params.set('sort', query.sortMode);

    const raw = await requestJson<PaginatedResult<Tenant> | Tenant[]>(
      `/tenants?${params.toString()}`,
      { method: 'GET', signal },
    );
    if (Array.isArray(raw)) {
      const pageSize = Math.max(1, query.pageSize ?? 12);
      const page = Math.max(1, query.page ?? 1);
      const start = (page - 1) * pageSize;
      const items = raw.slice(start, start + pageSize);
      return {
        items,
        total: raw.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(raw.length / pageSize)),
        hasMore: start + items.length < raw.length,
      };
    }
    return raw;
  },

  async fetchBootstrap(signal?: AbortSignal): Promise<{
    db: KeyKhalieDatabase;
    source: ApiDriverMode;
  }> {
    const config = resolveApiDriverConfig();
    if (config.mode === 'preview-sandbox') {
      const { loadDatabase } = await import('./repository');
      return { db: loadDatabase(), source: 'preview-sandbox' };
    }

    const payload = await requestJson<WpBootstrapPayload>('/bootstrap', {
      method: 'GET',
      signal,
    });
    return {
      db: mergeWpBootstrapWithFallback(payload, { allowSeedFallback: false }),
      source: 'wordpress-bff',
    };
  },

  async fetchCurrentUser(): Promise<{ user: User | null } | null> {
    if (!isWordPressApiEnabled()) return null;
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    if (res.status === 401) {
      return { user: null };
    }
    if (!res.ok) {
      throw new ApiClientError('خطا در بررسی نشست کاربری.', res.status);
    }
    return (await res.json()) as { user: User | null };
  },

  async login(payload: LoginPayload): Promise<{ user: User } | null> {
    if (!isWordPressApiEnabled()) return null;
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new ApiClientError(body.error || 'شماره موبایل یا رمز عبور نادرست است.', res.status);
    }
    return (await res.json()) as { user: User };
  },

  async register(payload: RegisterPayload): Promise<{ user: User; tenant?: Tenant } | null> {
    if (!isWordPressApiEnabled()) return null;
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new ApiClientError(body.error || 'خطا در ثبت‌نام حساب کاربری.', res.status);
    }
    return (await res.json()) as { user: User; tenant?: Tenant };
  },

  async logout(): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => undefined);
  },

  async createAppointment(payload: CreateAppointmentRequest): Promise<{ appointment: Appointment } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ appointment: Appointment }>('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAppointmentStatus(id: string, status: AppointmentStatus): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async rescheduleAppointment(payload: RescheduleAppointmentRequest): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/appointments/${encodeURIComponent(payload.appointmentId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        resourceId: payload.resourceId,
        resourceName: payload.resourceName,
      }),
    });
  },

  async saveResource(resource: Partial<BookingResource> & { tenantId: string }): Promise<{ resource?: BookingResource } | null> {
    if (!isWordPressApiEnabled()) return null;
    const isUpdate = Boolean(resource.id);
    return requestJson<{ resource?: BookingResource }>(
      isUpdate ? `/resources/${encodeURIComponent(resource.id as string)}` : '/resources',
      {
        method: isUpdate ? 'PATCH' : 'POST',
        body: JSON.stringify(resource),
      },
    );
  },

  async deleteResource(resourceId: string): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/resources/${encodeURIComponent(resourceId)}`, { method: 'DELETE' });
  },

  async saveService(service: Partial<ServiceItem> & { tenantId: string }): Promise<{ service?: ServiceItem } | null> {
    if (!isWordPressApiEnabled()) return null;
    const isUpdate = Boolean(service.id);
    return requestJson<{ service?: ServiceItem }>(
      isUpdate ? `/services/${encodeURIComponent(service.id as string)}` : '/services',
      {
        method: isUpdate ? 'PATCH' : 'POST',
        body: JSON.stringify(service),
      },
    );
  },

  async deleteService(serviceId: string): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/services/${encodeURIComponent(serviceId)}`, { method: 'DELETE' });
  },

  async addGalleryItem(item: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<{ item?: GalleryItem } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ item?: GalleryItem }>('/gallery', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  async deleteGalleryItem(id: string): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async updateTenant(tenant: Tenant): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenant.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...tenant,
        heroBgColor:
          typeof tenant.heroBgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(tenant.heroBgColor.trim())
            ? tenant.heroBgColor.trim()
            : '',
        ...(tenant.profileSectionOrder
          ? { profileSectionOrder: normalizeProfileSectionOrder(tenant.profileSectionOrder) }
          : {}),
        ...(Array.isArray(tenant.customChannels)
          ? { customChannels: sanitizeCustomChannels(tenant.customChannels) }
          : {}),
        customDomain: tenant.customDomain ? tenant.customDomain.trim().toLowerCase() : '',
        customDomainStatus: tenant.customDomain ? (tenant.customDomainStatus ?? 'pending_dns') : 'unconfigured',
      }),
    });
  },

  async updateTenantBranchMeta(
    tenantId: string,
    payload: {
      businessStructure?: BusinessStructure;
      branchLabel?: string;
      roleDefinitions?: BranchRoleDefinition[];
    },
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}/branch-meta`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...payload,
        ...(Array.isArray(payload.roleDefinitions)
          ? { roleDefinitions: sanitizeBranchRoleDefinitions(payload.roleDefinitions, 'brand') }
          : {}),
      }),
    });
  },

  async createChildBranch(
    rootTenantId: string,
    payload: {
      name: string;
      slug: string;
      branchLabel: string;
      province: string;
      city: string;
      neighborhood: string;
      address?: string;
      phone?: string;
      cloneServices?: boolean;
      cloneResources?: boolean;
      cloneWorkingDays?: boolean;
      managerPhone?: string;
    },
  ): Promise<{ tenant?: Tenant } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ tenant?: Tenant }>(
      `/tenants/${encodeURIComponent(rootTenantId)}/branches`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async generateBranchInviteCode(rootTenantId: string): Promise<{ inviteCode?: string } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ inviteCode?: string }>(
      `/tenants/${encodeURIComponent(rootTenantId)}/invite-code`,
      { method: 'POST' },
    );
  },

  async requestBranchLink(
    tenantId: string,
    payload: { inviteCode?: string; parentTenantId?: string; branchLabel?: string },
  ): Promise<{ tenant?: Tenant } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ tenant?: Tenant }>(
      `/tenants/${encodeURIComponent(tenantId)}/link-branch`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async reviewBranchLink(
    childTenantId: string,
    decision: 'approved' | 'rejected' | 'unlink',
  ): Promise<{ tenant?: Tenant } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ tenant?: Tenant }>(
      `/tenants/${encodeURIComponent(childTenantId)}/branch-link`,
      {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      },
    );
  },

  async syncBranchesFromRoot(
    sourceTenantId: string,
    payload: {
      targetTenantIds: string[];
      services: boolean;
      workingDays: boolean;
    },
  ): Promise<{ syncedCount?: number } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ syncedCount?: number }>(
      `/tenants/${encodeURIComponent(sourceTenantId)}/sync-branches`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async adminBranchGovernance(
    tenantId: string,
    payload: {
      action: 'attach' | 'detach' | 'set_structure' | 'set_owner';
      parentTenantId?: string;
      businessStructure?: BusinessStructure;
      branchLabel?: string;
      newOwnerUserId?: string;
    },
  ): Promise<{ tenant?: Tenant } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ tenant?: Tenant }>(
      `/admin/tenants/${encodeURIComponent(tenantId)}/branch-governance`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async fetchTenantHealth(
    tenantId: string,
  ): Promise<{
    tenantId: string;
    isHealthy: boolean;
    criticalCount: number;
    warningCount: number;
    issues: Array<{
      code: string;
      severity: 'critical' | 'warning';
      title: string;
      description: string;
      targetTab: string;
      actionLabel: string;
    }>;
  } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/health`, {
      method: 'GET',
    });
  },

  async fetchTenantAuditLogs(
    tenantId: string,
    limit = 20,
  ): Promise<AuditLogEntry[] | null> {
    if (!isWordPressApiEnabled()) return null;
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    const res = await requestJson<{ logs?: AuditLogEntry[] }>(
      `/admin/tenants/${encodeURIComponent(tenantId)}/audit-logs?limit=${safeLimit}`,
      { method: 'GET' },
    );
    return Array.isArray(res?.logs) ? res.logs : [];
  },

  async toggleTenantVerified(
    tenantId: string,
    isVerifiedByAdmin: boolean,
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ isVerifiedByAdmin }),
    });
  },

  async fetchTenantMembers(
    tenantId: string,
  ): Promise<{ members?: import('@/src/types/contracts').TenantMembership[] } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/members`, {
      method: 'GET',
    });
  },

  async upsertBranchMember(
    tenantId: string,
    payload: {
      userId?: string;
      phone?: string;
      roleId: string;
      role: import('@/src/types/contracts').BranchBaseRole;
      customRoleName?: string;
      permissions?: string[];
    },
  ): Promise<{ membership?: import('@/src/types/contracts').TenantMembership } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/members`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async removeBranchMember(tenantId: string, userId: string): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(
      `/tenants/${encodeURIComponent(tenantId)}/members/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    );
  },

  async updateWorkingDays(
    tenantId: string,
    workingDays: WorkingDay[],
    slotIntervalMinutes: number,
    bufferMinutes?: number,
    holidayDates?: string[],
    dateOverrides?: Record<string, DateScheduleOverride>,
    bookingWindowDays?: number,
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        workingDays,
        slotIntervalMinutes,
        ...(typeof bufferMinutes === 'number' ? { bufferMinutes } : {}),
        ...(Array.isArray(holidayDates) ? { holidayDates } : {}),
        ...(dateOverrides ? { dateOverrides } : {}),
        ...(typeof bookingWindowDays === 'number' ? { bookingWindowDays } : {}),
      }),
    });
  },

  async fetchTenantCrm(tenantId: string): Promise<CustomerCrmRecord[] | null> {
    if (!isWordPressApiEnabled()) return null;
    const res = await requestJson<{ records?: CustomerCrmRecord[] }>(
      `/tenants/${encodeURIComponent(tenantId)}/crm`,
      { method: 'GET' },
    );
    return Array.isArray(res?.records) ? res.records : [];
  },

  async saveTenantCustomerCrm(tenantId: string, record: CustomerCrmRecord): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}/crm`, {
      method: 'PATCH',
      body: JSON.stringify(record),
    });
  },

  async fetchTenantGrowth(tenantId: string): Promise<{
    growth?: TenantGrowthConfig;
    discountCodes?: DiscountCode[];
    servicePackages?: ServicePackage[];
    giftCards?: GiftCard[];
  } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/growth`, {
      method: 'GET',
    });
  },

  async saveTenantGrowth(
    tenantId: string,
    payload: {
      growth?: TenantGrowthConfig;
      discountCodes?: DiscountCode[];
      servicePackages?: ServicePackage[];
      giftCards?: GiftCard[];
    },
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}/growth`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async createTicket(payload: {
    tenantId: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    message: string;
  }): Promise<{ ticket?: SupportTicket } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ ticket?: SupportTicket }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async replyTicket(ticketId: string, message: string): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tickets/${encodeURIComponent(ticketId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  async updateTicketStatus(ticketId: string, status: TicketStatus): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async fetchAppointments(): Promise<Appointment[] | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<Appointment[]>('/appointments', { method: 'GET' });
  },

  async fetchAppointmentsPage(
    query: AppointmentsPageQuery = {},
    signal?: AbortSignal,
  ): Promise<PaginatedResult<Appointment>> {
    if (!isWordPressApiEnabled()) {
      const { loadDatabase } = await import('./repository');
      return queryAppointmentsPage(loadDatabase(), query);
    }

    const params = new URLSearchParams();
    params.set('page', String(Math.max(1, query.page ?? 1)));
    params.set('pageSize', String(Math.max(1, query.pageSize ?? 20)));
    if (query.tenantId) params.set('tenantId', query.tenantId);
    if (query.customerId) params.set('customerId', query.customerId);
    if (query.customerPhone) params.set('customerPhone', query.customerPhone);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    if (query.date) params.set('date', query.date);
    if (query.search?.trim()) params.set('q', query.search.trim());

    const raw = await requestJson<PaginatedResult<Appointment> | Appointment[]>(
      `/appointments?${params.toString()}`,
      { method: 'GET', signal },
    );
    if (Array.isArray(raw)) {
      const pageSize = Math.max(1, query.pageSize ?? 20);
      const page = Math.max(1, query.page ?? 1);
      const start = (page - 1) * pageSize;
      const items = raw.slice(start, start + pageSize);
      return {
        items,
        total: raw.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(raw.length / pageSize)),
        hasMore: start + items.length < raw.length,
      };
    }
    return raw;
  },

  async fetchTickets(): Promise<SupportTicket[] | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<SupportTicket[]>('/tickets', { method: 'GET' });
  },

  async fetchContactMessages(): Promise<ContactMessage[] | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<ContactMessage[]>('/contact-messages', { method: 'GET' });
  },

  async submitContactMessage(payload: {
    senderName: string;
    senderContact: string;
    subject: string;
    message: string;
  }): Promise<{ message?: ContactMessage } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ message?: ContactMessage }>('/contact-messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitReview(payload: {
    tenantId: string;
    appointmentId?: string;
    rating: number;
    comment: string;
  }): Promise<{ review?: ReviewItem } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ review?: ReviewItem }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async joinWaitlist(payload: {
    tenantId: string;
    serviceId?: string;
    serviceName?: string;
    date: string;
    desiredTime: string;
  }): Promise<{ ok?: boolean; id?: string } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ ok?: boolean; id?: string }>('/waitlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async leaveWaitlist(waitlistId: string): Promise<{
    ok?: boolean;
    escalatedId?: string | null;
  } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ ok?: boolean; escalatedId?: string | null }>(
      `/waitlist/${encodeURIComponent(waitlistId)}/leave`,
      { method: 'POST' },
    );
  },

  async updateTenantOverrides(
    tenantId: string,
    overrides: Record<string, boolean | undefined>,
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/tenants/${encodeURIComponent(tenantId)}/overrides`, {
      method: 'PATCH',
      body: JSON.stringify({ overrides }),
    });
  },

  async updateUserProfile(
    patch: Partial<
      Pick<User, 'name' | 'email' | 'city' | 'bio' | 'birthDate' | 'specialtyTitle' | 'avatarImage' | 'favoriteTenantIds'>
    >,
  ): Promise<{ user?: User } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ user?: User }>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async updateGalleryItem(
    id: string,
    patch: Partial<Pick<GalleryItem, 'title' | 'caption' | 'isVisible' | 'galleryType' | 'serviceName' | 'albumId'>>,
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson(`/gallery/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async updateSiteConfig(siteConfig: Partial<SiteConfig>): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson('/site-config', {
      method: 'PATCH',
      body: JSON.stringify({
        ...siteConfig,
        ...(Array.isArray(siteConfig.roleDefinitions)
          ? { roleDefinitions: sanitizeBranchRoleDefinitions(siteConfig.roleDefinitions, 'platform') }
          : {}),
      }),
    });
  },

  async updatePlans(plans: SubscriptionPlan[]): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson('/plans', {
      method: 'PATCH',
      body: JSON.stringify(plans),
    });
  },

  async updateCategories(categories: BusinessCategory[]): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson('/categories', {
      method: 'PATCH',
      body: JSON.stringify(categories),
    });
  },

  async updateFeatureCatalog(featureCatalog: FeatureCatalogItem[]): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    await requestJson('/feature-catalog', {
      method: 'PATCH',
      body: JSON.stringify(featureCatalog),
    });
  },

  async submitArticleComment(payload: {
    articleId: string;
    authorName: string;
    content: string;
  }): Promise<{ comment?: ArticleComment } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ comment?: ArticleComment }>('/article-comments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async moderateArticleComment(
    commentId: string,
    action: 'approved' | 'pending' | 'delete',
  ): Promise<void> {
    if (!isWordPressApiEnabled()) return;
    if (action === 'delete') {
      await requestJson(`/article-comments/${encodeURIComponent(commentId)}`, {
        method: 'DELETE',
      });
      return;
    }
    await requestJson(`/article-comments/${encodeURIComponent(commentId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: action }),
    });
  },

  async fetchCustomerWallet(tenantId: string, customerId?: string): Promise<unknown | null> {
    if (!isWordPressApiEnabled()) return null;
    const qs = customerId ? `?customerId=${encodeURIComponent(customerId)}` : '';
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/wallet${qs}`, {
      method: 'GET',
    });
  },

  async adjustCustomerWallet(
    tenantId: string,
    customerId: string,
    delta: number,
    description: string,
  ): Promise<unknown | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/wallet/adjust`, {
      method: 'POST',
      body: JSON.stringify({ customerId, delta, description }),
    });
  },

  async purchaseSmsCredits(
    tenantId: string,
    packId: string,
  ): Promise<{ ok?: boolean; smsCredits?: number; smsCreditsTotalPurchased?: number } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson<{ ok?: boolean; smsCredits?: number; smsCreditsTotalPurchased?: number }>(
      `/tenants/${encodeURIComponent(tenantId)}/sms-credits/purchase`,
      {
        method: 'POST',
        body: JSON.stringify({ packId }),
      },
    );
  },

  async saveServicePassport(tenantId: string, entry: unknown): Promise<unknown | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/passport`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    });
  },

  async triggerDelayCascade(
    tenantId: string,
    payload: { date: string; fromStartTime: string; delayMinutes: number },
  ): Promise<unknown | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/delay-cascade`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async checkInAppointment(
    tenantId: string,
    appointmentId: string,
    payload: { phase: 'check_in' | 'start'; timestamp: string; thresholdMinutes?: number },
  ): Promise<{ ok?: boolean; waitDelayMinutes?: number; compensationAmount?: number } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(
      `/tenants/${encodeURIComponent(tenantId)}/appointments/${encodeURIComponent(appointmentId)}/check-in`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async fetchWalkInQueue(
    tenantId: string,
  ): Promise<{ entries?: import('@/src/types/contracts').WalkInQueueEntry[] } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/walk-in-queue`, {
      method: 'GET',
    });
  },

  async fetchPublicWalkInQueue(
    tenantId: string,
  ): Promise<{ entries?: Array<{ number: number; status: 'waiting' | 'called'; displayLabel: string }> } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/walk-in-queue/public`, {
      method: 'GET',
    });
  },

  async mutateWalkInQueue(
    tenantId: string,
    payload:
      | { action: 'add'; customerName: string; customerPhone?: string; serviceName?: string }
      | {
          action: 'status';
          ticketId: string;
          status: import('@/src/types/contracts').WalkInQueueStatus;
        },
  ): Promise<{ ok?: boolean; entry?: import('@/src/types/contracts').WalkInQueueEntry } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/walk-in-queue`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async fetchTenantGrowthSnapshot(tenantId: string): Promise<{
    tenantId: string;
    scopeTenantId: string;
    smsCredits: number;
    smsCreditsTotalPurchased: number;
    walkInQueue: import('@/src/types/contracts').WalkInQueueEntry[];
    servicePassports: import('@/src/types/contracts').ServicePassportEntry[];
    customerWallets: import('@/src/types/contracts').CustomerWallet[];
  } | null> {
    if (!isWordPressApiEnabled()) return null;
    return requestJson(`/tenants/${encodeURIComponent(tenantId)}/growth-snapshot`, {
      method: 'GET',
    });
  },
};
