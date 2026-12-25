/**
 * Measures fixed header + sticky mobile panel navigation bars so scrolled-to
 * sections and edit forms always land visibly BELOW sticky chrome on all viewports.
 */
export function getStickyChromeOffset(extraPadding = 14): number {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return 140;
  }

  let offset = 0;

  const header = document.querySelector('header');
  if (header) {
    const style = window.getComputedStyle(header);
    if (style.position === 'fixed' || style.position === 'sticky') {
      const rect = header.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom > 0) {
        offset = Math.max(offset, rect.bottom);
      }
    }
  }

  const stickyBars = document.querySelectorAll<HTMLElement>('[data-sticky-panel-nav="true"]');
  stickyBars.forEach((bar) => {
    const rect = bar.getBoundingClientRect();
    if (rect.height > 0 && rect.width > 0) {
      const style = window.getComputedStyle(bar);
      if (style.display !== 'none' && style.visibility !== 'hidden') {
        offset += rect.height;
      }
    }
  });

  // Fallback safeguard for mobile where header + sticky panel switcher ≈ 124–136px
  const minFallback = window.innerWidth < 1024 ? 128 : 80;
  return Math.max(offset, minFallback) + extraPadding;
}

export function scrollElementBelowStickyChrome(
  el: HTMLElement | null | undefined,
  options?: {
    extraPadding?: number;
    focusInput?: boolean;
    behavior?: ScrollBehavior;
  },
): void {
  if (!el || typeof window === 'undefined') return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = reduced ? 'auto' : (options?.behavior ?? 'smooth');
  const offset = getStickyChromeOffset(options?.extraPadding ?? 16);
  const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset);

  window.scrollTo({ top, left: 0, behavior });

  if (options?.focusInput) {
    const focusable = el.querySelector<HTMLElement>(
      'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
    );
    if (focusable) {
      try {
        focusable.focus({ preventScroll: true });
      } catch {
        // Older mobile browsers may ignore preventScroll
      }
    }
  }
}

export function scrollToIdBelowStickyChrome(
  id: string,
  options?: { extraPadding?: number; behavior?: ScrollBehavior },
): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.getElementById(id);
  if (!el) return false;
  scrollElementBelowStickyChrome(el, options);
  return true;
}
