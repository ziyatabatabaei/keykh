---
name: nextjs-full-migration
description: Guidelines for migrating KeyKhalie Vite SPA views (src/pages/*) into Next.js App Router (deploy/nextjs-blueprint/) with SSR SEO, wildcard subdomains, and HttpOnly BFF auth parity.
---

# Next.js Full Migration — KeyKhalie

## When to use
Use when converting or syncing pages from `src/pages/` into Next.js App Router routes under `deploy/nextjs-blueprint/app/`, configuring `next.config.ts`, or updating `middleware.ts` for `*.keykhalie.ir`.

## Migration Rules
1. **Server vs. Client Component Split**:
   - Keep route entrypoints (`app/page.tsx`, `app/business/[slug]/page.tsx`, `app/businesses/[category]/page.tsx`, `app/page/[slug]/page.tsx`) as **Server Components** that fetch public bootstrap/tenant data from WordPress (`WP_BASE_URL`) for full SSR HTML, `<title>`, OpenGraph, and Schema.org JSON-LD.
   - Isolate interactive UI (`HomeView`, `TenantProfileView`, `ManagerPanelView`, `AdminPanelView`, `CustomerPanelView`) in `'use client'` components without breaking `window`/`localStorage` guards during SSR.
2. **Auth & BFF Contract Parity**:
   - All client mutations and private reads MUST go through `/api/auth/*` and `/api/kk/*` (never call `kk.keykhalie.ir` directly with secrets from the browser).
   - Keep `kk_session` (`HttpOnly`, `SameSite=Lax`, `Secure` in production) as the single source of truth for actor identity.
3. **Wildcard Subdomain Routing (`middleware.ts`)**:
   - Resolve `{slug}.keykhalie.ir` via `resolveTenantSlugFromHostname` (`src/lib/routing.ts`), excluding reserved subdomains (`www`, `kk`, `api`, `admin`, `cdn`, `mail`), and rewrite cleanly to `/business/[slug]`.
4. **Bundle & Core Web Vitals**:
   - Lazy-load heavy client-only modules (`three`, `gsap`, `AdminPanelView`, `ManagerPanelView`, `NearbyMapSection`) using `next/dynamic` (`ssr: false` only where WebGL/DOM requires it) to keep initial JS under budget.
