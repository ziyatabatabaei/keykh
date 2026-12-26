/**
 * Cross-runtime public environment helper.
 * Uses explicit literal reads so both Vite (`import.meta.env.VITE_*`) and
 * Next.js (`process.env.NEXT_PUBLIC_*`) can statically inline values at build time,
 * while remaining safe under the Node test runner.
 */

function safeTrim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function getPublicWpBaseUrl(): string {
  try {
    const viteVal = safeTrim(import.meta.env?.VITE_WP_BASE_URL);
    if (viteVal) return viteVal;
  } catch {
    // ignore outside Vite
  }
  try {
    if (typeof process !== 'undefined' && process.env) {
      const nextVal = safeTrim(process.env.NEXT_PUBLIC_WP_BASE_URL);
      if (nextVal) return nextVal;
    }
  } catch {
    // ignore outside Node/Next
  }
  return '';
}

export function getPublicUseNextBff(): boolean {
  try {
    if (safeTrim(import.meta.env?.VITE_USE_NEXT_BFF) === 'true') {
      return true;
    }
  } catch {
    // ignore outside Vite
  }
  try {
    if (typeof process !== 'undefined' && process.env) {
      if (safeTrim(process.env.NEXT_PUBLIC_USE_NEXT_BFF) === 'true') {
        return true;
      }
    }
  } catch {
    // ignore outside Node/Next
  }
  return false;
}

export function getPublicGoogleMapsApiKey(): string {
  try {
    const viteVal = safeTrim(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY);
    if (viteVal) return viteVal;
  } catch {
    // ignore outside Vite
  }
  try {
    if (typeof process !== 'undefined' && process.env) {
      const nextVal = safeTrim(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
      if (nextVal) return nextVal;
    }
  } catch {
    // ignore outside Node/Next
  }
  return '';
}

export type ConfiguredRuntimeMode = 'preview-sandbox' | 'production' | 'auto';

export function getPublicRuntimeMode(): ConfiguredRuntimeMode {
  let raw = '';
  try {
    const viteVal = safeTrim(import.meta.env?.VITE_RUNTIME_MODE).toLowerCase();
    if (viteVal) raw = viteVal;
  } catch {
    // ignore outside Vite
  }
  if (!raw) {
    try {
      if (typeof process !== 'undefined' && process.env) {
        const nextVal = safeTrim(process.env.NEXT_PUBLIC_RUNTIME_MODE).toLowerCase();
        if (nextVal) raw = nextVal;
      }
    } catch {
      // ignore outside Node/Next
    }
  }
  if (raw === 'production' || raw === 'preview-sandbox') {
    return raw;
  }
  return 'auto';
}
