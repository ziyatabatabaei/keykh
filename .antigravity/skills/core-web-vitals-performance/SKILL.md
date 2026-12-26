---
name: core-web-vitals-performance
description: Speed-first UX engineering targeting Core Web Vitals (LCP, INP, CLS), lazy media, lightweight GPU motion, and minimal friction for KeyKhalie.
---

# Core Web Vitals & Performance — KeyKhalie

## Scope & Ownership
**Owns:** Loading performance (`LCP`, `INP`, `CLS`), media/asset weight budgets, lazy code-splitting (`dynamic` imports), and Service Worker cache efficiency.
**Does NOT own:** Semantic HTML/alt/JSON-LD (`seo`) or animation reduced-motion/engine guardrails (`motion-accessibility-performance`).

## When to use
Use whenever adding media, heavy views/panels, third-party libraries, large lists, or modifying `public/sw.js` and caching rules.

## Performance Targets
- **LCP (<= 2.5s)**: Eager-load only the primary above-the-fold visual; use `loading="lazy"` and `decoding="async"` on below-the-fold discovery and gallery images.
- **INP (<= 200ms)**: Keep event handlers lean, memoize expensive filters (`useMemo`), animate strictly `transform`/`opacity` on GPU, and avoid scroll-blocking layouts.
- **CLS (<= 0.1)**: Reserve explicit aspect ratios (`aspect-[4/3]`, `aspect-[16/9]`) and container heights for images and dynamic sections so nothing jumps on load.

## User Comfort Rules
- Keep booking to minimal clicks with zero unnecessary form fields.
- Mobile-first touch targets (`>= 40–44px`), readable contrast, crisp feedback toasts, and graceful `prefers-reduced-motion` support.
- Avoid heavy dependencies when native browser APIs (`crypto.subtle`, `Intl.DateTimeFormat`, CSS) solve the task cleanly.
