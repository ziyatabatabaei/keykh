import { KeyKhalieDatabase, NavMenuItem } from '@/src/types/contracts';
import { DEFAULT_NAV_MENU } from '@/src/data/defaults';
import { mergeMissingCustomPages } from '@/src/data/landingContent';
import { isPasswordHashed } from '@/src/lib/crypto';
import { stripDangerousKeys } from '@/src/lib/security';
import { isProductionMode } from '@/src/lib/runtimeMode';

export const DB_STORAGE_KEY = 'keykhalie_mvp_db_v1';
export const SESSION_STORAGE_KEY = 'keykhalie_session_user_id_v1';

/**
 * Migrate stored navMenu safely without pulling heavy seed fixtures into entry bundles.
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
 * Lightweight synchronous localStorage reader used by the app shell so returning
 * sandbox visitors hydrate instantly without statically bundling `src/data/seed.ts`.
 * Returns `null` when cache is missing, malformed, legacy-hashed, or in production mode.
 */
export function loadCachedDatabaseSync(): KeyKhalieDatabase | null {
  if (isProductionMode() || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = stripDangerousKeys(JSON.parse(raw) as KeyKhalieDatabase);
    if (
      !parsed ||
      !Array.isArray(parsed.tenants) ||
      !Array.isArray(parsed.plans) ||
      !Array.isArray(parsed.users)
    ) {
      return null;
    }
    const hasLegacyPassword = parsed.users.some((u) => {
      const record = u as unknown as Record<string, unknown>;
      return (
        'password' in record ||
        typeof u.passwordHash !== 'string' ||
        !isPasswordHashed(u.passwordHash)
      );
    });
    if (hasLegacyPassword) return null;
    if (!parsed.siteConfig) return null;
    const navResult = migrateNavMenu(parsed.navMenu);
    parsed.navMenu = navResult.items;
    const pagesResult = mergeMissingCustomPages(parsed.siteConfig.customPages);
    if (pagesResult.changed) {
      parsed.siteConfig = { ...parsed.siteConfig, customPages: pagesResult.pages };
    }
    return parsed;
  } catch {
    return null;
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
