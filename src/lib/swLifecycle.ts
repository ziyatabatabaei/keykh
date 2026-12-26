export interface SwReloadGuardContext {
  pathname: string;
  activeTagName?: string | null;
  activeIsContentEditable?: boolean;
  hasOpenModal?: boolean;
}

const PROTECTED_SW_RELOAD_PREFIXES = ['/panel', '/register-business', '/admin'];
const FORM_ELEMENT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Prevents abrupt Service Worker `location.reload()` while the user is actively
 * typing in a form, working inside management panels, or interacting with a modal.
 */
export function shouldDeferSwReload(ctx: SwReloadGuardContext): boolean {
  const path = String(ctx.pathname || '/').toLowerCase();
  if (
    PROTECTED_SW_RELOAD_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return true;
  }

  const tag = String(ctx.activeTagName || '').toUpperCase();
  if (FORM_ELEMENT_TAGS.has(tag) || Boolean(ctx.activeIsContentEditable)) {
    return true;
  }

  if (ctx.hasOpenModal) {
    return true;
  }

  return false;
}

export function readCurrentSwReloadContext(): SwReloadGuardContext {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return { pathname: '/' };
  }
  const active = document.activeElement as HTMLElement | null;
  return {
    pathname: window.location.pathname,
    activeTagName: active?.tagName ?? null,
    activeIsContentEditable: Boolean(active?.isContentEditable),
    hasOpenModal: Boolean(document.querySelector('[role="dialog"][aria-modal="true"]')),
  };
}
