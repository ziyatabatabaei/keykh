---
name: gsap-motion
description: ScrollTrigger and complex timeline choreography standards in GSAP with strict React cleanup, SSR safety, and category motion presets.
---

# GSAP Scroll & Timeline Motion — KeyKhalie

## Scope & Ownership
**Owns:** Scroll-driven choreography (`ScrollTrigger`) and sequenced hero/landing timelines in GSAP.
**Does NOT own (cross-references — strictly non-overlapping):**
- React mount/unmount/layout transitions (`AnimatePresence`, wizards, modals) → `motion-react`
- Tactile button feel & Web Audio SFX → `micro-interactions-design`
- Three.js / WebGL scenes → `webgl-threejs-motion`
- Global `prefers-reduced-motion` & GPU guardrails → `motion-accessibility-performance`

## Core Rules
1. **Never Overlap Motion Engines:** Do not attach GSAP tweens to elements controlled by `motion/react`.
2. **GPU-Only Properties:** Animate strictly `transform` (`x`, `y`, `scale`, `rotation`) and `opacity`. Never animate layout dimensions (`height`, `width`, `top`, `left`, `margin`).
3. **Scoped Context & Cleanup:** Wrap animations inside `gsap.context(..., containerRef)` within `useEffect` and return `() => ctx.revert()`. Avoid raw global `document.querySelector` selectors.
4. **Ban Global Layout Observers & Per-Frame `setState`:** Never attach a `ResizeObserver` to `document.body` to call `ScrollTrigger.refresh()`, and never invoke React `setState` inside high-frequency `onUpdate` callbacks. Scope any refresh strictly to local container transitions or debounced `matchMedia` breakpoints.
5. **SSR & Reduced Motion Safety:** Dynamically import GSAP/ScrollTrigger on the client when migrating to Next.js, and respect `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.
6. **Restraint & Speed:** Micro-timelines `180–280ms` (`power3.out`/`power2.out`), staggers `0.04–0.07s` with `clearProps: 'transform,opacity'`, and zero natural scroll hijacking.

## Category Motion Personalities
- `barber`: crisp architectural snap (`power3.out`)
- `beauty`: soft graceful glide (`power2.out`, slightly slower)
- `gamenet`: sharp energetic pop (`back.out(1.2)`)
- `mechanic`: grounded mechanical settle (`power4.out`)
- `cafe`: warm gentle ease (`sine.out`)
