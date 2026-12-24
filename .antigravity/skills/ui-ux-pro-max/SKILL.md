---
name: ui-ux-pro-max
description: Structured 4-step UI/UX design workflow (Inspect → Analyze → Synthesize → Implement & Verify) that orchestrates visual, token, copy, RTL, and QA skills for KeyKhalie without duplicating them.
---

# UI/UX Pro Max — KeyKhalie

> Adapted from the 4-step workflow of `nextlevelbuilder/ui-ux-pro-max-skill`. Optional: after pushing to GitHub, you may install the upstream dataset locally in Antigravity if needed.

## Scope & Ownership
**Owns:** End-to-end UX process, information architecture, user-flow decomposition, and delegation across sibling skills.
**Delegates to (do not duplicate here):**
- Design tokens, colors, Light/Dark variables, radii, theme presets → `tailwind-design-system`
- Visual composition, box hierarchy, typography, imagery craft → `frontend-design`
- Authentic non-cliché layout patterns & natural Persian copy → `anti-slop-ui`
- RTL alignment, BiDi numbers, Jalali dates, mobile/PWA readiness → `rtl-persian-webapp`
- Pre-delivery audit (responsive, WCAG, states, code reuse, perf) → `web-design-guidelines`
- GSAP choreography → `gsap-motion` | SEO/headings/meta → `seo` | CWV → `core-web-vitals-performance`
- Component modularity → `frontend-ui-engineering` | Next.js migration → `react-next-best-practices`

## When to use
Use when designing a new major page, building or restructuring complex UX flows (booking wizard, multi-role dashboards, mega menus, mobile navigation), or introducing a new category theme preset.

## 4-Step Design Intelligence Workflow

### Step 1 — Inspect
Before proposing or editing UI:
- Confirm the **active runtime stack** in Google AI Studio (`React 19` + `Vite` + `Tailwind CSS v4` + `GSAP` + `lucide-react`). The **definitive target framework** is **Next.js App Router** (`deploy/nextjs-blueprint/`), paired with **Headless WordPress (`kk.keykhalie.ir`)** as the backend architecture. **Do NOT migrate to Next.js or alter the current Vite structure** until explicitly instructed; keep new layout and state decoupled so a controlled migration later remains straightforward.
- Identify existing reusable components and helpers before creating new ones (e.g., `SafeImage`, `ConfirmDialog`, `ToastHost`, `PWAInstallButton`, `src/lib/themes.ts`, `src/lib/topicColors.ts`, `src/lib/statusLabels.ts`, `src/lib/booking.ts`).
- Check the target role (`Customer`, `Manager`, `Admin`), viewport priority (mobile-first responsive web app), and whether any new UI structure must stay data-driven and admin-editable (`src/data/landingContent.ts` + `src/types/contracts.ts`, per `AGENTS.md`).

### Step 2 — Analyze (UX & Domain Fit)
- **Hierarchy & Focus:** Keep **1 primary CTA** visually dominant per viewport band; secondary actions calm and clearly subordinate.
- **Cognitive Load:** Use progressive disclosure (tabs, accordions, drawers, modals) for advanced settings and keep booking flows step-by-step with minimal clicks.
- **Category Fit:** Reuse the shared page skeleton across all businesses and apply only the verified `ThemePresetId` presets defined in `src/lib/themes.ts` (`neutral`, `barber`, `beauty`, `gamenet`, `mechanic`, `cafe`) — see `tailwind-design-system` for exact swatch values.
- **Edge Cases First:** Plan upfront for empty states, filtered zero-result states, long Persian titles, slow/offline states, and `390px` mobile layouts.

### Step 3 — Synthesize (Contract Before Code)
Confirm these decisions before writing JSX:
- **Container & Surface Plan:** Choose the primary `.kk-surface` container and hairline separators; allow purposeful nested surfaces only where UX grouping justifies them (per `frontend-design` / `tailwind-design-system`).
- **Component Reuse Plan:** List which existing components, hooks, and CSS classes are reused vs. newly introduced (avoid duplicating existing UI primitives).
- **State Matrix:** Default, hover, active, focus-visible, disabled, loading, empty, error, and offline states.
- **Motion Plan:** Keep default transitions CSS GPU-only (`transform`, `opacity`); invoke `gsap-motion` only for complex scroll/sequence choreography.

### Step 4 — Implement & Verify
- Build cleanly with semantic Tailwind classes, self-hosted `Vazirmatn` typography, and modular typed props (`src/types/contracts.ts`).
- Keep interactive/browser-only code (`window`, `localStorage`) isolated from SSR-compatible markup so components port cleanly to Next.js Server/Client boundaries.
- Hand off to `web-design-guidelines` for the UI/UX, WCAG, reuse, and responsive audit, then run the project checks defined in `qa-testing-suite` (`npm test`, `npm run lint`, `npm run build`).
