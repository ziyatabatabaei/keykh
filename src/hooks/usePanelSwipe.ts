import { useCallback, useRef, useState } from 'react';
import { playUiSound } from '@/src/lib/soundEffects';

export interface PanelSwipeOptions<TParent extends string, TSub extends string = string> {
  /** Ordered list of visible parent tabs */
  parentTabs: readonly TParent[];
  /** Currently active parent tab */
  activeParentTab: TParent;
  /** Callback to switch parent tab */
  onChangeParentTab: (next: TParent) => void;
  /** Optional ordered sub-tabs for the currently active parent tab */
  activeSubTabs?: readonly TSub[];
  /** Currently active sub-tab id (when activeSubTabs is provided) */
  activeSubTab?: TSub;
  /** Callback to switch sub-tab */
  onChangeSubTab?: (next: TSub) => void;
  /** Minimum horizontal swipe distance in px (default 58) */
  thresholdPx?: number;
  /** Disable swipe listener completely (e.g. when a modal is open) */
  disabled?: boolean;
}

const INTERACTIVE_SKIP_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [data-swipe-ignore="true"], [data-sticky-panel-nav="true"], [role="tablist"], [role="slider"]';

function shouldIgnoreSwipeTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(INTERACTIVE_SKIP_SELECTOR)) return true;

  // Walk ancestors to skip inside any horizontally scrollable container (tables, carousels, sliders)
  let cur: Element | null = target;
  while (cur && cur !== document.body) {
    const style = window.getComputedStyle(cur);
    const ox = style.overflowX;
    if (
      (ox === 'auto' || ox === 'scroll') &&
      cur.scrollWidth > cur.clientWidth + 2
    ) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Instagram-style horizontal swipe navigation for RTL panels with nested sub-tab rollover:
 * - Strictly ignores touches inside interactive sliders, wallet decks, swipe-action rows,
 *   galleries, tablists, and horizontal scroll containers.
 * - Uses subtle clamped elastic feedback inside an overflow-x-clip container so headings
 *   and controls never shift or clip off-screen.
 */
export function usePanelSwipe<TParent extends string, TSub extends string = string>({
  parentTabs,
  activeParentTab,
  onChangeParentTab,
  activeSubTabs,
  activeSubTab,
  onChangeSubTab,
  thresholdPx = 64,
  disabled = false,
}: PanelSwipeOptions<TParent, TSub>) {
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const lockedRef = useRef<'none' | 'horizontal' | 'vertical'>('none');
  const ignoreRef = useRef(false);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'next' | 'prev' | null>(null);

  const resetGesture = useCallback(() => {
    startXRef.current = null;
    startYRef.current = null;
    lockedRef.current = 'none';
    ignoreRef.current = false;
    setSwipeOffsetX(0);
    setIsDragging(false);
  }, []);

  const canStep = useCallback(
    (dir: 'next' | 'prev'): boolean => {
      if (activeSubTabs && activeSubTabs.length > 1 && activeSubTab && onChangeSubTab) {
        const subIdx = activeSubTabs.indexOf(activeSubTab);
        if (dir === 'next' && subIdx >= 0 && subIdx < activeSubTabs.length - 1) return true;
        if (dir === 'prev' && subIdx > 0) return true;
      }
      const pIdx = parentTabs.indexOf(activeParentTab);
      if (dir === 'next' && pIdx >= 0 && pIdx < parentTabs.length - 1) return true;
      if (dir === 'prev' && pIdx > 0) return true;
      return false;
    },
    [activeParentTab, activeSubTab, activeSubTabs, onChangeSubTab, parentTabs],
  );

  const stepDirection = useCallback(
    (dir: 'next' | 'prev') => {
      setSwipeDirection(dir);
      if (activeSubTabs && activeSubTabs.length > 1 && activeSubTab && onChangeSubTab) {
        const subIdx = activeSubTabs.indexOf(activeSubTab);
        if (dir === 'next' && subIdx >= 0 && subIdx < activeSubTabs.length - 1) {
          playUiSound('switch');
          onChangeSubTab(activeSubTabs[subIdx + 1]);
          return;
        }
        if (dir === 'prev' && subIdx > 0) {
          playUiSound('switch');
          onChangeSubTab(activeSubTabs[subIdx - 1]);
          return;
        }
      }
      const pIdx = parentTabs.indexOf(activeParentTab);
      if (dir === 'next' && pIdx >= 0 && pIdx < parentTabs.length - 1) {
        playUiSound('navigate');
        onChangeParentTab(parentTabs[pIdx + 1]);
      } else if (dir === 'prev' && pIdx > 0) {
        playUiSound('navigate');
        onChangeParentTab(parentTabs[pIdx - 1]);
      }
    },
    [activeParentTab, activeSubTab, activeSubTabs, onChangeParentTab, onChangeSubTab, parentTabs],
  );

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || e.defaultPrevented || e.touches.length !== 1) return;
      if (shouldIgnoreSwipeTarget(e.target)) {
        ignoreRef.current = true;
        return;
      }
      ignoreRef.current = false;
      startXRef.current = e.touches[0].clientX;
      startYRef.current = e.touches[0].clientY;
      lockedRef.current = 'none';
      setIsDragging(false);
    },
    [disabled],
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (
        disabled ||
        e.defaultPrevented ||
        ignoreRef.current ||
        startXRef.current === null ||
        startYRef.current === null
      ) {
        return;
      }
      const dx = e.touches[0].clientX - startXRef.current;
      const dy = e.touches[0].clientY - startYRef.current;

      if (lockedRef.current === 'none') {
        if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx) * 0.9) {
          lockedRef.current = 'vertical';
          return;
        }
        if (Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy) * 1.55) {
          lockedRef.current = 'horizontal';
          setIsDragging(true);
        } else {
          return;
        }
      }

      if (lockedRef.current === 'horizontal') {
        // In RTL, dragging finger right (+dx) moves forward ("next"); dragging left (-dx) moves "prev"
        const intendedDir: 'next' | 'prev' = dx > 0 ? 'next' : 'prev';
        const allowed = canStep(intendedDir);
        const resistance = allowed ? 0.16 : 0.04;
        const clamped = Math.max(-20, Math.min(20, dx * resistance));
        setSwipeOffsetX(clamped);
      }
    },
    [canStep, disabled],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (
        disabled ||
        ignoreRef.current ||
        startXRef.current === null ||
        lockedRef.current !== 'horizontal'
      ) {
        resetGesture();
        return;
      }
      const dx = e.changedTouches[0].clientX - startXRef.current;
      resetGesture();
      if (Math.abs(dx) >= thresholdPx) {
        stepDirection(dx > 0 ? 'next' : 'prev');
      }
    },
    [disabled, resetGesture, stepDirection, thresholdPx],
  );

  const swipeHandlers = {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel: resetGesture,
  };

  const dragOpacity = swipeOffsetX
    ? Math.max(0.88, 1 - Math.abs(swipeOffsetX) / 140)
    : 1;

  const swipeContainerStyle: React.CSSProperties = {
    transform: swipeOffsetX ? `translate3d(${swipeOffsetX}px, 0, 0)` : undefined,
    opacity: swipeOffsetX ? dragOpacity : undefined,
    transition: isDragging
      ? 'none'
      : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)',
    willChange: isDragging ? 'transform, opacity' : undefined,
  };

  return {
    swipeHandlers,
    swipeContainerStyle,
    swipeOffsetX,
    isDragging,
    swipeDirection,
  };
}
