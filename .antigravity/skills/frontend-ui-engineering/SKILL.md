---
name: frontend-ui-engineering
description: Modular React component structure, clean state flow, reusable primitives, and contract-driven engineering for KeyKhalie.
---

# Frontend UI Engineering — KeyKhalie

## Scope & Ownership
**Owns:** Modular React component decomposition, `src/types/contracts.ts` discipline, ErrorBoundary isolation, and keeping preview-sandbox helpers cleanly separated from production logic.
**Does NOT own:** SSR/Next.js boundary rules (`react-next-best-practices`), CSS tokens (`tailwind-design-system`), or motion engines (`gsap-motion` / `motion-react`).

## When to use
Use when building new features, splitting oversized views (`ManagerPanelView`, `AdminPanelView`, `TenantProfileView`, `App.tsx`), or refactoring state/handlers.

## Standards
1. **Strict TypeScript Contracts**:
   - Define and reuse domain models from `src/types/contracts.ts`. Never introduce implicit `any`.
   - Separate data adapters (`src/lib/apiClient.ts`, `src/lib/repository.ts`), business rules (`src/lib/access.ts`, `src/lib/booking.ts`), and focused visual components (`src/components/`, `src/pages/`).
2. **Modular Feature & Panel Design**:
   - Keep components single-responsibility; extract multi-tab panels into domain modules rather than adding thousands of lines to monolithic files.
   - Keep every configurable menu, plan, category, feature key, and section data-driven rather than hardcoded in JSX.
3. **Predictable State & Sandbox Isolation**:
   - Route user mutations through centralized handlers backed by `apiClient` with rollback/error feedback and quota checks (`getPlanUsage`, `hasFeature`).
   - Isolate preview-sandbox-only data (`seed.ts`, `localStorage`, demo reset) behind explicit adapter boundaries so stripping sandbox mode for production **Node.js + Next.js + WordPress** leaves zero dead leftovers.
4. **Zero Dead Code**:
   - Remove unused props, refs, CSS variables, and imports immediately when dropping or refactoring a feature.
