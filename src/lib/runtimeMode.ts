import { createDefaultSiteConfig } from '@/src/data/landingContent';
import { KeyKhalieDatabase } from '@/src/types/contracts';
import {
  getPublicRuntimeMode,
  getPublicUseNextBff,
  getPublicWpBaseUrl,
} from '@/src/lib/env';

export type AppRuntimeMode = 'preview-sandbox' | 'production';

export interface RuntimeResolutionOverrides {
  configuredRuntimeMode?: string;
  wpBaseUrl?: string;
  useNextBff?: boolean;
  nodeEnv?: string;
}

/**
 * Resolves whether KeyKhalie runs in standalone preview-sandbox mode or fail-closed production mode.
 *
 * Critical guard:
 * - Explicit `production` mode NEVER falls back to `preview-sandbox`, even if backend env vars are missing.
 * - Any configured WordPress URL or Next.js BFF also enforces `production` semantics unless explicitly overridden in non-production builds.
 */
export function resolveAppRuntimeMode(
  overrides?: RuntimeResolutionOverrides,
): AppRuntimeMode {
  const configuredRaw = (
    overrides?.configuredRuntimeMode ?? getPublicRuntimeMode()
  )
    .trim()
    .toLowerCase();
  const wpBaseUrl = (overrides?.wpBaseUrl ?? getPublicWpBaseUrl()).trim();
  const useNextBff = overrides?.useNextBff ?? getPublicUseNextBff();
  const nodeEnv = (
    overrides?.nodeEnv ??
    (typeof process !== 'undefined' && process.env ? process.env.NODE_ENV : '') ??
    ''
  )
    .trim()
    .toLowerCase();

  if (configuredRaw === 'production') {
    return 'production';
  }

  if (useNextBff || wpBaseUrl.length > 0) {
    if (configuredRaw === 'preview-sandbox' && nodeEnv !== 'production') {
      return 'preview-sandbox';
    }
    return 'production';
  }

  return 'preview-sandbox';
}

export function isPreviewSandboxMode(): boolean {
  return resolveAppRuntimeMode() === 'preview-sandbox';
}

export function isProductionMode(): boolean {
  return resolveAppRuntimeMode() === 'production';
}

export function assertSandboxAllowed(featureName: string): void {
  if (!isPreviewSandboxMode()) {
    throw new Error(
      `عملیات آزمایشی "${featureName}" در حالت production مجاز نیست.`,
    );
  }
}

/**
 * Structural empty database shell used before live backend hydration in production mode.
 * Intentionally avoids importing `src/data/seed.ts` so preview fixtures never leak into production state.
 */
export function createEmptyProductionDatabase(): KeyKhalieDatabase {
  return {
    version: 1,
    users: [],
    memberships: [],
    tenants: [],
    resources: [],
    categories: [],
    plans: [],
    featureCatalog: [],
    services: [],
    gallery: [],
    galleryAlbums: [],
    appointments: [],
    reviews: [],
    articleComments: [],
    waitlist: [],
    notifications: [],
    tickets: [],
    contactMessages: [],
    mediaAssets: [],
    navMenu: [],
    siteConfig: createDefaultSiteConfig(),
  };
}
