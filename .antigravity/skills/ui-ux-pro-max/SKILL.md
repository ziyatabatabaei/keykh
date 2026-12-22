---
name: ui-ux-pro-max
description: Structured UI/UX design intelligence protocol (Inspect → Analyze → Synthesize Master Design System → Implement & Verify) inspired by nextlevelbuilder/ui-ux-pro-max-skill, adapted for KeyKhalie.
---

# UI/UX Pro Max — KeyKhalie

> Based on the 4-step workflow of `nextlevelbuilder/ui-ux-pro-max-skill`. After pushing this repo to GitHub, you can optionally install the full upstream Python BM25 style/palette dataset from `github.com/nextlevelbuilder/ui-ux-pro-max-skill` locally in Antigravity if desired.

## When to use
Use when designing a new major page, creating category-specific Theme Packs, elevating visual polish, or solving complex UX flows (booking wizard, multi-role dashboards, mega menus, mobile web-app navigation).

## 4-Step Design Intelligence Workflow

### Step 1 — Inspect
Before proposing or writing UI:
- Check the active stack (React + Vite + Tailwind v4 + GSAP + Lucide Icons, moving to Next.js + Headless WP).
- Check locked global palette (Light: Architectural Neutral + Deep Teal; Dark: Deep Slate + Cobalt Blue) and font stack (`Vazirmatn` + `IBM Plex Mono`).
- Check target user role (`Customer`, `Business Manager`, `Platform Admin`) and device priority (responsive mobile-first Web App).

### Step 2 — Analyze (Domain & UX Fit)
Evaluate each section against:
- **Clarity & Hierarchy**: Primary action visually dominant (1 primary CTA per viewport band); secondary actions calm and distinct.
- **Cognitive Load**: Hide advanced controls behind tabs, accordions, or modals; keep booking flows step-by-step and frictionless.
- **Domain Style Match**: Choose visual cues appropriate for the business category (`barber` architectural monochrome/amber, `beauty` soft refined neutral/rose-plum, `gamenet` crisp slate/cyan-indigo, `mechanic` grounded steel/amber-orange, `cafe` warm stone/espresso) while keeping the core layout skeleton unified.

### Step 3 — Synthesize (Design System First)
Write or confirm the exact tokens before implementing:
- Surface hierarchy (`canvas`, `surface`, `elevated`, `hairline border`).
- Text contrast ladder (`primary`, `secondary`, `muted` — WCAG AA verified in both modes).
- Spacing scale & container widths (`max-w-7xl`, consistent section padding, `40–44px` minimum mobile touch targets).
- Motion personality (easing, duration, reduced-motion fallback).
- Explicit states: default, hover, active, focus-visible, disabled, loading, empty, error.

### Step 4 — Implement & Verify
- Build cleanly with semantic Tailwind classes and reusable components.
- Check both **Light** and **Dark** themes.
- Check **RTL Persian** alignment, digits, dates, and arrow directions.
- Run final UX audit (`web-design-guidelines`) and build/type checks before handoff.
