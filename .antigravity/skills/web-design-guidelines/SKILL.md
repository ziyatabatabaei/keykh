---
name: web-design-guidelines
description: Pre-delivery UI/UX, WCAG 2.1 AA accessibility, performance, responsiveness, and component-reuse audit checklist for KeyKhalie.
---

# Web Design Guidelines & UX Audit — KeyKhalie

## Scope & Ownership
**Owns:** Strictly **review, audit, and quality-gate verification** after UI changes — separated from visual design authoring (`frontend-design`), tokens (`tailwind-design-system`), copy (`anti-slop-ui`), and RTL localization (`rtl-persian-webapp`).
**Pairs with:** `e2e-booking-qa` (interactive user journeys) | `qa-testing-suite` (`npm test`, `npm run lint`, `npm run build`) | `core-web-vitals-performance` (CWV tuning) | `seo` (meta, JSON-LD, sitemap).

## When to use
Run as a focused review gate after finishing or editing any UI component, page, modal, panel, or style update before reporting completion.

## Audit Checklist

### 1. Viewport, Overflow & Box Hygiene
- Verify mobile (`390px`), tablet (`768px`), and desktop (`1280px+`) in both **Light** and **Dark** themes.
- **Fix overflow at its root cause first** (oversized widths, missing `min-w-0` in flex/grid children, unwrapped long strings/URLs, or rigid table layouts). Only apply `overflow-x: clip` when intentional for visual/layout design and verified not to hide content, clip focus rings, or disrupt sticky/scroll interactions.
- Confirm single-line header/nav actions (`whitespace-nowrap shrink-0`) and no clipped labels.
- Check for **unnecessary or repetitive boxing** around siblings; verify `.kk-surface` is used purposefully and nested surfaces only appear where UX grouping warrants them (e.g., complex forms, booking calendars, dashboard widgets — per `frontend-design`).
- Verify crisp borders (`--kk-border-light` / `--kk-border-dark`) and legible text in Dark mode (no washed-out muted copy).

### 2. Accessibility (WCAG 2.1 AA)
- **Contrast:** `>= 4.5:1` for body text and button labels, `>= 3:1` for large text and interactive boundaries, in both Light and Dark modes (use `getContrastRatio` / `getSafeHeroPalette` from `src/lib/categoryDecor.ts` for custom tenant hex colors).
- **Landmarks & Headings:** Verify semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`), one `<h1>` per view, and unbroken `H1 → H2 → H3` order (cross-check with `seo`).
- **Semantic Elements & Keyboard:** Prefer native `<button>` and `<a href>` for interactive controls. Use `role="button"` + `tabIndex={0}` **only** when a native semantic element is not feasible (e.g., composite cards containing nested interactive controls). In all cases, keep `Enter`/`Space` keyboard activation, `Escape` closing for modals/drawers/dropdowns, and visible `focus-visible:outline-2` rings.
- **Labels & Roles:** Explicit Persian `aria-label` on icon-only buttons, clickable cards, and dialogs (`role="dialog"`, `aria-modal="true"`); proper `alt` text on meaningful images (`alt=""` + `aria-hidden="true"` strictly for decorative elements).
- **Color Independence:** Never convey booking or payment status by color alone — always pair color with explicit Persian labels from `src/lib/statusLabels.ts`.

### 3. Interactive & Resilience States
- Every async, loading, empty, filtered, error, and offline state has concise Persian copy and a clear recovery action (e.g., reset filters, retry).
- Verify no `window.alert`, `window.confirm`, or `window.open`; confirm destructive/feedback flows reuse `ConfirmDialog` (`src/components/ConfirmDialog.tsx`) and `ToastHost` (`src/components/ToastHost.tsx`).
- Verify error containment (`ErrorBoundary`) and offline status feedback (`OfflineIndicator`) are not bypassed.

### 4. Performance, Motion & Media
- Confirm GPU-only animations (`transform`, `opacity`) and full `prefers-reduced-motion: reduce` safety (no stuck `opacity: 0` content).
- Optimize `WebP` media (`public/images/*.webp`) with a **context-dependent size target** based on dimensions, image type, visual complexity, and above-the-fold priority (use `~120KB` as a practical guideline for standard cards, without forcing aggressive compression that visibly degrades hero banners or detailed photography).
- Verify `SafeImage` (`src/components/SafeImage.tsx`) uses `priority` (`loading="eager"`) for critical above-the-fold imagery and default lazy loading (`loading="lazy"`) below the fold, with explicit dimensions/aspect ratios to prevent CLS.
- Cross-check with `core-web-vitals-performance` for LCP/INP/CLS regressions on heavy sections.

### 5. Code Reuse, Cleanliness & Framework Readiness
- Flag duplicated markup or helpers where existing primitives should be reused: `SafeImage` (`isSafeImageSrc`), `ConfirmDialog`, `ToastHost`, `PWAInstallButton`, `TOPIC_STYLES`, `CATEGORY_THEMES`, `toPersianDigits` / `formatPersianPrice` / `formatJalaliDate`, and `.kk-*` classes in `src/index.css`.
- Flag unused props, dead branches, stray console errors, raw `innerHTML`/`dangerouslySetInnerHTML`, or unnecessary inline `style` objects.
- Verify SSR/Next.js safety: no unguarded `window`/`document`/`localStorage` access during render, clean compatibility with `deploy/nextjs-blueprint/`.
