import { KeyKhalieDatabase, NavMenuItem } from '@/src/types/contracts';
import { createSeedDatabase, DEFAULT_NAV_MENU } from '@/src/data/seed';
import { createDefaultSiteConfig } from '@/src/data/landingContent';
import { isPasswordHashed } from '@/src/lib/crypto';
import { sanitizeSafeHref, stripDangerousKeys } from '@/src/lib/security';
import {
  assertSandboxAllowed,
  createEmptyProductionDatabase,
  isProductionMode,
} from '@/src/lib/runtimeMode';

const DB_STORAGE_KEY = 'keykhalie_mvp_db_v1';
const SESSION_STORAGE_KEY = 'keykhalie_session_user_id_v1';

/**
 * Migrate stored navMenu safely:
 * - Remove legacy 'راهنما' (nav-how) per updated header structure
 * - Ensure 'درباره ما' (about) and 'تماس با ما' (contact) exist
 */
export function migrateNavMenu(existing?: NavMenuItem[]): { items: NavMenuItem[]; changed: boolean } {
  if (!Array.isArray(existing) || existing.length === 0) {
    return {
      items: DEFAULT_NAV_MENU.map((item) => ({
        ...item,
        children: item.children.map((sub) => ({ ...sub })),
      })),
      changed: true,
    };
  }

  let changed = false;
  const filtered = existing.filter((m) => {
    if (m.id === 'nav-how' || m.actionType === 'scroll_how') {
      changed = true;
      return false;
    }
    return true;
  });

  const normalized = filtered.map((m) => {
    if (m.id === 'nav-businesses' && m.actionType === 'scroll_directory') {
      changed = true;
      return { ...m, actionType: 'view' as const, target: 'businesses' };
    }
    return m;
  });

  const hasAbout = normalized.some((m) => m.id === 'nav-about' || (m.actionType === 'view' && m.target === 'about'));
  const hasContact = normalized.some((m) => m.id === 'nav-contact' || (m.actionType === 'view' && m.target === 'contact'));

  if (!hasAbout) {
    const defAbout = DEFAULT_NAV_MENU.find((m) => m.id === 'nav-about');
    if (defAbout) {
      normalized.push({ ...defAbout, children: [] });
      changed = true;
    }
  }
  if (!hasContact) {
    const defContact = DEFAULT_NAV_MENU.find((m) => m.id === 'nav-contact');
    if (defContact) {
      normalized.push({ ...defContact, children: [] });
      changed = true;
    }
  }

  return { items: normalized, changed };
}

/**
 * Repository Adapter Pattern (lib/repository)
 * Currently backed by localStorage for rapid local MVP testing.
 * When deploying to VPS, swap these functions to call `https://kk.keykhalie.ir/wp-json/kk/v1/*`.
 */
export function loadDatabase(): KeyKhalieDatabase {
  if (isProductionMode()) {
    return createEmptyProductionDatabase();
  }
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    const parsed = stripDangerousKeys(JSON.parse(raw) as KeyKhalieDatabase);
    if (
      !parsed ||
      !Array.isArray(parsed.tenants) ||
      !Array.isArray(parsed.plans) ||
      !Array.isArray(parsed.users)
    ) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    // Security migration: drop any legacy records storing plain-text passwords
    const hasLegacyPassword = parsed.users.some((u) => {
      const record = u as unknown as Record<string, unknown>;
      return (
        'password' in record ||
        typeof u.passwordHash !== 'string' ||
        !isPasswordHashed(u.passwordHash)
      );
    });
    if (hasLegacyPassword) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }

    const seedRef = createSeedDatabase();
    let migrated = false;

    const navResult = migrateNavMenu(parsed.navMenu);
    parsed.navMenu = navResult.items;
    if (navResult.changed) migrated = true;

    const legacyImageMap: Record<string, string> = {
      '/src/assets/images/hero_showcase_studio_1797778421376.jpg': '/images/hero-studio.webp',
      '/src/assets/images/business_barber_hero_1797778416519.jpg': '/images/biz-barber.webp',
      '/src/assets/images/business_beauty_salon_1797778418271.jpg': '/images/biz-beauty.webp',
      '/src/assets/images/business_gamenet_arena_1797778417778.jpg': '/images/biz-gamenet.webp',
      '/src/assets/images/business_mechanic_garage_1797778417667.jpg': '/images/biz-mechanic.webp',
      '/src/assets/images/business_cafe_lounge_1797778417734.jpg': '/images/biz-cafe.webp',
    };
    const remapImage = (url: string): string => {
      if (url && legacyImageMap[url]) {
        migrated = true;
        return legacyImageMap[url];
      }
      return url;
    };

    parsed.categories = parsed.categories.map((c) => ({
      ...c,
      coverImage: remapImage(c.coverImage),
    }));
    parsed.gallery = parsed.gallery.map((g) => ({
      ...g,
      imageUrl: remapImage(g.imageUrl),
      galleryType: g.galleryType ?? (g.id.startsWith('pf-') ? 'portfolio' : 'gallery'),
    }));
    parsed.users = parsed.users.map((u) => {
      const seedUser = seedRef.users.find((su) => su.id === u.id);
      if (!seedUser) return u;
      const needsFavorites = !Array.isArray(u.favoriteTenantIds) && Array.isArray(seedUser.favoriteTenantIds);
      const needsAvatar = !u.avatarImage && Boolean(seedUser.avatarImage);
      const needsCity = !u.city && Boolean(seedUser.city);
      const needsBio = !u.bio && Boolean(seedUser.bio);
      const needsSpecialty = !u.specialtyTitle && Boolean(seedUser.specialtyTitle);
      if (needsFavorites || needsAvatar || needsCity || needsBio || needsSpecialty) {
        migrated = true;
        return {
          ...u,
          favoriteTenantIds: Array.isArray(u.favoriteTenantIds)
            ? u.favoriteTenantIds
            : seedUser.favoriteTenantIds
              ? [...seedUser.favoriteTenantIds]
              : [],
          avatarImage: u.avatarImage ?? seedUser.avatarImage,
          city: u.city ?? seedUser.city,
          specialtyTitle: u.specialtyTitle ?? seedUser.specialtyTitle,
          bio: u.bio ?? seedUser.bio,
        };
      }
      return u;
    });
    parsed.tenants = parsed.tenants.map((t) => {
      const remappedCover = remapImage(t.coverImage);
      const match = seedRef.tenants.find((st) => st.id === t.id);
      if (!match) return remappedCover !== t.coverImage ? { ...t, coverImage: remappedCover } : t;
      if (!t.province || typeof t.lat !== 'number' || typeof t.lng !== 'number' || remappedCover !== t.coverImage) {
        migrated = true;
        return {
          ...t,
          coverImage: remappedCover,
          province: t.province ?? match.province,
          lat: typeof t.lat === 'number' ? t.lat : match.lat,
          lng: typeof t.lng === 'number' ? t.lng : match.lng,
        };
      }
      return t;
    });
    if (!Array.isArray(parsed.reviews)) {
      parsed.reviews = seedRef.reviews ?? [];
      migrated = true;
    }
    if (!Array.isArray(parsed.waitlist)) {
      parsed.waitlist = [];
      migrated = true;
    }
    if (!Array.isArray(parsed.tickets)) {
      parsed.tickets = seedRef.tickets ?? [];
      migrated = true;
    }
    if (!Array.isArray(parsed.contactMessages)) {
      parsed.contactMessages = [];
      migrated = true;
    }
    if (!Array.isArray(parsed.resources) || parsed.resources.length === 0) {
      parsed.resources = seedRef.resources ?? [];
      migrated = true;
    }
    if (!Array.isArray(parsed.memberships) || parsed.memberships.length === 0) {
      parsed.memberships = seedRef.memberships ?? [];
      migrated = true;
    }
    if (!Array.isArray(parsed.mediaAssets)) {
      parsed.mediaAssets = [];
      migrated = true;
    }
    // Additive migration: append newly introduced default categories & demo test profiles
    for (const seedCat of seedRef.categories) {
      if (!parsed.categories.some((c) => c.id === seedCat.id)) {
        parsed.categories.push(seedCat);
        migrated = true;
      }
    }
    const navBizItem = parsed.navMenu.find((m) => m.id === 'nav-businesses');
    const seedNavBiz = DEFAULT_NAV_MENU.find((m) => m.id === 'nav-businesses');
    if (navBizItem && seedNavBiz) {
      for (const seedSub of seedNavBiz.children) {
        if (!navBizItem.children.some((sub) => sub.id === seedSub.id || sub.target === seedSub.target)) {
          navBizItem.children.push({ ...seedSub });
          migrated = true;
        }
      }
    }
    for (const seedTenant of seedRef.tenants) {
      if (!parsed.tenants.some((t) => t.id === seedTenant.id)) {
        parsed.tenants.push(seedTenant);
        migrated = true;
      }
    }
    for (const seedUser of seedRef.users) {
      if (!parsed.users.some((u) => u.id === seedUser.id)) {
        parsed.users.push(seedUser);
        migrated = true;
      }
    }
    for (const seedMem of seedRef.memberships ?? []) {
      if (!parsed.memberships.some((m) => m.id === seedMem.id)) {
        parsed.memberships.push(seedMem);
        migrated = true;
      }
    }
    for (const seedRes of seedRef.resources ?? []) {
      if (!parsed.resources.some((r) => r.id === seedRes.id)) {
        parsed.resources.push(seedRes);
        migrated = true;
      }
    }
    for (const seedSrv of seedRef.services) {
      if (!parsed.services.some((s) => s.id === seedSrv.id)) {
        parsed.services.push(seedSrv);
        migrated = true;
      }
    }
    for (const seedGal of seedRef.gallery) {
      if (!parsed.gallery.some((g) => g.id === seedGal.id)) {
        parsed.gallery.push(seedGal);
        migrated = true;
      }
    }
    for (const seedAppt of seedRef.appointments) {
      if (
        (seedAppt.tenantId === 't-clinic' || seedAppt.tenantId === 't-sports') &&
        !parsed.appointments.some((a) => a.id === seedAppt.id)
      ) {
        parsed.appointments.push(seedAppt);
        migrated = true;
      }
    }
    for (const seedRev of seedRef.reviews ?? []) {
      if (!parsed.reviews.some((r) => r.id === seedRev.id)) {
        parsed.reviews.push(seedRev);
        migrated = true;
      }
    }
    parsed.plans = parsed.plans.map((p) => {
      const seedPlan = seedRef.plans.find((sp) => sp.id === p.id);
      if (!seedPlan) return p;
      const needsBullets = p.customHighlightBullets === undefined && Array.isArray(seedPlan.customHighlightBullets);
      const needsBadge = p.badgeText === undefined && seedPlan.badgeText !== undefined;
      const needsOrder = p.displayOrder === undefined && seedPlan.displayOrder !== undefined;
      const needsAudience = !p.audience && Boolean(seedPlan.audience);
      if (needsBullets || needsBadge || needsOrder || needsAudience) {
        migrated = true;
        return {
          ...p,
          audience: p.audience || seedPlan.audience,
          badgeText: p.badgeText ?? seedPlan.badgeText,
          displayOrder: p.displayOrder ?? seedPlan.displayOrder,
          customHighlightBullets:
            p.customHighlightBullets ??
            (seedPlan.customHighlightBullets ? [...seedPlan.customHighlightBullets] : undefined),
        };
      }
      return p;
    });
    // Ensure unified feature keys exist in persisted featureCatalog & plans
    for (const seedFeat of seedRef.featureCatalog) {
      if (!parsed.featureCatalog.some((f) => f.key === seedFeat.key)) {
        parsed.featureCatalog.push(seedFeat);
        parsed.plans = parsed.plans.map((p) => {
          const seedPlan = seedRef.plans.find((sp) => sp.id === p.id);
          return {
            ...p,
            features: {
              ...p.features,
              [seedFeat.key]: seedPlan ? Boolean(seedPlan.features[seedFeat.key]) : false,
            },
          };
        });
        migrated = true;
      }
    }
    const defaults = createDefaultSiteConfig();
    if (!parsed.siteConfig) {
      parsed.siteConfig = defaults;
      migrated = true;
    } else {
      parsed.siteConfig = {
        ...defaults,
        ...parsed.siteConfig,
        header: { ...defaults.header, ...(parsed.siteConfig.header ?? {}) },
        home: { ...defaults.home, ...(parsed.siteConfig.home ?? {}) },
        aboutPage: { ...defaults.aboutPage, ...(parsed.siteConfig.aboutPage ?? {}) },
        contactPage: { ...defaults.contactPage, ...(parsed.siteConfig.contactPage ?? {}) },
        footer: { ...defaults.footer, ...(parsed.siteConfig.footer ?? {}) },
        pageMeta: { ...defaults.pageMeta, ...(parsed.siteConfig.pageMeta ?? {}) },
        articles: Array.isArray(parsed.siteConfig.articles) ? parsed.siteConfig.articles : defaults.articles,
        testimonials: Array.isArray(parsed.siteConfig.testimonials)
          ? parsed.siteConfig.testimonials
          : defaults.testimonials,
        supportChannels: Array.isArray(parsed.siteConfig.supportChannels)
          ? parsed.siteConfig.supportChannels.map((ch) => ({
              ...ch,
              href: ch.type === 'ticket' ? ch.href : sanitizeSafeHref(ch.href),
            }))
          : defaults.supportChannels,
        customPages: Array.isArray(parsed.siteConfig.customPages)
          ? parsed.siteConfig.customPages
          : defaults.customPages,
        mobileNav: (() => {
          const existingNav = Array.isArray(parsed.siteConfig.mobileNav) && parsed.siteConfig.mobileNav.length > 0
            ? parsed.siteConfig.mobileNav
            : defaults.mobileNav ?? [];
          let next = existingNav.map((item) => {
            if (item.actionType === 'map' && item.label.trim() === 'نقشه اطراف') {
              migrated = true;
              return { ...item, label: 'نقشه' };
            }
            if (
              item.actionType === 'panel_or_auth' &&
              (item.label.trim() === 'ورود / پنل' ||
                item.label.trim() === 'ورود / ثبت‌نام' ||
                item.label.trim() === 'پنل من')
            ) {
              migrated = true;
              return { ...item, label: 'ورود' };
            }
            return item;
          });
          if (!next.some((item) => item.actionType === 'search') && next.length < 5) {
            const searchDefault = (defaults.mobileNav ?? []).find((item) => item.actionType === 'search');
            if (searchDefault) {
              next = [...next];
              next.splice(Math.min(2, next.length), 0, searchDefault);
              migrated = true;
            }
          }
          return next;
        })(),
      };
    }

    if (migrated) saveDatabase(parsed);
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: KeyKhalieDatabase): void {
  if (isProductionMode()) return;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    console.warn('Could not persist KeyKhalie database to localStorage.');
  }
}

export function resetDatabase(): KeyKhalieDatabase {
  assertSandboxAllowed('resetDatabase');
  const seed = createSeedDatabase();
  saveDatabase(seed);
  return seed;
}

export function loadSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_STORAGE_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
