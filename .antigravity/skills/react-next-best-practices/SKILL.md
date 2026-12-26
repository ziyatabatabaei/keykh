---
name: react-next-best-practices
description: Idiomatic React hooks, performance rules, and migration-ready patterns for transitioning KeyKhalie from Vite SPA to Next.js App Router with wildcard subdomains.
---

# React & Next.js Best Practices — KeyKhalie

## Scope & Ownership
**Owns:** SSR-safe hook patterns (`window`/`document`/`localStorage` guards), memoization, and migration readiness while developing on Vite.
**Does NOT own:**
- Day-to-day component splitting & domain state architecture → `frontend-ui-engineering`
- Full Vite-to-App-Router & BFF conversion → `nextjs-full-migration`

## When to use
Use when adding browser-dependent hooks, routing helpers, or data-fetching layers so Vite modules stay clean for later Next.js + Node.js deployment (`keykhalie.ir` & `username.keykhalie.ir`).

## React Rules (Current Vite Runtime)
1. Use functional components, memoize derived lists (`useMemo`), and keep callbacks stable (`useCallback`) when passed to effects or memoized children.
2. Never mutate state directly; always return new objects/arrays in updaters.
3. Isolate browser-only APIs (`window`, `localStorage`, `document`) inside `useEffect` or SSR-guarded helpers so SSR never throws `ReferenceError`.
4. Keep path aliases clean (`@/src/...`) and avoid circular imports between `lib/`, `components/`, and `pages/`.

## Next.js Migration Readiness (Production Target)
1. **Multi-Tenant Subdomain Routing**: Structure tenant lookup by `slug` (not internal array index) so Next.js Middleware resolves `username.keykhalie.ir` cleanly.
2. **Server vs Client Boundary**: Keep interactive UI (booking wizard, modals, GSAP, Three.js, drawers) modular as future `'use client'` leaves, separate from pure data/domain helpers.
3. **Caching & Revalidation**: Keep repository/API boundaries async-friendly so preview `localStorage` swaps cleanly to Next.js Server/BFF fetches against Headless WordPress.
