---
name: motion-react
description: React state-driven transitions (AnimatePresence, booking wizard steps, modals, layout shifts) using motion/react + LazyMotion without overlapping GSAP or SSR hydration issues.
---

# Motion React (`motion/react`) — KeyKhalie

## Scope & Ownership
**Owns:** State-driven React mount/unmount/layout transitions (`AnimatePresence`, booking step transitions, modals, drawers, tabs, list reordering) using `motion/react` with `LazyMotion` + `domAnimation`.
**Does NOT own (cross-references — strictly non-overlapping):**
- Complex scroll timelines & `ScrollTrigger` → `gsap-motion`
- Tactile timing, hover/tap feel & Opt-In Web Audio UI SFX → `micro-interactions-design`
- Three.js / WebGL scenes → `webgl-threejs-motion`
- `prefers-reduced-motion`, GPU-only & zero-reflow rules → `motion-accessibility-performance`

## Core Rules
1. **Single Motion Engine per Element:** Never attach both `gsap` and `motion` animations to the same DOM element or subtree.
2. **Bundle Discipline:** Use `LazyMotion` (`features={domAnimation}`) and import `m` instead of full `motion` to keep Next.js/Vite client bundles small.
3. **SSR & Hydration Safe (Next.js Ready):** Never lock critical above-the-fold SEO content (`<h1>`, hero summary, public business cards) behind `initial={{ opacity: 0 }}` without a clean SSR-visible default or `MotionConfig reducedMotion="user"`.
4. **Zero Layout Thrashing:** Animate `transform` (`x`, `y`, `scale`) and `opacity`; restrict `layout` props to isolated small controls and never animate across large lists on mobile.
