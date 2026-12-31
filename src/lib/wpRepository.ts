import {
  BranchBaseRole,
  BranchLinkStatus,
  BranchPermissionKey,
  BranchRoleDefinition,
  CustomPage,
  GuideArticleRecord,
  KeyKhalieDatabase,
  PaymentAvailabilityMode,
  ResourceServiceOverride,
  ServiceIntakeField,
  TenantMembership,
} from '@/src/types/contracts';
import { createDefaultSiteConfig, DEFAULT_ARTICLE_IMAGE, mergeMissingCustomPages } from '@/src/data/landingContent';
import { isSafeImageSrc } from '@/src/components/ui/SafeImage';
import { sanitizeUrlSlug, validateCustomDomainHostname } from '@/src/lib/routing';
import { normalizeProfileSectionOrder } from '@/src/lib/profileLayout';
import { createEmptyProductionDatabase, isProductionMode } from './runtimeMode';
import { getPublicWpBaseUrl } from './env';

export interface RawWpPostPayload {
  id: number | string;
  slug?: string;
  title?: string | { rendered?: string };
  excerpt?: string | { rendered?: string };
  content?: string | { rendered?: string };
  category?: string;
  categories?: string[];
  tags?: string[];
  authorName?: string;
  author_name?: string;
  date?: string;
  publishedAt?: string;
  readTime?: string;
  readMinutes?: number;
  featuredImage?: string;
  featured_image_url?: string;
  enabled?: boolean;
}

export interface RawWpPagePayload {
  id: number | string;
  slug?: string;
  title?: string | { rendered?: string };
  subtitle?: string;
  metaDescription?: string;
  content?: string | { rendered?: string };
  showInHeader?: boolean;
  modified?: string;
  updatedAt?: string;
}

export interface WpBootstrapPayload {
  version: number;
  categories?: KeyKhalieDatabase['categories'];
  featureCatalog?: KeyKhalieDatabase['featureCatalog'];
  plans?: KeyKhalieDatabase['plans'];
  tenants?: KeyKhalieDatabase['tenants'];
  services?: KeyKhalieDatabase['services'];
  resources?: KeyKhalieDatabase['resources'];
  memberships?: KeyKhalieDatabase['memberships'];
  gallery?: KeyKhalieDatabase['gallery'];
  galleryAlbums?: KeyKhalieDatabase['galleryAlbums'];
  reviews?: KeyKhalieDatabase['reviews'];
  articleComments?: KeyKhalieDatabase['articleComments'];
  navMenu?: KeyKhalieDatabase['navMenu'];
  tenantGrowth?: KeyKhalieDatabase['tenantGrowth'];
  customerWallets?: KeyKhalieDatabase['customerWallets'];
  walletTransactions?: KeyKhalieDatabase['walletTransactions'];
  servicePassports?: KeyKhalieDatabase['servicePassports'];
  walkInQueue?: KeyKhalieDatabase['walkInQueue'];
  siteConfig?: Partial<KeyKhalieDatabase['siteConfig']>;
}

/**
 * Resolve optional WordPress REST base URL safely in both browser (Vite/Next) and Node tests.
 */
export function getConfiguredWpBaseUrl(): string {
  return validateWpBaseUrl(getPublicWpBaseUrl());
}

export function validateWpBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || (isLocal && parsed.protocol === 'http:')) {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

function readRenderedText(field?: string | { rendered?: string }): string {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return typeof field.rendered === 'string' ? field.rendered : '';
}

/**
 * Converts HTML returned from WordPress into clean plain-text paragraphs without raw HTML injection.
 */
export function stripHtmlToPlainParagraphs(rawHtml: string): string[] {
  if (!rawHtml) return [];

  // Remove script/style tag blocks completely before stripping tags
  const withoutDangerousBlocks = rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ');

  const withLineBreaks = withoutDangerousBlocks.replace(
    /<\/(p|div|li|h[1-6]|blockquote)>|<br\s*\/?>/gi,
    '\n',
  );
  const plain = withLineBreaks
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  return plain
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);
}

/**
 * Maps a WordPress Post (from /wp-json/kk/v1/articles or wp/v2/posts) to GuideArticleRecord.
 * Leaves featuredImage undefined when missing/unsafe so GuidesSection displays DEFAULT_ARTICLE_IMAGE.
 */
export function mapWpPostToArticle(raw: RawWpPostPayload): GuideArticleRecord {
  const titleLines = stripHtmlToPlainParagraphs(readRenderedText(raw.title));
  const title = titleLines[0] ?? 'مقاله راهنما';
  const paragraphs = stripHtmlToPlainParagraphs(readRenderedText(raw.content));
  const excerptLines = stripHtmlToPlainParagraphs(readRenderedText(raw.excerpt));
  const excerpt =
    excerptLines[0] ??
    (paragraphs[0] ? paragraphs[0].slice(0, 140) : 'مطالعه راهنمای کاربردی کی خالیه');

  const rawImg = (raw.featuredImage ?? raw.featured_image_url ?? '').trim();
  const safeImg = rawImg && isSafeImageSrc(rawImg) ? rawImg : undefined;

  const rawCats = Array.isArray(raw.categories)
    ? raw.categories.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const primaryCat = (raw.category ?? rawCats[0] ?? 'راهنمای کاربردی').trim() || 'راهنمای کاربردی';
  const rawTags = Array.isArray(raw.tags)
    ? Array.from(new Set(raw.tags.map((t) => String(t).trim()).filter(Boolean)))
    : [];
  const rawSlug = raw.slug ? sanitizeUrlSlug(raw.slug) : '';
  const words = paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length;
  const computedReadMinutes =
    typeof raw.readMinutes === 'number' && raw.readMinutes >= 1
      ? Math.round(raw.readMinutes)
      : Math.max(1, Math.round(words / 170));

  return {
    id: String(raw.id),
    ...(rawSlug ? { slug: rawSlug } : {}),
    category: primaryCat,
    categories: rawCats.length > 0 ? rawCats : [primaryCat],
    ...(rawTags.length > 0 ? { tags: rawTags } : {}),
    authorName: (raw.authorName ?? raw.author_name ?? 'تحریریه کی خالیه').trim() || 'تحریریه کی خالیه',
    ...(raw.publishedAt || raw.date ? { publishedAt: raw.publishedAt ?? raw.date } : {}),
    readMinutes: computedReadMinutes,
    readTime: (raw.readTime ?? `${computedReadMinutes} دقیقه مطالعه`).trim() || '۳ دقیقه مطالعه',
    title,
    excerpt,
    ...(safeImg ? { featuredImage: safeImg } : {}),
    paragraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
    enabled: raw.enabled !== false,
  };
}

export function resolveArticleThumbnail(article: Pick<GuideArticleRecord, 'featuredImage'>): string {
  if (article.featuredImage && isSafeImageSrc(article.featuredImage)) {
    return article.featuredImage;
  }
  return DEFAULT_ARTICLE_IMAGE;
}

/**
 * Maps a WordPress Page to CustomPage (/page/:slug) safely without raw HTML injection.
 */
export function mapWpPageToCustomPage(raw: RawWpPagePayload): CustomPage {
  const titleLines = stripHtmlToPlainParagraphs(readRenderedText(raw.title));
  const title = titleLines[0] ?? 'برگه جدید';
  const slug = sanitizeUrlSlug(raw.slug ?? title) || `page-${String(raw.id)}`;
  const paragraphs = stripHtmlToPlainParagraphs(readRenderedText(raw.content));

  return {
    id: String(raw.id),
    slug,
    title,
    subtitle: (raw.subtitle ?? '').trim(),
    metaDescription: (raw.metaDescription ?? paragraphs[0] ?? title).trim().slice(0, 160),
    sections:
      paragraphs.length > 0
        ? paragraphs.map((body, idx) => ({
            id: `wp-sec-${String(raw.id)}-${idx + 1}`,
            heading: idx === 0 ? 'توضیحات تکمیلی' : `بخش ${idx + 1}`,
            body,
          }))
        : [{ id: `wp-sec-${String(raw.id)}-1`, heading: title, body: '' }],
    isPublished: true,
    showInHeader: Boolean(raw.showInHeader),
    updatedAt: raw.updatedAt ?? raw.modified ?? new Date().toISOString(),
  };
}

const ALLOWED_CHANNEL_PLATFORMS = new Set([
  'eitaa',
  'rubika',
  'whatsapp',
  'telegram',
  'instagram',
  'custom',
]);

/**
 * Sanitizes custom business communication channels with strict platform allowlist and safe URL scheme checks.
 */
export function sanitizeCustomChannels(raw: unknown): NonNullable<import('@/src/types/contracts').Tenant['customChannels']> {
  if (!Array.isArray(raw)) return [];
  const result: NonNullable<import('@/src/types/contracts').Tenant['customChannels']> = [];
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const url = typeof rec.url === 'string' ? rec.url.trim() : '';
    if (!url || !/^https?:\/\/\S+$/i.test(url)) continue;
    const platformRaw = typeof rec.platform === 'string' ? rec.platform.trim() : 'custom';
    const platform = (
      ALLOWED_CHANNEL_PLATFORMS.has(platformRaw) ? platformRaw : 'custom'
    ) as NonNullable<import('@/src/types/contracts').Tenant['customChannels']>[number]['platform'];
    const label = (typeof rec.label === 'string' ? rec.label : '').trim().slice(0, 40) || 'ارتباط آنلاین';
    const id = (typeof rec.id === 'string' ? rec.id : '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `ch-${result.length + 1}`;
    result.push({ id, platform, label, url });
  }
  return result;
}

const ALLOWED_BRANCH_PERMISSIONS = new Set<BranchPermissionKey>([
  '*',
  'tab:overview',
  'tab:appointments',
  'tab:customers',
  'tab:analytics',
  'tab:marketing',
  'tab:offers',
  'tab:spaces',
  'tab:services',
  'tab:hours',
  'tab:profile',
  'tab:gallery',
  'tab:contact',
  'tab:qr',
  'tab:branches',
  'tab:account',
  'tab:tickets',
  'action:manage_appointments',
  'action:edit_catalog',
  'action:manage_branches',
]);

export function sanitizeBranchRoleDefinitions(
  raw: unknown,
  defaultScope: 'platform' | 'brand' = 'platform',
): BranchRoleDefinition[] {
  if (!Array.isArray(raw)) return [];
  const result: BranchRoleDefinition[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = (typeof rec.id === 'string' ? rec.id : '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const name = (typeof rec.name === 'string' ? rec.name : '').trim().slice(0, 50);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const rawBase = typeof rec.baseRole === 'string' ? rec.baseRole : 'staff';
    const baseRole: BranchBaseRole =
      id === 'owner'
        ? 'owner'
        : rawBase === 'owner' || rawBase === 'manager' || rawBase === 'staff'
          ? rawBase
          : 'staff';
    const permissions: BranchPermissionKey[] =
      id === 'owner'
        ? ['*']
        : Array.isArray(rec.permissions)
          ? Array.from(
              new Set(
                rec.permissions
                  .map((p) => (typeof p === 'string' ? p.trim() : ''))
                  .filter((p): p is BranchPermissionKey =>
                    ALLOWED_BRANCH_PERMISSIONS.has(p as BranchPermissionKey),
                  ),
              ),
            )
          : [];
    const description =
      typeof rec.description === 'string' && rec.description.trim()
        ? rec.description.trim().slice(0, 200)
        : undefined;
    const scope: 'platform' | 'brand' =
      rec.scope === 'brand' || rec.scope === 'platform' ? rec.scope : defaultScope;
    result.push({
      id,
      name,
      ...(description ? { description } : {}),
      baseRole,
      permissions,
      isSystem: Boolean(rec.isSystem) || id === 'owner' || id === 'manager' || id === 'staff',
      scope,
    });
  }
  return result;
}

export function sanitizeTenantMemberships(raw: unknown): TenantMembership[] {
  if (!Array.isArray(raw)) return [];
  const result: TenantMembership[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const userId = (typeof rec.userId === 'string' ? rec.userId : '').trim().slice(0, 64);
    const tenantId = (typeof rec.tenantId === 'string' ? rec.tenantId : '').trim().slice(0, 64);
    if (!userId || !tenantId) continue;
    const dedupKey = `${tenantId}:${userId}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    const roleRaw = typeof rec.role === 'string' ? rec.role.trim() : 'staff';
    const role: BranchBaseRole =
      roleRaw === 'owner' || roleRaw === 'manager' || roleRaw === 'staff' ? roleRaw : 'staff';
    const roleId =
      typeof rec.roleId === 'string' && rec.roleId.trim()
        ? rec.roleId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
        : undefined;
    const customRoleName =
      typeof rec.customRoleName === 'string' && rec.customRoleName.trim()
        ? rec.customRoleName.trim().slice(0, 60)
        : undefined;
    const permissions = (
      role === 'owner'
        ? ['*']
        : Array.isArray(rec.permissions)
          ? Array.from(
              new Set(
                rec.permissions
                  .map((p) => (typeof p === 'string' ? p.trim() : ''))
                  .filter((p) => p !== '*' && ALLOWED_BRANCH_PERMISSIONS.has(p as BranchPermissionKey)),
              ),
            )
          : []
    ) as BranchPermissionKey[];
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : `mem-${result.length + 1}`;
    const createdAt =
      typeof rec.createdAt === 'string' && rec.createdAt.trim()
        ? rec.createdAt.trim().slice(0, 40)
        : new Date().toISOString();
    result.push({
      id,
      userId,
      tenantId,
      role,
      ...(roleId ? { roleId } : {}),
      ...(customRoleName ? { customRoleName } : {}),
      permissions,
      createdAt,
    });
  }
  return result;
}

function sanitizePaymentMode(raw: unknown): PaymentAvailabilityMode | undefined {
  return raw === 'enabled' || raw === 'disabled' || raw === 'inherit' ? raw : undefined;
}

function sanitizeServiceOverrides(
  raw: unknown,
): Record<string, ResourceServiceOverride> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, ResourceServiceOverride> = {};
  for (const [serviceId, val] of Object.entries(raw as Record<string, unknown>).slice(0, 60)) {
    const cleanId = serviceId.trim().slice(0, 64);
    if (!cleanId || !val || typeof val !== 'object' || Array.isArray(val)) continue;
    const rec = val as Record<string, unknown>;
    const entry: ResourceServiceOverride = {};
    if (typeof rec.price === 'number' && Number.isFinite(rec.price) && rec.price >= 0) {
      entry.price = Math.round(rec.price);
    }
    if (typeof rec.durationMinutes === 'number' && Number.isFinite(rec.durationMinutes) && rec.durationMinutes >= 15) {
      entry.durationMinutes = Math.min(720, Math.round(rec.durationMinutes));
    }
    if (typeof rec.depositPercent === 'number' && Number.isFinite(rec.depositPercent) && rec.depositPercent >= 0) {
      entry.depositPercent = Math.min(100, Math.round(rec.depositPercent));
    }
    const mode = sanitizePaymentMode(rec.allowInPersonPayment);
    if (mode) entry.allowInPersonPayment = mode;
    if (Object.keys(entry).length > 0) out[cleanId] = entry;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeGalleryImages(primaryUrl: string, rawImages: unknown): string[] | undefined {
  if (!Array.isArray(rawImages)) return undefined;
  const out: string[] = [];
  for (const candidate of rawImages.slice(0, 20)) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (trimmed && isSafeImageSrc(trimmed) && !out.includes(trimmed)) {
      out.push(trimmed);
    }
  }
  if (primaryUrl && isSafeImageSrc(primaryUrl) && !out.includes(primaryUrl)) {
    out.unshift(primaryUrl);
  }
  return out.length > 0 ? out : undefined;
}

/**
 * Merges a Headless WordPress `/wp-json/kk/v1/bootstrap` response.
 * - Production callers never inject demo seed entities (defaults to empty baseline).
 * - Sandbox callers/tests may pass an explicit `fallbackDb` when previewing partial payloads.
 */
export function mergeWpBootstrapWithFallback(
  payload: WpBootstrapPayload,
  options?: { allowSeedFallback?: boolean; fallbackDb?: KeyKhalieDatabase },
): KeyKhalieDatabase {
  const allowSeedFallback = options?.allowSeedFallback ?? !isProductionMode();
  const fallback =
    allowSeedFallback && options?.fallbackDb
      ? options.fallbackDb
      : createEmptyProductionDatabase();
  const defaultSiteConfig = createDefaultSiteConfig();

  const mergedSiteConfig = payload.siteConfig
    ? {
        ...defaultSiteConfig,
        ...payload.siteConfig,
        header: { ...defaultSiteConfig.header, ...(payload.siteConfig.header ?? {}) },
        home: { ...defaultSiteConfig.home, ...(payload.siteConfig.home ?? {}) },
        aboutPage: { ...defaultSiteConfig.aboutPage, ...(payload.siteConfig.aboutPage ?? {}) },
        contactPage: { ...defaultSiteConfig.contactPage, ...(payload.siteConfig.contactPage ?? {}) },
        footer: { ...defaultSiteConfig.footer, ...(payload.siteConfig.footer ?? {}) },
        pageMeta: { ...defaultSiteConfig.pageMeta, ...(payload.siteConfig.pageMeta ?? {}) },
        articles:
          Array.isArray(payload.siteConfig.articles) && payload.siteConfig.articles.length > 0
            ? payload.siteConfig.articles
            : defaultSiteConfig.articles,
        testimonials:
          Array.isArray(payload.siteConfig.testimonials) && payload.siteConfig.testimonials.length > 0
            ? payload.siteConfig.testimonials
            : defaultSiteConfig.testimonials,
        supportChannels:
          Array.isArray(payload.siteConfig.supportChannels) && payload.siteConfig.supportChannels.length > 0
            ? payload.siteConfig.supportChannels
            : defaultSiteConfig.supportChannels,
        mobileNav:
          Array.isArray(payload.siteConfig.mobileNav) && payload.siteConfig.mobileNav.length > 0
            ? payload.siteConfig.mobileNav
            : defaultSiteConfig.mobileNav,
        mobileNavByRole: payload.siteConfig.mobileNavByRole
          ? {
              guest:
                Array.isArray(payload.siteConfig.mobileNavByRole.guest) &&
                payload.siteConfig.mobileNavByRole.guest.length > 0
                  ? payload.siteConfig.mobileNavByRole.guest
                  : defaultSiteConfig.mobileNavByRole!.guest,
              customer:
                Array.isArray(payload.siteConfig.mobileNavByRole.customer) &&
                payload.siteConfig.mobileNavByRole.customer.length > 0
                  ? payload.siteConfig.mobileNavByRole.customer
                  : defaultSiteConfig.mobileNavByRole!.customer,
              manager:
                Array.isArray(payload.siteConfig.mobileNavByRole.manager) &&
                payload.siteConfig.mobileNavByRole.manager.length > 0
                  ? payload.siteConfig.mobileNavByRole.manager
                  : defaultSiteConfig.mobileNavByRole!.manager,
              admin:
                Array.isArray(payload.siteConfig.mobileNavByRole.admin) &&
                payload.siteConfig.mobileNavByRole.admin.length > 0
                  ? payload.siteConfig.mobileNavByRole.admin
                  : defaultSiteConfig.mobileNavByRole!.admin,
            }
          : defaultSiteConfig.mobileNavByRole,
        homeLayout:
          Array.isArray(payload.siteConfig.homeLayout) &&
          payload.siteConfig.homeLayout.length > 0
            ? payload.siteConfig.homeLayout
            : defaultSiteConfig.homeLayout,
        themePalette: payload.siteConfig.themePalette
          ? {
              ...defaultSiteConfig.themePalette!,
              ...payload.siteConfig.themePalette,
            }
          : defaultSiteConfig.themePalette,
        panelMenus: payload.siteConfig.panelMenus
          ? {
              manager:
                payload.siteConfig.panelMenus.manager &&
                Array.isArray(payload.siteConfig.panelMenus.manager.groups) &&
                payload.siteConfig.panelMenus.manager.groups.length > 0 &&
                Array.isArray(payload.siteConfig.panelMenus.manager.items)
                  ? payload.siteConfig.panelMenus.manager
                  : defaultSiteConfig.panelMenus!.manager,
              customer:
                payload.siteConfig.panelMenus.customer &&
                Array.isArray(payload.siteConfig.panelMenus.customer.groups) &&
                payload.siteConfig.panelMenus.customer.groups.length > 0 &&
                Array.isArray(payload.siteConfig.panelMenus.customer.items)
                  ? payload.siteConfig.panelMenus.customer
                  : defaultSiteConfig.panelMenus!.customer,
            }
          : defaultSiteConfig.panelMenus,
        roadmap: payload.siteConfig.roadmap
          ? {
              ...(defaultSiteConfig.roadmap!),
              ...payload.siteConfig.roadmap,
              steps:
                Array.isArray(payload.siteConfig.roadmap.steps) &&
                payload.siteConfig.roadmap.steps.length > 0
                  ? payload.siteConfig.roadmap.steps.map((st) => ({
                      ...st,
                      ...(st.imageUrl && isSafeImageSrc(st.imageUrl) ? { imageUrl: st.imageUrl } : { imageUrl: undefined }),
                    }))
                  : defaultSiteConfig.roadmap!.steps,
            }
          : defaultSiteConfig.roadmap,
        featureTabs:
          Array.isArray(payload.siteConfig.featureTabs) &&
          payload.siteConfig.featureTabs.length > 0
            ? payload.siteConfig.featureTabs.map((tab) => ({
                ...tab,
                ...(tab.imageUrl && isSafeImageSrc(tab.imageUrl)
                  ? { imageUrl: tab.imageUrl }
                  : { imageUrl: undefined }),
              }))
            : defaultSiteConfig.featureTabs,
        bookingBoard: payload.siteConfig.bookingBoard
          ? {
              ...(defaultSiteConfig.bookingBoard!),
              ...payload.siteConfig.bookingBoard,
              highlights:
                Array.isArray(payload.siteConfig.bookingBoard.highlights) &&
                payload.siteConfig.bookingBoard.highlights.length > 0
                  ? payload.siteConfig.bookingBoard.highlights
                  : defaultSiteConfig.bookingBoard!.highlights,
              stories:
                Array.isArray(payload.siteConfig.bookingBoard.stories) &&
                payload.siteConfig.bookingBoard.stories.length > 0
                  ? payload.siteConfig.bookingBoard.stories.map((st) => ({
                      ...st,
                      imageUrl: isSafeImageSrc(st.imageUrl)
                        ? st.imageUrl
                        : '/images/biz-barber.webp',
                    }))
                  : defaultSiteConfig.bookingBoard!.stories,
            }
          : defaultSiteConfig.bookingBoard,
        heroScenarios:
          Array.isArray(payload.siteConfig.heroScenarios) &&
          payload.siteConfig.heroScenarios.length > 0
            ? payload.siteConfig.heroScenarios.map((sc) => ({
                ...sc,
                image: isSafeImageSrc(sc.image) ? sc.image : '/images/hero-studio.webp',
              }))
            : defaultSiteConfig.heroScenarios,
        mediaSlots: payload.siteConfig.mediaSlots
          ? {
              ...(defaultSiteConfig.mediaSlots ?? {}),
              ...(payload.siteConfig.mediaSlots.heroMobileBackdrop &&
              isSafeImageSrc(payload.siteConfig.mediaSlots.heroMobileBackdrop)
                ? { heroMobileBackdrop: payload.siteConfig.mediaSlots.heroMobileBackdrop }
                : {}),
              ...(payload.siteConfig.mediaSlots.plansBanner &&
              isSafeImageSrc(payload.siteConfig.mediaSlots.plansBanner)
                ? { plansBanner: payload.siteConfig.mediaSlots.plansBanner }
                : {}),
              ...(payload.siteConfig.mediaSlots.contactStudio &&
              isSafeImageSrc(payload.siteConfig.mediaSlots.contactStudio)
                ? { contactStudio: payload.siteConfig.mediaSlots.contactStudio }
                : {}),
              ...(payload.siteConfig.mediaSlots.registerVisual &&
              isSafeImageSrc(payload.siteConfig.mediaSlots.registerVisual)
                ? { registerVisual: payload.siteConfig.mediaSlots.registerVisual }
                : {}),
            }
          : defaultSiteConfig.mediaSlots,
        customPages: mergeMissingCustomPages(payload.siteConfig.customPages).pages,
        roleDefinitions:
          Array.isArray(payload.siteConfig.roleDefinitions) &&
          payload.siteConfig.roleDefinitions.length > 0
            ? sanitizeBranchRoleDefinitions(payload.siteConfig.roleDefinitions, 'platform')
            : defaultSiteConfig.roleDefinitions,
      }
    : fallback.siteConfig;

  return {
    ...fallback,
    categories:
      Array.isArray(payload.categories) && payload.categories.length > 0
        ? payload.categories
        : fallback.categories,
    featureCatalog:
      Array.isArray(payload.featureCatalog) && payload.featureCatalog.length > 0
        ? payload.featureCatalog
        : fallback.featureCatalog,
    plans:
      Array.isArray(payload.plans) && payload.plans.length > 0
        ? payload.plans
        : fallback.plans,
    tenants:
      Array.isArray(payload.tenants) && payload.tenants.length > 0
        ? payload.tenants.map((t) => {
            const parentTenantId =
              typeof t.parentTenantId === 'string' && t.parentTenantId.trim()
                ? t.parentTenantId.trim()
                : undefined;
            const branchLabel =
              typeof t.branchLabel === 'string' && t.branchLabel.trim()
                ? t.branchLabel.trim().slice(0, 60)
                : undefined;
            const branchLinkStatus: BranchLinkStatus | undefined =
              t.branchLinkStatus === 'approved' ||
              t.branchLinkStatus === 'pending' ||
              t.branchLinkStatus === 'rejected'
                ? t.branchLinkStatus
                : undefined;
            const branchInviteCode =
              typeof t.branchInviteCode === 'string' && t.branchInviteCode.trim()
                ? t.branchInviteCode.trim().slice(0, 32)
                : undefined;
            const normalizedRoles =
              Array.isArray(t.roleDefinitions) && t.roleDefinitions.length > 0
                ? sanitizeBranchRoleDefinitions(t.roleDefinitions, 'brand')
                : undefined;

            return {
              ...t,
              businessStructure: t.businessStructure === 'multi_branch' ? 'multi_branch' : 'single',
              ...(parentTenantId ? { parentTenantId } : { parentTenantId: undefined }),
              ...(branchLabel ? { branchLabel } : { branchLabel: undefined }),
              ...(branchLinkStatus ? { branchLinkStatus } : { branchLinkStatus: undefined }),
              ...(typeof t.isPrimaryBranch === 'boolean' ? { isPrimaryBranch: t.isPrimaryBranch } : {}),
              ...(branchInviteCode ? { branchInviteCode } : { branchInviteCode: undefined }),
              ...(typeof t.isVerifiedByAdmin === 'boolean'
                ? { isVerifiedByAdmin: t.isVerifiedByAdmin }
                : {}),
              ...(typeof t.allowInPersonPayment === 'boolean'
                ? { allowInPersonPayment: t.allowInPersonPayment }
                : {}),
              ...(t.bookingFlowOrder === 'service_first' || t.bookingFlowOrder === 'resource_first'
                ? { bookingFlowOrder: t.bookingFlowOrder }
                : {}),
              ...(normalizedRoles && normalizedRoles.length > 0
                ? { roleDefinitions: normalizedRoles }
                : { roleDefinitions: undefined }),
              heroBgColor:
                typeof t.heroBgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(t.heroBgColor.trim())
                  ? t.heroBgColor.trim()
                  : undefined,
              ...(t.profileSectionOrder
                ? { profileSectionOrder: normalizeProfileSectionOrder(t.profileSectionOrder) }
                : {}),
              ...(Array.isArray(t.customChannels)
                ? { customChannels: sanitizeCustomChannels(t.customChannels) }
                : {}),
              ...(typeof t.customDomain === 'string' && validateCustomDomainHostname(t.customDomain).valid && validateCustomDomainHostname(t.customDomain).normalized
                ? {
                    customDomain: validateCustomDomainHostname(t.customDomain).normalized,
                    customDomainStatus:
                      t.customDomainStatus === 'active' || t.customDomainStatus === 'pending_dns'
                        ? t.customDomainStatus
                        : 'pending_dns',
                  }
                : { customDomain: undefined, customDomainStatus: undefined }),
            };
          })
        : fallback.tenants,
    services:
      Array.isArray(payload.services) && payload.services.length > 0
        ? payload.services.map((s) => {
            const mode = sanitizePaymentMode(s.allowInPersonPayment);
            return {
              ...s,
              ...(mode ? { allowInPersonPayment: mode } : { allowInPersonPayment: undefined }),
              ...(Array.isArray(s.intakeFields) && s.intakeFields.length > 0
                ? {
                    intakeFields: s.intakeFields
                      .filter((f): f is ServiceIntakeField => Boolean(f && typeof f.id === 'string' && typeof f.label === 'string' && f.label.trim()))
                      .slice(0, 5)
                      .map((f) => ({
                        id: f.id.slice(0, 48),
                        label: f.label.trim().slice(0, 100),
                        type: (f.type === 'textarea' || f.type === 'select' ? f.type : 'text') as ServiceIntakeField['type'],
                        required: Boolean(f.required),
                        ...(Array.isArray(f.options) && f.options.length > 0 ? { options: f.options.slice(0, 12).map((o) => String(o).trim()).filter(Boolean) } : {}),
                        ...(typeof f.passportKey === 'string' && f.passportKey.trim() ? { passportKey: f.passportKey.trim().slice(0, 48) } : {}),
                      })),
                  }
                : { intakeFields: undefined }),
            };
          })
        : fallback.services,
    resources:
      Array.isArray(payload.resources) && payload.resources.length > 0
        ? payload.resources.map((r) => {
            const mode = sanitizePaymentMode(r.allowInPersonPayment);
            const overrides = sanitizeServiceOverrides(r.serviceOverrides);
            return {
              ...r,
              ...(mode ? { allowInPersonPayment: mode } : { allowInPersonPayment: undefined }),
              ...(overrides ? { serviceOverrides: overrides } : { serviceOverrides: undefined }),
            };
          })
        : fallback.resources,
    memberships:
      Array.isArray(payload.memberships) && payload.memberships.length > 0
        ? sanitizeTenantMemberships(payload.memberships)
        : fallback.memberships,
    gallery:
      Array.isArray(payload.gallery) && payload.gallery.length > 0
        ? payload.gallery.map((g) => {
            const images = sanitizeGalleryImages(g.imageUrl, g.images);
            return {
              ...g,
              galleryType: g.galleryType === 'portfolio' ? 'portfolio' : 'gallery',
              ...(images ? { images } : { images: undefined }),
            };
          })
        : fallback.gallery,
    galleryAlbums:
      Array.isArray(payload.galleryAlbums) && payload.galleryAlbums.length > 0
        ? payload.galleryAlbums
        : fallback.galleryAlbums,
    reviews:
      Array.isArray(payload.reviews) && payload.reviews.length > 0
        ? payload.reviews
        : fallback.reviews,
    articleComments:
      Array.isArray(payload.articleComments) && payload.articleComments.length > 0
        ? payload.articleComments
        : fallback.articleComments,
    navMenu:
      Array.isArray(payload.navMenu) && payload.navMenu.length > 0
        ? payload.navMenu
        : fallback.navMenu,
    tenantGrowth:
      Array.isArray(payload.tenantGrowth) && payload.tenantGrowth.length > 0
        ? payload.tenantGrowth.map((g) => ({
            ...g,
            ...(typeof g.smsCredits === 'number' && Number.isFinite(g.smsCredits)
              ? { smsCredits: Math.max(0, Math.round(g.smsCredits)) }
              : {}),
            ...(typeof g.smsCreditsTotalPurchased === 'number' && Number.isFinite(g.smsCreditsTotalPurchased)
              ? { smsCreditsTotalPurchased: Math.max(0, Math.round(g.smsCreditsTotalPurchased)) }
              : {}),
          }))
        : fallback.tenantGrowth,
    customerWallets:
      Array.isArray(payload.customerWallets) && payload.customerWallets.length > 0
        ? payload.customerWallets
        : fallback.customerWallets,
    walletTransactions:
      Array.isArray(payload.walletTransactions) && payload.walletTransactions.length > 0
        ? payload.walletTransactions
        : fallback.walletTransactions,
    servicePassports:
      Array.isArray(payload.servicePassports) && payload.servicePassports.length > 0
        ? payload.servicePassports
        : fallback.servicePassports,
    walkInQueue:
      Array.isArray(payload.walkInQueue) && payload.walkInQueue.length > 0
        ? payload.walkInQueue
        : fallback.walkInQueue,
    siteConfig: mergedSiteConfig,
  };
}

/**
 * Fetches live bootstrap data from Headless WordPress (`/wp-json/kk/v1/bootstrap`).
 */
export async function fetchWpBootstrap(
  wpBaseUrl: string,
  signal?: AbortSignal,
): Promise<KeyKhalieDatabase> {
  const safeBase = validateWpBaseUrl(wpBaseUrl);
  if (!safeBase) {
    throw new Error('نشانی سرور وردپرس معتبر نیست.');
  }

  const res = await fetch(`${safeBase}/wp-json/kk/v1/bootstrap`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(`خطای دریافت اطلاعات از وردپرس (${res.status})`);
  }

  const data = (await res.json()) as WpBootstrapPayload;
  return mergeWpBootstrapWithFallback(data, { allowSeedFallback: false });
}

export interface TenantGrowthSnapshotPayload {
  tenantId: string;
  scopeTenantId: string;
  smsCredits?: number;
  smsCreditsTotalPurchased?: number;
  walkInQueue?: KeyKhalieDatabase['walkInQueue'];
  servicePassports?: KeyKhalieDatabase['servicePassports'];
  customerWallets?: KeyKhalieDatabase['customerWallets'];
}

/**
 * Merges an authenticated tenant growth snapshot into the local database
 * scoped strictly to the requested tenantId and brand-root scopeTenantId.
 */
export function mergeTenantGrowthSnapshot(
  db: KeyKhalieDatabase,
  snapshot: TenantGrowthSnapshotPayload,
): KeyKhalieDatabase {
  const tid = snapshot.tenantId;
  const scopeId = snapshot.scopeTenantId || tid;
  if (!tid) return db;

  const existingGrowth = db.tenantGrowth ?? [];
  const hasGrowth = existingGrowth.some((g) => g.tenantId === tid);
  const nextCredits =
    typeof snapshot.smsCredits === 'number' && Number.isFinite(snapshot.smsCredits)
      ? Math.max(0, Math.round(snapshot.smsCredits))
      : undefined;
  const nextPurchased =
    typeof snapshot.smsCreditsTotalPurchased === 'number' &&
    Number.isFinite(snapshot.smsCreditsTotalPurchased)
      ? Math.max(0, Math.round(snapshot.smsCreditsTotalPurchased))
      : undefined;

  const nextTenantGrowth = hasGrowth
    ? existingGrowth.map((g) =>
        g.tenantId === tid
          ? {
              ...g,
              ...(nextCredits !== undefined ? { smsCredits: nextCredits } : {}),
              ...(nextPurchased !== undefined ? { smsCreditsTotalPurchased: nextPurchased } : {}),
              updatedAt: new Date().toISOString(),
            }
          : g,
      )
    : existingGrowth;

  const nextWalkIn = Array.isArray(snapshot.walkInQueue)
    ? [...(db.walkInQueue ?? []).filter((q) => q.tenantId !== tid), ...snapshot.walkInQueue]
    : db.walkInQueue;

  const nextPassports = Array.isArray(snapshot.servicePassports)
    ? [
        ...(db.servicePassports ?? []).filter((p) => p.scopeTenantId !== scopeId),
        ...snapshot.servicePassports,
      ]
    : db.servicePassports;

  const nextWallets = Array.isArray(snapshot.customerWallets)
    ? [
        ...(db.customerWallets ?? []).filter((w) => w.scopeTenantId !== scopeId),
        ...snapshot.customerWallets,
      ]
    : db.customerWallets;

  return {
    ...db,
    tenantGrowth: nextTenantGrowth,
    walkInQueue: nextWalkIn,
    servicePassports: nextPassports,
    customerWallets: nextWallets,
  };
}

