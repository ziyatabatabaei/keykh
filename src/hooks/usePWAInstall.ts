import { useEffect, useState } from 'react';
import { resolveTenantSlugFromHostname } from '@/src/lib/routing';
import { getAppScopeKey, sanitizeManifestSlug } from '@/src/lib/tenantPwa';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PromptStoreState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  promptScopeKey: string | null;
  isInstalled: boolean;
  isIOS: boolean;
  bootScopeKey: string;
}

function detectCurrentManifestScopeKey(): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'platform';
  }
  const subSlug = resolveTenantSlugFromHostname(window.location.hostname);
  if (subSlug) return getAppScopeKey(subSlug);

  const manifestHref =
    document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.getAttribute('href') ?? '';
  const kkMatch = manifestHref.match(/\/kk-manifest\/([a-z0-9-]+)\.webmanifest/i);
  if (kkMatch?.[1]) return getAppScopeKey(kkMatch[1]);

  const apiMatch = manifestHref.match(/\/api\/manifest\/([a-z0-9-]+)/i);
  if (apiMatch?.[1]) return getAppScopeKey(apiMatch[1]);

  const pathMatch = window.location.pathname.match(/^\/business\/([a-z0-9-]+)\/?$/i);
  if (pathMatch?.[1] && manifestHref && manifestHref !== '/manifest.webmanifest') {
    return getAppScopeKey(pathMatch[1]);
  }

  return 'platform';
}

const storeState: PromptStoreState = {
  deferredPrompt: null,
  promptScopeKey: null,
  isInstalled: false,
  isIOS: false,
  bootScopeKey: 'platform',
};

let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

function ensureStoreInitialized() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  storeState.isInstalled =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const ua = window.navigator.userAgent.toLowerCase();
  storeState.isIOS = /iphone|ipad|ipod/.test(ua);
  storeState.bootScopeKey = detectCurrentManifestScopeKey();

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    storeState.deferredPrompt = event as BeforeInstallPromptEvent;
    storeState.promptScopeKey = detectCurrentManifestScopeKey();
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    storeState.isInstalled = true;
    storeState.deferredPrompt = null;
    storeState.promptScopeKey = null;
    notifyListeners();
  });
}

/**
 * Manages scope-isolated PWA installability across Chromium/Android (`beforeinstallprompt`)
 * and iOS Safari (guided "Add to Home Screen" modal).
 *
 * Critically prevents a `beforeinstallprompt` event captured on `/` (`platform`) from firing
 * when the user clicks "Install" inside an individual business profile (`tenant:<slug>`),
 * and vice versa.
 */
export function usePWAInstall(expectedScopeKey = 'platform') {
  const normalizedScope =
    expectedScopeKey.startsWith('tenant:')
      ? `tenant:${sanitizeManifestSlug(expectedScopeKey.slice(7))}`
      : 'platform';

  const [, setTick] = useState(0);

  useEffect(() => {
    ensureStoreInitialized();
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const hasPrompt = Boolean(storeState.deferredPrompt);
  const matchesScope = hasPrompt && storeState.promptScopeKey === normalizedScope;
  const isScopeMismatch = hasPrompt && storeState.promptScopeKey !== normalizedScope;
  const isBootedInDifferentScope =
    typeof window !== 'undefined' &&
    normalizedScope !== 'platform' &&
    storeState.bootScopeKey !== normalizedScope;

  const install = async (): Promise<boolean> => {
    if (!storeState.deferredPrompt || storeState.promptScopeKey !== normalizedScope) {
      return false;
    }
    const promptEvent = storeState.deferredPrompt;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      storeState.isInstalled = true;
      storeState.deferredPrompt = null;
      storeState.promptScopeKey = null;
      notifyListeners();
      return true;
    }
    return false;
  };

  return {
    isInstallable: matchesScope,
    isScopeMismatch,
    isBootedInDifferentScope,
    isInstalled: storeState.isInstalled,
    isIOS: storeState.isIOS,
    install,
  };
}
