import { useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

export interface SwipeActionItem {
  id: string;
  label: string;
  tone: 'emerald' | 'teal' | 'rose';
  onAction: () => void;
}

interface SwipeActionRowProps {
  children: ReactNode;
  actions: SwipeActionItem[];
  className?: string;
}

const ACTION_TONE_CLASS: Record<SwipeActionItem['tone'], string> = {
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  teal: 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white',
  rose: 'bg-rose-600 hover:bg-rose-700 text-white',
};

/**
 * Mobile touch-friendly horizontal swipe row revealing quick manager actions
 * behind booking items. Preserves vertical page scroll (touch-pan-y) and snaps
 * cleanly with GPU translateX. Accessible buttons remain clickable once revealed.
 */
export function SwipeActionRow({
  children,
  actions,
  className = '',
}: SwipeActionRowProps) {
  const maxReveal = Math.min(200, Math.max(72, actions.length * 64));
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const baseOffsetRef = useRef(0);
  const axisRef = useRef<'none' | 'x' | 'y'>('none');
  const didSwipeRef = useRef(false);

  if (actions.length === 0) {
    return <div className={className}>{children}</div>;
  }

  const closeRow = () => {
    setOffsetX(0);
    baseOffsetRef.current = 0;
  };

  return (
    <div
      data-swipe-ignore="true"
      className={`relative overflow-hidden ${className}`}
    >
      {/* Quick actions tray revealed when row swipes right (RTL friendly: left-side tray) */}
      <div
        aria-hidden={offsetX === 0}
        className="absolute inset-y-0 left-0 flex items-stretch"
        style={{ width: `${maxReveal}px` }}
      >
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            tabIndex={offsetX > 20 ? 0 : -1}
            onClick={(e) => {
              e.stopPropagation();
              playUiSound(
                action.tone === 'rose'
                  ? 'delete'
                  : action.tone === 'emerald'
                    ? 'success'
                    : 'edit',
              );
              closeRow();
              action.onAction();
            }}
            className={`flex-1 flex items-center justify-center px-1.5 text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${ACTION_TONE_CLASS[action.tone]}`}
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Foreground draggable content */}
      <div
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => {
          if (axisRef.current === 'x') e.stopPropagation();
        }}
        onTouchEnd={(e) => {
          if (axisRef.current === 'x') e.stopPropagation();
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          startXRef.current = e.clientX;
          startYRef.current = e.clientY;
          baseOffsetRef.current = offsetX;
          axisRef.current = 'none';
          didSwipeRef.current = false;
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          const dx = e.clientX - startXRef.current;
          const dy = e.clientY - startYRef.current;

          if (axisRef.current === 'none') {
            if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
              axisRef.current = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
            } else {
              return;
            }
          }
          if (axisRef.current !== 'x') return;

          e.stopPropagation();
          didSwipeRef.current = true;
          const next = Math.max(0, Math.min(maxReveal + 12, baseOffsetRef.current + dx));
          setOffsetX(next);
        }}
        onPointerUp={() => {
          if (!dragging) return;
          setDragging(false);
          if (axisRef.current === 'x') {
            const shouldOpen = offsetX > maxReveal * 0.42;
            const target = shouldOpen ? maxReveal : 0;
            if (target !== baseOffsetRef.current) {
              playUiSound(shouldOpen ? 'drawer-open' : 'drawer-close');
            }
            setOffsetX(target);
            baseOffsetRef.current = target;
          }
          axisRef.current = 'none';
        }}
        onPointerCancel={() => {
          setDragging(false);
          axisRef.current = 'none';
          setOffsetX(baseOffsetRef.current);
        }}
        onClickCapture={(e) => {
          if (didSwipeRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didSwipeRef.current = false;
          } else if (offsetX > 0) {
            e.preventDefault();
            e.stopPropagation();
            closeRow();
          }
        }}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          transition:
            dragging || prefersReducedMotion()
              ? 'none'
              : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative z-10 bg-white dark:bg-slate-900 touch-pan-y will-change-transform"
      >
        {children}
      </div>
    </div>
  );
}
