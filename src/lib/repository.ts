import { KeyKhalieDatabase, NavMenuItem } from '@/src/types/contracts';
import { createSeedDatabase, DEFAULT_NAV_MENU } from '@/src/data/seed';
import { createDefaultSiteConfig } from '@/src/data/landingContent';
import { isPasswordHashed } from '@/src/lib/crypto';
import { sanitizeSafeHref, stripDangerousKeys } from '@/src/lib/security';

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
    }));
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
      };
    }

    if (migrated) saveDatabase(parsed);
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: KeyKhalieDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    console.warn('Could not persist KeyKhalie database to localStorage.');
  }
}

export function resetDatabase(): KeyKhalieDatabase {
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
