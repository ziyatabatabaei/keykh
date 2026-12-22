---
name: headless-wordpress-api
description: Modular data contracts and WordPress REST API architecture guidelines for connecting KeyKhalie frontend to kk.keykhalie.ir.
---

# Headless WordPress API — KeyKhalie

## When to use
Use whenever modifying domain contracts (`src/types/contracts.ts`), navigation menus, plans/limits, feature catalog flags, categories, or tenant profile fields.

## Modularity Mandate
The user plans to control **all modules and UI configurations from the WordPress admin dashboard (`kk.keykhalie.ir`)** without rewriting the frontend.

## Design Rules
1. **Repository Adapter Pattern**: UI components must never read/write storage directly; go through `src/lib/repository.ts` so the backend adapter can swap from `localStorage` → WordPress REST API v2 (`/wp-json/keykhalie/v1/...`) cleanly.
2. **Typed REST Contracts**:
   - Map WordPress Custom Post Types (`kk_tenant`, `kk_service`, `kk_gallery`, `kk_appointment`) and Option/ACF payloads strictly to TypeScript types in `src/types/contracts.ts`.
   - Include stable `id`, `slug`, `isActive` / `isVisible`, and ISO timestamp fields.
3. **Configurable UI Payloads**:
   - Navigation menus & submenus (`navMenu`), Feature Catalog (`featureCatalog`), Subscription Plans (`plans`), Business Categories (`categories`), and Tenant section visibility (`visibleSections`) must stay 100% JSON-serializable.
4. **Security & Sanitization**:
   - Never inject raw WordPress HTML with `dangerouslySetInnerHTML`.
   - Never embed API keys, WordPress App Passwords, or private secrets inside frontend bundles; route privileged calls through server-side endpoints with strict role/ownership checks.
