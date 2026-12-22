---
name: web-design-guidelines
description: Pre-delivery UI/UX audit checklist covering responsiveness, WCAG accessibility, overflow, alignment, contrast, and interaction polish.
---

# Web Design Guidelines & UX Audit — KeyKhalie

## When to use
Run as a quick review step after finishing or refining any UI section before handing it off to the user.

## Audit Checklist
1. **Viewport & Overflow**:
   - Check mobile (`390px`), tablet (`768px`), and desktop (`1280px+`).
   - Confirm zero horizontal overflow (`overflow-x: clip`), no clipped labels, and single-line header/nav actions (`whitespace-nowrap shrink-0`).
2. **Accessibility (WCAG AA)**:
   - Contrast ≥ `4.5:1` for body text and button labels in both Light and Dark modes.
   - Explicit `aria-label` on icon-only buttons, keyboard `Enter`/`Space` support on interactive cards, `Escape` closing for modals/drawers/dropdowns.
   - Visible focus rings (`focus-visible:outline-2`).
3. **Interactive States**:
   - Every async/empty/error/filtered state has clean Persian copy and a clear recovery action (e.g., reset filter button).
   - Never rely on color alone for booking or payment statuses — always pair with explicit Persian text labels.
4. **Performance & Cleanliness**:
   - No `window.alert` / `window.open`; use in-app modals and toasts.
   - Respect `@media (prefers-reduced-motion: reduce)` across transitions and animations.
