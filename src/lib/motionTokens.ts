/**
 * Centralized motion & spring tokens shared across KeyKhalie UI components.
 * Enforces GPU-composited transitions and cohesive timing across Vite and Next.js.
 */

export const KK_EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const KK_EASE_IN_OUT: [number, number, number, number] = [0.4, 0, 0.2, 1];

export const KK_SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

export const KK_SPRING_MODAL = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 30,
  mass: 0.9,
};

export const KK_SPRING_PILL = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 36,
  mass: 0.8,
};

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
