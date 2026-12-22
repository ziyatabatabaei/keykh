---
name: react-next-best-practices
description: Idiomatic React hooks, performance rules, and migration-ready patterns for transitioning KeyKhalie from Vite SPA to Next.js App Router with wildcard subdomains.
---

# React & Next.js Best Practices — KeyKhalie

## When to use
Use when writing React components, data-fetching hooks, routing/navigation logic, or preparing modules for the production Next.js deployment (`keykhalie.ir` & `username.keykhalie.ir`).

## React Rules (Current Vite Runtime)
1. Use functional components, memoize expensive derived lists (`useMemo`), and keep callbacks stable (`useCallback`) when passed to effects or children.
2. Never mutate state directly; always return new objects/arrays in updaters.
3. Keep browser-only APIs (`window`, `localStorage`, `document`) isolated inside `useEffect` or helper modules so migration to SSR/Next.js stays painless.
4. Keep path aliases clean (`@/src/...`) and avoid circular imports between `lib/`, `components/`, and `pages/`.

## Next.js Migration Readiness (Production Target)
1. **Multi-Tenant Subdomain Routing**: Structure tenant lookup by `slug` (not internal array index) so Next.js Middleware can seamlessly resolve `username.keykhalie.ir` to `/tenants/[slug]`.
2. **Server vs Client Boundary**: Keep interactive UI (booking wizard, modals, GSAP, drawers) modular as future `'use client'` leaves, separate from pure data/domain helpers.
3. **Caching & Revalidation**: Design repository functions with clear async-friendly boundaries so `localStorage` swaps cleanly to `fetch(..., { next: { revalidate: 60 } })` against Headless WordPress.
