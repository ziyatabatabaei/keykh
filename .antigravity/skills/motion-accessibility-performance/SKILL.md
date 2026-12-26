---
name: motion-accessibility-performance
description: Reduced-motion compliance, strict transform/opacity GPU compositing, zero reflow rules, and main-thread FPS safety across CSS, GSAP, Motion, and WebGL.
---

# Motion Accessibility & Performance — KeyKhalie

## Scope & Ownership
**Owns:** Cross-engine guardrails ensuring all CSS, GSAP, Motion, and WebGL animations respect accessibility, battery life, mobile frame rates, and Core Web Vitals (`INP`/`CLS`).
**Pairs with:** `core-web-vitals-performance` (media/bundle/CWV budgets).

## Guardrails (Non-Negotiable)
1. **`prefers-reduced-motion` Enforcement:** Every CSS transition, GSAP timeline, `motion/react` animation, WebGL loop, and SFX trigger MUST honor `(prefers-reduced-motion: reduce)` by skipping motion or switching to instant opacity fades (`<= 120ms`) with zero stuck `opacity: 0` elements.
2. **GPU-Only Properties:** Animate strictly `transform`, `opacity`, and subtle `clip-path` — NEVER animate `width`, `height`, `top`, `left`, `margin`, `padding`, or `box-shadow` spread during motion.
3. **No Global Layout Observers:** Never attach a `ResizeObserver` to `document.body` to trigger `ScrollTrigger.refresh()` or force synchronous reflow inside `scroll` / `onUpdate` callbacks. Never trigger React `setState` on every animation frame.
4. **Centralized Tokens:** Keep durations and easings aligned with `src/lib/motionTokens.ts` (and mirrored CSS vars in `src/index.css`) so motion feels cohesive across Vite and Next.js.
