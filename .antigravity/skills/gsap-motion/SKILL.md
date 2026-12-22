---
name: gsap-motion
description: Smooth GPU-only GSAP animation standards, React cleanup safety, reduced-motion compliance, and category motion personalities for KeyKhalie.
---

# GSAP Motion & Micro-Interactions — KeyKhalie

## When to use
Use when adding, tuning, or debugging GSAP animations, dropdown transitions, card staggers, or category-specific motion presets.

## Core Rules
1. **GPU-Only Properties**: Animate strictly `transform` (`x`, `y`, `scale`, `rotation`) and `opacity`. Avoid animating `height`, `width`, `top`, `left`, or `margin` which trigger layout thrashing and choppy scroll.
2. **Scoped Context & Cleanup**: Always wrap animations in `gsap.context(..., containerRef)` inside `useEffect` and return `() => ctx.revert()`. Avoid raw global `document.querySelector` selectors.
3. **Reduced Motion Respect**: Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` before running any animation.
4. **Restraint & Speed**:
   - UI micro-transitions (menus, drawers, tab switches): `180–280ms`, `power3.out` / `power2.out`.
   - Page/card staggers: `350–550ms`, tight stagger (`0.04–0.07s`), clearing inline props after completion (`clearProps: 'transform,opacity'`).
   - Never hijack natural scroll unless explicitly requested and rigorously tested on desktop + mobile.

## Category Motion Personalities
When building per-category Theme Packs, tune easing & feel subtly while keeping the shared skeleton calm:
- `barber`: crisp architectural snap (`power3.out`)
- `beauty`: soft graceful glide (`power2.out`, slightly slower)
- `gamenet`: sharp energetic pop (`back.out(1.2)`)
- `mechanic`: grounded mechanical settle (`power4.out`)
- `cafe`: warm gentle ease (`sine.out`)
